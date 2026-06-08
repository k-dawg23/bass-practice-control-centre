import Papa from "papaparse";

import type { ContentItem, CsvRow, ImportError, ImportSummary, ItemProgress } from "../types";

const REQUIRED_FIELDS: Array<keyof CsvRow> = [
  "type",
  "site",
  "course",
  "lesson_title",
  "url",
];

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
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
    errors.push({
      row,
      message: `${fieldName} must be between ${allowedRange.min} and ${allowedRange.max}.`,
    });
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

function buildItem(row: CsvRow, rowNumber: number, errors: ImportError[]): ContentItem | null {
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

  const week = toNullableInteger(row.week, "week", rowNumber, errors, { min: 1, max: 12 });
  const day = toNullableInteger(row.day, "day", rowNumber, errors, { min: 1, max: 7 });
  const sortOrder = toNullableInteger(row.sort_order, "sort_order", rowNumber, errors);
  const estimatedMinutes = toNullableInteger(row.estimated_minutes, "estimated_minutes", rowNumber, errors);

  if (errors.some((error) => error.row === rowNumber)) {
    return null;
  }

  const site = row.site!.trim();
  const course = row.course!.trim();
  const module = row.module?.trim() || "General";
  const lessonTitle = row.lesson_title!.trim();
  const skillArea = row.skill_area?.trim() || (type === "song" ? "Songs" : "General");
  const difficulty = row.difficulty?.trim() || "Unspecified";
  const id = [
    type,
    slugify(site),
    slugify(course),
    slugify(module),
    slugify(lessonTitle),
  ].join(":");

  return {
    id,
    type,
    site,
    course,
    module,
    lessonTitle,
    url: row.url!.trim(),
    skillArea,
    difficulty,
    estimatedMinutes,
    week,
    day,
    sortOrder: sortOrder ?? 0,
  };
}

export function parseCsvContent(
  csvText: string,
  source: string,
  existingProgress: Record<string, ItemProgress>,
): {
  items: ContentItem[];
  progressById: Record<string, ItemProgress>;
  summary: ImportSummary;
} {
  const parsed = Papa.parse<CsvRow>(csvText, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (header) => header.trim().toLowerCase(),
  });

  const errors: ImportError[] = [];
  const items: ContentItem[] = [];
  const progressById: Record<string, ItemProgress> = {};

  parsed.data.forEach((row, index) => {
    const rowNumber = index + 2;
    const item = buildItem(row, rowNumber, errors);
    if (!item) {
      return;
    }

    items.push(item);
    progressById[item.id] = existingProgress[item.id] ?? {
      status: "not-started",
      notes: "",
      lastPractised: null,
    };
  });

  return {
    items: [...items].sort((left: ContentItem, right: ContentItem) => {
      const leftWeek = left.week ?? 999;
      const rightWeek = right.week ?? 999;
      const leftDay = left.day ?? 999;
      const rightDay = right.day ?? 999;
      return (
        leftWeek - rightWeek ||
        leftDay - rightDay ||
        left.sortOrder - right.sortOrder ||
        left.lessonTitle.localeCompare(right.lessonTitle)
      );
    }),
    progressById,
    summary: {
      importedCount: items.length,
      skippedCount: errors.length,
      errors,
      importedAt: new Date().toISOString(),
      source,
    },
  };
}
