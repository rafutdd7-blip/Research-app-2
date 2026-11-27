import React from 'react';
import { ArrowRight, BookOpenCheck, Download, HelpCircle, ShieldCheck } from 'lucide-react';
import {
  buildFullUserManualMarkdown,
  MODULE_CLASS_NOTES,
} from '../../data/classNotes';
import { useWorkspace } from '../../state/WorkspaceContext';
import { downloadTextFile } from '../../utils/export';
import { Modal } from '../common/Modal';

export const UserManualModal: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  const { navigateTo } = useWorkspace();

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Full Beginner User Manual & Class Notes (Modules 00–10)"
      subtitle="Step-by-step operating guide, AI software directory clarification, and pre-automation researcher gates."
      maxWidthClass="max-w-4xl"
    >
      <div className="space-y-6 text-xs">
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--accent-teal)]/35 bg-[var(--accent-teal-soft)]/45 p-4">
          <div className="max-w-xl">
            <h3 className="font-display text-sm font-bold text-[var(--accent-teal)]">
              How to Use This Manual
            </h3>
            <p className="mt-1 leading-relaxed text-[var(--text-primary)]">
              Every module also has a collapsible <strong>Beginner Class Notes &amp; Human Gate</strong> banner at the top of its page. Download the complete manual below for offline study or thesis onboarding.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              downloadTextFile(
                'SLR_Research_Lab_User_Manual.md',
                buildFullUserManualMarkdown(),
                'text/markdown;charset=utf-8',
              )
            }
            className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent-teal)] px-3.5 py-2 text-xs font-bold text-white hover:bg-[var(--accent-teal-hover)]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download Full Manual (.md)</span>
          </button>
        </div>

        {/* Architectural Clarification */}
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
          <h3 className="font-display mb-2 flex items-center gap-1.5 text-sm font-bold text-[var(--text-primary)]">
            <ShieldCheck className="h-4 w-4 text-[var(--accent-teal)]" />
            <span>
              Can This Platform Act as an AI-Powered Research Software Directory with Human-First Gates?
            </span>
          </h3>
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
              <strong className="text-[var(--accent-teal)]">
                1. Role as a Research Software Directory &amp; Workbench
              </strong>
              <p className="mt-1 leading-relaxed text-[var(--text-secondary)]">
                Yes — conceptually it organizes your 8 project directories (<code className="font-mono-code">00_admin/</code> to <code className="font-mono-code">07_outputs/</code>), matches tools by Tier (OpenAlex, Zotero, Rayyan, R/renv, NotebookLM), tracks live workspace state locally, and preserves audit logs. Today it runs safely client-side (with simulated browser R previews); connecting live Gemini/R backend routes later keeps the exact same governance contracts.
              </p>
            </div>
            <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
              <strong className="text-[var(--accent-teal)]">
                2. Asking the Researcher Before Technical Automation
              </strong>
              <p className="mt-1 leading-relaxed text-[var(--text-secondary)]">
                Under <strong>Zero Autonomous Override</strong>, technical tools never silently decide scientific inclusions, exclusions, or gaps. Every module now presents explicit <strong>Pre-Automation Researcher Gate Questions</strong> asking you to confirm prerequisites (recall ≥90%, read-only archives, PDF page anchors, privacy check) before advancing.
              </p>
            </div>
          </div>
        </div>

        {/* All 11 Modules Class Notes */}
        <div className="space-y-3">
          <h3 className="font-display flex items-center gap-1.5 text-sm font-bold uppercase tracking-wider text-[var(--text-primary)]">
            <BookOpenCheck className="h-4 w-4 text-[var(--accent-teal)]" />
            <span>Module-by-Module Beginner Class Notes</span>
          </h3>

          {MODULE_CLASS_NOTES.map((note) => (
            <div
              key={note.moduleId}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4"
            >
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
                <div>
                  <span className="font-mono-code mr-2 rounded bg-[var(--bg-navy)] px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {note.moduleNumber === '00' ? 'DASHBOARD' : `M${note.moduleNumber}`}
                  </span>
                  <strong className="font-display text-sm text-[var(--text-primary)]">
                    {note.title}
                  </strong>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigateTo(note.moduleId);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1 font-bold text-[var(--accent-teal)] hover:underline"
                >
                  <span>Go to Module</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <p className="font-medium text-[var(--text-primary)]">{note.beginnerGoalEn}</p>
              <p className="mt-1 text-[var(--text-secondary)]">{note.beginnerGoalBn}</p>
              <p className="mt-1.5 italic text-[var(--text-secondary)]">
                <strong>Analogy:</strong> {note.plainAnalogy}
              </p>

              <div className="mt-2.5 grid gap-3 md:grid-cols-2">
                <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
                  <div className="mb-1 font-bold text-[var(--text-primary)]">
                    How to Guide Step-by-Step:
                  </div>
                  <ol className="list-decimal space-y-1 pl-4 text-[var(--text-secondary)]">
                    {note.howToGuideSteps.map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ol>
                </div>

                <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5">
                  <div className="mb-1 flex items-center gap-1 font-bold text-[var(--accent-teal)]">
                    <HelpCircle className="h-3.5 w-3.5" />
                    <span>Ask Researcher Before Automation:</span>
                  </div>
                  <ul className="space-y-1 text-[var(--text-primary)]">
                    {note.askResearcherBeforeAutomation.map((q) => (
                      <li key={q.id}>• {q.question}</li>
                    ))}
                  </ul>
                  <div className="mt-2 border-t border-[var(--border-subtle)] pt-1.5 text-[11px] text-[var(--text-secondary)]">
                    <strong>Output:</strong> {note.requiredArtifact}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
};
