## Why

V1 already solves the core local-first practice dashboard problem, but it still assumes a single imported plan that gets replaced wholesale and cannot support multiple reusable practice schedules. The next version needs safer imports, schedule flexibility, and lightweight history/search tooling without discarding the current architecture that is already working.

## What Changes

- Extend CSV import so the user can choose merge or replace behavior, import both lessons and songs safely, validate bad rows more clearly, and receive a fuller import summary.
- Add named practice schedules with one active schedule at a time, including metadata such as description and created/updated timestamps.
- Add a schedule builder that assigns reusable lessons and songs to a schedule by week, day, order, optional focus, and optional target minutes.
- Update Today and Weekly Plan to read from the active schedule instead of a single global schedule list.
- Add practice history logging with quick entry points from Today, Weekly Plan, and item detail surfaces where practical.
- Add library search, filters, skill tags, and favourites while keeping the navigation simple and responsive.
- Preserve existing V1 local data through migration logic instead of forcing a reset, and document backup/export expectations for the local JSON state.

## Capabilities

### New Capabilities
- `practice-schedules`: Multiple named schedules, one active schedule, reusable schedule membership, and schedule-building workflows.

### Modified Capabilities
- `lesson-import-and-storage`: Import behavior changes from replace-only to explicit merge-or-replace with duplicate handling, safer preservation of user data, migration support, and clearer backup guidance.
- `practice-dashboard`: Navigation and library browsing change to include Schedules plus stronger search, filtering, favourites, and active-schedule-aware Today and Weekly Plan views.
- `practice-tracking`: Practice tracking expands to include schedule-aware practice history/logging while preserving per-item notes, status, and day-level notes.

## Impact

- Affects the TypeScript state model, CSV parsing/import logic, planner helpers, view composition, and local persistence normalization.
- Requires a storage schema evolution for schedules, schedule entries, tags/favourites, and practice history in `data/app-state.json`.
- Updates sample CSV files, README documentation, and likely adds small utility helpers for migration, deduplication, filtering, and history summaries.
