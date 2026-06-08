import type { LessonStatus, ViewName, WeeklyFocus } from "./types";

export const STORAGE_KEY = "bass-practice-control-centre:v1";

export const STATUS_OPTIONS: Array<{ value: LessonStatus; label: string }> = [
  { value: "not-started", label: "Not started" },
  { value: "in-progress", label: "In progress" },
  { value: "complete", label: "Complete" },
];

export const VIEW_LABELS: Record<ViewName, string> = {
  today: "Today",
  "weekly-plan": "Weekly Plan",
  courses: "Courses",
  songs: "Songs",
  progress: "Progress",
  settings: "Import / Settings",
};

export const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export const WEEKLY_FOCUS: Record<number, WeeklyFocus> = {
  1: {
    title: "Foundation mechanics",
    description: "Plucking basics, first fretboard notes, rhythmic unit intro, and the first 80-20 device steps.",
    checklist: ["Technique", "Fretboard", "Rhythm", "80-20 / Devices", "Songs"],
  },
  2: {
    title: "Controlled movement",
    description: "String crossing, early fretting work, more note finding, and initial device combinations.",
    checklist: ["Technique", "Fretboard", "Rhythm", "80-20 / Devices", "Songs"],
  },
  3: {
    title: "Timing under motion",
    description: "Quarter-note accuracy, fretting expansion, rhythmic unit 3, and 80-20 deliberate composition starts.",
    checklist: ["Technique", "Fretboard", "Rhythm", "80-20 / Devices", "Songs"],
  },
  4: {
    title: "Applying the groove",
    description: "Technique extension, rhythmic units 4-5, stronger note navigation, and 80-20 days 9-12.",
    checklist: ["Technique", "Fretboard", "Rhythm", "80-20 / Devices", "Songs"],
  },
  5: {
    title: "Roots and fifths",
    description: "Shift into fretboard mastery and the first 80-20 week block while keeping song work active.",
    checklist: ["Technique", "Fretboard", "Rhythm", "80-20 / Devices", "Songs"],
  },
  6: {
    title: "Cycle awareness",
    description: "More plucking technique, cycle of fifths practice, and the second 80-20 weekly set.",
    checklist: ["Technique", "Fretboard", "Rhythm", "80-20 / Devices", "Songs"],
  },
  7: {
    title: "Triads in context",
    description: "Major/minor triads, rhythm application, and 80-20 week 3 material.",
    checklist: ["Technique", "Fretboard", "Rhythm", "80-20 / Devices", "Songs"],
  },
  8: {
    title: "Chord-tone groove",
    description: "Chord tones, groove work, and 80-20 week 4 lessons with focused song application.",
    checklist: ["Technique", "Fretboard", "Rhythm", "80-20 / Devices", "Songs"],
  },
  9: {
    title: "Review and expand",
    description: "Technique review, practice tracks, 80-20 week 5, and Million Dollar Bass Lines intro work.",
    checklist: ["Technique", "Fretboard", "Rhythm", "80-20 / Devices", "Songs"],
  },
  10: {
    title: "All keys pressure test",
    description: "Technique review, all-keys work, 80-20 week 6, and more bass line devices.",
    checklist: ["Technique", "Fretboard", "Rhythm", "80-20 / Devices", "Songs"],
  },
  11: {
    title: "Articulation and harmony",
    description: "Advanced articulation, chord progressions, 80-20 week 7, and composition exercises.",
    checklist: ["Technique", "Fretboard", "Rhythm", "80-20 / Devices", "Songs"],
  },
  12: {
    title: "Full review and creation",
    description: "All-keys fluency, 80-20 week 8, original bassline creation, and final review.",
    checklist: ["Technique", "Fretboard", "Rhythm", "80-20 / Devices", "Songs"],
  },
};
