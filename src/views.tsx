import { useEffect, useRef, useState } from "react";

import { WEEKLY_FOCUS } from "./constants";
import { LessonCard, SectionCard, StatusBadge } from "./components";
import { getPlannedDays } from "./lib/planner";
import type { AppState, ContentItem, DayProgress, ItemProgress, PlannedItem } from "./types";

function getProgress(progressById: AppState["progressById"], itemId: string): ItemProgress {
  return progressById[itemId] ?? {
    status: "not-started",
    notes: "",
    lastPractised: null,
  };
}

function songTitleOrder(item: ContentItem) {
  const songMatch = item.lessonTitle.match(/^Song\s+(\d+)\b/i);
  if (songMatch) {
    return Number(songMatch[1]);
  }

  return item.sortOrder;
}

export function TodayView({
  recommendedEntryId,
  recommendedItem,
  weekItems,
  selectedFocusEntryId,
  currentWeek,
  todayKey,
  dayProgress,
  appState,
  completedEntryIds,
  onSelectFocusEntry,
  onStepFocus,
  onToggleChecklist,
  onDayNotesChange,
  onStatusChange,
  onItemNotesChange,
  onMarkPractised,
}: {
  recommendedEntryId: string | null;
  recommendedItem: ContentItem | null;
  weekItems: PlannedItem[];
  selectedFocusEntryId: string | null;
  currentWeek: number;
  todayKey: string;
  dayProgress: DayProgress;
  appState: AppState;
  completedEntryIds: Set<string>;
  onSelectFocusEntry: (entryId: string) => void;
  onStepFocus: (direction: -1 | 1) => void;
  onToggleChecklist: (entry: string) => void;
  onDayNotesChange: (notes: string) => void;
  onStatusChange: (entryId: string, itemId: string, status: ItemProgress["status"]) => void;
  onItemNotesChange: (itemId: string, notes: string) => void;
  onMarkPractised: (itemId: string) => void;
}) {
  const focus = WEEKLY_FOCUS[currentWeek];
  const todayItems = weekItems.filter((item) => item.day === getCurrentDayNumber());
  const practiceItems = todayItems.length > 0 ? todayItems : weekItems.slice(0, 3);
  const selectedFocusItem = practiceItems.find((item) => item.entryId === selectedFocusEntryId) ?? practiceItems[0] ?? null;
  const selectedFocusProgress = selectedFocusItem ? getProgress(appState.progressById, selectedFocusItem.item.id) : null;
  const recommendedProgress = recommendedItem ? getProgress(appState.progressById, recommendedItem.id) : null;

  return (
    <div className="view-grid">
      <SectionCard
        title="What should I practise now?"
        subtitle={`Week ${currentWeek}: ${focus.title}`}
        action={<span className="week-chip">Today key: {todayKey}</span>}
      >
        <p className="focus-copy">{focus.description}</p>
        {recommendedItem ? (
          <LessonCard
            item={recommendedItem}
            progress={recommendedProgress ?? getProgress(appState.progressById, recommendedItem.id)}
            scheduledComplete={recommendedEntryId ? completedEntryIds.has(recommendedEntryId) : false}
            onStatusChange={(status) => recommendedEntryId && onStatusChange(recommendedEntryId, recommendedItem.id, status)}
            onNotesChange={(notes) => onItemNotesChange(recommendedItem.id, notes)}
            onMarkPractised={() => onMarkPractised(recommendedItem.id)}
          />
        ) : (
          <div className="empty-state">
            <h3>Current plan complete</h3>
            <p>Your planned lesson queue is complete. Keep the checklist and song focus going, or import more material.</p>
          </div>
        )}
      </SectionCard>

      <div className="split-grid">
        <SectionCard title="Practice checklist" subtitle="Based on your 12-week tracker structure">
          <div className="checklist-list">
            {focus.checklist.map((entry) => {
              const checked = dayProgress.completedChecklist.includes(entry);
              return (
                <label key={entry} className={checked ? "checklist-item checked" : "checklist-item"}>
                  <input type="checkbox" checked={checked} onChange={() => onToggleChecklist(entry)} />
                  <span>{entry}</span>
                </label>
              );
            })}
          </div>
        </SectionCard>

        <SectionCard title="Current focus" subtitle="Songs and practice items for the active week">
          <div className="focus-carousel-header">
            <button
              type="button"
              className="secondary-button"
              onClick={() => onStepFocus(-1)}
              disabled={practiceItems.length <= 1}
            >
              Previous
            </button>
            <span className="week-chip">
              {practiceItems.length > 0
                ? `${Math.max(practiceItems.findIndex((item) => item.entryId === selectedFocusItem?.entryId), 0) + 1} / ${practiceItems.length}`
                : "No items"}
            </span>
            <button
              type="button"
              className="secondary-button"
              onClick={() => onStepFocus(1)}
              disabled={practiceItems.length <= 1}
            >
              Next
            </button>
          </div>
          <ul className="focus-list selectable">
            {practiceItems.map((item) => (
              <li key={item.entryId}>
                <button
                  type="button"
                  className={item.entryId === selectedFocusItem?.entryId ? "focus-item-button active" : "focus-item-button"}
                  onClick={() => onSelectFocusEntry(item.entryId)}
                >
                  <strong>{item.item.lessonTitle}</strong>
                  <span className="focus-item-meta">{item.item.skillArea}</span>
                  <StatusBadge status={completedEntryIds.has(item.entryId) ? "complete" : getProgress(appState.progressById, item.item.id).status} />
                </button>
              </li>
            ))}
          </ul>
          {selectedFocusItem && selectedFocusProgress ? (
            <LessonCard
              item={selectedFocusItem.item}
              progress={selectedFocusProgress}
              compact
              scheduledComplete={completedEntryIds.has(selectedFocusItem.entryId)}
              onStatusChange={(status) => onStatusChange(selectedFocusItem.entryId, selectedFocusItem.item.id, status)}
              onNotesChange={(notes) => onItemNotesChange(selectedFocusItem.item.id, notes)}
              onMarkPractised={() => onMarkPractised(selectedFocusItem.item.id)}
            />
          ) : null}
          <label className="field">
            <span>Daily notes</span>
            <textarea
              rows={6}
              value={dayProgress.notes}
              onChange={(event) => onDayNotesChange(event.target.value)}
              placeholder="Write what felt good, where time drifted, and what to repeat next session."
            />
          </label>
        </SectionCard>
      </div>
    </div>
  );
}

