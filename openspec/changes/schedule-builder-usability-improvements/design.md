## Context

The current schedules view already separates the active schedule used by `Today` and `Weekly Plan` from the schedule selected in the builder, but that distinction is weak in the UI. The builder also derives visible weeks from existing schedule entries, which means empty added weeks cannot persist, and the add-item modal immediately loads the full library with a relatively light overlay that makes the builder bleed through visually.

This change is a focused usability pass, not a rewrite. The existing local-first React + TypeScript structure remains suitable, and the work should stay within the current schedules view, app-state update functions, planner helpers, and CSS.

## Goals / Non-Goals

**Goals:**
- Reduce friction when creating and editing schedules.
- Make `active` and `editing` schedule states explicit and easy to understand.
- Support schedules that begin with one empty week and can grow with additional empty weeks before items are added.
- Make large schedules easier to navigate with collapsible weeks and days plus sticky builder controls.
- Make the add-item flow more intentional by delaying full results until the user searches or chooses a quick-pick source.
- Preserve the ability to place duplicate items deliberately while warning on accidental same-day duplication.

**Non-Goals:**
- Change how `Today` or `Weekly Plan` compute recommendations beyond clearer schedule messaging.
- Introduce drag-and-drop scheduling, calendar sync, or richer recurrence logic.
- Add a new persistence subsystem or broader schedule schema normalization beyond what is needed for empty weeks and builder UX.
- Add a new `recently added` concept for library items, since the current data model does not track item creation timestamps.

## Decisions

Persist explicit week count on each schedule instead of deriving all visible weeks from entries alone.
Rationale: a new schedule must start with one week even when empty, and the user must be able to add empty weeks that remain visible before any items are placed. The cleanest minimal change is to add schedule-level metadata such as `weekCount`.
Alternative considered: generate placeholder weeks in component state only. Rejected because empty added weeks would disappear on reload and would not behave like real schedule structure.

Keep `editing schedule` as view state and keep `active schedule` as persisted schedule state.
Rationale: `active` changes application behavior across views and already belongs in stored state. `editing` is a local UI selection for the schedules screen and should keep using builder-local state, with clearer wording and feedback.
Alternative considered: persist both active and editing state in saved data. Rejected because editing context is temporary UI state and does not need to survive as domain data.

Make schedule creation auto-select the new schedule for editing but not for active use.
Rationale: this matches the requested workflow of building a future schedule without immediately changing what drives `Today` and `Weekly Plan`. The schedule card area should surface both states explicitly so this does not feel hidden.
Alternative considered: auto-activate new schedules. Rejected because it would unexpectedly change practice views.

Use local collapsed-state maps for weeks and days, with deterministic defaults when a new week is added.
Rationale: expansion state is purely presentational. When the user adds a week, the UI should open the new week and collapse prior weeks in that session without storing that preference in persisted schedule data.
Alternative considered: persist collapse state per schedule. Rejected because it adds storage complexity for low-value transient UI state.

Convert the add-item modal to a search-first chooser with quick picks sourced from existing favourites and practice history.
Rationale: the current full-list-first approach creates noise. The app already has enough local data to offer useful initial choices without inventing new item metadata. The modal should initially show search controls plus quick-pick sections such as favourites and recently practised; the broader result list should appear only after the user searches or explicitly requests it.
Alternative considered: preload the full library and add more filters. Rejected because it preserves the current discovery problem.

Handle week-level add-item actions by opening the chooser in a week-targeted mode that requires day selection before confirming placement.
Rationale: day remains part of the schedule entry model. A week-level entry point is still useful, but it should guide the user into choosing a target day rather than silently assuming one.
Alternative considered: auto-place week-level additions on Day 1. Rejected because it is surprising and error-prone.

Warn on same-day duplicates at add time, but allow confirmation.
Rationale: repeated exercises can be intentional, so duplicates should not be blocked. The system only needs to catch accidental repeated placement in the same week/day slot and ask for confirmation.
Alternative considered: prevent duplicates entirely. Rejected because it would block legitimate repetition workflows.

## Risks / Trade-offs

- [Adding `weekCount` extends the saved schedule schema] -> Mitigation: default missing values to the highest existing scheduled week or `1` during normalization so older saved data remains valid.
- [Search-first modal may slow down users who want the full library immediately] -> Mitigation: include a clear action to load all matching items without needing a complex search phrase.
- [Week-level add flow can become confusing if day selection is hidden] -> Mitigation: show the target prominently in the modal header and require an explicit day before enabling the final add action.
- [Sticky controls can consume space on small screens] -> Mitigation: keep the toolbar compact and allow it to wrap cleanly on narrow layouts.

## Migration Plan

1. Extend the schedule shape with `weekCount` and normalize existing schedules so each one has at least `1`, or the highest existing scheduled week if greater.
2. Update schedule creation to initialize `weekCount: 1` and switch the builder selection to the newly created schedule.
3. Update the schedules view to render weeks from `weekCount`, add week/day collapse controls, and expose the new summary and feedback states.
4. Replace the add-item modal's initial full-list behavior with search-first and quick-pick behavior, then add duplicate confirmation and explicit target messaging.
5. Verify that older saved data still opens correctly and that empty added weeks remain present after save/load.

## Open Questions

- Whether the week-level add flow should default the day selector to Day 1 or remain unselected until the user chooses. Recommendation: default to Day 1 but keep it visible and editable.
- Whether `Collapse all` and `Expand all` should affect days as well as weeks. Recommendation: apply them to both so the controls remain predictable.
