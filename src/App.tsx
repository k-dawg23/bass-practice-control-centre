import { startTransition, useEffect, useMemo, useRef, useState } from "react";

import { Shell } from "./components";
import { groupCourses, getCurrentWeek, getRecommendedItem } from "./lib/planner";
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

  const completedIds = useMemo(
    () =>
      new Set(
        Object.entries(state.progressById)
          .filter(([, progress]) => progress.status === "complete")
          .map(([id]) => id),
      ),
    [state.progressById],
  );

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
  const currentWeek = useMemo(() => getCurrentWeek(state.scheduleEntries, completedIds), [state.scheduleEntries, completedIds]);
  const recommendedItem = useMemo(
    () => getRecommendedItem(itemsById, state.scheduleEntries, completedIds),
    [itemsById, state.scheduleEntries, completedIds],
  );
  const groupedCourses = useMemo(() => groupCourses(state.items), [state.items]);
  const songs = useMemo(() => state.items.filter((item) => item.type === "song"), [state.items]);
  const weekItems = useMemo(() => plannedItems.filter((item) => item.week === currentWeek), [plannedItems, currentWeek]);
  const todayNumber = getTodayNumber();
  const todayKey = `${currentWeek}-${todayNumber}`;
  const dayProgress = state.dayProgress[todayKey] ?? { completedChecklist: [], notes: "" };

  useEffect(() => {
    setSelectedWeek(currentWeek);
  }, [currentWeek]);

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
          recommendedItem={recommendedItem}
          weekItems={weekItems}
          currentWeek={currentWeek}
          todayKey={todayKey}
          dayProgress={dayProgress}
          appState={state}
          onToggleChecklist={toggleChecklist}
          onDayNotesChange={setDayNotes}
          onStatusChange={setStatus}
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
        <ProgressView items={state.items} plannedItems={plannedItems} progressById={state.progressById} />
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
