import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpenCheck,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Lock,
  ShieldCheck,
  Unlock,
} from 'lucide-react';
import { MODULE_CLASS_NOTES } from '../../data/classNotes';
import { useWorkspace } from '../../state/WorkspaceContext';

export const ClassNotesPanel: React.FC<{
  moduleId: string;
  defaultOpen?: boolean;
}> = ({ moduleId, defaultOpen = false }) => {
  const { state, setChecklistItem } = useWorkspace();
  const [open, setOpen] = useState(defaultOpen);

  const note = MODULE_CLASS_NOTES.find((n) => n.moduleId === moduleId);
  if (!note) return null;

  const checklistId = `pre-gate-${moduleId}`;
  const checkedMap = state.checklists[checklistId] || {};
  const gatePassedCount = note.askResearcherBeforeAutomation.filter(
    (q) => checkedMap[q.id],
  ).length;
  const allGatesPassed =
    gatePassedCount === note.askResearcherBeforeAutomation.length;

  return (
    <div className="no-print mt-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/80">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-left"
      >
        <div className="flex flex-wrap items-center gap-2">
          <BookOpenCheck className="h-4 w-4 text-[var(--accent-teal)]" />
          <span className="font-display text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
            Beginner Class Notes &amp; How to Guide This Module
          </span>
          <span
            className={`font-mono-code inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold ${
              allGatesPassed
                ? 'bg-[var(--status-success-soft)] text-[var(--status-success)]'
                : 'bg-[var(--accent-amber-soft)] text-[var(--accent-amber-ink)]'
            }`}
          >
            {allGatesPassed ? (
              <Unlock className="h-3 w-3" />
            ) : (
              <Lock className="h-3 w-3" />
            )}
            <span>
              Human Gate: {gatePassedCount}/{note.askResearcherBeforeAutomation.length}
            </span>
          </span>
        </div>

        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-teal)]">
          <span>{open ? 'Hide Notes' : 'Read Guide'}</span>
          {open ? (
            <ChevronUp className="h-4 w-4" />
          ) : (
            <ChevronDown className="h-4 w-4" />
          )}
        </span>
      </button>

      {open && (
        <div className="space-y-4 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-xs">
          {/* Plain-language Goal & Analogy */}
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <div className="font-mono-code mb-1 text-[10px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
                In Simple Words (English + বাংলা)
              </div>
              <p className="font-medium leading-relaxed text-[var(--text-primary)]">
                {note.beginnerGoalEn}
              </p>
              <p className="mt-1.5 leading-relaxed text-[var(--text-secondary)]">
                {note.beginnerGoalBn}
              </p>
            </div>

            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <div className="font-mono-code mb-1 text-[10px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
                Intuitive Analogy &amp; Watch Out For
              </div>
              <p className="leading-relaxed text-[var(--text-primary)]">
                {note.plainAnalogy}
              </p>
              <div className="mt-2 flex items-start gap-1.5 rounded border border-[var(--status-warning)]/30 bg-[var(--status-warning-soft)] p-2 text-[11px] text-[var(--status-warning)]">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  <strong>Avoid:</strong> {note.commonBeginnerMistake}
                </span>
              </div>
            </div>
          </div>

          {/* Step-by-Step Guide */}
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="font-mono-code mb-2 text-[10px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
              Step-by-Step How to Complete Module {note.moduleNumber}
            </div>
            <ol className="space-y-1.5 pl-4 text-[var(--text-primary)] list-decimal">
              {note.howToGuideSteps.map((step, i) => (
                <li key={i} className="leading-relaxed">
                  {step}
                </li>
              ))}
            </ol>
          </div>

          {/* Pre-Automation Ask the Researcher Gate */}
          <div className="rounded-lg border border-[var(--accent-teal)]/35 bg-[var(--accent-teal-soft)]/35 p-3.5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-bold text-[var(--accent-teal)]">
                <HelpCircle className="h-4 w-4 shrink-0" />
                <span>
                  Pre-Automation Gate — Questions the System Asks the Researcher First
                </span>
              </div>
              <span className="font-mono-code text-[11px] font-bold text-[var(--text-primary)]">
                {allGatesPassed
                  ? '✓ Ready for technical tools'
                  : 'Confirm human prerequisites below'}
              </span>
            </div>
            <div className="space-y-2">
              {note.askResearcherBeforeAutomation.map((q) => {
                const checked = Boolean(checkedMap[q.id]);
                return (
                  <label
                    key={q.id}
                    className={`flex cursor-pointer items-start gap-2.5 rounded border px-3 py-2 transition-colors ${
                      checked
                        ? 'border-[var(--status-success)]/40 bg-[var(--bg-surface)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]/80'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        setChecklistItem(checklistId, q.id, e.target.checked)
                      }
                      className="mt-0.5 h-3.5 w-3.5 accent-[var(--accent-teal)]"
                    />
                    <span className="font-medium leading-relaxed text-[var(--text-primary)]">
                      {q.question}
                    </span>
                  </label>
                );
              })}
            </div>
            <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)]">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent-teal)]" />
              <span>
                <strong>Expected Output Before Advancing:</strong>{' '}
                {note.requiredArtifact}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
