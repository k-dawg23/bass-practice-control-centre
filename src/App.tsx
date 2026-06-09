import { startTransition, useEffect, useMemo, useRef, useState } from "react";

import { Shell } from "./components";
import { applyCsvImport } from "./lib/csv";
import { getActiveSchedule, getCurrentWeek, getRecommendedEntry, getScheduleEntriesForSchedule } from "./lib/planner";
import { clearState, createDefaultState, loadState, saveState, updateDayProgress, updateProgress } from "./lib/storage";
import { CoursesView, ProgressView, SchedulesView, SettingsView, SongsView, TodayView, WeeklyPlanView } from "./views";
import type { AppState, ImportMode, LessonStatus, PlannedItem, ScheduleEntry, ViewName } from "./types";

function App() {
  const [activeView, setActiveView] = useState<ViewName>("today");
  const [selectedWeek, setSelectedWeek] = useState<number>(1);
  const [appState, setAppState] = useState<AppState | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const hasLoadedRef = useRef(false);
  const fallbackState = useMemo(() => createDefaultState(), []);

  useEffect(() => {
    let cancelled = false;

    async function hydrateState() {
      try {
        const storedState = await loadState();
        const nextState = storedState ?? createDefaultState();

        if (cancelled) {
          return;
        }

        setAppState(nextState);
        hasLoadedRef.current = true;
        setLoadError(null);

        if (!storedState) {
          await saveState(nextState);
        }
      } catch (error) {
        if (cancelled) {
          return;
        }

        setLoadError(error instanceof Error ? error.message : "Could not load practice data.");
        setAppState(createDefaultState());
        hasLoadedRef.current = true;
      }
    }

    hydrateState();

    return () => {
      cancelled = true;
    };
  }, [fallbackState]);

  useEffect(() => {
    if (!appState || !hasLoadedRef.current) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      saveState(appState).then(
        () => setSaveError(null),
        (error: unknown) => setSaveError(error instanceof Error ? error.message : "Could not save practice data."),
      );
    }, 150);

    return () => window.clearTimeout(timeoutId);
  }, [appState]);

  const state = appState ?? fallbackState;
  const completedEntryIds = useMemo(() => new Set(state.completedEntryIds), [state.completedEntryIds]);
  const itemsById = useMemo(() => new Map(state.items.map((item) => [item.id, item])), [state.items]);
  const activeSchedule = useMemo(() => getActiveSchedule(state.schedules), [state.schedules]);
  const activeScheduleEntries = useMemo(
    () => getScheduleEntriesForSchedule(state.scheduleEntries, activeSchedule?.id ?? null),
    [activeSchedule?.id, state.scheduleEntries],
  );
  const allPlannedItems = useMemo<PlannedItem[]>(
    () =>
      state.scheduleEntries
        .map((entry) => {
          const item = itemsById.get(entry.itemId);
          if (!item) {
            return null;
          }

          return {
            entryId: entry.id,
            scheduleId: entry.scheduleId,
            item,
            week: entry.week,
            day: entry.day,
            sortOrder: entry.sortOrder,
            practiceFocus: entry.practiceFocus,
            targetMinutes: entry.targetMinutes,
          };
        })
        .filter((entry): entry is PlannedItem => entry !== null),
    [itemsById, state.scheduleEntries],
  );
  const plannedItems = useMemo<PlannedItem[]>(
    () =>
      activeScheduleEntries
        .map((entry) => {
          const item = itemsById.get(entry.itemId);
          if (!item) {
            return null;
          }

          return {
            entryId: entry.id,
            scheduleId: entry.scheduleId,
            item,
            week: entry.week,
            day: entry.day,
            sortOrder: entry.sortOrder,
            practiceFocus: entry.practiceFocus,
            targetMinutes: entry.targetMinutes,
          };
        })
        .filter((entry): entry is PlannedItem => entry !== null),
    [activeScheduleEntries, itemsById],
  );
  const currentWeek = useMemo(() => getCurrentWeek(activeScheduleEntries, completedEntryIds), [activeScheduleEntries, completedEntryIds]);
  const recommendedEntry = useMemo(
    () => getRecommendedEntry(itemsById, activeScheduleEntries, completedEntryIds),
    [itemsById, activeScheduleEntries, completedEntryIds],
  );
  const recommendedItem = recommendedEntry ? itemsById.get(recommendedEntry.itemId) ?? null : null;
  const songs = useMemo(() => state.items.filter((item) => item.type === "song"), [state.items]);
  const weekItems = useMemo(
    () =>
      plannedItems
        .filter((item) => item.week === currentWeek)
        .sort((left, right) => (left.day ?? 99) - (right.day ?? 99) || left.sortOrder - right.sortOrder),
    [plannedItems, currentWeek],
  );
  const todayNumber = getTodayNumber();
  const todayKey = `${activeSchedule?.id ?? "none"}:${currentWeek}-${todayNumber}`;
  const dayProgress = state.dayProgress[todayKey] ?? { completedChecklist: [], notes: "" };
  const todayPracticeItems = useMemo(() => {
    const items = weekItems.filter((item) => item.day === todayNumber);
    return items.length > 0 ? items : weekItems.slice(0, 3);
  }, [todayNumber, weekItems]);
  const [selectedFocusEntryId, setSelectedFocusEntryId] = useState<string | null>(null);

  useEffect(() => {
    setSelectedWeek(currentWeek);
  }, [currentWeek]);

  useEffect(() => {
    if (todayPracticeItems.length === 0) {
      setSelectedFocusEntryId(null);
      return;
    }

    if (!selectedFocusEntryId || !todayPracticeItems.some((item) => item.entryId === selectedFocusEntryId)) {
      setSelectedFocusEntryId(todayPracticeItems[0].entryId);
    }
  }, [selectedFocusEntryId, todayPracticeItems]);

  if (!appState) {
    return (
      <Shell activeView={activeView} setActiveView={setActiveView}>
        <div className="loading-screen">
          <div className="loading-card">
            <h1>Bass Practice Control Centre</h1>
            <p>Loading your local practice data…</p>
          </div>
        </div>
      </Shell>
    );
  }

  const setStatus = (itemId: string, status: LessonStatus) => {
    setAppState((current) => {
      const safeCurrent = current ?? fallbackState;
      return {
        ...safeCurrent,
        progressById: updateProgress(safeCurrent.progressById, itemId, {
          status,
          lastPractised: new Date().toISOString().slice(0, 10),
        }),
      };
    });
  };

  const setEntryStatus = (entryId: string, itemId: string, status: LessonStatus) => {
    setAppState((current) => {
      const safeCurrent = current ?? fallbackState;
      const nextCompletedEntryIds =
        status === "complete"
          ? safeCurrent.completedEntryIds.includes(entryId)
            ? safeCurrent.completedEntryIds
            : [...safeCurrent.completedEntryIds, entryId]
          : safeCurrent.completedEntryIds.filter((completedEntryId) => completedEntryId !== entryId);
      const itemEntryIds = safeCurrent.scheduleEntries.filter((entry) => entry.itemId === itemId).map((entry) => entry.id);
      const allScheduledOccurrencesComplete =
        itemEntryIds.length > 0 && itemEntryIds.every((scheduledEntryId) => nextCompletedEntryIds.includes(scheduledEntryId));
      const nextItemStatus = status === "complete" ? (allScheduledOccurrencesComplete ? "complete" : "in-progress") : status;

      return {
        ...safeCurrent,
        completedEntryIds: nextCompletedEntryIds,
        progressById: updateProgress(safeCurrent.progressById, itemId, {
          status: nextItemStatus,
          lastPractised: new Date().toISOString().slice(0, 10),
        }),
      };
    });
  };

  const setItemNotes = (itemId: string, notes: string) => {
    setAppState((current) => {
      const safeCurrent = current ?? fallbackState;
      return {
        ...safeCurrent,
        progressById: updateProgress(safeCurrent.progressById, itemId, { notes }),
      };
    });
  };

  const markPractised = (itemId: string) => {
    setAppState((current) => {
      const safeCurrent = current ?? fallbackState;
      return {
        ...safeCurrent,
        progressById: updateProgress(safeCurrent.progressById, itemId, {
          lastPractised: new Date().toISOString().slice(0, 10),
        }),
      };
    });
  };

  const toggleFavourite = (itemId: string) => {
    setAppState((current) => {
      const safeCurrent = current ?? fallbackState;
      return {
        ...safeCurrent,
        items: safeCurrent.items.map((item) => (item.id === itemId ? { ...item, isFavourite: !item.isFavourite } : item)),
      };
    });
  };

  const toggleChecklist = (entry: string) => {
    setAppState((current) => {
      const safeCurrent = current ?? fallbackState;
      const existing = safeCurrent.dayProgress[todayKey]?.completedChecklist ?? [];
      const completedChecklist = existing.includes(entry) ? existing.filter((item) => item !== entry) : [...existing, entry];
      return {
        ...safeCurrent,
        dayProgress: updateDayProgress(safeCurrent.dayProgress, todayKey, { completedChecklist }),
      };
    });
  };

  const setDayNotes = (notes: string) => {
    setAppState((current) => {
      const safeCurrent = current ?? fallbackState;
      return {
        ...safeCurrent,
        dayProgress: updateDayProgress(safeCurrent.dayProgress, todayKey, { notes }),
      };
    });
  };

  const importFile = (file: File, mode: ImportMode) => {
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === "string" ? reader.result : "";
      startTransition(() => {
        setAppState((current) => {
          const safeCurrent = current ?? fallbackState;
          return applyCsvImport({
            csvText: text,
            source: file.name,
            mode,
            state: safeCurrent,
          });
        });
      });
    };
    reader.readAsText(file);
  };

  const resetLocalData = () => {
    clearState()
      .then(async () => {
        const nextState = createDefaultState();
        setAppState(nextState);
        setActiveView("today");
        await saveState(nextState);
      })
      .catch((error: unknown) => {
        setSaveError(error instanceof Error ? error.message : "Could not reset practice data.");
      });
  };

  const createSchedule = (name: string, description: string) => {
    const timestamp = new Date().toISOString();
    const nextScheduleId = `schedule:${timestamp}`;

    setAppState((current) => {
      const safeCurrent = current ?? fallbackState;
      const nextSchedule = {
        id: nextScheduleId,
        name,
        description,
        active: false,
        weekCount: 1,
        createdAt: timestamp,
        updatedAt: timestamp,
      };
      return {
        ...safeCurrent,
        schedules: [...safeCurrent.schedules, nextSchedule],
      };
    });

    return nextScheduleId;
  };

  const updateSchedule = (scheduleId: string, patch: { name: string; description: string }) => {
    setAppState((current) => {
      const safeCurrent = current ?? fallbackState;
      return {
        ...safeCurrent,
        schedules: safeCurrent.schedules.map((schedule) =>
          schedule.id === scheduleId ? { ...schedule, ...patch, updatedAt: new Date().toISOString() } : schedule,
        ),
      };
    });
  };

  const setActiveScheduleId = (scheduleId: string) => {
    setAppState((current) => {
      const safeCurrent = current ?? fallbackState;
      return {
        ...safeCurrent,
        schedules: safeCurrent.schedules.map((schedule) => ({
          ...schedule,
          active: schedule.id === scheduleId,
          updatedAt: schedule.id === scheduleId ? new Date().toISOString() : schedule.updatedAt,
        })),
      };
    });
  };

  const addScheduleWeek = (scheduleId: string) => {
    let nextWeek = 1;

    setAppState((current) => {
      const safeCurrent = current ?? fallbackState;

      return {
        ...safeCurrent,
        schedules: safeCurrent.schedules.map((schedule) => {
          if (schedule.id !== scheduleId) {
            return schedule;
          }

          nextWeek = Math.max(1, schedule.weekCount) + 1;

          return {
            ...schedule,
            weekCount: nextWeek,
            updatedAt: new Date().toISOString(),
          };
        }),
      };
    });

    return nextWeek;
  };

  const upsertScheduleEntry = (
    scheduleId: string,
    itemId: string,
    patch: { week: number | null; day: number | null; sortOrder: number; practiceFocus: string; targetMinutes: number | null },
  ) => {
    setAppState((current) => {
      const safeCurrent = current ?? fallbackState;
      const existingIndex = safeCurrent.scheduleEntries.findIndex(
        (entry) =>
          entry.scheduleId === scheduleId &&
          entry.itemId === itemId &&
          entry.week === patch.week &&
          entry.day === patch.day &&
          entry.sortOrder === patch.sortOrder,
      );
      if (existingIndex >= 0) {
        const nextEntries = [...safeCurrent.scheduleEntries];
        nextEntries[existingIndex] = { ...nextEntries[existingIndex], ...patch };
        return {
          ...safeCurrent,
          scheduleEntries: nextEntries,
          schedules: safeCurrent.schedules.map((schedule) =>
            schedule.id === scheduleId
              ? {
                  ...schedule,
                  weekCount: Math.max(schedule.weekCount || 1, patch.week ?? 1),
                  updatedAt: new Date().toISOString(),
                }
              : schedule,
          ),
        };
      }

      const nextEntry: ScheduleEntry = {
        id: `${scheduleId}::${itemId}::${patch.week ?? "x"}:${patch.day ?? "x"}:${patch.sortOrder}:${Date.now()}`,
        scheduleId,
        itemId,
        week: patch.week,
        day: patch.day,
        sortOrder: patch.sortOrder,
        practiceFocus: patch.practiceFocus,
        targetMinutes: patch.targetMinutes,
      };

      return {
        ...safeCurrent,
        scheduleEntries: [...safeCurrent.scheduleEntries, nextEntry],
        schedules: safeCurrent.schedules.map((schedule) =>
          schedule.id === scheduleId
            ? {
                ...schedule,
                weekCount: Math.max(schedule.weekCount || 1, patch.week ?? 1),
                updatedAt: new Date().toISOString(),
              }
            : schedule,
        ),
      };
    });
  };

  const updateScheduleEntry = (
    entryId: string,
    patch: Partial<{ week: number | null; day: number | null; sortOrder: number; practiceFocus: string; targetMinutes: number | null }>,
  ) => {
    setAppState((current) => {
      const safeCurrent = current ?? fallbackState;
      const existingEntry = safeCurrent.scheduleEntries.find((entry) => entry.id === entryId);
      return {
        ...safeCurrent,
        scheduleEntries: safeCurrent.scheduleEntries.map((entry) => (entry.id === entryId ? { ...entry, ...patch } : entry)),
        schedules: existingEntry
          ? safeCurrent.schedules.map((schedule) =>
              schedule.id === existingEntry.scheduleId
                ? {
                    ...schedule,
                    weekCount: Math.max(schedule.weekCount || 1, patch.week ?? existingEntry.week ?? 1),
                    updatedAt: new Date().toISOString(),
                  }
                : schedule,
            )
          : safeCurrent.schedules,
      };
    });
  };

  const removeScheduleEntry = (entryId: string) => {
    setAppState((current) => {
      const safeCurrent = current ?? fallbackState;
      const existingEntry = safeCurrent.scheduleEntries.find((entry) => entry.id === entryId);
      return {
        ...safeCurrent,
        scheduleEntries: safeCurrent.scheduleEntries.filter((entry) => entry.id !== entryId),
        completedEntryIds: safeCurrent.completedEntryIds.filter((id) => id !== entryId),
        schedules: existingEntry
          ? safeCurrent.schedules.map((schedule) =>
              schedule.id === existingEntry.scheduleId ? { ...schedule, updatedAt: new Date().toISOString() } : schedule,
            )
          : safeCurrent.schedules,
      };
    });
  };

  const moveScheduleEntry = (entryId: string, direction: -1 | 1) => {
    setAppState((current) => {
      const safeCurrent = current ?? fallbackState;
      const index = safeCurrent.scheduleEntries.findIndex((entry) => entry.id === entryId);
      if (index < 0) {
        return safeCurrent;
      }
      const nextEntries = [...safeCurrent.scheduleEntries];
      const entry = nextEntries[index];
      const sibling = nextEntries.find(
        (candidate) =>
          candidate.id !== entry.id &&
          candidate.scheduleId === entry.scheduleId &&
          candidate.week === entry.week &&
          candidate.day === entry.day &&
          candidate.sortOrder === entry.sortOrder + direction,
      );
      if (sibling) {
        sibling.sortOrder -= direction;
      }
      nextEntries[index] = { ...entry, sortOrder: Math.max(0, entry.sortOrder + direction) };
      return {
        ...safeCurrent,
        scheduleEntries: nextEntries,
        schedules: safeCurrent.schedules.map((schedule) =>
          schedule.id === entry.scheduleId ? { ...schedule, updatedAt: new Date().toISOString() } : schedule,
        ),
      };
    });
  };

  const clearScheduleDay = (scheduleId: string, week: number, day: number) => {
    setAppState((current) => {
      const safeCurrent = current ?? fallbackState;
      const removedIds = new Set(
        safeCurrent.scheduleEntries
          .filter((entry) => entry.scheduleId === scheduleId && entry.week === week && entry.day === day)
          .map((entry) => entry.id),
      );

      return {
        ...safeCurrent,
        scheduleEntries: safeCurrent.scheduleEntries.filter((entry) => !removedIds.has(entry.id)),
        completedEntryIds: safeCurrent.completedEntryIds.filter((entryId) => !removedIds.has(entryId)),
        schedules: safeCurrent.schedules.map((schedule) =>
          schedule.id === scheduleId ? { ...schedule, updatedAt: new Date().toISOString() } : schedule,
        ),
      };
    });
  };

  const renumberScheduleDay = (scheduleId: string, week: number, day: number) => {
    setAppState((current) => {
      const safeCurrent = current ?? fallbackState;
      const orderedIds = safeCurrent.scheduleEntries
        .filter((entry) => entry.scheduleId === scheduleId && entry.week === week && entry.day === day)
        .sort((left, right) => left.sortOrder - right.sortOrder || left.itemId.localeCompare(right.itemId))
        .map((entry) => entry.id);

      return {
        ...safeCurrent,
        scheduleEntries: safeCurrent.scheduleEntries.map((entry) => {
          const nextIndex = orderedIds.indexOf(entry.id);
          return nextIndex >= 0 ? { ...entry, sortOrder: nextIndex + 1 } : entry;
        }),
        schedules: safeCurrent.schedules.map((schedule) =>
          schedule.id === scheduleId ? { ...schedule, updatedAt: new Date().toISOString() } : schedule,
        ),
      };
    });
  };

  const logPractice = (
    itemId: string,
    scheduleId: string | null,
    payload: { date: string; minutesPractised: number | null; notes: string; completionStatus: LessonStatus },
  ) => {
    setAppState((current) => {
      const safeCurrent = current ?? fallbackState;
      return {
        ...safeCurrent,
        progressById: updateProgress(safeCurrent.progressById, itemId, {
          status: payload.completionStatus,
          lastPractised: payload.date,
        }),
        practiceHistory: [
          {
            id: `history:${Date.now()}`,
            date: payload.date,
            itemId,
            scheduleId,
            minutesPractised: payload.minutesPractised,
            notes: payload.notes,
            completionStatus: payload.completionStatus,
            createdAt: new Date().toISOString(),
          },
          ...safeCurrent.practiceHistory,
        ],
      };
    });
  };

  return (
    <Shell activeView={activeView} setActiveView={setActiveView}>
      {loadError ? <div className="banner warning">{loadError} Using bundled sample data for now.</div> : null}
      {saveError ? <div className="banner error">{saveError} Your latest changes may not be written to disk yet.</div> : null}

      {activeView === "today" ? (
        <TodayView
          activeSchedule={activeSchedule}
          recommendedEntryId={recommendedEntry?.id ?? null}
          recommendedItem={recommendedItem}
          weekItems={weekItems}
          selectedFocusEntryId={selectedFocusEntryId}
          currentWeek={currentWeek}
          dayProgress={dayProgress}
          appState={state}
          completedEntryIds={completedEntryIds}
          onSelectFocusEntry={setSelectedFocusEntryId}
          onStepFocus={(direction) => {
            if (todayPracticeItems.length === 0) {
              return;
            }
            const currentIndex = Math.max(0, todayPracticeItems.findIndex((item) => item.entryId === selectedFocusEntryId));
            const nextIndex = (currentIndex + direction + todayPracticeItems.length) % todayPracticeItems.length;
            setSelectedFocusEntryId(todayPracticeItems[nextIndex].entryId);
          }}
          onToggleChecklist={toggleChecklist}
          onDayNotesChange={setDayNotes}
          onStatusChange={setEntryStatus}
          onItemNotesChange={setItemNotes}
          onMarkPractised={markPractised}
          onToggleFavourite={toggleFavourite}
          onLogPractice={logPractice}
        />
      ) : null}

      {activeView === "weekly-plan" ? (
        <WeeklyPlanView
          activeSchedule={activeSchedule}
          plannedItems={plannedItems}
          currentWeek={currentWeek}
          selectedWeek={selectedWeek}
          onSelectWeek={setSelectedWeek}
          progressById={state.progressById}
          completedEntryIds={completedEntryIds}
          onStatusChange={setEntryStatus}
          onItemNotesChange={setItemNotes}
          onMarkPractised={markPractised}
          onToggleFavourite={toggleFavourite}
          onLogPractice={logPractice}
        />
      ) : null}

      {activeView === "courses" ? (
        <CoursesView
          items={state.items}
          progressById={state.progressById}
          onStatusChange={setStatus}
          onItemNotesChange={setItemNotes}
          onMarkPractised={markPractised}
          onToggleFavourite={toggleFavourite}
          onLogPractice={logPractice}
        />
      ) : null}

      {activeView === "songs" ? (
        <SongsView
          songs={songs}
          progressById={state.progressById}
          onStatusChange={setStatus}
          onItemNotesChange={setItemNotes}
          onMarkPractised={markPractised}
          onToggleFavourite={toggleFavourite}
          onLogPractice={logPractice}
        />
      ) : null}

      {activeView === "schedules" ? (
        <SchedulesView
          schedules={state.schedules}
          activeScheduleId={activeSchedule?.id ?? null}
          items={state.items}
          scheduleEntries={allPlannedItems}
          progressById={state.progressById}
          onCreateSchedule={createSchedule}
          onUpdateSchedule={updateSchedule}
          onSetActiveSchedule={setActiveScheduleId}
          onAddScheduleWeek={addScheduleWeek}
          onUpsertScheduleEntry={upsertScheduleEntry}
          onUpdateScheduleEntry={updateScheduleEntry}
          onRemoveScheduleEntry={removeScheduleEntry}
          onMoveScheduleEntry={moveScheduleEntry}
          onClearScheduleDay={clearScheduleDay}
          onRenumberScheduleDay={renumberScheduleDay}
        />
      ) : null}

      {activeView === "progress" ? (
        <ProgressView
          items={state.items}
          plannedItems={plannedItems}
          progressById={state.progressById}
          completedEntryIds={completedEntryIds}
          practiceHistory={state.practiceHistory}
          schedules={state.schedules}
        />
      ) : null}

      {activeView === "settings" ? <SettingsView importSummary={state.importSummary} onImportFile={importFile} onReset={resetLocalData} /> : null}
    </Shell>
  );
}

function getTodayNumber() {
  const day = new Date().getDay();
  return day === 0 ? 7 : day;
}

export default App;
