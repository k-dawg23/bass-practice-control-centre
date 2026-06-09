## 1. State Model And Migration

- [x] 1.1 Extend the TypeScript app state with schedules, schedule-aware entries, practice history, favourites, tags, and richer import summary fields
- [x] 1.2 Add storage normalization and migration logic that converts V1 saved data into one default active schedule without losing progress, notes, checklist state, or imported items
- [x] 1.3 Update planner helpers to work from the active schedule instead of a single global schedule list

## 2. CSV Import And Sample Data

- [x] 2.1 Refactor CSV parsing into row validation plus a merge-or-replace reconciliation step with deterministic duplicate matching
- [x] 2.2 Implement import summaries for rows processed, items added, items updated or skipped, and invalid rows with clear validation messages
- [x] 2.3 Update sample CSV assets and import documentation to reflect supported lesson, song, tag, and optional schedule-placement fields

## 3. Schedule Management

- [x] 3.1 Add UI and state actions to create schedules, edit schedule metadata, and switch the active schedule
- [x] 3.2 Build a schedule management view that shows schedule summaries and keeps one schedule active at a time
- [x] 3.3 Implement schedule builder actions to add or remove items, assign week/day/order, store optional focus and target minutes, and reorder placements

## 4. Practice Views And Library Discovery

- [x] 4.1 Update Today and Weekly Plan to use the active schedule and expose quick practice logging where practical
- [x] 4.2 Add library search, filters, favourites, and tag-aware browsing across Courses and Songs without breaking the current collapsible structure
- [x] 4.3 Update responsive navigation to include Schedules and Progress / History while keeping desktop, tablet, and mobile layouts usable

## 5. Practice History And Documentation

- [x] 5.1 Implement append-only practice history logging with date, item, schedule, minutes, notes, and completion status
- [x] 5.2 Add a Progress / History view that shows history entries and updated schedule-aware summary information
- [x] 5.3 Update the README with V2 features, import behavior, schedule workflow, local run steps, and backup or export guidance

## 6. Verification

- [x] 6.1 Run the available lint, build, and test commands and fix any regressions introduced by V2
- [x] 6.2 Verify existing V1 flows still work, including migrated local data, merge import safety, replace import behavior, schedule switching, and responsive usability
