import { SAMPLE_CSV } from "../data/sampleCsv";
import { parseCsvContent } from "./csv";
import type { AppState, ContentItem, DayProgress, ItemProgress, ScheduleEntry } from "../types";

const API_BASE = import.meta.env.DEV ? "http://127.0.0.1:8787" : "";
const STATE_ENDPOINT = `${API_BASE}/api/state`;

export function createDefaultState(): AppState {
  const imported = parseCsvContent(SAMPLE_CSV, "Bundled sample CSV", {});
  return {
    items: imported.items,
    scheduleEntries: imported.scheduleEntries,
    progressById: imported.progressById,
    completedEntryIds: [],
    dayProgress: {},
    importSummary: imported.summary,
  };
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

type LegacyContentItem = ContentItem & {
  week?: number | null;
  day?: number | null;
  sortOrder?: number;
};

type LegacyAppState = Omit<AppState, "scheduleEntries" | "items"> & {
  items: LegacyContentItem[];
  scheduleEntries?: ScheduleEntry[];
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

function normalizeState(state: AppState | LegacyAppState): AppState {
  if ("scheduleEntries" in state && Array.isArray(state.scheduleEntries)) {
    const normalizedItems = (state.items as LegacyContentItem[])
      .map((item, index) => ({
        ...item,
        sortOrder: inferSortOrder(item, index),
      }))
      .sort((left, right) => left.sortOrder - right.sortOrder || left.lessonTitle.localeCompare(right.lessonTitle));

    return {
      ...(state as AppState),
      items: normalizedItems,
      completedEntryIds: Array.isArray((state as AppState).completedEntryIds) ? (state as AppState).completedEntryIds : [],
    };
  }

  const legacyItems = state.items as LegacyContentItem[];
  const itemsById = new Map<string, ContentItem>();
  for (const [index, legacyItem] of legacyItems.entries()) {
    const { week: _week, day: _day, sortOrder: _sortOrder, ...item } = legacyItem;
    if (!itemsById.has(item.id)) {
      itemsById.set(item.id, {
        ...item,
        sortOrder: inferSortOrder(legacyItem, index),
      });
    }
  }
  const scheduleEntries: ScheduleEntry[] = legacyItems
    .filter((item) => item.week !== null && item.week !== undefined)
    .map((item, index) => ({
      id: `${item.id}::${item.week}:${item.day ?? "x"}:${item.sortOrder ?? index}:${index + 1}`,
      itemId: item.id,
      week: item.week as number,
      day: item.day ?? null,
      sortOrder: inferSortOrder(item, index),
    }));

  return {
    ...state,
    items: [...itemsById.values()].sort((left, right) => left.sortOrder - right.sortOrder || left.lessonTitle.localeCompare(right.lessonTitle)),
    scheduleEntries,
    completedEntryIds: Array.isArray(state.completedEntryIds) ? state.completedEntryIds : [],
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
