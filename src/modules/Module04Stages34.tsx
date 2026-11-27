import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Lock, RotateCcw, ShieldAlert } from 'lucide-react';
import { EXTRACTED_DOCS } from '../data/searchIndex';
import { useWorkspace } from '../state/WorkspaceContext';
import { AssessmentQuiz } from '../components/common/AssessmentQuiz';
import { ExtractedDocViewer } from '../components/common/AstRenderer';
import { ChecklistPanel } from '../components/common/ChecklistPanel';
import { EvidenceStatusTag } from '../components/common/EvidenceStatusTag';
import { MethodologyCallout } from '../components/common/MethodologyCallout';
import { Tabs } from '../components/common/Tabs';

const DIMENSIONS = [
  {
    id: 'empirical',
    label: '1. Empirical Difficulty',
    summary:
      'কোনো বাস্তব ঘটনার ধরন, মাত্রা, স্থানভেদ বা প্রমাণ নিয়ে অনিশ্চয়তা। Example: displacement-affected communities-এর institutional responses সম্পর্কে কী ধরনের empirical evidence পাওয়া যায়?',
  },
  {
    id: 'conceptual',
    label: '2. Conceptual Difficulty',
    summary:
      'গুরুত্বপূর্ণ ধারণাগুলো কীভাবে সংজ্ঞায়িত বা পরিমাপ করা হয়েছে, তা অস্পষ্ট। Example: "Environmental displacement", "adaptation assistance", "local political participation" — একই শব্দ কি বিভিন্ন গবেষণায় একই অর্থে ব্যবহৃত হচ্ছে?',
  },
  {
    id: 'relational',
    label: '3. Relational Difficulty',
    summary:
      'দুই বা তার বেশি বিষয়ের সম্পর্ক অমীমাংসিত। Example: Local political relationships এবং adaptation resource access-এর সম্পর্ক কীভাবে ব্যাখ্যা করা হয়েছে? একাধিক competing explanation আছে কি?',
  },
  {
    id: 'theoretical',
    label: '4. Theoretical / Explanatory Tension',
    summary:
      'কোনো প্রচলিত ব্যাখ্যা নির্দিষ্ট পরিস্থিতি বুঝতে যথেষ্ট নয়। Example: Institutional explanations এবং local political-process explanations কি একই phenomenon ভিন্নভাবে ব্যাখ্যা করে?',
  },
  {
    id: 'neglected',
    label: '5. Neglected Relationship',
    summary:
      'দুটি প্রাসঙ্গিক বিষয় আলাদা আলাদা এসেছে, কিন্তু তাদের সংযোগ অনুসন্ধিত হয়নি। *এই সম্পর্কের গবেষণাগত অবস্থা Literature Discovery ছাড়া নিশ্চিত করা যাবে না।',
  },
];

const PUZZLE_TYPES = [
  {
    id: 'theoretical',
    label: 'Theoretical Contradiction',
    detail:
      'Theory A predicts that patronage undermines accountability. Theory B predicts that patronage substitutes for weak formal institutions, stabilizing distribution. Both claim to explain the same South Asian cases.',
    example: 'Clientelism literature vs institutional trust literature reach opposite predictions.',
  },
  {
    id: 'empirical',
    label: 'Theory–Empirics Mismatch',
    detail:
      'Dominant theory predicts a strong positive effect of X on Y, yet multiple careful empirical studies document zero or negative impact in context C.',
    example:
      'Adaptation aid is designed to target the most vulnerable, yet coastal Bangladesh field studies document systematic exclusion.',
  },
  {
    id: 'conceptual',
    label: 'Conceptual Confusion',
    detail:
      'The same term is used in incompatible ways across studies, making synthesis or comparison impossible without typological clarification.',
    example: '"Climate refugee" varies sharply across legal, migration, and political science studies.',
  },
  {
    id: 'mechanism',
    label: 'Neglected Mechanism',
    detail:
      'Correlation between X and Y is reported, but the causal or institutional mechanism producing Y remains untested or conflated.',
    example:
      'Patronage → aid access is observed, but is it information asymmetry, coercion, gatekeeping, or reciprocity norms?',
  },
  {
    id: 'scale',
    label: 'Scale Mismatch',
    detail:
      'Macro-level policy theory is applied directly to micro-level household decisions without bridging intermediate institutional layers.',
    example:
      'National adaptation framework used to explain household mobility despite missing local governance mediation.',
  },
];

