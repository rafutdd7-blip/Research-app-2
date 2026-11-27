import React, { useState } from 'react';
import {
  Activity,
  Brain,
  CheckCircle2,
  Compass,
  Cpu,
  GitBranch,
  Layers,
  Pause,
  Play,
  Plus,
  Radar,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Wrench,
  XCircle,
} from 'lucide-react';
import { Tabs } from '../components/common/Tabs';
import { useRilEcosystem } from '../state/RilEcosystemContext';
import type {
  AutonomyTier,
  OperatingMode,
  RadarDiscoveryRecord,
  ThoughtEvolutionRecord,
} from '../types/governance';

const SEVEN_AGENTS = [
  {
    name: 'Strategic Planner Agent',
    layer: 'L1 Governance & Direction',
    tier: 'L1',
    role: 'Synthesizes permanent guidance, updates roadmap, prioritizes backlog.',
  },
  {
    name: 'Research Intelligence Agent',
    layer: 'L2 Discovery & Radar',
    tier: 'L1',
    role: 'Scans OpenAlex, CRAN, PRISMA, Quarto & AI release feeds without sending private data.',
  },
  {
    name: 'Systems Architect Agent',
    layer: 'L3 Decision & Design',
    tier: 'L1',
    role: 'Evaluates Track separation, schema compatibility, and living manual impact.',
  },
  {
    name: 'Software Developer Agent',
    layer: 'L4 Implementation',
    tier: 'L2',
    role: 'Drafts isolated patches, test cases, and 14-field Development Proposals.',
  },
  {
    name: 'Quality & Verification Agent',
    layer: 'L4 Validation & QA',
    tier: 'L2',
    role: 'Runs lint, typecheck, Vitest suites, and SHA-256 verification checks.',
  },
  {
    name: 'Governance & Safety Agent',
    layer: 'L5 Authority & Privacy',
    tier: 'L3',
    role: 'Enforces L1–L3 non-escalation, Five-Class privacy, and pause gates.',
  },
  {
    name: 'Evolution Controller Agent',
    layer: 'L5 Replanning & Memory',
    tier: 'L1',
    role: 'Conducts 10-Vector Self-Reflection and 8-Question Post-Task Evaluations.',
  },
];

