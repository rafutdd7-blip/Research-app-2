import React, { useRef, useState } from 'react';
import { Download, RotateCcw, Terminal } from 'lucide-react';
import { EXTRACTED_DOCS } from '../data/searchIndex';
import { useWorkspace } from '../state/WorkspaceContext';
import { downloadTextFile } from '../utils/export';
import { ExtractedDocViewer } from '../components/common/AstRenderer';
import { ChecklistPanel } from '../components/common/ChecklistPanel';
import { EvidenceStatusTag } from '../components/common/EvidenceStatusTag';
import { MethodologyCallout } from '../components/common/MethodologyCallout';

const DUP_PAIRS = [
  { id: 'DUP-001', a: 'SRC-001', b: 'SRC-014', evidence: 'Exact DOI match (10.1016/j.gloenvcha.2020.102xxx)' },
  { id: 'DUP-002', a: 'SRC-003', b: 'SRC-021', evidence: 'Near-identical title (Jaro-Winkler ~0.03)' },
  { id: 'DUP-003', a: 'SRC-007', b: 'SRC-009', evidence: 'DOI match after normalization (https://doi.org/ prefix)' },
  { id: 'DUP-004', a: 'SRC-012', b: 'SRC-018', evidence: 'Same author + year + very similar title; no DOI' },
  { id: 'DUP-005', a: 'SRC-025', b: 'SRC-030', evidence: 'Same first author, similar title, different year (preprint vs published)' },
];

interface NetworkNode {
  id: string;
  label: string;
  cluster: string;
  x: number;
  y: number;
  r: number;
}

const INITIAL_NODES: NetworkNode[] = [
  { id: 'N1', label: 'Climate Mobility (n=24)', cluster: 'Core', x: 110, y: 110, r: 22 },
  { id: 'N2', label: 'Patronage Politics (n=16)', cluster: 'Governance', x: 260, y: 75, r: 19 },
  { id: 'N3', label: 'Adaptation Aid (n=19)', cluster: 'Policy', x: 265, y: 175, r: 20 },
  { id: 'N4', label: 'Char Land Tenure (n=11)', cluster: 'Local', x: 400, y: 120, r: 16 },
  { id: 'N5', label: 'Disaster Equity (n=14)', cluster: 'Justice', x: 150, y: 205, r: 17 },
];

const EDGES = [
  ['N1', 'N2'],
  ['N1', 'N3'],
  ['N1', 'N5'],
  ['N2', 'N3'],
  ['N2', 'N4'],
  ['N3', 'N4'],
  ['N3', 'N5'],
];

const CAPSTONE_STEPS = [
  { id: 'cap-1', label: '1. Initialize renv::init() and lock package versions in renv.lock' },
  { id: 'cap-2', label: '2. Import raw RIS / CSV exports from 01_raw_searches/ without editing originals' },
  { id: 'cap-3', label: '3. Normalize DOIs, titles & run fuzzy deduplication (revtools / synthesisr)' },
  { id: 'cap-4', label: '4. Audit every fuzzy borderline duplicate pair manually (DUP-001..N log)' },
  { id: 'cap-5', label: '5. Compute screening inter-rater Cohen’s Kappa (irr::kappa2)' },
  { id: 'cap-6', label: '6. Run thematic / keyword co-occurrence mapping (bibliometrix / quanteda)' },
  { id: 'cap-7', label: '7. Render reproducible Quarto manuscript tables & PRISMA figures into 07_outputs/' },
  { id: 'cap-8', label: '8. Export sessionInfo() and verify script execution end-to-end on clean R session' },
];