const GAP_TESTS = [
  {
    claim: '"There is almost no research on climate displacement in Satkhira district."',
    correct: 'weak' as const,
    explain:
      'Geographic gap argument. Probably false (Satkhira is well-studied). Even if true, it justifies a single case study — not an SLR. Fails the Triviality Gate.',
  },
  {
    claim:
      '"Study A (2020) finds patronage increases aid access; Study B (2022) finds it decreases aid access within the same population."',
    correct: 'strong' as const,
    explain:
      'Genuine empirical contradiction passing the Anomaly Anchor Gate. Invites a mechanism-focused systematic synthesis.',
  },
  {
    claim: '"More research is needed on this important topic."',
    correct: 'weak' as const,
    explain: 'Non-claim specifying no tension, contradiction, or scope boundary. Fails the Triviality Gate.',
  },
  {
    claim:
      '"The concept of \'adaptation\' is defined incompatibly across development studies, climate governance, and political ecology — producing non-comparable findings."',
    correct: 'strong' as const,
    explain:
      'Conceptual confusion — a clear, actionable rationale for systematic conceptual mapping across disciplines.',
  },
  {
    claim:
      '"Macro-level adaptation policy assumes household-level optimization, while fieldwork shows kinship obligations drive post-displacement choices — with no bridge across scales."',
    correct: 'strong' as const,
    explain: 'Scale mismatch with a specified mechanism gap.',
  },
];

const FEEDBACK_LOOPS = [
  {
    id: 'fb1',
    title: 'Problem Area অতিরিক্ত বিস্তৃত',
    returnPath: '→ Stage 2',
    detail:
      'যদি Problem Area পুরো Research Area-কে পুনরাবৃত্তি করে এবং কোনো নির্দিষ্ট analytical focus না থাকে — Stage 2-এ ফিরে geographic, institutional বা conceptual scope সীমা যোগ করুন।',
  },
  {
    id: 'fb2',
    title: 'Interesting topic-কে problem বলা হয়েছে',
    returnPath: '→ Stage 3',
    detail:
      'যদি candidate-এ কোনো নির্দিষ্ট scholarly বা empirical tension না থাকে — Stage 3-এর ৫টি dimension দিয়ে পুনরায় যাচাই করুন এবং tension-বিহীন candidate reject করুন।',
  },
  {
    id: 'fb3',
    title: 'Problem Statement শুধু বর্ণনামূলক',
    returnPath: '→ Stage 3/4',
    detail:
      'Statement কেবল বলে "X happens" কিন্তু বলে না কেন এটি scholarly puzzle বা tension। Stage 4-এ স্পষ্ট analytical tension যোগ করুন।',
  },
  {
    id: 'fb4',
    title: 'Research Question অতিরিক্ত বিস্তৃত',
    returnPath: '→ Stage 4',
    detail:
      'যদি প্রশ্ন "What is X?" ধরনের হয় — time frame, geographic context, population বা mechanism যোগ করে analytical boundary নির্ধারণ করুন।',
  },
  {
    id: 'fb5',
    title: 'Causal claim-এর evidence নেই',
    returnPath: '→ Stage 3',
    detail:
      'SLR question ধরে নিতে পারে না যে X → Y causality প্রতিষ্ঠিত। "How has scholarship examined..." বা "is associated with" ধরনের cautious language ব্যবহার করুন।',
  },
  {
    id: 'fb6',
    title: 'Literature discovery candidate problem সমর্থন করে না',
    returnPath: '→ Stage 3/4',
    detail:
      'Stage 5 search দেখায় candidate relationship ইতিমধ্যেই exhausted বা unsupported — Stage 3-এ ফিরে অন্য candidate নির্বাচন করুন বা প্রশ্ন narrower করুন।',
  },
];

