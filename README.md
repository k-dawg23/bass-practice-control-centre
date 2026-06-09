# Bass Practice Control Centre

Local-first practice dashboard for organizing bass lessons, songs, reusable schedules, and daily practice history.

## What V2 adds

- Merge or replace CSV import modes
- Shared lesson and song library with schedule placement kept separate
- Multiple named practice schedules with one active schedule at a time
- Schedule builder for week, day, order, practice focus, and target minutes
- Practice history logging from the main practice surfaces
- Search, filters, tags, and favourites across the library
- Safer local data migration for existing V1 `data/app-state.json`

## Current navigation

- `Today`
- `Weekly Plan`
- `Courses`
- `Songs`
- `Schedules`
- `Progress / History`
- `Import / Settings`

## Local run

1. Install dependencies:

```bash
npm install
```

2. Start the app:

```bash
npm run dev
```

3. Open the local address shown in the terminal.

The local API stores your data in:

```text
data/app-state.json
```

## Import behavior

Supported columns:

```text
type,site,course,module,lesson_title,url,skill_area,tags,difficulty,estimated_minutes,week,day,sort_order,practice_focus,target_minutes
```

Required fields:

- `type` must be `lesson` or `song`
- `site`
- `course`
- `lesson_title`
- `url`

Optional fields:

- `tags`
- `difficulty`
- `estimated_minutes`
- `week`
- `day`
- `sort_order`
- `practice_focus`
- `target_minutes`

Validation rules:

- Invalid rows are skipped and reported with row-level errors.
- `week` and `day` must either both be present or both be blank.
- Numeric fields must be valid positive whole numbers where applicable.

Import modes:

- `Merge with existing data`: adds new items, updates matching imported metadata, preserves user progress, notes, favourites, practice history, and other schedules.
- `Replace existing data`: replaces the imported library and imported schedule placement data with the incoming dataset.

Duplicate matching order:

1. URL first
2. Then `type + site + course + module + lesson_title`

Schedule placement rule:

- Rows with `week` and `day` are imported onto the imported schedule context.
- Rows without `week` and `day` are imported into the shared library only and stay unscheduled until you place them manually.

## Schedule workflow

1. Import lessons and songs into the shared library.
2. Open `Schedules` to create one or more named schedules.
3. Mark one schedule active.
4. Add lessons or songs to the active schedule and assign:
   - `week`
   - `day`
   - `sort order`
   - optional `practice focus`
   - optional `target minutes`
5. Use `Today` and `Weekly Plan` to work from the active schedule.
6. Log practice from Today, Weekly Plan, Courses, or Songs to build local history.

## Sample data

- The app seeds itself with bundled sample data on first run.
- You can also download and re-import the sample file from [public/sample-lessons.csv](/home/kdawg/AI/Bass_Practice_Control_Centre/public/sample-lessons.csv).
- The sample includes both scheduled rows and one unscheduled example row.

## Backup and export notes

- The app is local-first and stores its state in `data/app-state.json`.
- The simplest backup is to copy that file somewhere safe before large imports or manual cleanup.
- No cloud sync is included.

## Notes

- No authentication is required.
- Lesson links open normally in the browser.
- The app does not automate logins or scrape paid lesson content.
- Existing V1 saved data is migrated into the V2 schedule model on load.