function getCurrentDayNumber() {
  const today = new Date().getDay();
  return today === 0 ? 7 : today;
}

export function WeeklyPlanView({
  plannedItems,
  currentWeek,
  selectedWeek,
  onSelectWeek,
  progressById,
  completedEntryIds,
  onStatusChange,
  onItemNotesChange,
  onMarkPractised,
}: {
  plannedItems: PlannedItem[];
  currentWeek: number;
  selectedWeek: number;
  onSelectWeek: (week: number) => void;
  progressById: AppState["progressById"];
  completedEntryIds: Set<string>;
  onStatusChange: (entryId: string, itemId: string, status: ItemProgress["status"]) => void;
  onItemNotesChange: (itemId: string, notes: string) => void;
  onMarkPractised: (itemId: string) => void;
}) {
  const days = getPlannedDays(selectedWeek);
  const focus = WEEKLY_FOCUS[selectedWeek];
  const [selectedEntryId, setSelectedEntryId] = useState<string | null>(null);
  const detailCardRef = useRef<HTMLDivElement | null>(null);
  const selectedItem = plannedItems.find((item) => item.entryId === selectedEntryId && item.week === selectedWeek) ?? null;

  useEffect(() => {
    if (selectedItem) {
      return;
    }

    setSelectedEntryId(null);
  }, [selectedItem]);

  useEffect(() => {
    if (!selectedItem || !detailCardRef.current) {
      return;
    }

    detailCardRef.current.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
      inline: "nearest",
    });
  }, [selectedItem]);

  return (
    <SectionCard
      title="Weekly plan"
      subtitle={`Current recommended week: ${currentWeek}. Use this view to see planned material by day.`}
      action={
        <div className="week-picker">
          {Array.from({ length: 12 }, (_, index) => index + 1).map((week) => (
            <button
              key={week}
              type="button"
              className={week === selectedWeek ? "week-button active" : "week-button"}
              onClick={() => onSelectWeek(week)}
            >
              W{week}
            </button>
          ))}
        </div>
      }
    >
      <p className="focus-copy">{focus.description}</p>
      <div className="weekly-grid">
        {days.map((day) => {
          const dayItems = plannedItems.filter((item) => item.week === selectedWeek && item.day === day.day);
          return (
            <article key={day.dateKey} className="day-column">
              <header className="day-header">
                <h3>{day.label}</h3>
              </header>
              <ul>
                {dayItems.length > 0 ? (
                  dayItems.map((item) => (
                    <li key={item.entryId} className={item.entryId === selectedEntryId ? "plan-item active" : "plan-item"}>
                      <button
                        type="button"
                        className={item.entryId === selectedEntryId ? "plan-item-button active" : "plan-item-button"}
                        onClick={() => setSelectedEntryId(item.entryId)}
                      >
                        <div className="plan-item-copy">
                          <strong>{item.item.lessonTitle}</strong>
                          <span>{item.item.course}</span>
                        </div>
                        <StatusBadge status={completedEntryIds.has(item.entryId) ? "complete" : getProgress(progressById, item.item.id).status} />
                      </button>
                    </li>
                  ))
                ) : (
                  <li className="empty-day">No planned item. Use this slot for review, songs, or clean repetitions.</li>
                )}
              </ul>
            </article>
          );
        })}
      </div>
      {selectedItem ? (
        <div ref={detailCardRef} className="detail-card-shell">
          <div className="detail-card-header">
            <div>
              <h3>{selectedItem.item.lessonTitle}</h3>
              <p>
                Week {selectedItem.week}
                {selectedItem.day ? `, day ${selectedItem.day}` : ""}
              </p>
            </div>
            <button type="button" className="secondary-button" onClick={() => setSelectedEntryId(null)}>
              Close
            </button>
          </div>
          <LessonCard
            item={selectedItem.item}
            progress={getProgress(progressById, selectedItem.item.id)}
            scheduledComplete={completedEntryIds.has(selectedItem.entryId)}
            onStatusChange={(status) => onStatusChange(selectedItem.entryId, selectedItem.item.id, status)}
            onNotesChange={(notes) => onItemNotesChange(selectedItem.item.id, notes)}
            onMarkPractised={() => onMarkPractised(selectedItem.item.id)}
          />
        </div>
      ) : null}
    </SectionCard>
  );
}

