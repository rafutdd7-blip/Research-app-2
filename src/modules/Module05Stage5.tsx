import React, { useMemo, useState } from 'react';
import { AlertTriangle, BookmarkPlus, Download, Plus, Trash2 } from 'lucide-react';
import { EXTRACTED_DOCS } from '../data/searchIndex';
import { useWorkspace } from '../state/WorkspaceContext';
import { downloadTextFile, toCsvString } from '../utils/export';
import { ExtractedDocViewer } from '../components/common/AstRenderer';
import { EvidenceStatusTag } from '../components/common/EvidenceStatusTag';
import { MethodologyCallout } from '../components/common/MethodologyCallout';
import { Tabs } from '../components/common/Tabs';

const LITERATURE_LAYERS = [
  { id: 'conceptual', name: 'Conceptual', purpose: 'মূল ধারণা, সংজ্ঞা ও terminology', suggested: ['theoretical', 'regional', 'interdisciplinary'] },
  { id: 'theoretical', name: 'Theoretical', purpose: 'Theoretical frameworks ও explanatory perspectives', suggested: ['theoretical', 'interdisciplinary'] },
  { id: 'foundational', name: 'Foundational / Historical', purpose: 'বিষয়ের development ও foundational scholarship', suggested: ['theoretical'] },
  { id: 'global', name: 'Global Empirical', purpose: 'আন্তর্জাতিক বা cross-national empirical literature', suggested: ['cross-national'] },
  { id: 'regional', name: 'Regional Empirical', purpose: 'South Asian বা regional studies', suggested: ['cross-national', 'regional'] },
  { id: 'country', name: 'Country-Specific', purpose: 'Bangladesh-specific literature', suggested: ['regional'] },
  { id: 'policy', name: 'Policy / Institutional', purpose: 'Policy documents, institutional reports', suggested: ['regional'] },
  { id: 'methodological', name: 'Methodological', purpose: 'Research design, methods ও measurement', suggested: ['theoretical', 'cross-national', 'regional', 'interdisciplinary'] },
  { id: 'critical', name: 'Critical / Alternative', purpose: 'Alternative interpretations ও critical approaches', suggested: ['theoretical', 'interdisciplinary'] },
  { id: 'emerging', name: 'Emerging / Interdisciplinary', purpose: 'নতুন ও cross-disciplinary research', suggested: ['interdisciplinary'] },
];

const FACET_KEYS = [
  { key: 'actor', label: 'Actor / Population (P)' },
  { key: 'concept', label: 'Core Phenomenon (C1)' },
  { key: 'mechanism', label: 'Political Mechanism (C2)' },
  { key: 'context', label: 'Geographic / Institutional Context (X)' },
  { key: 'outcome', label: 'Resource / Outcome (O)' },
] as const;

