import React, { useMemo, useState } from 'react';
import { CheckCircle2, ChevronLeft, ChevronRight, Plus, ShieldCheck } from 'lucide-react';
import { EXTRACTED_DOCS } from '../data/searchIndex';
import { useWorkspace } from '../state/WorkspaceContext';
import { ExtractedDocViewer } from '../components/common/AstRenderer';
import { ChecklistPanel } from '../components/common/ChecklistPanel';
import { EvidenceStatusTag } from '../components/common/EvidenceStatusTag';
import { MethodologyCallout } from '../components/common/MethodologyCallout';
import { Tabs } from '../components/common/Tabs';

const ARM_E_STAGES = [
  {
    id: 'stage1',
    num: '01',
    title: 'Stage 1: Problem & Protocol Locking',
    checkpoint: 'Checkpoint 1 — Human Locks Protocol',
    summary:
      'PCC/PICO scoping, benchmark calibration papers, and formal exclusion/inclusion criteria locked before AI touches screening.',
  },
  {
    id: 'stage2',
    num: '02',
    title: 'Stage 2: Multi-Database Harvesting & Quarantine',
    checkpoint: 'Checkpoint 2 — Read-Only Raw Archive',
    summary:
      'OpenAlex, Scopus, Crossref, and DOAJ exports stored untouched in 01_raw_searches/ with exact dates and Boolean queries.',
  },
  {
    id: 'stage3',
    num: '03',
    title: 'Stage 3: Deterministic R Deduplication',
    checkpoint: 'Checkpoint 3 — Borderline Fuzzy Audit',
    summary:
      'Exact DOI normalization + Jaro-Winkler fuzzy scoring in R; human adjudicates every borderline pair before deletion.',
  },
  {
    id: 'stage4',
    num: '04',
    title: 'Stage 4: Bounded AI Screening & 100% Exclude Audit',
    checkpoint: 'Checkpoint 4 — Zero Autonomous Excludes',
    summary:
      'AI acts strictly as candidate reasoner; non-English/ambiguous records route to UNCERTAIN; humans audit 100% of exclusions.',
  },
  {
    id: 'stage5',
    num: '05',
    title: 'Stage 5: Dual Evidence Extraction & Synthesis Verification',
    checkpoint: 'Checkpoint 5 — Option A (Dual Human) / Option B (Audit Sample)',
    summary:
      'Every extracted claim carries an explicit PDF page anchor; manuscript AI Use Disclosure reconciles full audit trail.',
  },
];

const FAILURE_WALKTHROUGH = [
  {
    step: 1,
    title: 'Step 1: Unchecked Search Expansion Drift',
    detail: 'AI expands keywords without benchmark calibration → recall drops below 70% on regional studies.',
    mitigation: 'Benchmark Validation Gate (≥ 90% seed recall) blocks search lock until repaired.',
  },
  {
    step: 2,
    title: 'Step 2: Fuzzy Deduplication False Positive',
    detail: 'Preprint and published extended version share author/year and get erroneously merged.',
    mitigation: 'Deterministic DOI normalize + Human Adjudication Queue preserves distinct versions.',
  },
  {
    step: 3,
    title: 'Step 3: Language & Context Exclusion Bias',
    detail: 'English-biased screening discards Bangla coastal field empirical evidence.',
    mitigation: 'Non-English records automatically route to UNCERTAIN human queue.',
  },
  {
    step: 4,
    title: 'Step 4: Plausible Hallucinated Citation Leak',
    detail: 'Draft prose cites realistic-sounding author/journal lacking real DOI.',
    mitigation: 'Multi-index Crossref/OpenAlex verification drops unverified citations and logs failure.',
  },
  {
    step: 5,
    title: 'Step 5: Context-Collapsed Extraction Overgeneralization',
    detail: 'Local Union Parishad finding generalized as nationwide policy law.',
    mitigation: 'Mandatory Context × Method matrix + PDF Page Anchor enforcement.',
  },
  {
    step: 6,
    title: 'Step 6: Non-Reproducible R Output Drift',
    detail: 'Package upgrade changes clustering output silently without renv snapshot.',
    mitigation: 'Versioned renv.lock + seeded scripts preserve bit-for-bit reproducibility.',
  },
];

