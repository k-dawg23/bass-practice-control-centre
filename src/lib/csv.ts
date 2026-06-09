import Papa from "papaparse";

import type {
  AppState,
  ContentItem,
  CsvRow,
  ImportError,
  ImportMode,
  ImportResult,
  ImportSummary,
  ItemProgress,
  ParsedCsvRow,
  PracticeSchedule,
  ScheduleEntry,
} from "../types";

const REQUIRED_FIELDS: Array<keyof CsvRow> = ["type", "site", "course", "lesson_title", "url"];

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

function normalizeKey(parts: string[]) {
  return parts.map((part) => slugify(part)).join("|");
}

function getCompositeKey(item: Pick<ContentItem, "type" | "site" | "course" | "module" | "lessonTitle">) {
  return normalizeKey([item.type, item.site, item.course, item.module, item.lessonTitle]);
}

function getItemId(item: Pick<ContentItem, "type" | "site" | "course" | "module" | "lessonTitle">) {
  return [item.type, slugify(item.site), slugify(item.course), slugify(item.module), slugify(item.lessonTitle)].join(":");
}

function splitTags(rawSkillArea: string | undefined, rawTags: string | undefined, type: ContentItem["type"]) {
  const values = [rawSkillArea ?? "", rawTags ?? ""]
    .flatMap((value) => value.split(","))
    .map((value) => value.trim())
    .filter(Boolean);
  const unique = Array.from(new Set(values));
  if (unique.length > 0) {
    return unique;
  }

  return [type === "song" ? "Songs" : "General"];
}

function toNullableNumber(raw: string | undefined, fieldName: string, row: number, errors: ImportError[]) {
  const value = raw?.trim();
  if (!value) {
    return null;
  }

  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    errors.push({ row, message: `${fieldName} must be a valid positive number.` });
    return null;
  }

  return parsed;
}

function toNullableInteger(
  raw: string | undefined,
  fieldName: string,
  row: number,
  errors: ImportError[],
  allowedRange?: { min: number; max: number },
) {
  const parsed = toNullableNumber(raw, fieldName, row, errors);
  if (parsed === null) {
    return null;
  }

  if (!Number.isInteger(parsed)) {
    errors.push({ row, message: `${fieldName} must be a whole number.` });
    return null;
  }

  if (allowedRange && (parsed < allowedRange.min || parsed > allowedRange.max)) {
    errors.push({ row, message: `${fieldName} must be between ${allowedRange.min} and ${allowedRange.max}.` });
    return null;
  }

  return parsed;
}

function validateType(value: string, row: number, errors: ImportError[]) {
  if (value === "lesson" || value === "song") {
    return value;
  }

  errors.push({ row, message: "type must be either 'lesson' or 'song'." });
  return null;
}

function buildParsedRow(row: CsvRow, rowNumber: number, errors: ImportError[]): ParsedCsvRow | null {
  for (const field of REQUIRED_FIELDS) {
    if (!row[field]?.trim()) {
      errors.push({ row: rowNumber, message: `Missing required field: ${field}.` });
      return null;
    }
  }

  const type = validateType(row.type!.trim().toLowerCase(), rowNumber, errors);
  if (!type) {
    return null;
  }

  const week = toNullableInteger(row.week, "week", rowNumber, errors, { min: 1, max: 52 });
  const day = toNullableInteger(row.day, "day", rowNumber, errors, { min: 1, max: 7 });
  const sortOrder = toNullableInteger(row.sort_order, "sort_order", rowNumber, errors);
  const estimatedMinutes = toNullableInteger(row.estimated_minutes, "estimated_minutes", rowNumber, errors);
  const targetMinutes = toNullableInteger(row.target_minutes, "target_minutes", rowNumber, errors);

  if ((week === null) !== (day === null)) {
    errors.push({ row: rowNumber, message: "week and day must either both be present or both be blank." });
  }

  if (errors.some((error) => error.row === rowNumber)) {
    return null;
  }

  const site = row.site!.trim();
  const course = row.course!.trim();
  const module = row.module?.trim() || "General";
  const lessonTitle = row.lesson_title!.trim();
  const tags = splitTags(row.skill_area, row.tags, type);
  const skillArea = tags[0];

  const item: ContentItem = {
    id: getItemId({ type, site, course, module, lessonTitle }),
    type,
    site,
    course,
    module,
    lessonTitle,
    url: row.url!.trim(),
    skillArea,
    tags,
    difficulty: row.difficulty?.trim() || "Unspecified",
    estimatedMinutes,
    sortOrder: sortOrder ?? 0,
    isFavourite: false,
  };

  return {
    rowNumber,
    item,
    schedulePlacement:
      week !== null && day !== null
        ? {
            week,
            day,
            sortOrder: sortOrder ?? 0,
            practiceFocus: row.practice_focus?.trim() || "",
            targetMinutes,
          }
        : null,
  };
}