export const Module05Stage5: React.FC = () => {
  const {
    state,
    updateLabData,
    saveQuery,
    addSearchLogEntry,
    deleteSearchLogEntry,
  } = useWorkspace();

  const [docTab, setDocTab] = useState<'search' | 'config'>('search');
  const [newTermText, setNewTermText] = useState<Record<string, string>>({});
  const [queryName, setQueryName] = useState('PCC Main Search Draft v1');
  const [queryNotes, setQueryNotes] = useState('');
  const [savedNotice, setSavedNotice] = useState(false);
  const [gateConfirmM5, setGateConfirmM5] = useState(false);
  const [gateWarningM5, setGateWarningM5] = useState(false);

  // Benchmark Recall
  const [benchTotal, setBenchTotal] = useState(8);
  const [benchHits, setBenchHits] = useState(7);

  // New Search Log entry form
  const [newLog, setNewLog] = useState({
    db: 'OpenAlex',
    date: new Date().toISOString().slice(0, 10),
    records: 0,
    format: 'CSV',
    query: '',
    filters: '2010–2026, Articles & Reviews',
  });

  // Cohen's Kappa 2x2 counts
  const [kappa, setKappa] = useState({ a: 42, b: 3, c: 2, d: 53 });
  const [foreignTrapChoice, setForeignTrapChoice] = useState<string | null>(null);

  const trackA = state.labData.stage5TrackA;
  const facets = state.labData.stage5Facets;
  const layers = state.labData.stage5Layers;
  const prisma = state.labData.stage5Prisma;

  const booleanPreview = useMemo(() => {
    const blocks = FACET_KEYS.map(({ key }) => {
      const activeTerms = (facets[key] || [])
        .filter((t) => t.status !== 'rejected')
        .map((t) => (t.text.includes(' ') ? `"${t.text}"` : t.text));
      if (activeTerms.length === 0) return null;
      return `(${activeTerms.join(' OR ')})`;
    }).filter(Boolean);
    return blocks.join('\n  AND ');
  }, [facets]);

  const recallPct = benchTotal > 0 ? Math.round((benchHits / benchTotal) * 100) : 0;

  // Kappa computation
  const kappaStats = useMemo(() => {
    const N = kappa.a + kappa.b + kappa.c + kappa.d;
    if (N <= 0) return { N: 0, po: null as number | null, pe: null as number | null, k: null as number | null };
    const po = (kappa.a + kappa.d) / N;
    const pYes1 = (kappa.a + kappa.b) / N;
    const pYes2 = (kappa.a + kappa.c) / N;
    const pNo1 = (kappa.c + kappa.d) / N;
    const pNo2 = (kappa.b + kappa.d) / N;
    const pe = pYes1 * pYes2 + pNo1 * pNo2;
    const k = Math.abs(1 - pe) < 1e-9 ? null : (po - pe) / (1 - pe);
    return { N, po, pe, k };
  }, [kappa]);

  // PRISMA consistency math
  const screenedCount = Math.max(0, prisma.identified - prisma.duplicates);
  const fullTextAssessed = Math.max(0, screenedCount - prisma.screenedExcluded);
  const computedIncluded = Math.max(0, fullTextAssessed - prisma.fullTextExcluded);
  const prismaWarnings: string[] = [];
  if (prisma.duplicates > prisma.identified) {
    prismaWarnings.push('Duplicates removed exceed records identified.');
  }
  if (prisma.screenedExcluded > screenedCount) {
    prismaWarnings.push('Title/abstract excluded exceed records screened.');
  }
  if (prisma.fullTextExcluded > fullTextAssessed) {
    prismaWarnings.push('Full-text excluded exceed reports assessed for eligibility.');
  }
  if (prisma.included !== computedIncluded) {
    prismaWarnings.push(
      `Reported Included (${prisma.included}) differs from computed Full-Text Assessed minus Excluded (${computedIncluded}).`,
    );
  }

  const handleAddFacetTerm = (facetKey: string) => {
    const val = (newTermText[facetKey] || '').trim();
    if (!val) return;
    updateLabData((prev) => ({
      ...prev,
      stage5Facets: {
        ...prev.stage5Facets,
        [facetKey]: [...(prev.stage5Facets[facetKey] || []), { text: val, status: 'researcher' }],
      },
    }));
    setNewTermText((p) => ({ ...p, [facetKey]: '' }));
  };

  const handleCycleFacetStatus = (facetKey: string, idx: number) => {
    const order: Array<'ai' | 'researcher' | 'source' | 'validated' | 'rejected'> = [
      'ai',
      'researcher',
      'source',
      'validated',
      'rejected',
    ];
    updateLabData((prev) => {
      const list = [...(prev.stage5Facets[facetKey] || [])];
      if (!list[idx]) return prev;
      const nextStatus = order[(order.indexOf(list[idx].status) + 1) % order.length];
      list[idx] = { ...list[idx], status: nextStatus };
      return {
        ...prev,
        stage5Facets: { ...prev.stage5Facets, [facetKey]: list },
      };
    });
  };

  const handleExportSearchLogCsv = () => {
    const headers = ['Database', 'Date', 'Records', 'Format', 'Query', 'Filters'];
    const rows = state.labData.stage5SearchLog.map((e) => [
      e.db,
      e.date,
      e.records,
      e.format,
      e.query,
      e.filters,
    ]);
    downloadTextFile('stage5_search_log.csv', toCsvString(headers, rows), 'text/csv;charset=utf-8');
  };

  return (
    <div className="space-y-8">
      {/* 1. TRACK A VS TRACK B ARCHITECTURE */}
      <section
        id="m05-tracks"
        className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
      >
        <div className="mb-4 border-b border-[var(--border-subtle)] pb-3">
          <span className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
            Interactive Configuration · Stage 5
          </span>
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            Track A (Empirical Design) vs. Track B (Literature Review Configuration)
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            SLR প্রকল্পে সাধারণত Track B সক্রিয় থাকে এবং Track A (মাঠপর্যায়ের গবেষণা নকশা) প্রয়োজনে সচেতনভাবে deferred রাখা হয়।
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Track A — Empirical Study Design
              </h3>
              <select
                aria-label="Track A Applicability"
                value={trackA.applicable}
                onChange={(e) =>
                  updateLabData((prev) => ({
                    ...prev,
                    stage5TrackA: { ...prev.stage5TrackA, applicable: e.target.value },
                  }))
                }
                className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-xs font-bold"
              >
                <option value="no">Not Applicable / Deferred (Pure SLR)</option>
                <option value="yes">Active (Mixed Empirical + SLR)</option>
              </select>
            </div>
            {trackA.applicable === 'no' ? (
              <div className="space-y-2 text-xs">
                <p className="text-[var(--text-secondary)]">
                  Empirical design deferred until SLR synthesis confirms validated gap. Document rationale:
                </p>
                <textarea
                  rows={2}
                  value={trackA.deferReason}
                  onChange={(e) =>
                    updateLabData((prev) => ({
                      ...prev,
                      stage5TrackA: { ...prev.stage5TrackA, deferReason: e.target.value },
                    }))
                  }
                  className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 text-xs"
                />
              </div>
            ) : (
              <div className="grid gap-2 text-xs">
                <input
                  type="text"
                  placeholder="Design type (e.g., Mixed-method case study)"
                  value={trackA.design}
                  onChange={(e) =>
                    updateLabData((prev) => ({
                      ...prev,
                      stage5TrackA: { ...prev.stage5TrackA, design: e.target.value },
                    }))
                  }
                  className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5"
                />
                <input
                  type="text"
                  placeholder="Unit of analysis (e.g., Union Parishad / Household)"
                  value={trackA.unit}
                  onChange={(e) =>
                    updateLabData((prev) => ({
                      ...prev,
                      stage5TrackA: { ...prev.stage5TrackA, unit: e.target.value },
                    }))
                  }
                  className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5"
                />
              </div>
            )}
          </div>

          <div className="rounded-lg border border-[var(--accent-teal)]/35 bg-[var(--accent-teal-soft)]/35 p-4">
            <h3 className="mb-2 text-sm font-bold text-[var(--accent-teal)]">
              Track B — Literature Review Approach Selector
            </h3>
            <select
              aria-label="Review Approach"
              value={state.labData.stage5Approach}
              onChange={(e) =>
                updateLabData((prev) => ({ ...prev, stage5Approach: e.target.value }))
              }
              className="mb-2 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)]"
            >
              <option>Systematic Literature Review (SLR) / Scoping Review</option>
              <option>Systematic Mapping Study</option>
              <option>Critical / Narrative Evidence Synthesis</option>
              <option>Bibliometric + SLR Hybrid Workflow</option>
            </select>
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              Selected approach governs screening strictness, quality appraisal depth, and PRISMA reporting requirements.
            </p>
          </div>
        </div>
      </section>

      {/* 2. FACET BUILDER & 10 ADAPTIVE LAYERS */}
      <section
        id="m05-facets-layers"
        className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
      >
        <div className="mb-4 border-b border-[var(--border-subtle)] pb-3">
          <span className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
            Search Architecture · Stage 5
          </span>
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            Concept Facet Builder, Boolean Query Generator &amp; Adaptive Layers
          </h2>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-7">
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[var(--text-primary)]">
              Click any term badge to cycle verification status (ai → researcher → source → validated → rejected)
            </h3>
            {FACET_KEYS.map(({ key, label }) => (
              <div
                key={key}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
              >
                <div className="mb-2 text-xs font-bold text-[var(--text-primary)]">{label}</div>
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {(facets[key] || []).map((term, idx) => (
                    <button
                      key={`${term.text}-${idx}`}
                      type="button"
                      onClick={() => handleCycleFacetStatus(key, idx)}
                      className={`inline-flex items-center gap-1.5 rounded border px-2 py-1 text-xs font-semibold ${
                        term.status === 'validated'
                          ? 'border-[var(--status-success)] bg-[var(--status-success)]/12 text-[var(--status-success)]'
                          : term.status === 'rejected'
                            ? 'border-[var(--status-error)] bg-[var(--status-error)]/10 text-[var(--status-error)] line-through'
                            : term.status === 'source'
                              ? 'border-[var(--status-info)] bg-[var(--status-info)]/10 text-[var(--status-info)]'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                      }`}
                    >
                      <span>{term.text}</span>
                      <span className="font-mono-code text-[10px] uppercase opacity-75">
                        [{term.status}]
                      </span>
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newTermText[key] || ''}
                    onChange={(e) => setNewTermText((p) => ({ ...p, [key]: e.target.value }))}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddFacetTerm(key);
                      }
                    }}
                    placeholder="Add synonym / MeSH / controlled term..."
                    className="flex-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddFacetTerm(key)}
                    className="inline-flex items-center gap-1 rounded bg-[var(--accent-teal)] px-2.5 py-1 text-xs font-bold text-white"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-lg border border-[#1E2E42] bg-[var(--bg-code)] p-4 text-[#DCE7F2]">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-mono-code text-xs font-bold text-[#9FC4C0]">
                  Generated Boolean Query Preview
                </span>
                <EvidenceStatusTag status="unverified" />
              </div>
              <pre className="font-mono-code max-h-48 overflow-auto whitespace-pre-wrap text-xs leading-relaxed text-[#E2EDF5]">
                {booleanPreview || '(Add active non-rejected facet terms to generate query)'}
              </pre>
              <div className="mt-3 space-y-2 border-t border-[#243750] pt-3">
                <input
                  type="text"
                  value={queryName}
                  onChange={(e) => setQueryName(e.target.value)}
                  placeholder="Query label..."
                  className="w-full rounded border border-[#2B415E] bg-[#0B1420] px-2.5 py-1.5 text-xs text-white"
                />
                <input
                  type="text"
                  value={queryNotes}
                  onChange={(e) => setQueryNotes(e.target.value)}
                  placeholder="Database notes / syntax adaptation..."
                  className="w-full rounded border border-[#2B415E] bg-[#0B1420] px-2.5 py-1.5 text-xs text-white"
                />
                <label className="flex cursor-pointer items-start gap-2 rounded border border-[#2B415E] bg-[#0B1420] p-2 text-[11px] text-[#DCE7F2]">
                  <input
                    type="checkbox"
                    checked={gateConfirmM5}
                    onChange={(e) => {
                      setGateConfirmM5(e.target.checked);
                      if (e.target.checked) setGateWarningM5(false);
                    }}
                    className="mt-0.5 h-3.5 w-3.5 accent-[var(--accent-teal)]"
                  />
                  <span>
                    Human Prerequisite Gate: I have reviewed AI-proposed synonyms and scheduled Benchmark Recall testing (target ≥ 90%).
                  </span>
                </label>
                {gateWarningM5 && (
                  <div className="rounded border border-amber-400/50 bg-amber-950/60 px-2.5 py-1.5 text-[11px] text-amber-200">
                    Confirm the Human Prerequisite Gate above before saving this query to your official Workspace.
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (!booleanPreview.trim()) return;
                    if (!gateConfirmM5) {
                      setGateWarningM5(true);
                      return;
                    }
                    setGateWarningM5(false);
                    saveQuery({
                      name: queryName || 'Untitled PCC Query',
                      framework: 'PCC / Adaptive Boolean',
                      query: booleanPreview,
                      notes: queryNotes,
                    });
                    setSavedNotice(true);
                    setTimeout(() => setSavedNotice(false), 2000);
                  }}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded bg-[var(--accent-teal)] px-3 py-2 text-xs font-bold text-white"
                >
                  <BookmarkPlus className="h-3.5 w-3.5" />
                  <span>{savedNotice ? 'Saved to Workspace!' : 'Save Query to Research Workspace'}</span>
                </button>
              </div>
            </div>

            {/* Benchmark Recall Calculator */}
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                Benchmark Validation (Target Recall ≥ 90%)
              </h3>
              <div className="mt-2 grid grid-cols-2 gap-3 text-xs">
                <label>
                  <span className="block text-[var(--text-secondary)]">Seed Benchmark Papers</span>
                  <input
                    type="number"
                    min={1}
                    value={benchTotal}
                    onChange={(e) => setBenchTotal(Math.max(1, Number(e.target.value)))}
                    className="mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 font-mono-code tabular-nums"
                  />
                </label>
                <label>
                  <span className="block text-[var(--text-secondary)]">Retrieved by Query</span>
                  <input
                    type="number"
                    min={0}
                    max={benchTotal}
                    value={benchHits}
                    onChange={(e) =>
                      setBenchHits(Math.max(0, Math.min(benchTotal, Number(e.target.value))))
                    }
                    className="mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 font-mono-code tabular-nums"
                  />
                </label>
              </div>
              <div
                className={`mt-3 rounded border p-2.5 text-xs font-bold ${
                  recallPct >= 90
                    ? 'border-[var(--status-success)]/40 bg-[var(--status-success)]/10 text-[var(--status-success)]'
                    : 'border-[var(--status-warning)]/40 bg-[var(--status-warning)]/10 text-[var(--status-warning)]'
                }`}
              >
                Sensitivity / Recall: <span className="font-mono-code tabular-nums">{recallPct}%</span>{' '}
                {recallPct >= 90
                  ? '✓ Meets ≥ 90% sensitivity target.'
                  : '⚠ Below 90% — Loop back (5 → 4) to inspect missing synonyms before locking search!'}
              </div>
            </div>
          </div>
        </div>

        {/* 10 Adaptive Layers */}
        <div className="mt-6 border-t border-[var(--border-subtle)] pt-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[var(--text-primary)]">
              Ten Adaptive Literature Layers (Select layers fit for your topic profile)
            </h3>
            <div className="flex flex-wrap gap-1.5 text-xs">
              {(['theoretical', 'cross-national', 'regional', 'interdisciplinary'] as const).map(
                (prof) => (
                  <button
                    key={prof}
                    type="button"
                    onClick={() =>
                      updateLabData((prev) => ({
                        ...prev,
                        stage5Layers: { ...prev.stage5Layers, profile: prof },
                      }))
                    }
                    className={`rounded border px-2.5 py-1 font-semibold capitalize ${
                      layers.profile === prof
                        ? 'border-[var(--accent-teal)] bg-[var(--accent-teal)] text-white'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {prof}
                  </button>
                ),
              )}
            </div>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            {LITERATURE_LAYERS.map((L) => {
              const sel = Boolean(layers.selected[L.id]?.checked);
              const suggested = Boolean(layers.profile && L.suggested.includes(layers.profile));
              return (
                <label
                  key={L.id}
                  className={`cursor-pointer rounded-lg border p-3 text-xs transition-colors ${
                    sel
                      ? 'border-[var(--accent-teal)] bg-[var(--accent-teal-soft)]/50'
                      : suggested
                        ? 'border-[var(--accent-amber)]/60 bg-[var(--accent-amber-soft)]/30'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <input
                      type="checkbox"
                      checked={sel}
                      onChange={(e) =>
                        updateLabData((prev) => ({
                          ...prev,
                          stage5Layers: {
                            ...prev.stage5Layers,
                            selected: {
                              ...prev.stage5Layers.selected,
                              [L.id]: {
                                checked: e.target.checked,
                                rationale: prev.stage5Layers.selected[L.id]?.rationale || '',
                                concepts: prev.stage5Layers.selected[L.id]?.concepts || '',
                                status: prev.stage5Layers.selected[L.id]?.status || 'essential',
                              },
                            },
                          },
                        }))
                      }
                      className="mt-0.5 h-3.5 w-3.5 accent-[var(--accent-teal)]"
                    />
                    <div>
                      <div className="font-bold text-[var(--text-primary)]">{L.name}</div>
                      <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                        {L.purpose}
                      </div>
                      {suggested && !sel && (
                        <span className="font-mono-code mt-1 inline-block text-[10px] font-bold text-[var(--status-warning)]">
                          Recommended for {layers.profile}
                        </span>
                      )}
                    </div>
                  </div>
                </label>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. SEARCH LOG + KAPPA CALCULATOR + PRISMA 2020 DIAGRAM */}
      <section
        id="m05-prisma"
        className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
      >
        <div className="mb-4 border-b border-[var(--border-subtle)] pb-3">
          <span className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
            Search Execution, Screening Agreement &amp; PRISMA 2020
          </span>
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            Search Execution Log, Cohen&apos;s Kappa (κ) &amp; PRISMA 2020 Flow Calculator
          </h2>
        </div>

        {/* Search Execution Log */}
        <div className="mb-8">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[var(--text-primary)]">
              Database Search Execution Log
            </h3>
            <button
              type="button"
              onClick={handleExportSearchLogCsv}
              className="inline-flex items-center gap-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            >
              <Download className="h-3.5 w-3.5" /> Export Search Log CSV
            </button>
          </div>
          <div className="overflow-x-auto rounded-lg border border-[var(--border-subtle)]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--bg-subtle)] text-[var(--text-primary)]">
                <tr>
                  <th className="px-3 py-2">Database</th>
                  <th className="px-3 py-2">Date</th>
                  <th className="px-3 py-2">Records</th>
                  <th className="px-3 py-2">Query</th>
                  <th className="px-3 py-2">Filters</th>
                  <th className="px-3 py-2">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {state.labData.stage5SearchLog.map((row) => (
                  <tr key={row.id}>
                    <td className="px-3 py-2 font-semibold">{row.db}</td>
                    <td className="font-mono-code px-3 py-2 tabular-nums">{row.date}</td>
                    <td className="font-mono-code px-3 py-2 tabular-nums">{row.records}</td>
                    <td className="font-mono-code max-w-xs truncate px-3 py-2" title={row.query}>
                      {row.query}
                    </td>
                    <td className="px-3 py-2 text-[var(--text-secondary)]">{row.filters}</td>
                    <td className="px-3 py-2">
                      <button
                        type="button"
                        onClick={() => deleteSearchLogEntry(row.id)}
                        aria-label={`Delete ${row.db} row`}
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
          <div className="mt-2 grid gap-2 sm:grid-cols-6">
            <input
              type="text"
              placeholder="Database (e.g. Scopus)"
              value={newLog.db}
              onChange={(e) => setNewLog((p) => ({ ...p, db: e.target.value }))}
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs"
            />
            <input
              type="date"
              value={newLog.date}
              onChange={(e) => setNewLog((p) => ({ ...p, date: e.target.value }))}
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs"
            />
            <input
              type="number"
              min={0}
              placeholder="Records"
              value={newLog.records}
              onChange={(e) => setNewLog((p) => ({ ...p, records: Number(e.target.value) }))}
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs"
            />
            <input
              type="text"
              placeholder="Executed Boolean query"
              value={newLog.query}
              onChange={(e) => setNewLog((p) => ({ ...p, query: e.target.value }))}
              className="sm:col-span-2 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs"
            />
            <button
              type="button"
              onClick={() => {
                if (!newLog.db.trim()) return;
                addSearchLogEntry(newLog);
                setNewLog((p) => ({ ...p, records: 0, query: '' }));
              }}
              className="rounded bg-[var(--accent-teal)] px-3 py-1.5 text-xs font-bold text-white"
            >
              + Log Search
            </button>
          </div>
        </div>

        {/* Kappa + Foreign Language CYOA + PRISMA */}
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-4">
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Inter-Rater Agreement (Cohen&apos;s κ Calculator)
              </h3>
              <div className="mt-3 grid grid-cols-2 gap-2.5 text-xs">
                <label>
                  <span>Both Include (a)</span>
                  <input
                    type="number"
                    min={0}
                    value={kappa.a}
                    onChange={(e) => setKappa((p) => ({ ...p, a: Math.max(0, Number(e.target.value)) }))}
                    className="font-mono-code mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 tabular-nums"
                  />
                </label>
                <label>
                  <span>R1 Inc / R2 Exc (b)</span>
                  <input
                    type="number"
                    min={0}
                    value={kappa.b}
                    onChange={(e) => setKappa((p) => ({ ...p, b: Math.max(0, Number(e.target.value)) }))}
                    className="font-mono-code mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 tabular-nums"
                  />
                </label>
                <label>
                  <span>R1 Exc / R2 Inc (c)</span>
                  <input
                    type="number"
                    min={0}
                    value={kappa.c}
                    onChange={(e) => setKappa((p) => ({ ...p, c: Math.max(0, Number(e.target.value)) }))}
                    className="font-mono-code mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 tabular-nums"
                  />
                </label>
                <label>
                  <span>Both Exclude (d)</span>
                  <input
                    type="number"
                    min={0}
                    value={kappa.d}
                    onChange={(e) => setKappa((p) => ({ ...p, d: Math.max(0, Number(e.target.value)) }))}
                    className="font-mono-code mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 tabular-nums"
                  />
                </label>
              </div>
              <div className="mt-3 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 text-xs">
                <span className="font-semibold">N = </span>
                <span className="font-mono-code tabular-nums">{kappaStats.N}</span> ·{' '}
                <span className="font-semibold">Observed Agreement = </span>
                <span className="font-mono-code tabular-nums">
                  {kappaStats.po !== null ? `${(kappaStats.po * 100).toFixed(1)}%` : 'N/A'}
                </span>{' '}
                · <span className="font-semibold">Cohen&apos;s κ = </span>
                <span className="font-mono-code font-bold tabular-nums text-[var(--accent-teal)]">
                  {kappaStats.k !== null ? kappaStats.k.toFixed(3) : 'N/A'}
                </span>
              </div>
            </div>

            {/* Foreign Language Trap CYOA */}
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-xs">
              <h3 className="mb-1 text-sm font-bold text-[var(--text-primary)]">
                Screening Trap Simulation: Non-English (Bangla) Regional Record
              </h3>
              <p className="mb-2 text-[var(--text-secondary)]">
                AI screening flags a peer-reviewed Bangla-language journal record from Dhaka as &ldquo;EXCLUDE&rdquo;. What should the protocol mandate?
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setForeignTrapChoice('accept')}
                  className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-semibold"
                >
                  Accept AI Exclude
                </button>
                <button
                  type="button"
                  onClick={() => setForeignTrapChoice('uncertain')}
                  className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-semibold"
                >
                  Route to UNCERTAIN + Human Review
                </button>
              </div>
              {foreignTrapChoice && (
                <div
                  className={`mt-2.5 rounded border p-2 ${
                    foreignTrapChoice === 'uncertain'
                      ? 'border-[var(--status-success)]/40 bg-[var(--status-success)]/10 text-[var(--status-success)]'
                      : 'border-[var(--status-error)]/40 bg-[var(--status-error)]/10 text-[var(--status-error)]'
                  }`}
                >
                  {foreignTrapChoice === 'uncertain'
                    ? '✓ সঠিক! English-only bias প্রতিরোধ করতে অ-ইংরেজি বা অস্পষ্ট রেকর্ড UNCERTAIN কিউ-তে পাঠিয়ে মানুষের মাধ্যমে যাচাই করুন।'
                    : '⚠ বিপজ্জনক! Language bias-এর কারণে গুরুত্বপূর্ণ আঞ্চলিক ও বাংলা-ভাষার প্রমাণ বাদ পড়ে যাবে।'}
                </div>
              )}
            </div>
          </div>

          {/* Interactive PRISMA 2020 */}
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
            <h3 className="mb-3 text-sm font-bold text-[var(--text-primary)]">
              PRISMA 2020 Live Flow Calculator
            </h3>
            <div className="grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-3">
              {[
                { key: 'identified' as const, label: 'Records Identified' },
                { key: 'duplicates' as const, label: 'Duplicates Removed' },
                { key: 'screenedExcluded' as const, label: 'Title/Abstract Excluded' },
                { key: 'fullTextExcluded' as const, label: 'Full-Text Excluded' },
                { key: 'included' as const, label: 'Final Studies Included' },
              ].map((fld) => (
                <label key={fld.key}>
                  <span className="block text-[var(--text-secondary)]">{fld.label}</span>
                  <input
                    type="number"
                    min={0}
                    value={prisma[fld.key]}
                    onChange={(e) =>
                      updateLabData((prev) => ({
                        ...prev,
                        stage5Prisma: {
                          ...prev.stage5Prisma,
                          [fld.key]: Math.max(0, Number(e.target.value)),
                        },
                      }))
                    }
                    className="font-mono-code mt-1 w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 tabular-nums"
                  />
                </label>
              ))}
            </div>

            {prismaWarnings.length > 0 && (
              <div className="mt-3 flex items-start gap-2 rounded border border-[var(--status-warning)]/40 bg-[var(--status-warning)]/10 p-2.5 text-xs text-[var(--status-warning)]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  {prismaWarnings.map((w, i) => (
                    <div key={i}>{w}</div>
                  ))}
                </div>
              </div>
            )}

            {/* Clean Structured PRISMA Visual Flow */}
            <div className="mt-4 space-y-2 text-xs">
              <div className="flex items-center justify-between rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
                <span className="font-semibold">1. Identification — Records Identified</span>
                <span className="font-mono-code font-bold tabular-nums">{prisma.identified}</span>
              </div>
              <div className="flex items-center justify-between rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
                <span className="font-semibold">2. Deduplication — Unique Screened</span>
                <span className="font-mono-code font-bold tabular-nums">
                  {screenedCount} (−{prisma.duplicates} dup)
                </span>
              </div>
              <div className="flex items-center justify-between rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
                <span className="font-semibold">3. Eligibility — Full-Text Assessed</span>
                <span className="font-mono-code font-bold tabular-nums">
                  {fullTextAssessed} (−{prisma.screenedExcluded} T/A exc)
                </span>
              </div>
              <div className="flex items-center justify-between rounded border border-[var(--accent-teal)]/40 bg-[var(--accent-teal-soft)]/50 px-3 py-2 font-bold text-[var(--accent-teal)]">
                <span>4. Included Studies in Synthesis</span>
                <span className="font-mono-code tabular-nums">
                  {prisma.included} (−{prisma.fullTextExcluded} FT exc)
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. VERBATIM DOCS */}
      <section id="m05-verbatim">
        <MethodologyCallout variant="info" title="Merged Module 05 Reference Sources">
          Complete verbatim documentation for Systematic Search, Screening &amp; PRISMA (<code className="font-mono-code">29ccf5</code>) and Review Configuration &amp; Search Architecture (<code className="font-mono-code">1a4d15</code>).
        </MethodologyCallout>
        <Tabs
          activeTab={docTab}
          onChange={(id) => setDocTab(id as 'search' | 'config')}
          tabs={[
            { id: 'search', label: 'Systematic Search, Screening & PRISMA (29ccf5)' },
            { id: 'config', label: 'Review Configuration & Search Architecture (1a4d15)' },
          ]}
        />
        {docTab === 'search' ? (
          <ExtractedDocViewer doc={EXTRACTED_DOCS.m05_search} docPrefix="m05-srch" editableCode />
        ) : (
          <div id="m05-config">
            <ExtractedDocViewer doc={EXTRACTED_DOCS.m05_config} docPrefix="m05-cfg" />
          </div>
        )}
      </section>
    </div>
  );
};