export const IntelligenceEngineView: React.FC = () => {
  const {
    permanentGuidance,
    strategicMemory,
    addStrategicMemory,
    workingHypotheses,
    addHypothesis,
    evolveHypothesis,
    radarDiscoveries,
    radarBusy,
    runLiveRadarDiscovery,
    updateDiscoveryStatus,
    proposals,
    createProposal,
    reviewProposal,
    autonomousTasks,
    enqueueAutonomousTask,
    updateAutonomousTaskStatus,
    postTaskEvaluations,
    submitPostTaskEvaluation,
    updateSettings,
    patchUpdateSettings,
    requestAiExecution,
  } = useRilEcosystem();

  const [activeTab, setActiveTab] = useState('guidance');
  const [radarMsg, setRadarMsg] = useState<string | null>(null);
  const [reflectionOutput, setReflectionOutput] = useState<string | null>(null);

  // Strategic Memory form
  const [memLesson, setMemLesson] = useState('');
  const [memType, setMemType] = useState<'success-pattern' | 'failure-lesson' | 'heuristic'>(
    'heuristic',
  );

  // Hypothesis form
  const [hypTopic, setHypTopic] = useState('');
  const [hypPos, setHypPos] = useState('');
  const [hypType, setHypType] =
    useState<ThoughtEvolutionRecord['epistemicType']>('Working Hypothesis');
  const [evolveId, setEvolveId] = useState<string | null>(null);
  const [evolvePos, setEvolvePos] = useState('');
  const [evolveReason, setEvolveReason] = useState('');

  // Proposal form
  const [propTitle, setPropTitle] = useState('');
  const [propTier, setPropTier] = useState<AutonomyTier>('L2');
  const [propProblem, setPropProblem] = useState('');
  const [propSolution, setPropSolution] = useState('');

  // Task queue form
  const [taskSubsystem, setTaskSubsystem] = useState('Research Intelligence Radar');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskTier, setTaskTier] = useState<AutonomyTier>('L1');

  // 8-Question Evaluation form
  const [evalTaskId, setEvalTaskId] = useState('');
  const [evalScore, setEvalScore] = useState(4);
  const [evalNotes, setEvalNotes] = useState(
    'Verified scope adherence, preserved Track A/B separation, logged evidence gap cleanly.',
  );

  const handleRun10VectorReflection = () => {
    const context = JSON.stringify(
      {
        discoveriesCount: radarDiscoveries.length,
        proposalsCount: proposals.length,
        hypotheses: workingHypotheses.map((h) => `${h.topic} (v${h.currentVersion})`),
        strategicMemory: strategicMemory.slice(0, 5),
      },
      null,
      2,
    );
    requestAiExecution({
      taskClass: 'F',
      title: 'Cycle B 10-Vector Self-Reflection & Roadmap Replanning',
      promptText:
        'Execute a 10-Vector Self-Reflection (Coverage, Currency, Accuracy, Method Rigor, Privacy, Budget, Interoperability, Documentation, Failure Resilience, Human Sovereignty) for RIL Cycle B and propose top 3 prioritized roadmap adjustments marked as PROVISIONAL Recommendations.',
      contextSummary: context,
      enableGrounding: false,
      estimatedChars: context.length + 340,
      onSuccess: (res) => {
        setReflectionOutput(res.outputText);
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* OPERATING MODE & L1-L3 NON-ESCALATION HEADER */}
      <section className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <div className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
              Cycle B · Self-Directed Intelligence &amp; Autonomous R&amp;D Engine
            </div>
            <h1 className="font-display mt-1 text-2xl font-bold text-[var(--text-primary)]">
              Autonomous Evolution Console &amp; Governance Authority Matrix
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              7 specialized agents across 5 intelligence layers operating under immutable permanent guidance, versioned working hypotheses, and strict L1/L2/L3 human authority boundaries.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 text-xs">
            <label className="flex items-center gap-1.5 font-semibold text-[var(--text-primary)]">
              <span>Mode:</span>
              <select
                value={updateSettings.operatingMode}
                onChange={(e) =>
                  void patchUpdateSettings({ operatingMode: e.target.value as OperatingMode })
                }
                aria-label="Autonomous operating mode"
                className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-xs font-bold"
              >
                <option value="computer-on">Computer-On (Local Checkpointed)</option>
                <option value="cloud-only">Cloud-Only (Lightweight Checks)</option>
                <option value="maintenance">Maintenance (Paused)</option>
              </select>
            </label>

            <button
              type="button"
              onClick={() =>
                void patchUpdateSettings({
                  enableAutonomousLoop: !updateSettings.enableAutonomousLoop,
                })
              }
              className={`rounded-md px-3 py-1 text-[11px] font-bold ${
                updateSettings.enableAutonomousLoop
                  ? 'bg-[var(--accent-teal)] text-white'
                  : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
              }`}
            >
              {updateSettings.enableAutonomousLoop
                ? 'Stepped Loop: ARMED'
                : 'Stepped Loop: MANUAL'}
            </button>
          </div>
        </div>

        {/* 7 Agents Grid */}
        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {SEVEN_AGENTS.map((ag) => (
            <div
              key={ag.name}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-mono-code text-[10px] font-bold text-[var(--accent-teal)]">
                  {ag.layer}
                </span>
                <span className="font-mono-code text-[10px] font-bold text-[var(--accent-amber-ink)]">
                  Max {ag.tier}
                </span>
              </div>
              <div className="mt-1 font-bold text-[var(--text-primary)]">{ag.name}</div>
              <p className="mt-0.5 text-[11px] leading-snug text-[var(--text-secondary)]">
                {ag.role}
              </p>
            </div>
          ))}
        </div>
      </section>

      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: 'guidance', label: 'Guidance & Memory (8)' },
          { id: 'hypotheses', label: `Thought Evolution (${workingHypotheses.length})` },
          { id: 'radar', label: `Research Radar (${radarDiscoveries.length})` },
          { id: 'devlab', label: `Dev Proposals (${proposals.length})` },
          { id: 'queue', label: `Task Queue & 8-Q Eval (${autonomousTasks.length})` },
        ]}
      />

      {/* TAB 1: PERMANENT GOVERNING GUIDANCE & STRATEGIC MEMORY */}
      {activeTab === 'guidance' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:col-span-7">
            <h2 className="font-display flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
              <ShieldCheck className="h-4 w-4 text-[var(--accent-teal)]" />
              <span>Immutable Permanent Governing Guidance (8 Pillars)</span>
            </h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              AI agents read these rules continuously but cannot modify them or escalate past L3 human approval boundaries.
            </p>
            <div className="mt-3 space-y-2">
              {permanentGuidance.map((rule) => (
                <div
                  key={rule.id}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-code font-bold text-[var(--accent-teal)]">
                      {rule.id} · {rule.pillar}
                    </span>
                    <span className="font-mono-code text-[10px] text-[var(--text-muted)]">
                      {rule.lockedBy}
                    </span>
                  </div>
                  <p className="mt-1 text-[var(--text-primary)]">{rule.principle}</p>
                  <div className="mt-1 text-[11px] font-semibold text-[var(--status-warning)]">
                    Hard Constraint: {rule.immutableConstraint}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:col-span-5">
            <h2 className="font-display flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
              <Brain className="h-4 w-4 text-[var(--accent-amber)]" />
              <span>Persistent Strategic Memory</span>
            </h2>
            <div className="mt-3 space-y-2 text-xs">
              <textarea
                rows={2}
                value={memLesson}
                onChange={(e) => setMemLesson(e.target.value)}
                placeholder="Record a durable heuristic, failure lesson, or validated pattern..."
                className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2 text-xs"
              />
              <div className="flex gap-2">
                <select
                  value={memType}
                  onChange={(e) =>
                    setMemType(
                      e.target.value as 'success-pattern' | 'failure-lesson' | 'heuristic',
                    )
                  }
                  className="rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-xs"
                >
                  <option value="heuristic">Heuristic</option>
                  <option value="success-pattern">Success Pattern</option>
                  <option value="failure-lesson">Failure Lesson</option>
                </select>
                <button
                  type="button"
                  onClick={() => {
                    if (!memLesson.trim()) return;
                    void addStrategicMemory({
                      lesson: memLesson.trim(),
                      patternType: memType,
                      evidenceSource: 'Researcher / Evolution Controller',
                    });
                    setMemLesson('');
                  }}
                  className="inline-flex items-center gap-1 rounded bg-[var(--accent-teal)] px-3 py-1.5 text-xs font-semibold text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Log Memory</span>
                </button>
              </div>
            </div>

            <ul className="mt-4 max-h-96 space-y-2 overflow-y-auto">
              {strategicMemory.map((m) => (
                <li
                  key={m.id}
                  className="rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 text-xs"
                >
                  <div className="font-mono-code text-[10px] font-bold uppercase text-[var(--accent-teal)]">
                    {m.patternType} · {m.evidenceSource}
                  </div>
                  <div className="mt-1 text-[var(--text-primary)]">{m.lesson}</div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      ) : null}

      {/* TAB 2: THOUGHT EVOLUTION & 10-VECTOR SELF-REFLECTION */}
      {activeTab === 'hypotheses' ? (
        <section className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                Versioned Working Hypotheses &amp; 10-Vector Self-Reflection
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Distinguishes Verified Facts, Working Hypotheses, Assumptions, and Recommendations across versioned revisions (v1 → v2).
              </p>
            </div>
            <button
              type="button"
              onClick={handleRun10VectorReflection}
              className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent-teal)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-teal-hover)]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>AI: Run 10-Vector Self-Reflection</span>
            </button>
          </div>

          {reflectionOutput ? (
            <div className="mt-4 rounded-lg border border-[var(--accent-teal)]/40 bg-[var(--bg-canvas)] p-4 text-xs whitespace-pre-wrap">
              <div className="font-mono-code mb-1 text-[10px] font-bold uppercase text-[var(--accent-teal)]">
                Provisional 10-Vector Self-Reflection Output
              </div>
              {reflectionOutput}
            </div>
          ) : null}

          <div className="mt-4 grid gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs md:grid-cols-12">
            <input
              type="text"
              value={hypTopic}
              onChange={(e) => setHypTopic(e.target.value)}
              placeholder="Hypothesis topic..."
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 md:col-span-3"
            />
            <input
              type="text"
              value={hypPos}
              onChange={(e) => setHypPos(e.target.value)}
              placeholder="Current working position..."
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 md:col-span-5"
            />
            <select
              value={hypType}
              onChange={(e) =>
                setHypType(e.target.value as ThoughtEvolutionRecord['epistemicType'])
              }
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5 md:col-span-2"
            >
              <option value="Working Hypothesis">Working Hypothesis</option>
              <option value="Verified Fact">Verified Fact</option>
              <option value="Assumption">Assumption</option>
              <option value="Recommendation">Recommendation</option>
            </select>
            <button
              type="button"
              onClick={() => {
                if (!hypTopic.trim() || !hypPos.trim()) return;
                void addHypothesis(hypTopic, hypPos, hypType);
                setHypTopic('');
                setHypPos('');
              }}
              className="rounded bg-[var(--accent-teal)] px-3 py-1.5 font-semibold text-white md:col-span-2"
            >
              Add Hypothesis
            </button>
          </div>

          <div className="mt-4 space-y-3">
            {workingHypotheses.map((h) => (
              <div
                key={h.id}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <GitBranch className="h-3.5 w-3.5 text-[var(--accent-teal)]" />
                    <strong className="text-sm text-[var(--text-primary)]">{h.topic}</strong>
                    <span className="font-mono-code font-bold text-[var(--accent-teal)]">
                      v{h.currentVersion} · {h.epistemicType}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEvolveId(evolveId === h.id ? null : h.id);
                      setEvolvePos(h.currentPosition);
                      setEvolveReason('');
                    }}
                    className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 font-semibold hover:border-[var(--accent-teal)]"
                  >
                    Revise to v{h.currentVersion + 1}
                  </button>
                </div>
                <p className="mt-1.5 text-[var(--text-primary)]">{h.currentPosition}</p>

                {evolveId === h.id ? (
                  <div className="mt-3 space-y-2 border-t border-[var(--border-subtle)] pt-3">
                    <textarea
                      rows={2}
                      value={evolvePos}
                      onChange={(e) => setEvolvePos(e.target.value)}
                      className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 text-xs"
                    />
                    <div className="flex flex-wrap gap-2">
                      <input
                        type="text"
                        value={evolveReason}
                        onChange={(e) => setEvolveReason(e.target.value)}
                        placeholder="Evidence or failure triggering revision..."
                        className="flex-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          void evolveHypothesis(h.id, evolvePos, h.epistemicType, evolveReason);
                          setEvolveId(null);
                        }}
                        className="rounded bg-[var(--accent-teal)] px-3 py-1.5 font-bold text-white"
                      >
                        Commit v{h.currentVersion + 1}
                      </button>
                    </div>
                  </div>
                ) : null}

                <div className="mt-2.5 space-y-1 border-t border-[var(--border-subtle)] pt-2">
                  {h.history.map((rev) => (
                    <div key={rev.version} className="font-mono-code text-[11px] text-[var(--text-muted)]">
                      v{rev.version}: {rev.reasonForRevision}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* TAB 3: LIVE RESEARCH INTELLIGENCE RADAR */}
      {activeTab === 'radar' ? (
        <section className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
            <div>
              <h2 className="font-display flex items-center gap-2 text-lg font-bold text-[var(--text-primary)]">
                <Radar className="h-4 w-4 text-[var(--accent-teal)]" />
                <span>Research Intelligence Radar (9 Categories · Zero Private Leakage)</span>
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Scans public registries (OpenAlex systematic review methods &amp; Quarto upstream releases). Discoveries enter strictly as Potential Opportunities until triaged.
              </p>
            </div>
            <button
              type="button"
              disabled={radarBusy}
              onClick={() =>
                void runLiveRadarDiscovery().then((r) =>
                  setRadarMsg(
                    r.error
                      ? `Completed with note: ${r.error}`
                      : `Added ${r.added} new Potential Opportunities from public feeds.`,
                  ),
                )
              }
              className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent-teal)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--accent-teal-hover)] disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${radarBusy ? 'animate-spin' : ''}`} />
              <span>{radarBusy ? 'Scanning Public Registries...' : 'Run Live Public Radar Scan'}</span>
            </button>
          </div>
          {radarMsg ? (
            <div className="mt-3 text-xs font-semibold text-[var(--accent-teal)]">{radarMsg}</div>
          ) : null}

          <div className="mt-4 space-y-2.5">
            {radarDiscoveries.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[var(--border-strong)] p-6 text-center text-xs text-[var(--text-muted)]">
                No radar discoveries saved yet. Click &quot;Run Live Public Radar Scan&quot; above to inspect public OpenAlex &amp; GitHub release streams cleanly.
              </div>
            ) : (
              radarDiscoveries.map((d) => (
                <div
                  key={d.id}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="font-mono-code text-[10px] font-bold text-[var(--accent-teal)]">
                        {d.category} · {d.sourceName} · {d.publishedAt}
                      </div>
                      <div className="mt-0.5 text-sm font-bold text-[var(--text-primary)]">
                        {d.title}
                      </div>
                    </div>
                    <select
                      value={d.status}
                      aria-label={`Triage status for ${d.title}`}
                      onChange={(e) =>
                        void updateDiscoveryStatus(
                          d.id,
                          e.target.value as RadarDiscoveryRecord['status'],
                        )
                      }
                      className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] font-bold"
                    >
                      <option value="Potential Opportunity">Potential Opportunity</option>
                      <option value="Under Human Review">Under Human Review</option>
                      <option value="Accepted">Accepted</option>
                      <option value="Deferred">Deferred</option>
                      <option value="Rejected">Rejected</option>
                    </select>
                  </div>
                  <p className="mt-1.5 text-[var(--text-secondary)]">{d.summary}</p>
                  <div className="font-mono-code mt-1.5 truncate text-[10px] text-[var(--text-muted)]">
                    Source: {d.sourceUrl}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      ) : null}

      {/* TAB 4: SOFTWARE DEVELOPMENT LAB (14-FIELD PROPOSALS + L3 HUMAN APPROVAL) */}
      {activeTab === 'devlab' ? (
        <section className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
          <div className="border-b border-[var(--border-subtle)] pb-3">
            <h2 className="font-display flex items-center gap-2 text-lg font-bold text-[var(--text-primary)]">
              <Wrench className="h-4 w-4 text-[var(--accent-teal)]" />
              <span>Software Development Engine · Proposals &amp; L3 Human Gate</span>
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              L1–L2 proposals may stage isolated branches/tests; L3 proposals (releases, migrations, protocol changes, permission bounds) require explicit human sign-off.
            </p>
          </div>

          <div className="mt-4 grid gap-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-xs md:grid-cols-12">
            <input
              type="text"
              value={propTitle}
              onChange={(e) => setPropTitle(e.target.value)}
              placeholder="Proposal title (e.g., Add Zotero Batch DOI Re-verifier)"
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 md:col-span-5"
            />
            <select
              value={propTier}
              onChange={(e) => setPropTier(e.target.value as AutonomyTier)}
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5 font-bold md:col-span-2"
            >
              <option value="L1">L1 Autonomous</option>
              <option value="L2">L2 Isolated Sandbox</option>
              <option value="L3">L3 Human Gate</option>
            </select>
            <input
              type="text"
              value={propProblem}
              onChange={(e) => setPropProblem(e.target.value)}
              placeholder="Problem statement"
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 md:col-span-5"
            />
            <input
              type="text"
              value={propSolution}
              onChange={(e) => setPropSolution(e.target.value)}
              placeholder="Proposed architecture & rollback plan"
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 md:col-span-10"
            />
            <button
              type="button"
              onClick={() => {
                if (!propTitle.trim()) return;
                void createProposal({
                  title: propTitle.trim(),
                  problemStatement: propProblem || 'Identified during R&D triage.',
                  evidenceSources: ['Internal Evaluation'],
                  proposedSolution: propSolution || 'Isolated modular update.',
                  affectedLayers: ['UI', 'Interoperability'],
                  impactedManuals: ['user-manual'],
                  riskAssessment: propTier === 'L3' ? 'Requires L3 review.' : 'Low isolated risk.',
                  costAndResourceImpact: 'Zero paid spend',
                  privacyAndSecurityReview: 'Zero Class 3/4 exposure',
                  requiredTests: ['vitest', 'tsc --noEmit'],
                  rollbackPlan: 'Revert commit or rollback via IndexedDB snapshot.',
                  autonomyTier: propTier,
                  targetReleaseChannel: 'beta',
                });
                setPropTitle('');
                setPropProblem('');
                setPropSolution('');
              }}
              className="rounded bg-[var(--accent-teal)] px-3 py-1.5 font-bold text-white md:col-span-2"
            >
              Submit Proposal
            </button>
          </div>

          <div className="mt-4 space-y-3">
            {proposals.length === 0 ? (
              <div className="text-xs text-[var(--text-muted)]">
                No development proposals queued yet.
              </div>
            ) : (
              proposals.map((p) => (
                <div
                  key={p.id}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono-code font-bold text-[var(--accent-teal)]">
                        {p.autonomyTier} · {p.approvalState.toUpperCase()}
                      </span>
                      <div className="text-sm font-bold text-[var(--text-primary)]">{p.title}</div>
                    </div>
                    {p.approvalState !== 'approved' && p.approvalState !== 'rejected' ? (
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => void reviewProposal(p.id, 'approved')}
                          className="inline-flex items-center gap-1 rounded bg-[var(--status-success)] px-2.5 py-1 font-bold text-white"
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          <span>Approve</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void reviewProposal(p.id, 'rejected')}
                          className="inline-flex items-center gap-1 rounded bg-[var(--status-error)] px-2.5 py-1 font-bold text-white"
                        >
                          <XCircle className="h-3 w-3" />
                          <span>Reject</span>
                        </button>
                      </div>
                    ) : null}
                  </div>
                  <p className="mt-1 text-[var(--text-secondary)]">
                    <strong>Problem:</strong> {p.problemStatement} · <strong>Rollback:</strong>{' '}
                    {p.rollbackPlan}
                  </p>
                </div>
              ))
            )}
          </div>
        </section>
      ) : null}

      {/* TAB 5: ADAPTIVE QUEUE & 8-QUESTION POST-TASK EVALUATION */}
      {activeTab === 'queue' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:col-span-7">
            <h2 className="font-display flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
              <Activity className="h-4 w-4 text-[var(--accent-teal)]" />
              <span>Adaptive Checkpointed Task Queue (No Artificial 2h Cutoff)</span>
            </h2>
            <div className="mt-3 flex flex-wrap gap-2 text-xs">
              <select
                value={taskSubsystem}
                onChange={(e) => setTaskSubsystem(e.target.value)}
                className="rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1.5"
              >
                <option value="Research Intelligence Radar">Research Intelligence Radar</option>
                <option value="Living Manual Engine">Living Manual Engine</option>
                <option value="Protocol Impact Evaluator">Protocol Impact Evaluator</option>
                <option value="QA & Regression Suite">QA &amp; Regression Suite</option>
                <option value="Release Packaging">Release Packaging</option>
              </select>
              <input
                type="text"
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                placeholder="Task description..."
                className="min-w-[160px] flex-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5"
              />
              <select
                value={taskTier}
                onChange={(e) => setTaskTier(e.target.value as AutonomyTier)}
                className="rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1.5 font-bold"
              >
                <option value="L1">L1</option>
                <option value="L2">L2</option>
                <option value="L3">L3 (Gate)</option>
              </select>
              <button
                type="button"
                onClick={() => {
                  if (!taskTitle.trim()) return;
                  void enqueueAutonomousTask({
                    subsystem: taskSubsystem,
                    title: taskTitle.trim(),
                    autonomyTier: taskTier,
                    checkpointNote: 'Queued cleanly in IndexedDB.',
                  });
                  setTaskTitle('');
                }}
                className="rounded bg-[var(--accent-teal)] px-3 py-1.5 font-bold text-white"
              >
                Enqueue
              </button>
            </div>

            <div className="mt-4 space-y-2.5">
              {autonomousTasks.map((t) => (
                <div
                  key={t.id}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono-code font-bold text-[var(--accent-teal)]">
                        {t.autonomyTier} · {t.subsystem} · {t.status.toUpperCase()}
                      </span>
                      <div className="font-bold text-[var(--text-primary)]">{t.title}</div>
                    </div>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          void updateAutonomousTaskStatus(
                            t.id,
                            'running',
                            50,
                            'Checkpoint saved mid-execution.',
                          )
                        }
                        title="Start / Advance"
                        className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 hover:border-[var(--accent-teal)]"
                      >
                        <Play className="h-3 w-3 text-[var(--accent-teal)]" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void updateAutonomousTaskStatus(
                            t.id,
                            'paused',
                            t.progressPercent,
                            'Paused cleanly at safe checkpoint.',
                          )
                        }
                        title="Pause at checkpoint"
                        className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5"
                      >
                        <Pause className="h-3 w-3 text-[var(--status-warning)]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (t.autonomyTier === 'L3') return;
                          void updateAutonomousTaskStatus(
                            t.id,
                            'completed',
                            100,
                            'Completed & ready for 8-Question Evaluation.',
                          );
                          setEvalTaskId(t.id);
                        }}
                        disabled={t.autonomyTier === 'L3'}
                        title={
                          t.autonomyTier === 'L3'
                            ? 'L3 tasks cannot auto-complete without human release gate'
                            : 'Mark Complete'
                        }
                        className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 disabled:opacity-40"
                      >
                        <CheckCircle2 className="h-3 w-3 text-[var(--status-success)]" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-1.5 text-[11px] text-[var(--text-secondary)]">
                    {t.checkpointNote} ({t.progressPercent}%)
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:col-span-5">
            <h2 className="font-display flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
              <Compass className="h-4 w-4 text-[var(--accent-amber)]" />
              <span>8-Question Post-Task Evaluation</span>
            </h2>
            <div className="mt-3 space-y-2.5 text-xs">
              <select
                value={evalTaskId || autonomousTasks[0]?.id || ''}
                onChange={(e) => setEvalTaskId(e.target.value)}
                className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5"
              >
                {autonomousTasks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title} ({t.status})
                  </option>
                ))}
              </select>
              <label className="block font-semibold text-[var(--text-primary)]">
                Confidence &amp; Alignment Score (1–5):{' '}
                <span className="font-mono-code text-[var(--accent-teal)]">{evalScore}/5</span>
                <input
                  type="range"
                  min={1}
                  max={5}
                  value={evalScore}
                  onChange={(e) => setEvalScore(Number(e.target.value))}
                  className="mt-1 w-full"
                />
              </label>
              <textarea
                rows={3}
                value={evalNotes}
                onChange={(e) => setEvalNotes(e.target.value)}
                className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2"
              />
              <button
                type="button"
                onClick={() => {
                  const id = evalTaskId || autonomousTasks[0]?.id || 'auto-task-1';
                  void submitPostTaskEvaluation({
                    taskId: id,
                    q1GoalAchieved: true,
                    q2AlignmentPreserved: true,
                    q3MistakesOrRisks: 'None detected in isolated run.',
                    q4BetterNextApproach: 'Continue incremental schema checks.',
                    q5ManualUpdateNeeded: false,
                    q6NewCapabilityUnlocked: 'Verified cycle logging',
                    q7NextPriorityShift: 'Proceed to Interoperability QA',
                    q8ConfidenceScore: evalScore,
                    summaryNotes: evalNotes,
                  });
                }}
                className="w-full rounded bg-[var(--accent-teal)] px-3 py-2 font-bold text-white"
              >
                Record 8-Question Evaluation
              </button>

              {postTaskEvaluations.length > 0 ? (
                <div className="mt-3 space-y-1.5 border-t border-[var(--border-subtle)] pt-3">
                  {postTaskEvaluations.slice(0, 4).map((ev) => (
                    <div
                      key={ev.id}
                      className="rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2 text-[11px]"
                    >
                      <strong className="font-mono-code text-[var(--accent-teal)]">
                        Score {ev.q8ConfidenceScore}/5
                      </strong>{' '}
                      · {ev.summaryNotes}
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
};
