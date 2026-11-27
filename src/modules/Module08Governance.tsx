import React, { useMemo, useState } from 'react';
import { Copy, Download, FolderLock, Plus, ShieldAlert, Trash2 } from 'lucide-react';
import { EXTRACTED_DOCS } from '../data/searchIndex';
import { useWorkspace } from '../state/WorkspaceContext';
import { downloadTextFile } from '../utils/export';
import { AssessmentQuiz } from '../components/common/AssessmentQuiz';
import { ExtractedDocViewer } from '../components/common/AstRenderer';
import { ChecklistPanel } from '../components/common/ChecklistPanel';
import { EvidenceStatusTag } from '../components/common/EvidenceStatusTag';
import { MethodologyCallout } from '../components/common/MethodologyCallout';

const RESP_MATRIX = [
  { stage: 'Topic exploration', ai: 'সম্ভাব্য বিষয় প্রস্তাব, concept mapping suggestion', human: 'বিষয় ও scope নির্বাচন', verify: 'Source-based rationale', doc: 'Selection rationale in protocol' },
  { stage: 'Literature discovery', ai: 'Search query ও candidate source প্রস্তাব', human: 'Database search & source verification', verify: 'Search coverage & DOI check', doc: 'Search log, source list' },
  { stage: 'Screening', ai: 'Candidate inclusion/exclusion rationale', human: 'চূড়ান্ত screening decision', verify: 'Source inspection against EC1–EC6', doc: 'Screening decision log' },
  { stage: 'Literature mapping', ai: 'Candidate themes ও relationships', human: 'Conceptual interpretation & approval', verify: 'Page-anchored support per theme', doc: 'Mapping worksheet' },
  { stage: 'Data extraction', ai: 'Candidate extraction fields', human: 'Extraction & accuracy audit', verify: 'Original PDF comparison', doc: 'Extraction matrix' },
  { stage: 'R analysis', ai: 'Code suggestion, debugging hints', human: 'Method selection, validation & execution', verify: 'Reproducibility & package versions', doc: 'renv.lock, R scripts' },
  { stage: 'Academic writing', ai: 'Drafting & language polishing', human: 'Argument, accuracy & attribution', verify: 'Every claim → verified source', doc: 'AI Use Log entry' },
  { stage: 'Final submission', ai: 'Formatting assistance', human: 'সম্পূর্ণ academic accountability', verify: 'Full manuscript audit', doc: 'Journal AI disclosure' },
];

const CITATION_SIM_STEPS = [
  {
    step: 1,
    q: 'AI generates a plausible citation: "Rahman, S. (2021). Patronage and Climate Aid in Khulna. Global Environmental Governance." Step 1: What should you do first?',
    options: [
      { id: 'a', text: 'Accept it because the journal name and author sound realistic' },
      { id: 'b', text: 'Verify against original Crossref / OpenAlex / publisher records before trusting anything' },
      { id: 'c', text: 'Keep the claim and only inspect the title' },
    ],
    correct: 'b',
    feedback: 'সঠিক! Plausible formatting never proves existence. Always locate the primary record independently.',
  },
  {
    step: 2,
    q: 'Step 2: You search Crossref by DOI, and no DOI exists. What next?',
    options: [
      { id: 'a', text: 'Delete immediately without searching author/title' },
      { id: 'b', text: 'Search author + title + journal volume/issue across Google Scholar, OpenAlex, and the publisher archive' },
      { id: 'c', text: 'Ask the same AI chatbot to confirm its own DOI' },
    ],
    correct: 'b',
    feedback: 'সঠিক! Never ask an AI to verify its own hallucinated citation; run multi-index metadata verification.',
  },
  {
    step: 3,
    q: 'Step 3: Multi-index searches confirm no such article exists anywhere. What is the mandatory action?',
    options: [
      { id: 'a', text: 'Remove both the fabricated citation and any claim depending on it, and log the failure' },
      { id: 'b', text: 'Keep the claim with softer phrasing ("Recent work suggests...")' },
    ],
    correct: 'a',
    feedback: 'সঠিক! Verification-এ ব্যর্থ citation এবং তার উপর নির্ভরশীল দাবি সম্পূর্ণ বাদ দিয়ে Audit Log-এ নথিভুক্ত করতে হবে।',
  },
];

