## MODIFIED Requirements

### Requirement: Lessons and songs track progress state
The system SHALL let the user set each lesson or song to Not started, In progress, or Complete, and SHALL store the last practised date for each item while preserving those user-owned fields during merge imports.

#### Scenario: User updates lesson status
- **WHEN** the user changes a lesson status from the application
- **THEN** the system stores the new status and reflects it in status badges and progress summaries

#### Scenario: User records practice activity
- **WHEN** the user marks an item as practised or updates its status
- **THEN** the system stores a last practised date for that item

### Requirement: Lessons support per-item notes
The system SHALL let the user store notes for each lesson or song independently from daily notes, and SHALL preserve those notes unless the user explicitly chooses replace import mode.

#### Scenario: User adds lesson notes
- **WHEN** the user enters notes for a lesson or song
- **THEN** the system saves the notes and restores them when the item is viewed again

### Requirement: Weekly planning and daily checklist remain visible
The system SHALL show planned lessons and recurring practice checklist items by week and day for the active schedule, and SHALL allow checklist completion and daily notes to be stored locally.

#### Scenario: User reviews the weekly plan
- **WHEN** the user opens the Weekly Plan view
- **THEN** the system shows planned lessons and practice focus grouped by day for the selected week from the active schedule

#### Scenario: User completes daily checklist items
- **WHEN** the user ticks practice checklist items or saves a daily note
- **THEN** the system stores that daily practice state and shows it again on return

### Requirement: Practice history can be logged and reviewed
The system SHALL allow the user to log practice history entries that include date, lesson or song, schedule, minutes practised, notes, and completion status, and SHALL expose quick logging actions from practice-focused surfaces where practical.

#### Scenario: User logs practice from a practice surface
- **WHEN** the user uses a quick log action from Today, Weekly Plan, or an item detail surface
- **THEN** the system creates a history entry linked to the selected item and schedule

#### Scenario: User reviews practice history
- **WHEN** the user opens the Progress / History view
- **THEN** the system shows previously recorded practice log entries in a readable local history list
