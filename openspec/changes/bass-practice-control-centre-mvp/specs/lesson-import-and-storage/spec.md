## ADDED Requirements

### Requirement: CSV import validates incoming lesson data
The system SHALL allow the user to import CSV data for lessons and songs, SHALL validate rows against the supported columns, and SHALL report invalid rows without storing malformed records.

#### Scenario: Valid CSV rows are imported
- **WHEN** the user imports a CSV file containing supported columns and valid rows
- **THEN** the system stores the parsed records locally and reports a successful import summary

#### Scenario: Invalid CSV rows are rejected with feedback
- **WHEN** the user imports a CSV file containing missing required fields or invalid numeric values
- **THEN** the system skips the invalid rows and shows row-level validation errors explaining why each row failed

### Requirement: Sample data is available for first use
The system SHALL include sample CSV data that reflects the lesson outline and 12-week practice plan so the MVP can be explored immediately after setup.

#### Scenario: User wants to try the app quickly
- **WHEN** the user follows the local run instructions
- **THEN** the repository contains sample CSV data that can be imported without additional preparation

### Requirement: Practice data persists locally
The system SHALL persist imported records and user practice metadata locally in the browser without requiring a backend or external API.

#### Scenario: User reloads the application
- **WHEN** the user refreshes the page after importing data or updating practice state
- **THEN** the previously stored lessons, songs, notes, statuses, and checklist data remain available
