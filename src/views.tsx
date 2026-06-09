import { useEffect, useMemo, useRef, useState } from "react";

import { WEEKLY_FOCUS } from "./constants";
import { LessonCard, SectionCard, StatusBadge } from "./components";
import { getPlannedDays } from "./lib/planner";
import type {
  AppState,
  ContentItem,
  DayProgress,
  ImportMode,
  ImportSummary,
  ItemProgress,
  LessonStatus,
  PlannedItem,
  PracticeHistoryEntry,
  PracticeSchedule,
} from "./types";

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

function getCurrentDayNumber() {
  const today = new Date().getDay();
  return today === 0 ? 7 : today;
}

function FilterToolbar({
  search,
  status,
  site,
  course,
  difficulty,
  tag,
  favouritesOnly,
  availableSites,
  availableCourses,
  availableDifficulties,
  availableTags,
  onChange,
}: {
  search: string;
  status: string;
  site: string;
  course: string;
  difficulty: string;
  tag: string;
  favouritesOnly: boolean;
  availableSites: string[];
  availableCourses: string[];
  availableDifficulties: string[];
  availableTags: string[];
  onChange: (patch: Partial<{ search: string; status: string; site: string; course: string; difficulty: string; tag: string; favouritesOnly: boolean }>) => void;
}) {
  return (
    <div className="filters-grid">
      <label className="field">
        <span>Search</span>
        <input value={search} onChange={(event) => onChange({ search: event.target.value })} placeholder="Search title, module, tag..." />
      </label>
      <label className="field">
        <span>Status</span>
        <select value={status} onChange={(event) => onChange({ status: event.target.value })}>
          <option value="">All</option>
          <option value="not-started">Not started</option>
          <option value="in-progress">In progress</option>
          <option value="complete">Complete</option>
        </select>
      </label>
      <label className="field">
        <span>Site</span>
        <select value={site} onChange={(event) => onChange({ site: event.target.value })}>
          <option value="">All</option>
          {availableSites.map((entry) => (
            <option key={entry} value={entry}>
              {entry}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>Course</span>
        <select value={course} onChange={(event) => onChange({ course: event.target.value })}>
          <option value="">All</option>
          {availableCourses.map((entry) => (
            <option key={entry} value={entry}>
              {entry}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>Difficulty</span>
        <select value={difficulty} onChange={(event) => onChange({ difficulty: event.target.value })}>
          <option value="">All</option>
          {availableDifficulties.map((entry) => (
            <option key={entry} value={entry}>
              {entry}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>Tag</span>
        <select value={tag} onChange={(event) => onChange({ tag: event.target.value })}>
          <option value="">All</option>
          {availableTags.map((entry) => (
            <option key={entry} value={entry}>
              {entry}
            </option>
          ))}
        </select>
      </label>
      <label className="toggle-field">
        <input type="checkbox" checked={favouritesOnly} onChange={(event) => onChange({ favouritesOnly: event.target.checked })} />
        <span>Favourites only</span>
      </label>
    </div>
  );
}

export function TodayView({
  activeSchedule,
  recommendedEntryId,
  recommendedItem,
  weekItems,
  selectedFocusEntryId,
  currentWeek,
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
  onToggleFavourite,
  onLogPractice,
}: {
  activeSchedule: PracticeSchedule | null;
  recommendedEntryId: string | null;
  recommendedItem: ContentItem | null;
  weekItems: PlannedItem[];
  selectedFocusEntryId: string | null;
  currentWeek: number;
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
  onToggleFavourite: (itemId: string) => void;
  onLogPractice: (
    itemId: string,
    scheduleId: string | null,
    payload: { date: string; minutesPractised: number | null; notes: string; completionStatus: LessonStatus },
  ) => void;
}) {
  const focus = WEEKLY_FOCUS[currentWeek];
  const todayItems = weekItems.filter((item) => item.day === getCurrentDayNumber());
  const practiceItems = todayItems.length > 0 ? todayItems : weekItems.slice(0, 3);
  const selectedFocusItem = practiceItems.find((item) => item.entryId === selectedFocusEntryId) ?? practiceItems[0] ?? null;

  return (
    <div className="view-grid">
      <SectionCard
        title="What should I practise now?"
        subtitle={activeSchedule ? `${activeSchedule.name} · Week ${currentWeek}: ${focus.title}` : `Week ${currentWeek}: ${focus.title}`}
        action={activeSchedule ? <span className="week-chip">{activeSchedule.name}</span> : null}
      >
        <p className="focus-copy">{focus.description}</p>
        {recommendedItem && recommendedEntryId ? (
          <LessonCard
            item={recommendedItem}
            progress={getProgress(appState.progressById, recommendedItem.id)}
            scheduledComplete={completedEntryIds.has(recommendedEntryId)}
            showScheduleMeta={<span>Recommended from the active schedule</span>}
            onStatusChange={(status) => onStatusChange(recommendedEntryId, recommendedItem.id, status)}
            onNotesChange={(notes) => onItemNotesChange(recommendedItem.id, notes)}
            onMarkPractised={() => onMarkPractised(recommendedItem.id)}
            onToggleFavourite={() => onToggleFavourite(recommendedItem.id)}
            onLogPractice={(payload) => onLogPractice(recommendedItem.id, activeSchedule?.id ?? null, payload)}
          />
        ) : (
          <div className="empty-state">
            <h3>No active schedule item right now</h3>
            <p>Keep the checklist moving, log today’s practice, or add more items to the active schedule.</p>
          </div>
        )}
      </SectionCard>

      <div className="split-grid">
        <SectionCard title="Practice checklist" subtitle="Daily habits for the current week">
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
          <label className="field">
            <span>Daily notes</span>
            <textarea
              rows={6}
              value={dayProgress.notes}
              onChange={(event) => onDayNotesChange(event.target.value)}
              placeholder="Write what felt strong, what needs repetition, and what to start with next time."
            />
          </label>
        </SectionCard>

        <SectionCard title="Current focus" subtitle="Planned items for today or the current week">
          <div className="focus-carousel-header">
            <button type="button" className="secondary-button" onClick={() => onStepFocus(-1)} disabled={practiceItems.length <= 1}>
              Previous
            </button>
            <span className="week-chip">
              {practiceItems.length > 0 ? `${Math.max(practiceItems.findIndex((item) => item.entryId === selectedFocusItem?.entryId), 0) + 1} / ${practiceItems.length}` : "No items"}
            </span>
            <button type="button" className="secondary-button" onClick={() => onStepFocus(1)} disabled={practiceItems.length <= 1}>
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
                  <span className="focus-item-meta">
                    W{item.week ?? "?"} / D{item.day ?? "?"}
                    {item.practiceFocus ? ` · ${item.practiceFocus}` : ""}
                  </span>
                  <StatusBadge status={completedEntryIds.has(item.entryId) ? "complete" : getProgress(appState.progressById, item.item.id).status} />
                </button>
              </li>
            ))}
          </ul>
          {selectedFocusItem ? (
            <LessonCard
              item={selectedFocusItem.item}
              progress={getProgress(appState.progressById, selectedFocusItem.item.id)}
              compact
              scheduledComplete={completedEntryIds.has(selectedFocusItem.entryId)}
              showScheduleMeta={
                <span>
                  W{selectedFocusItem.week ?? "?"} / D{selectedFocusItem.day ?? "?"}
                  {selectedFocusItem.targetMinutes ? ` · target ${selectedFocusItem.targetMinutes} min` : ""}
                </span>
              }
              onStatusChange={(status) => onStatusChange(selectedFocusItem.entryId, selectedFocusItem.item.id, status)}
              onNotesChange={(notes) => onItemNotesChange(selectedFocusItem.item.id, notes)}
              onMarkPractised={() => onMarkPractised(selectedFocusItem.item.id)}
              onToggleFavourite={() => onToggleFavourite(selectedFocusItem.item.id)}
            />
          ) : null}
        </SectionCard>
      </div>
    </div>
  );
}

export function WeeklyPlanView({
  activeSchedule,
  plannedItems,
  currentWeek,
  selectedWeek,
  onSelectWeek,
  progressById,
  completedEntryIds,
  onStatusChange,
  onItemNotesChange,
  onMarkPractised,
  onToggleFavourite,
  onLogPractice,
}: {
  activeSchedule: PracticeSchedule | null;
  plannedItems: PlannedItem[];
  currentWeek: number;
  selectedWeek: number;
  onSelectWeek: (week: number) => void;
  progressById: AppState["progressById"];
  completedEntryIds: Set<string>;
  onStatusChange: (entryId: string, itemId: string, status: ItemProgress["status"]) => void;
  onItemNotesChange: (itemId: string, notes: string) => void;
  onMarkPractised: (itemId: string) => void;
  onToggleFavourite: (itemId: string) => void;
  onLogPractice: (
    itemId: string,
    scheduleId: string | null,
    payload: { date: string; minutesPractised: number | null; notes: string; completionStatus: LessonStatus },
  ) => void;
}) {
  const days = getPlannedDays(selectedWeek);
  const focus = WEEKLY_FOCUS[selectedWeek];
  const [selectedEntryId, setSelectedEntryId] = useState<string | null>(null);
  const detailCardRef = useRef<HTMLDivElement | null>(null);
  const selectedItem = plannedItems.find((item) => item.entryId === selectedEntryId && item.week === selectedWeek) ?? null;

  useEffect(() => {
    if (!selectedItem) {
      setSelectedEntryId(null);
    }
  }, [selectedItem]);

  useEffect(() => {
    if (selectedItem && detailCardRef.current) {
      detailCardRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [selectedItem]);

  return (
    <SectionCard
      title="Weekly plan"
      subtitle={activeSchedule ? `Active schedule: ${activeSchedule.name}. Current recommended week: ${currentWeek}.` : `Current recommended week: ${currentWeek}.`}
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
                          <span>{item.practiceFocus || item.item.course}</span>
                        </div>
                        <StatusBadge status={completedEntryIds.has(item.entryId) ? "complete" : getProgress(progressById, item.item.id).status} />
                      </button>
                    </li>
                  ))
                ) : (
                  <li className="empty-day">No planned item. Use this slot for review or add something from the schedule builder.</li>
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
                Week {selectedItem.week ?? "?"}
                {selectedItem.day ? `, day ${selectedItem.day}` : ""}
                {selectedItem.targetMinutes ? ` · target ${selectedItem.targetMinutes} min` : ""}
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
            showScheduleMeta={<span>{selectedItem.practiceFocus || "No practice focus set"}</span>}
            onStatusChange={(status) => onStatusChange(selectedItem.entryId, selectedItem.item.id, status)}
            onNotesChange={(notes) => onItemNotesChange(selectedItem.item.id, notes)}
            onMarkPractised={() => onMarkPractised(selectedItem.item.id)}
            onToggleFavourite={() => onToggleFavourite(selectedItem.item.id)}
            onLogPractice={(payload) => onLogPractice(selectedItem.item.id, activeSchedule?.id ?? null, payload)}
          />
        </div>
      ) : null}
    </SectionCard>
  );
}

export function CoursesView({
  items,
  progressById,
  onStatusChange,
  onItemNotesChange,
  onMarkPractised,
  onToggleFavourite,
  onLogPractice,
}: {
  items: ContentItem[];
  progressById: AppState["progressById"];
  onStatusChange: (itemId: string, status: ItemProgress["status"]) => void;
  onItemNotesChange: (itemId: string, notes: string) => void;
  onMarkPractised: (itemId: string) => void;
  onToggleFavourite: (itemId: string) => void;
  onLogPractice: (
    itemId: string,
    scheduleId: string | null,
    payload: { date: string; minutesPractised: number | null; notes: string; completionStatus: LessonStatus },
  ) => void;
}) {
  const [filters, setFilters] = useState({
    search: "",
    status: "",
    site: "",
    course: "",
    difficulty: "",
    tag: "",
    favouritesOnly: false,
  });

  const lessonItems = items.filter((item) => item.type === "lesson");
  const filteredItems = lessonItems.filter((item) => {
    const progress = getProgress(progressById, item.id);
    const haystack = `${item.lessonTitle} ${item.module} ${item.course} ${item.site} ${item.tags.join(" ")}`.toLowerCase();
    return (
      (!filters.search || haystack.includes(filters.search.toLowerCase())) &&
      (!filters.status || progress.status === filters.status) &&
      (!filters.site || item.site === filters.site) &&
      (!filters.course || item.course === filters.course) &&
      (!filters.difficulty || item.difficulty === filters.difficulty) &&
      (!filters.tag || item.tags.includes(filters.tag)) &&
      (!filters.favouritesOnly || item.isFavourite)
    );
  });

  const grouped = useMemo(() => {
    const groupedCourses = new Map<string, Map<string, Map<string, ContentItem[]>>>();
    for (const item of filteredItems) {
      const courseMap = groupedCourses.get(item.site) ?? new Map<string, Map<string, ContentItem[]>>();
      const moduleMap = courseMap.get(item.course) ?? new Map<string, ContentItem[]>();
      const entries = moduleMap.get(item.module) ?? [];
      entries.push(item);
      moduleMap.set(item.module, entries);
      courseMap.set(item.course, moduleMap);
      groupedCourses.set(item.site, courseMap);
    }
    return groupedCourses;
  }, [filteredItems]);

  return (
    <SectionCard title="Course library" subtitle="Browse lessons, filter aggressively, and keep favourites easy to find.">
      <FilterToolbar
        {...filters}
        availableSites={Array.from(new Set(lessonItems.map((item) => item.site))).sort()}
        availableCourses={Array.from(new Set(lessonItems.map((item) => item.course))).sort()}
        availableDifficulties={Array.from(new Set(lessonItems.map((item) => item.difficulty))).sort()}
        availableTags={Array.from(new Set(lessonItems.flatMap((item) => item.tags))).sort()}
        onChange={(patch) => setFilters((current) => ({ ...current, ...patch }))}
      />
      <div className="accordion-stack">
        {Array.from(grouped.entries()).map(([site, courseMap]) => (
          <details key={site} open className="accordion">
            <summary>{site}</summary>
            <div className="accordion-body">
              {Array.from(courseMap.entries()).map(([course, moduleMap]) => (
                <details key={course} open className="accordion nested">
                  <summary>{course}</summary>
                  <div className="accordion-body">
                    {Array.from(moduleMap.entries()).map(([module, moduleItems]) => (
                      <details key={module} className="accordion nested">
                        <summary>
                          {module} <span>{moduleItems.length} lessons</span>
                        </summary>
                        <div className="lesson-stack">
                          {moduleItems.map((item) => (
                            <LessonCard
                              key={item.id}
                              item={item}
                              progress={getProgress(progressById, item.id)}
                              onStatusChange={(status) => onStatusChange(item.id, status)}
                              onNotesChange={(notes) => onItemNotesChange(item.id, notes)}
                              onMarkPractised={() => onMarkPractised(item.id)}
                              onToggleFavourite={() => onToggleFavourite(item.id)}
                              onLogPractice={(payload) => onLogPractice(item.id, null, payload)}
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
  onToggleFavourite,
  onLogPractice,
}: {
  songs: ContentItem[];
  progressById: AppState["progressById"];
  onStatusChange: (itemId: string, status: ItemProgress["status"]) => void;
  onItemNotesChange: (itemId: string, notes: string) => void;
  onMarkPractised: (itemId: string) => void;
  onToggleFavourite: (itemId: string) => void;
  onLogPractice: (
    itemId: string,
    scheduleId: string | null,
    payload: { date: string; minutesPractised: number | null; notes: string; completionStatus: LessonStatus },
  ) => void;
}) {
  const [filters, setFilters] = useState({
    search: "",
    status: "",
    site: "",
    course: "",
    difficulty: "",
    tag: "",
    favouritesOnly: false,
  });

  const filteredSongs = songs
    .filter((item) => {
      const progress = getProgress(progressById, item.id);
      const haystack = `${item.lessonTitle} ${item.module} ${item.course} ${item.site} ${item.tags.join(" ")}`.toLowerCase();
      return (
        (!filters.search || haystack.includes(filters.search.toLowerCase())) &&
        (!filters.status || progress.status === filters.status) &&
        (!filters.site || item.site === filters.site) &&
        (!filters.course || item.course === filters.course) &&
        (!filters.difficulty || item.difficulty === filters.difficulty) &&
        (!filters.tag || item.tags.includes(filters.tag)) &&
        (!filters.favouritesOnly || item.isFavourite)
      );
    })
    .sort((left, right) => {
      return songTitleOrder(left) - songTitleOrder(right) || left.sortOrder - right.sortOrder || left.lessonTitle.localeCompare(right.lessonTitle);
    });

  return (
    <SectionCard title="Songs" subtitle="Separate the repertoire list from course lessons, but use the same tracking tools.">
      <FilterToolbar
        {...filters}
        availableSites={Array.from(new Set(songs.map((item) => item.site))).sort()}
        availableCourses={Array.from(new Set(songs.map((item) => item.course))).sort()}
        availableDifficulties={Array.from(new Set(songs.map((item) => item.difficulty))).sort()}
        availableTags={Array.from(new Set(songs.flatMap((item) => item.tags))).sort()}
        onChange={(patch) => setFilters((current) => ({ ...current, ...patch }))}
      />
      <div className="lesson-stack">
        {filteredSongs.map((item) => (
          <LessonCard
            key={item.id}
            item={item}
            progress={getProgress(progressById, item.id)}
            onStatusChange={(status) => onStatusChange(item.id, status)}
            onNotesChange={(notes) => onItemNotesChange(item.id, notes)}
            onMarkPractised={() => onMarkPractised(item.id)}
            onToggleFavourite={() => onToggleFavourite(item.id)}
            onLogPractice={(payload) => onLogPractice(item.id, null, payload)}
          />
        ))}
      </div>
    </SectionCard>
  );
}

export function SchedulesView({
  schedules,
  activeScheduleId,
  items,
  scheduleEntries,
  onCreateSchedule,
  onUpdateSchedule,
  onSetActiveSchedule,
  onUpsertScheduleEntry,
  onRemoveScheduleEntry,
  onMoveScheduleEntry,
}: {
  schedules: PracticeSchedule[];
  activeScheduleId: string | null;
  items: ContentItem[];
  scheduleEntries: PlannedItem[];
  onCreateSchedule: (name: string, description: string) => void;
  onUpdateSchedule: (scheduleId: string, patch: { name: string; description: string }) => void;
  onSetActiveSchedule: (scheduleId: string) => void;
  onUpsertScheduleEntry: (
    scheduleId: string,
    itemId: string,
    patch: { week: number | null; day: number | null; sortOrder: number; practiceFocus: string; targetMinutes: number | null },
  ) => void;
  onRemoveScheduleEntry: (entryId: string) => void;
  onMoveScheduleEntry: (entryId: string, direction: -1 | 1) => void;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [selectedItemId, setSelectedItemId] = useState(items[0]?.id ?? "");
  const [week, setWeek] = useState("1");
  const [day, setDay] = useState("1");
  const [sortOrder, setSortOrder] = useState("1");
  const [practiceFocus, setPracticeFocus] = useState("");
  const [targetMinutes, setTargetMinutes] = useState("");
  const activeScheduleEntries = scheduleEntries.filter((entry) => entry.scheduleId === activeScheduleId);

  return (
    <div className="split-grid">
      <SectionCard title="Schedules" subtitle="Create named schedules and switch which one drives Today and Weekly Plan.">
        <div className="schedule-list">
          {schedules.map((schedule) => (
            <div key={schedule.id} className={schedule.id === activeScheduleId ? "schedule-card active" : "schedule-card"}>
              <div className="schedule-card-header">
                <div>
                  <h3>{schedule.name}</h3>
                  <p>{schedule.description || "No description yet."}</p>
                </div>
                {!schedule.active ? (
                  <button type="button" className="secondary-button" onClick={() => onSetActiveSchedule(schedule.id)}>
                    Make active
                  </button>
                ) : (
                  <span className="pill favourite">Active</span>
                )}
              </div>
              <div className="schedule-meta-grid">
                <label className="field">
                  <span>Name</span>
                  <input value={schedule.name} onChange={(event) => onUpdateSchedule(schedule.id, { name: event.target.value, description: schedule.description })} />
                </label>
                <label className="field field-full">
                  <span>Description</span>
                  <textarea
                    rows={2}
                    value={schedule.description}
                    onChange={(event) => onUpdateSchedule(schedule.id, { name: schedule.name, description: event.target.value })}
                  />
                </label>
              </div>
            </div>
          ))}
        </div>
        <div className="create-schedule-form">
          <label className="field">
            <span>New schedule name</span>
            <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Technique refresh block" />
          </label>
          <label className="field">
            <span>Description</span>
            <input value={description} onChange={(event) => setDescription(event.target.value)} placeholder="What this schedule is for" />
          </label>
          <button
            type="button"
            className="secondary-button"
            onClick={() => {
              if (!name.trim()) {
                return;
              }
              onCreateSchedule(name.trim(), description.trim());
              setName("");
              setDescription("");
            }}
          >
            Create schedule
          </button>
        </div>
      </SectionCard>

      <SectionCard title="Schedule builder" subtitle="Add reusable library items to the active schedule and place them by week and day.">
        {activeScheduleId ? (
          <>
            <div className="builder-form">
              <label className="field field-full">
                <span>Library item</span>
                <select value={selectedItemId} onChange={(event) => setSelectedItemId(event.target.value)}>
                  {items.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.lessonTitle} · {item.course}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Week</span>
                <input value={week} onChange={(event) => setWeek(event.target.value)} type="number" min="1" />
              </label>
              <label className="field">
                <span>Day</span>
                <input value={day} onChange={(event) => setDay(event.target.value)} type="number" min="1" max="7" />
              </label>
              <label className="field">
                <span>Order</span>
                <input value={sortOrder} onChange={(event) => setSortOrder(event.target.value)} type="number" min="0" />
              </label>
              <label className="field">
                <span>Target minutes</span>
                <input value={targetMinutes} onChange={(event) => setTargetMinutes(event.target.value)} type="number" min="0" />
              </label>
              <label className="field field-full">
                <span>Practice focus</span>
                <input value={practiceFocus} onChange={(event) => setPracticeFocus(event.target.value)} placeholder="Muting, chord tones, timing..." />
              </label>
              <button
                type="button"
                className="secondary-button"
                onClick={() => {
                  if (!selectedItemId) {
                    return;
                  }
                  onUpsertScheduleEntry(activeScheduleId, selectedItemId, {
                    week: week.trim() ? Number(week) : null,
                    day: day.trim() ? Number(day) : null,
                    sortOrder: sortOrder.trim() ? Number(sortOrder) : 0,
                    practiceFocus: practiceFocus.trim(),
                    targetMinutes: targetMinutes.trim() ? Number(targetMinutes) : null,
                  });
                }}
              >
                Add to active schedule
              </button>
            </div>

            <div className="scheduled-items-list">
              {activeScheduleEntries.map((entry) => (
                <div key={entry.entryId} className="scheduled-item-row">
                  <div>
                    <strong>{entry.item.lessonTitle}</strong>
                    <p>
                      W{entry.week ?? "?"} / D{entry.day ?? "?"} / #{entry.sortOrder}
                      {entry.practiceFocus ? ` · ${entry.practiceFocus}` : ""}
                      {entry.targetMinutes ? ` · ${entry.targetMinutes} min` : ""}
                    </p>
                  </div>
                  <div className="scheduled-item-actions">
                    <button type="button" className="ghost-button" onClick={() => onMoveScheduleEntry(entry.entryId, -1)}>
                      Up
                    </button>
                    <button type="button" className="ghost-button" onClick={() => onMoveScheduleEntry(entry.entryId, 1)}>
                      Down
                    </button>
                    <button type="button" className="danger-button subtle" onClick={() => onRemoveScheduleEntry(entry.entryId)}>
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="empty-state">
            <h3>No active schedule</h3>
            <p>Create a schedule first, then place lessons and songs into it.</p>
          </div>
        )}
      </SectionCard>
    </div>
  );
}

export function ProgressView({
  items,
  plannedItems,
  progressById,
  completedEntryIds,
  practiceHistory,
  schedules,
}: {
  items: ContentItem[];
  plannedItems: PlannedItem[];
  progressById: AppState["progressById"];
  completedEntryIds: Set<string>;
  practiceHistory: PracticeHistoryEntry[];
  schedules: PracticeSchedule[];
}) {
  const totals = {
    lessons: items.filter((item) => item.type === "lesson").length,
    songs: items.filter((item) => item.type === "song").length,
    favourites: items.filter((item) => item.isFavourite).length,
    complete: Object.values(progressById).filter((item) => item.status === "complete").length,
    inProgress: Object.values(progressById).filter((item) => item.status === "in-progress").length,
  };

  const historyRows = practiceHistory
    .map((entry) => ({
      ...entry,
      item: items.find((item) => item.id === entry.itemId) ?? null,
      schedule: schedules.find((schedule) => schedule.id === entry.scheduleId) ?? null,
    }))
    .sort((left, right) => right.date.localeCompare(left.date) || right.createdAt.localeCompare(left.createdAt));

  const weekSummary = Array.from({ length: 12 }, (_, index) => index + 1).map((week) => {
    const weekItems = plannedItems.filter((item) => item.week === week);
    const completed = weekItems.filter((item) => completedEntryIds.has(item.entryId)).length;
    return { week, total: weekItems.length, completed };
  });

  return (
    <div className="split-grid">
      <SectionCard title="Progress" subtitle="Local summary of what is tracked, active, complete, and favourited.">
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
          <div className="stat-card">
            <strong>{totals.favourites}</strong>
            <span>Favourites</span>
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

      <SectionCard title="Practice history" subtitle="Quick local log of what was practised, for how long, and in which schedule.">
        <div className="history-list">
          {historyRows.length > 0 ? (
            historyRows.map((entry) => (
              <article key={entry.id} className="history-card">
                <div className="history-card-topline">
                  <div>
                    <strong>{entry.item?.lessonTitle ?? "Unknown item"}</strong>
                    <p>
                      {entry.date}
                      {entry.schedule ? ` · ${entry.schedule.name}` : ""}
                    </p>
                  </div>
                  <StatusBadge status={entry.completionStatus} />
                </div>
                <p>{entry.minutesPractised ? `${entry.minutesPractised} minutes` : "Minutes not recorded"}</p>
                {entry.notes ? <p>{entry.notes}</p> : null}
              </article>
            ))
          ) : (
            <div className="empty-state">
              <h3>No practice history yet</h3>
              <p>Use the log practice actions from Today, Weekly Plan, Courses, or Songs to start building a local history.</p>
            </div>
          )}
        </div>
      </SectionCard>
    </div>
  );
}

export function SettingsView({
  importSummary,
  onImportFile,
  onReset,
}: {
  importSummary: ImportSummary | null;
  onImportFile: (file: File, mode: ImportMode) => void;
  onReset: () => void;
}) {
  const [mode, setMode] = useState<ImportMode>("merge");

  return (
    <div className="split-grid">
      <SectionCard title="Import lessons from CSV" subtitle="Choose merge or replace. Rows without week/day stay unscheduled until you place them manually.">
        <label className="field">
          <span>Import mode</span>
          <select value={mode} onChange={(event) => setMode(event.target.value as ImportMode)}>
            <option value="merge">Merge with existing data</option>
            <option value="replace">Replace existing data</option>
          </select>
        </label>
        <label className="field">
          <span>Choose CSV file</span>
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) {
                onImportFile(file, mode);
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
              Last import: <strong>{importSummary.source}</strong> ({importSummary.mode})
            </p>
            <p>
              Processed {importSummary.rowsProcessed} rows. Added {importSummary.addedCount}, updated {importSummary.updatedCount}, skipped {importSummary.skippedCount}, invalid {importSummary.invalidCount}.
            </p>
            <p>
              Scheduled {importSummary.scheduledCount} rows, kept {importSummary.unscheduledCount} as library-only items.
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
          <p>The local server writes your practice state to <code>data/app-state.json</code>. Back up that file before risky changes or copy it elsewhere to keep a local snapshot.</p>
          <p>Replace import clears imported library, imported schedule placements, and local tracking tied to that imported dataset. Merge preserves user progress, notes, favourites, history, and other schedules.</p>
        </div>
        <button type="button" className="danger-button" onClick={onReset}>
          Reset local data
        </button>
      </SectionCard>
    </div>
  );
}
