import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Download, Plus, Trash2 } from 'lucide-react';
import { EXTRACTED_DOCS } from '../data/searchIndex';
import { useWorkspace } from '../state/WorkspaceContext';
import type { ExtractionSourceRow } from '../types/workspace';
import { downloadTextFile, toCsvString } from '../utils/export';
import { ExtractedDocViewer } from '../components/common/AstRenderer';
import { EvidenceStatusTag } from '../components/common/EvidenceStatusTag';
import { MethodologyCallout } from '../components/common/MethodologyCallout';

const CONCEPT_MAP_NODES: Record<
  string,
  { name: string; subtitle: string; relationships: string; status: string }
> = {
  'env-displacement': {
    name: 'Environmental Displacement',
    subtitle: 'Candidate phenomenon',
    relationships: 'Contextualises Local Political Relationships · Contextualises Adaptation Governance',
    status: 'Candidate — requires source anchor',
  },
  'local-politics': {
    name: 'Local Political Relationships',
    subtitle: 'Candidate mechanism',
    relationships: 'Influences Access to Adaptation Resources · Overlaps Adaptation Governance',
    status: 'Candidate — requires source anchor',
  },
  'adaptation-governance': {
    name: 'Adaptation Governance',
    subtitle: 'Institutional context',
    relationships: 'Mediates Access to Adaptation Resources · Overlaps Local Political Relationships',
    status: 'Candidate — requires source anchor',
  },
  'access-resources': {
    name: 'Access to Adaptation Resources',
    subtitle: 'Candidate analytical outcome',
    relationships: 'Influenced by Local Political Relationships · Mediated by Adaptation Governance',
    status: 'Candidate — requires source anchor',
  },
};

