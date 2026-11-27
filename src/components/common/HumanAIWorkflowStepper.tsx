import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Eye, FileWarning, HelpCircle, Sparkles, UserCheck } from 'lucide-react';
import { EvidenceStatusTag } from './EvidenceStatusTag';
import type { EvidenceStatusType } from '../../types/workspace';

export interface WorkflowStepDetail {
  stepNumber: number;
  title: string;
  banglaTitle: string;
  actor: string;
  purpose: string;
  whatHumanDoes: string;
  whatAiDoes: string;
  provisionalStatus: EvidenceStatusType;
  commonMistake: string;
  requiredCheck: string;
  recordArtifact: string;
  promptExample: string;
}

const STEPS: WorkflowStepDetail[] = [
  {
    stepNumber: 1,
    title: 'Researcher Input',
    banglaTitle: '১. গবেষকের নির্দেশনা ও কাঠামো',
    actor: 'Human Researcher',
    purpose: 'Define precise task boundaries, context, and non-fabrication constraints before invoking any LLM.',
    whatHumanDoes: 'Supplies domain context, stage objective, scope rules, and explicit "no fake citations/DOIs" constraint.',
    whatAiDoes: 'Does not initiate — awaits bounded prompt from researcher.',
    provisionalStatus: 'researcher-proposed',
    commonMistake: 'Giving vague open-ended prompts like "Write my systematic review on Bangladesh climate migration."',
    requiredCheck: 'Confirm stage boundary and verify no unpublished or confidential human-subjects data is included.',
    recordArtifact: '04_ai_outputs/prompt_log.md (Prompt ID, date, stage, objective)',
    promptExample: 'Task: Brainstorm search synonyms for adaptation aid patronage in Bangladesh. Do NOT invent citations or DOIs.',
  },
  {
    stepNumber: 2,
    title: 'AI Assistance',
    banglaTitle: '২. এআই সহায়তা (খসড়া ও পরিভাষা)',
    actor: 'Generative AI Assistant',
    purpose: 'Generate candidate vocabulary, Boolean block drafts, code scaffolding, or screening suggestions.',
    whatHumanDoes: 'Monitors tool version, model identity, and ensures task remains assistive rather than autonomous.',
    whatAiDoes: 'Processes structured request and produces candidate options, synonyms, or debugging suggestions.',
    provisionalStatus: 'ai-generated',
    commonMistake: 'Treating AI training-memory statements about empirical studies as verified facts.',
    requiredCheck: 'Log exact model name, version, and date for transparent AI methodology disclosure.',
    recordArtifact: '04_ai_outputs/session_responses/raw_output.txt',
    promptExample: 'Suggest alternative terms across political ecology and climate governance; separate controlled vs free-text terms.',
  },
  {
    stepNumber: 3,
    title: 'Provisional Output (v1)',
    banglaTitle: '৩. অস্থায়ী খসড়া (Provisional v1)',
    actor: 'System / Draft State',
    purpose: 'Quarantine all AI-generated material as explicitly provisional until critically audited.',
    whatHumanDoes: 'Labels draft with "AI-Generated Proposal" status; prevents direct entry into synthesis or manuscript.',
    whatAiDoes: 'Outputs candidate list, table row, or screening rationale labelled UNVERIFIED.',
    provisionalStatus: 'unverified',
    commonMistake: 'Copying Provisional v1 straight into extraction tables or literature review drafts.',
    requiredCheck: 'Confirm verified_by_human == FALSE on all new rows before inspection.',
    recordArtifact: '05_extraction/provisional_candidates.csv (status = provisional)',
    promptExample: 'Mark every suggested cluster or candidate row with confidence = Preliminary and Page Anchor = Pending.',
  },
  {
    stepNumber: 4,
    title: 'Human Critique',
    banglaTitle: '৪. মানব গবেষকের সমালোচনা',
    actor: 'Human Researcher',
    purpose: 'Evaluate disciplinary fit, ideological/geographical bias, scope drift, and theoretical coherence.',
    whatHumanDoes: 'Applies Keep / Revise / Reject / Further Review decisions; checks for Global North bias or paradigm flattening.',
    whatAiDoes: 'May act as Devil’s Advocate when prompted, but cannot overrule human framing.',
    provisionalStatus: 'researcher-proposed',
    commonMistake: 'Rubber-stamping AI vocabulary or accepting English-only screening exclusions without checking.',
    requiredCheck: 'Document explicit reason for every rejected or revised AI proposal.',
    recordArtifact: '00_admin/decision_register.csv',
    promptExample: 'Challenge my problem statement for hidden causal assumptions or trivial geographic-gap framing.',
  },
  {
    stepNumber: 5,
    title: 'Verification',
    banglaTitle: '৫. মূল উৎসে যাচাই (Page & DOI Check)',
    actor: 'Human Researcher + Deterministic APIs',
    purpose: 'Anchor every surviving claim, citation, and metric to an inspected primary source and verified DOI.',
    whatHumanDoes: 'Opens actual PDF in Zotero, confirms exact page number, checks Crossref/OpenAlex metadata and R output.',
    whatAiDoes: 'No verification authority (Zero-Autonomous-Override; AI never verifies its own citations).',
    provisionalStatus: 'source-supported',
    commonMistake: 'Asking the same or another LLM "Is this citation real?" instead of checking Crossref or the PDF.',
    requiredCheck: 'Exact page number + DOI validated; 100% of AI EXCLUDE decisions audited by human reviewer.',
    recordArtifact: '05_extraction/verified_matrix.csv (verified_by_human == TRUE, page_anchor populated)',
    promptExample: 'N/A — verification is strictly human + Crossref/OpenAlex/PDF inspection.',
  },
  {
    stepNumber: 6,
    title: 'Approved Output',
    banglaTitle: '৬. অনুমোদিত চূড়ান্ত সিদ্ধান্ত',
    actor: 'Human Researcher (Accountable Owner)',
    purpose: 'Promote verified, human-approved artifacts into the locked protocol, PRISMA flow, or final synthesis.',
    whatHumanDoes: 'Records formal approval, updates AI Use Disclosure Log, and archives in versioned output repository.',
    whatAiDoes: 'No write access to 07_outputs/ (RBAC policy).',
    provisionalStatus: 'human-approved',
    commonMistake: 'Equating "Human-Approved Decision" with absolute empirical truth without ongoing falsifiability.',
    requiredCheck: 'Confirm full audit trail: Prompt ID -> Verification record -> Page Anchor -> Disclosure Log.',
    recordArtifact: '07_outputs/ & 00_admin/ai_disclosure_log.md',
    promptExample: 'Include exact model/version/date and human verification scope in Methods disclosure.',
  },
];

