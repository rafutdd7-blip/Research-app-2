import React, { useState } from 'react';
import {
  CheckCircle2,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  createInitialHllrState,
  ERROR_VECTORS_17,
  PRE_SUBMISSION_CHECKLIST,
  SIX_GATES_VALIDATION,
  TEN_STEP_VERIFICATION,
} from '../../data/hllrFramework';
import { useWorkspace } from '../../state/WorkspaceContext';

export const GlobalVerificationDrawer: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  const { state, updateLabData, navigateTo } = useWorkspace();
  const [tab, setTab] = useState<'six-gate' | 'ten-step' | 'presub'>('six-gate');

  if (!open) return null;

  const hllr = state.labData.hllr || createInitialHllrState();

  const updateHllr = (patch: Partial<typeof hllr>) => {
    updateLabData((prev) => ({
      ...prev,
      hllr: {
        ...(prev.hllr || createInitialHllrState()),
        ...patch,
      },
    }));
  };

  const gatesPassed = SIX_GATES_VALIDATION.filter(
    (g) => hllr.sixGateScores[g.id] === 'pass',
  ).length;
  const stepsDone = TEN_STEP_VERIFICATION.filter(
    (s) => Boolean(hllr.tenStepChecks[s.id]),
  ).length;
  const blockedVectorsCount = new Set(
    TEN_STEP_VERIFICATION.filter((s) => Boolean(hllr.tenStepChecks[s.id])).flatMap(
      (s) => s.blocksErrorVectors,
    ),
  ).size;
  const preSubDone = PRE_SUBMISSION_CHECKLIST.filter(
    (p) => Boolean(hllr.preSubmissionChecks[p.id]),
  ).length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Global Six-Gate and 10-Step Verification Drawer"
      className="fixed inset-0 z-50 flex justify-end bg-[#080E17]/65 backdrop-blur-[2px]"
    >
      <div className="flex h-full w-full max-w-2xl flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] px-6 py-4">
          <div>
            <div className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
              Global Epistemic &amp; Verification Overlay · HLLR-AI Spine 3
            </div>
            <h2 className="font-display mt-0.5 text-lg font-bold text-[var(--text-primary)]">
              Six-Gate Gap Validator &amp; 10-Step Verification Protocol
            </h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Active globally alongside Module 04 Five-Gate Radar &amp; Research Planner.{' '}
              <button
                type="button"
                onClick={() => {
                  navigateTo('hllr');
                  onClose();
                }}
                className="font-semibold text-[var(--accent-teal)] underline hover:text-[var(--accent-teal-hover)]"
              >
                Open full HLLR-AI Studio
              </button>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Verification Drawer"
            className="rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Summary Telemetry Line */}
        <div className="grid grid-cols-3 divide-x divide-[var(--border-subtle)] border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2.5 text-xs">
          <div className="px-2">
            <div className="text-[11px] text-[var(--text-muted)]">Six-Gate Gap Test</div>
            <div className="font-mono-code font-bold text-[var(--text-primary)] tabular-nums">
              {gatesPassed} / {SIX_GATES_VALIDATION.length} passed
            </div>
          </div>
          <div className="px-3">
            <div className="text-[11px] text-[var(--text-muted)]">10-Step Verification</div>
            <div className="font-mono-code font-bold text-[var(--text-primary)] tabular-nums">
              {stepsDone} / 10 · {blockedVectorsCount}/17 Error Vectors Blocked
            </div>
          </div>
          <div className="px-3">
            <div className="text-[11px] text-[var(--text-muted)]">Pre-Submission Audit</div>
            <div className="font-mono-code font-bold text-[var(--text-primary)] tabular-nums">
              {preSubDone} / {PRE_SUBMISSION_CHECKLIST.length} signed
            </div>
          </div>
        </div>

        {/* Clean Single-Line Tabs */}
        <div className="flex gap-1 border-b border-[var(--border-subtle)] px-6 pt-3">
          {[
            { id: 'six-gate', label: 'Six-Gate Gap Test' },
            { id: 'ten-step', label: '10-Step Verification (17 Vectors)' },
            { id: 'presub', label: 'COPE/ICMJE Pre-Submission' },
          ].map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id as typeof tab)}
                className={`border-b-2 px-3 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'border-[var(--accent-teal)] text-[var(--accent-teal)]'
                    : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {tab === 'six-gate' ? (
            <div className="space-y-3">
              {SIX_GATES_VALIDATION.map((gate) => {
                const status = hllr.sixGateScores[gate.id] || 'pending';
                const note = hllr.sixGateNotes[gate.id] || '';
                return (
                  <div
                    key={gate.id}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="font-mono-code text-[11px] font-bold text-[var(--accent-teal)]">
                          GATE {gate.gateNumber}
                        </div>
                        <h3 className="text-sm font-bold text-[var(--text-primary)]">
                          {gate.name}
                        </h3>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {(['pass', 'revise', 'pending'] as const).map((choice) => (
                          <button
                            key={choice}
                            type="button"
                            onClick={() =>
                              updateHllr({
                                sixGateScores: { ...hllr.sixGateScores, [gate.id]: choice },
                              })
                            }
                            className={`rounded border px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${
                              status === choice
                                ? choice === 'pass'
                                  ? 'border-[var(--status-success)] bg-[var(--status-success-soft)] text-[var(--status-success)]'
                                  : choice === 'revise'
                                    ? 'border-[var(--status-warning)] bg-[var(--status-warning-soft)] text-[var(--status-warning)]'
                                    : 'border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)]'
                            }`}
                          >
                            {choice === 'pass' ? 'Pass' : choice === 'revise' ? 'Revise' : 'Pending'}
                          </button>
                        ))}
                      </div>
                    </div>
                    <p className="mt-1.5 text-xs font-medium text-[var(--text-primary)]">
                      {gate.question}
                    </p>
                    <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                      <strong>Pass Rule:</strong> {gate.passCondition}
                    </p>
                    {status === 'revise' ? (
                      <p className="mt-1 text-[11px] font-medium text-[var(--status-warning)]">
                        Action Required: {gate.failAction}
                      </p>
                    ) : null}
                    <input
                      type="text"
                      value={note}
                      onChange={(e) =>
                        updateHllr({
                          sixGateNotes: { ...hllr.sixGateNotes, [gate.id]: e.target.value },
                        })
                      }
                      placeholder="Log primary source / DOI / data verification evidence..."
                      className="mt-2 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                    />
                  </div>
                );
              })}
            </div>
          ) : null}

          {tab === 'ten-step' ? (
            <div className="space-y-3">
              {TEN_STEP_VERIFICATION.map((step) => {
                const checked = Boolean(hllr.tenStepChecks[step.id]);
                const blockedDetails = ERROR_VECTORS_17.filter((v) =>
                  step.blocksErrorVectors.includes(v.number),
                );
                return (
                  <label
                    key={step.id}
                    className={`block cursor-pointer rounded-lg border p-3.5 transition-colors ${
                      checked
                        ? 'border-[var(--status-success)]/50 bg-[var(--status-success-soft)]/50'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          updateHllr({
                            tenStepChecks: { ...hllr.tenStepChecks, [step.id]: e.target.checked },
                          })
                        }
                        className="mt-1 h-4 w-4 rounded accent-[var(--accent-teal)]"
                      />
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[var(--text-primary)]">
                            Step {step.stepNumber} · {step.title}
                          </span>
                          <span className="font-mono-code text-[11px] font-semibold text-[var(--accent-teal)]">
                            Blocks EV-{step.blocksErrorVectors.join(', EV-')}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[var(--text-secondary)]">
                          {step.protocolAction}
                        </p>
                        <div className="mt-1.5 text-[11px] text-[var(--text-muted)]">
                          {blockedDetails.map((ev) => `EV-${ev.number}: ${ev.name}`).join(' · ')}
                        </div>
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          ) : null}

          {tab === 'presub' ? (
            <div className="space-y-2.5">
              {PRE_SUBMISSION_CHECKLIST.map((item) => {
                const checked = Boolean(hllr.preSubmissionChecks[item.id]);
                return (
                  <label
                    key={item.id}
                    className="flex cursor-pointer items-start gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        updateHllr({
                          preSubmissionChecks: {
                            ...hllr.preSubmissionChecks,
                            [item.id]: e.target.checked,
                          },
                        })
                      }
                      className="mt-0.5 h-4 w-4 rounded accent-[var(--accent-teal)]"
                    />
                    <div className="text-xs">
                      <div className="font-mono-code text-[10px] font-bold uppercase text-[var(--accent-teal)]">
                        {item.category}
                      </div>
                      <div className="mt-0.5 font-medium text-[var(--text-primary)]">
                        {item.item}
                      </div>
                    </div>
                  </label>
                );
              })}

              <div className="mt-4 flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/50 p-3 text-xs">
                {preSubDone === PRE_SUBMISSION_CHECKLIST.length ? (
                  <>
                    <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--status-success)]" />
                    <span className="font-semibold text-[var(--status-success)]">
                      All 8 COPE/ICMJE/ERA Pre-Submission gates verified by human PI.
                    </span>
                  </>
                ) : (
                  <>
                    <ShieldAlert className="h-4 w-4 shrink-0 text-[var(--accent-amber-ink)]" />
                    <span className="text-[var(--text-secondary)]">
                      {PRE_SUBMISSION_CHECKLIST.length - preSubDone} remaining gate(s) require human sign-off before manuscript release.
                    </span>
                  </>
                )}
              </div>
            </div>
          ) : null}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--border-subtle)] px-6 py-3 text-xs">
          <span className="inline-flex items-center gap-1.5 text-[var(--text-muted)]">
            <CheckCircle2 className="h-3.5 w-3.5 text-[var(--accent-teal)]" />
            <span>Persists automatically in local workspace &amp; backup JSON</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-[var(--accent-teal)] px-4 py-1.5 font-semibold text-white hover:bg-[var(--accent-teal-hover)]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
