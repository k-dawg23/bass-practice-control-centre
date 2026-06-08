import type { PropsWithChildren } from "react";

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
          <p className="brand-copy">A simple command centre for lessons, songs, and what to practice next.</p>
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

export function LessonCard({
  item,
  progress,
  compact = false,
  scheduledComplete = false,
  onStatusChange,
  onNotesChange,
  onMarkPractised,
}: {
  item: ContentItem;
  progress: ItemProgress;
  compact?: boolean;
  scheduledComplete?: boolean;
  onStatusChange: (status: LessonStatus) => void;
  onNotesChange: (notes: string) => void;
  onMarkPractised: () => void;
}) {
  const displayStatus = scheduledComplete ? "complete" : progress.status;

  return (
    <article className={compact ? "lesson-card compact" : "lesson-card"}>
      <div className="lesson-card-topline">
        <div>
          <div className="eyebrow-row">
            <span className="pill">{item.skillArea}</span>
            <StatusBadge status={displayStatus} />
          </div>
          <h3>{item.lessonTitle}</h3>
          <p className="meta-line">
            {item.site} / {item.course} / {item.module}
          </p>
        </div>
        <a href={item.url} target="_blank" rel="noreferrer" className="link-button">
          Open lesson
        </a>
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
          <button type="button" className="secondary-button" onClick={onMarkPractised}>
            Mark practised today
          </button>
        </>
      ) : null}
    </article>
  );
}
