import React, { useState } from 'react';
import {
  AlertTriangle,
  Download,
  FileCode2,
  FlaskConical,
} from 'lucide-react';
import { WORKED_CASES_5 } from '../../data/hllrCasesAndLabs';
import type { HllrWorkspaceState, WorkedCaseId, WorkedCaseSpec } from '../../types/hllr';
import { CodeSandboxWorkbench } from './CodeSandboxWorkbench';
import { buildRQuartoReproBundle } from '../../utils/rQuartoExporter';
import { downloadZipArchive } from '../../utils/zipArchive';
import { useWorkspace } from '../../state/WorkspaceContext';

function CaseVisualizerChart({ workedCase }: { workedCase: WorkedCaseSpec }) {
  if (workedCase.chartType === 'line-alignment') {
    // Plot ideal_diff_china across 2014, 2018, 2022 for BGD, KEN, BRA, ETH
    const countries = ['BGD', 'KEN', 'ETH', 'BRA'];
    const colors = ['#176B65', '#D6A34A', '#3268A8', '#B64040'];
    const years = [2014, 2018, 2022];
    return (
      <svg viewBox="0 0 420 170" className="h-44 w-full" role="img" aria-label="UNGA Ideal Point Convergence Chart">
        <line x1="45" y1="20" x2="45" y2="135" stroke="var(--border-strong)" strokeWidth="1" />
        <line x1="45" y1="135" x2="390" y2="135" stroke="var(--border-strong)" strokeWidth="1" />
        {years.map((yr, i) => (
          <text key={yr} x={70 + i * 140} y="152" fontSize="10" fill="var(--text-muted)" textAnchor="middle">
            {yr}
          </text>
        ))}
        <text x="14" y="30" fontSize="9" fill="var(--text-muted)">0.70</text>
        <text x="14" y="135" fontSize="9" fill="var(--text-muted)">0.20</text>
        {countries.map((iso, cIdx) => {
          const pts = years.map((yr, yIdx) => {
            const row = workedCase.rows.find((r) => r.iso3 === iso && r.year === yr);
            const val = Number(row?.ideal_diff_china ?? 0.5);
            const x = 70 + yIdx * 140;
            const y = 135 - ((val - 0.2) / 0.55) * 110;
            return { x, y, val };
          });
          const pathD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
          return (
            <g key={iso}>
              <path d={pathD} fill="none" stroke={colors[cIdx]} strokeWidth="2.2" />
              {pts.map((p, i) => (
                <circle key={i} cx={p.x} cy={p.y} r="3.2" fill={colors[cIdx]} />
              ))}
              <text x={365} y={24 + cIdx * 16} fontSize="10" fontWeight="bold" fill={colors[cIdx]}>
                {iso}
              </text>
            </g>
          );
        })}
      </svg>
    );
  }

  if (workedCase.chartType === 'bar-admin2') {
    return (
      <svg viewBox="0 0 420 175" className="h-44 w-full" role="img" aria-label="Coastal Bangladesh Upazila Aid Equity vs Patronage Chart">
        <line x1="95" y1="15" x2="95" y2="150" stroke="var(--border-strong)" strokeWidth="1" />
        {workedCase.rows.map((r, i) => {
          const y = 18 + i * 16;
          const eqW = Number(r.aid_equity_score) * 240;
          return (
            <g key={String(r.upazila)}>
              <text x="90" y={y + 10} fontSize="9.5" textAnchor="end" fill="var(--text-primary)">
                {String(r.upazila)}
              </text>
              <rect x="98" y={y + 2} width={eqW} height="9" rx="2" fill="var(--accent-teal)" />
              <text x={104 + eqW} y={y + 10} fontSize="9" fill="var(--text-secondary)">
                {Number(r.aid_equity_score).toFixed(2)}
              </text>
            </g>
          );
        })}
        <text x="215" y="166" fontSize="9.5" fill="var(--text-muted)" textAnchor="middle">
          Admin-2 Adaptation Aid Equity Score (0–1)
        </text>
      </svg>
    );
  }

  if (workedCase.chartType === 'polarity-compare') {
    return (
      <svg viewBox="0 0 420 165" className="h-44 w-full" role="img" aria-label="Naive LLM Bias vs DSL Gold Estimate Comparison">
        <rect x="55" y="42" width="120" height="72" rx="4" fill="var(--status-warning)" opacity="0.85" />
        <text x="115" y="34" fontSize="10" fontWeight="bold" fill="var(--status-warning)" textAnchor="middle">
          Naive LLM Diff: +32.0
        </text>
        <text x="115" y="132" fontSize="9.5" fill="var(--text-secondary)" textAnchor="middle">
          Rural False Negatives Inflated
        </text>
        <rect x="235" y="25" width="120" height="89" rx="4" fill="var(--accent-teal)" opacity="0.9" />
        <text x="295" y="18" fontSize="10" fontWeight="bold" fill="var(--accent-teal)" textAnchor="middle">
          Human Gold / DSL: +51.7
        </text>
        <text x="295" y="132" fontSize="9.5" fill="var(--text-secondary)" textAnchor="middle">
          Debiased via Human Gold Sample
        </text>
        <line x1="30" y1="114" x2="390" y2="114" stroke="var(--border-strong)" strokeWidth="1" />
      </svg>
    );
  }

  if (workedCase.chartType === 'sanctions-panel') {
    const years = [2019, 2021, 2022, 2023];
    const hubs = ['Hub-Alpha', 'Hub-Beta', 'Control-Ref'];
    const colors = ['#176B65', '#D6A34A', '#64748B'];
    return (
      <svg viewBox="0 0 420 170" className="h-44 w-full" role="img" aria-label="Sanctions Trade Rerouting DiD Trajectory">
        <line x1="45" y1="15" x2="45" y2="135" stroke="var(--border-strong)" strokeWidth="1" />
        <line x1="45" y1="135" x2="395" y2="135" stroke="var(--border-strong)" strokeWidth="1" />
        <line x1="210" y1="15" x2="210" y2="135" stroke="var(--status-error)" strokeDasharray="3 3" strokeWidth="1.2" />
        <text x="214" y="26" fontSize="9" fill="var(--status-error)">2022 Sanctions Shock</text>
        {years.map((yr, i) => (
          <text key={yr} x={75 + i * 95} y="152" fontSize="10" fill="var(--text-muted)" textAnchor="middle">
            {yr}
          </text>
        ))}
        {hubs.map((hub, idx) => {
          const pts = years.map((yr, i) => {
            const row = workedCase.rows.find((r) => r.transit_hub === hub && r.year === yr);
            const v = Number(row?.intermed_trade_musd ?? 120);
            return { x: 75 + i * 95, y: 135 - (v / 400) * 110 };
          });
          const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
          return (
            <g key={hub}>
              <path d={d} fill="none" stroke={colors[idx]} strokeWidth="2.2" />
              {pts.map((p, i) => (
                <circle key={i} cx={p.x} cy={p.y} r="3" fill={colors[idx]} />
              ))}
              <text x="355" y={28 + idx * 14} fontSize="9.5" fontWeight="bold" fill={colors[idx]}>
                {hub}
              </text>
            </g>
          );
        })}
      </svg>
    );
  }

  // PRISMA funnel bar chart
  const stages = [
    { label: 'Identified', val: 10, color: '#3268A8' },
    { label: 'Deduplicated', val: 8, color: '#D6A34A' },
    { label: 'Screened Excl.', val: 3, color: '#B64040' },
    { label: 'Included (PDF Verified)', val: 5, color: '#176B65' },
  ];
  return (
    <svg viewBox="0 0 420 165" className="h-44 w-full" role="img" aria-label="15-Stage SLR PRISMA Flow Counts">
      {stages.map((st, i) => (
        <g key={st.label}>
          <text x="135" y={34 + i * 32} fontSize="10" textAnchor="end" fill="var(--text-primary)">
            {st.label}
          </text>
          <rect x="145" y={22 + i * 32} width={st.val * 22} height="16" rx="3" fill={st.color} />
          <text x={152 + st.val * 22} y={34 + i * 32} fontSize="10" fontWeight="bold" fill="var(--text-primary)">
            {st.val}
          </text>
        </g>
      ))}
    </svg>
  );
}

