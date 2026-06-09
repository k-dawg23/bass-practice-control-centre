import { SAMPLE_CSV } from "../data/sampleCsv";
import LEGACY_SCHEDULE_CSV from "../data/legacy-schedule.csv?raw";
import { applyCsvImport, parseCsvContent } from "./csv";
import type {
  AppState,
  ContentItem,
  DayProgress,
  ItemProgress,
  PracticeHistoryEntry,
  PracticeSchedule,
  ScheduleEntry,
} from "../types";

const API_BASE = import.meta.env.DEV ? "http://127.0.0.1:8787" : "";
const STATE_ENDPOINT = `${API_BASE}/api/state`;

const DEFAULT_SCHEDULE_ID = "schedule:default-import";

type LegacyContentItem = ContentItem & {
  week?: number | null;
  day?: number | null;
  sortOrder?: number;
  tags?: string[];
  isFavourite?: boolean;
};

type LegacyAppState = Omit<AppState, "schedules" | "scheduleEntries" | "practiceHistory" | "items"> & {
  items: LegacyContentItem[];
  schedules?: PracticeSchedule[];
  scheduleEntries?: Array<
    Omit<ScheduleEntry, "scheduleId" | "practiceFocus" | "targetMinutes"> & {
      scheduleId?: string;
      practiceFocus?: string;
      targetMinutes?: number | null;
    }
  >;
  practiceHistory?: PracticeHistoryEntry[];
  completedEntryIds?: string[];
};

function inferSortOrder(item: LegacyContentItem, index: number): number {
  if (typeof item.sortOrder === "number" && Number.isFinite(item.sortOrder)) {
    return item.sortOrder;
  }

  const songMatch = item.lessonTitle.match(/^Song\s+(\d+)\b/i);
  if (songMatch) {
    return Number(songMatch[1]);
  }

  const numberedMatch = item.lessonTitle.match(/^(?:L|Lesson|Day|Unit)\s*[- ]?(\d+)\b/i);
  if (numberedMatch) {
    return Number(numberedMatch[1]);
  }

  return index;
}

function normalizeItem(item: LegacyContentItem, index: number): ContentItem {
  const tags = Array.isArray(item.tags) && item.tags.length > 0 ? item.tags : [item.skillArea || (item.type === "song" ? "Songs" : "General")];
  return {
    ...item,
    sortOrder: inferSortOrder(item, index),
    tags,
    skillArea: item.skillArea || tags[0],
    isFavourite: Boolean(item.isFavourite),
  };
}

function buildDefaultSchedule(now: string): PracticeSchedule {
  return {
    id: DEFAULT_SCHEDULE_ID,
    name: "Imported Schedule",
    description: "Migrated from the original single V1 plan.",
    active: true,
    weekCount: 1,
    createdAt: now,
    updatedAt: now,
  };
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function normalizeUrl(value: string) {
  return value.trim().replace(/\/+$/g, "").toLowerCase();
}

function getCompositeKey(item: Pick<ContentItem, "type" | "site" | "course" | "module" | "lessonTitle">) {
  return [item.type, item.site, item.course, item.module, item.lessonTitle].map((value) => slugify(value)).join("|");
}

export function createDefaultState(): AppState {
  const emptyState: AppState = {
    items: [],
    schedules: [],
    scheduleEntries: [],
    progressById: {},
    completedEntryIds: [],
    dayProgress: {},
    practiceHistory: [],
    importSummary: null,
  };

  return applyCsvImport({
    csvText: SAMPLE_CSV,
    source: "Bundled sample CSV",
    mode: "replace",
    state: emptyState,
  });
}

export async function loadState(): Promise<AppState | null> {
  const response = await fetch(STATE_ENDPOINT);

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new Error("Could not load saved practice data.");
  }

  return normalizeState((await response.json()) as AppState | LegacyAppState);
}

export async function saveState(state: AppState) {
  const response = await fetch(STATE_ENDPOINT, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(state),
  });

  if (!response.ok) {
    throw new Error("Could not save practice data.");
  }
}

