## MODIFIED Requirements

### Requirement: Users can manage multiple named practice schedules
The system SHALL allow the user to create multiple named practice schedules, SHALL store schedule metadata including name, description, active state, created date, updated date, and week count, SHALL ensure exactly one schedule is active at a time, and SHALL allow the schedules view to keep a separate editing schedule in the Schedule Builder.

#### Scenario: User opens the new schedule form
- **WHEN** the user views the schedules screen before starting a new schedule
- **THEN** the system shows a `New Schedule` action instead of leaving the full creation form open by default

#### Scenario: User creates a new schedule
- **WHEN** the user expands the new schedule form and creates a schedule with a name
- **THEN** the system stores the schedule with generated metadata, initializes it with one week, switches the Schedule Builder to edit that new schedule, and keeps the current active schedule unchanged unless the user explicitly sets the new schedule active

#### Scenario: User switches the active schedule
- **WHEN** the user marks another schedule as active
- **THEN** the system marks that schedule as active, marks all other schedules as inactive, uses the newly active schedule for practice-focused views, and confirms that `Today` and `Weekly Plan` now use that schedule

#### Scenario: User switches the editing schedule
- **WHEN** the user chooses a different schedule to build
- **THEN** the system opens that schedule in the Schedule Builder, marks it as the editing schedule in the schedules UI, and keeps the active schedule unchanged until the user explicitly changes it

### Requirement: Users can build and reorder schedule placements
The system SHALL allow the user to add or remove lessons and songs from a schedule, assign each scheduled item to a week, day, and sort order, optionally store a practice focus and target minutes for that placement, add empty weeks explicitly, collapse or expand weeks and days, and use both week-level and day-level add-item entry points.

#### Scenario: New schedule starts with one empty week
- **WHEN** the user opens a newly created schedule in the Schedule Builder
- **THEN** the system shows Week 1 even when no items have been scheduled yet

#### Scenario: User adds a week
- **WHEN** the user adds a new week to the schedule
- **THEN** the system persists the added week, opens the new week in the builder, and collapses the previously open weeks

#### Scenario: User opens the add-item chooser
- **WHEN** the user opens add item from a week or day in the Schedule Builder
- **THEN** the system shows a modal with a clearly labeled target, does not preload the full item list by default, and instead offers search controls plus quick-pick suggestions such as favourites and recently practised items

#### Scenario: User adds an item to a day that already contains the same item
- **WHEN** the user attempts to add an item that is already scheduled in the same week and day
- **THEN** the system warns that the item already exists in that slot and allows the user to confirm the duplicate placement

#### Scenario: User reorders schedule items
- **WHEN** the user changes the order of items within the same schedule slot
- **THEN** the system persists the updated sort order and reflects it in schedule-based views