export function parseCsvContent(csvText: string) {
  const parsed = Papa.parse<CsvRow>(csvText, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (header) => header.trim().toLowerCase(),
  });

  const errors: ImportError[] = [];
  const rows: ParsedCsvRow[] = [];

  parsed.data.forEach((row, index) => {
    const parsedRow = buildParsedRow(row, index + 2, errors);
    if (parsedRow) {
      rows.push(parsedRow);
    }
  });

  return { rows, errors, rowsProcessed: parsed.data.length };
}

function mergeItem(existing: ContentItem | undefined, importedItem: ContentItem) {
  if (!existing) {
    return importedItem;
  }

  return {
    ...existing,
    type: importedItem.type,
    site: importedItem.site,
    course: importedItem.course,
    module: importedItem.module,
    lessonTitle: importedItem.lessonTitle,
    url: importedItem.url,
    skillArea: importedItem.skillArea,
    tags: importedItem.tags,
    difficulty: importedItem.difficulty,
    estimatedMinutes: importedItem.estimatedMinutes,
    sortOrder: importedItem.sortOrder,
    isFavourite: existing.isFavourite,
  };
}

function getDefaultProgress(existingProgress: Record<string, ItemProgress>, itemId: string): ItemProgress {
  return (
    existingProgress[itemId] ?? {
      status: "not-started",
      notes: "",
      lastPractised: null,
    }
  );
}

function buildScheduleEntryId(scheduleId: string, itemId: string, week: number | null, day: number | null, sortOrder: number) {
  return `${scheduleId}::${itemId}::${week ?? "x"}:${day ?? "x"}:${sortOrder}`;
}

function getOrCreateImportSchedule(schedules: PracticeSchedule[], mode: ImportMode, importedAt: string) {
  const existingActive = schedules.find((schedule) => schedule.active) ?? schedules[0] ?? null;
  if (mode === "merge" && existingActive) {
    return existingActive;
  }

  return {
    id: "schedule:imported",
    name: "Imported Schedule",
    description: "Schedule created from CSV placement data.",
    active: true,
    weekCount: 1,
    createdAt: importedAt,
    updatedAt: importedAt,
  };
}

