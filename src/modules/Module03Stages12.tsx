import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, HelpCircle, RotateCcw, ShieldCheck } from 'lucide-react';
import { EXTRACTED_DOCS } from '../data/searchIndex';
import { useWorkspace } from '../state/WorkspaceContext';
import { AssessmentQuiz } from '../components/common/AssessmentQuiz';
import { ExtractedDocViewer } from '../components/common/AstRenderer';
import { ChecklistPanel } from '../components/common/ChecklistPanel';
import { EvidenceStatusTag } from '../components/common/EvidenceStatusTag';
import { MethodologyCallout } from '../components/common/MethodologyCallout';

const CONCEPT_NODES = [
  {
    id: 'mobility',
    term: 'Climate Mobility & Environmental Displacement',
    bn: 'পরিবেশগত বাস্তুচ্যুতি ও জলবায়ু-জনিত স্থানান্তর',
    note: 'Distinguish forced displacement (eviction by riverbank erosion/cyclone) from planned relocation or seasonal labor migration. AI often merges "climate refugee" (legally contested) with internal displacement.',
    status: 'ai-generated' as const,
  },
  {
    id: 'adaptation-gov',
    term: 'Adaptation Governance & Aid Distribution',
    bn: 'অভিযোজন শাসন ও সহায়তা বণ্টন',
    note: 'Examines formal eligibility rules, donor/national fund allocation, and institutional accountability across local government tiers (Upazila, Union Parishad).',
    status: 'researcher-proposed' as const,
  },
  {
    id: 'patronage',
    term: 'Local Patronage Networks & Political Mediation',
    bn: 'স্থানীয় পৃষ্ঠপোষকতা নেটওয়ার্ক ও রাজনৈতিক মধ্যস্থতা',
    note: 'Informal broker/leader networks shaping list preparation, disaster relief access, and land/char settlement security. Requires empirical verification—do not presume uniformly negative causality.',
    status: 'researcher-proposed' as const,
  },
  {
    id: 'tenure',
    term: 'Land Tenure, Char Settlement & Legal Recognition',
    bn: 'জমির মালিকানা, চর বসতি ও আইনি স্বীকৃতি',
    note: 'Displaced households residing in khas land or newly accreted chars face heightened exclusion from formal aid registries due to lack of documented domicile.',
    status: 'source-supported' as const,
  },
];

const CANDIDATE_CONCEPT_DEFAULTS = [
  { id: 'c1', label: 'Climate Mobility', defaultDecision: 'Keep' as const },
  { id: 'c2', label: 'Adaptation Governance', defaultDecision: 'Keep' as const },
  { id: 'c3', label: 'Local Patronage', defaultDecision: 'Review' as const },
  { id: 'c4', label: 'Elite Capture', defaultDecision: 'Review' as const },
  { id: 'c5', label: 'Environmental Justice', defaultDecision: 'Revise' as const },
];

const PROG_STEPS_M03 = [
  {
    num: '01',
    title: 'Initial Interest (Broad Curiosity)',
    tag: 'Researcher Input',
    status: 'researcher-proposed' as const,
    summary: 'Environmental Displacement and Local Politics in Bangladesh',
    detail:
      'Broad curiosity — no direction yet selected, no problem yet identified. Needs scoping across geography, time horizon, and governance level.',
  },
  {
    num: '02',
    title: 'Stage 1 — Exploration & Concept Surfacing',
    tag: 'AI Assistance',
    status: 'ai-generated' as const,
    summary:
      'Candidate concepts surfaced: climate mobility, displacement, adaptation governance, local institutions, land tenure, political participation.',
    detail:
      'All candidate concepts remain AI-proposed suggestions until the researcher confirms conceptual boundaries against actual academic literature.',
  },
  {
    num: '03',
    title: 'Stage 1 — Researcher Critique & Filtering',
    tag: 'Human Critique',
    status: 'human-approved' as const,
    summary:
      'Researcher identifies "local political processes" and "governance" as promising analytical angles, while flagging "climate refugee" as legally contested terminology.',
    detail:
      'Terminology hygiene prevents flawed database queries and prevents conflating domestic political economy with international refugee law.',
  },
  {
    num: '04',
    title: 'Stage 2 — Structured Comparison',
    tag: 'AI Assistance (Checked)',
    status: 'unverified' as const,
    summary:
      'Candidate directions compared on disciplinary fit, relevance, context, conceptual scope, feasibility, and literature discoverability.',
    detail:
      'Qualitative trade-offs and uncertainty are recorded explicitly rather than hiding behind arbitrary numeric weighting scores.',
  },
  {
    num: '05',
    title: 'Stage 2 — Approved Research Area',
    tag: 'Approved Output',
    status: 'human-approved' as const,
    summary: 'Local Politics and Governance in the Context of Environmental Displacement in Bangladesh',
    detail:
      'Illustrative approved Research Area — still NOT yet a research problem and NOT yet a research question (those belong to Stages 3–4).',
  },
  {
    num: '06',
    title: 'Handoff to Stage 3 (Problem Area)',
    tag: 'Handoff',
    status: 'source-supported' as const,
    summary:
      'Next: investigate possible tensions, unresolved issues, contradictions, neglected relationships, and empirical or conceptual difficulties within the selected Research Area.',
    detail:
      'Only after identifying an evidence-anchored tension in Stage 3 can the team formalize a scholarly problem statement in Stage 4.',
  },
];

