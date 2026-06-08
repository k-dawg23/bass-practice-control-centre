# Bass Practice Control Centre

Local-first MVP for organizing bass lessons, songs, and a 12-week practice plan.

## What it does

- Prioritizes a Today view that answers what to practice next
- Shows a Weekly Plan grouped by day
- Keeps Courses in collapsible Site > Course > Module > Lesson sections
- Tracks songs separately from lesson courses
- Stores lesson status, notes, last-practised date, daily checklist state, and daily notes in a local JSON file
- Imports lesson data from CSV with row-level validation errors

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

## CSV format

Suggested columns:

```text
type,site,course,module,lesson_title,url,skill_area,difficulty,estimated_minutes,week,day,sort_order
```

Required fields:

- `type` must be `lesson` or `song`
- `site`
- `course`
- `lesson_title`
- `url`

Optional numeric fields are validated if present:

- `estimated_minutes`
- `week` from 1 to 12
- `day` from 1 to 7
- `sort_order`

Invalid rows are skipped and listed on the Import / Settings page.

## Sample data

- The app seeds itself with bundled sample data on first run.
- You can also download and re-import the same file from [public/sample-lessons.csv](/home/kdawg/AI/Bass_Practice_Control_Centre/public/sample-lessons.csv).

## Notes

- No authentication is required.
- Lesson links open normally in the browser.
- The app does not automate logins or scrape paid lesson content.
- Data is stored locally in `data/app-state.json`, not browser `localStorage`.
