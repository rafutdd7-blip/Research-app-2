import React, { useState } from 'react';
import {
  ArrowRightLeft,
  CheckCircle2,
  Download,
  FileCode2,
  Inbox,
  Link2,
  Plus,
  RefreshCw,
  ShieldAlert,
  Trash2,
  Upload,
} from 'lucide-react';
import { Tabs } from '../components/common/Tabs';
import { FAIR4RS_CHECKLIST } from '../data/livingManuals';
import { useRilEcosystem } from '../state/RilEcosystemContext';
import { downloadTextFile } from '../utils/export';
import {
  buildCitationCff,
  buildDraftIrbDossierMarkdown,
  buildOsfRegistrationPack,
  buildRoCrateMetadataJson,
  buildZenodoDepositJson,
  exportRayyanAsReviewCsv,
  parseScreeningDecisionsCsv,
  toBibtex,
  toCslJson,
  toRis,
} from '../utils/interoperability';

export const InteroperabilityHubView: React.FC = () => {
  const {
    activeProject,
    activeLockedPlan,
    gateDecisions,
    seedSources,
    updateSeedScreeningState,
    connectors,
    connectorLogs,
    logConnectorTransfer,
    captureInbox,
    addQuickCapture,
    promoteCaptureToSeed,
    deleteQuickCapture,
    testZoteroConnection,
  } = useRilEcosystem();

  const [activeTab, setActiveTab] = useState('directory');
  const [modeFilter, setModeFilter] = useState<string>('ALL');
  const [zoteroMsg, setZoteroMsg] = useState<string | null>(null);
  const [zoteroBusy, setZoteroBusy] = useState(false);

  // Quick capture manual entry
  const [capTitle, setCapTitle] = useState('');
  const [capUrl, setCapUrl] = useState('');
  const [capDoi, setCapDoi] = useState('');
  const [capText, setCapText] = useState('');

  // Rayyan / ASReview round-trip
  const [screeningMsg, setScreeningMsg] = useState<string | null>(null);

  // Export preview
  const [previewFormat, setPreviewFormat] = useState<
    'bibtex' | 'ris' | 'csl' | 'rocrate' | 'cff' | 'zenodo' | 'osf' | 'irb'
  >('rocrate');
  const [zenodoDoi, setZenodoDoi] = useState('');

  const projectSeeds = seedSources.filter((s) => s.projectId === activeProject?.id);
  const projectGates = gateDecisions.filter((g) => g.projectId === activeProject?.id);

  const filteredConnectors = connectors.filter((c) =>
    modeFilter === 'ALL' ? true : c.mode === modeFilter,
  );

  const handleRayyanExport = async () => {
    const csv = exportRayyanAsReviewCsv(projectSeeds);
    downloadTextFile('ril_rayyan_asreview_screening_handoff.csv', csv, 'text/csv;charset=utf-8');
    await logConnectorTransfer({
      connectorId: 'rayyan-asreview',
      direction: 'outbound',
      format: 'Rayyan / ASReview CSV',
      status: 'requested',
      recordCount: projectSeeds.length,
      summary:
        'Exported screening CSV to user computer; awaiting re-import of reviewed CSV to confirm completion.',
    });
    setScreeningMsg(
      `Exported ${projectSeeds.length} records to CSV (logged as "requested" until reviewed CSV returns).`,
    );
  };

  const handleScreeningCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const { updates } = parseScreeningDecisionsCsv(text);
    let matched = 0;
    for (const u of updates) {
      const hit = projectSeeds.find(
        (s) =>
          s.id === u.keyOrTitle ||
          s.title.toLowerCase().trim() === u.keyOrTitle.toLowerCase().trim(),
      );
      if (hit) {
        await updateSeedScreeningState(hit.id, u.decision);
        matched++;
      }
    }
    await logConnectorTransfer({
      connectorId: 'rayyan-asreview',
      direction: 'inbound',
      format: 'Reviewed Screening CSV',
      status: 'confirmed_completed',
      recordCount: matched,
      summary: `Reconciled ${matched}/${updates.length} screening labels cleanly from ${file.name}.`,
    });
    setScreeningMsg(
      `Confirmed completion: updated ${matched} study records from ${file.name} (${updates.length} rows parsed).`,
    );
    e.target.value = '';
  };

  const getExportPreviewContent = () => {
    if (!activeProject) return '';
    switch (previewFormat) {
      case 'bibtex':
        return toBibtex(projectSeeds);
      case 'ris':
        return toRis(projectSeeds);
      case 'csl':
        return toCslJson(projectSeeds);
      case 'rocrate':
        return buildRoCrateMetadataJson({
          project: activeProject,
          planVersion: activeLockedPlan,
          seeds: projectSeeds,
          includedFiles: ['CITATION.cff', 'seeds.bib', 'protocol_snapshot.json'],
        });
      case 'cff':
        return buildCitationCff(activeProject.title);
      case 'zenodo':
        return buildZenodoDepositJson(activeProject, zenodoDoi);
      case 'osf':
        return buildOsfRegistrationPack(activeProject, activeLockedPlan, projectGates);
      case 'irb':
        return buildDraftIrbDossierMarkdown(activeProject, activeLockedPlan, projectGates);
    }
  };

  const formatExtMap: Record<typeof previewFormat, { name: string; mime: string }> = {
    bibtex: { name: 'ril_references.bib', mime: 'text/plain;charset=utf-8' },
    ris: { name: 'ril_references.ris', mime: 'text/plain;charset=utf-8' },
    csl: { name: 'ril_references.csl.json', mime: 'application/json' },
    rocrate: { name: 'ro-crate-metadata.json', mime: 'application/ld+json' },
    cff: { name: 'CITATION.cff', mime: 'text/yaml;charset=utf-8' },
    zenodo: { name: '.zenodo.json', mime: 'application/json' },
    osf: { name: 'osf_registration_snapshot.json', mime: 'application/json' },
    irb: { name: 'DRAFT_IRB_GOVERNANCE_DOSSIER.md', mime: 'text/markdown;charset=utf-8' },
  };

  return (
    <div className="space-y-6">
      <section className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
              RIL-CORE-INT-001 · Universal Research Integration &amp; Interoperability
            </div>
            <h1 className="font-display mt-1 text-2xl font-bold text-[var(--text-primary)]">
              Integration Directory, Share-Target Inbox &amp; Open Standards Packager
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Use RIL cleanly alongside Zotero, OpenAlex, Crossref, PubMed, DOAJ, Rayyan, ASReview, R, GitHub, Zenodo, and OSF Registrations without platform lock-in.
            </p>
          </div>

          <button
            type="button"
            disabled={zoteroBusy}
            onClick={() => {
              setZoteroBusy(true);
              void testZoteroConnection().then((res) => {
                setZoteroMsg(res.message);
                setZoteroBusy(false);
              });
            }}
            className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent-teal)] px-3.5 py-2 text-xs font-bold text-white hover:bg-[var(--accent-teal-hover)]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${zoteroBusy ? 'animate-spin' : ''}`} />
            <span>Connect Zotero Local API (127.0.0.1:23119)</span>
          </button>
        </div>
        {zoteroMsg ? (
          <div className="mt-3 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-medium text-[var(--text-primary)]">
            {zoteroMsg}
          </div>
        ) : null}
      </section>

      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: 'directory', label: `Integration Directory (${connectors.length})` },
          { id: 'inbox', label: `Quick-Capture Inbox (${captureInbox.length})` },
          { id: 'screening', label: 'Rayyan / ASReview Handoff' },
          { id: 'exports', label: 'RO-Crate 1.3 · BibTeX · Zenodo · OSF · IRB' },
        ]}
      />

      {/* TAB 1: INTEGRATION DIRECTORY */}
      {activeTab === 'directory' ? (
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2 text-xs">
            {['ALL', 'Live API', 'Local API', 'File Handoff', 'Planned (Phase 3–6)'].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setModeFilter(f)}
                className={`rounded-md px-3 py-1.5 font-semibold ${
                  modeFilter === f
                    ? 'bg-[var(--accent-teal)] text-white'
                    : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {filteredConnectors.map((c) => (
              <div
                key={c.id}
                className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono-code text-[10px] font-bold uppercase text-[var(--accent-teal)]">
                      {c.category}
                    </span>
                    <h3 className="font-display mt-0.5 text-base font-bold text-[var(--text-primary)]">
                      {c.name}
                    </h3>
                  </div>
                  <span
                    className={`font-mono-code rounded px-2 py-0.5 text-[10px] font-bold ${
                      c.enabled
                        ? 'bg-[var(--status-success-soft)] text-[var(--status-success)]'
                        : 'bg-[var(--status-neutral-soft)] text-[var(--status-neutral)]'
                    }`}
                  >
                    {c.mode}
                  </span>
                </div>
                <div className="mt-2 space-y-1 text-[var(--text-secondary)]">
                  <div>
                    <strong>Capabilities:</strong> {c.capabilities.join(' · ')}
                  </div>
                  <div>
                    <strong>Formats:</strong> {c.formats.join(', ')}
                  </div>
                  <div>
                    <strong>Auth:</strong> {c.authMethod}
                  </div>
                  <div>
                    <strong>Privacy:</strong> {c.privacyImpact}
                  </div>
                  <div className="font-mono-code text-[10px] text-[var(--text-muted)]">
                    Last Confirmed Transfer:{' '}
                    {c.lastSuccessfulAt
                      ? new Date(c.lastSuccessfulAt).toLocaleString()
                      : 'Not yet executed'}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Transfer Audit Trail */}
          <section className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
              Transfer Reconciliation Log (Requested vs Confirmed Completed)
            </h2>
            {connectorLogs.length === 0 ? (
              <p className="mt-2 text-xs text-[var(--text-muted)]">
                No external transfers recorded yet.
              </p>
            ) : (
              <div className="mt-3 space-y-1.5 text-xs">
                {connectorLogs.slice(0, 12).map((log) => (
                  <div
                    key={log.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2"
                  >
                    <div>
                      <span className="font-mono-code font-bold text-[var(--accent-teal)]">
                        {log.connectorId} · {log.direction.toUpperCase()} · {log.status}
                      </span>
                      <div className="text-[var(--text-primary)]">{log.summary}</div>
                    </div>
                    <span className="font-mono-code text-[11px] text-[var(--text-muted)] tabular-nums">
                      {log.recordCount} recs · {new Date(log.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : null}

      {/* TAB 2: QUICK-CAPTURE INBOX & PWA SHARE TARGET */}
      {activeTab === 'inbox' ? (
        <section className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
          <h2 className="font-display flex items-center gap-2 text-lg font-bold text-[var(--text-primary)]">
            <Inbox className="h-4 w-4 text-[var(--accent-teal)]" />
            <span>PWA Web Share Target &amp; Quick-Capture Inbox</span>
          </h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Shares sent via your installed PWA (`/?share=1`) or captured here land in your local Class 2 inbox for deliberate promotion into your study.
          </p>

          <div className="mt-4 grid gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-xs md:grid-cols-12">
            <input
              type="text"
              value={capTitle}
              onChange={(e) => setCapTitle(e.target.value)}
              placeholder="Paper title, method note, or question..."
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 md:col-span-4"
            />
            <input
              type="text"
              value={capDoi}
              onChange={(e) => setCapDoi(e.target.value)}
              placeholder="DOI (optional, e.g., 10.1016/...)"
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 md:col-span-3"
            />
            <input
              type="text"
              value={capUrl}
              onChange={(e) => setCapUrl(e.target.value)}
              placeholder="URL (optional)"
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 md:col-span-3"
            />
            <button
              type="button"
              onClick={() => {
                if (!capTitle.trim() && !capDoi.trim() && !capUrl.trim()) return;
                void addQuickCapture({
                  kind: capDoi.trim() ? 'doi' : capUrl.trim() ? 'url' : 'idea',
                  title: capTitle.trim() || capDoi.trim() || capUrl.trim(),
                  content: capText.trim() || capTitle.trim(),
                  doi: capDoi.trim() || undefined,
                  url: capUrl.trim() || undefined,
                  sourceOrigin: 'manual-inbox',
                });
                setCapTitle('');
                setCapDoi('');
                setCapUrl('');
                setCapText('');
              }}
              className="inline-flex items-center justify-center gap-1 rounded bg-[var(--accent-teal)] px-3 py-1.5 font-bold text-white md:col-span-2"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Capture</span>
            </button>
            <input
              type="text"
              value={capText}
              onChange={(e) => setCapText(e.target.value)}
              placeholder="Excerpt or brief rationale..."
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 md:col-span-12"
            />
          </div>

          <div className="mt-4 space-y-2">
            {captureInbox.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">Inbox is empty.</p>
            ) : (
              captureInbox.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-mono-code text-[10px] font-bold uppercase text-[var(--accent-teal)]">
                      {item.sourceOrigin} · {item.kind} · {item.status}
                    </div>
                    <div className="truncate font-bold text-[var(--text-primary)]">{item.title}</div>
                    {item.doi || item.url ? (
                      <div className="font-mono-code truncate text-[11px] text-[var(--text-muted)]">
                        {item.doi ? `DOI: ${item.doi}` : ''} {item.url || ''}
                      </div>
                    ) : null}
                  </div>
                  <div className="flex gap-1.5">
                    {item.status === 'inbox' ? (
                      <button
                        type="button"
                        onClick={() => void promoteCaptureToSeed(item.id)}
                        className="rounded bg-[var(--accent-teal)] px-2.5 py-1 font-bold text-white"
                      >
                        Promote to Study Seeds
                      </button>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => void deleteQuickCapture(item.id)}
                      aria-label={`Delete capture ${item.title}`}
                      className="rounded border border-[var(--border-subtle)] p-1.5 text-[var(--text-muted)] hover:text-[var(--status-error)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      ) : null}

      {/* TAB 3: RAYYAN & ASREVIEW SCREENING HANDOFF */}
      {activeTab === 'screening' ? (
        <section className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
          <h2 className="font-display flex items-center gap-2 text-lg font-bold text-[var(--text-primary)]">
            <ArrowRightLeft className="h-4 w-4 text-[var(--accent-teal)]" />
            <span>Rayyan &amp; ASReview Screening Round-Trip Reconciler</span>
          </h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Export active study seeds ({projectSeeds.length} records) to Rayyan/ASReview CSV, screen externally with blind controls, and re-import decisions to reconcile local status cleanly.
          </p>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-xs">
              <div className="font-bold text-[var(--text-primary)]">
                Step 1 · Export Screening Package (Logs as &quot;requested&quot;)
              </div>
              <p className="mt-1 text-[var(--text-secondary)]">
                Includes `key`, `title`, `authors`, `year`, `doi`, `url`, `abstract`, and `label_included` (0/1).
              </p>
              <button
                type="button"
                onClick={() => void handleRayyanExport()}
                className="mt-3 inline-flex items-center gap-1.5 rounded bg-[var(--accent-teal)] px-3.5 py-2 font-bold text-white"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download Rayyan / ASReview CSV</span>
              </button>
            </div>

            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-xs">
              <div className="font-bold text-[var(--text-primary)]">
                Step 2 · Import Reviewed Screening CSV (Marks &quot;confirmed_completed&quot;)
              </div>
              <p className="mt-1 text-[var(--text-secondary)]">
                Matches records by `key`/`id` or exact title and updates `included` / `excluded` / `uncertain` states.
              </p>
              <label className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded border border-[var(--accent-teal)] bg-[var(--bg-surface)] px-3.5 py-2 font-bold text-[var(--accent-teal)]">
                <Upload className="h-3.5 w-3.5" />
                <span>Upload Reviewed CSV</span>
                <input
                  type="file"
                  accept=".csv"
                  onChange={(e) => void handleScreeningCsvUpload(e)}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {screeningMsg ? (
            <div className="mt-3 rounded border border-[var(--status-success)]/40 bg-[var(--status-success-soft)] px-3 py-2 text-xs font-semibold text-[var(--status-success)]">
              {screeningMsg}
            </div>
          ) : null}
        </section>
      ) : null}

      {/* TAB 4: OPEN STANDARDS PACKAGER + FAIR4RS */}
      {activeTab === 'exports' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
              <div>
                <h2 className="font-display flex items-center gap-2 text-lg font-bold text-[var(--text-primary)]">
                  <FileCode2 className="h-4 w-4 text-[var(--accent-teal)]" />
                  <span>Standards Export &amp; Repository Release Packager</span>
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Class 3 restricted participant records and Class 4 secrets are automatically excluded.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const meta = formatExtMap[previewFormat];
                  downloadTextFile(meta.name, getExportPreviewContent(), meta.mime);
                }}
                className="inline-flex items-center gap-1.5 rounded bg-[var(--accent-teal)] px-3.5 py-2 text-xs font-bold text-white"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download {formatExtMap[previewFormat].name}</span>
              </button>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
              {(
                [
                  ['rocrate', 'RO-Crate 1.3'],
                  ['bibtex', 'BibTeX'],
                  ['ris', 'RIS'],
                  ['csl', 'CSL-JSON'],
                  ['cff', 'CITATION.cff'],
                  ['zenodo', 'Zenodo JSON'],
                  ['osf', 'OSF Registration'],
                  ['irb', 'Draft IRB Dossier'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setPreviewFormat(id)}
                  className={`rounded px-2.5 py-1 font-semibold ${
                    previewFormat === id
                      ? 'bg-[var(--bg-nav)] text-white'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {previewFormat === 'zenodo' ? (
              <div className="mt-3 flex items-center gap-2 text-xs">
                <Link2 className="h-3.5 w-3.5 text-[var(--accent-teal)]" />
                <input
                  type="text"
                  value={zenodoDoi}
                  onChange={(e) => setZenodoDoi(e.target.value)}
                  placeholder="Optional assigned Zenodo DOI (e.g., 10.5281/zenodo.123456)"
                  className="flex-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5"
                />
              </div>
            ) : null}

            {previewFormat === 'irb' ? (
              <div className="mt-3 flex items-start gap-2 rounded border border-[var(--accent-amber)]/40 bg-[var(--accent-amber-soft)] p-2.5 text-xs text-[var(--accent-amber-ink)]">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Non-binding draft preparation summary only — requires institutional ethics review &amp; signature.
                </span>
              </div>
            ) : null}

            <pre className="font-mono-code mt-3 max-h-80 overflow-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-code)] p-3.5 text-[11px] text-[#DCE7F2]">
              {getExportPreviewContent()}
            </pre>
          </section>

          <section className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:col-span-4">
            <h2 className="font-display flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
              <CheckCircle2 className="h-4 w-4 text-[var(--accent-teal)]" />
              <span>FAIR4RS Self-Assessment</span>
            </h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Transparent readiness check (internal self-assessment only, not external certification).
            </p>
            <div className="mt-3 space-y-2.5 text-xs">
              {FAIR4RS_CHECKLIST.map((f) => (
                <div
                  key={f.id}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
                >
                  <div className="font-bold text-[var(--text-primary)]">{f.principle}</div>
                  <p className="mt-1 text-[11px] text-[var(--text-secondary)]">{f.criteria}</p>
                  <div className="font-mono-code mt-1.5 text-[10px] font-bold text-[var(--accent-teal)]">
                    {f.currentState}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
};
