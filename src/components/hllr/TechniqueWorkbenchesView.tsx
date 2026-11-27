import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  GitBranch,
  Scale,
  Sliders,
} from 'lucide-react';
import {
  ML_PARADIGM_ROWS,
  QUANT_METHODS_MATRIX,
  SLR_STAGES_15,
  TECHNIQUE_FAMILIES,
} from '../../data/hllrFramework';
import { WORKED_CASES_5 } from '../../data/hllrCasesAndLabs';
import {
  buildQcaTruthTable,
  computeDslBiasSimulation,
  directFuzzyCalibration,
} from '../../utils/dslAndQcaMath';

export const TechniqueWorkbenchesView: React.FC = () => {
  const [subTool, setSubTool] = useState<'qca' | 'dsl' | 'quant' | 'slr15'>('qca');

  // QCA interactive controls
  const [consThresh, setConsThresh] = useState(0.75);
  const [priThresh, setPriThresh] = useState(0.6);
  const [anchorCross, setAnchorCross] = useState(0.55);

  // DSL interactive controls
  const [totalDocs, setTotalDocs] = useState(1200);
  const [goldN, setGoldN] = useState(80);
  const [trueBeta, setTrueBeta] = useState(1.4);
  const [llmAcc, setLlmAcc] = useState(0.76);
  const [diffBias, setDiffBias] = useState(-0.45);

  const bdCase = WORKED_CASES_5[1]; // Coastal Bangladesh upazila governance

  const qcaResult = useMemo(() => {
    const cases = bdCase.rows.map((r) => ({
      id: String(r.upazila),
      label: String(r.upazila),
      conditions: {
        T_Transp: directFuzzyCalibration(Number(r.ward_transparency), 0.25, anchorCross, 0.85),
        N_NGO: directFuzzyCalibration(Number(r.ngo_density), 0.35, anchorCross, 0.88),
        P_NoPatron: 1 - directFuzzyCalibration(Number(r.patronage_index), 0.3, 0.6, 0.88),
      },
      outcome: directFuzzyCalibration(Number(r.aid_equity_score), 0.25, 0.55, 0.85),
    }));
    return buildQcaTruthTable(
      cases,
      ['T_Transp', 'N_NGO', 'P_NoPatron'],
      consThresh,
      priThresh,
    );
  }, [bdCase.rows, consThresh, priThresh, anchorCross]);

  const dslResult = useMemo(
    () =>
      computeDslBiasSimulation({
        totalDocs,
        goldSampleN: goldN,
        trueBeta,
        llmAccuracy: llmAcc,
        differentialBiasShift: diffBias,
      }),
    [totalDocs, goldN, trueBeta, llmAcc, diffBias],
  );

  return (
    <div className="space-y-6">
      {/* 6 Technique Families Overview */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
        {TECHNIQUE_FAMILIES.map((fam) => (
          <div
            key={fam.id}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
          >
            <div className="font-mono-code text-[11px] font-bold text-[var(--accent-teal)]">
              {fam.layers.join(' · ')}
            </div>
            <h3 className="font-display mt-0.5 text-sm font-bold text-[var(--text-primary)]">
              {fam.title}
            </h3>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">{fam.coreLogic}</p>
            <div className="mt-2 text-[11px] text-[var(--text-primary)]">
              <strong>Methods:</strong> {fam.representativeMethods.join(', ')}
            </div>
            <div className="mt-1.5 text-[11px] font-medium text-[var(--status-warning)]">
              <strong>Guardrail:</strong> {fam.failureBoundary}
            </div>
          </div>
        ))}
      </div>

      {/* Interactive Workbench Selector */}
      <div className="flex flex-wrap gap-1 border-b border-[var(--border-subtle)]">
        {[
          { id: 'qca', label: 'fsQCA Calibrator & Post-QCA Process Tracing' },
          { id: 'dsl', label: 'DSL Bias-Correction Estimator (Egami et al. 2023)' },
          { id: 'quant', label: 'Econometric & ML/DL Matrices (Tables 4–5)' },
          { id: 'slr15', label: '15-Stage SLR Pipeline (JBI vs PRISMA 2020)' },
        ].map((t) => {
          const active = subTool === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTool(t.id as typeof subTool)}
              className={`border-b-2 px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'border-[var(--accent-teal)] text-[var(--accent-teal)]'
                  : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* 1. fsQCA Lab */}
      {subTool === 'qca' ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:col-span-4">
            <div className="flex items-center gap-2">
              <Sliders className="h-4 w-4 text-[var(--accent-teal)]" />
              <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                Calibration &amp; Truth-Table Controls
              </h3>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              Calibrating Coastal Bangladesh Admin-2 governance conditions into fuzzy memberships using Ragin direct logistic calibration.
            </p>

            <label className="block text-xs">
              <div className="flex justify-between font-semibold">
                <span>Crossover Anchor (0.50 point)</span>
                <span className="font-mono-code tabular-nums">{anchorCross.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.4}
                max={0.75}
                step={0.05}
                value={anchorCross}
                onChange={(e) => setAnchorCross(Number(e.target.value))}
                className="mt-1 w-full accent-[var(--accent-teal)]"
              />
            </label>

            <label className="block text-xs">
              <div className="flex justify-between font-semibold">
                <span>Consistency Cutoff (incl.cut)</span>
                <span className="font-mono-code tabular-nums">{consThresh.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.6}
                max={0.95}
                step={0.05}
                value={consThresh}
                onChange={(e) => setConsThresh(Number(e.target.value))}
                className="mt-1 w-full accent-[var(--accent-teal)]"
              />
            </label>

            <label className="block text-xs">
              <div className="flex justify-between font-semibold">
                <span>PRI Cutoff (Simultaneous Subset Check)</span>
                <span className="font-mono-code tabular-nums">{priThresh.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.4}
                max={0.85}
                step={0.05}
                value={priThresh}
                onChange={(e) => setPriThresh(Number(e.target.value))}
                className="mt-1 w-full accent-[var(--accent-teal)]"
              />
            </label>

            {/* Post-QCA Process Tracing Picker */}
            <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-[var(--accent-teal)]">
                <GitBranch className="h-3.5 w-3.5" />
                <span>Post-QCA Process Tracing Selector</span>
              </div>
              <div>
                <span className="font-semibold text-[var(--text-primary)]">Typical Cases: </span>
                <span className="text-[var(--text-secondary)]">
                  {qcaResult.postQca.typicalCases.map((c) => c.label).join(', ') || 'None'}
                </span>
              </div>
              <div>
                <span className="font-semibold text-[var(--status-warning)]">
                  Deviant Coverage Cases:{' '}
                </span>
                <span className="text-[var(--text-secondary)]">
                  {qcaResult.postQca.deviantCoverageCases.map((c) => c.label).join(', ') || 'None'}
                </span>
              </div>
              <div>
                <span className="font-semibold text-[var(--status-error)]">
                  Deviant Consistency Cases:{' '}
                </span>
                <span className="text-[var(--text-secondary)]">
                  {qcaResult.postQca.deviantConsistencyCases.map((c) => c.label).join(', ') ||
                    'None'}
                </span>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:col-span-8">
            <h3 className="font-display mb-3 text-sm font-bold text-[var(--text-primary)]">
              Computed Truth Table (`aid_equity_score` Outcome)
            </h3>
            <table className="font-mono-code w-full border-collapse text-left text-xs tabular-nums">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-secondary)]">
                  <th className="py-2 pr-3">Configuration</th>
                  <th className="py-2 pr-3">n Cases</th>
                  <th className="py-2 pr-3">Cons.</th>
                  <th className="py-2 pr-3">PRI</th>
                  <th className="py-2 pr-3">Outcome</th>
                  <th className="py-2">Case Labels</th>
                </tr>
              </thead>
              <tbody>
                {qcaResult.rows.map((row) => (
                  <tr
                    key={row.configKey}
                    className={`border-b border-[var(--border-subtle)]/60 ${
                      row.outcomePresent ? 'bg-[var(--status-success-soft)]/35' : ''
                    }`}
                  >
                    <td className="py-2 pr-3 font-semibold text-[var(--text-primary)]">
                      {row.configKey}
                    </td>
                    <td className="py-2 pr-3">{row.nCases}</td>
                    <td className="py-2 pr-3">{row.consistency.toFixed(3)}</td>
                    <td className="py-2 pr-3">{row.pri.toFixed(3)}</td>
                    <td className="py-2 pr-3 font-semibold">
                      {row.classification === 'Sufficient' ? (
                        <span className="text-[var(--status-success)]">1 · Sufficient</span>
                      ) : row.nCases > 0 ? (
                        <span className="text-[var(--status-warning)]">0 · Contradictory</span>
                      ) : (
                        <span className="text-[var(--text-muted)]">? · Remainder</span>
                      )}
                    </td>
                    <td className="py-2 font-sans text-[11px] text-[var(--text-secondary)]">
                      {row.caseLabels.join(', ') || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {/* 2. DSL Bias-Correction Simulator */}
      {subTool === 'dsl' ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:col-span-5">
            <div className="flex items-center gap-2">
              <Scale className="h-4 w-4 text-[var(--accent-teal)]" />
              <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                DSL Parameters (Egami et al. 2023)
              </h3>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              Simulates downstream regression slope β when an LLM surrogate predicts a covariate across N documents vs. calibrating with n_gold human annotations.
            </p>

            {[
              { label: 'Total Corpus N', min: 200, max: 5000, step: 100, val: totalDocs, set: setTotalDocs },
              { label: 'Human Gold Labels n_gold', min: 25, max: 300, step: 5, val: goldN, set: setGoldN },
              { label: 'True Causal Parameter β*', min: 0.4, max: 2.5, step: 0.1, val: trueBeta, set: setTrueBeta },
              { label: 'LLM Classification Accuracy', min: 0.55, max: 0.96, step: 0.01, val: llmAcc, set: setLlmAcc },
              { label: 'Differential Subgroup Bias δ', min: -0.9, max: 0.9, step: 0.05, val: diffBias, set: setDiffBias },
            ].map((ctl) => (
              <label key={ctl.label} className="block text-xs">
                <div className="flex justify-between font-semibold">
                  <span>{ctl.label}</span>
                  <span className="font-mono-code tabular-nums">{ctl.val}</span>
                </div>
                <input
                  type="range"
                  min={ctl.min}
                  max={ctl.max}
                  step={ctl.step}
                  value={ctl.val}
                  onChange={(e) => ctl.set(Number(e.target.value))}
                  className="mt-1 w-full accent-[var(--accent-teal)]"
                />
              </label>
            ))}
          </div>

          <div className="space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:col-span-7">
            <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
              Naive LLM Regression vs. DSL-Corrected Estimate (True β* = {trueBeta.toFixed(2)})
            </h3>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-[var(--status-error)]/40 bg-[var(--status-error-soft)]/50 p-3.5 text-xs">
                <div className="font-bold text-[var(--status-error)]">
                  Uncalibrated Naive LLM Regression
                </div>
                <div className="font-mono-code mt-2 text-lg font-bold text-[var(--text-primary)] tabular-nums">
                  β̂_naive = {dslResult.naiveBeta} (SE {dslResult.naiveSe})
                </div>
                <div className="mt-1 text-[var(--text-secondary)]">
                  Bias Error: <strong className="font-mono-code">{dslResult.naiveBiasError}</strong> ·{' '}
                  95% CI Covers Truth:{' '}
                  <strong>{dslResult.naiveCoversTruth ? 'Yes' : 'NO (Invalid Inference)'}</strong>
                </div>
              </div>

              <div className="rounded-lg border border-[var(--status-success)]/40 bg-[var(--status-success-soft)]/50 p-3.5 text-xs">
                <div className="font-bold text-[var(--status-success)]">
                  DSL Bias-Corrected Estimator
                </div>
                <div className="font-mono-code mt-2 text-lg font-bold text-[var(--text-primary)] tabular-nums">
                  β̂_DSL = {dslResult.dslBeta} (SE {dslResult.dslSe})
                </div>
                <div className="mt-1 text-[var(--text-secondary)]">
                  95% CI: <span className="font-mono-code">[{dslResult.dslCiLow}, {dslResult.dslCiHigh}]</span> ·{' '}
                  Covers Truth: <strong>{dslResult.dslCoversTruth ? 'YES' : 'Marginal'}</strong>
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs text-[var(--text-primary)]">
              <strong>Diagnostic Recommendation:</strong> {dslResult.recommendation}
            </div>
          </div>
        </div>
      ) : null}

      {/* 3. Quantitative & ML/DL Matrices */}
      {subTool === 'quant' ? (
        <div className="space-y-5">
          <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <h3 className="font-display mb-3 text-sm font-bold text-[var(--text-primary)]">
              Table 4 · Quantitative &amp; Causal Inference Estimators Matrix (14 Estimators)
            </h3>
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-secondary)]">
                  <th className="py-2 pr-3">Estimator</th>
                  <th className="py-2 pr-3">Data Structure</th>
                  <th className="py-2 pr-3">Core Identification Assumption</th>
                  <th className="py-2 pr-3">Common Pitfall</th>
                  <th className="py-2">R / Python</th>
                </tr>
              </thead>
              <tbody>
                {QUANT_METHODS_MATRIX.map((row) => (
                  <tr key={row.id} className="border-b border-[var(--border-subtle)]/50 align-top">
                    <td className="py-2 pr-3 font-bold text-[var(--text-primary)]">{row.method}</td>
                    <td className="py-2 pr-3 text-[var(--text-secondary)]">{row.dataStructure}</td>
                    <td className="py-2 pr-3 text-[var(--text-primary)]">{row.coreAssumption}</td>
                    <td className="py-2 pr-3 text-[var(--status-warning)]">{row.commonPitfall}</td>
                    <td className="font-mono-code py-2 text-[11px] text-[var(--accent-teal)]">
                      {row.rPackage} / {row.pythonPackage}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <h3 className="font-display mb-3 text-sm font-bold text-[var(--text-primary)]">
              Table 5 · Machine Learning, Deep Learning &amp; Generative AI Paradigm Comparison
            </h3>
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-secondary)]">
                  <th className="py-2 pr-3">Paradigm</th>
                  <th className="py-2 pr-3">Supervision</th>
                  <th className="py-2 pr-3">Strengths</th>
                  <th className="py-2 pr-3">Limitations</th>
                  <th className="py-2">Primary HLLR Use</th>
                </tr>
              </thead>
              <tbody>
                {ML_PARADIGM_ROWS.map((p) => (
                  <tr key={p.id} className="border-b border-[var(--border-subtle)]/50 align-top">
                    <td className="py-2 pr-3 font-bold text-[var(--text-primary)]">{p.paradigm}</td>
                    <td className="py-2 pr-3 text-[var(--text-secondary)]">{p.supervision}</td>
                    <td className="py-2 pr-3 text-[var(--text-primary)]">{p.strengths}</td>
                    <td className="py-2 pr-3 text-[var(--status-warning)]">{p.limitations}</td>
                    <td className="py-2 font-medium text-[var(--accent-teal)]">{p.primaryUseCase}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {/* 4. 15-Stage SLR Pipeline */}
      {subTool === 'slr15' ? (
        <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                15-Stage Multi-Layered SLR Pipeline
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Explicitly separates JBI/Cochrane methodological conduct from PRISMA 2020/PRISMA-S reporting items and Human Governance Gates.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-teal)]">
              <CheckCircle2 className="h-4 w-4" />
              <span>Conduct != Reporting Enforced</span>
            </span>
          </div>

          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[var(--text-secondary)]">
                <th className="py-2 pr-3">Stage</th>
                <th className="py-2 pr-3">Layer</th>
                <th className="py-2 pr-3">Governing Standard</th>
                <th className="py-2 pr-3">Artifact</th>
                <th className="py-2">Mandatory Integrity Check</th>
              </tr>
            </thead>
            <tbody>
              {SLR_STAGES_15.map((st) => (
                <tr key={st.stage} className="border-b border-[var(--border-subtle)]/50 align-top">
                  <td className="font-mono-code py-2 pr-3 font-bold tabular-nums text-[var(--text-primary)]">
                    {String(st.stage).padStart(2, '0')} · {st.name}
                  </td>
                  <td className="font-mono-code py-2 pr-3 font-bold text-[var(--accent-teal)]">
                    {st.layer}
                  </td>
                  <td className="py-2 pr-3 font-semibold text-[var(--text-secondary)]">
                    {st.governingStandard}
                  </td>
                  <td className="py-2 pr-3 text-[var(--text-primary)]">{st.outputArtifact}</td>
                  <td className="py-2 text-[var(--text-secondary)]">{st.criticalCheck}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
};
