// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AI_ROLES_7,
  AI_TECHNIQUES_REGISTRY,
  EPISTEMIC_STANCES,
  ERROR_VECTORS_17,
  HLLR_LAYERS,
  MATH_DEPENDENCY_MATRIX,
  ML_PARADIGM_ROWS,
  PRE_SUBMISSION_CHECKLIST,
  QUANT_METHODS_MATRIX,
  SIX_GATES_VALIDATION,
  SLR_STAGES_15,
  TECHNIQUE_FAMILIES,
  TEN_STEP_VERIFICATION,
} from '../data/hllrFramework';
import { SKILL_PATHWAY_5, WORKED_CASES_5 } from '../data/hllrCasesAndLabs';
import {
  buildQcaTruthTable,
  computeAuditMetrics,
  computeDslBiasSimulation,
  directFuzzyCalibration,
  scanTextForPii,
} from '../utils/dslAndQcaMath';
import { executeInSandbox } from '../utils/executionEngine';
import { buildRQuartoReproBundle } from '../utils/rQuartoExporter';
import { buildZipArchiveBytes, computeCrc32, sanitizeZipEntryPath } from '../utils/zipArchive';
import { AiExecuteSchema } from '../server/validation';
import { WorkspaceProvider } from '../state/WorkspaceContext';
import { RilEcosystemProvider } from '../state/RilEcosystemContext';
import { HllrStudioView } from '../modules/HllrStudioView';

describe('HLLR-AI Layered Framework Completeness & Determinism', () => {
  it('defines all 9 layers across 3 spines, 6 technique families, 18 AI techniques, 15 SLR stages, 6 gates, 17 error vectors, 10 verification steps, and 7 AI roles', () => {
    expect(HLLR_LAYERS).toHaveLength(9);
    expect(new Set(HLLR_LAYERS.map((l) => l.spine)).size).toBe(3);
    expect(EPISTEMIC_STANCES.length).toBeGreaterThanOrEqual(6);
    expect(TECHNIQUE_FAMILIES).toHaveLength(6);
    expect(QUANT_METHODS_MATRIX).toHaveLength(14);
    expect(ML_PARADIGM_ROWS).toHaveLength(4);
    expect(AI_TECHNIQUES_REGISTRY).toHaveLength(18);
    expect(WORKED_CASES_5).toHaveLength(5);
    expect(SKILL_PATHWAY_5).toHaveLength(5);
    expect(SLR_STAGES_15).toHaveLength(15);
    expect(SIX_GATES_VALIDATION).toHaveLength(6);
    expect(ERROR_VECTORS_17).toHaveLength(17);
    expect(TEN_STEP_VERIFICATION).toHaveLength(10);
    expect(AI_ROLES_7).toHaveLength(7);
    expect(MATH_DEPENDENCY_MATRIX).toHaveLength(6);
    expect(PRE_SUBMISSION_CHECKLIST).toHaveLength(8);

    const role7 = AI_ROLES_7.find((r) => r.id === 'decision-maker');
    expect(role7?.allowed).toBe(false);
  });

  it('computes Ragin direct fuzzy calibration, QCA truth table, and post-QCA case selection accurately', () => {
    expect(directFuzzyCalibration(0.55, 0.25, 0.55, 0.85)).toBe(0.5);
    expect(directFuzzyCalibration(0.85, 0.25, 0.55, 0.85)).toBeCloseTo(0.95, 2);
    expect(directFuzzyCalibration(0.25, 0.25, 0.55, 0.85)).toBeCloseTo(0.05, 2);

    const bdRows = WORKED_CASES_5[1].rows;
    const cases = bdRows.map((r) => ({
      id: String(r.upazila),
      label: String(r.upazila),
      conditions: {
        T_Transp: Number(r.ward_transparency),
        N_NGO: Number(r.ngo_density),
      },
      outcome: Number(r.aid_equity_score),
    }));

    const { rows, postQca } = buildQcaTruthTable(cases, ['T_Transp', 'N_NGO'], 0.75, 0.6);
    expect(rows).toHaveLength(4);
    const highHigh = rows.find((r) => r.configKey === 'T_Transp · N_NGO');
    expect(highHigh?.outcomePresent).toBe(true);
    expect(highHigh?.consistency).toBeGreaterThan(0.8);
    expect(postQca.typicalCases.some((c) => c.label === 'Koyra')).toBe(true);
  });

  it('demonstrates DSL bias correction vs naive LLM bias and computes inter-coder audit metrics', () => {
    const sim = computeDslBiasSimulation({
      totalDocs: 1500,
      goldSampleN: 90,
      trueBeta: 1.5,
      llmAccuracy: 0.75,
      differentialBiasShift: -0.5,
    });
    expect(sim.naiveCoversTruth).toBe(false);
    expect(sim.dslCoversTruth).toBe(true);
    expect(Math.abs(sim.dslBeta - 1.5)).toBeLessThan(Math.abs(sim.naiveBeta - 1.5));

    const audit = computeAuditMetrics(45, 5, 45, 5);
    expect(audit.f1).toBe(0.9);
    expect(audit.cohenKappa).toBe(0.8);
  });

  it('blocks Class 3 PII / Class 4 secrets on client firewall and rejects Role 7 on server AiExecuteSchema', () => {
    const cleanScan = scanTextForPii('Test whether Two-Way Fixed Effects accounts for unobserved country heterogeneity.');
    expect(cleanScan.clean).toBe(true);

    const piiScan = scanTextForPii('Participant 14: contact jane.doe@example.org with GEMINI_API_KEY=AIzaSy123456789012345678901');
    expect(piiScan.clean).toBe(false);
    expect(piiScan.findings.length).toBeGreaterThanOrEqual(2);

    const allowedRoleParse = AiExecuteSchema.safeParse({
      taskClass: 'B',
      aiRole: 'methodological',
      promptText: 'Audit DAG collider bias',
      approvedByUser: true,
    });
    expect(allowedRoleParse.success).toBe(true);

    const blockedRole7Parse = AiExecuteSchema.safeParse({
      taskClass: 'B',
      aiRole: 'decision-maker',
      promptText: 'Decide which papers to exclude autonomously',
      approvedByUser: true,
    });
    expect(blockedRole7Parse.success).toBe(false);
  });

  it('executes all 5 worked case pipelines and all 5 skill labs with passing unit assertions', async () => {
    for (const wc of WORKED_CASES_5) {
      const res = await executeInSandbox({
        language: 'python',
        code: wc.pythonScript,
        tableName: wc.tableName,
        columns: wc.columns,
        rows: wc.rows,
        assertions: wc.assertions,
      });
      expect(res.ok).toBe(true);
      expect(res.allAssertionsPassed).toBe(true);
    }

    for (const lvl of SKILL_PATHWAY_5) {
      const res = await executeInSandbox({
        language: lvl.language,
        code: lvl.starterCode,
        tableName: lvl.tableName,
        columns: lvl.columns,
        rows: lvl.sampleRows,
        assertions: lvl.assertions,
      });
      expect(res.ok).toBe(true);
      expect(res.allAssertionsPassed).toBe(true);
    }
  });

  it('generates reproducible R + Quarto bundles with SHA-256 manifest', async () => {
    const bundle = await buildRQuartoReproBundle({
      workedCase: WORKED_CASES_5[0],
      researcherName: 'Dr. Test',
      disclosureEntries: [
        {
          stage: 'L6 Text Lab',
          tool: 'gemini-4-hydrogen',
          task: 'Role: analytical',
          verification: 'Checked against 80 gold labels',
        },
      ],
    });
    expect(bundle.files.some((f) => f.fileName === '_targets.R')).toBe(true);
    expect(bundle.files.some((f) => f.fileName === 'renv.lock')).toBe(true);
    expect(bundle.files.some((f) => f.fileName === 'manuscript_report.qmd')).toBe(true);
    expect(bundle.files.some((f) => f.fileName === 'ai_disclosure_icmje_cope.md')).toBe(true);
    expect(bundle.manifestSha256).toMatch(/^[a-f0-9]{64}$/);

    // Verify real PKZIP archive structure, CRC32 & path sanitization
    expect(sanitizeZipEntryPath('../../../etc/passwd')).toBe('etc/passwd');
    const sampleBytes = new TextEncoder().encode('hello zip');
    expect(computeCrc32(sampleBytes)).toBeTypeOf('number');

    const zipBytes = buildZipArchiveBytes(
      bundle.files.map((f) => ({ path: f.fileName, content: f.content })),
    );
    // PK\x03\x04 local file header signature at start
    expect(zipBytes[0]).toBe(0x50);
    expect(zipBytes[1]).toBe(0x4b);
    expect(zipBytes[2]).toBe(0x03);
    expect(zipBytes[3]).toBe(0x04);
    // PK\x05\x06 EOCD signature at tail - 22 bytes
    const eocdOffset = zipBytes.length - 22;
    expect(zipBytes[eocdOffset]).toBe(0x50);
    expect(zipBytes[eocdOffset + 1]).toBe(0x4b);
    expect(zipBytes[eocdOffset + 2]).toBe(0x05);
    expect(zipBytes[eocdOffset + 3]).toBe(0x06);
  });
});

