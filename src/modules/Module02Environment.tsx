import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, FolderOpen } from 'lucide-react';
import { EXTRACTED_DOCS } from '../data/searchIndex';
import { useWorkspace } from '../state/WorkspaceContext';
import { downloadTextFile } from '../utils/export';
import { AssessmentQuiz } from '../components/common/AssessmentQuiz';
import { ExtractedDocViewer } from '../components/common/AstRenderer';
import { ChecklistPanel } from '../components/common/ChecklistPanel';
import { MethodologyCallout } from '../components/common/MethodologyCallout';
import { Tabs } from '../components/common/Tabs';

const TIERS = {
  Beginner: {
    name: 'Tier 1 — Beginner (GUI + Zero Code)',
    cost: '$0',
    rUse: 'Optional / GUI RStudio templates',
    discovery: 'Web database export (OpenAlex Web, DOAJ, Scopus CSV) + Zotero',
    screening: 'Rayyan Free (Blind Mode) or Zotero tags',
    aiPair: 'NotebookLM (PDF reading) + Free ChatGPT/Gemini for synonym brainstorming',
    bestFor: 'প্রথমবার SLR করছেন এবং কোডিং ছাড়াই দ্রুত শুরু করতে চান।',
  },
  Intermediate: {
    name: 'Tier 2 — Intermediate (Hybrid R + API)',
    cost: '$0–20/mo optional',
    rUse: 'RStudio + renv + synthesisr + revtools + Quarto',
    discovery: 'OpenAlex API (openalexR) + Crossref API + Institutional DB exports',
    screening: 'Rayyan + R deduplication scripts + CSV extraction matrix',
    aiPair: 'NotebookLM + Claude/ChatGPT for R debugging & critique (never cite from memory)',
    bestFor: 'বেসিক R জানেন এবং reproducible deduplication ও bibliometrics করতে চান।',
  },
  Advanced: {
    name: 'Tier 3 — Advanced (Full Pipeline + Automation)',
    cost: 'API / Institutional',
    rUse: 'Positron/RStudio + targets pipeline + quanteda + bibliometrix + Quarto',
    discovery: 'Multi-API automated harvest with SHA checksums & renv.lock',
    screening: 'ASReview LAB active learning + 100% human audit + Kappa computation in R (irr)',
    aiPair: 'Local/Enterprise API with strict RBAC + automated prompt logging in 04_ai_outputs/',
    bestFor: 'বড় রিভিউ (>2,000 records) বা দলগত গবেষণা ও পূর্ণ অডিট ট্রেইল প্রয়োজন।',
  },
};

const ENVIRONMENT_AUDIT_ITEMS = [
  { id: 'aud-1', label: 'University / institutional library database access checked (Scopus, WoS)' },
  { id: 'aud-2', label: 'Deployment Tier selected and documented (Beginner / Intermediate / Advanced)' },
  { id: 'aud-3', label: 'R (4.3+) and RStudio Desktop / Positron installed' },
  { id: 'aud-4', label: '8-folder SLR project template created (00_admin through 07_outputs)' },
  { id: 'aud-5', label: 'renv initialized (renv::init) and core packages snapshotted' },
  { id: 'aud-6', label: 'Zotero installed with Better BibTeX & ZotMoov configured (outside cloud-sync SQLite conflict)' },
  { id: 'aud-7', label: 'Git initialized and .gitignore excludes *.pdf, 03_zotero_pdfs/, .Renviron, .env' },
  { id: 'aud-8', label: '.Renviron created locally with OPENALEX_API_KEY / CROSSREF_MAILTO (never committed)' },
  { id: 'aud-9', label: 'Screening platform selected (Rayyan / ASReview / Covidence) with Blind mode verified' },
  { id: 'aud-10', label: 'Two-AI workflow separated: Search/Query assistant vs Source-grounded PDF reader (NotebookLM)' },
  { id: 'aud-11', label: '01_raw_searches/ marked Read-Only mentally and structurally' },
  { id: 'aud-12', label: '04_ai_outputs/ prompt & disclosure log template initialized' },
  { id: 'aud-13', label: 'Automated 3-2-1 backup verified (Local + External/Institutional + GitHub remote)' },
  { id: 'aud-14', label: 'Confidential / unpublished data restriction rule reviewed before any AI prompt' },
];

