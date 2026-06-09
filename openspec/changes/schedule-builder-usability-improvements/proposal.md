## Why

The current schedule builder works, but core authoring actions still feel heavier and more ambiguous than they need to. Creating a new schedule, understanding the difference between the active schedule and the one being edited, and adding items into a long builder all create avoidable friction.

## What Changes

- Replace the always-open new-schedule form with a `New Schedule` button that expands a compact creation form inline.
- Make a newly created schedule become the schedule currently being edited in the builder while leaving the active schedule unchanged unless the user explicitly sets it active.
- Clarify builder language and feedback by separating `Active schedule` from `Editing schedule`, including visible confirmation states when either changes.
- Add a builder summary bar above the schedule builder with schedule metadata and quick controls such as `Add week`, `Collapse all`, and `Expand all`.
- Start every new schedule with exactly one week, allow additional empty weeks to be added explicitly, and make a newly added week open while older weeks collapse.
- Make weeks and days collapsible in the schedule builder so long schedules are easier to manage.
- Add week-level and day-level item entry points, with the add-item modal always showing the target clearly.
- Change the add-item modal to a search-first flow that does not preload the full library, uses a darker overlay, stays more compact, and surfaces quick-pick suggestions from favourites and recently practised items before search results.
- Warn before adding an item that already exists in the same week and day, while still allowing the duplicate when the user confirms.
- Tighten empty day presentation and day-level controls so empty slots take less space and remain actionable.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `practice-schedules`: Schedule creation and builder workflows change to support explicit editing state, persistent empty-week structure, collapsible week/day controls, and a search-first item picker.

## Impact

- Affects the schedules view in `src/views.tsx`, schedule-related state updates in `src/App.tsx`, and schedule types or helpers that currently derive visible weeks only from scheduled entries.
- Likely requires adding schedule-level metadata for empty week persistence, plus small helper logic for editing-state messaging, duplicate detection, and quick-pick item suggestions.
- Requires layout and modal styling updates in `src/styles.css` to support the darker overlay, sticky builder controls, compact empty states, and collapsible sections.