const AUDIT_12_CHECKLIST = [
  { id: 'arm-1', label: '01. Research questions & eligibility criteria frozen before full screening' },
  { id: 'arm-2', label: '02. Multi-database search queries & record counts archived verbatim' },
  { id: 'arm-3', label: '03. Seed benchmark recall ≥ 90% verified & documented' },
  { id: 'arm-4', label: '04. R deduplication parameters & fuzzy thresholds logged in 06_r_scripts/' },
  { id: 'arm-5', label: '05. 100% human audit applied to any AI-suggested exclusions' },
  { id: 'arm-6', label: '06. Non-English / low-confidence records quarantined into UNCERTAIN queue' },
  { id: 'arm-7', label: '07. Every extracted evidence claim mapped to exact PDF page anchor' },
  { id: 'arm-8', label: '08. Dual verification protocol (Option A or B) executed & recorded' },
  { id: 'arm-9', label: '09. Zero AI-generated references left unverified against primary DOIs' },
  { id: 'arm-10', label: '10. Inter-rater Kappa (κ) reported cleanly with disagreement resolution notes' },
  { id: 'arm-11', label: '11. Failure Propagation register reviewed for systemic blind spots' },
  { id: 'arm-12', label: '12. AI Use Disclosure statement matches actual 04_ai_outputs/ session logs' },
];

