## Context

The repository currently contains OpenSpec scaffolding only. The source materials are a lesson outline in Markdown and a 12-week tracker in PDF form, and the MVP needs to convert those references into a local-first browser dashboard that answers "what should I practice now?" before exposing the larger lesson catalog.

Constraints shape the design heavily: no authentication, no login automation, no scraping or downloading paid lesson content, and no external API dependency. The app must run locally with simple setup, work well on desktop and mobile, and remain maintainable without introducing unnecessary backend complexity.

## Goals / Non-Goals

**Goals:**
- Build a small, local-first web application with clear navigation and responsive layout.
- Support CSV import with validation for lessons and songs using the user-provided column shape.
- Persist lesson status, notes, last-practised dates, daily notes, and checklist state locally.
- Present a Today view, Weekly Plan view, course library, songs list, progress summary, and settings/import tooling.
- Seed the app with sample practice data derived from the lesson outline and 12-week tracker.

**Non-Goals:**
- User accounts, sync, cloud backup, or collaborative features.
- Automated login flows, browser automation, or content scraping from lesson providers.
- Rich calendar integrations, reminders, or adaptive recommendation engines.
- Full database/server infrastructure for the MVP.

## Decisions

Use React + TypeScript + Vite for the frontend.
Rationale: this keeps local setup simple while still giving maintainable state and component structure. Plain JavaScript would reduce tooling slightly but would make the growing state model and CSV validation less robust. A server-rendered or full-stack framework would add complexity without helping the local-first MVP.

Use browser `localStorage` as the persistence layer for the MVP.
Rationale: it avoids backend code and keeps the app fully local-first. SQLite in the browser would require additional integration and storage plumbing that is unnecessary at this stage. The state model will be isolated behind storage helpers so a future migration remains straightforward.

Model lessons and songs as one imported content collection with a `type` field and separate UI filters.
Rationale: the CSV format already includes `type`, and the UI needs shared metadata such as status, notes, estimated time, week/day placement, and URL. A unified data model simplifies import, storage, and progress calculations while still allowing Songs to be surfaced separately.

Use a deterministic recommendation rule for "next lesson".
Rationale: the MVP should stay transparent and predictable. The next recommended item will be the first incomplete planned lesson in week/day/sort order, falling back to the first incomplete lesson in the library when the weekly plan is exhausted.

Represent the weekly practice checklist as default categories derived from the tracker PDF, with day-specific completion stored separately from lessons.
Rationale: the weekly tracker mixes structured lessons with recurring practice categories such as Technique, Fretboard, Rhythm, 80-20 / Devices, and Songs. Storing those daily checklist entries separately avoids duplicating them as lesson rows while preserving the plan workflow.

Use collapsible groups for Site > Course > Module > Lesson in the Courses view.
Rationale: this directly addresses navigation clutter and supports large lesson libraries without requiring advanced search or heavy information architecture in the MVP.

## Risks / Trade-offs

- [Large local state in a single browser] -> Mitigation: keep serialized data small, normalize stored records, and isolate storage access in a single module.
- [CSV files may contain malformed or inconsistent rows] -> Mitigation: validate required fields, coerce optional numeric values safely, collect row-level errors, and skip invalid rows instead of corrupting state.
- [Today recommendation may feel too simple for future use] -> Mitigation: keep the recommendation function centralized so heuristics can be improved later without reshaping the app.
- [No cross-device sync] -> Mitigation: document the local-only nature clearly in Settings and keep future export/import extension possible.

## Migration Plan

This is a net-new MVP, so deployment is local run only:
1. Install dependencies.
2. Start the local development server or build the static bundle.
3. Import the sample CSV or a user CSV through the Settings/Import page.

Rollback is trivial: delete the app files or clear local browser storage for the app.

## Open Questions

- Local export and backup for stored notes and progress is a possible future enhancement, but it is not important for the MVP and remains out of scope for now.
- Future iterations will need to support multiple saved practice-plan presets beyond the initial 12-week structure. This should be treated as an expected extension point in later design work.