const EXIT_CHECKLIST_M03 = [
  { id: 'm3-ex-1', label: 'Broad subject curiosity separated from validated Research Area' },
  { id: 'm3-ex-2', label: 'Candidate concepts reviewed with explicit Keep / Revise / Reject / Review status' },
  { id: 'm3-ex-3', label: 'Contested terms (e.g., "climate refugee") flagged for controlled vocabulary handling' },
  { id: 'm3-ex-4', label: 'Scope Statement defines Population, Phenomenon, Governance Context, and Geography/Timeframe' },
  { id: 'm3-ex-5', label: 'Research Area documented as a bounded starting point without jumping prematurely to causal claims' },
];

export const Module03Stages12: React.FC = () => {
  const { state, upsertDecision, setExerciseAnswer, updateLabData } = useWorkspace();
  const [selectedConceptId, setSelectedConceptId] = useState<string>('mobility');
  const [openStep, setOpenStep] = useState<string>('01');
  const [verifyChoice, setVerifyChoice] = useState<string | null>(null);

  const [scopeFields, setScopeFields] = useState({
    topic: state.exerciseAnswers['m03-scope-topic'] || 'Local Politics and Governance',
    population: state.exerciseAnswers['m03-scope-pop'] || 'Environmentally displaced households',
    context: state.exerciseAnswers['m03-scope-ctx'] || 'Coastal & riverine Bangladesh (Union Parishad level)',
    timeframe: state.exerciseAnswers['m03-scope-time'] || '2010–2026',
    lens: state.exerciseAnswers['m03-scope-lens'] || 'Adaptation aid allocation and institutional access',
  });

  const scopeStatement = useMemo(() => {
    return `${scopeFields.topic} shaping ${scopeFields.lens} among ${scopeFields.population} in ${scopeFields.context} (${scopeFields.timeframe}).`;
  }, [scopeFields]);

  const updateScopeField = (field: keyof typeof scopeFields, val: string) => {
    setScopeFields((prev) => ({ ...prev, [field]: val }));
    const keyMap: Record<keyof typeof scopeFields, string> = {
      topic: 'm03-scope-topic',
      population: 'm03-scope-pop',
      context: 'm03-scope-ctx',
      timeframe: 'm03-scope-time',
      lens: 'm03-scope-lens',
    };
    setExerciseAnswer(keyMap[field], val);
  };

  const getConceptDecision = (label: string, fallback: 'Keep' | 'Revise' | 'Reject' | 'Review') => {
    const found = state.decisions.find((d) => d.stage === 'Stage 1–2' && d.item === label);
    return found ? found.status : fallback;
  };

  const handleSetConceptDecision = (
    label: string,
    status: 'Keep' | 'Revise' | 'Reject' | 'Review',
  ) => {
    const existing = state.decisions.find((d) => d.stage === 'Stage 1–2' && d.item === label);
    upsertDecision({
      id: existing?.id,
      stage: 'Stage 1–2',
      item: label,
      status,
      rationale: `Evaluated in Module 03 Concept Decisions Workbench (${status}).`,
    });
  };

  const selectedConcept =
    CONCEPT_NODES.find((c) => c.id === selectedConceptId) || CONCEPT_NODES[0];

  return (
    <div className="space-y-8">
      {/* 1. CONCEPT EXPLORER & DECISION WORKBENCH */}
      <section
        id="m03-concept-lab"
        className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
      >
        <div className="mb-4 border-b border-[var(--border-subtle)] pb-3">
          <span className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
            Interactive Lab · Stages 1–2
          </span>
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            Concept Vocabulary Explorer &amp; Decision Workbench
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            AI-প্রস্তাবিত ধারণাকে সরাসরি গবেষণা বিষয় ধরে নেবেন না। প্রতিটি ধারণা পরিদর্শন করে Keep / Revise / Reject / Review সিদ্ধান্ত সংরক্ষণ করুন।
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Concept Explorer */}
          <div className="space-y-3">
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[var(--text-primary)]">
              1. Inspect Concept Boundaries
            </h3>
            <div className="grid gap-2">
              {CONCEPT_NODES.map((node) => (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => setSelectedConceptId(node.id)}
                  className={`flex items-start justify-between gap-3 rounded-lg border p-3 text-left transition-colors ${
                    selectedConceptId === node.id
                      ? 'border-[var(--accent-teal)] bg-[var(--accent-teal-soft)]/50'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  <div>
                    <div className="text-sm font-bold text-[var(--text-primary)]">{node.term}</div>
                    <div className="text-xs text-[var(--text-secondary)]">{node.bn}</div>
                  </div>
                  <EvidenceStatusTag status={node.status} />
                </button>
              ))}
            </div>
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
              <div className="mb-1 flex items-center justify-between gap-2">
                <strong className="text-sm text-[var(--text-primary)]">
                  {selectedConcept.term}
                </strong>
                <EvidenceStatusTag status={selectedConcept.status} />
              </div>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                {selectedConcept.note}
              </p>
            </div>
          </div>

          {/* Decision Register */}
          <div className="space-y-3">
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[var(--text-primary)]">
              2. Keep / Revise / Reject / Review Decisions (Synced to Workspace)
            </h3>
            <div className="divide-y divide-[var(--border-subtle)] rounded-lg border border-[var(--border-subtle)]">
              {CANDIDATE_CONCEPT_DEFAULTS.map((item) => {
                const current = getConceptDecision(item.label, item.defaultDecision);
                return (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-2 bg-[var(--bg-surface)] px-3.5 py-2.5"
                  >
                    <span className="text-sm font-semibold text-[var(--text-primary)]">
                      {item.label}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {(['Keep', 'Revise', 'Reject', 'Review'] as const).map((statusOpt) => (
                        <button
                          key={statusOpt}
                          type="button"
                          onClick={() => handleSetConceptDecision(item.label, statusOpt)}
                          className={`rounded border px-2 py-1 text-[11px] font-bold transition-colors ${
                            current === statusOpt
                              ? 'border-[var(--accent-teal)] bg-[var(--accent-teal)] text-white'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          {statusOpt}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Verification Simulator */}
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
              <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                Verification Discipline Check: How should you treat AI-suggested terms?
              </h4>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setVerifyChoice('verify')}
                  className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-teal)]"
                >
                  Check against actual scholarly literature
                </button>
                <button
                  type="button"
                  onClick={() => setVerifyChoice('accept')}
                  className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-teal)]"
                >
                  Adopt AI labels directly into Title
                </button>
                <button
                  type="button"
                  onClick={() => setVerifyChoice('score')}
                  className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-teal)]"
                >
                  Ask AI to score topics 1–10
                </button>
              </div>
              {verifyChoice && (
                <div
                  className={`mt-3 rounded border p-2.5 text-xs ${
                    verifyChoice === 'verify'
                      ? 'border-[var(--status-success)]/40 bg-[var(--status-success)]/10 text-[var(--status-success)]'
                      : 'border-[var(--status-error)]/40 bg-[var(--status-error)]/10 text-[var(--status-error)]'
                  }`}
                >
                  {verifyChoice === 'verify'
                    ? '✓ সঠিক সিদ্ধান্ত! AI কেবল candidate concept দেয়; প্রকৃত সাহিত্যে শব্দটি কীভাবে ব্যবহৃত হয় তা যাচাই করেই কেবল তা গ্রহণযোগ্য হয়।'
                    : verifyChoice === 'accept'
                      ? '⚠ ঝুঁকিপূর্ণ! যাচাই ছাড়া AI-এর শব্দাবলি শিরোনামে ব্যবহার করলে contested বা অননুমোদিত পরিভাষা ঢুকে পড়ে।'
                      : '⚠ অগ্রহণযোগ্য! AI-এর সংখ্যাসূচক স্কোর (যেমন 8.5/10) পদ্ধতিগতভাবে ভিত্তিহীন; গুণগত trade-off ও প্রমাণ দিয়ে তুলনা করুন।'}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 2. SCOPE STATEMENT BUILDER & STAGE 1->2 PROGRESSIVE WORKED EXAMPLE */}
      <section
        id="m03-scope-builder"
        className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
      >
        <div className="mb-4 border-b border-[var(--border-subtle)] pb-3">
          <span className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
            Scope Framing &amp; Worked Trajectory
          </span>
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            Research Area Scope Statement Builder &amp; Progressive Example
          </h2>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-3">
            {[
              { key: 'topic' as const, label: 'Core Phenomenon / Governance Focus' },
              { key: 'lens' as const, label: 'Specific Analytical Dimension' },
              { key: 'population' as const, label: 'Affected Group / Population' },
              { key: 'context' as const, label: 'Geographic / Institutional Context' },
              { key: 'timeframe' as const, label: 'Temporal Boundary' },
            ].map((item) => (
              <div key={item.key}>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                  {item.label}
                </label>
                <input
                  type="text"
                  value={scopeFields[item.key]}
                  onChange={(e) => updateScopeField(item.key, e.target.value)}
                  className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-teal)] focus:outline-none"
                />
              </div>
            ))}

            <div className="rounded-lg border border-[var(--accent-teal)]/35 bg-[var(--accent-teal-soft)]/50 p-4">
              <div className="mb-1 flex items-center justify-between">
                <span className="font-mono-code text-[11px] font-bold uppercase text-[var(--accent-teal)]">
                  Draft Research Area Scope Statement
                </span>
                <EvidenceStatusTag status="researcher-proposed" />
              </div>
              <p className="font-serif-academic text-sm italic text-[var(--text-primary)]">
                &ldquo;{scopeStatement}&rdquo;
              </p>
            </div>
          </div>

          {/* 6-step progressive Bangladesh worked example */}
          <div className="space-y-2.5">
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[var(--text-primary)]">
              Worked Example Progression (Stage 1 → Stage 2 Handoff)
            </h3>
            {PROG_STEPS_M03.map((step) => {
              const isOpen = openStep === step.num;
              return (
                <div
                  key={step.num}
                  className="overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                >
                  <button
                    type="button"
                    onClick={() => setOpenStep(isOpen ? '' : step.num)}
                    className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono-code rounded bg-[var(--bg-navy)] px-1.5 py-0.5 text-[11px] font-bold text-white">
                        {step.num}
                      </span>
                      <span className="text-xs font-bold text-[var(--text-primary)]">
                        {step.title}
                      </span>
                    </div>
                    <EvidenceStatusTag status={step.status} />
                  </button>
                  {isOpen && (
                    <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-3 text-xs">
                      <p className="font-semibold text-[var(--text-primary)]">{step.summary}</p>
                      <p className="mt-1 leading-relaxed text-[var(--text-secondary)]">
                        {step.detail}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. INTERACTIVE EXERCISES (A-D) & EXIT CHECKLIST */}
      <section id="m03-exercises" className="space-y-6">
        <div className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
          <div className="mb-4 flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
            <div>
              <span className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
                Module 03 Practice Lab
              </span>
              <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                Exercises A–D (Saved Automatically)
              </h2>
            </div>
            <button
              type="button"
              onClick={() =>
                ['m03-ex-a', 'm03-ex-b', 'm03-ex-c', 'm03-ex-d'].forEach((k) =>
                  setExerciseAnswer(k, ''),
                )
              }
              className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] px-2.5 py-1 text-xs font-semibold text-[var(--text-secondary)] hover:bg-[var(--bg-canvas)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Clear Drafts</span>
            </button>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {[
              {
                key: 'm03-ex-a',
                title: 'Exercise A — Subject to Concepts',
                prompt:
                  'আপনার নিজস্ব Subject Area লিখে তা থেকে ৩টি distinct academic concept এবং ২টি contested/vague term আলাদা করুন:',
              },
              {
                key: 'm03-ex-b',
                title: 'Exercise B — Candidate Comparison',
                prompt:
                  '২টি candidate research area-র মধ্যে Feasibility, Literature Discoverability ও Scope-এর গুণগত তুলনা লিখুন:',
              },
              {
                key: 'm03-ex-c',
                title: 'Exercise C — Terminology Audit',
                prompt:
                  'AI দ্বারা প্রস্তাবিত এমন একটি শব্দ চিহ্নিত করুন যা বিভিন্ন শৃঙ্খলায় ভিন্ন অর্থে ব্যবহৃত হয় এবং আপনার রিভিউয়ে কোন সংজ্ঞা নেবেন লিখুন:',
              },
              {
                key: 'm03-ex-d',
                title: 'Exercise D — Handoff Note to Stage 3',
                prompt:
                  'আপনার নির্বাচিত Research Area কেন এখনো একটি Research Problem নয় — ২ বাক্যে ব্যাখ্যা লিখুন:',
              },
            ].map((ex) => (
              <div
                key={ex.key}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4"
              >
                <h3 className="text-sm font-bold text-[var(--text-primary)]">{ex.title}</h3>
                <p className="mt-1 mb-2 text-xs text-[var(--text-secondary)]">{ex.prompt}</p>
                <textarea
                  rows={3}
                  value={state.exerciseAnswers[ex.key] || ''}
                  onChange={(e) => setExerciseAnswer(ex.key, e.target.value)}
                  placeholder="আপনার উত্তর এখানে লিখুন..."
                  className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent-teal)] focus:outline-none"
                />
              </div>
            ))}
          </div>
        </div>

        <AssessmentQuiz
          quizId="m03-stages12-quiz"
          title="Module 03 Readiness Check (Stages 1–2)"
          questions={[
            {
              id: 'm3q1',
              question: 'What is the primary output of Stage 2 in the Six-Stage Funnel?',
              options: [
                { id: 'a', text: 'A locked PRISMA inclusion list' },
                { id: 'b', text: 'An approved, bounded Research Area ready for Stage 3 tension exploration' },
                { id: 'c', text: 'A statistically verified causal hypothesis' },
              ],
              correctId: 'b',
              explanation:
                'Stages 1–2 narrow a broad Subject Area into a bounded Research Area; problem identification happens in Stages 3–4.',
            },
            {
              id: 'm3q2',
              question: 'Why should AI topic scoring (e.g., "Feasibility: 9/10") be avoided?',
              options: [
                { id: 'a', text: 'AI numbers lack real bibliographic counts or institutional access awareness' },
                { id: 'b', text: 'Because R cannot process numbers between 1 and 10' },
              ],
              correctId: 'a',
              explanation:
                'Simulated numeric scores create false precision; researchers should compare explicit qualitative criteria and discoverability.',
            },
          ]}
        />

        <ChecklistPanel
          checklistId="m03-exit-checklist"
          title="Stage 1–2 Exit Verification Checklist"
          subtitle="Complete all items before progressing to Stage 3 (Problem Area)."
          items={EXIT_CHECKLIST_M03}
        />
      </section>

      {/* 4. VERBATIM SOURCE SECTIONS */}
      <section id="m03-verbatim" className="space-y-4">
        <MethodologyCallout variant="info" title="Module 03 Complete Source Reference (1ae9c4)">
          Complete preserved academic explanations, tables, prompt templates, and examples for Stage 1 &amp; Stage 2.
        </MethodologyCallout>
        <ExtractedDocViewer doc={EXTRACTED_DOCS.m03_stages12} docPrefix="m03" />
      </section>
    </div>
  );
};
