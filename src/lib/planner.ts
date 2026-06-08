import { DAY_LABELS, WEEKLY_FOCUS } from "../constants";
import type { ContentItem, PlannedDay } from "../types";

export function getCurrentWeek(items: ContentItem[], completedIds: Set<string>) {
  const plannedWeeks = items
    .filter((item) => item.week !== null)
    .map((item) => item.week as number);

  const maxWeek = plannedWeeks.length > 0 ? Math.max(...plannedWeeks) : 1;

  for (let week = 1; week <= maxWeek; week += 1) {
    const weekItems = items.filter((item) => item.week === week && item.type === "lesson");
    if (weekItems.some((item) => !completedIds.has(item.id))) {
      return week;
    }
  }

  return 1;
}

export function getRecommendedItem(items: ContentItem[], completedIds: Set<string>) {
  return items.find((item) => item.type === "lesson" && !completedIds.has(item.id)) ?? null;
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