export const WorkedCasesView: React.FC<{
  hllr: HllrWorkspaceState;
  onUpdateHllr: (patch: Partial<HllrWorkspaceState>) => void;
}> = ({ hllr, onUpdateHllr }) => {
  const { state } = useWorkspace();
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [showRQuarto, setShowRQuarto] = useState(false);

  const activeCase =
    WORKED_CASES_5.find((c) => c.id === hllr.selectedCaseId) || WORKED_CASES_5[0];

  const handleExportRQuarto = async () => {
    const bundle = await buildRQuartoReproBundle({
      workedCase: activeCase,
      researcherName: state.labData.configSheet.researcherName || 'Lead Researcher',
      aiRoleSummary: 'Roles 1–6 active (Role 7 Decision-Maker blocked)',
      disclosureEntries: state.labData.stage8AiLog.map((e) => ({
        stage: e.stage,
        tool: e.tool,
        task: e.task,
        verification: e.verification,
      })),
    });

    const zipEntries = [
      ...bundle.files.map((f) => ({ path: f.fileName, content: f.content })),
      {
        path: 'MANIFEST.sha256.txt',
        content: `Bundle: ${bundle.bundleTitle}\nGenerated: ${bundle.generatedAt}\nCombined-SHA256: ${bundle.manifestSha256}\nFiles:\n${bundle.files.map((f) => `- ${f.fileName}`).join('\n')}\n`,
      },
    ];
    const { byteLength } = downloadZipArchive(`${bundle.bundleTitle}.zip`, zipEntries);
    setExportStatus(
      `Exported ${bundle.bundleTitle}.zip (${zipEntries.length} files, ${(byteLength / 1024).toFixed(1)} KB, SHA-256: ${bundle.manifestSha256.slice(0, 14)}...).`,
    );
  };

  return (
    <div className="space-y-5">
      {/* Case Picker Strip */}
      <div className="flex flex-wrap gap-2">
        {WORKED_CASES_5.map((wc) => {
          const selected = wc.id === activeCase.id;
          return (
            <button
              key={wc.id}
              type="button"
              onClick={() => onUpdateHllr({ selectedCaseId: wc.id as WorkedCaseId })}
              className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                selected
                  ? 'border-[var(--accent-teal)] bg-[var(--accent-teal)] text-white'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
              }`}
            >
              <div className="font-mono-code text-[10px] font-bold uppercase opacity-80">
                Case {wc.number} · {wc.activeLayers.join(' · ')}
              </div>
              <div className="mt-0.5 font-bold">{wc.title.replace(/^Case \d+\s*·\s*/, '')}</div>
            </button>
          );
        })}
      </div>

      {/* Case Overview + Visualizer Split */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:col-span-7">
          <div className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
            {activeCase.disciplineFocus}
          </div>
          <h3 className="font-display mt-1 text-base font-bold text-[var(--text-primary)]">
            {activeCase.title}
          </h3>
          <p className="font-serif-academic mt-2 text-sm text-[var(--text-primary)]">
            <strong>Research Question:</strong> {activeCase.researchQuestion}
          </p>
          <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
            <strong>Epistemological Stance:</strong> {activeCase.epistemologicalStance}
          </p>

          <div className="mt-4 space-y-1.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
              Layer-by-Layer Execution Walkthrough
            </div>
            {activeCase.layerWalkthrough.map((step, i) => (
              <div key={`${step.layer}-${i}`} className="flex items-start gap-2 text-xs">
                <span className="font-mono-code shrink-0 font-bold text-[var(--accent-teal)]">
                  {step.layer}
                </span>
                <span className="text-[var(--text-primary)]">{step.action}</span>
              </div>
            ))}
          </div>

          <div className="mt-4 flex items-start gap-2 rounded-lg border border-[var(--status-warning)]/40 bg-[var(--status-warning-soft)]/50 p-3 text-xs">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-warning)]" />
            <div>
              <strong>Methodological Guardrail:</strong> {activeCase.methodologicalGuardrail}
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--text-primary)]">
                <FlaskConical className="h-4 w-4 text-[var(--accent-teal)]" />
                <span>Empirical Pattern Preview</span>
              </div>
              <span className="font-mono-code text-[11px] text-[var(--text-muted)]">
                {activeCase.datasetName.split(' ')[0]}
              </span>
            </div>
            <div className="mt-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
              <CaseVisualizerChart workedCase={activeCase} />
            </div>
            <p className="mt-2 text-[11px] text-[var(--text-secondary)]">
              {activeCase.datasetSourceNote}
            </p>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-3">
            <button
              type="button"
              onClick={() => void handleExportRQuarto()}
              className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent-teal)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-teal-hover)]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export R + Quarto (.zip)</span>
            </button>
            <button
              type="button"
              onClick={() => setShowRQuarto((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            >
              <FileCode2 className="h-3.5 w-3.5 text-[var(--accent-teal)]" />
              <span>{showRQuarto ? 'Hide R / .qmd Source' : 'Inspect R & Quarto'}</span>
            </button>
          </div>

          {exportStatus ? (
            <p className="mt-2 text-[11px] font-medium text-[var(--status-success)]">
              {exportStatus}
            </p>
          ) : null}
        </div>
      </div>

      {showRQuarto ? (
        <div className="grid grid-cols-1 gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 lg:grid-cols-2">
          <div>
            <div className="mb-1.5 text-xs font-bold text-[var(--text-primary)]">
              Exportable R Script (`02_analysis_pipeline.R`)
            </div>
            <pre className="font-mono-code max-h-60 overflow-auto rounded-lg bg-[var(--bg-code)] p-3 text-[11px] text-[#E6EFF8]">
              {activeCase.rScript}
            </pre>
          </div>
          <div>
            <div className="mb-1.5 text-xs font-bold text-[var(--text-primary)]">
              Exportable Quarto Manuscript (`manuscript_report.qmd`)
            </div>
            <pre className="font-mono-code max-h-60 overflow-auto rounded-lg bg-[var(--bg-code)] p-3 text-[11px] text-[#E6EFF8]">
              {activeCase.quartoTemplate}
            </pre>
          </div>
        </div>
      ) : null}

      {/* Live Browser SQL & Python Workbench */}
      <CodeSandboxWorkbench
        title={`Hands-On Execution Lab · Case ${activeCase.number}`}
        initialLanguage="python"
        sqlCode={activeCase.sqlScript}
        pythonCode={activeCase.pythonScript}
        tableName={activeCase.tableName}
        columns={activeCase.columns}
        rows={activeCase.rows}
        assertions={activeCase.assertions}
      />
    </div>
  );
};
