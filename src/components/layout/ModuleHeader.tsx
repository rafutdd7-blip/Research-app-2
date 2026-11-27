import React from 'react';
import { Bookmark, BookmarkCheck, CheckCircle2, Circle, Clock, AlertCircle } from 'lucide-react';
import type { ModuleDefinition } from '../../data/curriculum';
import { useWorkspace } from '../../state/WorkspaceContext';
import type { ModuleProgressStatus } from '../../types/workspace';
import { ClassNotesPanel } from '../common/ClassNotesPanel';

const STATUS_OPTIONS: {
  value: ModuleProgressStatus;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}[] = [
  { value: 'NOT_STARTED', label: 'Not Started', Icon: Circle },
  { value: 'IN_PROGRESS', label: 'In Progress', Icon: Clock },
  { value: 'COMPLETED', label: 'Completed', Icon: CheckCircle2 },
  { value: 'NEEDS_REVISION', label: 'Needs Revision', Icon: AlertCircle },
];

export const ModuleHeader: React.FC<{
  module: ModuleDefinition;
}> = ({ module }) => {
  const { state, setModuleStatus, toggleBookmark, isBookmarked } = useWorkspace();
  const status = state.moduleStatus[module.id] || 'NOT_STARTED';
  const bookmarked = isBookmarked(module.id);

  return (
    <header className="research-surface mb-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 md:p-7">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-mono-code rounded bg-[var(--bg-nav)] px-2.5 py-1 font-bold text-white">
            {module.number === '00' ? 'WORKSPACE' : `MODULE ${module.number}`}
          </span>
          <span className="font-semibold uppercase tracking-wider text-[var(--accent-teal)]">
            {module.category}
          </span>
          <span className="text-[var(--text-muted)]">· {module.stageMapping}</span>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          {module.id !== 'dashboard' ? (
            <div className="flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                Status:
              </span>
              <select
                aria-label="Module progress status"
                value={status}
                onChange={(e) =>
                  setModuleStatus(module.id, e.target.value as ModuleProgressStatus)
                }
                className="bg-transparent text-xs font-semibold text-[var(--text-primary)] focus:outline-none"
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value} className="bg-[var(--bg-surface)]">
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <button
            type="button"
            onClick={() =>
              toggleBookmark({
                moduleId: module.id,
                title: module.title,
              })
            }
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors ${
              bookmarked
                ? 'border-[var(--accent-amber)] bg-[var(--accent-amber-soft)] text-[var(--accent-amber-ink)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
            }`}
          >
            {bookmarked ? (
              <BookmarkCheck className="h-3.5 w-3.5" />
            ) : (
              <Bookmark className="h-3.5 w-3.5" />
            )}
            <span>{bookmarked ? 'Bookmarked' : 'Bookmark'}</span>
          </button>
        </div>
      </div>

      <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] md:text-[31px]">
        {module.title}
      </h1>
      <p className="mt-1 text-base font-medium text-[var(--accent-teal)]">{module.bilingualTitle}</p>
      <p className="prose-measure mt-2.5 text-[15px] leading-relaxed text-[var(--text-secondary)]">
        {module.summary}
      </p>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-secondary)]">
        <span>
          <strong className="text-[var(--text-primary)]">Expected Artifact:</strong>{' '}
          {module.expectedOutput}
        </span>
        <span className="font-mono-code text-[11px] text-[var(--text-muted)]">
          Sources: {module.sourceFiles.join(', ')}
        </span>
      </div>

      <ClassNotesPanel moduleId={module.id} />
    </header>
  );
};