export function applyCsvImport(params: {
  csvText: string;
  source: string;
  mode: ImportMode;
  state: AppState;
}): ImportResult {
  const { rows, errors, rowsProcessed } = parseCsvContent(params.csvText);
  const importedAt = new Date().toISOString();
  const existingByUrl = new Map(params.state.items.map((item) => [normalizeUrl(item.url), item]));
  const existingByComposite = new Map(params.state.items.map((item) => [getCompositeKey(item), item]));
  const nextItemsById = new Map<string, ContentItem>();
  const nextProgressById: Record<string, ItemProgress> = {};
  let nextSchedules = params.state.schedules.map((schedule) => ({ ...schedule }));
  let nextScheduleEntries = params.state.scheduleEntries.map((entry) => ({ ...entry }));
  let nextCompletedEntryIds = [...params.state.completedEntryIds];
  let nextDayProgress = { ...params.state.dayProgress };
  let nextPracticeHistory = [...params.state.practiceHistory];
  let addedCount = 0;
  let updatedCount = 0;
  let skippedCount = 0;
  let scheduledCount = 0;
  let unscheduledCount = 0;

  if (params.mode === "replace") {
    nextSchedules = nextSchedules.filter((schedule) => !schedule.id.startsWith("schedule:imported"));
    nextScheduleEntries = [];
    nextCompletedEntryIds = [];
    nextDayProgress = {};
    nextPracticeHistory = [];
  }

  if (params.mode === "merge") {
    for (const item of params.state.items) {
      nextItemsById.set(item.id, { ...item });
      nextProgressById[item.id] = getDefaultProgress(params.state.progressById, item.id);
    }
  }

  const targetSchedule = getOrCreateImportSchedule(nextSchedules, params.mode, importedAt);
  if (!nextSchedules.some((schedule) => schedule.id === targetSchedule.id)) {
    nextSchedules = nextSchedules.map((schedule) => ({ ...schedule, active: false }));
    nextSchedules.push(targetSchedule);
  } else if (params.mode === "replace") {
    nextSchedules = nextSchedules.map((schedule) =>
      schedule.id === targetSchedule.id
        ? { ...targetSchedule, active: true, updatedAt: importedAt }
        : { ...schedule, active: false },
    );
  }

  const placementIndex = new Map<string, ScheduleEntry>();
  for (const entry of nextScheduleEntries) {
    placementIndex.set(buildScheduleEntryId(entry.scheduleId, entry.itemId, entry.week, entry.day, entry.sortOrder), entry);
  }

  for (const parsedRow of rows) {
    const duplicate =
      existingByUrl.get(normalizeUrl(parsedRow.item.url)) ??
      existingByComposite.get(getCompositeKey(parsedRow.item)) ??
      nextItemsById.get(parsedRow.item.id);
    const effectiveId = duplicate?.id ?? parsedRow.item.id;
    const existingItem = duplicate ? nextItemsById.get(duplicate.id) ?? duplicate : undefined;
    const mergedItem = mergeItem(existingItem, { ...parsedRow.item, id: effectiveId, isFavourite: existingItem?.isFavourite ?? false });
    const wasNew = !existingItem;

    if (wasNew) {
      addedCount += 1;
    } else {
      const changed = JSON.stringify({ ...existingItem, isFavourite: false }) !== JSON.stringify({ ...mergedItem, isFavourite: false });
      if (changed) {
        updatedCount += 1;
      } else {
        skippedCount += 1;
      }
    }

    nextItemsById.set(effectiveId, mergedItem);
    nextProgressById[effectiveId] = getDefaultProgress(params.state.progressById, effectiveId);

    if (!parsedRow.schedulePlacement) {
      unscheduledCount += 1;
      continue;
    }

    const scheduleId = targetSchedule.id;
    const nextEntry: ScheduleEntry = {
      id: buildScheduleEntryId(
        scheduleId,
        effectiveId,
        parsedRow.schedulePlacement.week,
        parsedRow.schedulePlacement.day,
        parsedRow.schedulePlacement.sortOrder,
      ),
      scheduleId,
      itemId: effectiveId,
      week: parsedRow.schedulePlacement.week,
      day: parsedRow.schedulePlacement.day,
      sortOrder: parsedRow.schedulePlacement.sortOrder,
      practiceFocus: parsedRow.schedulePlacement.practiceFocus,
      targetMinutes: parsedRow.schedulePlacement.targetMinutes,
    };
    const placementKey = buildScheduleEntryId(
      nextEntry.scheduleId,
      nextEntry.itemId,
      nextEntry.week,
      nextEntry.day,
      nextEntry.sortOrder,
    );
    if (!placementIndex.has(placementKey)) {
      nextScheduleEntries.push(nextEntry);
      placementIndex.set(placementKey, nextEntry);
      scheduledCount += 1;
    } else {
      const existingEntry = placementIndex.get(placementKey)!;
      existingEntry.practiceFocus = nextEntry.practiceFocus;
      existingEntry.targetMinutes = nextEntry.targetMinutes;
      scheduledCount += 1;
    }
  }

  const sortedItems = [...nextItemsById.values()].sort((left, right) => {
    return (
      left.sortOrder - right.sortOrder ||
      left.site.localeCompare(right.site) ||
      left.course.localeCompare(right.course) ||
      left.module.localeCompare(right.module) ||
      left.lessonTitle.localeCompare(right.lessonTitle)
    );
  });

  const summary: ImportSummary = {
    mode: params.mode,
    rowsProcessed,
    addedCount,
    updatedCount,
    skippedCount,
    invalidCount: errors.length,
    scheduledCount,
    unscheduledCount,
    errors,
    importedAt,
    source: params.source,
  };

  nextSchedules = nextSchedules.map((schedule) => {
    const scheduledWeeks = nextScheduleEntries
      .filter((entry) => entry.scheduleId === schedule.id)
      .map((entry) => entry.week ?? 1);

    return {
      ...schedule,
      weekCount: Math.max(schedule.weekCount || 1, scheduledWeeks.length > 0 ? Math.max(...scheduledWeeks) : 1),
    };
  });

  return {
    items: sortedItems,
    schedules: nextSchedules.map((schedule) => ({
      ...schedule,
      active: schedule.id === targetSchedule.id ? schedule.active : params.mode === "replace" ? false : schedule.active,
    })),
    scheduleEntries: nextScheduleEntries.sort((left, right) => {
      const weekDelta = (left.week ?? 999) - (right.week ?? 999);
      const dayDelta = (left.day ?? 999) - (right.day ?? 999);
      return (
        left.scheduleId.localeCompare(right.scheduleId) ||
        weekDelta ||
        dayDelta ||
        left.sortOrder - right.sortOrder ||
        left.itemId.localeCompare(right.itemId)
      );
    }),
    progressById: nextProgressById,
    completedEntryIds: nextCompletedEntryIds,
    dayProgress: nextDayProgress,
    practiceHistory: nextPracticeHistory,
    importSummary: summary,
  };
}
