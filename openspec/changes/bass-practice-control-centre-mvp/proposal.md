## Why

The current lesson notes and 12-week tracker are useful reference material, but they do not answer the day-to-day question of what to practice next. A local-first dashboard is needed to turn lesson lists and weekly guidance into a simple, structured practice workflow that is easy to navigate on desktop and mobile.

## What Changes

- Create a browser-based local-first Bass Practice Control Centre MVP with no authentication or external API dependency.
- Add CSV import for lesson and song data, with validation and row-level error reporting for malformed input.
- Add a Today view that prioritizes the next recommended lesson, practice checklist, current focus, and daily notes before the full lesson library.
- Add Weekly Plan, Courses, Songs, Progress, and Import/Settings views with responsive navigation and collapsible course structure.
- Store lesson status, per-lesson notes, and last-practised dates locally so the app remains usable without a backend.

## Capabilities

### New Capabilities
- `practice-dashboard`: Responsive navigation and practice-focused views for today, weekly planning, course browsing, songs, and progress.
- `lesson-import-and-storage`: Local CSV import, validation, sample seed data, and persistent in-browser storage for lessons and practice data.
- `practice-tracking`: Lesson status, lesson notes, daily notes, checklist completion, and last-practised tracking tied to the practice plan.

### Modified Capabilities
- None.

## Impact

- Adds a new frontend application and local data model.
- Introduces a CSV parsing dependency and local persistence via browser storage.
- Defines the initial local run workflow, sample data, and project documentation for future iteration.
