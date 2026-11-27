import React, { useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Download,
  FileText,
  FolderPlus,
  Layers,
  Lock,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
  Trash2,
  Unlock,
} from 'lucide-react';
import { useRilEcosystem } from '../state/RilEcosystemContext';
import { useWorkspace } from '../state/WorkspaceContext';
import { extractLocalNonCopyrightedPdf } from '../utils/pdfParser';
import {
  buildVerifiedLocalRunnerBundle,
  parseBibtex,
  parseCslJson,
  parseRis,
} from '../utils/interoperability';
import { downloadTextFile } from '../utils/export';
import { downloadZipArchive } from '../utils/zipArchive';
import type { SeedSourceRecord } from '../types/governance';

export const ResearchPlannerView: React.FC = () => {
  const { navigateTo } = useWorkspace();
  const {
    projects,
    activeProject,
    selectProject,
    createProject,
    rawThoughts,
    addRawThought,
    seedSources,
    addSeedSources,
    updateSeedScreeningState,
    deleteSeedSource,
    draftPlan,
    setDraftPlan,
    saveDraftPlan,
    planVersions,
    activeLockedPlan,
    lockCurrentPlanSnapshot,
    gateDecisions,
    upsertGateDecision,
    canReleaseRunnerScripts,
    updateSettings,
    patchUpdateSettings,
    toggleAiOffline,
    requestAiExecution,
    aiLastError,
    runScholarlyAdapterSearch,
    authUser,
    syncStatus,
    serverError,
    pendingSyncOperations,
    retryPendingSync,
    serverQuota,
  } = useRilEcosystem();

  const [newProjTitle, setNewProjTitle] = useState('');
  const [newProjDomain, setNewProjDomain] = useState('');
  const [thoughtInput, setThoughtInput] = useState('');
  const [thoughtTags, setThoughtTags] = useState('methodology, empirical');
  const [amendReason, setAmendReason] = useState('');
  const [lockMessage, setLockMessage] = useState<string | null>(null);

  const [scholarlyAdapter, setScholarlyAdapter] = useState<
    'openalex' | 'crossref' | 'doaj' | 'pubmed'
  >('openalex');
  const [scholarlyQuery, setScholarlyQuery] = useState('');
  const [scholarlyBusy, setScholarlyBusy] = useState(false);
  const [scholarlyMsg, setScholarlyMsg] = useState<string | null>(null);

  const [pdfRightsConfirmed, setPdfRightsConfirmed] = useState(false);
  const [fileImportMsg, setFileImportMsg] = useState<string | null>(null);

  const [aiResultBox, setAiResultBox] = useState<{
    title: string;
    model: string;
    outputText: string;
    toolTrace: { tool: string; summary: string }[];
    groundingSources: { title: string; url: string }[];
  } | null>(null);

  const [ethicsReviewer, setEthicsReviewer] = useState('Lead Researcher');
  const [ethicsRationale, setEthicsRationale] = useState(
    'Open scholarly metadata only; Class 3 participant records excluded from browser workspace.',
  );
  const [methodReviewer, setMethodReviewer] = useState('Methodology Reviewer');
  const [methodRationale, setMethodRationale] = useState(
    'Six-stage funnel validated with Track A / Track B separation and EC1–EC4 rules.',
  );

  const [bundleOutput, setBundleOutput] = useState<{
    files: { relativePath: string; content: string }[];
    sha256Manifest: string;
  } | null>(null);

  const projectThoughts = rawThoughts.filter((t) => t.projectId === activeProject?.id);
  const projectSeeds = seedSources.filter((s) => s.projectId === activeProject?.id);
  const projectVersions = planVersions.filter((v) => v.projectId === activeProject?.id);
  const ethicsGate = gateDecisions.find(
    (g) => g.projectId === activeProject?.id && g.gateCategory === 'Ethics & IRB Compliance',
  );
  const methodGate = gateDecisions.find(
    (g) => g.projectId === activeProject?.id && g.gateCategory === 'Methodology & Theory Fit',
  );

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileImportMsg(null);
    const lower = file.name.toLowerCase();

    try {
      if (lower.endsWith('.pdf')) {
        const res = await extractLocalNonCopyrightedPdf(file, pdfRightsConfirmed);
        if (!res.ok) {
          setFileImportMsg(res.error || 'PDF extraction blocked.');
          return;
        }
        await addSeedSources([
          {
            sourceType: 'user',
            verificationStatus: 'Unverified',
            storageClass: 'Class 2 — Personal Workspace',
            title: file.name.replace(/\.pdf$/i, ''),
            authors: [],
            abstractOrExcerpt: res.text.slice(0, 1200),
            sourceOrigin: 'pdf-local',
            parsingFlags: res.truncated ? ['truncated-45k', `pages:${res.pageCount}`] : [],
            screeningState: 'unscreened',
          },
        ]);
        setFileImportMsg(
          `Extracted ${res.pageCount} pages locally from "${file.name}" (${res.text.length} chars, never auto-uploaded).`,
        );
        return;
      }

      const rawText = await file.text();
      let parsed: Omit<
        SeedSourceRecord,
        'id' | 'createdAt' | 'updatedAt' | 'recordVersion' | 'projectId' | 'ownerId'
      >[] = [];
      if (lower.endsWith('.bib')) parsed = parseBibtex(rawText);
      else if (lower.endsWith('.ris')) parsed = parseRis(rawText);
      else if (lower.endsWith('.json')) parsed = parseCslJson(rawText);
      else {
        parsed = [
          {
            sourceType: 'user',
            verificationStatus: 'Unverified',
            storageClass: 'Class 2 — Personal Workspace',
            title: file.name,
            authors: [],
            abstractOrExcerpt: rawText.slice(0, 1500),
            sourceOrigin: 'txt-md',
            parsingFlags: [],
            screeningState: 'unscreened',
          },
        ];
      }
      const added = await addSeedSources(parsed);
      setFileImportMsg(`Imported ${added} seed records locally from ${file.name}.`);
    } catch (err) {
      setFileImportMsg(err instanceof Error ? err.message : 'Unable to parse uploaded file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleScholarlySearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scholarlyQuery.trim()) return;
    setScholarlyBusy(true);
    setScholarlyMsg(null);
    const res = await runScholarlyAdapterSearch(scholarlyAdapter, scholarlyQuery.trim(), 6);
    if (!res.ok) {
      setScholarlyMsg(`Adapter error: ${res.error}`);
    } else if (res.items.length === 0) {
      setScholarlyMsg(`No records returned from ${scholarlyAdapter}.`);
    } else {
      const n = await addSeedSources(res.items);
      setScholarlyMsg(`Imported ${n} normalized scholarly records from ${scholarlyAdapter}.`);
    }
    setScholarlyBusy(false);
  };

  const handleAiDraftPlan = () => {
    const contextParts = [
      `Project: ${activeProject?.title || 'Untitled'} (${activeProject?.domain || ''})`,
      `Raw Thoughts:\n${projectThoughts.slice(0, 5).map((t) => `- ${t.text}`).join('\n') || '(none)'}`,
      `Seed Literature (${projectSeeds.length} items):\n${projectSeeds
        .slice(0, 6)
        .map((s) => `- ${s.title} (${s.year || 'n.d.'}) DOI:${s.doi || 'none'}`)
        .join('\n')}`,
      `Current Stage 1: ${draftPlan.stage1SubjectArea.disciplineMap}`,
      `Current Stage 4 Question: ${draftPlan.stage4ProblemIdentification.mainQuestion}`,
      `Active Stage 5 Track: ${draftPlan.stage5Configuration.activeTrack}`,
    ].join('\n\n');

    requestAiExecution({
      taskClass: 'A',
      title: 'Generate Provisional Six-Stage Research Plan Draft',
      promptText:
        'Using the raw thoughts and verified seed literature below, propose a structured Six-Stage Conceptual Funnel draft (Stage 1 Subject Area -> Stage 2 Research Area -> Stage 3 Problem Area -> Stage 4 Problem Identification with framework & EC1-EC4 -> Stage 5 separated Track A vs Track B -> Stage 6 Literature Mapping themes). Invoke record_methodology_check and mark all suggestions as PROVISIONAL.',
      contextSummary: contextParts,
      enableGrounding: false,
      estimatedChars: contextParts.length + 420,
      onSuccess: (res) => {
        setAiResultBox({ title: 'Provisional Six-Stage Plan Draft', ...res });
      },
    });
  };

  const handleDevilsAdvocate = () => {
    const contextParts = JSON.stringify(draftPlan, null, 2).slice(0, 8000);
    requestAiExecution({
      taskClass: 'B',
      title: "Devil's Advocate Methodological Critique",
      promptText:
        'Perform an adversarial methodological critique of this Six-Stage Plan. Identify scope overreach, missing exclusion boundaries, conflation of Track A empirical design with Track B review configuration, or unverified gap claims. Invoke record_methodology_check.',
      contextSummary: contextParts,
      enableGrounding: true,
      estimatedChars: contextParts.length + 320,
      onSuccess: (res) => {
        setAiResultBox({ title: "Devil's Advocate Critique", ...res });
      },
    });
  };

  const handleGenerateBundle = async () => {
    if (!activeProject || !activeLockedPlan || !canReleaseRunnerScripts.allowed) return;
    const bundle = await buildVerifiedLocalRunnerBundle(activeProject, activeLockedPlan);
    setBundleOutput(bundle);
  };

  return (
    <div className="space-y-6">
      {/* HEADER + AI BUDGET GUARD BAR */}
      <section className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <div className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
              Cycle A · Human-Governed Research Workbench
            </div>
            <h1 className="font-display mt-1 text-2xl font-bold text-[var(--text-primary)]">
              Research Planner, Six-Stage Funnel &amp; Prerequisite Pause Gates
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Transform raw ideas and verified seed sources into an immutable, checksum-locked Six-Stage research protocol and verified local R/Quarto runner bundle.
            </p>
            <div className="mt-2.5">
              <button
                type="button"
                onClick={() => navigateTo('hllr')}
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--accent-teal)]/50 bg-[var(--bg-canvas)] px-2.5 py-1 text-xs font-semibold text-[var(--accent-teal)] hover:bg-[var(--accent-teal-soft)]/40"
              >
                <Layers className="h-3.5 w-3.5" />
                <span>Open 9-Layer HLLR-AI Studio &amp; Execution Labs</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs">
            <span
              className={`font-mono-code rounded px-2 py-0.5 text-[11px] font-bold ${
                syncStatus === 'authenticated-synced'
                  ? 'bg-[var(--status-success-soft)] text-[var(--status-success)]'
                  : syncStatus === 'sync-error'
                  ? 'bg-[var(--status-error-soft)] text-[var(--status-error)]'
                  : 'bg-[var(--accent-amber-soft)] text-[var(--accent-amber-ink)]'
              }`}
            >
              {syncStatus === 'sync-error'
                ? `Sync Error · ${authUser?.email || 'Server'}`
                : authUser
                ? `SQLite Synced · ${authUser.email}`
                : 'Guest Mode · Local IndexedDB'}
            </span>
            <span className="font-mono-code font-semibold text-[var(--text-primary)] tabular-nums">
              AI Quota:{' '}
              {authUser && serverQuota
                ? `${serverQuota.dailyCallsUsed}/${serverQuota.dailyCallLimit} (Server)`
                : `${updateSettings.dailyAiCallsUsed}/${updateSettings.dailyAiCallLimit} today`}
            </span>
            <label className="flex items-center gap-1 text-[var(--text-secondary)]">
              <span>Cap:</span>
              <input
                type="number"
                min={1}
                max={200}
                aria-label="Daily AI call limit"
                value={
                  authUser && serverQuota
                    ? serverQuota.dailyCallLimit
                    : updateSettings.dailyAiCallLimit
                }
                disabled={Boolean(authUser)}
                title={
                  authUser
                    ? 'Server AI quota is enforced by SQLite admin settings.'
                    : 'Local AI call cap'
                }
                onChange={(e) =>
                  void patchUpdateSettings({
                    dailyAiCallLimit: Math.max(1, Number(e.target.value) || 1),
                  })
                }
                className="font-mono-code w-14 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-center text-xs text-[var(--text-primary)] disabled:opacity-60"
              />
            </label>
            <button
              type="button"
              onClick={() => void toggleAiOffline()}
              className={`rounded-md px-2.5 py-1 text-[11px] font-bold ${
                updateSettings.aiOfflineDisabled
                  ? 'bg-[var(--status-error-soft)] text-[var(--status-error)] border border-[var(--status-error)]/40'
                  : 'bg-[var(--status-success-soft)] text-[var(--status-success)] border border-[var(--status-success)]/40'
              }`}
            >
              {updateSettings.aiOfflineDisabled ? 'AI Disabled (Offline)' : 'AI Enabled (Consent Gated)'}
            </button>
          </div>
        </div>

        {/* PROJECT SWITCHER & CREATE */}
        <div className="mt-4 grid gap-3 md:grid-cols-12">
          <div className="md:col-span-5">
            <label className="mb-1 block text-xs font-bold text-[var(--text-primary)]">
              Active Research Project
            </label>
            <select
              value={activeProject?.id || ''}
              onChange={(e) => void selectProject(e.target.value)}
              className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-primary)]"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} · [{p.status.toUpperCase()}]
                </option>
              ))}
            </select>
            {activeProject ? (
              <div className="font-mono-code mt-1.5 text-[11px] text-[var(--text-muted)]">
                Pinned Canon v{activeProject.pinnedCanonVersion} · Locked Snapshots:{' '}
                {activeProject.lockedSnapshotCount}
              </div>
            ) : null}
          </div>

          <div className="flex flex-wrap items-end gap-2 md:col-span-7">
            <div className="min-w-[180px] flex-1">
              <label className="mb-1 block text-xs font-bold text-[var(--text-primary)]">
                New Study Title
              </label>
              <input
                type="text"
                value={newProjTitle}
                onChange={(e) => setNewProjTitle(e.target.value)}
                placeholder="e.g., Algorithmic Fairness in Public Health Triage"
                className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)]"
              />
            </div>
            <div className="min-w-[150px] flex-1">
              <label className="mb-1 block text-xs font-bold text-[var(--text-primary)]">
                Domain
              </label>
              <input
                type="text"
                value={newProjDomain}
                onChange={(e) => setNewProjDomain(e.target.value)}
                placeholder="Health Policy"
                className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)]"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                if (!newProjTitle.trim()) return;
                void createProject(newProjTitle, newProjDomain || 'Systematic Review').then((r) => {
                  if (r.ok) {
                    setNewProjTitle('');
                    setNewProjDomain('');
                    setLockMessage(null);
                  } else {
                    setLockMessage(r.error || 'Failed to create project.');
                  }
                });
              }}
              className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent-teal)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-teal-hover)]"
            >
              <FolderPlus className="h-3.5 w-3.5" />
              <span>Create Study</span>
            </button>
          </div>
        </div>

        {syncStatus === 'sync-error' || serverError ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--status-error)]/40 bg-[var(--status-error-soft)] p-3 text-xs text-[var(--status-error)]">
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                <strong>Sync Error:</strong> {serverError || 'Unable to sync with server.'}{' '}
                {pendingSyncOperations.length > 0
                  ? `(${pendingSyncOperations.length} pending item(s) queued safely; Guest IndexedDB untouched.)`
                  : null}
              </span>
            </div>
            <button
              type="button"
              onClick={() =>
                void retryPendingSync().then((r) =>
                  setLockMessage(
                    r.ok
                      ? `Retried and synced ${r.syncedCount} pending operation(s) to SQLite.`
                      : r.error || 'Sync retry failed.',
                  ),
                )
              }
              className="rounded bg-[var(--status-error)] px-2.5 py-1 text-[11px] font-bold text-white"
            >
              Retry Sync
            </button>
          </div>
        ) : null}

        {aiLastError ? (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-[var(--status-error)]/40 bg-[var(--status-error-soft)] p-3 text-xs text-[var(--status-error)]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{aiLastError}</span>
          </div>
        ) : null}
      </section>

      {/* INTAKE: RAW THOUGHTS + SEED SOURCES */}
      <section className="grid gap-6 lg:grid-cols-2">
        {/* Raw Thoughts */}
        <div className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
            1. Raw Thought &amp; Puzzle Capture
          </h2>
          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
            Record unstructured hunches, tension observations, or fieldwork puzzles locally (Class 2).
          </p>
          <textarea
            rows={3}
            value={thoughtInput}
            onChange={(e) => setThoughtInput(e.target.value)}
            placeholder="Describe an unexplained phenomenon, theoretical puzzle, or conceptual contradiction..."
            className="mt-3 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 text-xs text-[var(--text-primary)]"
          />
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={thoughtTags}
              onChange={(e) => setThoughtTags(e.target.value)}
              placeholder="Comma-separated tags"
              className="flex-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
            />
            <button
              type="button"
              onClick={() => {
                if (!thoughtInput.trim()) return;
                void addRawThought(
                  thoughtInput,
                  thoughtTags
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                );
                setThoughtInput('');
              }}
              className="inline-flex items-center gap-1 rounded-md bg-[var(--accent-teal)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-teal-hover)]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Save Thought</span>
            </button>
          </div>
          <ul className="mt-3 max-h-44 space-y-1.5 overflow-y-auto">
            {projectThoughts.length === 0 ? (
              <li className="text-xs text-[var(--text-muted)]">No raw thoughts saved for this project yet.</li>
            ) : (
              projectThoughts.map((th) => (
                <li
                  key={th.id}
                  className="rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5 text-xs"
                >
                  <div className="text-[var(--text-primary)]">{th.text}</div>
                  <div className="font-mono-code mt-1 text-[10px] text-[var(--text-muted)]">
                    {th.tags.join(' · ')} · {new Date(th.createdAt).toLocaleDateString()}
                  </div>
                </li>
              ))
            )}
          </ul>
        </div>

        {/* Seed Literature */}
        <div className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
            2. Seed Literature Intake (File, Non-Copyrighted PDF &amp; Live API)
          </h2>
          <form onSubmit={handleScholarlySearch} className="mt-2.5 flex flex-wrap gap-2">
            <select
              value={scholarlyAdapter}
              onChange={(e) =>
                setScholarlyAdapter(e.target.value as 'openalex' | 'crossref' | 'doaj' | 'pubmed')
              }
              aria-label="Scholarly search adapter"
              className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
            >
              <option value="openalex">OpenAlex</option>
              <option value="crossref">Crossref</option>
              <option value="doaj">DOAJ</option>
              <option value="pubmed">PubMed</option>
            </select>
            <input
              type="text"
              value={scholarlyQuery}
              onChange={(e) => setScholarlyQuery(e.target.value)}
              placeholder="Search live literature (e.g., climate displacement Bangladesh)"
              className="min-w-[170px] flex-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
            />
            <button
              type="submit"
              disabled={scholarlyBusy}
              className="inline-flex items-center gap-1 rounded-md border border-[var(--accent-teal)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-teal)] hover:bg-[var(--accent-teal-soft)]"
            >
              <Search className="h-3.5 w-3.5" />
              <span>{scholarlyBusy ? 'Fetching...' : 'Fetch Seeds'}</span>
            </button>
          </form>
          {scholarlyMsg ? (
            <div className="mt-2 text-[11px] font-semibold text-[var(--accent-teal)]">
              {scholarlyMsg}
            </div>
          ) : null}

          <div className="mt-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs">
            <label className="mb-2 flex items-start gap-2 text-[11px] text-[var(--text-secondary)]">
              <input
                type="checkbox"
                checked={pdfRightsConfirmed}
                onChange={(e) => setPdfRightsConfirmed(e.target.checked)}
                className="mt-0.5"
              />
              <span>
                For PDF uploads: I confirm this file is open-access, public domain, or locally authorized (parsed locally in browser via pdfjs-dist; never published).
              </span>
            </label>
            <input
              type="file"
              accept=".bib,.ris,.json,.txt,.md,.pdf"
              onChange={(e) => void handleFileUpload(e)}
              className="block w-full text-xs text-[var(--text-secondary)] file:mr-3 file:rounded file:border-0 file:bg-[var(--accent-teal)] file:px-3 file:py-1 file:text-xs file:font-semibold file:text-white"
            />
            {fileImportMsg ? (
              <div className="mt-1.5 text-[11px] font-medium text-[var(--text-primary)]">
                {fileImportMsg}
              </div>
            ) : null}
          </div>

          <div className="mt-3 max-h-44 space-y-1.5 overflow-y-auto">
            {projectSeeds.length === 0 ? (
              <div className="text-xs text-[var(--text-muted)]">
                No seed literature loaded yet.
              </div>
            ) : (
              projectSeeds.map((seed) => (
                <div
                  key={seed.id}
                  className="flex items-start justify-between gap-2 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold text-[var(--text-primary)]">
                      {seed.title}
                    </div>
                    <div className="font-mono-code text-[10px] text-[var(--text-muted)]">
                      {seed.sourceOrigin} · {seed.year || 'n.d.'} ·{' '}
                      {seed.doi ? `DOI:${seed.doi}` : 'No DOI'} · {seed.verificationStatus}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <select
                      aria-label={`Screening decision for ${seed.title}`}
                      value={seed.screeningState}
                      onChange={(e) =>
                        void updateSeedScreeningState(
                          seed.id,
                          e.target.value as SeedSourceRecord['screeningState'],
                        )
                      }
                      className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[10px] font-semibold"
                    >
                      <option value="unscreened">Unscreened</option>
                      <option value="included">Include</option>
                      <option value="excluded">Exclude</option>
                      <option value="uncertain">Uncertain</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => void deleteSeedSource(seed.id)}
                      aria-label={`Delete seed ${seed.title}`}
                      className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--status-error)]"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* AI ASSISTANCE + GLASS-BOX TOOL TRACE */}
      <section className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
              3. Provisional AI Reasoning &amp; Glass-Box Tool Trace
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Every call displays a mandatory Pre-Flight Payload Preview first. Outputs remain provisional until human-locked.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleAiDraftPlan}
              className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent-teal)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-teal-hover)]"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>AI: Draft 6-Stage Plan</span>
            </button>
            <button
              type="button"
              onClick={handleDevilsAdvocate}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--accent-amber)] bg-[var(--accent-amber-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-amber-ink)]"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              <span>AI: Devil&apos;s Advocate Critique</span>
            </button>
          </div>
        </div>

        {aiResultBox ? (
          <div className="mt-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-xs">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2">
              <strong className="font-display text-sm text-[var(--text-primary)]">
                {aiResultBox.title} (PROVISIONAL)
              </strong>
              <span className="font-mono-code text-[11px] text-[var(--accent-teal)]">
                Model: {aiResultBox.model}
              </span>
            </div>
            <div className="whitespace-pre-wrap leading-relaxed text-[var(--text-primary)]">
              {aiResultBox.outputText}
            </div>
            {aiResultBox.toolTrace.length > 0 ? (
              <div className="mt-3 border-t border-[var(--border-subtle)] pt-2">
                <div className="font-mono-code mb-1 text-[10px] font-bold uppercase text-[var(--accent-teal)]">
                  Glass-Box Tool Call Trace ({aiResultBox.toolTrace.length})
                </div>
                {aiResultBox.toolTrace.map((t, idx) => (
                  <div
                    key={idx}
                    className="font-mono-code mb-1 rounded bg-[var(--bg-code)] px-2.5 py-1.5 text-[11px] text-[#DCE7F2]"
                  >
                    <strong>{t.tool}:</strong> {t.summary}
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
      </section>

      {/* SIX-STAGE CONCEPTUAL FUNNEL WORKSPACE */}
      <section className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
          <div>
            <span className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
              Six-Stage Conceptual Funnel Builder
            </span>
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
              Stages 1–6 Protocol Design (Track A &amp; Track B Separated)
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              void saveDraftPlan().then((res) => {
                if (!res.ok) {
                  setLockMessage(res.error || 'Failed to save draft to server.');
                  return;
                }
                setLockMessage(
                  authUser
                    ? 'Draft saved to persistent SQLite server.'
                    : 'Draft saved locally to IndexedDB.',
                );
              });
            }}
            className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-teal)]"
          >
            Save Draft
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {/* Stage 1 */}
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
            <div className="font-mono-code text-xs font-bold text-[var(--accent-teal)]">
              STAGE 01 · SUBJECT AREA
            </div>
            <label className="mt-2 block text-xs font-semibold text-[var(--text-primary)]">
              Discipline &amp; Conceptual Map
            </label>
            <textarea
              rows={2}
              value={draftPlan.stage1SubjectArea.disciplineMap}
              onChange={(e) =>
                setDraftPlan((p) => ({
                  ...p,
                  stage1SubjectArea: { ...p.stage1SubjectArea, disciplineMap: e.target.value },
                }))
              }
              placeholder="e.g., Political ecology, disaster governance, climate adaptation..."
              className="mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 text-xs"
            />
          </div>

          {/* Stage 2 */}
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
            <div className="font-mono-code text-xs font-bold text-[var(--accent-teal)]">
              STAGE 02 · RESEARCH AREA
            </div>
            <label className="mt-2 block text-xs font-semibold text-[var(--text-primary)]">
              Bounded Scope &amp; Timeframe
            </label>
            <input
              type="text"
              value={draftPlan.stage2ResearchArea.scopeBoundaries}
              onChange={(e) =>
                setDraftPlan((p) => ({
                  ...p,
                  stage2ResearchArea: { ...p.stage2ResearchArea, scopeBoundaries: e.target.value },
                }))
              }
              placeholder="Geographic, institutional, and temporal boundary..."
              className="mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs"
            />
          </div>

          {/* Stage 3 */}
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
            <div className="font-mono-code text-xs font-bold text-[var(--accent-teal)]">
              STAGE 03 · PROBLEM AREA
            </div>
            <label className="mt-2 block text-xs font-semibold text-[var(--text-primary)]">
              Analytical Puzzle / Tension
            </label>
            <textarea
              rows={2}
              value={draftPlan.stage3ProblemArea.theoreticalPuzzle}
              onChange={(e) =>
                setDraftPlan((p) => ({
                  ...p,
                  stage3ProblemArea: { ...p.stage3ProblemArea, theoreticalPuzzle: e.target.value },
                }))
              }
              placeholder="Why does existing theory or evidence diverge on this outcome?"
              className="mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 text-xs"
            />
          </div>

          {/* Stage 4 */}
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
            <div className="font-mono-code text-xs font-bold text-[var(--accent-teal)]">
              STAGE 04 · PROBLEM IDENTIFICATION
            </div>
            <div className="mt-2 flex gap-2">
              <select
                value={draftPlan.stage4ProblemIdentification.questionFramework}
                onChange={(e) =>
                  setDraftPlan((p) => ({
                    ...p,
                    stage4ProblemIdentification: {
                      ...p.stage4ProblemIdentification,
                      questionFramework: e.target.value as 'PICO' | 'PCC' | 'SPIDER' | 'PEO',
                    },
                  }))
                }
                aria-label="Question formulation framework"
                className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-xs font-bold"
              >
                <option value="PCC">PCC</option>
                <option value="PICO">PICO</option>
                <option value="SPIDER">SPIDER</option>
                <option value="PEO">PEO</option>
              </select>
              <input
                type="text"
                value={draftPlan.stage4ProblemIdentification.mainQuestion}
                onChange={(e) =>
                  setDraftPlan((p) => ({
                    ...p,
                    stage4ProblemIdentification: {
                      ...p.stage4ProblemIdentification,
                      mainQuestion: e.target.value,
                    },
                  }))
                }
                placeholder="Primary answerable research question (required to lock)"
                className="flex-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs"
              />
            </div>
          </div>
        </div>

        {/* Stage 5 Explicit Track A vs Track B Separation */}
        <div className="mt-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-mono-code text-xs font-bold text-[var(--accent-teal)]">
              STAGE 05 · RESEARCH DESIGN (TRACK A) vs REVIEW CONFIGURATION (TRACK B)
            </div>
            <div className="flex gap-1.5">
              {(['Track B', 'Track A', 'Both'] as const).map((tr) => (
                <button
                  key={tr}
                  type="button"
                  onClick={() =>
                    setDraftPlan((p) => ({
                      ...p,
                      stage5Configuration: { ...p.stage5Configuration, activeTrack: tr },
                    }))
                  }
                  className={`rounded px-2.5 py-1 text-[11px] font-bold ${
                    draftPlan.stage5Configuration.activeTrack === tr
                      ? 'bg-[var(--accent-teal)] text-white'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                  }`}
                >
                  {tr}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-3 grid gap-4 md:grid-cols-2">
            <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-xs">
              <div className="font-bold text-[var(--text-primary)]">
                Track A · Empirical Study Design (Kept Separate)
              </div>
              <input
                type="text"
                value={draftPlan.stage5Configuration.trackAEmpiricalDesign.studyDesign}
                onChange={(e) =>
                  setDraftPlan((p) => ({
                    ...p,
                    stage5Configuration: {
                      ...p.stage5Configuration,
                      trackAEmpiricalDesign: {
                        ...p.stage5Configuration.trackAEmpiricalDesign,
                        applicable: Boolean(e.target.value),
                        studyDesign: e.target.value,
                      },
                    },
                  }))
                }
                placeholder="Empirical design (or leave deferred if pure SLR)"
                className="mt-2 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs"
              />
            </div>

            <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-xs">
              <div className="font-bold text-[var(--text-primary)]">
                Track B · Literature Review Configuration (SLR / Scoping)
              </div>
              <input
                type="text"
                value={draftPlan.stage5Configuration.trackBReviewConfiguration.booleanDraft}
                onChange={(e) =>
                  setDraftPlan((p) => ({
                    ...p,
                    stage5Configuration: {
                      ...p.stage5Configuration,
                      trackBReviewConfiguration: {
                        ...p.stage5Configuration.trackBReviewConfiguration,
                        booleanDraft: e.target.value,
                      },
                    },
                  }))
                }
                placeholder="Boolean search expression for R / OpenAlex pipeline"
                className="font-mono-code mt-2 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs"
              />
            </div>
          </div>
        </div>

        {/* Stage 6 */}
        <div className="mt-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
          <div className="font-mono-code text-xs font-bold text-[var(--accent-teal)]">
            STAGE 06 · LITERATURE MAPPING &amp; SYNTHESIS NOTES
          </div>
          <input
            type="text"
            value={draftPlan.stage6LiteratureMapping.gapValidationNotes}
            onChange={(e) =>
              setDraftPlan((p) => ({
                ...p,
                stage6LiteratureMapping: {
                  ...p.stage6LiteratureMapping,
                  gapValidationNotes: e.target.value,
                },
              }))
            }
            placeholder="Describe verified evidence clusters & remaining gaps (must satisfy 5-Gate validation)..."
            className="mt-2 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs"
          />
        </div>

        {/* IMMUTABLE SNAPSHOT LOCK CONTROLS */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--accent-teal)]/40 bg-[var(--accent-teal-soft)]/40 p-4">
          <div className="min-w-[240px] flex-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)]">
              <Lock className="h-3.5 w-3.5 text-[var(--accent-teal)]" />
              <span>
                {activeLockedPlan
                  ? `Active Immutable Snapshot: v${activeLockedPlan.versionNumber} (SHA-256 ${activeLockedPlan.sha256Digest.slice(0, 12)}...)`
                  : 'No protocol snapshot locked yet'}
              </span>
            </div>
            <input
              type="text"
              value={amendReason}
              onChange={(e) => setAmendReason(e.target.value)}
              placeholder={
                activeLockedPlan
                  ? 'Reason for creating a new versioned amendment...'
                  : 'Initial protocol lock note (optional)'
              }
              className="mt-2 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              void saveDraftPlan().then((saveRes) => {
                if (!saveRes.ok) {
                  setLockMessage(saveRes.error || 'Unable to save draft before locking protocol.');
                  return;
                }
                void lockCurrentPlanSnapshot(amendReason).then((r) => {
                  setLockMessage(
                    r.ok
                      ? 'Immutable protocol snapshot locked cleanly and hash-audited.'
                      : r.error || 'Unable to lock protocol.',
                  );
                  if (r.ok) setAmendReason('');
                });
              });
            }}
            className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent-teal)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--accent-teal-hover)]"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>{activeLockedPlan ? 'Record Versioned Amendment' : 'Lock Protocol Snapshot v1'}</span>
          </button>
        </div>
        {lockMessage ? (
          <div className="mt-2 text-xs font-semibold text-[var(--accent-teal)]">{lockMessage}</div>
        ) : null}

        {projectVersions.length > 0 ? (
          <div className="mt-4 space-y-1.5">
            <div className="font-mono-code text-[10px] font-bold uppercase text-[var(--text-muted)]">
              Immutable Version History ({projectVersions.length})
            </div>
            {projectVersions.map((v) => (
              <div
                key={v.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs"
              >
                <span className="font-semibold text-[var(--text-primary)]">
                  v{v.versionNumber} · {v.amendmentReason}
                </span>
                <span className="font-mono-code text-[11px] text-[var(--text-muted)]">
                  sha256:{v.sha256Digest.slice(0, 14)}… · {new Date(v.createdAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        ) : null}
      </section>

      {/* DUAL PREREQUISITE PAUSE GATES & LOCAL RUNNER BUNDLE */}
      <section className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <div className="mb-4 border-b border-[var(--border-subtle)] pb-3">
          <span className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
            Execution Governance · Dual Pause Gates
          </span>
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
            Prerequisite Human Sign-Offs &amp; Verified Local Runner Bundle
          </h2>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {/* Gate 1: Ethics */}
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-xs">
            <div className="flex items-center justify-between">
              <strong className="text-sm text-[var(--text-primary)]">
                Gate 1 · Ethics &amp; IRB Compliance
              </strong>
              <span
                className={`font-mono-code font-bold ${
                  ethicsGate?.approved ? 'text-[var(--status-success)]' : 'text-[var(--status-warning)]'
                }`}
              >
                {ethicsGate?.approved ? 'APPROVED' : 'PENDING HOLD'}
              </span>
            </div>
            <input
              type="text"
              value={ethicsReviewer}
              onChange={(e) => setEthicsReviewer(e.target.value)}
              placeholder="Reviewer name"
              className="mt-2 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs"
            />
            <textarea
              rows={2}
              value={ethicsRationale}
              onChange={(e) => setEthicsRationale(e.target.value)}
              className="mt-2 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 text-xs"
            />
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() =>
                  void upsertGateDecision({
                    gateCategory: 'Ethics & IRB Compliance',
                    title: 'Five-Class Data Separation & Ethics Gate',
                    approved: true,
                    reviewerName: ethicsReviewer,
                    rationale: ethicsRationale,
                  })
                }
                className="inline-flex items-center gap-1 rounded bg-[var(--status-success)] px-3 py-1.5 text-[11px] font-bold text-white"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Approve Ethics Gate</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  void upsertGateDecision({
                    gateCategory: 'Ethics & IRB Compliance',
                    title: 'Five-Class Data Separation & Ethics Gate',
                    approved: false,
                    reviewerName: ethicsReviewer,
                    rationale: ethicsRationale,
                  })
                }
                className="rounded border border-[var(--border-subtle)] px-2.5 py-1.5 text-[11px] font-semibold"
              >
                Hold
              </button>
            </div>
          </div>

          {/* Gate 2: Methodology */}
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-xs">
            <div className="flex items-center justify-between">
              <strong className="text-sm text-[var(--text-primary)]">
                Gate 2 · Methodology &amp; Theory Fit
              </strong>
              <span
                className={`font-mono-code font-bold ${
                  methodGate?.approved ? 'text-[var(--status-success)]' : 'text-[var(--status-warning)]'
                }`}
              >
                {methodGate?.approved ? 'APPROVED' : 'PENDING HOLD'}
              </span>
            </div>
            <input
              type="text"
              value={methodReviewer}
              onChange={(e) => setMethodReviewer(e.target.value)}
              placeholder="Reviewer name"
              className="mt-2 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs"
            />
            <textarea
              rows={2}
              value={methodRationale}
              onChange={(e) => setMethodRationale(e.target.value)}
              className="mt-2 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 text-xs"
            />
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={() =>
                  void upsertGateDecision({
                    gateCategory: 'Methodology & Theory Fit',
                    title: 'Six-Stage Funnel & Track Separation Gate',
                    approved: true,
                    reviewerName: methodReviewer,
                    rationale: methodRationale,
                  })
                }
                className="inline-flex items-center gap-1 rounded bg-[var(--status-success)] px-3 py-1.5 text-[11px] font-bold text-white"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Approve Methodology Gate</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  void upsertGateDecision({
                    gateCategory: 'Methodology & Theory Fit',
                    title: 'Six-Stage Funnel & Track Separation Gate',
                    approved: false,
                    reviewerName: methodReviewer,
                    rationale: methodRationale,
                  })
                }
                className="rounded border border-[var(--border-subtle)] px-2.5 py-1.5 text-[11px] font-semibold"
              >
                Hold
              </button>
            </div>
          </div>
        </div>

        {/* Script Bundle Release Area */}
        <div className="mt-5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
          {!canReleaseRunnerScripts.allowed ? (
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-[var(--status-warning)]">
                  <Lock className="h-4 w-4" />
                  <span>Execution Script Bundle Locked (Pause Gates Enforced)</span>
                </div>
                <ul className="list-disc pl-5 text-[var(--text-secondary)]">
                  {canReleaseRunnerScripts.blockers.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                disabled
                className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-md bg-[var(--bg-subtle)] px-4 py-2 text-xs font-bold text-[var(--text-muted)]"
              >
                <Terminal className="h-3.5 w-3.5" />
                <span>Script Bundle Blocked</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs">
                <div className="flex items-center gap-1.5 font-bold text-[var(--status-success)]">
                  <Unlock className="h-4 w-4" />
                  <span>All Prerequisite Gates Approved — Ready to Inspect &amp; Download Runner Bundle</span>
                </div>
                <p className="mt-0.5 text-[var(--text-secondary)]">
                  Includes `.sh`, `.ps1`, R discovery/dedup/synthesis scripts, `.Renviron.template` (no secrets), and `SHA256SUMS.txt`.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleGenerateBundle()}
                className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent-teal)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--accent-teal-hover)]"
              >
                <Terminal className="h-3.5 w-3.5" />
                <span>Generate Verified Runner Bundle</span>
              </button>
            </div>
          )}

          {bundleOutput ? (
            <div className="mt-4 space-y-2 border-t border-[var(--border-subtle)] pt-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const slug = (activeProject?.title || 'ril-project')
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, '-')
                      .replace(/^-|-$/g, '') || 'ril-project';
                    downloadZipArchive(`${slug}-runner-bundle.zip`, [
                      ...bundleOutput.files.map((f) => ({
                        path: f.relativePath,
                        content: f.content,
                      })),
                      { path: 'SHA256SUMS.txt', content: bundleOutput.sha256Manifest },
                    ]);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent-teal)] px-3 py-1.5 text-xs font-bold text-white hover:bg-[var(--accent-teal-hover)]"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download All as .ZIP ({bundleOutput.files.length + 1} files)</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {bundleOutput.files.map((f) => (
                  <button
                    key={f.relativePath}
                    type="button"
                    onClick={() =>
                      downloadTextFile(f.relativePath.replace(/\//g, '_'), f.content)
                    }
                    className="font-mono-code inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-semibold hover:border-[var(--accent-teal)]"
                  >
                    <Download className="h-3 w-3 text-[var(--accent-teal)]" />
                    <span>{f.relativePath}</span>
                  </button>
                ))}
              </div>
              <pre className="font-mono-code max-h-36 overflow-y-auto rounded bg-[var(--bg-code)] p-3 text-[11px] text-[#DCE7F2]">
                {bundleOutput.sha256Manifest}
              </pre>
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
};
