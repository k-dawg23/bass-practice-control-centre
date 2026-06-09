export type ContentType = "lesson" | "song";
export type LessonStatus = "not-started" | "in-progress" | "complete";
export type ViewName =
  | "today"
  | "weekly-plan"
  | "courses"
  | "songs"
  | "schedules"
  | "progress"
  | "settings";
export type ImportMode = "merge" | "replace";

export interface ContentItem {
  id: string;
  type: ContentType;
  site: string;
  course: string;
  module: string;
  lessonTitle: string;
  url: string;
  skillArea: string;
  tags: string[];
  difficulty: string;
  estimatedMinutes: number | null;
  sortOrder: number;
  isFavourite: boolean;
}

export interface PracticeSchedule {
  id: string;
  name: string;
  description: string;
  active: boolean;
  weekCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ScheduleEntry {
  id: string;
  scheduleId: string;
  itemId: string;
  week: number | null;
  day: number | null;
  sortOrder: number;
  practiceFocus: string;
  targetMinutes: number | null;
}

export interface PlannedItem {
  entryId: string;
  scheduleId: string;
  item: ContentItem;
  week: number | null;
  day: number | null;
  sortOrder: number;
  practiceFocus: string;
  targetMinutes: number | null;
}

export interface ItemProgress {
  status: LessonStatus;
  notes: string;
  lastPractised: string | null;
}

export interface DayProgress {
  completedChecklist: string[];
  notes: string;
}

export interface PracticeHistoryEntry {
  id: string;
  date: string;
  itemId: string;
  scheduleId: string | null;
  minutesPractised: number | null;
  notes: string;
  completionStatus: LessonStatus;
  createdAt: string;
}

export interface AppState {
  items: ContentItem[];
  schedules: PracticeSchedule[];
  scheduleEntries: ScheduleEntry[];
  progressById: Record<string, ItemProgress>;
  completedEntryIds: string[];
  dayProgress: Record<string, DayProgress>;
  practiceHistory: PracticeHistoryEntry[];
  importSummary: ImportSummary | null;
}

export interface ImportError {
  row: number;
  message: string;
}

export interface ImportSummary {
  mode: ImportMode;
  rowsProcessed: number;
  addedCount: number;
  updatedCount: number;
  skippedCount: number;
  invalidCount: number;
  scheduledCount: number;
  unscheduledCount: number;
  errors: ImportError[];
  importedAt: string;
  source: string;
}

export interface CsvRow {
  type?: string;
  site?: string;
  course?: string;
  module?: string;
  lesson_title?: string;
  url?: string;
  skill_area?: string;
  tags?: string;
  difficulty?: string;
  estimated_minutes?: string;
  week?: string;
  day?: string;
  sort_order?: string;
  practice_focus?: string;
  target_minutes?: string;
}

export interface ParsedCsvRow {
  rowNumber: number;
  item: ContentItem;
  schedulePlacement: {
    week: number | null;
    day: number | null;
    sortOrder: number;
    practiceFocus: string;
    targetMinutes: number | null;
  } | null;
}

export interface ImportResult {
  items: ContentItem[];
  schedules: PracticeSchedule[];
  scheduleEntries: ScheduleEntry[];
  progressById: Record<string, ItemProgress>;
  completedEntryIds: string[];
  dayProgress: Record<string, DayProgress>;
  practiceHistory: PracticeHistoryEntry[];
  importSummary: ImportSummary;
}

export interface WeeklyFocus {
  title: string;
  description: string;
  checklist: string[];
}

export interface PlannedDay {
  week: number;
  day: number;
  label: string;
  dateKey: string;
  focus: WeeklyFocus;
}
