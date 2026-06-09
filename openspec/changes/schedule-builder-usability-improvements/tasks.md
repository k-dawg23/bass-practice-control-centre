## 1. Schedule State And Creation Flow

- [x] 1.1 Extend schedule data and normalization to persist explicit week counts with backward-compatible defaults
- [x] 1.2 Update schedule creation so the form is collapsed behind a `New Schedule` button, new schedules start with one week, and the builder switches to editing the new schedule without changing the active schedule
- [x] 1.3 Update schedule card messaging so `Active schedule` and `Editing schedule` are clearly separated and confirmation text appears when either changes

## 2. Builder Layout And Interaction

- [x] 2.1 Add a schedule summary bar with sticky builder controls for `Add week`, `Collapse all`, and `Expand all`
- [x] 2.2 Implement collapsible weeks and days, compact empty day cards, and day-level controls including add item, clear day, and collapse
- [x] 2.3 Add week-level add-item entry points and make newly added weeks open while previous weeks collapse

## 3. Add-Item Modal And Validation

- [x] 3.1 Restyle the add-item modal with a darker overlay, smaller centered panel, sticky search area, and clearer target labeling
- [x] 3.2 Change the chooser to a search-first flow that starts without the full library list and offers quick-pick suggestions from favourites and recently practised items
- [x] 3.3 Add duplicate detection and confirmation when placing the same item into the same week and day

## 4. Verification

- [x] 4.1 Verify that empty added weeks persist across reloads and that older saved schedule data migrates cleanly
- [x] 4.2 Verify active-versus-editing schedule messaging, new-week opening behavior, and collapse controls on desktop and mobile widths
- [x] 4.3 Verify the add-item modal backdrop, search-first behavior, quick-pick suggestions, and duplicate confirmation flow
