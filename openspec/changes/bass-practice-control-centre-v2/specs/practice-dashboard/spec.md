## MODIFIED Requirements

### Requirement: Practice-focused navigation
The system SHALL provide navigation to Today, Weekly Plan, Courses, Songs, Schedules, Progress / History, and Import / Settings views, and SHALL render that navigation in a desktop sidebar and a simplified responsive mobile layout.

#### Scenario: Desktop navigation is available
- **WHEN** the application is opened on a desktop-sized viewport
- **THEN** the user sees persistent navigation links for Today, Weekly Plan, Courses, Songs, Schedules, Progress / History, and Import / Settings

#### Scenario: Mobile navigation is simplified
- **WHEN** the application is opened on a tablet or mobile-sized viewport
- **THEN** the user can switch between the same core views using a compact responsive navigation layout

### Requirement: Today view prioritizes current practice
The system SHALL present a Today view that surfaces the next recommended lesson or song from the active schedule, the current practice checklist, the current focus, and quick practice logging before the full library.

#### Scenario: Today view answers what to practice now
- **WHEN** the user opens the Today view and at least one incomplete scheduled item exists in the active schedule
- **THEN** the system shows the next recommended scheduled item and related practice information above secondary content

#### Scenario: Today view remains useful without a next scheduled item
- **WHEN** the user opens the Today view and no incomplete scheduled items remain in the active schedule
- **THEN** the system still shows the checklist, focus area, quick logging access, and a clear completed-plan state

### Requirement: Course and song libraries support discovery without clutter
The system SHALL present lesson content in collapsible Site > Course > Module > Lesson groups, SHALL support basic search and filtering across the library, and SHALL allow lessons and songs to be marked as favourites.

#### Scenario: User browses a large course library
- **WHEN** the user opens the Courses view with imported lesson data
- **THEN** the system groups lessons by site, course, and module with collapsible sections to reduce clutter

#### Scenario: User filters the library
- **WHEN** the user searches or filters by type, site, course, status, difficulty, or skill area or tag
- **THEN** the system narrows the visible library items to the matching records

#### Scenario: User views favourites
- **WHEN** the user marks lessons or songs as favourites and enables a favourites filter or section
- **THEN** the system shows only favourited items within the current library view

#### Scenario: User opens a lesson link
- **WHEN** the user selects a lesson link from the application
- **THEN** the system opens the stored URL as a normal browser link without attempting login automation or content scraping
