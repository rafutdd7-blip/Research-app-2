import React, { useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Clock,
  FolderOpen,
  GitBranch,
  Layers,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import {
  CURRICULUM_MODULES,
  SIX_STAGE_FUNNEL,
} from '../data/curriculum';
import { EXTRACTED_DOCS } from '../data/searchIndex';
import { useWorkspace } from '../state/WorkspaceContext';
import { EvidenceStatusTag } from '../components/common/EvidenceStatusTag';
import { MethodologyCallout } from '../components/common/MethodologyCallout';
import { Tabs } from '../components/common/Tabs';
import { ClassNotesPanel } from '../components/common/ClassNotesPanel';

const FOLDER_INFO: Record<string, { title: string; role: string; rbac: string }> = {
  '00_admin/': {
    title: '00_admin/ — Protocol, Decision Logs & Diary',
    role: 'লক করা রিভিউ প্রোটোকল, সার্চ লগ, PRISMA ফ্লো রেকর্ড এবং গবেষণার ডায়েরি।',
    rbac: 'Human Write / Archive',
  },
  '01_raw_searches/': {
    title: '01_raw_searches/ — Raw Database Exports (Immutable)',
    role: 'OpenAlex, Scopus, WoS ও DOAJ থেকে নামানো মূল CSV/RIS/RDS ফাইল। কখনোই এডিট করবেন না।',
    rbac: 'Read-Only for AI & Human',
  },
  '02_screening/': {
    title: '02_screening/ — Title/Abstract & Full-Text Decisions',
    role: 'ডুপ্লিকেট বাদ দেওয়ার পর কোন পেপার রাখা বা বাদ দেওয়া হলো তার যুক্তিসহ লগ ও Kappa হিসাব।',
    rbac: 'Human Write-Only (AI Proposes Only)',
  },
  '03_zotero_pdfs/': {
    title: '03_zotero_pdfs/ — Primary PDF Repository',
    role: 'মূল প্রকাশিত PDF ফাইলসমূহ। কপিরাইট ও আকারের কারণে .gitignore-এ রাখুন।',
    rbac: 'Local Vault Only (Excluded from Git)',
  },
  '04_ai_outputs/': {
    title: '04_ai_outputs/ — Prompt & AI Response Audit Logs',
    role: 'প্রতিটি ধাপে AI-কে দেওয়া প্রম্পট, মডেল ভার্সন, তারিখ ও অস্থায়ী উত্তরসমূহ (Disclosure-এর জন্য)।',
    rbac: 'Append-Only Audit Trail',
  },
  '05_extraction/': {
    title: '05_extraction/ — Structured Extraction Matrices',
    role: 'পেপার থেকে যাচাইকৃত পৃষ্ঠা-নম্বরসহ নিষ্কাশিত ডেটা (CSV) এবং থিম ক্লাস্টার।',
    rbac: 'AI Propose-Only; Human Verification Gate',
  },
  '06_r_scripts/': {
    title: '06_r_scripts/ — Reproducible R Analysis Pipeline',
    role: 'ডেটা ক্লিনিং, synthesisr ডুপ্লিকেট শনাক্তকরণ, OpenAlex API এবং বিবলিওমেট্রিক স্ক্রিপ্ট।',
    rbac: 'Version Controlled (Git + renv.lock)',
  },
  '07_outputs/': {
    title: '07_outputs/ — Verified Figures, Tables & Manuscript',
    role: 'চূড়ান্ত Quarto পাণ্ডুলিপি, PRISMA ডায়াগ্রাম এবং প্রকাশিতব্য সারণি।',
    rbac: 'No Access for AI (Human Accountable)',
  },
};

export const DashboardView: React.FC = () => {
  const { state, navigateTo } = useWorkspace();
  const [selectedStage, setSelectedStage] = useState(1);
  const [archTab, setArchTab] = useState('macro');
  const [selectedFolder, setSelectedFolder] = useState('01_raw_searches/');

  const modulesList = CURRICULUM_MODULES.filter((m) => m.id !== 'dashboard');
  const completedModules = modulesList.filter(
    (m) => state.moduleStatus[m.id] === 'COMPLETED',
  ).length;
  const inProgressModules = modulesList.filter(
    (m) => state.moduleStatus[m.id] === 'IN_PROGRESS',
  ).length;
  const openTasks = state.tasks.filter((t) => !t.done).length;
  const openQuestions = state.unresolvedQuestions.filter((q) => !q.resolved).length;

  const lastVisited =
    state.recentSections.find((r) => r.moduleId !== 'dashboard') || null;
  const activeStageObj =
    SIX_STAGE_FUNNEL.find((s) => s.stage === selectedStage) || SIX_STAGE_FUNNEL[0];
  const folderDetails = FOLDER_INFO[selectedFolder];

  return (
    <div className="space-y-8">
      {/* HERO OVERVIEW */}
      <section
        id="overview"
        className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-nav)] p-6 text-white md:p-8"
      >
        <div className="mb-2 flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-widest text-[var(--accent-amber)]">
          <span>Academic Research Operating Environment</span>
          <span className="text-white/40">·</span>
          <span className="text-[#9FC4C0]">Bilingual (বাংলা + English)</span>
        </div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-white md:text-[34px] md:leading-tight">
          এআই-সহায়তায় সিস্টেমেটিক লিটারেচার রিভিউ এবং R-ভিত্তিক গবেষণা কর্মপ্রবাহ
        </h1>
        <p className="font-serif-academic mt-1 text-base italic text-[#B6C8DA]">
          Generative AI-Assisted Systematic Literature Review (SLR) &amp; R Workflow — Research Intelligence Lab
        </p>
        <p className="prose-measure mt-3 text-sm leading-relaxed text-[#D4E0EC]">
          একটি গবেষণা প্রকল্পের ধারণাগত নকশা (Six-Stage Conceptual Funnel) থেকে শুরু করে systematic literature search, screening, evidence mapping, R-ভিত্তিক বিশ্লেষণ, AI governance এবং comparative evaluation পর্যন্ত সম্পূর্ণ প্রমাণ-শাসিত (evidence-governed) কর্মপরিবেশ।
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() =>
              lastVisited
                ? navigateTo(lastVisited.moduleId, lastVisited.sectionId || null, lastVisited.title)
                : navigateTo('m01')
            }
            className="inline-flex items-center gap-2 rounded-md bg-[var(--accent-teal)] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-teal-hover)]"
          >
            <span>{lastVisited ? `Resume: ${lastVisited.title}` : 'Start Module 01: Foundations'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
          <a
            href="#workflow"
            className="inline-flex items-center gap-2 rounded-md border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/15"
          >
            <span>Explore Six-Stage Funnel</span>
          </a>
          <button
            type="button"
            onClick={() =>
              navigateTo('m01', 'm01-philosophy', 'Philosophy Behind Every Technical Step')
            }
            className="inline-flex items-center gap-2 rounded-md border border-[var(--accent-amber)]/50 bg-[var(--accent-amber)]/15 px-4 py-2.5 text-sm font-semibold text-[#F7DDA3] hover:bg-[var(--accent-amber)]/25"
          >
            <span>Philosophy Behind Every Technical Step</span>
          </button>
        </div>

        {/* REAL USER-TRACKED PROGRESS (Zero fabricated metrics) */}
        <div className="mt-6 grid grid-cols-2 gap-3 border-t border-white/15 pt-5 sm:grid-cols-4">
          <div className="rounded-lg border border-white/10 bg-white/5 p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#9FB3C8]">
              Modules Completed
            </div>
            <div className="font-mono-code mt-1 text-xl font-bold text-white tabular-nums">
              {completedModules} / 10
            </div>
            <div className="text-[11px] text-[#9FC4C0]">User-recorded progress</div>
          </div>
          <div className="rounded-lg border border-white/10 bg-white/5 p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#9FB3C8]">
              In Progress
            </div>
            <div className="font-mono-code mt-1 text-xl font-bold text-[var(--accent-amber)] tabular-nums">
              {inProgressModules}
            </div>
            <div className="text-[11px] text-[#9FB3C8]">Active learning modules</div>
          </div>
          <div className="rounded-lg border border-white/10 bg-white/5 p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#9FB3C8]">
              Bookmarks &amp; Notes
            </div>
            <div className="font-mono-code mt-1 text-xl font-bold text-white tabular-nums">
              {state.bookmarks.length} / {Object.values(state.sectionNotes).filter((v) => v.trim()).length}
            </div>
            <div className="text-[11px] text-[#9FB3C8]">Saved locally</div>
          </div>
          <div className="rounded-lg border border-white/10 bg-white/5 p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#9FB3C8]">
              Open Tasks &amp; Questions
            </div>
            <div className="font-mono-code mt-1 text-xl font-bold text-white tabular-nums">
              {openTasks} / {openQuestions}
            </div>
            <div className="text-[11px] text-[#9FB3C8]">Pending researcher review</div>
          </div>
        </div>
      </section>

      {/* RIL OPERATING CONSOLES DIRECTORY */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {[
          {
            id: 'planner',
            tag: 'CYCLE A',
            title: 'Research Planner',
            desc: 'Six-Stage Funnel, PDF/Seed intake, Consent-gated AI & Pause-gated R bundles.',
          },
          {
            id: 'intelligence',
            tag: 'CYCLE B',
            title: 'Evolution Engine',
            desc: '7 Agents, 8 Guidance Pillars, Thought Evolution, Radar & L1–L3 Approvals.',
          },
          {
            id: 'interop',
            tag: 'INT-001',
            title: 'Interoperability Hub',
            desc: 'OpenAlex/Crossref/DOAJ/PubMed, Zotero, Rayyan CSV, RO-Crate 1.3 & Inbox.',
          },
          {
            id: 'manuals',
            tag: 'UPDATE',
            title: 'Living Manuals',
            desc: '6 Versioned Manuals, SHA-256 Staged PWA Updates & Local Device Manager.',
          },
          {
            id: 'storage',
            tag: 'STORAGE',
            title: 'Storage & Audit',
            desc: '28 IndexedDB Stores, AES-GCM Backups, Cache Isolation & Hash-Chain Audit.',
          },
        ].map((card) => (
          <button
            key={card.id}
            type="button"
            onClick={() => navigateTo(card.id)}
            className="research-surface flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-left transition-colors hover:border-[var(--accent-teal)]"
          >
            <div>
              <span className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
                {card.tag}
              </span>
              <h2 className="font-display mt-0.5 text-sm font-bold text-[var(--text-primary)]">
                {card.title}
              </h2>
              <p className="mt-1 text-[11px] leading-snug text-[var(--text-secondary)]">
                {card.desc}
              </p>
            </div>
            <span className="mt-2.5 inline-flex items-center gap-1 text-[11px] font-bold text-[var(--accent-teal)]">
              <span>Open Console</span>
              <ArrowRight className="h-3 w-3" />
            </span>
          </button>
        ))}
      </section>

      <ClassNotesPanel moduleId="dashboard" />

      {/* QUICK ACCESS TO BOOKMARKS / RECENT */}
      {(state.bookmarks.length > 0 || state.recentSections.length > 1) && (
        <section className="grid gap-4 md:grid-cols-2">
          <div className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <h2 className="font-display mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-[var(--text-primary)]">
              <Bookmark className="h-4 w-4 text-[var(--accent-amber)]" />
              <span>Bookmarked Modules ({state.bookmarks.length})</span>
            </h2>
            {state.bookmarks.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">
                No bookmarks yet. Bookmark any module from its header.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {state.bookmarks.slice(0, 5).map((bm) => (
                  <li key={bm.id}>
                    <button
                      type="button"
                      onClick={() => navigateTo(bm.moduleId, bm.sectionId || null, bm.title)}
                      className="flex w-full items-center justify-between rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-left text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-teal)]"
                    >
                      <span className="truncate">{bm.title}</span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--accent-teal)]" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <h2 className="font-display mb-3 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-[var(--text-primary)]">
              <Clock className="h-4 w-4 text-[var(--accent-teal)]" />
              <span>Recently Visited</span>
            </h2>
            <ul className="space-y-1.5">
              {state.recentSections.slice(0, 5).map((rec, i) => (
                <li key={i}>
                  <button
                    type="button"
                    onClick={() => navigateTo(rec.moduleId, rec.sectionId || null, rec.title)}
                    className="flex w-full items-center justify-between rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-left text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-teal)]"
                  >
                    <span className="truncate">{rec.title}</span>
                    <span className="font-mono-code text-[10px] text-[var(--text-muted)]">
                      {rec.moduleId.toUpperCase()}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* LEARNING OUTCOMES */}
      <section id="outcomes" className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <div className="mb-4 border-b border-[var(--border-subtle)] pb-3">
          <span className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
            Learning Outcomes
          </span>
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            এই প্রশিক্ষণ শেষে আপনি যে ৬টি মূল দক্ষতা অর্জন করবেন
          </h2>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {[
            { num: '01', title: 'Research Conceptualization', desc: 'Broad topic থেকে নির্দিষ্ট analytical puzzle ও research problem তৈরি করা।', mod: 'm03' },
            { num: '02', title: 'Research Design & Configuration', desc: 'Empirical design বনাম Review configuration (SLR/Scoping, PCC/PICO) আলাদাভাবে নির্ধারণ।', mod: 'm01' },
            { num: '03', title: 'Systematic Literature Search', desc: 'Facet decomposition, Boolean string ও ≥90% benchmark recall যাচাই।', mod: 'm05' },
            { num: '04', title: 'Evidence Screening & Extraction', desc: 'Locked EC1–EC6, Cohen’s Kappa ≥0.80, Page-level anchoring ও thematic synthesis।', mod: 'm06' },
            { num: '05', title: 'Reproducible R Analysis', desc: 'renv, synthesisr deduplication, OpenAlex API, bibliometrics ও Quarto workflow।', mod: 'm07' },
            { num: '06', title: 'Governance & Comparative Evaluation', desc: 'RBAC, AI disclosure log, Zero-Autonomous-Override ও Arm E অডিট কাঠামো।', mod: 'm08' },
          ].map((o) => (
            <div
              key={o.num}
              className="flex flex-col justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/55 p-4"
            >
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-mono-code text-xs font-bold text-[var(--accent-teal)]">
                    OUTCOME {o.num}
                  </span>
                </div>
                <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                  {o.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                  {o.desc}
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigateTo(o.mod)}
                className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-teal)] hover:underline"
              >
                <span>Open {o.mod.toUpperCase()}</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* SIX-STAGE CONCEPTUAL FUNNEL */}
      <section id="workflow" className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <div className="mb-4 border-b border-[var(--border-subtle)] pb-3">
          <span className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
            Conceptual Workflow Architecture
          </span>
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            Six-Stage Conceptual Funnel (যেকোনো Stage-এ ক্লিক করুন)
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            এই ৬টি conceptual stage (Subject Area → Literature Mapping) এবং সামগ্রিক ১০-মডিউল Operational Sequence একসাথে কিন্তু স্বতন্ত্রভাবে কাজ করে।
          </p>
        </div>

        <div className="mb-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {SIX_STAGE_FUNNEL.map((st) => {
            const active = st.stage === selectedStage;
            return (
              <button
                key={st.stage}
                type="button"
                onClick={() => setSelectedStage(st.stage)}
                className={`flex flex-col items-start rounded-lg border p-3 text-left transition-colors ${
                  active
                    ? 'border-[var(--accent-teal)] bg-[var(--accent-teal-soft)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                <span className="font-mono-code text-xs font-bold text-[var(--accent-teal)]">
                  STAGE 0{st.stage}
                </span>
                <span className="mt-1 text-xs font-bold leading-snug text-[var(--text-primary)]">
                  {st.name}
                </span>
                <span className="mt-0.5 text-[11px] text-[var(--text-secondary)]">{st.bangla}</span>
              </button>
            );
          })}
        </div>

        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
            <div>
              <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                Stage 0{activeStageObj.stage}: {activeStageObj.name} ({activeStageObj.bangla})
              </h3>
              <p className="mt-0.5 text-sm text-[var(--text-secondary)]">
                {activeStageObj.purpose}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigateTo(activeStageObj.moduleId)}
              className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent-teal)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-teal-hover)]"
            >
              <span>Open {activeStageObj.moduleId.toUpperCase()}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
              <div className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--status-warning)]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>AI Assistance (Provisional)</span>
              </div>
              <p className="text-sm text-[var(--text-primary)]">{activeStageObj.aiRole}</p>
            </div>
            <div className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5">
              <div className="mb-1 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--accent-teal)]">
                <UserCheck className="h-3.5 w-3.5" />
                <span>Human Researcher Responsibility</span>
              </div>
              <p className="text-sm text-[var(--text-primary)]">{activeStageObj.humanRole}</p>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[var(--text-primary)]">
              Expected Stage Output:{' '}
              <span className="text-[var(--accent-teal)]">{activeStageObj.output}</span>
            </span>
            <EvidenceStatusTag status="human-approved" customLabel="Requires Human Sign-off" />
          </div>
        </div>
      </section>

      {/* THREE-LAYER ARCHITECTURE */}
      <section id="architecture" className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <div className="mb-3">
          <span className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
            Nested System Model
          </span>
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            Three-Layer Research Architecture (Macro · Micro · Meta)
          </h2>
        </div>

        <Tabs
          activeTab={archTab}
          onChange={setArchTab}
          tabs={[
            { id: 'macro', label: 'Macro (6-Stage Conceptual Funnel)' },
            { id: 'micro', label: 'Micro (6-Step Human–AI Loop)' },
            { id: 'meta', label: 'Meta (6 Non-Linear Feedback Loops)' },
          ]}
        />

        {archTab === 'macro' ? (
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
              {SIX_STAGE_FUNNEL.map((s) => (
                <div
                  key={s.stage}
                  className="rounded-md border border-[var(--accent-teal)]/35 bg-[var(--bg-surface)] p-3 text-center"
                >
                  <span className="font-mono-code block text-xs font-bold text-[var(--accent-teal)]">
                    0{s.stage}
                  </span>
                  <span className="mt-1 block text-xs font-semibold text-[var(--text-primary)]">
                    {s.name}
                  </span>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-[var(--text-secondary)]">
              Macro pathway guides intellectual narrowing from broad Subject Area to verified Literature Map without skipping conceptual design.
            </p>
          </div>
        ) : null}

        {archTab === 'micro' ? (
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
              {[
                '1. Researcher Input',
                '2. AI Assistance',
                '3. Provisional v1',
                '4. Human Critique',
                '5. Verification',
                '6. Approved Output',
              ].map((step) => (
                <div
                  key={step}
                  className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-center text-xs font-semibold text-[var(--text-primary)]"
                >
                  {step}
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-[var(--text-secondary)]">
              Micro operational cycle runs inside every Macro stage — ensuring AI outputs remain provisional until source-verified and approved by the researcher.
            </p>
          </div>
        ) : null}

        {archTab === 'meta' ? (
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {[
                { route: '5 → 4', title: 'Recall Blind Spot', desc: 'Benchmark recall < 90% triggers synonym & Boolean string expansion.' },
                { route: '6 → 3', title: 'Gap Fails 5-Gate Validation', desc: 'Geographic-only claim returns to Stage 3 for anomaly anchor revision.' },
                { route: '4 → 2', title: 'Scope Overreach', desc: 'Inconsistent traditions merged; return to Stage 2 boundary tightening.' },
                { route: '5 → 5', title: 'Screening Disagreement', desc: 'Cohen’s Kappa < 0.80 triggers EC1–EC6 re-definition & re-pilot.' },
                { route: '6 → 5', title: 'Page-Anchor Failure', desc: 'Claim lacks primary PDF page anchor; verified_by_human resets to FALSE.' },
                { route: '3 → 1', title: 'Frame Collapse', desc: 'Missing core discipline sends workflow back to Stage 1 vocabulary map.' },
              ].map((fb) => (
                <div
                  key={fb.route}
                  className="rounded-md border border-[var(--accent-amber)]/35 bg-[var(--bg-surface)] p-3 text-xs"
                >
                  <div className="font-mono-code font-bold text-[var(--accent-amber-ink)]">
                    <GitBranch className="mr-1 inline h-3.5 w-3.5" />
                    {fb.route} · {fb.title}
                  </div>
                  <p className="mt-1 text-[var(--text-secondary)]">{fb.desc}</p>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </section>

      {/* HUMAN-AI RESPONSIBILITY SPLIT */}
      <section id="responsibility" className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <div className="mb-4">
          <span className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
            Governance Split
          </span>
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            Human–AI Responsibility Framework
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-12">
          <div className="rounded-lg border border-[var(--accent-teal)]/35 bg-[var(--accent-teal-soft)]/50 p-5 md:col-span-7">
            <h3 className="font-display mb-3 flex items-center gap-2 text-base font-bold text-[var(--accent-teal)]">
              <UserCheck className="h-4 w-4" />
              <span>Researcher Must Own (Human Accountable)</span>
            </h3>
            <ul className="grid gap-1.5 text-sm text-[var(--text-primary)] sm:grid-cols-2">
              <li>• Research question ও methodology নির্বাচন</li>
              <li>• Eligibility criteria (EC1–EC6) নির্ধারণ</li>
              <li>• Source authenticity ও DOI যাচাই</li>
              <li>• 100% AI screening exclusion নিরীক্ষা</li>
              <li>• Extracted data &amp; page-anchor verification</li>
              <li>• Theoretical interpretation (no flattening)</li>
              <li>• Final synthesis ও 5-Gate validation</li>
              <li>• Publication &amp; disclosure accountability</li>
            </ul>
          </div>

          <div className="rounded-lg border border-[var(--accent-amber)]/35 bg-[var(--accent-amber-soft)]/60 p-5 md:col-span-5">
            <h3 className="font-display mb-3 flex items-center gap-2 text-base font-bold text-[var(--accent-amber-ink)]">
              <Sparkles className="h-4 w-4" />
              <span>AI Can Assist (Provisional Only)</span>
            </h3>
            <ul className="space-y-1.5 text-sm text-[var(--text-primary)]">
              <li>• Vocabulary mapping &amp; synonym drafting</li>
              <li>• Boolean query syntax scaffolding</li>
              <li>• Preliminary screening candidates</li>
              <li>• Extraction table field proposals</li>
              <li>• R code scaffolding &amp; debugging hints</li>
              <li>• Thematic comparison drafts (verified rows only)</li>
            </ul>
          </div>
        </div>

        <MethodologyCallout variant="red" title="Non-Negotiable Verification Gate">
          AI-generated output is provisional until appropriately verified by the human researcher. Human Approval-এর আগে কোনো AI-generated output-কে verified research evidence হিসেবে ব্যবহার করা যাবে না।
        </MethodologyCallout>
      </section>

      {/* 8-FOLDER EXPLORER */}
      <section id="outputs" className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <div className="mb-4">
          <span className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
            Reproducible Project Architecture
          </span>
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            Research Outputs &amp; Interactive 8-Folder Explorer
          </h2>
        </div>

        <div className="grid gap-5 md:grid-cols-2">
          <div className="rounded-lg border border-[#1E2E42] bg-[var(--bg-code)] p-4 text-[#DCE7F2]">
            <div className="font-mono-code mb-3 text-xs font-bold uppercase tracking-wider text-[#9FC4C0]">
              SLR_RESEARCH_PROJECT/ (Click any folder)
            </div>
            <div className="space-y-1">
              {Object.keys(FOLDER_INFO).map((folder) => {
                const active = selectedFolder === folder;
                return (
                  <button
                    key={folder}
                    type="button"
                    onClick={() => setSelectedFolder(folder)}
                    className={`font-mono-code flex w-full items-center justify-between rounded px-3 py-2 text-left text-xs transition-colors ${
                      active
                        ? 'bg-[var(--accent-teal)]/35 font-bold text-white'
                        : 'text-[#C2D3E4] hover:bg-white/5'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <FolderOpen className="h-3.5 w-3.5 text-[var(--accent-amber)]" />
                      <span>{folder}</span>
                    </span>
                    <span className="text-[10px] text-[#8EA5BC]">
                      {FOLDER_INFO[folder].rbac.split(' ')[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5">
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="font-mono-code text-xs font-bold text-[var(--accent-teal)]">
                  FOLDER SPECIFICATION
                </span>
                <span className="font-mono-code rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--text-primary)]">
                  {folderDetails.rbac}
                </span>
              </div>
              <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                {folderDetails.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                {folderDetails.role}
              </p>
            </div>

            <div className="mt-5 border-t border-[var(--border-subtle)] pt-3">
              <button
                type="button"
                onClick={() => navigateTo('m02', 'm02-config', 'Config Choice Sheet & Folder Tree')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-teal)] hover:underline"
              >
                <span>Open Full Setup &amp; R Bootstrap in Module 02</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 10-MODULE DIRECTORY */}
      <section id="modules-dir" className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <div className="mb-4 border-b border-[var(--border-subtle)] pb-3">
          <span className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
            Complete Curriculum
          </span>
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            10-Module Learning &amp; Research Directory
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {modulesList.map((mod) => {
            const st = state.moduleStatus[mod.id] || 'NOT_STARTED';
            return (
              <div
                key={mod.id}
                className="flex flex-col justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/55 p-4 transition-colors hover:border-[var(--accent-teal)]"
              >
                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="font-mono-code rounded bg-[var(--bg-nav)] px-2 py-0.5 text-[11px] font-bold text-white">
                      MODULE {mod.number}
                    </span>
                    <span className="text-[11px] font-semibold uppercase text-[var(--text-secondary)]">
                      {st.replace('_', ' ')}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                    {mod.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {mod.summary}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
                  <span className="text-[11px] text-[var(--text-muted)]">{mod.category}</span>
                  <button
                    type="button"
                    onClick={() => navigateTo(mod.id)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[var(--accent-teal)] hover:underline"
                  >
                    <span>Open</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* WORKED EXAMPLE & METHODOLOGICAL FOUNDATIONS */}
      <section id="worked-example" className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <div className="mb-4">
          <span className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
            Continuous Case Illustration
          </span>
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            Bangladesh Environmental Displacement — Worked Workflow Preview
          </h2>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          {[
            ['01', 'Environmental displacement-এর সাথে কোন disciplines যুক্ত?'],
            ['02', 'বাংলাদেশের কোন অঞ্চল, population ও সময়সীমা প্রাসঙ্গিক?'],
            ['03', 'Displacement ও local political outcomes-এ কী ব্যাখ্যাগত puzzle আছে?'],
            ['04', 'কোন নির্দিষ্ট উত্তরযোগ্য প্রশ্ন ও প্রোটোকল নিয়ে review হবে?'],
            ['05', 'কীভাবে search string, deduplication ও screening পরিচালিত হবে?'],
            ['06', 'যাচাইকৃত literature-এ কী analytical themes ও validated gaps মেলে?'],
          ].map(([n, txt]) => (
            <div
              key={n}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs"
            >
              <span className="font-mono-code font-bold text-[var(--accent-teal)]">STAGE {n}</span>
              <p className="mt-1 leading-relaxed text-[var(--text-primary)]">{txt}</p>
            </div>
          ))}
        </div>

        <MethodologyCallout variant="amber" title="Illustrative Case Notice">
          এটি কেবল workflow শেখানোর জন্য ব্যবহৃত একটি শিক্ষামূলক উদাহরণ — প্রমাণিত empirical research gap নয়।
        </MethodologyCallout>
      </section>

      <section id="references" className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <div className="mb-4">
          <span className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
            Methodological Standards
          </span>
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            Core Methodological Foundations
          </h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { cat: 'Reporting', name: 'PRISMA 2020', desc: 'Standard for systematic review reporting and flow transparency.' },
            { cat: 'Methodology', name: 'Cochrane Handbook', desc: 'Comprehensive methodological standards for systematic reviews.' },
            { cat: 'Scoping Review', name: 'JBI Manual', desc: 'Evidence synthesis methodology and PCC framework for scoping reviews.' },
            { cat: 'Social Science', name: 'Campbell Collaboration', desc: 'Systematic review standards for social and policy sciences.' },
            { cat: 'AI & Ethics', name: 'UNESCO Guidance', desc: 'Ethical and human-centered governance for generative AI in research.' },
            { cat: 'AI & Risk', name: 'NIST Generative AI Profile', desc: 'Risk management framework for provenance, hallucination, and accountability.' },
          ].map((ref) => (
            <div
              key={ref.name}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 p-4"
            >
              <span className="font-mono-code text-[10px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
                {ref.cat}
              </span>
              <h3 className="font-display mt-1 text-sm font-bold text-[var(--text-primary)]">
                {ref.name}
              </h3>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">{ref.desc}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-muted)]">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-[var(--accent-teal)]" />
            Source archive: <code className="font-mono-code">{EXTRACTED_DOCS.dashboard.sourceFile}</code>
          </span>
          <button
            type="button"
            onClick={() => navigateTo('m01')}
            className="inline-flex items-center gap-1 font-semibold text-[var(--accent-teal)] hover:underline"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Proceed to Module 01</span>
          </button>
        </div>
      </section>
    </div>
  );
};