export const Module06Stage6: React.FC = () => {
  const {
    state,
    addExtractionRow,
    updateExtractionRow,
    deleteExtractionRow,
    updateCluster,
    addCluster,
  } = useWorkspace();

  const [filterText, setFilterText] = useState('');
  const [selectedNode, setSelectedNode] = useState<string>('env-displacement');
  const [anchorAlert, setAnchorAlert] = useState<string | null>(null);

  const [newRow, setNewRow] = useState<Omit<ExtractionSourceRow, 'id'>>({
    citation: '',
    context: 'Coastal Bangladesh',
    method: 'Qualitative',
    extraction: '',
    pageAnchor: '',
    verifiedByHuman: false,
    status: 'AI-proposed',
  });

  const [newClusterName, setNewClusterName] = useState('');

  const sources = state.labData.stage6Sources;
  const clusters = state.labData.stage6Clusters;

  const filteredSources = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return sources;
    return sources.filter(
      (s) =>
        s.citation.toLowerCase().includes(q) ||
        s.context.toLowerCase().includes(q) ||
        s.extraction.toLowerCase().includes(q),
    );
  }, [sources, filterText]);

  // Dynamic Context x Method matrix
  const matrixData = useMemo(() => {
    const methods: Array<ExtractionSourceRow['method']> = [
      'Qualitative',
      'Quantitative',
      'Mixed',
      'Not reported',
    ];
    const contexts = Array.from(new Set(sources.map((s) => s.context || 'Unspecified')));
    return { methods, contexts };
  }, [sources]);

  const handleToggleVerified = (row: ExtractionSourceRow) => {
    if (!row.verifiedByHuman && (!row.pageAnchor.trim() || row.pageAnchor.toLowerCase().includes('pending'))) {
      setAnchorAlert(
        `Cannot mark ${row.id} as Verified by human until a concrete PDF page/section anchor is recorded (e.g., "p. 114, Table 2").`,
      );
      return;
    }
    setAnchorAlert(null);
    const next = !row.verifiedByHuman;
    updateExtractionRow(row.id, {
      verifiedByHuman: next,
      status: next ? 'Verified by human' : 'Needs verification',
    });
  };

  const handleExportExtractionCsv = () => {
    const headers = [
      'ID',
      'Citation',
      'Context',
      'Method',
      'Extraction Claim',
      'Page Anchor',
      'Verified By Human',
      'Status',
    ];
    const rows = sources.map((r) => [
      r.id,
      r.citation,
      r.context,
      r.method,
      r.extraction,
      r.pageAnchor,
      r.verifiedByHuman ? 'YES' : 'NO',
      r.status,
    ]);
    downloadTextFile('stage6_extraction_matrix.csv', toCsvString(headers, rows), 'text/csv;charset=utf-8');
  };

  const nodeDetail = CONCEPT_MAP_NODES[selectedNode] || CONCEPT_MAP_NODES['env-displacement'];

  return (
    <div className="space-y-8">
      {/* 1. EXTRACTION MATRIX WITH HUMAN VERIFICATION GATE */}
      <section
        id="m06-extraction"
        className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
          <div>
            <span className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
              Interactive Evidence Workbench · Stage 6
            </span>
            <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
              Literature Extraction Matrix (Page-Anchor Enforced)
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="Filter sources..."
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs"
            />
            <button
              type="button"
              onClick={handleExportExtractionCsv}
              className="inline-flex items-center gap-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-bold"
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </button>
          </div>
        </div>

        {anchorAlert && (
          <div className="mb-4 flex items-start gap-2 rounded-lg border border-[var(--status-error)]/40 bg-[var(--status-error)]/10 p-3 text-xs text-[var(--status-error)]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{anchorAlert}</span>
          </div>
        )}

        <div className="overflow-x-auto rounded-lg border border-[var(--border-subtle)]">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--bg-subtle)] text-[var(--text-primary)]">
              <tr>
                <th className="px-3 py-2">ID</th>
                <th className="px-3 py-2">Citation</th>
                <th className="px-3 py-2">Context</th>
                <th className="px-3 py-2">Method</th>
                <th className="px-3 py-2">Extracted Claim</th>
                <th className="px-3 py-2">Page Anchor</th>
                <th className="px-3 py-2">Verification Gate</th>
                <th className="px-3 py-2">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filteredSources.map((row) => (
                <tr key={row.id}>
                  <td className="font-mono-code px-3 py-2 font-bold">{row.id}</td>
                  <td className="px-3 py-2">
                    <input
                      type="text"
                      value={row.citation}
                      onChange={(e) => updateExtractionRow(row.id, { citation: e.target.value })}
                      className="w-40 rounded border border-transparent bg-transparent px-1.5 py-0.5 focus:border-[var(--border-subtle)] focus:bg-[var(--bg-canvas)]"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="text"
                      value={row.context}
                      onChange={(e) => updateExtractionRow(row.id, { context: e.target.value })}
                      className="w-32 rounded border border-transparent bg-transparent px-1.5 py-0.5 focus:border-[var(--border-subtle)] focus:bg-[var(--bg-canvas)]"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <select
                      value={row.method}
                      onChange={(e) =>
                        updateExtractionRow(row.id, {
                          method: e.target.value as ExtractionSourceRow['method'],
                        })
                      }
                      className="rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-1.5 py-1"
                    >
                      <option value="Qualitative">Qualitative</option>
                      <option value="Quantitative">Quantitative</option>
                      <option value="Mixed">Mixed</option>
                      <option value="Not reported">Not reported</option>
                    </select>
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="text"
                      value={row.extraction}
                      onChange={(e) => updateExtractionRow(row.id, { extraction: e.target.value })}
                      className="w-56 rounded border border-transparent bg-transparent px-1.5 py-0.5 focus:border-[var(--border-subtle)] focus:bg-[var(--bg-canvas)]"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="text"
                      value={row.pageAnchor}
                      onChange={(e) => updateExtractionRow(row.id, { pageAnchor: e.target.value })}
                      placeholder="e.g., p. 112"
                      className="font-mono-code w-28 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-1.5 py-0.5"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <button
                      type="button"
                      onClick={() => handleToggleVerified(row)}
                      className="inline-flex items-center gap-1"
                    >
                      <EvidenceStatusTag
                        status={row.verifiedByHuman ? 'human-approved' : 'unverified'}
                        customLabel={row.verifiedByHuman ? 'Verified by human' : 'Needs verification'}
                      />
                    </button>
                  </td>
                  <td className="px-3 py-2">
                    <button
                      type="button"
                      onClick={() => deleteExtractionRow(row.id)}
                      aria-label={`Delete ${row.id}`}
                      className="text-[var(--status-error)] hover:underline"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Add row */}
        <div className="mt-3 grid gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs md:grid-cols-6">
          <input
            type="text"
            placeholder="Citation (Author, Year)"
            value={newRow.citation}
            onChange={(e) => setNewRow((p) => ({ ...p, citation: e.target.value }))}
            className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5"
          />
          <input
            type="text"
            placeholder="Context"
            value={newRow.context}
            onChange={(e) => setNewRow((p) => ({ ...p, context: e.target.value }))}
            className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5"
          />
          <select
            value={newRow.method}
            onChange={(e) =>
              setNewRow((p) => ({ ...p, method: e.target.value as ExtractionSourceRow['method'] }))
            }
            className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5"
          >
            <option value="Qualitative">Qualitative</option>
            <option value="Quantitative">Quantitative</option>
            <option value="Mixed">Mixed</option>
            <option value="Not reported">Not reported</option>
          </select>
          <input
            type="text"
            placeholder="Key extraction claim"
            value={newRow.extraction}
            onChange={(e) => setNewRow((p) => ({ ...p, extraction: e.target.value }))}
            className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5"
          />
          <input
            type="text"
            placeholder="PDF Page Anchor (e.g. p. 42)"
            value={newRow.pageAnchor}
            onChange={(e) => setNewRow((p) => ({ ...p, pageAnchor: e.target.value }))}
            className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5"
          />
          <button
            type="button"
            onClick={() => {
              if (!newRow.citation.trim()) return;
              addExtractionRow(newRow);
              setNewRow({
                citation: '',
                context: 'Coastal Bangladesh',
                method: 'Qualitative',
                extraction: '',
                pageAnchor: '',
                verifiedByHuman: false,
                status: 'Needs verification',
              });
            }}
            className="inline-flex items-center justify-center gap-1 rounded bg-[var(--accent-teal)] px-3 py-1.5 font-bold text-white"
          >
            <Plus className="h-3.5 w-3.5" /> Add Source
          </button>
        </div>
      </section>

      {/* 2. THEMATIC CLUSTERS, CONCEPT MAP SVG & AUTO CONTEXT×METHOD MATRIX */}
      <section
        id="m06-clusters-map"
        className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
      >
        <div className="mb-4 border-b border-[var(--border-subtle)] pb-3">
          <span className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
            Synthesis &amp; Structural Mapping
          </span>
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            Thematic Clusters, Concept Relationship Map &amp; Live Context × Method Matrix
          </h2>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Interactive Concept Relationship Map SVG */}
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
            <h3 className="mb-2 text-sm font-bold text-[var(--text-primary)]">
              Interactive Concept Relationship Map (Click Node)
            </h3>
            <svg viewBox="0 0 420 220" className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              <line x1="115" y1="60" x2="300" y2="60" stroke="#64748B" strokeWidth="1.5" strokeDasharray="4 3" />
              <line x1="115" y1="60" x2="115" y2="160" stroke="#64748B" strokeWidth="1.5" />
              <line x1="300" y1="60" x2="300" y2="160" stroke="#176B65" strokeWidth="1.8" />
              <line x1="115" y1="160" x2="300" y2="160" stroke="#D6A34A" strokeWidth="1.8" />

              {[
                { id: 'env-displacement', x: 35, y: 35, label: 'Environmental Displacement' },
                { id: 'local-politics', x: 225, y: 35, label: 'Local Political Relations' },
                { id: 'adaptation-governance', x: 35, y: 135, label: 'Adaptation Governance' },
                { id: 'access-resources', x: 225, y: 135, label: 'Access to Aid Resources' },
              ].map((n) => {
                const active = selectedNode === n.id;
                return (
                  <g
                    key={n.id}
                    onClick={() => setSelectedNode(n.id)}
                    className="cursor-pointer"
                  >
                    <rect
                      x={n.x}
                      y={n.y}
                      width="160"
                      height="48"
                      rx="8"
                      fill={active ? '#176B65' : '#FFFFFF'}
                      stroke={active ? '#101B2B' : '#CBD5E1'}
                      strokeWidth="1.5"
                    />
                    <text
                      x={n.x + 80}
                      y={n.y + 28}
                      textAnchor="middle"
                      fill={active ? '#FFFFFF' : '#101B2B'}
                      fontSize="11"
                      fontWeight="700"
                    >
                      {n.label}
                    </text>
                  </g>
                );
              })}
            </svg>
            <div className="mt-3 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <strong className="text-sm text-[var(--accent-teal)]">{nodeDetail.name}</strong>
                <span className="font-mono-code text-[11px] text-[var(--status-warning)]">
                  {nodeDetail.status}
                </span>
              </div>
              <p className="mt-1 text-[var(--text-secondary)]">{nodeDetail.relationships}</p>
            </div>
          </div>

          {/* Live Computed Context x Method Matrix */}
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
            <h3 className="mb-2 text-sm font-bold text-[var(--text-primary)]">
              Auto-Computed Context × Method Evidence Matrix
            </h3>
            <p className="mb-3 text-xs text-[var(--text-secondary)]">
              Counts update automatically from your Extraction Matrix rows above (empty cells highlight potential empirical gaps).
            </p>
            <div className="overflow-x-auto rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--bg-subtle)]">
                  <tr>
                    <th className="px-3 py-2">Context</th>
                    {matrixData.methods.map((m) => (
                      <th key={m} className="px-3 py-2 text-center">
                        {m}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {matrixData.contexts.map((ctx) => (
                    <tr key={ctx}>
                      <td className="px-3 py-2 font-semibold">{ctx}</td>
                      {matrixData.methods.map((m) => {
                        const cnt = sources.filter((s) => s.context === ctx && s.method === m).length;
                        return (
                          <td
                            key={m}
                            className={`font-mono-code px-3 py-2 text-center tabular-nums ${
                              cnt === 0
                                ? 'bg-[var(--accent-amber-soft)]/30 text-[var(--text-secondary)]'
                                : 'font-bold text-[var(--accent-teal)]'
                            }`}
                          >
                            {cnt === 0 ? '—' : cnt}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Thematic Clusters */}
        <div className="mt-6 border-t border-[var(--border-subtle)] pt-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[var(--text-primary)]">
              Editable Thematic Clusters
            </h3>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="New cluster theme name..."
                value={newClusterName}
                onChange={(e) => setNewClusterName(e.target.value)}
                className="rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newClusterName.trim()) return;
                  addCluster({
                    id: `CL-0${clusters.length + 1}`,
                    name: newClusterName.trim(),
                    def: 'Define cluster analytical boundary.',
                    inc: 'Inclusion criteria for cluster.',
                    exc: 'Exclusion criteria for cluster.',
                    sources: [],
                    confidence: 'Preliminary',
                    overlap: '',
                  });
                  setNewClusterName('');
                }}
                className="rounded bg-[var(--accent-teal)] px-3 py-1 text-xs font-bold text-white"
              >
                + Add Cluster
              </button>
            </div>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {clusters.map((cl) => (
              <div
                key={cl.id}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 text-xs"
              >
                <div className="mb-1 flex items-center justify-between">
                  <span className="font-mono-code font-bold text-[var(--accent-teal)]">{cl.id}</span>
                  <select
                    value={cl.confidence}
                    onChange={(e) =>
                      updateCluster(cl.id, {
                        confidence: e.target.value as 'Preliminary' | 'Reviewed' | 'Validated',
                      })
                    }
                    className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1.5 py-0.5 text-[11px] font-semibold"
                  >
                    <option value="Preliminary">Preliminary</option>
                    <option value="Reviewed">Reviewed</option>
                    <option value="Validated">Validated</option>
                  </select>
                </div>
                <div className="font-bold text-[var(--text-primary)]">{cl.name}</div>
                <p className="mt-1 text-[var(--text-secondary)]">{cl.def}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. VERBATIM DOC */}
      <section id="m06-verbatim">
        <MethodologyCallout variant="info" title="Module 06 Complete Source Guide (edf3c7)">
          All original sections, synthesis tables, paradigm-flattening safeguards, and gap typology documentation.
        </MethodologyCallout>
        <ExtractedDocViewer doc={EXTRACTED_DOCS.m06_mapping} docPrefix="m06" />
      </section>
    </div>
  );
};
