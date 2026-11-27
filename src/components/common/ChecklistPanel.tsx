import React from 'react';
import { CheckSquare, RotateCcw, Square } from 'lucide-react';
import { useWorkspace } from '../../state/WorkspaceContext';

export interface ChecklistItemDef {
  id: string;
  label: string;
  detail?: string;
}

export const ChecklistPanel: React.FC<{
  checklistId: string;
  title: string;
  subtitle?: string;
  items: ChecklistItemDef[];
  disclaimer?: string;
}> = ({ checklistId, title, subtitle, items, disclaimer }) => {
  const { state, setChecklistItem, resetChecklist } = useWorkspace();
  const checkedMap = state.checklists[checklistId] || {};
  const doneCount = items.filter((it) => !!checkedMap[it.id]).length;
  const pct = items.length > 0 ? Math.round((doneCount / items.length) * 100) : 0;

  return (
    <div className="research-surface my-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h4 className="font-display text-base font-bold text-[var(--text-primary)]">{title}</h4>
          {subtitle ? <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{subtitle}</p> : null}
        </div>
        <div className="flex items-center gap-3">
          <span className="font-mono-code rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-bold text-[var(--accent-teal)] tabular-nums">
            {doneCount} / {items.length} ({pct}%)
          </span>
          {doneCount > 0 ? (
            <button
              type="button"
              onClick={() => resetChecklist(checklistId)}
              className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] px-2 py-1 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset</span>
            </button>
          ) : null}
        </div>
      </div>

      <div className="mb-4 h-2 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
        <div
          className="h-full bg-[var(--accent-teal)] transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="space-y-2">
        {items.map((item) => {
          const checked = !!checkedMap[item.id];
          return (
            <label
              key={item.id}
              className={`flex cursor-pointer items-start gap-3 rounded-md border p-3 transition-colors ${
                checked
                  ? 'border-[var(--accent-teal)]/35 bg-[var(--accent-teal-soft)]/50'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-subtle)]/40'
              }`}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={(e) => setChecklistItem(checklistId, item.id, e.target.checked)}
                className="sr-only"
              />
              {checked ? (
                <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-teal)]" />
              ) : (
                <Square className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-muted)]" />
              )}
              <span className="min-w-0 flex-1 text-sm">
                <span
                  className={`block font-semibold ${
                    checked
                      ? 'text-[var(--accent-teal)] line-through decoration-1'
                      : 'text-[var(--text-primary)]'
                  }`}
                >
                  {item.label}
                </span>
                {item.detail ? (
                  <span className="mt-0.5 block text-xs text-[var(--text-secondary)]">
                    {item.detail}
                  </span>
                ) : null}
              </span>
            </label>
          );
        })}
      </div>

      <p className="mt-3 text-xs text-[var(--text-muted)]">
        {disclaimer ||
          'Self-reported tracking saved locally in your browser. Completing checklist items records personal progress, not formal methodological or institutional certification.'}
      </p>
    </div>
  );
};