const DATA_SAFETY_GUIDE = [
  { id: 'bibmeta', title: 'Public Bibliographic Metadata', risk: 'Low', notes: 'Generally low-risk; still verify OpenAlex/Crossref API terms and avoid bulk redistribution.' },
  { id: 'abstracts', title: 'Publicly Available Abstracts', risk: 'Medium', notes: 'Check publisher license & copyright terms before uploading bulk abstract collections to public AI tools.' },
  { id: 'pdfs', title: 'Copyrighted Full-Text PDFs', risk: 'High', notes: 'Do not upload institutional paywalled PDFs to non-approved third-party tools that train on user uploads.' },
  { id: 'unpub', title: 'Unpublished Manuscript / Preliminary Data', risk: 'High', notes: 'Risk of premature IP leakage; obtain co-author and funder clearance first.' },
  { id: 'personal', title: 'Personal or Identifiable Participant Data', risk: 'High', notes: 'Minimize identifiers and check IRB / GDPR / PDPA constraints; pseudonymized data can still re-identify.' },
  { id: 'confidential', title: 'Confidential Interviews / Field Notes', risk: 'Very High', notes: 'NEVER upload to public cloud AI. Use local/air-gapped or approved institutional enterprise workflows only.' },
];

const RBAC_FOLDERS = [
  { folder: '01_raw_searches/', owner: 'Lead Researcher', aiAccess: 'Read-Only (Never modify)', rule: 'Immutable original DB exports' },
  { folder: '02_screening/', owner: 'Review Team (Blind)', aiAccess: 'Draft candidate rationale only', rule: '100% human audit on exclusions' },
  { folder: '03_zotero_pdfs/', owner: 'Lead Researcher (.gitignore)', aiAccess: 'Local / Private Reader only', rule: 'Never commit copyrighted PDFs' },
  { folder: '04_ai_outputs/', owner: 'Researcher Audit Log', aiAccess: 'Provisional Quarantine', rule: 'Marked unverified until checked' },
  { folder: '05_extraction/', owner: 'Dual Coders', aiAccess: 'Assisted field suggestions', rule: 'Page anchor mandatory per row' },
  { folder: '06_r_scripts/', owner: 'Analyst / Code Reviewer', aiAccess: 'Code assistance + renv', rule: 'Verify all packages & tests' },
  { folder: '07_outputs/', owner: 'Corresponding Author', aiAccess: 'Human-approved manuscript only', rule: 'Includes AI Use Disclosure' },
];

const GOV_CHECKLIST = [
  { id: 'gov-1', label: 'Every AI-assisted step recorded in 04_ai_outputs/ AI Use Log with tool, version & date' },
  { id: 'gov-2', label: 'Zero AI citations accepted without independent DOI/CrossRef/publisher verification' },
  { id: 'gov-3', label: 'Confidential / IRB-restricted interview data never uploaded to public AI systems' },
  { id: 'gov-4', label: 'Copyrighted full-text PDF handling aligns with institutional license & copyright rules' },
  { id: 'gov-5', label: 'AI Use Disclosure statement drafted transparently according to target journal guidelines' },
  { id: 'gov-6', label: 'Authorship & final accountability strictly reserved for human researchers' },
];