export const HumanAIWorkflowStepper: React.FC = () => {
  const [activeIdx, setActiveIdx] = useState(0);
  const current = STEPS[activeIdx];

  return (
    <div className="research-surface my-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="font-display text-base font-bold text-[var(--text-primary)]">
            6-Step Human–AI Collaboration Loop (Micro-Architecture)
          </h4>
          <p className="text-xs text-[var(--text-secondary)]">
            Click any step to inspect actor boundaries, verification checks, common failure modes, and required artifacts.
          </p>
        </div>
        <EvidenceStatusTag status={current.provisionalStatus} />
      </div>

      <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {STEPS.map((st, idx) => {
          const active = idx === activeIdx;
          return (
            <button
              key={st.stepNumber}
              type="button"
              onClick={() => setActiveIdx(idx)}
              className={`flex flex-col items-start rounded-md border p-2.5 text-left transition-colors ${
                active
                  ? 'border-[var(--accent-teal)] bg-[var(--accent-teal-soft)] text-[var(--text-primary)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              <span className="font-mono-code text-[11px] font-bold text-[var(--accent-teal)]">
                STEP 0{st.stepNumber}
              </span>
              <span className="mt-0.5 text-xs font-semibold leading-tight text-[var(--text-primary)]">
                {st.title}
              </span>
            </button>
          );
        })}
      </div>

      <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
          <div>
            <h5 className="font-display text-base font-bold text-[var(--text-primary)]">
              {current.banglaTitle} — {current.title}
            </h5>
            <span className="text-xs font-medium text-[var(--accent-teal)]">
              Primary Actor: {current.actor}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={activeIdx === 0}
              onClick={() => setActiveIdx((i) => Math.max(0, i - 1))}
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-semibold disabled:opacity-40"
            >
              Prev Step
            </button>
            <button
              type="button"
              disabled={activeIdx === STEPS.length - 1}
              onClick={() => setActiveIdx((i) => Math.min(STEPS.length - 1, i + 1))}
              className="inline-flex items-center gap-1 rounded bg-[var(--accent-teal)] px-2.5 py-1 text-xs font-semibold text-white disabled:opacity-40"
            >
              <span>Next Step</span>
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-sm">
            <div className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--accent-teal)]">
              <UserCheck className="h-3.5 w-3.5" />
              <span>Human Researcher Role</span>
            </div>
            <p className="text-xs leading-relaxed text-[var(--text-primary)]">{current.whatHumanDoes}</p>
          </div>

          <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-sm">
            <div className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--accent-amber-ink)]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>AI Assistant Boundary</span>
            </div>
            <p className="text-xs leading-relaxed text-[var(--text-primary)]">{current.whatAiDoes}</p>
          </div>

          <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-sm">
            <div className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--status-error)]">
              <FileWarning className="h-3.5 w-3.5" />
              <span>Common Failure Mode</span>
            </div>
            <p className="text-xs leading-relaxed text-[var(--text-primary)]">{current.commonMistake}</p>
          </div>

          <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-sm">
            <div className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--status-success)]">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Verification Gate & Artifact</span>
            </div>
            <p className="text-xs leading-relaxed text-[var(--text-primary)]">{current.requiredCheck}</p>
            <p className="font-mono-code mt-1.5 text-[11px] text-[var(--text-secondary)]">
              Artifact: {current.recordArtifact}
            </p>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs">
          <span className="flex items-center gap-1.5 font-semibold text-[var(--text-secondary)]">
            <Eye className="h-3.5 w-3.5 text-[var(--accent-teal)]" />
            Purpose: {current.purpose}
          </span>
          <span className="flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
            <HelpCircle className="h-3.5 w-3.5" />
            Prompt cue: <code className="font-mono-code">{current.promptExample}</code>
          </span>
        </div>
      </div>
    </div>
  );
};
