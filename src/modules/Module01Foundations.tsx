import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { EVIDENCE_TAXONOMY } from '../data/curriculum';
import { MASTER_GLOSSARY } from '../data/glossary';
import { EXTRACTED_DOCS } from '../data/searchIndex';
import { AssessmentQuiz } from '../components/common/AssessmentQuiz';
import { ExtractedDocViewer } from '../components/common/AstRenderer';
import { EvidenceStatusTag } from '../components/common/EvidenceStatusTag';
import { HumanAIWorkflowStepper } from '../components/common/HumanAIWorkflowStepper';
import { MethodologyCallout } from '../components/common/MethodologyCallout';
import { Tabs } from '../components/common/Tabs';
import { TechPhilosophyExplorer } from '../components/common/TechPhilosophyExplorer';

const FRAMEWORKS: Record<
  string,
  {
    name: string;
    fullName: string;
    bestFor: string;
    elements: string[];
    example: string;
  }
> = {
  pico: {
    name: 'PICO',
    fullName: 'Population · Intervention · Comparison · Outcome',
    bestFor: 'চিকিৎসা, ক্লিনিক্যাল বা নির্দিষ্ট নীতিগত হস্তক্ষেপের (intervention) কার্যকারিতা মূল্যায়নের জন্য।',
    elements: [
      'P: Target population or patient group',
      'I: Specific policy, clinical, or program intervention',
      'C: Control group, baseline, or alternative intervention',
      'O: Measurable clinical or behavioral outcome',
    ],
    example: 'Among coastal households (P), does cash-based cyclone relief (I) vs food-only relief (C) improve post-disaster recovery speed (O)?',
  },
  pcc: {
    name: 'PCC',
    fullName: 'Population · Concept · Context',
    bestFor: 'স্কোপিং রিভিউ, সামাজিক বিজ্ঞান ও ধারণাগত ম্যাপিংয়ের জন্য (যেমন এই কোর্সের বাংলাদেশ উদাহরণ)।',
    elements: [
      'P: Population or affected communities',
      'C: Core phenomenon / theoretical concept / mechanism',
      'C: Geographical, institutional, and temporal context',
    ],
    example: 'How has existing scholarship examined local political patronage (Concept) in adaptation aid allocation among displaced populations (Population) in Bangladesh (Context, 2010–2026)?',
  },
  spider: {
    name: 'SPIDER',
    fullName: 'Sample · Phenomenon of Interest · Design · Evaluation · Research type',
    bestFor: 'মানুষের অভিজ্ঞতা, গুণগত (qualitative) বা মিশ্র-পদ্ধতির গবেষণার জন্য।',
    elements: [
      'S: Sample (smaller purposive groups)',
      'PI: Phenomenon of Interest (lived experience / perceptions)',
      'D: Study Design (ethnography, interviews, case study)',
      'E: Evaluation (attitudes, themes, narratives)',
      'R: Research type (Qualitative / Mixed methods)',
    ],
    example: 'How do riverbank-displaced women (S) perceive local relief broker gatekeeping (PI) in qualitative ethnographies (D/R)?',
  },
  peo: {
    name: 'PEO',
    fullName: 'Population · Exposure · Outcome',
    bestFor: 'ঝুঁকি, পরিবেশগত প্রভাব বা প্রাকৃতিক এক্সপোজারের সাথে ফলাফলের সম্পর্ক বিশ্লেষণের জন্য।',
    elements: [
      'P: Exposed population group',
      'E: Environmental, social, or hazard exposure',
      'O: Observed social, economic, or health outcome',
    ],
    example: 'Among coastal agrarian households (P), how does chronic soil salinity intrusion (E) associate with seasonal out-migration (O)?',
  },
};