const PROTOCOL_LOCK_ITEMS = [
  { id: 'lock1', label: 'Puzzle statement passes all 5 Validation Gates (no "triviality" gap claim)' },
  { id: 'lock2', label: 'Primary question converted explicitly to SLR question phrasing' },
  { id: 'lock3', label: 'Review Framework selected & justified (PCC / PICO / SPIDER / PEO)' },
  { id: 'lock4', label: 'Concept blocks & synonyms documented (marking AI terms as provisional)' },
  { id: 'lock5', label: 'Unverified causal presuppositions removed from Research Question' },
  { id: 'lock6', label: 'Eligibility criteria (EC1–EC6) drafted for both inclusion & exclusion' },
  { id: 'lock7', label: 'Benchmark test set (5–10 seed papers) assembled before full search' },
  { id: 'lock8', label: 'Protocol timestamped / registered prior to screening (OSF / 00_admin/)' },
];

const BANGLADESH_CONTINUOUS_STEPS = [
  {
    num: '01',
    title: 'Starting Point — Stage 2 Approved Research Area',
    tag: 'Input',
    text: 'Local Politics and Governance in the Context of Environmental Displacement in Bangladesh (approved in Module 03 — not yet a problem or question).',
  },
  {
    num: '02',
    title: 'Stage 3 — Explore Tension Across Literatures',
    tag: 'Human Reading',
    text: 'Literature A (adaptation governance) assumes aid targets the most vulnerable; Literature B (political ecology / patronage) documents local broker mediation. Neither strand systematically engages the other.',
  },
  {
    num: '03',
    title: 'Stage 3 — Scholarly Puzzle Statement',
    tag: 'Researcher Output',
    text: 'Existing adaptation governance assumes need-based allocation while empirical patronage studies document broker mediation; yet no synthesis explains how existing research conceptualizes or reconciles these mechanisms.',
  },
  {
    num: '04',
    title: 'Stage 4 — Convert to SLR Research Question',
    tag: 'Locked Output',
    text: '"How has existing scholarship examined the relationship between local political processes and adaptation aid distribution in environmentally displaced populations in Bangladesh (2010–2026)?"',
  },
  {
    num: '05',
    title: 'Stage 4 — PCC Search Blocks & Benchmark',
    tag: 'Locked Output',
    text: 'PCC Blocks built cleanly; tested against 8 benchmark papers before moving to Stage 5 full database harvesting.',
  },
  {
    num: '06',
    title: 'Stage 4 — Protocol Lock & Stage 5 Handoff',
    tag: 'Handoff',
    text: 'Protocol locked with explicit unverified-assumption register; ready for Stage 5 Review Configuration & Systematic Search.',
  },
];