export const Module07RLab: React.FC = () => {
  const { state, updateLabData } = useWorkspace();
  const [skillFilter, setSkillFilter] = useState<'All' | 'Beginner' | 'Intermediate' | 'Advanced'>('All');
  const [nodes, setNodes] = useState<NetworkNode[]>(INITIAL_NODES);
  const [dragId, setDragId] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string>('N1');
  const svgRef = useRef<SVGSVGElement | null>(null);

  const dupDecisions = state.labData.stage7DupDecisions;

  const dupCounts = {
    dup: DUP_PAIRS.filter((d) => dupDecisions[d.id] === 'duplicate').length,
    nondup: DUP_PAIRS.filter((d) => dupDecisions[d.id] === 'not-duplicate').length,
    manual: DUP_PAIRS.filter((d) => dupDecisions[d.id] === 'manual').length,
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragId || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const x = Math.max(30, Math.min(470, ((e.clientX - rect.left) / rect.width) * 500));
    const y = Math.max(30, Math.min(230, ((e.clientY - rect.top) / rect.height) * 260));
    setNodes((prev) => prev.map((n) => (n.id === dragId ? { ...n, x, y } : n)));
  };

  const handleExportDupLog = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      decisions: dupDecisions,
      pairs: DUP_PAIRS,
    };
    downloadTextFile(
      'stage7_duplicate_audit_log.json',
      JSON.stringify(payload, null, 2),
      'application/json;charset=utf-8',
    );
  };

  const activeNode = nodes.find((n) => n.id === selectedNodeId) || nodes[0];

  return (
    <div className="space-y-8">
      <MethodologyCallout variant="warn" title="Simulated Preview Notice (No Live R Kernel in Browser)">
        Browser-based code previews and outputs in Module 07 represent <strong>SIMULATED PREVIEW</strong> illustrations. Execute all R deduplication, Kappa, and bibliometric scripts locally inside your reproducible RStudio / Positron project (<code className="font-mono-code">renv::snapshot()</code>).
      </MethodologyCallout>

      {/* 1. SKILL FILTER & DUPLICATE DECISION REGISTER */}
      <section
        id="m07-dedup"
        className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
          <div>
            <span className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
              Computational SLR Audit · Stage 7
            </span>
            <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
              Duplicate Audit Register &amp; Draggable Bibliometric Co-Occurrence Network
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(['All', 'Beginner', 'Intermediate', 'Advanced'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setSkillFilter(lvl)}
                className={`rounded border px-2.5 py-1 text-xs font-semibold ${
                  skillFilter === lvl
                    ? 'border-[var(--accent-teal)] bg-[var(--accent-teal)] text-white'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)]'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Duplicate Decision Register */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[var(--text-primary)]">
                Human Duplicate Verification Queue
              </h3>
              <button
                type="button"
                onClick={handleExportDupLog}
                className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs font-semibold"
              >
                <Download className="h-3.5 w-3.5" /> Export Audit JSON
              </button>
            </div>
            <div className="space-y-2.5">
              {DUP_PAIRS.map((d) => {
                const dec = dupDecisions[d.id] || '';
                return (
                  <div
                    key={d.id}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs"
                  >
                    <div className="mb-1 flex items-center justify-between">
                      <span className="font-mono-code font-bold text-[var(--text-primary)]">
                        {d.id}: {d.a} ↔ {d.b}
                      </span>
                      <EvidenceStatusTag
                        status={dec ? 'human-approved' : 'unverified'}
                        customLabel={dec ? dec.toUpperCase() : 'Pending audit'}
                      />
                    </div>
                    <p className="mb-2 text-[var(--text-secondary)]">{d.evidence}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { val: 'duplicate', label: 'Remove Duplicate' },
                        { val: 'not-duplicate', label: 'Keep Both (Distinct)' },
                        { val: 'manual', label: 'Escalate Manual PDF Check' },
                      ].map((opt) => (
                        <button
                          key={opt.val}
                          type="button"
                          onClick={() =>
                            updateLabData((prev) => ({
                              ...prev,
                              stage7DupDecisions: {
                                ...prev.stage7DupDecisions,
                                [d.id]: prev.stage7DupDecisions[d.id] === opt.val ? '' : opt.val,
                              },
                            }))
                          }
                          className={`rounded border px-2 py-1 text-[11px] font-semibold ${
                            dec === opt.val
                              ? 'border-[var(--accent-teal)] bg-[var(--accent-teal)] text-white'
                              : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs">
              <strong>Audit Summary:</strong> Duplicate ={' '}
              <span className="font-mono-code tabular-nums">{dupCounts.dup}</span> · Keep Both ={' '}
              <span className="font-mono-code tabular-nums">{dupCounts.nondup}</span> · Manual Review ={' '}
              <span className="font-mono-code tabular-nums">{dupCounts.manual}</span>
            </div>
          </div>

          {/* Interactive Draggable Co-Citation Network SVG */}
          <div className="flex flex-col rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
            <div className="mb-2 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  Illustrative Co-Occurrence Network (Drag Nodes)
                </h3>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Illustrative bibliometric preview — click or drag nodes to inspect cluster connections.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNodes(INITIAL_NODES)}
                className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] font-semibold"
              >
                <RotateCcw className="h-3 w-3" /> Reset
              </button>
            </div>
            <svg
              ref={svgRef}
              viewBox="0 0 500 260"
              onPointerMove={handlePointerMove}
              onPointerUp={() => setDragId(null)}
              onPointerLeave={() => setDragId(null)}
              className="w-full touch-none rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
            >
              {EDGES.map(([aId, bId]) => {
                const a = nodes.find((n) => n.id === aId);
                const b = nodes.find((n) => n.id === bId);
                if (!a || !b) return null;
                return (
                  <line
                    key={`${aId}-${bId}`}
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke="#94A3B8"
                    strokeWidth="1.5"
                  />
                );
              })}
              {nodes.map((n) => {
                const isSel = n.id === selectedNodeId;
                return (
                  <g
                    key={n.id}
                    onPointerDown={() => {
                      setDragId(n.id);
                      setSelectedNodeId(n.id);
                    }}
                    className="cursor-grab active:cursor-grabbing"
                  >
                    <circle
                      cx={n.x}
                      cy={n.y}
                      r={n.r}
                      fill={isSel ? '#176B65' : '#101B2B'}
                      stroke="#D6A34A"
                      strokeWidth={isSel ? 2.5 : 1.5}
                    />
                    <text
                      x={n.x}
                      y={n.y + n.r + 13}
                      textAnchor="middle"
                      fontSize="10.5"
                      fontWeight="700"
                      fill="#101B2B"
                    >
                      {n.label}
                    </text>
                  </g>
                );
              })}
            </svg>
            <div className="mt-3 flex items-center justify-between rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs">
              <div>
                <strong className="text-[var(--accent-teal)]">{activeNode.label}</strong> · Cluster:{' '}
                <span>{activeNode.cluster}</span>
              </div>
              <span className="font-mono-code text-[11px] text-[var(--text-secondary)]">
                Simulated Illustrative Graph
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. CAPSTONE R REPRODUCIBILITY CHECKLIST */}
      <section id="m07-capstone">
        <ChecklistPanel
          checklistId="m07-capstone-steps"
          title="Module 07 Capstone 8-Step R Workflow Checklist"
          subtitle={`Active learning track filter: ${skillFilter}. Check each step as completed in your local R project.`}
          items={CAPSTONE_STEPS}
        />
      </section>

      {/* 3. VERBATIM DOC WITH EDITABLE R CODE SANDBOX */}
      <section id="m07-verbatim" className="space-y-4">
        <MethodologyCallout variant="info" title="Module 07 Full R Script Reference & Editable Previews (43a691)">
          All code blocks below support editing and Simulated Output Previews. Copy scripts to <code className="font-mono-code">06_r_scripts/</code> inside your local RStudio session for authentic execution.
        </MethodologyCallout>
        <ExtractedDocViewer doc={EXTRACTED_DOCS.m07_rlab} docPrefix="m07" editableCode />
      </section>
    </div>
  );
};
