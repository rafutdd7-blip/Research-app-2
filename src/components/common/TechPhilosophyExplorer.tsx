import React, { useMemo, useState } from 'react';
import { AlertTriangle, ArrowRight, Compass, Cpu, Search, ShieldCheck } from 'lucide-react';
import { useWorkspace } from '../../state/WorkspaceContext';

export interface TechPhilosophyItem {
  id: string;
  category:
    | 'Environment & Security'
    | 'Design & Search'
    | 'Screening & R Computation'
    | 'Synthesis & Governance';
  moduleId: string;
  moduleLabel: string;
  technicalStep: string;
  philosophyTitle: string;
  banglaSummary: string;
  rationale: string;
  failurePrevented: string;
}

export const TECH_PHILOSOPHY_ITEMS: TechPhilosophyItem[] = [
  {
    id: 'tp-dual-ai',
    category: 'Environment & Security',
    moduleId: 'm02',
    moduleLabel: 'Module 02 · Environment',
    technicalStep: 'Two-AI Role Split (Search/Ideation LLM vs. Source-Grounded PDF Reader)',
    philosophyTitle: 'Boundary Between Divergent Ideation & Grounded Interrogation',
    banglaSummary: 'ধারণা অনুসন্ধান (ChatGPT/Perplexity) এবং মূল PDF পাঠ (NotebookLM) আলাদা রাখা',
    rationale:
      'General LLMs predict plausible text across training weights and frequently invent DOIs or blur concepts. Source-grounded readers confine answers strictly to uploaded primary texts.',
    failurePrevented:
      'Prevents hallucinated citations and unverified claims from leaking into literature mapping.',
  },
  {
    id: 'tp-raw-readonly',
    category: 'Environment & Security',
    moduleId: 'm02',
    moduleLabel: 'Module 02 · Phase 1',
    technicalStep: 'Immutable 01_raw_searches/ Archive',
    philosophyTitle: 'Epistemic Immutability & Audit Provenance',
    banglaSummary: 'মূল ডেটাবেস এক্সপোর্ট কখনোই সম্পাদনা না করে অক্ষত রাখা',
    rationale:
      'Every PRISMA count and downstream filter must be traceable to an untouched, timestamped origin file downloaded directly from Scopus, OpenAlex, WoS, or DOAJ.',
    failurePrevented:
      'Eliminates silent manual edits, lost records, and unexplainable count mismatches during peer review.',
  },
  {
    id: 'tp-renv',
    category: 'Environment & Security',
    moduleId: 'm07',
    moduleLabel: 'Module 07 · R Lab',
    technicalStep: 'renv::init() & renv.lock Snapshot',
    philosophyTitle: 'Temporal Reproducibility Across Software Evolution',
    banglaSummary: 'R প্যাকেজের নির্দিষ্ট সংস্করণ লক করে ভবিষ্যতের পুনরাবৃত্তি নিশ্চিত করা',
    rationale:
      'R packages change default distance metrics, tokenization rules, and clustering algorithms over time. Locking package hashes guarantees identical output years later.',
    failurePrevented:
      'Prevents silent numerical drift or broken deduplication/bibliometric scripts when another researcher re-runs your pipeline.',
  },
  {
    id: 'tp-secrets',
    category: 'Environment & Security',
    moduleId: 'm02',
    moduleLabel: 'Module 02 · Security',
    technicalStep: '.Renviron + .gitignore + Zotero SQLite Isolation',
    philosophyTitle: 'Credential Hygiene & Data Integrity Isolation',
    banglaSummary: 'API কী এবং কপিরাইটকৃত PDF গিট ও ক্লাউড সিঙ্ক সংঘাত থেকে আলাদা রাখা',
    rationale:
      'Credentials must live outside version control, copyrighted PDFs cannot be redistributed on public GitHub repos, and SQLite databases corrupt under real-time cloud file locking.',
    failurePrevented:
      'Prevents API key exposure, copyright infringement, and irreversible corruption of zotero.sqlite.',
  },
  {
    id: 'tp-anti-triviality',
    category: 'Design & Search',
    moduleId: 'm04',
    moduleLabel: 'Module 04 · Stages 3–4',
    technicalStep: '5-Gate Gap Validation Radar & Protocol Lock',
    philosophyTitle: 'Anti-HARKing & Scholarly Puzzle Discipline',
    banglaSummary: 'নিছক ভৌগোলিক অনুপস্থিতি নয়, প্রকৃত বৈজ্ঞানিক টানাপোড়েন যাচাই ও প্রোটোকল লক',
    rationale:
      'Claiming "few studies exist in district X" does not justify a review. Locking the puzzle, framework (PCC/PICO), and eligibility rules (EC1–EC6) before screening prevents post-hoc cherry-picking.',
    failurePrevented:
      'Stops trivial gap framing, shifting inclusion goalposts mid-review, and smuggling unverified causal claims into SLR questions.',
  },
  {
    id: 'tp-benchmark-recall',
    category: 'Design & Search',
    moduleId: 'm05',
    moduleLabel: 'Module 05 · Stage 5',
    technicalStep: 'Seed Benchmark Validation (Recall ≥ 90% Target)',
    philosophyTitle: 'Empirical Sensitivity Calibration Before Mass Harvest',
    banglaSummary: 'পূর্ণ ডেটাবেস সার্চের আগে পরিচিত মূল পেপারগুলোর ≥৯০% পুনরুদ্ধার যাচাই',
    rationale:
      'An elegant Boolean string drafted by AI can miss landmark terminology used by sub-disciplines. Testing against known seed papers empirically measures blind spots before harvesting thousands of records.',
    failurePrevented:
      'Catches Search-Artifact Bias where missing synonyms create the false illusion of a "research gap."',
  },
  {
    id: 'tp-adaptive-layers',
    category: 'Design & Search',
    moduleId: 'm05',
    moduleLabel: 'Module 05 · Configuration',
    technicalStep: 'Track A vs. Track B Split & 10 Adaptive Literature Layers',
    philosophyTitle: 'Epistemic Fit Over One-Size-Fits-All Templates',
    banglaSummary: 'মাঠপর্যায়ের গবেষণা নকশা (Track A) ও রিভিউ কাঠামো (Track B) পৃথক করা',
    rationale:
      'Empirical studies collect primary human/field data; literature syntheses interrogate existing scholarship. Separating them clarifies units of analysis and prevents applying inappropriate clinical tools to conceptual reviews.',
    failurePrevented:
      'Prevents category errors in methods design and ungrounded causal phrasing in review questions.',
  },
  {
    id: 'tp-dedup-adjudication',
    category: 'Screening & R Computation',
    moduleId: 'm07',
    moduleLabel: 'Module 07 · Deduplication',
    technicalStep: 'Deterministic DOI Match + Fuzzy Title Scoring + Human DUP Queue',
    philosophyTitle: 'Algorithmic Scale Paired with Human Edge-Case Judgment',
    banglaSummary: 'স্বয়ংক্রিয় DOI মিলনের পর সন্দেহজনক ডুপ্লিকেট মানুষের হাতে নিষ্পত্তি',
    rationale:
      'Exact DOI matching safely scales across thousands of rows, whereas fuzzy string matching frequently confuses conference abstracts, preprints, and published journal updates.',
    failurePrevented:
      'Prevents accidentally deleting distinct follow-up studies or retaining hidden duplicates that distort frequency counts.',
  },
  {
    id: 'tp-uncertain-queue',
    category: 'Screening & R Computation',
    moduleId: 'm05',
    moduleLabel: 'Module 05 & 10 · Screening',
    technicalStep: 'UNCERTAIN Routing + 100% Human Audit of AI Exclusions + Cohen’s κ',
    philosophyTitle: 'Asymmetric Cost of False Negatives & Zero Autonomous Override',
    banglaSummary: 'ভাষাগত বা অস্পষ্ট রেকর্ড বাদ না দিয়ে মানুষের যাচাইয়ে পাঠানো এবং ১০০% বাদ দেওয়া রেকর্ড নিরীক্ষা',
    rationale:
      'Including a borderline paper for full-text check is cheap; falsely excluding a vital non-English or regional study is permanent evidence loss. κ quantifies human consistency across dual coders.',
    failurePrevented:
      'Mitigates English-language bias (e.g., discarding Bangla field studies) and uninspected algorithmic gatekeeping.',
  },
  {
    id: 'tp-page-anchor',
    category: 'Synthesis & Governance',
    moduleId: 'm06',
    moduleLabel: 'Module 06 · Stage 6',
    technicalStep: 'PDF Page-Anchor Enforcement (verified_by_human == TRUE Gate)',
    philosophyTitle: 'Granular Claim Traceability & Anti-Flattening Protection',
    banglaSummary: 'নির্দিষ্ট PDF পৃষ্ঠা-নম্বর ছাড়া কোনো নিষ্কাশনকে যাচাইকৃত হিসেবে গ্রহণ না করা',
    rationale:
      'A citation without a page anchor cannot distinguish what a study actually reported from an AI summary. Explicit Context × Method matrices further block generalizing a localized finding into a universal law.',
    failurePrevented:
      'Prevents paradigm flattening, context collapse, and phantom extrapolations in synthesis narratives.',
  },
  {
    id: 'tp-ai-log',
    category: 'Synthesis & Governance',
    moduleId: 'm08',
    moduleLabel: 'Module 08 · Governance',
    technicalStep: '04_ai_outputs/ Quarantine & Structured AI Use Disclosure Log',
    philosophyTitle: 'Procedural Transparency & Undivided Human Authorship',
    banglaSummary: 'AI ব্যবহারের তারিখ, টুল, কাজ ও মানুষের যাচাই পদ্ধতি সুস্পষ্টভাবে প্রকাশ করা',
    rationale:
      'Tools cannot bear scholarly accountability. Recording model, task, prompt scope, and verification procedure transforms vague disclosure paragraphs into an inspectable provenance chain.',
    failurePrevented:
      'Eliminates undisclosed AI reliance, opaque methods sections, and copyright/IRB data breaches.',
  },
  {
    id: 'tp-arm-e',
    category: 'Synthesis & Governance',
    moduleId: 'm10',
    moduleLabel: 'Module 10 · Arm E',
    technicalStep: 'Confusion Matrix Validation & Arm E 5-Stage Failure Propagation Audit',
    philosophyTitle: 'Falsifiable Evaluation & Systemic Error Containment',
    banglaSummary: 'AI-মানব যৌথ কর্মপ্রবাহের ভুল ধরার মেট্রিক্স ও ধাপভিত্তিক ঝুঁকি নিয়ন্ত্রণ',
    rationale:
      'Rather than assuming AI improves quality, Arm E measures precision, recall, specificity, and failure cascades across stages—halting errors at explicit checkpoints before they compound downstream.',
    failurePrevented:
      'Prevents early search or screening errors from silently corrupting final bibliometric maps and policy conclusions.',
  },
];