export const Module02Environment: React.FC = () => {
  const { state, updateLabData } = useWorkspace();
  const [docTab, setDocTab] = useState<'phase01' | 'env'>('phase01');
  const [copiedConfig, setCopiedConfig] = useState(false);

  const audit = state.labData.accessAudit;
  const tier = state.labData.deploymentTier;
  const cfg = state.labData.configSheet;
  const tierData = TIERS[tier];

  const configMarkdown = useMemo(() => {
    return `# SLR Research Environment — Configuration Choice Sheet
Date: ${new Date().toISOString().slice(0, 10)}
Researcher: ${cfg.researcherName || '[Your Name]'}
Selected Deployment Tier: ${tierData.name}

## Selected Stack
- Databases & Discovery: ${cfg.databases}
- Institutional Access Audit: ${Object.entries(audit)
      .map(([k, v]) => `${k} (${v})`)
      .join(', ')}
- Reference Manager: ${cfg.refManager}
- Screening Platform: ${cfg.screeningTool}
- AI Search / Query Drafting: ${cfg.aiSearch}
- AI Source-Grounded Reader: ${cfg.aiReader}

## Governance & Security Guardrails
- Secrets stored solely in .Renviron (.gitignore verified)
- 01_raw_searches/ preserved read-only
- zotero.sqlite stored outside real-time cloud sync conflict folders
- AI outputs logged in 04_ai_outputs/ as provisional until human verification
`;
  }, [cfg, tierData, audit]);

  const handleCopyConfig = async () => {
    try {
      await navigator.clipboard.writeText(configMarkdown);
      setCopiedConfig(true);
      setTimeout(() => setCopiedConfig(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-8">
      {/* ACCESS AUDIT & DEPLOYMENT TIER */}
      <section
        id="m02-access"
        className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
      >
        <div className="mb-4 border-b border-[var(--border-subtle)] pb-3">
          <span className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
            Interactive Lab · Phase 0
          </span>
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            Institutional Access Audit &amp; Deployment Tier Selector
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            টাকা খরচ করার আগে কোন ডেটাবেসে আপনার প্রতিষ্ঠানের অ্যাক্সেস আছে তা যাচাই করুন এবং উপযুক্ত Tier নির্বাচন করুন।
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div>
            <h3 className="font-display mb-2.5 text-sm font-bold uppercase tracking-wider text-[var(--text-primary)]">
              1. Database Access Audit (Saved Locally)
            </h3>
            <div className="divide-y divide-[var(--border-subtle)] rounded-lg border border-[var(--border-subtle)]">
              {Object.entries(audit).map(([db, status]) => (
                <div
                  key={db}
                  className="flex items-center justify-between gap-3 bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm"
                >
                  <span className="font-semibold text-[var(--text-primary)]">{db}</span>
                  <select
                    aria-label={`Access status for ${db}`}
                    value={status}
                    onChange={(e) =>
                      updateLabData((prev) => ({
                        ...prev,
                        accessAudit: { ...prev.accessAudit, [db]: e.target.value },
                      }))
                    }
                    className="rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)]"
                  >
                    <option value="Institutional">Institutional Access</option>
                    <option value="Free">Free / Open Access</option>
                    <option value="To Check">To Check Library</option>
                    <option value="Unavailable">Not Available</option>
                  </select>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h3 className="font-display mb-2.5 text-sm font-bold uppercase tracking-wider text-[var(--text-primary)]">
              2. Choose Your Deployment Tier
            </h3>
            <div className="mb-3 flex flex-wrap gap-2">
              {(['Beginner', 'Intermediate', 'Advanced'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() =>
                    updateLabData((prev) => ({
                      ...prev,
                      deploymentTier: t,
                      configSheet: { ...prev.configSheet, tier: TIERS[t].name },
                    }))
                  }
                  className={`rounded-md border px-3.5 py-2 text-xs font-bold transition-colors ${
                    tier === t
                      ? 'border-[var(--accent-teal)] bg-[var(--accent-teal)] text-white'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="rounded-lg border border-[var(--accent-teal)]/35 bg-[var(--accent-teal-soft)]/45 p-4 text-xs">
              <div className="mb-1 flex items-center justify-between">
                <strong className="font-display text-sm text-[var(--accent-teal)]">
                  {tierData.name}
                </strong>
                <span className="font-mono-code rounded bg-[var(--bg-surface)] px-2 py-0.5 font-bold text-[var(--text-primary)]">
                  Cost: {tierData.cost}
                </span>
              </div>
              <p className="mb-2 text-[var(--text-primary)]">{tierData.bestFor}</p>
              <ul className="space-y-1 text-[var(--text-secondary)]">
                <li>
                  <strong className="text-[var(--text-primary)]">Discovery:</strong> {tierData.discovery}
                </li>
                <li>
                  <strong className="text-[var(--text-primary)]">Screening:</strong> {tierData.screening}
                </li>
                <li>
                  <strong className="text-[var(--text-primary)]">R Stack:</strong> {tierData.rUse}
                </li>
                <li>
                  <strong className="text-[var(--text-primary)]">AI Pairing:</strong> {tierData.aiPair}
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* CONFIG CHOICE SHEET GENERATOR */}
      <section
        id="m02-config"
        className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
      >
        <div className="mb-4 border-b border-[var(--border-subtle)] pb-3">
          <span className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
            Interactive Artifact Generator
          </span>
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            Configuration Choice Sheet Generator
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            আপনার প্রজেক্টের জন্য Configuration Sheet তৈরি করে <code className="font-mono-code">00_admin/environment_config.md</code>-তে সংরক্ষণ করুন।
          </p>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <div className="space-y-3">
            {[
              { key: 'researcherName', label: 'Researcher / Team Name' },
              { key: 'databases', label: 'Selected Databases & APIs' },
              { key: 'refManager', label: 'Reference Manager Setup' },
              { key: 'screeningTool', label: 'Screening Platform' },
              { key: 'aiSearch', label: 'AI Platform (Search & Query Drafting)' },
              { key: 'aiReader', label: 'AI Platform (Uploaded PDF Reader)' },
            ].map((f) => (
              <div key={f.key}>
                <label className="mb-1 block text-xs font-semibold text-[var(--text-secondary)]">
                  {f.label}
                </label>
                <input
                  type="text"
                  value={cfg[f.key] || ''}
                  onChange={(e) =>
                    updateLabData((prev) => ({
                      ...prev,
                      configSheet: { ...prev.configSheet, [f.key]: e.target.value },
                    }))
                  }
                  className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent-teal)] focus:outline-none"
                />
              </div>
            ))}
          </div>

          <div className="flex flex-col rounded-lg border border-[#1E2E42] bg-[var(--bg-code)] p-4 text-[#DCE7F2]">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono-code flex items-center gap-1.5 text-xs font-bold text-[#9FC4C0]">
                <FolderOpen className="h-3.5 w-3.5" />
                00_admin/environment_config.md
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleCopyConfig}
                  className="inline-flex items-center gap-1 rounded border border-[#2B415E] bg-[#1B2D45] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[var(--accent-teal)]"
                >
                  {copiedConfig ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  <span>{copiedConfig ? 'Copied' : 'Copy MD'}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadTextFile(
                      'environment_config.md',
                      configMarkdown,
                      'text/markdown;charset=utf-8',
                    )
                  }
                  className="inline-flex items-center gap-1 rounded bg-[var(--accent-teal)] px-2.5 py-1 text-[11px] font-semibold text-white"
                >
                  <Download className="h-3 w-3" />
                  <span>Download</span>
                </button>
              </div>
            </div>
            <pre className="font-mono-code flex-1 overflow-x-auto whitespace-pre-wrap text-xs leading-relaxed text-[#CFE0EC]">
              {configMarkdown}
            </pre>
          </div>
        </div>
      </section>

      {/* ENVIRONMENT QUIZ & 14-ITEM READINESS AUDIT */}
      <section id="m02-quiz" className="space-y-6">
        <AssessmentQuiz
          quizId="m02-env-quiz"
          title="Module 02 Environment & Security Knowledge Check"
          questions={[
            {
              id: 'm2q1',
              question: 'Why must .Renviron and 03_zotero_pdfs/ be listed in .gitignore?',
              options: [
                { id: 'a', text: 'To speed up RStudio startup time' },
                { id: 'b', text: 'To prevent leaking private API keys and copyrighted PDFs onto GitHub' },
                { id: 'c', text: 'Because Git cannot track folders starting with numbers' },
              ],
              correctId: 'b',
              explanation: 'API credentials (.Renviron) and copyrighted full-text PDFs must never be exposed in public or shared Git remotes.',
            },
            {
              id: 'm2q2',
              question: 'What happens if zotero.sqlite is placed inside an active Dropbox or Google Drive sync folder while Zotero is open?',
              options: [
                { id: 'a', text: 'The SQLite database risks corruption due to concurrent file locking' },
                { id: 'b', text: 'Zotero automatically converts it to a JSON array' },
              ],
              correctId: 'a',
              explanation: 'SQLite databases are vulnerable to sync conflicts when cloud clients sync while open; store zotero.sqlite locally and sync attachments via ZotMoov/Zotero storage.',
            },
            {
              id: 'm2q3',
              question: 'As of 2026, what is required for OpenAlex API scripts in R?',
              options: [
                { id: 'a', text: 'An OPENALEX_API_KEY stored in .Renviron rather than relying only on mailto=' },
                { id: 'b', text: 'Hardcoding passwords inside 06_r_scripts/fetch.R' },
              ],
              correctId: 'a',
              explanation: 'Module 02 specifies storing OPENALEX_API_KEY in .Renviron rather than hardcoding secrets in R scripts.',
            },
          ]}
        />

        <ChecklistPanel
          checklistId="m02-readiness-audit"
          title="14-Item Environment Readiness Audit"
          subtitle="Verify your reproducible setup before beginning Stage 1 literature conceptualization."
          items={ENVIRONMENT_AUDIT_ITEMS}
        />
      </section>

      {/* VERBATIM SOURCE SECTIONS */}
      <section id="m02-phase01">
        <MethodologyCallout variant="info" title="Merged Module 02 Reference">
          This module combines both Module 02 source files cleanly: Phase 0–1 Architecture &amp; Troubleshooting (<code className="font-mono-code">243ae8</code>) and Environment Tool Inventory &amp; Worked Setup (<code className="font-mono-code">f5bbbf</code>).
        </MethodologyCallout>

        <Tabs
          activeTab={docTab}
          onChange={(id) => setDocTab(id as 'phase01' | 'env')}
          tabs={[
            { id: 'phase01', label: 'Phase 0 & Phase 1 Reproducible Setup (243ae8)' },
            { id: 'env', label: 'Tool Inventory, Worked Setup & Glossary (f5bbbf)' },
          ]}
        />

        {docTab === 'phase01' ? (
          <ExtractedDocViewer doc={EXTRACTED_DOCS.m02_phase01} docPrefix="m02-p01" editableCode />
        ) : (
          <div id="m02-inventory">
            <ExtractedDocViewer doc={EXTRACTED_DOCS.m02_env} docPrefix="m02-env" editableCode />
          </div>
        )}
      </section>
    </div>
  );
};