export async function clearState() {
  const response = await fetch(STATE_ENDPOINT, {
    method: "DELETE",
  });

  if (!response.ok && response.status !== 204) {
    throw new Error("Could not clear practice data.");
  }
}

function normalizeSchedules(schedules: PracticeSchedule[] | undefined, fallbackTimestamp: string) {
  const base = Array.isArray(schedules) && schedules.length > 0 ? schedules : [buildDefaultSchedule(fallbackTimestamp)];
  const activeId = base.find((schedule) => schedule.active)?.id ?? base[0].id;

  return base.map((schedule, index) => ({
    id: schedule.id || `${DEFAULT_SCHEDULE_ID}-${index + 1}`,
    name: schedule.name || `Schedule ${index + 1}`,
    description: schedule.description || "",
    active: schedule.id === activeId || (!schedule.id && index === 0),
    weekCount: typeof schedule.weekCount === "number" && Number.isFinite(schedule.weekCount) ? Math.max(1, Math.floor(schedule.weekCount)) : 1,
    createdAt: schedule.createdAt || fallbackTimestamp,
    updatedAt: schedule.updatedAt || fallbackTimestamp,
  }));
}

function applyScheduleWeekCounts(schedules: PracticeSchedule[], scheduleEntries: ScheduleEntry[]) {
  const maxWeeksBySchedule = new Map<string, number>();

  for (const entry of scheduleEntries) {
    const week = entry.week ?? 1;
    const existing = maxWeeksBySchedule.get(entry.scheduleId) ?? 1;
    maxWeeksBySchedule.set(entry.scheduleId, Math.max(existing, week));
  }

  return schedules.map((schedule) => ({
    ...schedule,
    weekCount: Math.max(schedule.weekCount || 1, maxWeeksBySchedule.get(schedule.id) ?? 1),
  }));
}

function normalizeScheduleEntries(
  state: AppState | LegacyAppState,
  items: ContentItem[],
  schedules: PracticeSchedule[],
): ScheduleEntry[] {
  const fallbackScheduleId = schedules.find((schedule) => schedule.active)?.id ?? schedules[0].id;
  const itemIds = new Set(items.map((item) => item.id));

  if (Array.isArray((state as LegacyAppState).scheduleEntries)) {
    return ((state as LegacyAppState).scheduleEntries ?? [])
      .filter((entry) => itemIds.has(entry.itemId))
      .map((entry) => ({
        id: entry.id,
        scheduleId: entry.scheduleId || fallbackScheduleId,
        itemId: entry.itemId,
        week: entry.week ?? null,
        day: entry.day ?? null,
        sortOrder: typeof entry.sortOrder === "number" ? entry.sortOrder : 0,
        practiceFocus: entry.practiceFocus || "",
        targetMinutes: typeof entry.targetMinutes === "number" ? entry.targetMinutes : null,
      }));
  }

  const legacyItems = (state as LegacyAppState).items;
  return legacyItems
    .filter((item) => item.week !== null && item.week !== undefined)
    .map((item, index) => ({
      id: `${fallbackScheduleId}::${item.id}::${item.week}:${item.day ?? "x"}:${item.sortOrder ?? index}`,
      scheduleId: fallbackScheduleId,
      itemId: item.id,
      week: item.week ?? null,
      day: item.day ?? null,
      sortOrder: inferSortOrder(item, index),
      practiceFocus: "",
      targetMinutes: item.estimatedMinutes ?? null,
    }));
}

