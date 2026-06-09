import { DAY_LABELS, WEEKLY_FOCUS } from "../constants";
import type { ContentItem, PlannedDay, PracticeSchedule, ScheduleEntry } from "../types";

export function getActiveSchedule(schedules: PracticeSchedule[]) {
  return schedules.find((schedule) => schedule.active) ?? schedules[0] ?? null;
}

export function getScheduleEntriesForSchedule(scheduleEntries: ScheduleEntry[], scheduleId: string | null) {
  if (!scheduleId) {
    return [];
  }

  return scheduleEntries.filter((entry) => entry.scheduleId === scheduleId);
}

export function getCurrentWeek(scheduleEntries: ScheduleEntry[], completedEntryIds: Set<string>) {
  const plannedWeeks = scheduleEntries.map((entry) => entry.week).filter((week): week is number => week !== null);
  const maxWeek = plannedWeeks.length > 0 ? Math.max(...plannedWeeks) : 1;

  for (let week = 1; week <= maxWeek; week += 1) {
    const weekEntries = scheduleEntries.filter((entry) => entry.week === week);
    if (weekEntries.some((entry) => !completedEntryIds.has(entry.id))) {
      return week;
    }
  }

  return 1;
}

export function getRecommendedEntry(
  itemsById: Map<string, ContentItem>,
  scheduleEntries: ScheduleEntry[],
  completedEntryIds: Set<string>,
) {
  for (const entry of scheduleEntries) {
    if (completedEntryIds.has(entry.id)) {
      continue;
    }

    const item = itemsById.get(entry.itemId);
    if (item) {
      return entry;
    }
  }

  return null;
}

export function getPlannedDays(week: number): PlannedDay[] {
  const focus = WEEKLY_FOCUS[week] ?? WEEKLY_FOCUS[1];

  return DAY_LABELS.map((label, index) => ({
    week,
    day: index + 1,
    label,
    dateKey: `${week}-${index + 1}`,
    focus,
  }));
}

export function groupCourses(items: ContentItem[]) {
  const lessonItems = items.filter((item) => item.type === "lesson");
  const siteMap = new Map<string, Map<string, Map<string, ContentItem[]>>>();

  for (const item of lessonItems) {
    const courseMap = siteMap.get(item.site) ?? new Map<string, Map<string, ContentItem[]>>();
    const moduleMap = courseMap.get(item.course) ?? new Map<string, ContentItem[]>();
    const lessonGroup = moduleMap.get(item.module) ?? [];

    lessonGroup.push(item);
    moduleMap.set(item.module, lessonGroup);
    courseMap.set(item.course, moduleMap);
    siteMap.set(item.site, courseMap);
  }

  return siteMap;
}