export const Module10Evaluation: React.FC = () => {
  const { state, updateLabData, addFailureRecord, toggleFailureStatus } = useWorkspace();
  const [viewFilter, setViewFilter] = useState<'all' | 'arch' | 'risk' | 'audit'>('all');
  const [activeArmStage, setActiveArmStage] = useState('stage1');
  const [dualTab, setDualTab] = useState<'optA' | 'optB'>('optA');
  const [wtStep, setWtStep] = useState(1);

  const [newFailure, setNewFailure] = useState({
    stage: 'Stage 6 (Extraction)',
    failureType: '',
    description: '',
    remediation: '',
  });

  const cm = state.labData.stage10Confusion;

  const metrics = useMemo(() => {
    const total = cm.tp + cm.fp + cm.tn + cm.fn;
    const fmt = (num: number, den: number) =>
      den <= 0 ? 'N/A' : (num / den).toFixed(3);
    const pct = (num: number, den: number) =>
      den <= 0 ? 'N/A' : `${((num / den) * 100).toFixed(1)}%`;

    const precDen = cm.tp + cm.fp;
    const recDen = cm.tp + cm.fn;
    const specDen = cm.tn + cm.fp;
    const pVal = precDen > 0 ? cm.tp / precDen : null;
    const rVal = recDen > 0 ? cm.tp / recDen : null;
    const f1 =
      pVal !== null && rVal !== null && pVal + rVal > 0
        ? ((2 * pVal * rVal) / (pVal + rVal)).toFixed(3)
        : 'N/A';

    return {
      total,
      accuracy: pct(cm.tp + cm.tn, total),
      precision: fmt(cm.tp, precDen),
      recall: fmt(cm.tp, recDen),
      specificity: fmt(cm.tn, specDen),
      f1,
    };
  }, [cm]);

  const currentStage = ARM_E_STAGES.find((s) => s.id === activeArmStage) || ARM_E_STAGES[0];
  const currentWt = FAILURE_WALKTHROUGH[wtStep - 1] || FAILURE_WALKTHROUGH[0];

  return (
    <div className="space-y-8">
      {/* VIEW FILTER BAR */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3">
        <div className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
          Module 10 Focus View:
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all' as const, label: 'All (Part A + Arm E)' },
            { id: 'arch' as const, label: 'Architecture & Checkpoints' },
            { id: 'risk' as const, label: 'Verification & Risk' },
            { id: 'audit' as const, label: 'Audit & Limitations' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setViewFilter(f.id)}
              className={`rounded border px-2.5 py-1 text-xs font-semibold ${
                viewFilter === f.id
                  ? 'border-[var(--accent-teal)] bg-[var(--accent-teal)] text-white'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* PART A: CONFUSION MATRIX & FAILURE REGISTER */}
      {(viewFilter === 'all' || viewFilter === 'risk') && (
        <section
          id="m10-part-a"
          className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
        >
          <div className="mb-4 border-b border-[var(--border-subtle)] pb-3">
            <span className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
              Part A · Comparative Evaluation Framework
            </span>
            <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
              Screening Classification Confusion Matrix &amp; Failure Register
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Zero-input / empty cells report <code className="font-mono-code">N/A</code> honestly rather than fabricating baseline benchmark metrics.
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Confusion Matrix */}
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  2×2 Screening Validation Counts
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    updateLabData((prev) => ({
                      ...prev,
                      stage10Confusion: { tp: 48, fp: 4, tn: 312, fn: 2 },
                    }))
                  }
                  className="text-xs font-semibold text-[var(--accent-teal)] hover:underline"
                >
                  Load Illustrative Trial Numbers
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                {[
                  { k: 'tp' as const, label: 'True Positives (TP)' },
                  { k: 'fp' as const, label: 'False Positives (FP)' },
                  { k: 'tn' as const, label: 'True Negatives (TN)' },
                  { k: 'fn' as const, label: 'False Negatives (FN — Missed)' },
                ].map((c) => (
                  <label key={c.k}>
                    <span className="block font-semibold text-[var(--text-secondary)]">
                      {c.label}
                    </span>
                    <input
                      type="number"
                      min={0}
                      value={cm[c.k]}
                      onChange={(e) =>
                        updateLabData((prev) => ({
                          ...prev,
                          stage10Confusion: {
                            ...prev.stage10Confusion,
                            [c.k]: Math.max(0, Number(e.target.value)),
                          },
                        }))
                      }
                      className="font-mono-code mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 tabular-nums"
                    />
                  </label>
                ))}
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
                {[
                  { l: 'Recall (Sens.)', v: metrics.recall },
                  { l: 'Precision', v: metrics.precision },
                  { l: 'Specificity', v: metrics.specificity },
                  { l: 'F1 Score', v: metrics.f1 },
                  { l: 'Accuracy', v: metrics.accuracy },
                  { l: 'Total N', v: String(metrics.total) },
                ].map((m) => (
                  <div
                    key={m.l}
                    className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2"
                  >
                    <div className="text-[11px] text-[var(--text-secondary)]">{m.l}</div>
                    <div className="font-mono-code text-sm font-extrabold tabular-nums text-[var(--accent-teal)]">
                      {m.v}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Editable Failure Classification Register */}
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-xs">
              <h3 className="mb-2 text-sm font-bold text-[var(--text-primary)]">
                Pipeline Failure Classification Register
              </h3>
              <div className="mb-3 max-h-56 space-y-2 overflow-y-auto">
                {state.labData.stage10Failures.map((f) => (
                  <div
                    key={f.id}
                    className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-code font-bold text-[var(--text-primary)]">
                        {f.id} · {f.stage}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleFailureStatus(f.id)}
                      >
                        <EvidenceStatusTag
                          status={f.status === 'Mitigated' ? 'human-approved' : 'unverified'}
                          customLabel={f.status}
                        />
                      </button>
                    </div>
                    <div className="mt-1 font-bold">{f.failureType}</div>
                    <p className="text-[var(--text-secondary)]">{f.description}</p>
                    <p className="mt-1 text-[var(--accent-teal)]">
                      <strong>Mitigation:</strong> {f.remediation}
                    </p>
                  </div>
                ))}
              </div>
              <div className="grid gap-1.5 sm:grid-cols-2">
                <input
                  type="text"
                  placeholder="Failure Type..."
                  value={newFailure.failureType}
                  onChange={(e) => setNewFailure((p) => ({ ...p, failureType: e.target.value }))}
                  className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1"
                />
                <input
                  type="text"
                  placeholder="Remediation / Safeguard..."
                  value={newFailure.remediation}
                  onChange={(e) => setNewFailure((p) => ({ ...p, remediation: e.target.value }))}
                  className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!newFailure.failureType.trim()) return;
                  addFailureRecord({
                    stage: newFailure.stage,
                    failureType: newFailure.failureType,
                    description: newFailure.description || 'Logged in comparative evaluation.',
                    remediation: newFailure.remediation || 'Requires human protocol check.',
                    status: 'Open',
                  });
                  setNewFailure((p) => ({ ...p, failureType: '', remediation: '' }));
                }}
                className="mt-2 inline-flex items-center gap-1 rounded bg-[var(--accent-teal)] px-3 py-1 font-bold text-white"
              >
                <Plus className="h-3.5 w-3.5" /> Add Failure Mode
              </button>
            </div>
          </div>
        </section>
      )}

      {/* PART B: ARM E ARCHITECTURE & FAILURE WALKTHROUGH */}
      {(viewFilter === 'all' || viewFilter === 'arch' || viewFilter === 'risk') && (
        <section
          id="m10-arm-e"
          className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
        >
          <div className="mb-4 border-b border-[var(--border-subtle)] pb-3">
            <span className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
              Part B · Arm E Illustrative Architecture
            </span>
            <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
              Five-Stage Human-in-the-Loop, Evidence-Governed Architecture
            </h2>
          </div>

          {/* 5-Stage Diagram */}
          <div className="mb-5 grid gap-2 sm:grid-cols-5">
            {ARM_E_STAGES.map((st) => {
              const active = activeArmStage === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setActiveArmStage(st.id)}
                  className={`rounded-lg border p-3 text-left transition-colors ${
                    active
                      ? 'border-[var(--accent-teal)] bg-[var(--accent-teal)] text-white'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:border-[var(--accent-teal)]'
                  }`}
                >
                  <div className="font-mono-code text-[11px] font-bold opacity-80">
                    STAGE {st.num}
                  </div>
                  <div className="mt-1 text-xs font-bold leading-snug">{st.title}</div>
                </button>
              );
            })}
          </div>
          <div className="mb-6 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-xs">
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
              <strong className="text-sm text-[var(--accent-teal)]">{currentStage.title}</strong>
              <span className="font-mono-code rounded bg-[var(--bg-navy)] px-2 py-0.5 text-[11px] font-bold text-white">
                {currentStage.checkpoint}
              </span>
            </div>
            <p className="leading-relaxed text-[var(--text-primary)]">{currentStage.summary}</p>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Dual Verification Tabs */}
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-xs">
              <h3 className="mb-2 text-sm font-bold text-[var(--text-primary)]">
                Stage 5 Dual Verification Options
              </h3>
              <Tabs
                activeTab={dualTab}
                onChange={(id) => setDualTab(id as 'optA' | 'optB')}
                tabs={[
                  { id: 'optA', label: 'Option A — Independent Dual Human Extraction' },
                  { id: 'optB', label: 'Option B — Single Human + Independent Audit Sample' },
                ]}
              />
              {dualTab === 'optA' ? (
                <p className="leading-relaxed text-[var(--text-secondary)]">
                  Two researchers extract variables and PDF page anchors independently without viewing AI guesses; disagreements resolve through third-reviewer adjudication prior to quantitative or thematic synthesis.
                </p>
              ) : (
                <p className="leading-relaxed text-[var(--text-secondary)]">
                  Suitable for solo dissertations: primary researcher completes bounded extraction with PDF page anchors, followed by independent verification of a stratified 20–30% random sample and 100% of ambiguous records.
                </p>
              )}
            </div>

            {/* 6-Step Failure Propagation Walkthrough */}
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-xs">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  6-Step Failure Propagation Walkthrough
                </h3>
                <span className="font-mono-code font-bold tabular-nums text-[var(--accent-teal)]">
                  Step {wtStep} / {FAILURE_WALKTHROUGH.length}
                </span>
              </div>
              <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
                <div className="font-bold text-[var(--text-primary)]">{currentWt.title}</div>
                <p className="mt-1 text-[var(--text-secondary)]">{currentWt.detail}</p>
                <p className="mt-1.5 font-semibold text-[var(--accent-teal)]">
                  Arm E Control: {currentWt.mitigation}
                </p>
              </div>
              <div className="mt-3 flex items-center justify-between">
                <button
                  type="button"
                  disabled={wtStep <= 1}
                  onClick={() => setWtStep((s) => Math.max(1, s - 1))}
                  className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-semibold disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Prev
                </button>
                <button
                  type="button"
                  disabled={wtStep >= FAILURE_WALKTHROUGH.length}
                  onClick={() => setWtStep((s) => Math.min(FAILURE_WALKTHROUGH.length, s + 1))}
                  className="inline-flex items-center gap-1 rounded bg-[var(--accent-teal)] px-2.5 py-1 font-semibold text-white disabled:opacity-40"
                >
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 12-ITEM AUDITABILITY CHECKLIST */}
      {(viewFilter === 'all' || viewFilter === 'audit') && (
        <section id="m10-audit-checklist">
          <ChecklistPanel
            checklistId="m10-arm-e-audit"
            title="Arm E 12-Item Architecture Auditability Checklist"
            items={AUDIT_12_CHECKLIST}
          />
        </section>
      )}

      {/* VERBATIM SOURCE */}
      <section id="m10-verbatim" className="space-y-4">
        <MethodologyCallout variant="info" title="Module 10 Complete Arm E Source Architecture (20261125_76b84c)">
          Full 17-section preserved specification of the Five-Stage Human-in-the-Loop, Evidence-Governed SLR Architecture.
        </MethodologyCallout>
        <ExtractedDocViewer doc={EXTRACTED_DOCS.m10_arm_e} docPrefix="m10" />
      </section>
    </div>
  );
};
