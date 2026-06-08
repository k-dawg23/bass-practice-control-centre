import { SAMPLE_CSV } from "../data/sampleCsv";
import { parseCsvContent } from "./csv";
import type { AppState, DayProgress, ItemProgress } from "../types";

const API_BASE = import.meta.env.DEV ? "http://127.0.0.1:8787" : "";
const STATE_ENDPOINT = `${API_BASE}/api/state`;

export function createDefaultState(): AppState {
  const imported = parseCsvContent(SAMPLE_CSV, "Bundled sample CSV", {});
  return {
    items: imported.items,
    progressById: imported.progressById,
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

  return (await response.json()) as AppState;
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