export function CoursesView({
  groupedCourses,
  progressById,
  onStatusChange,
  onItemNotesChange,
  onMarkPractised,
}: {
  groupedCourses: Map<string, Map<string, Map<string, ContentItem[]>>>;
  progressById: AppState["progressById"];
  onStatusChange: (itemId: string, status: ItemProgress["status"]) => void;
  onItemNotesChange: (itemId: string, notes: string) => void;
  onMarkPractised: (itemId: string) => void;
}) {
  return (
    <SectionCard title="Course library" subtitle="Browse by site, then course, then module. Collapse sections to keep large libraries readable.">
      <div className="accordion-stack">
        {Array.from(groupedCourses.entries()).map(([site, courseMap]) => (
          <details key={site} open className="accordion">
            <summary>{site}</summary>
            <div className="accordion-body">
              {Array.from(courseMap.entries()).map(([course, moduleMap]) => (
                <details key={course} open className="accordion nested">
                  <summary>{course}</summary>
                  <div className="accordion-body">
                    {Array.from(moduleMap.entries()).map(([module, items]) => (
                      <details key={module} className="accordion nested">
                        <summary>
                          {module} <span>{items.length} lessons</span>
                        </summary>
                        <div className="lesson-stack">
                          {items.map((item) => (
                            <LessonCard
                              key={item.id}
                              item={item}
                              progress={getProgress(progressById, item.id)}
                              compact
                              onStatusChange={(status) => onStatusChange(item.id, status)}
                              onNotesChange={(notes) => onItemNotesChange(item.id, notes)}
                              onMarkPractised={() => onMarkPractised(item.id)}
                            />
                          ))}
                        </div>
                      </details>
                    ))}
                  </div>
                </details>
              ))}
            </div>
          </details>
        ))}
      </div>
    </SectionCard>
  );
}

export function SongsView({
  songs,
  progressById,
  onStatusChange,
  onItemNotesChange,
  onMarkPractised,
}: {
  songs: ContentItem[];
  progressById: AppState["progressById"];
  onStatusChange: (itemId: string, status: ItemProgress["status"]) => void;
  onItemNotesChange: (itemId: string, notes: string) => void;
  onMarkPractised: (itemId: string) => void;
}) {
  const orderedSongs = [...songs].sort((left, right) => {
    return (
      songTitleOrder(left) - songTitleOrder(right) ||
      left.sortOrder - right.sortOrder ||
      left.lessonTitle.localeCompare(right.lessonTitle)
    );
  });

  return (
    <SectionCard title="Songs" subtitle="Keep repertoire separate from course lessons while using the same progress tracking.">
      <div className="lesson-stack">
        {orderedSongs.map((item) => (
          <LessonCard
            key={item.id}
            item={item}
            progress={getProgress(progressById, item.id)}
            onStatusChange={(status) => onStatusChange(item.id, status)}
            onNotesChange={(notes) => onItemNotesChange(item.id, notes)}
            onMarkPractised={() => onMarkPractised(item.id)}
          />
        ))}
      </div>
    </SectionCard>
  );
}

