## ADDED Requirements

### Requirement: Practice-focused navigation
The system SHALL provide navigation to Today, Weekly Plan, Courses, Songs, Progress, and Import / Settings views, and SHALL render that navigation in a desktop sidebar and a simplified responsive mobile layout.

#### Scenario: Desktop navigation is available
- **WHEN** the application is opened on a desktop-sized viewport
- **THEN** the user sees persistent navigation links for Today, Weekly Plan, Courses, Songs, Progress, and Import / Settings

#### Scenario: Mobile navigation is simplified
- **WHEN** the application is opened on a tablet or mobile-sized viewport
- **THEN** the user can switch between the same core views using a compact responsive navigation layout

### Requirement: Today view prioritizes current practice
The system SHALL present a Today view that surfaces the next recommended lesson, the current practice checklist, the current practice or song focus, and a notes field before the full lesson library.

#### Scenario: Today view answers what to practice now
- **WHEN** the user opens the Today view and at least one incomplete lesson exists
- **THEN** the system shows the next recommended lesson and related practice information above secondary content

#### Scenario: Today view remains useful without a next lesson
- **WHEN** the user opens the Today view and no incomplete lessons remain in the current plan
- **THEN** the system still shows the checklist, focus area, and notes field with a clear completed-plan state

### Requirement: Course library supports deep lesson collections
The system SHALL present lesson content in collapsible Site > Course > Module > Lesson groups and SHALL expose clear lesson status badges without requiring the user to open external lesson pages.

#### Scenario: User browses a large course library
- **WHEN** the user opens the Courses view with imported lesson data
- **THEN** the system groups lessons by site, course, and module with collapsible sections to reduce clutter

#### Scenario: User opens a lesson link
- **WHEN** the user selects a lesson link from the application
- **THEN** the system opens the stored URL as a normal browser link without attempting login automation or content scraping