export const Module08Governance: React.FC = () => {
  const { state, addAiLogEntry, deleteAiLogEntry, updateLabData } = useWorkspace();
  const [simAnswers, setSimAnswers] = useState<Record<number, string>>({});
  const [safetyCat, setSafetyCat] = useState('pdfs');
  const [selectedFolder, setSelectedFolder] = useState(RBAC_FOLDERS[0].folder);

  const [newAiEntry, setNewAiEntry] = useState({
    date: new Date().toISOString().slice(0, 10),
    stage: 'Stage 5 (Search)',
    tool: 'ChatGPT / Gemini',
    version: '2026',
    task: '',
    promptSummary: '',
    verification: '',
    approvedByHuman: false,
  });

  const disclosureText = useMemo(() => {
    const entries = state.labData.stage8AiLog;
    const lines = entries.map(
      (e, i) =>
        `${i + 1}. [${e.date}] ${e.stage} — Tool: ${e.tool} (${e.version}). Task: ${e.task}. Verification: ${e.verification}. Human approval: ${e.approvedByHuman ? 'Approved' : 'Pending'}.`,
    );
    return `AI USE DISCLOSURE STATEMENT (DRAFT FOR MANUSCRIPT METHODS)\nDuring the preparation of this systematic review, generative AI tools were used strictly as bounded methodological and editorial aids under human oversight (zero unverified citations or autonomous screening exclusions accepted):\n\n${lines.join('\n')}\n\nThe human authors verified all primary sources, screening decisions, extraction anchors, R code outputs, and manuscript interpretations and take full scholarly responsibility.`;
  }, [state.labData.stage8AiLog]);

  const safetyItem = DATA_SAFETY_GUIDE.find((d) => d.id === safetyCat) || DATA_SAFETY_GUIDE[0];
  const folderItem = RBAC_FOLDERS.find((f) => f.folder === selectedFolder) || RBAC_FOLDERS[0];

  return (
    <div className="space-y-8">
      {/* 1. RESPONSIBILITY MATRIX & AI USE DISCLOSURE LOG */}
      <section
        id="m08-matrix-log"
        className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
      >
        <div className="mb-4 border-b border-[var(--border-subtle)] pb-3">
          <span className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
            Accountability &amp; Provenance · Stage 8
          </span>
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            Human–AI Responsibility Matrix &amp; Editable AI Use Disclosure Log
          </h2>
        </div>

        <div className="mb-6 overflow-x-auto rounded-lg border border-[var(--border-subtle)]">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--bg-subtle)] text-[var(--text-primary)]">
              <tr>
                <th className="px-3 py-2">SLR Stage</th>
                <th className="px-3 py-2">Permitted AI Assistance</th>
                <th className="px-3 py-2">Mandatory Human Responsibility</th>
                <th className="px-3 py-2">Verification Standard</th>
                <th className="px-3 py-2">Audit Artifact</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {RESP_MATRIX.map((r) => (
                <tr key={r.stage}>
                  <td className="px-3 py-2 font-bold text-[var(--text-primary)]">{r.stage}</td>
                  <td className="px-3 py-2 text-[var(--text-secondary)]">{r.ai}</td>
                  <td className="px-3 py-2 font-semibold text-[var(--accent-teal)]">{r.human}</td>
                  <td className="px-3 py-2">{r.verify}</td>
                  <td className="font-mono-code px-3 py-2 text-[11px]">{r.doc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* AI Use Log */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[var(--text-primary)]">
              Manuscript AI Use Disclosure Log
            </h3>
            <button
              type="button"
              onClick={() =>
                downloadTextFile(
                  'ai_use_disclosure_statement.txt',
                  disclosureText,
                  'text/plain;charset=utf-8',
                )
              }
              className="inline-flex items-center gap-1.5 rounded bg-[var(--accent-teal)] px-3 py-1.5 text-xs font-bold text-white"
            >
              <Download className="h-3.5 w-3.5" /> Export Disclosure Statement (.txt)
            </button>
          </div>

          <div className="space-y-2">
            {state.labData.stage8AiLog.map((entry) => (
              <div
                key={entry.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-code font-bold">{entry.date}</span>
                    <span className="font-bold text-[var(--accent-teal)]">{entry.stage}</span>
                    <span>
                      ({entry.tool} {entry.version})
                    </span>
                  </div>
                  <p className="mt-0.5 text-[var(--text-primary)]">
                    <strong>Task:</strong> {entry.task} · <strong>Check:</strong>{' '}
                    {entry.verification}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      updateLabData((prev) => ({
                        ...prev,
                        stage8AiLog: prev.stage8AiLog.map((x) =>
                          x.id === entry.id
                            ? { ...x, approvedByHuman: !x.approvedByHuman }
                            : x,
                        ),
                      }))
                    }
                  >
                    <EvidenceStatusTag
                      status={entry.approvedByHuman ? 'human-approved' : 'ai-generated'}
                      customLabel={entry.approvedByHuman ? 'Human Approved' : 'Pending Approval'}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteAiLogEntry(entry.id)}
                    aria-label="Delete AI log entry"
                    className="text-[var(--status-error)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="grid gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs md:grid-cols-6">
            <input
              type="date"
              value={newAiEntry.date}
              onChange={(e) => setNewAiEntry((p) => ({ ...p, date: e.target.value }))}
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5"
            />
            <input
              type="text"
              placeholder="Stage"
              value={newAiEntry.stage}
              onChange={(e) => setNewAiEntry((p) => ({ ...p, stage: e.target.value }))}
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5"
            />
            <input
              type="text"
              placeholder="Tool & Model"
              value={newAiEntry.tool}
              onChange={(e) => setNewAiEntry((p) => ({ ...p, tool: e.target.value }))}
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5"
            />
            <input
              type="text"
              placeholder="Task description"
              value={newAiEntry.task}
              onChange={(e) => setNewAiEntry((p) => ({ ...p, task: e.target.value }))}
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5"
            />
            <input
              type="text"
              placeholder="Human verification method"
              value={newAiEntry.verification}
              onChange={(e) => setNewAiEntry((p) => ({ ...p, verification: e.target.value }))}
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5"
            />
            <button
              type="button"
              onClick={() => {
                if (!newAiEntry.task.trim()) return;
                addAiLogEntry(newAiEntry);
                setNewAiEntry((p) => ({ ...p, task: '', verification: '' }));
              }}
              className="inline-flex items-center justify-center gap-1 rounded bg-[var(--accent-teal)] px-3 py-1.5 font-bold text-white"
            >
              <Plus className="h-3.5 w-3.5" /> Add Log
            </button>
          </div>
        </div>
      </section>

      {/* 2. CITATION SIMULATOR + DATA SAFETY + RBAC FOLDERS */}
      <section
        id="m08-simulators"
        className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
      >
        <div className="mb-4 border-b border-[var(--border-subtle)] pb-3">
          <span className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
            Verification &amp; Data Ethics Simulators
          </span>
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            3-Step Citation Verification Simulator, Data Privacy Guide &amp; Folder RBAC
          </h2>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Citation Simulator */}
          <div className="space-y-3">
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[var(--text-primary)]">
              Citation Verification Drill
            </h3>
            {CITATION_SIM_STEPS.map((st) => {
              const chosen = simAnswers[st.step];
              return (
                <div
                  key={st.step}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 text-xs"
                >
                  <p className="mb-2 font-semibold text-[var(--text-primary)]">{st.q}</p>
                  <div className="space-y-1.5">
                    {st.options.map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => setSimAnswers((p) => ({ ...p, [st.step]: o.id }))}
                        className={`block w-full rounded border px-2.5 py-1.5 text-left ${
                          chosen === o.id
                            ? 'border-[var(--accent-teal)] bg-[var(--accent-teal)] text-white'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                        }`}
                      >
                        {o.text}
                      </button>
                    ))}
                  </div>
                  {chosen && (
                    <div
                      className={`mt-2 rounded border p-2 ${
                        chosen === st.correct
                          ? 'border-[var(--status-success)]/40 bg-[var(--status-success)]/10 text-[var(--status-success)]'
                          : 'border-[var(--status-error)]/40 bg-[var(--status-error)]/10 text-[var(--status-error)]'
                      }`}
                    >
                      {chosen === st.correct
                        ? st.feedback
                        : 'পুনরায় চিন্তা করুন — প্রমাণ যাচাই না করে কোনো AI citation-কে গ্রহণ করা যাবে না।'}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Data Privacy + Folder RBAC */}
          <div className="space-y-5">
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-xs">
              <h3 className="mb-2 text-sm font-bold text-[var(--text-primary)]">
                Data Safety &amp; Privacy Decision Matrix (Not Legal Advice)
              </h3>
              <div className="mb-3 flex flex-wrap gap-1.5">
                {DATA_SAFETY_GUIDE.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setSafetyCat(d.id)}
                    className={`rounded border px-2 py-1 font-semibold ${
                      safetyCat === d.id
                        ? 'border-[var(--accent-teal)] bg-[var(--accent-teal)] text-white'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                    }`}
                  >
                    {d.title}
                  </button>
                ))}
              </div>
              <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
                <div className="mb-1 flex items-center justify-between">
                  <strong className="text-sm text-[var(--text-primary)]">{safetyItem.title}</strong>
                  <span className="font-mono-code font-bold text-[var(--status-error)]">
                    Risk: {safetyItem.risk}
                  </span>
                </div>
                <p className="leading-relaxed text-[var(--text-secondary)]">{safetyItem.notes}</p>
              </div>
            </div>

            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-xs">
              <h3 className="mb-2 flex items-center gap-1.5 text-sm font-bold text-[var(--text-primary)]">
                <FolderLock className="h-4 w-4 text-[var(--accent-teal)]" />
                <span>Folder Boundary &amp; RBAC Policy Inspector</span>
              </h3>
              <div className="mb-2 flex flex-wrap gap-1.5">
                {RBAC_FOLDERS.map((f) => (
                  <button
                    key={f.folder}
                    type="button"
                    onClick={() => setSelectedFolder(f.folder)}
                    className={`font-mono-code rounded border px-2 py-1 text-[11px] font-semibold ${
                      selectedFolder === f.folder
                        ? 'border-[var(--bg-navy)] bg-[var(--bg-navy)] text-white'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                    }`}
                  >
                    {f.folder}
                  </button>
                ))}
              </div>
              <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
                <div className="font-mono-code font-bold text-[var(--accent-teal)]">
                  {folderItem.folder}
                </div>
                <div className="mt-1">
                  <strong>Owner:</strong> {folderItem.owner} · <strong>AI Boundary:</strong>{' '}
                  {folderItem.aiAccess}
                </div>
                <div className="mt-1 text-[var(--text-secondary)]">
                  <strong>Rule:</strong> {folderItem.rule}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. CHECKLIST & VERBATIM DOC */}
      <section id="m08-checklist">
        <ChecklistPanel
          checklistId="m08-governance-checklist"
          title="Research Integrity & Governance Readiness Checklist"
          items={GOV_CHECKLIST}
        />
      </section>

      <section id="m08-verbatim" className="space-y-4">
        <MethodologyCallout variant="info" title="Module 08 Full Governance Source Reference (28828f)">
          Full bilingual reference on AI ethics, authorship rules, copyright, bias auditing, and governance safeguards.
        </MethodologyCallout>
        <ExtractedDocViewer doc={EXTRACTED_DOCS.m08_governance} docPrefix="m08" />
      </section>
    </div>
  );
};