export function ProgressView({
  items,
  plannedItems,
  progressById,
  completedEntryIds,
}: {
  items: ContentItem[];
  plannedItems: PlannedItem[];
  progressById: AppState["progressById"];
  completedEntryIds: Set<string>;
}) {
  const totals = {
    lessons: items.filter((item) => item.type === "lesson").length,
    songs: items.filter((item) => item.type === "song").length,
    complete: Object.values(progressById).filter((item) => item.status === "complete").length,
    inProgress: Object.values(progressById).filter((item) => item.status === "in-progress").length,
  };

  const weekSummary = Array.from({ length: 12 }, (_, index) => index + 1).map((week) => {
    const weekItems = plannedItems.filter((item) => item.week === week);
    const completed = weekItems.filter((item) => completedEntryIds.has(item.entryId)).length;
    return {
      week,
      total: weekItems.length,
      completed,
    };
  });

  return (
    <SectionCard title="Progress" subtitle="A simple local summary of completion, work in progress, and where the current plan is moving.">
      <div className="stats-grid">
        <div className="stat-card">
          <strong>{totals.lessons}</strong>
          <span>Lessons tracked</span>
        </div>
        <div className="stat-card">
          <strong>{totals.songs}</strong>
          <span>Songs tracked</span>
        </div>
        <div className="stat-card">
          <strong>{totals.inProgress}</strong>
          <span>In progress</span>
        </div>
        <div className="stat-card">
          <strong>{totals.complete}</strong>
          <span>Complete</span>
        </div>
      </div>
      <div className="progress-bars">
        {weekSummary.map((entry) => {
          const percent = entry.total > 0 ? Math.round((entry.completed / entry.total) * 100) : 0;
          return (
            <div key={entry.week} className="progress-row">
              <div>
                <strong>Week {entry.week}</strong>
                <p>
                  {entry.completed}/{entry.total} complete
                </p>
              </div>
              <div className="bar-track">
                <div className="bar-fill" style={{ width: `${percent}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </SectionCard>
  );
}

export function SettingsView({
  importSummary,
  onImportFile,
  onReset,
}: {
  importSummary: AppState["importSummary"];
  onImportFile: (file: File) => void;
  onReset: () => void;
}) {
  return (
    <div className="split-grid">
      <SectionCard title="Import lessons from CSV" subtitle="Use the suggested column format. Bad rows are skipped with row-by-row feedback.">
        <label className="field">
          <span>Choose CSV file</span>
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) {
                onImportFile(file);
              }
              event.currentTarget.value = "";
            }}
          />
        </label>
        <a href="/sample-lessons.csv" className="link-button" download>
          Download sample CSV
        </a>
        {importSummary ? (
          <div className="import-summary">
            <p>
              Last import: <strong>{importSummary.source}</strong>
            </p>
            <p>
              Imported {importSummary.importedCount} rows, skipped {importSummary.skippedCount}.
            </p>
            {importSummary.errors.length > 0 ? (
              <ul className="error-list">
                {importSummary.errors.map((error, index) => (
                  <li key={`${error.row}-${index}`}>
                    Row {error.row}: {error.message}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="success-copy">No validation errors on the last import.</p>
            )}
          </div>
        ) : null}
      </SectionCard>

      <SectionCard title="Local-first settings" subtitle="Practice data is saved to a local JSON file so it survives normal browser storage cleanup.">
        <div className="settings-copy">
          <p>No authentication is required. Lesson links open as normal browser links, and the app does not attempt logins or scrape paid content.</p>
          <p>The local server writes your practice state to <code>data/app-state.json</code>. Use reset if you want to restore the bundled sample plan and clear that saved file.</p>
        </div>
        <button type="button" className="danger-button" onClick={onReset}>
          Reset local data
        </button>
      </SectionCard>
    </div>
  );
}
