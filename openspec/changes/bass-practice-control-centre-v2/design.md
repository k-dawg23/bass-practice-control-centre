## Context

V1 is already a working local-first React + TypeScript app with a small Express persistence layer. The current project structure is straightforward:

- `src/App.tsx` owns a single `AppState`, persistence hydration, and view switching.
- `src/types.ts` defines one shared content library (`items`), one global schedule list (`scheduleEntries`), per-item progress, day notes/checklists, and import summary state.
- `src/lib/csv.ts` parses CSV rows into `items` plus `scheduleEntries`, validates required fields and numeric columns, and currently behaves like a full replacement import.
- `src/lib/storage.ts` loads and saves the whole state to `data/app-state.json` through `server/index.js`, and already contains V1 migration logic for older schedule shapes.
- Navigation is a simple view switcher: Today, Weekly Plan, Courses, Songs, Progress, and Import / Settings.

That architecture is suitable for V2. The main gaps are data shape limitations, not framework limitations: schedule entries are global rather than schedule-specific, import has no merge path, there is no history log, and library browsing lacks search/filter/favourites.

## Goals / Non-Goals

**Goals:**
- Keep the current local-first architecture and extend it without unnecessary rewrites.
- Support merge and replace import modes with deterministic duplicate handling and explicit summaries.
- Separate reusable library items from schedule definitions and schedule placements.
- Add multiple named schedules with one active schedule and make Today / Weekly Plan depend on it.
- Add lightweight practice history, quick logging actions, and library search/filter/favourite support.
- Preserve existing V1 data through storage migration and document simple backup/export behavior.

**Non-Goals:**
- Authentication, cloud sync, scraping, automated lesson logins, or any external service dependency.
- A large state-management rewrite, database introduction, or server-side multi-user model.
- Advanced recommendation logic, calendar sync, reminders, or analytics-heavy reporting.
- Complex CSV schema branching beyond what is needed to support lessons, songs, tags, and optional schedule placement.

## Decisions

Keep a single local `AppState` and evolve the existing storage normalization layer.
Rationale: V1 already centralizes persistence in `src/lib/storage.ts`, which is the right seam for schema migration. Moving to Redux, Zustand, or a database would add churn without solving the core V2 requirements.
Alternative considered: introduce a formal client store and split persisted entities immediately. Rejected because the current app size does not justify that overhead yet.

Split scheduling into normalized schedule records and schedule placement records.
Rationale: the library must remain reusable across more than one schedule, so item metadata cannot carry schedule ownership. V2 should introduce `schedules` plus `scheduleEntries` that include `scheduleId`, leaving `items` as the shared library.
Alternative considered: clone items per schedule. Rejected because it would duplicate notes/progress fields, complicate imports, and make cross-schedule reuse fragile.

Migrate V1 data by creating a default imported schedule from the existing global `scheduleEntries`.
Rationale: current users already have a single plan in `data/app-state.json`. On load, migration should create one named schedule, mark it active, attach all legacy entries to it, and preserve item progress, completed entry IDs, and day notes.
Alternative considered: force users to re-import or reset. Rejected because it risks data loss and violates the stated data-safety requirement.

Represent item enrichment with additive fields rather than replacing existing fields.
Rationale: V1 already has `skillArea`, `difficulty`, and stable item metadata. V2 should add `tags: string[]` and `isFavourite: boolean` while keeping `skillArea` for display and backward compatibility. Comma-separated CSV skill areas can be normalized into tags while still storing a display-friendly primary field.
Alternative considered: replace `skillArea` entirely with tags. Rejected because it would create unnecessary migration and UI churn.

Make import a two-phase operation: parse/validate first, then merge or replace against current state.
Rationale: V1 parsing is tightly coupled to replacement. V2 should keep row parsing pure, then run an import reconciliation step that can:
- detect duplicates by normalized URL first, then by `type + site + course + module + lessonTitle`
- add new items
- update imported library metadata only when merge finds a match
- preserve progress, notes, favourites, history, and unrelated schedule assignments during merge
- rebuild schedule state only when replace is explicitly chosen
Alternative considered: continue generating final state directly from CSV parsing. Rejected because it makes merge behavior and import reporting hard to reason about.

Apply imported schedule columns to a target schedule only when a row actually includes week/day placement data.
Rationale: existing CSV files already include `week`, `day`, and `sort_order`, but not every import should create schedule placements. In V2, only rows that carry explicit placement data should create or update schedule entries in a schedule context. Rows without week/day data should still import into the shared library only and remain unscheduled until the user adds them to a schedule manually. For imports that do contain placement data, merge mode should target the active schedule for those placed rows, and replace mode should recreate one imported schedule as the new active schedule for those placed rows.
Alternative considered: add full schedule selection/creation logic inside import. Rejected for now as avoidable UX complexity.

Store practice history as append-only log records linked to item and schedule IDs.
Rationale: history needs simple auditability and quick entry from multiple views. A flat `practiceHistory` collection with fields for date, itemId, scheduleId, minutes, notes, and completion status is enough for V2 and can drive the Progress / History view.
Alternative considered: derive history only from status changes. Rejected because explicit minutes, notes, and schedule attribution are required.

Extend the current view model instead of replacing navigation.
Rationale: the existing view-based shell is simple and mobile-friendly. V2 should add `Schedules` and evolve `Progress` into `Progress / History`, while keeping Today as the primary landing view and using collapsible sections to prevent clutter.
Alternative considered: convert to nested routing before adding features. Rejected because route complexity is not required to satisfy the requested workflow.

## Risks / Trade-offs

- [Schema migration mistakes could orphan legacy schedule data] -> Mitigation: keep migration in one normalization path, create deterministic default schedule IDs, and preserve unknown fields only where harmless.
- [Merge imports could create duplicates when source data is inconsistent] -> Mitigation: normalize URLs, fall back to a composite content key, and report whether matching rows were added, updated, or skipped.
- [Replace imports can intentionally wipe user-linked state] -> Mitigation: make replace an explicit mode, describe its consequences in the UI, and keep reset/backup guidance visible.
- [Filtering, favourites, history, and schedule editing could clutter the UI] -> Mitigation: keep Today minimal, use collapsible/filter panels, and push heavier management tasks into Schedules and Progress / History views.
- [Per-item status across multiple schedules is imperfect because status is item-level, not schedule-entry-level] -> Mitigation: keep V1's item progress model for practicality and use schedule-entry completion plus history logs to show schedule-specific activity.

## Migration Plan

1. Extend the stored schema in `src/types.ts` with:
   - `schedules`
   - schedule-aware `scheduleEntries`
   - `practiceHistory`
   - additive item metadata such as `tags` and `isFavourite`
   - richer `importSummary`
2. Update `normalizeState` in `src/lib/storage.ts` to detect V1 state and convert it into one default active schedule while preserving existing notes, progress, checklist state, and completed entries.
3. Keep persistence in `data/app-state.json` and continue full-state save/load through the existing local server.
4. Treat rollback as restoring the previous `data/app-state.json` backup or checking out the prior code version; document this in the README because the app is local-only.

## Open Questions

- Whether merge imports should update matching item metadata unconditionally or only when imported fields are non-empty. Default recommendation: update non-empty metadata fields, preserve user-owned fields such as favourites and notes.
- Whether import should expose a visible "download backup JSON" action in V2 or document manual backup only. Recommendation: include a simple JSON export if trivial during implementation, otherwise document the local file path clearly.
