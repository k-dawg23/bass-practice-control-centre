import { useState, type PropsWithChildren } from "react";

import { STATUS_OPTIONS, VIEW_LABELS } from "./constants";
import type { ContentItem, ItemProgress, LessonStatus, ViewName } from "./types";

export function Shell({
  activeView,
  setActiveView,
  children,
}: PropsWithChildren<{
  activeView: ViewName;
  setActiveView: (view: ViewName) => void;
}>) {
  const entries = Object.entries(VIEW_LABELS) as Array<[ViewName, string]>;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <p className="brand-kicker">Local-first dashboard</p>
          <h1>Bass Practice Control Centre</h1>
          <p className="brand-copy">A practical command centre for lessons, songs, schedules, and what to practise next.</p>
        </div>
        <nav className="nav-list" aria-label="Primary">
          {entries.map(([view, label]) => (
            <button
              key={view}
              type="button"
              className={view === activeView ? "nav-button active" : "nav-button"}
              onClick={() => setActiveView(view)}
            >
              {label}
            </button>
          ))}
        </nav>
      </aside>
      <main className="main-panel">
        <nav className="mobile-nav" aria-label="Mobile">
          {entries.map(([view, label]) => (
            <button
              key={view}
              type="button"
              className={view === activeView ? "mobile-nav-button active" : "mobile-nav-button"}
              onClick={() => setActiveView(view)}
            >
              {label}
            </button>
          ))}
        </nav>
        {children}
      </main>
    </div>
  );
}

export function SectionCard({
  title,
  subtitle,
  action,
  children,
}: PropsWithChildren<{
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}>) {
  return (
    <section className="section-card">
      <header className="section-header">
        <div>
          <h2>{title}</h2>
          {subtitle ? <p>{subtitle}</p> : null}
        </div>
        {action ? <div>{action}</div> : null}
      </header>
      {children}
    </section>
  );
}

export function StatusBadge({ status }: { status: LessonStatus }) {
  return <span className={`status-badge ${status}`}>{STATUS_OPTIONS.find((option) => option.value === status)?.label}</span>;
}

export function PracticeLogForm({
  defaultStatus,
  onSubmit,
}: {
  defaultStatus: LessonStatus;
  onSubmit: (payload: { date: string; minutesPractised: number | null; notes: string; completionStatus: LessonStatus }) => void;
}) {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [minutes, setMinutes] = useState("");
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState<LessonStatus>(defaultStatus);

  return (
    <div className="log-form">
      <label className="field">
        <span>Date</span>
        <input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
      </label>
      <label className="field">
        <span>Minutes</span>
        <input type="number" min="0" value={minutes} onChange={(event) => setMinutes(event.target.value)} placeholder="20" />
      </label>
      <label className="field">
        <span>Completion status</span>
        <select value={status} onChange={(event) => setStatus(event.target.value as LessonStatus)}>
          {STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <label className="field field-full">
        <span>Practice notes</span>
        <textarea rows={3} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="What improved, what dragged, what to repeat next?" />
      </label>
      <button
        type="button"
        className="secondary-button"
        onClick={() =>
          onSubmit({
            date,
            minutesPractised: minutes.trim() ? Number(minutes) : null,
            notes,
            completionStatus: status,
          })
        }
      >
        Save practice log
      </button>
    </div>
  );
}

export function LessonCard({
  item,
  progress,
  compact = false,
  scheduledComplete = false,
  showScheduleMeta,
  onStatusChange,
  onNotesChange,
  onMarkPractised,
  onToggleFavourite,
  onLogPractice,
}: {
  item: ContentItem;
  progress: ItemProgress;
  compact?: boolean;
  scheduledComplete?: boolean;
  showScheduleMeta?: React.ReactNode;
  onStatusChange: (status: LessonStatus) => void;
  onNotesChange: (notes: string) => void;
  onMarkPractised: () => void;
  onToggleFavourite: () => void;
  onLogPractice?: (payload: { date: string; minutesPractised: number | null; notes: string; completionStatus: LessonStatus }) => void;
}) {
  const displayStatus = scheduledComplete ? "complete" : progress.status;
  const [showLogForm, setShowLogForm] = useState(false);

  return (
    <article className={compact ? "lesson-card compact" : "lesson-card"}>
      <div className="lesson-card-topline">
        <div>
          <div className="eyebrow-row">
            <span className="pill">{item.skillArea}</span>
            {item.tags.length > 1 ? <span className="pill subtle">{item.tags.length} tags</span> : null}
            {item.isFavourite ? <span className="pill favourite">Favourite</span> : null}
            <StatusBadge status={displayStatus} />
          </div>
          <h3>{item.lessonTitle}</h3>
          <p className="meta-line">
            {item.site} / {item.course} / {item.module}
          </p>
          {showScheduleMeta ? <div className="schedule-meta">{showScheduleMeta}</div> : null}
        </div>
        <div className="card-actions">
          <button type="button" className="ghost-button" onClick={onToggleFavourite}>
            {item.isFavourite ? "Unfavourite" : "Favourite"}
          </button>
          <a href={item.url} target="_blank" rel="noreferrer" className="link-button">
            Open lesson
          </a>
        </div>
      </div>

      <div className="lesson-card-grid">
        <label className="field">
          <span>Status</span>
          <select value={displayStatus} onChange={(event) => onStatusChange(event.target.value as LessonStatus)}>
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <div className="mini-stats">
          <span>{item.difficulty}</span>
          <span>{item.estimatedMinutes ? `${item.estimatedMinutes} min` : "Flexible"}</span>
          <span>{progress.lastPractised ? `Last practised ${progress.lastPractised}` : "Not practised yet"}</span>
        </div>
      </div>

      <div className="tag-row">
        {item.tags.map((tag) => (
          <span key={tag} className="tag-chip">
            {tag}
          </span>
        ))}
      </div>

      {!compact ? (
        <>
          <label className="field">
            <span>Notes</span>
            <textarea
              rows={3}
              value={progress.notes}
              onChange={(event) => onNotesChange(event.target.value)}
              placeholder="Add lesson-specific notes, sticking points, or technique cues."
            />
          </label>
          <div className="action-row">
            <button type="button" className="secondary-button" onClick={onMarkPractised}>
              Mark practised today
            </button>
            {onLogPractice ? (
              <button type="button" className="secondary-button" onClick={() => setShowLogForm((current) => !current)}>
                {showLogForm ? "Hide log form" : "Log practice"}
              </button>
            ) : null}
          </div>
          {showLogForm && onLogPractice ? (
            <PracticeLogForm
              defaultStatus={progress.status}
              onSubmit={(payload) => {
                onLogPractice(payload);
                setShowLogForm(false);
              }}
            />
          ) : null}
        </>
      ) : null}
    </article>
  );
}