export const Module04Stages34: React.FC = () => {
  const { state, setExerciseAnswer, updateLabData } = useWorkspace();
  const [docTab, setDocTab] = useState<'puzzle' | 'problem'>('puzzle');
  const [dimId, setDimId] = useState('empirical');
  const [puzzleId, setPuzzleId] = useState('theoretical');
  const [gapAnswers, setGapAnswers] = useState<Record<number, 'weak' | 'strong'>>({});
  const [fbId, setFbId] = useState('fb1');

  // 5-Gate Gap Validation Radar scores (0–5)
  const [gates, setGates] = useState({
    anomaly: Number(state.exerciseAnswers['m04-g-anomaly'] || 4),
    triviality: Number(state.exerciseAnswers['m04-g-triv'] || 4),
    corpus: Number(state.exerciseAnswers['m04-g-corp'] || 3),
    method: Number(state.exerciseAnswers['m04-g-meth'] || 4),
    relevance: Number(state.exerciseAnswers['m04-g-rel'] || 4),
  });

  const updateGate = (k: keyof typeof gates, val: number) => {
    setGates((p) => ({ ...p, [k]: val }));
    const keyMap: Record<keyof typeof gates, string> = {
      anomaly: 'm04-g-anomaly',
      triviality: 'm04-g-triv',
      corpus: 'm04-g-corp',
      method: 'm04-g-meth',
      relevance: 'm04-g-rel',
    };
    setExerciseAnswer(keyMap[k], String(val));
  };

  // Interactive Question Converter state
  const empiricalQ =
    state.exerciseAnswers['m04-emp-q'] ||
    'Does local political patronage reduce adaptation aid access for displaced households in Satkhira?';
  const slrQ =
    state.exerciseAnswers['m04-slr-q'] ||
    'How has existing scholarship conceptualized and examined the relationship between local political processes and adaptation aid distribution among environmentally displaced populations in Bangladesh (2010–2026)?';

  // Radar SVG points
  const radarPoints = useMemo(() => {
    const vals = [gates.anomaly, gates.triviality, gates.corpus, gates.method, gates.relevance];
    const cx = 110;
    const cy = 110;
    const maxR = 78;
    return vals
      .map((v, i) => {
        const angle = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
        const r = (v / 5) * maxR;
        return `${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`;
      })
      .join(' ');
  }, [gates]);

  const gateTotal = gates.anomaly + gates.triviality + gates.corpus + gates.method + gates.relevance;
  const locksDone = PROTOCOL_LOCK_ITEMS.filter(
    (i) => state.labData.stage4ProtocolLocks[i.id],
  ).length;

  const activeDim = DIMENSIONS.find((d) => d.id === dimId) || DIMENSIONS[0];
  const activePuzzle = PUZZLE_TYPES.find((p) => p.id === puzzleId) || PUZZLE_TYPES[0];
  const activeFb = FEEDBACK_LOOPS.find((f) => f.id === fbId) || FEEDBACK_LOOPS[0];

  return (
    <div className="space-y-8">
      {/* 1. 5-DIMENSION EXPLORER & 5 PUZZLE TYPES */}
      <section
        id="m04-tension"
        className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
      >
        <div className="mb-4 border-b border-[var(--border-subtle)] pb-3">
          <span className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
            Interactive Lab · Stage 3
          </span>
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            Five Problem Dimensions &amp; Scholarly Puzzle Typology
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            "কেউ এটি নিয়ে কাজ করেনি" কোনো scholarly problem নয়। প্রকৃত বৈজ্ঞানিক বা ধারণাগত টানাপোড়েন (tension/puzzle) চিহ্নিত করুন।
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div>
            <h3 className="font-display mb-2 text-sm font-bold uppercase tracking-wider text-[var(--text-primary)]">
              A. Five Dimensions of Problem Exploration
            </h3>
            <div className="mb-3 flex flex-wrap gap-1.5">
              {DIMENSIONS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDimId(d.id)}
                  className={`rounded border px-2.5 py-1.5 text-xs font-semibold ${
                    dimId === d.id
                      ? 'border-[var(--accent-teal)] bg-[var(--accent-teal)] text-white'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)]'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-xs leading-relaxed text-[var(--text-primary)]">
              <strong className="mb-1 block text-sm text-[var(--accent-teal)]">
                {activeDim.label}
              </strong>
              {activeDim.summary}
            </div>
          </div>

          <div>
            <h3 className="font-display mb-2 text-sm font-bold uppercase tracking-wider text-[var(--text-primary)]">
              B. Five Scholarly Puzzle Types
            </h3>
            <div className="mb-3 flex flex-wrap gap-1.5">
              {PUZZLE_TYPES.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPuzzleId(p.id)}
                  className={`rounded border px-2.5 py-1.5 text-xs font-semibold ${
                    puzzleId === p.id
                      ? 'border-[var(--accent-teal)] bg-[var(--accent-teal)] text-white'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-xs leading-relaxed">
              <strong className="mb-1 block text-sm text-[var(--accent-teal)]">
                {activePuzzle.label}
              </strong>
              <p className="text-[var(--text-primary)]">{activePuzzle.detail}</p>
              <p className="mt-2 border-t border-[var(--border-subtle)] pt-2 italic text-[var(--text-secondary)]">
                Example: {activePuzzle.example}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. WEAK VS STRONG GAP TESTER & 5-GATE RADAR */}
      <section
        id="m04-gap-tester"
        className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
      >
        <div className="mb-4 border-b border-[var(--border-subtle)] pb-3">
          <span className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
            Quality Gatekeeping · Stage 3 → 4
          </span>
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            Weak vs. Strong Gap Classifier &amp; 5-Gate Gap Validation Radar
          </h2>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Gap Classifier */}
          <div className="space-y-3 lg:col-span-7">
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[var(--text-primary)]">
              Evaluate Candidate Gap Claims
            </h3>
            {GAP_TESTS.map((g, idx) => {
              const ans = gapAnswers[idx];
              const isRight = ans === g.correct;
              return (
                <div
                  key={idx}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 text-xs"
                >
                  <p className="font-serif-academic text-sm italic text-[var(--text-primary)]">
                    {g.claim}
                  </p>
                  <div className="mt-2.5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setGapAnswers((p) => ({ ...p, [idx]: 'strong' }))}
                      className={`rounded border px-2.5 py-1 font-bold ${
                        ans === 'strong'
                          ? 'border-[var(--accent-teal)] bg-[var(--accent-teal)] text-white'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                      }`}
                    >
                      Strong Scholarly Gap
                    </button>
                    <button
                      type="button"
                      onClick={() => setGapAnswers((p) => ({ ...p, [idx]: 'weak' }))}
                      className={`rounded border px-2.5 py-1 font-bold ${
                        ans === 'weak'
                          ? 'border-[var(--status-error)] bg-[var(--status-error)] text-white'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                      }`}
                    >
                      Weak / Non-Gap
                    </button>
                  </div>
                  {ans && (
                    <div
                      className={`mt-2 rounded border p-2 ${
                        isRight
                          ? 'border-[var(--status-success)]/40 bg-[var(--status-success)]/10 text-[var(--status-success)]'
                          : 'border-[var(--status-error)]/40 bg-[var(--status-error)]/10 text-[var(--status-error)]'
                      }`}
                    >
                      {g.explain}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* 5-Gate Radar */}
          <div className="flex flex-col items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 lg:col-span-5">
            <h3 className="font-display mb-1 text-sm font-bold uppercase tracking-wider text-[var(--text-primary)]">
              5-Gate Gap Validation Radar
            </h3>
            <p className="mb-3 text-center text-xs text-[var(--text-secondary)]">
              Score your own puzzle (1–5) across all 5 methodological gates.
            </p>
            <svg viewBox="0 0 220 220" className="h-52 w-52">
              {[1, 2, 3, 4, 5].map((ring) => {
                const pts = [0, 1, 2, 3, 4]
                  .map((i) => {
                    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
                    const r = (ring / 5) * 78;
                    return `${(110 + r * Math.cos(a)).toFixed(1)},${(110 + r * Math.sin(a)).toFixed(1)}`;
                  })
                  .join(' ');
                return (
                  <polygon
                    key={ring}
                    points={pts}
                    fill="none"
                    stroke="var(--border-subtle)"
                    strokeWidth="1"
                  />
                );
              })}
              <polygon
                points={radarPoints}
                fill="rgba(23,107,101,0.22)"
                stroke="var(--accent-teal)"
                strokeWidth="2"
              />
              {[
                { label: 'Anomaly', x: 110, y: 18 },
                { label: 'No-Triviality', x: 190, y: 80 },
                { label: 'Corpus', x: 168, y: 195 },
                { label: 'Method', x: 52, y: 195 },
                { label: 'Relevance', x: 30, y: 80 },
              ].map((lbl) => (
                <text
                  key={lbl.label}
                  x={lbl.x}
                  y={lbl.y}
                  textAnchor="middle"
                  className="fill-[var(--text-secondary)] text-[9px] font-bold"
                >
                  {lbl.label}
                </text>
              ))}
            </svg>
            <div className="mt-2 w-full space-y-2 text-xs">
              {(
                [
                  { k: 'anomaly', label: '1. Anomaly Anchor Gate' },
                  { k: 'triviality', label: '2. Triviality Filter Gate' },
                  { k: 'corpus', label: '3. Corpus Feasibility Gate' },
                  { k: 'method', label: '4. Method Fit (SLR vs Empirical)' },
                  { k: 'relevance', label: '5. Scholarly Significance' },
                ] as const
              ).map((g) => (
                <div key={g.k} className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[var(--text-primary)]">{g.label}</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={1}
                      max={5}
                      value={gates[g.k]}
                      onChange={(e) => updateGate(g.k, Number(e.target.value))}
                      className="w-24 accent-[var(--accent-teal)]"
                    />
                    <span className="font-mono-code w-6 text-right font-bold tabular-nums text-[var(--accent-teal)]">
                      {gates[g.k]}/5
                    </span>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-3 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-center text-xs font-bold">
              Composite Gate Score:{' '}
              <span className="font-mono-code tabular-nums text-[var(--accent-teal)]">
                {gateTotal}/25
              </span>{' '}
              ({gateTotal >= 20 ? 'Strong SLR justification' : 'Strengthen weak gates before locking'})
            </div>
          </div>
        </div>
      </section>

      {/* 3. QUESTION CONVERTER, PROTOCOL LOCK & FEEDBACK LOOPS */}
      <section
        id="m04-question-lock"
        className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
      >
        <div className="mb-4 border-b border-[var(--border-subtle)] pb-3">
          <span className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
            Stage 4 Conversion &amp; Protocol Lock
          </span>
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            Empirical vs. SLR Question Converter, Protocol Lock &amp; Non-Linear Feedback Loops
          </h2>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-4">
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-[var(--status-warning)]">
                1. Empirical Question (Avoid in SLR Protocol)
              </label>
              <textarea
                rows={2}
                value={empiricalQ}
                onChange={(e) => setExerciseAnswer('m04-emp-q', e.target.value)}
                className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 text-xs text-[var(--text-primary)]"
              />
              <label className="mt-3 mb-1 block text-xs font-bold uppercase tracking-wider text-[var(--accent-teal)]">
                2. Converted SLR Question (Asks what existing scholarship shows)
              </label>
              <textarea
                rows={3}
                value={slrQ}
                onChange={(e) => setExerciseAnswer('m04-slr-q', e.target.value)}
                className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 text-xs font-medium text-[var(--text-primary)]"
              />
            </div>

            {/* 6 Non-Linear Feedback Loops */}
            <div>
              <h3 className="font-display mb-2 text-sm font-bold uppercase tracking-wider text-[var(--text-primary)]">
                6 Non-Linear Feedback Loops (Backtracking Triggers)
              </h3>
              <div className="mb-2 flex flex-wrap gap-1.5">
                {FEEDBACK_LOOPS.map((fb) => (
                  <button
                    key={fb.id}
                    type="button"
                    onClick={() => setFbId(fb.id)}
                    className={`rounded border px-2 py-1 text-[11px] font-semibold ${
                      fbId === fb.id
                        ? 'border-[var(--accent-amber)] bg-[var(--accent-amber-soft)] text-[var(--text-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {fb.id.toUpperCase()} {fb.returnPath}
                  </button>
                ))}
              </div>
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 text-xs">
                <div className="mb-1 flex items-center justify-between font-bold text-[var(--text-primary)]">
                  <span>{activeFb.title}</span>
                  <span className="font-mono-code text-[var(--accent-teal)]">
                    {activeFb.returnPath}
                  </span>
                </div>
                <p className="leading-relaxed text-[var(--text-secondary)]">{activeFb.detail}</p>
              </div>
            </div>
          </div>

          {/* 8-Item Protocol Lock */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[var(--text-primary)]">
                Stage 4 → Stage 5 Protocol Lock Gate
              </h3>
              <span className="font-mono-code text-xs font-bold tabular-nums text-[var(--accent-teal)]">
                {locksDone}/{PROTOCOL_LOCK_ITEMS.length} Locked
              </span>
            </div>
            <div className="space-y-2">
              {PROTOCOL_LOCK_ITEMS.map((item) => {
                const checked = Boolean(state.labData.stage4ProtocolLocks[item.id]);
                return (
                  <label
                    key={item.id}
                    className={`flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2 text-xs ${
                      checked
                        ? 'border-[var(--status-success)]/35 bg-[var(--status-success)]/8'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) =>
                        updateLabData((prev) => ({
                          ...prev,
                          stage4ProtocolLocks: {
                            ...prev.stage4ProtocolLocks,
                            [item.id]: e.target.checked,
                          },
                        }))
                      }
                      className="mt-0.5 h-3.5 w-3.5 accent-[var(--accent-teal)]"
                    />
                    <span className="font-medium text-[var(--text-primary)]">{item.label}</span>
                  </label>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 4. CONTINUOUS BANGLADESH WORKED EXAMPLE (RESTORED INTERACTIVE CONTENT FOR s10) */}
      <section
        id="m04-continuous-example"
        className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
      >
        <div className="mb-4 border-b border-[var(--border-subtle)] pb-3">
          <span className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
            Worked Example · Stage 2 → Stage 4 → Stage 5 Handoff
          </span>
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            Continuous Bangladesh Worked Example (Puzzle → SLR Question → Protocol)
          </h2>
        </div>
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {BANGLADESH_CONTINUOUS_STEPS.map((s) => (
            <div
              key={s.num}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4"
            >
              <div className="mb-1.5 flex items-center justify-between">
                <span className="font-mono-code rounded bg-[var(--bg-navy)] px-1.5 py-0.5 text-[11px] font-bold text-white">
                  Step {s.num}
                </span>
                <span className="font-mono-code text-[11px] font-semibold text-[var(--accent-teal)]">
                  {s.tag}
                </span>
              </div>
              <h3 className="text-sm font-bold text-[var(--text-primary)]">{s.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. MERGED VERBATIM DOCS */}
      <section id="m04-puzzle">
        <MethodologyCallout variant="info" title="Merged Module 04 Source References">
          Both Stage 3–4 source guides are preserved verbatim below: Scholarly Puzzle &amp; SLR Question Conversion (<code className="font-mono-code">717264</code>) and Problem Area &amp; Gap Formulation (<code className="font-mono-code">75e322</code>).
        </MethodologyCallout>
        <Tabs
          activeTab={docTab}
          onChange={(id) => setDocTab(id as 'puzzle' | 'problem')}
          tabs={[
            { id: 'puzzle', label: 'Scholarly Puzzle & Question Design (717264)' },
            { id: 'problem', label: 'Problem Area & Formulation Guide (75e322)' },
          ]}
        />
        {docTab === 'puzzle' ? (
          <ExtractedDocViewer doc={EXTRACTED_DOCS.m04_puzzle} docPrefix="m04-puz" />
        ) : (
          <div id="m04-problem">
            <ExtractedDocViewer doc={EXTRACTED_DOCS.m04_problem} docPrefix="m04-prob" />
          </div>
        )}
      </section>
    </div>
  );
};
