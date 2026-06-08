export type ContentType = "lesson" | "song";
export type LessonStatus = "not-started" | "in-progress" | "complete";
export type ViewName =
  | "today"
  | "weekly-plan"
  | "courses"
  | "songs"
  | "progress"
  | "settings";

export interface ContentItem {
  id: string;
  type: ContentType;
  site: string;
  course: string;
  module: string;
  lessonTitle: string;
  url: string;
  skillArea: string;
  difficulty: string;
  estimatedMinutes: number | null;
  sortOrder: number;
}

export interface ScheduleEntry {
  id: string;
  itemId: string;
  week: number;
  day: number | null;
  sortOrder: number;
}

export interface PlannedItem {
  entryId: string;
  item: ContentItem;
  week: number;
  day: number | null;
  sortOrder: number;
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

export interface AppState {
  items: ContentItem[];
  scheduleEntries: ScheduleEntry[];
  progressById: Record<string, ItemProgress>;
  completedEntryIds: string[];
  dayProgress: Record<string, DayProgress>;
  importSummary: ImportSummary | null;
}

export interface ImportError {
  row: number;
  message: string;
}

export interface ImportSummary {
  importedCount: number;
  skippedCount: number;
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
  difficulty?: string;
  estimated_minutes?: string;
  week?: string;
  day?: string;
  sort_order?: string;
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
