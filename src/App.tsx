import { startTransition, useEffect, useMemo, useRef, useState } from "react";

import { Shell } from "./components";
import { groupCourses, getCurrentWeek, getRecommendedEntry } from "./lib/planner";
import { parseCsvContent } from "./lib/csv";
import { clearState, createDefaultState, loadState, saveState, updateDayProgress, updateProgress } from "./lib/storage";
import {
  CoursesView,
  ProgressView,
  SettingsView,
  SongsView,
  TodayView,
  WeeklyPlanView,
} from "./views";
import type { AppState, LessonStatus, PlannedItem, ViewName } from "./types";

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
        const fallbackState = createDefaultState();
        setAppState(fallbackState);
        hasLoadedRef.current = true;
      }
    }

    hydrateState();

    return () => {
      cancelled = true;
    };
  }, []);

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
  const plannedItems = useMemo<PlannedItem[]>(
    () =>
      state.scheduleEntries
        .map((entry) => {
          const item = itemsById.get(entry.itemId);
          if (!item) {
            return null;
          }

          return {
            entryId: entry.id,
            item,
            week: entry.week,
            day: entry.day,
            sortOrder: entry.sortOrder,
          };
        })
        .filter((entry): entry is PlannedItem => entry !== null),
    [itemsById, state.scheduleEntries],
  );
  const currentWeek = useMemo(
    () => getCurrentWeek(state.scheduleEntries, completedEntryIds),
    [state.scheduleEntries, completedEntryIds],
  );
  const recommendedEntry = useMemo(
    () => getRecommendedEntry(itemsById, state.scheduleEntries, completedEntryIds),
    [itemsById, state.scheduleEntries, completedEntryIds],
  );
  const recommendedItem = recommendedEntry ? itemsById.get(recommendedEntry.itemId) ?? null : null;
  const groupedCourses = useMemo(() => groupCourses(state.items), [state.items]);
  const songs = useMemo(() => state.items.filter((item) => item.type === "song"), [state.items]);
  const weekItems = useMemo(
    () =>
      plannedItems
        .filter((item) => item.week === currentWeek)
        .sort((left, right) => (left.day ?? 99) - (right.day ?? 99) || left.sortOrder - right.sortOrder),
    [plannedItems, currentWeek],
  );
  const todayNumber = getTodayNumber();
  const todayKey = `${currentWeek}-${todayNumber}`;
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

  const toggleChecklist = (entry: string) => {
    setAppState((current) => {
      const safeCurrent = current ?? fallbackState;
      const existing = safeCurrent.dayProgress[todayKey]?.completedChecklist ?? [];
      const completedChecklist = existing.includes(entry)
        ? existing.filter((item) => item !== entry)
        : [...existing, entry];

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

  const importFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === "string" ? reader.result : "";
      startTransition(() => {
        const imported = parseCsvContent(text, file.name, state.progressById);
        setAppState((current) => {
          const safeCurrent = current ?? fallbackState;

          return {
            ...safeCurrent,
            items: imported.items,
            scheduleEntries: imported.scheduleEntries,
            progressById: imported.progressById,
            completedEntryIds: [],
            importSummary: imported.summary,
          };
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

  return (
    <Shell activeView={activeView} setActiveView={setActiveView}>
      {loadError ? <div className="banner warning">{loadError} Using bundled sample data for now.</div> : null}
      {saveError ? <div className="banner error">{saveError} Your latest changes may not be written to disk yet.</div> : null}
      {activeView === "today" ? (
        <TodayView
          recommendedEntryId={recommendedEntry?.id ?? null}
          recommendedItem={recommendedItem}
          weekItems={weekItems}
          selectedFocusEntryId={selectedFocusEntryId}
          currentWeek={currentWeek}
          todayKey={todayKey}
          dayProgress={dayProgress}
          appState={state}
          completedEntryIds={completedEntryIds}
          onSelectFocusEntry={setSelectedFocusEntryId}
          onStepFocus={(direction) => {
            if (todayPracticeItems.length === 0) {
              return;
            }

            const currentIndex = Math.max(
              0,
              todayPracticeItems.findIndex((item) => item.entryId === selectedFocusEntryId),
            );
            const nextIndex = (currentIndex + direction + todayPracticeItems.length) % todayPracticeItems.length;
            setSelectedFocusEntryId(todayPracticeItems[nextIndex].entryId);
          }}
          onToggleChecklist={toggleChecklist}
          onDayNotesChange={setDayNotes}
          onStatusChange={setEntryStatus}
          onItemNotesChange={setItemNotes}
          onMarkPractised={markPractised}
        />
      ) : null}

      {activeView === "weekly-plan" ? (
        <WeeklyPlanView
          plannedItems={plannedItems}
          currentWeek={currentWeek}
          selectedWeek={selectedWeek}
          onSelectWeek={setSelectedWeek}
          progressById={state.progressById}
          completedEntryIds={completedEntryIds}
          onStatusChange={setEntryStatus}
          onItemNotesChange={setItemNotes}
          onMarkPractised={markPractised}
        />
      ) : null}

      {activeView === "courses" ? (
        <CoursesView
          groupedCourses={groupedCourses}
          progressById={state.progressById}
          onStatusChange={setStatus}
          onItemNotesChange={setItemNotes}
          onMarkPractised={markPractised}
        />
      ) : null}

      {activeView === "songs" ? (
        <SongsView
          songs={songs}
          progressById={state.progressById}
          onStatusChange={setStatus}
          onItemNotesChange={setItemNotes}
          onMarkPractised={markPractised}
        />
      ) : null}

      {activeView === "progress" ? (
        <ProgressView
          items={state.items}
          plannedItems={plannedItems}
          progressById={state.progressById}
          completedEntryIds={completedEntryIds}
        />
      ) : null}

      {activeView === "settings" ? (
        <SettingsView importSummary={state.importSummary} onImportFile={importFile} onReset={resetLocalData} />
      ) : null}
    </Shell>
  );
}

function getTodayNumber() {
  const day = new Date().getDay();
  return day === 0 ? 7 : day;
}

export default App;