export const Module01Foundations: React.FC = () => {
  const [selectedFw, setSelectedFw] = useState<'pico' | 'pcc' | 'spider' | 'peo'>('pcc');
  const [glossQuery, setGlossQuery] = useState('');
  const [glossCat, setGlossCat] = useState<string>('ALL');
  const [masterTab, setMasterTab] = useState<'bn' | 'en'>('bn');

  const fw = FRAMEWORKS[selectedFw];

  const filteredGlossary = useMemo(() => {
    const q = glossQuery.trim().toLowerCase();
    return MASTER_GLOSSARY.filter((g) => {
      const catMatch = glossCat === 'ALL' || g.category === glossCat;
      const textMatch =
        !q ||
        g.term.toLowerCase().includes(q) ||
        g.definition.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [glossQuery, glossCat]);

  return (
    <div className="space-y-8">
      {/* EPISTEMOLOGY & REVIEW PARADIGMS */}
      <section
        id="m01-paradigms"
        className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
      >
        <div className="mb-4 border-b border-[var(--border-subtle)] pb-3">
          <span className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
            Section 01 · Epistemological Foundations
          </span>
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            গবেষণা ভিত্তি: Review Paradigms ও Functional Distinction
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Systematic Review, Scoping Review এবং Empirical Primary Study—তিনটির উদ্দেশ্য ও প্রমাণ-মানদণ্ড আলাদা; কখনোই এগুলোকে একসাথে গুলিয়ে ফেলা যাবে না।
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 p-4">
            <span className="font-mono-code text-[11px] font-bold text-[var(--accent-teal)]">
              PARADIGM A
            </span>
            <h3 className="font-display mt-1 text-base font-bold text-[var(--text-primary)]">
              Systematic Literature Review (SLR)
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
              সুনির্দিষ্ট প্রশ্নের উত্তর খুঁজতে পূর্ব-লককৃত প্রোটোকল, কঠোর EC1–EC6, মান মূল্যায়ন (RoB 2 / JBI / CASP) এবং পুনরাবৃত্তিযোগ্য সংশ্লেষণ অনুসরণ করে (PRISMA 2020)।
            </p>
          </div>
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 p-4">
            <span className="font-mono-code text-[11px] font-bold text-[var(--accent-teal)]">
              PARADIGM B
            </span>
            <h3 className="font-display mt-1 text-base font-bold text-[var(--text-primary)]">
              Scoping Review (PCC)
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
              কোনো বিস্তৃত বা বহু-শৃঙ্খলাগত ক্ষেত্রে কী ধরনের গবেষণা হয়েছে, পরিভাষা কীভাবে ব্যবহৃত হয়েছে এবং কোথায় evidence gap রয়েছে তা মানচিত্রায়ন করে (PRISMA-ScR / JBI)।
            </p>
          </div>
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 p-4">
            <span className="font-mono-code text-[11px] font-bold text-[var(--accent-amber-ink)]">
              SEPARATE TRACK
            </span>
            <h3 className="font-display mt-1 text-base font-bold text-[var(--text-primary)]">
              Empirical Primary Study
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
              মাঠপর্যায়ের জরিপ, সাক্ষাৎকার বা পরীক্ষাগার ডেটা সংগ্রহ করে। লিটারেচার রিভিউ কনফিগারেশনের সময় এটিকে empirical research design থেকে আলাদা রাখতে হয় (Module 05 Track A vs Track B)।
            </p>
          </div>
        </div>

        <MethodologyCallout variant="teal" title="Dual Workflow Clarity">
          এই প্ল্যাটফর্মে দুটি কাঠামো সচেতনভাবে আলাদা রাখা হয়েছে: (১) Six-Stage Conceptual Funnel (Subject Area → Research Area → Problem Area → Problem Identification → Research Design / Review Configuration → Literature Mapping), এবং (২) ১০-মডিউলের Operational Research Workflow।
        </MethodologyCallout>
      </section>

      {/* QUESTION FRAMEWORK SELECTOR */}
      <section
        id="m01-frameworks"
        className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
      >
        <div className="mb-4">
          <span className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
            Interactive Selector
          </span>
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            Question Framework Selector (PICO · PCC · SPIDER · PEO)
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            আপনার গবেষণার ধরন অনুযায়ী সঠিক প্রশ্ন কাঠামো বেছে নিন।
          </p>
        </div>

        <div className="mb-4 flex flex-wrap gap-2">
          {[
            { id: 'pcc', label: 'PCC (স্কোপিং / সামাজিক বিজ্ঞান)' },
            { id: 'pico', label: 'PICO (চিকিৎসা / হস্তক্ষেপ)' },
            { id: 'spider', label: 'SPIDER (গুণগত / মিশ্র-পদ্ধতি)' },
            { id: 'peo', label: 'PEO (ঝুঁকি / পর্যবেক্ষণমূলক)' },
          ].map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setSelectedFw(btn.id as 'pico' | 'pcc' | 'spider' | 'peo')}
              className={`rounded-md border px-3.5 py-2 text-xs font-semibold transition-colors ${
                selectedFw === btn.id
                  ? 'border-[var(--accent-teal)] bg-[var(--accent-teal)] text-white'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>

        <div className="rounded-lg border border-[var(--accent-teal)]/30 bg-[var(--accent-teal-soft)]/50 p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-display text-lg font-bold text-[var(--accent-teal)]">
              {fw.name} — {fw.fullName}
            </h3>
          </div>
          <p className="mt-1 text-sm text-[var(--text-primary)]">{fw.bestFor}</p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {fw.elements.map((el) => (
              <li
                key={el}
                className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-medium text-[var(--text-primary)]"
              >
                {el}
              </li>
            ))}
          </ul>
          <div className="mt-3 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-xs">
            <strong className="text-[var(--accent-teal)]">Illustrative Question: </strong>
            <span className="font-serif-academic italic text-[var(--text-primary)]">
              {fw.example}
            </span>
          </div>
        </div>
      </section>

      {/* 6-STEP HUMAN-AI LOOP */}
      <section id="m01-loop">
        <HumanAIWorkflowStepper />
      </section>

      {/* PHILOSOPHY BEHIND EVERY TECHNICAL STEP */}
      <TechPhilosophyExplorer />

      {/* EVIDENCE PROVENANCE TAXONOMY */}
      <section
        id="m01-provenance"
        className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
      >
        <div className="mb-4">
          <span className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
            Evidence Provenance Governance
          </span>
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            ৭টি প্রমাণ-অবস্থা (Evidence Status Taxonomy)
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            রঙের পাশাপাশি প্রতিটি status সর্বদা টেক্সট লেবেল ও আইকনসহ দেখানো হয়—AI প্রস্তাব কখনোই যাচাইকৃত প্রমাণের সমতুল্য নয়।
          </p>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {EVIDENCE_TAXONOMY.map((ev) => (
            <div
              key={ev.type}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 p-4"
            >
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <EvidenceStatusTag status={ev.type} />
                <span className="text-xs font-semibold text-[var(--text-secondary)]">
                  {ev.bangla}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-[var(--text-primary)]">{ev.rule}</p>
            </div>
          ))}
        </div>
      </section>

      {/* SEARCHABLE MASTER GLOSSARY */}
      <section
        id="m01-glossary"
        className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
      >
        <div className="mb-4">
          <span className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
            Bilingual Terminology
          </span>
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            Master Research &amp; Technical Glossary ({MASTER_GLOSSARY.length} Terms)
          </h2>
        </div>

        <div className="mb-4 flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="search"
              value={glossQuery}
              onChange={(e) => setGlossQuery(e.target.value)}
              placeholder="পরিভাষা খুঁজুন (e.g., API, renv, Hallucination, Kappa, PRISMA, Arm E)..."
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2 pr-3 pl-9 text-sm text-[var(--text-primary)] focus:border-[var(--accent-teal)] focus:outline-none"
            />
          </div>
          <select
            aria-label="Filter glossary category"
            value={glossCat}
            onChange={(e) => setGlossCat(e.target.value)}
            className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)]"
          >
            <option value="ALL">All Categories</option>
            <option value="SLR Methodology">SLR Methodology</option>
            <option value="AI & Governance">AI &amp; Governance</option>
            <option value="R & Computation">R &amp; Computation</option>
            <option value="Databases & Tools">Databases &amp; Tools</option>
          </select>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {filteredGlossary.map((g) => (
            <div
              key={g.term}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/55 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                  {g.term}
                </h3>
                <span className="font-mono-code rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--accent-teal)]">
                  {g.category}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                {g.definition}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* FOUNDATIONS QUIZ */}
      <section id="m01-quiz">
        <AssessmentQuiz
          quizId="m01-foundations-quiz"
          title="Module 01 Knowledge Check — Foundations & Provenance"
          questions={[
            {
              id: 'q1',
              question: 'Which question framework fits a Scoping Review in social science exploring populations, key concepts, and regional contexts?',
              options: [
                { id: 'a', text: 'PICO (Population, Intervention, Comparison, Outcome)' },
                { id: 'b', text: 'PCC (Population, Concept, Context)' },
                { id: 'c', text: 'CONSORT' },
              ],
              correctId: 'b',
              explanation: 'PCC is the standard JBI framework for scoping reviews and broad social science concept-context mapping.',
            },
            {
              id: 'q2',
              question: 'When can an AI-generated citation or extraction row enter your final synthesis matrix?',
              options: [
                { id: 'a', text: 'Immediately if the DOI looks syntactically valid' },
                { id: 'b', text: 'After asking a second AI model to confirm it' },
                { id: 'c', text: 'Only after human inspection of the actual primary source PDF/metadata (verified_by_human == TRUE)' },
              ],
              correctId: 'c',
              explanation: 'Under Zero-Autonomous-Override and Page-Level Anchoring, AI outputs remain provisional until a human verifies the primary source.',
            },
            {
              id: 'q3',
              question: 'Does a Researcher-Approved Decision automatically prove empirical truth?',
              options: [
                { id: 'a', text: 'Yes — human approval turns hypotheses into confirmed facts' },
                { id: 'b', text: 'No — it documents an accountable methodological decision, which still depends on source evidence' },
              ],
              correctId: 'b',
              explanation: 'Human approval certifies procedural accountability, not empirical infallibility.',
            },
          ]}
        />
      </section>

      {/* COMPLETE MASTER REFERENCE ARCHIVE */}
      <section id="m01-corpus">
        <div className="mb-3">
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
            Master Interactive Guide Archive (Verbatim Reference Sections)
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Original bilingual Master Guide sections preserved completely from uploaded source archives.
          </p>
        </div>
        <Tabs
          activeTab={masterTab}
          onChange={(id) => setMasterTab(id as 'bn' | 'en')}
          tabs={[
            { id: 'bn', label: 'Master Guide (Complete · 58b2fb)' },
            { id: 'en', label: 'Master Guide Variant (28b4da)' },
          ]}
        />
        {masterTab === 'bn' ? (
          <ExtractedDocViewer
            doc={EXTRACTED_DOCS.master_bn}
            docPrefix="m01-bn"
            skipSectionIds={['dashboard', 'feedback']}
          />
        ) : (
          <ExtractedDocViewer doc={EXTRACTED_DOCS.master_en} docPrefix="m01-en" />
        )}
      </section>
    </div>
  );
};