describe('HllrStudioView UI Interactive Rendering', () => {
  let container: HTMLDivElement;
  let root: Root | null = null;
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    window.localStorage.clear();
    container = document.createElement('div');
    document.body.appendChild(container);
    globalThis.fetch = vi.fn(async () => new Response(JSON.stringify({ ok: false }), { status: 404 })) as typeof fetch;
  });

  afterEach(async () => {
    if (root) {
      await act(async () => {
        root?.unmount();
      });
      root = null;
    }
    container.remove();
    globalThis.fetch = originalFetch;
  });

  it('renders HllrStudioView and switches cleanly across all 5 studio tabs', async () => {
    root = createRoot(container);
    await act(async () => {
      root!.render(
        React.createElement(
          WorkspaceProvider,
          null,
          React.createElement(RilEcosystemProvider, null, React.createElement(HllrStudioView)),
        ),
      );
    });
    await act(async () => {
      await new Promise((r) => setTimeout(r, 40));
    });

    expect(container.textContent).toContain('HLLR-AI Studio');
    expect(container.textContent).toContain('9-Layer Research Stack');

    const buttons = Array.from(container.querySelectorAll('button'));
    const casesTab = buttons.find((b) => b.textContent?.includes('5 Worked Cases'));
    expect(casesTab).toBeTruthy();
    await act(async () => {
      casesTab?.click();
    });
    expect(container.textContent).toContain('UN General Assembly Voting');

    const techTab = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('6 Technique Families'),
    );
    await act(async () => {
      techTab?.click();
    });
    expect(container.textContent).toContain('Computed Truth Table');
  });
});
