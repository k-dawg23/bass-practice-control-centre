## MODIFIED Requirements

### Requirement: CSV import validates incoming lesson data
The system SHALL allow the user to import CSV data for lessons and songs, SHALL let the user choose between merge and replace modes, SHALL validate rows against the supported columns, and SHALL report invalid rows without storing malformed records.

#### Scenario: Valid CSV rows are imported in merge mode
- **WHEN** the user imports a CSV file in merge mode containing supported columns and valid rows
- **THEN** the system merges new or matching lesson and song records into local data, preserves existing user progress and notes, imports rows without week/day placement as unscheduled library items, and reports how many rows were processed, added, updated or skipped, and rejected

#### Scenario: Valid CSV rows are imported in replace mode
- **WHEN** the user imports a CSV file in replace mode containing supported columns and valid rows
- **THEN** the system replaces the existing imported library and any imported schedule placement data with the imported dataset, leaves rows without week/day placement unscheduled, and reports a successful import summary

#### Scenario: Schedule placement is only created from rows with explicit placement data
- **WHEN** the user imports a valid row that does not include week or day placement data
- **THEN** the system imports the lesson or song into the shared library without placing it on any schedule until the user schedules it manually

#### Scenario: Duplicate rows are matched deterministically during merge
- **WHEN** the user imports rows that match existing library records
- **THEN** the system identifies duplicates using the stored URL first and otherwise falls back to matching by type, site, course, module, and lesson title before deciding whether to update or skip the row

#### Scenario: Invalid CSV rows are rejected with feedback
- **WHEN** the user imports a CSV file containing missing required fields, unsupported types, or invalid numeric values
- **THEN** the system skips the invalid rows and shows row-level validation errors explaining why each row failed

### Requirement: Sample data is available for first use
The system SHALL include sample CSV data that reflects the lesson outline and 12-week practice plan so the app can be explored immediately after setup, and SHALL keep those samples aligned with the supported import format for lessons and songs.

#### Scenario: User wants to try the app quickly
- **WHEN** the user follows the local run instructions
- **THEN** the repository contains sample CSV data that can be imported without additional preparation

### Requirement: Practice data persists locally
The system SHALL persist imported records and user practice metadata locally in the application data file, SHALL preserve existing V1 user data through migration, and SHALL document how local data can be backed up or exported.

#### Scenario: User reloads the application
- **WHEN** the user refreshes the page after importing data or updating practice state
- **THEN** the previously stored lessons, songs, schedules, notes, statuses, and history data remain available

#### Scenario: Existing V1 data is opened in V2
- **WHEN** the user starts V2 with a V1 `data/app-state.json`
- **THEN** the system migrates the stored data into the newer schema without discarding existing imported items, item progress, notes, checklist state, or day notes
