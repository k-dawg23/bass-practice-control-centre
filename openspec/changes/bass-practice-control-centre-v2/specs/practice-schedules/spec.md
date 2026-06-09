## ADDED Requirements

### Requirement: Users can manage multiple named practice schedules
The system SHALL allow the user to create multiple named practice schedules, SHALL store schedule metadata including name, description, active state, created date, and updated date, and SHALL ensure exactly one schedule is active at a time.

#### Scenario: User creates a new schedule
- **WHEN** the user creates a schedule and provides a name
- **THEN** the system stores the schedule with generated metadata and keeps the current active schedule unchanged unless the user explicitly activates the new one

#### Scenario: User switches the active schedule
- **WHEN** the user marks another schedule as active
- **THEN** the system marks that schedule as active, marks all other schedules as inactive, and uses the newly active schedule for practice-focused views

### Requirement: Schedule entries remain separate from the shared library
The system SHALL store lessons and songs in a reusable shared library and SHALL allow the same lesson or song to appear in more than one schedule without duplicating the library item itself.

#### Scenario: User reuses one item across schedules
- **WHEN** the user adds the same lesson or song to two different schedules
- **THEN** the system stores two schedule placements that reference the same library item and preserves one shared set of item metadata

### Requirement: Users can build and reorder schedule placements
The system SHALL allow the user to add or remove lessons and songs from a schedule, assign each scheduled item to a week, day, and sort order, and optionally store a practice focus and target minutes for that placement.

#### Scenario: User schedules an item
- **WHEN** the user adds a lesson or song to a schedule with week, day, or ordering details
- **THEN** the system stores a schedule entry linked to that schedule and item

#### Scenario: User reorders schedule items
- **WHEN** the user changes the order of items within the same schedule slot
- **THEN** the system persists the updated sort order and reflects it in schedule-based views