function recoverScheduleEntries(items: ContentItem[], schedules: PracticeSchedule[]) {
  const fallbackScheduleId = schedules.find((schedule) => schedule.active)?.id ?? schedules[0]?.id;
  if (!fallbackScheduleId || items.length === 0) {
    return [];
  }

  const byUrl = new Map(items.map((item) => [normalizeUrl(item.url), item.id]));
  const byComposite = new Map(items.map((item) => [getCompositeKey(item), item.id]));
  const parsed = parseCsvContent(LEGACY_SCHEDULE_CSV);

  return parsed.rows
    .filter((row) => row.schedulePlacement)
    .map((row) => {
      const matchedItemId =
        byUrl.get(normalizeUrl(row.item.url)) ??
        byComposite.get(getCompositeKey(row.item)) ??
        null;

      if (!matchedItemId || !row.schedulePlacement) {
        return null;
      }

      return {
        id: `${fallbackScheduleId}::${matchedItemId}::${row.schedulePlacement.week ?? "x"}:${row.schedulePlacement.day ?? "x"}:${row.schedulePlacement.sortOrder}:${row.rowNumber}`,
        scheduleId: fallbackScheduleId,
        itemId: matchedItemId,
        week: row.schedulePlacement.week,
        day: row.schedulePlacement.day,
        sortOrder: row.schedulePlacement.sortOrder,
        practiceFocus: row.schedulePlacement.practiceFocus,
        targetMinutes: row.schedulePlacement.targetMinutes,
      };
    })
    .filter((entry): entry is ScheduleEntry => entry !== null);
}

function normalizeImportSummary(state: AppState | LegacyAppState) {
  if (!state.importSummary) {
    return null;
  }

  const summary = state.importSummary as LegacyAppState["importSummary"] & {
    rowsProcessed?: number;
    addedCount?: number;
    updatedCount?: number;
    invalidCount?: number;
    scheduledCount?: number;
    unscheduledCount?: number;
    importedCount?: number;
  };

  return {
    mode: "merge" as const,
    rowsProcessed: summary.rowsProcessed ?? ((summary.importedCount ?? 0) + summary.skippedCount),
    addedCount: summary.addedCount ?? summary.importedCount ?? 0,
    updatedCount: summary.updatedCount ?? 0,
    skippedCount: summary.skippedCount,
    invalidCount: summary.invalidCount ?? summary.errors.length,
    scheduledCount: summary.scheduledCount ?? 0,
    unscheduledCount: summary.unscheduledCount ?? 0,
    errors: summary.errors,
    importedAt: summary.importedAt,
    source: summary.source,
  };
}

export function normalizeState(state: AppState | LegacyAppState): AppState {
  const now = new Date().toISOString();
  const items = (state.items as LegacyContentItem[])
    .map((item, index) => normalizeItem(item, index))
    .sort((left, right) => left.sortOrder - right.sortOrder || left.lessonTitle.localeCompare(right.lessonTitle));
  const normalizedSchedules = normalizeSchedules((state as LegacyAppState).schedules, now);
  const normalizedEntries = normalizeScheduleEntries(state, items, normalizedSchedules);
  const scheduleEntries = normalizedEntries.length > 0 ? normalizedEntries : recoverScheduleEntries(items, normalizedSchedules);
  const schedules = applyScheduleWeekCounts(normalizedSchedules, scheduleEntries);

  return {
    items,
    schedules,
    scheduleEntries,
    progressById: state.progressById ?? {},
    completedEntryIds: Array.isArray(state.completedEntryIds) ? state.completedEntryIds : [],
    dayProgress: state.dayProgress ?? {},
    practiceHistory: Array.isArray((state as LegacyAppState).practiceHistory) ? [...((state as LegacyAppState).practiceHistory ?? [])] : [],
    importSummary: normalizeImportSummary(state),
  };
}

export function updateProgress(
  progressById: Record<string, ItemProgress>,
  itemId: string,
  patch: Partial<ItemProgress>,
) {
  const existing = progressById[itemId] ?? {
    status: "not-started",
    notes: "",
    lastPractised: null,
  };

  return {
    ...progressById,
    [itemId]: {
      ...existing,
      ...patch,
    },
  };
}

export function updateDayProgress(
  dayProgress: Record<string, DayProgress>,
  key: string,
  patch: Partial<DayProgress>,
) {
  const existing = dayProgress[key] ?? {
    completedChecklist: [],
    notes: "",
  };

  return {
    ...dayProgress,
    [key]: {
      ...existing,
      ...patch,
    },
  };
}
