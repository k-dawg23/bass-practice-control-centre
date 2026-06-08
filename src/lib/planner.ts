import { DAY_LABELS, WEEKLY_FOCUS } from "../constants";
import type { ContentItem, PlannedDay, ScheduleEntry } from "../types";

export function getCurrentWeek(scheduleEntries: ScheduleEntry[], completedIds: Set<string>) {
  const plannedWeeks = scheduleEntries.map((entry) => entry.week);

  const maxWeek = plannedWeeks.length > 0 ? Math.max(...plannedWeeks) : 1;

  for (let week = 1; week <= maxWeek; week += 1) {
    const weekEntries = scheduleEntries.filter((entry) => entry.week === week);
    if (weekEntries.some((entry) => !completedIds.has(entry.itemId))) {
      return week;
    }
  }

  return 1;
}

export function getRecommendedItem(
  itemsById: Map<string, ContentItem>,
  scheduleEntries: ScheduleEntry[],
  completedIds: Set<string>,
) {
  for (const entry of scheduleEntries) {
    if (completedIds.has(entry.itemId)) {
      continue;
    }

    const item = itemsById.get(entry.itemId);
    if (item?.type === "lesson") {
      return item;
    }
  }

  for (const item of itemsById.values()) {
    if (item.type === "lesson" && !completedIds.has(item.id)) {
      return item;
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