const CATEGORIES = [
  'ALL',
  'Environment & Security',
  'Design & Search',
  'Screening & R Computation',
  'Synthesis & Governance',
] as const;

export const TechPhilosophyExplorer: React.FC = () => {
  const { navigateTo } = useWorkspace();
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('ALL');
  const [query, setQuery] = useState('');
  const [showFailures, setShowFailures] = useState(true);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TECH_PHILOSOPHY_ITEMS.filter((item) => {
      const catOk = category === 'ALL' || item.category === category;
      const textOk =
        !q ||
        item.technicalStep.toLowerCase().includes(q) ||
        item.philosophyTitle.toLowerCase().includes(q) ||
        item.rationale.toLowerCase().includes(q) ||
        item.failurePrevented.toLowerCase().includes(q) ||
        item.banglaSummary.toLowerCase().includes(q);
      return catOk && textOk;
    });
  }, [category, query]);

  return (
    <section
      id="m01-philosophy"
      className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
    >
      <div className="mb-4 border-b border-[var(--border-subtle)] pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
              Epistemic Architecture · Human + Technology Coherence
            </span>
            <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
              Philosophy Behind Every Technical Step
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setShowFailures((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-bold transition-colors ${
              showFailures
                ? 'border-[var(--accent-amber)]/60 bg-[var(--accent-amber-soft)] text-[var(--accent-amber-ink)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>{showFailures ? 'Showing: What Breaks If Skipped' : 'Show: What Breaks If Skipped'}</span>
          </button>
        </div>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          এই কর্মপ্রবাহের প্রতিটি কারিগরি ধাপ (R প্যাকেজ, ফোল্ডার কাঠামো, সার্চ লগ, পেজ-অ্যাঙ্কর বা AI কোয়ারেন্টাইন) নিছক যান্ত্রিক নিয়ম নয়—প্রতিটির পেছনে একটি নির্দিষ্ট গবেষণা-দর্শন (epistemic rationale) রয়েছে, যা সাধারণ ব্ল্যাক-বক্স AI ব্যবহারের চেয়ে গবেষণাকে অনেক বেশি স্বচ্ছ ও যাচাইযোগ্য করে তোলে।
        </p>
      </div>

      {/* Filters */}
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by tool, R package, or philosophy (e.g., renv, PRISMA, bias, anchor)..."
            className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2 pr-3 pl-9 text-xs text-[var(--text-primary)] focus:border-[var(--accent-teal)] focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                category === cat
                  ? 'border-[var(--accent-teal)] bg-[var(--accent-teal)] text-white'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {cat === 'ALL' ? `All (${TECH_PHILOSOPHY_ITEMS.length})` : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Cards Grid */}
      <div className="grid gap-4 md:grid-cols-2">
        {filtered.map((item) => (
          <article
            key={item.id}
            className="flex flex-col justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 p-4"
          >
            <div>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono-code inline-flex items-center gap-1 rounded bg-[var(--bg-navy)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                  <Cpu className="h-3 w-3 text-[var(--accent-amber)]" />
                  <span>{item.moduleLabel}</span>
                </span>
                <span className="text-[11px] font-semibold text-[var(--accent-teal)]">
                  {item.category}
                </span>
              </div>

              <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                {item.technicalStep}
              </h3>

              <div className="mt-2 rounded border border-[var(--accent-teal)]/25 bg-[var(--bg-surface)] p-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--accent-teal)]">
                  <Compass className="h-3.5 w-3.5 shrink-0" />
                  <span>Philosophy: {item.philosophyTitle}</span>
                </div>
                <p className="mt-1 text-[11px] font-medium text-[var(--text-secondary)]">
                  {item.banglaSummary}
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-primary)]">
                  {item.rationale}
                </p>
              </div>

              {showFailures && (
                <div className="mt-2 rounded border border-[var(--status-warning)]/30 bg-[var(--status-warning-soft)] p-2.5 text-xs">
                  <div className="flex items-center gap-1.5 font-bold text-[var(--status-warning)]">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                    <span>Failure Prevented if Followed:</span>
                  </div>
                  <p className="mt-0.5 leading-relaxed text-[var(--text-primary)]">
                    {item.failurePrevented}
                  </p>
                </div>
              )}
            </div>

            <div className="mt-3 flex items-center justify-end border-t border-[var(--border-subtle)] pt-2.5">
              <button
                type="button"
                onClick={() => navigateTo(item.moduleId)}
                className="inline-flex items-center gap-1 text-xs font-bold text-[var(--accent-teal)] hover:underline"
              >
                <span>Inspect Step in {item.moduleId.toUpperCase()}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </article>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-6 text-center text-xs text-[var(--text-secondary)]">
          No matching technical-philosophy entries found for &ldquo;{query}&rdquo;. Clear search or choose All categories.
        </div>
      )}
    </section>
  );
};
