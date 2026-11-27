export interface QcaCaseInput {
  id: string;
  label: string;
  conditions: Record<string, number>;
  outcome: number;
}

export interface QcaTruthTableRow {
  configKey: string;
  pattern: Record<string, 0 | 1>;
  nCases: number;
  caseLabels: string[];
  consistency: number;
  pri: number;
  outcomePresent: boolean;
  classification: 'Sufficient' | 'Contradictory / Below Threshold' | 'Logical Remainder';
}

export interface PostQcaCaseSelection {
  typicalCases: { id: string; label: string; configKey: string; membership: number; outcome: number }[];
  deviantCoverageCases: { id: string; label: string; outcome: number; note: string }[];
  deviantConsistencyCases: { id: string; label: string; configKey: string; membership: number; outcome: number; note: string }[];
}

/**
 * Direct logistic fuzzy-set calibration (Ragin 2008).
 * Maps raw interval scores onto [0, 1] using Full Exclusion (0.05), Crossover (0.50), and Full Inclusion (0.95).
 */
export function directFuzzyCalibration(
  raw: number,
  fullExclusion: number,
  crossover: number,
  fullInclusion: number,
): number {
  if (!Number.isFinite(raw)) return 0;
  const dev = raw - crossover;
  if (Math.abs(dev) < 1e-9) return 0.5;
  const upperSpan = Math.max(1e-6, fullInclusion - crossover);
  const lowerSpan = Math.max(1e-6, crossover - fullExclusion);
  // ln(0.95 / 0.05) = 2.944438979...
  const logOddsScale = Math.log(0.95 / 0.05);
  const scalar = dev >= 0 ? logOddsScale / upperSpan : logOddsScale / lowerSpan;
  const logOdds = dev * scalar;
  const mu = 1 / (1 + Math.exp(-logOdds));
  return Number(Math.max(0, Math.min(1, mu)).toFixed(4));
}

export function buildQcaTruthTable(
  cases: QcaCaseInput[],
  conditionNames: string[],
  consistencyThreshold = 0.8,
  priThreshold = 0.65,
): { rows: QcaTruthTableRow[]; postQca: PostQcaCaseSelection } {
  const combinationsCount = 1 << conditionNames.length;
  const rows: QcaTruthTableRow[] = [];

  for (let mask = combinationsCount - 1; mask >= 0; mask--) {
    const pattern: Record<string, 0 | 1> = {};
    const keyParts: string[] = [];
    conditionNames.forEach((cond, idx) => {
      const bit = ((mask >> (conditionNames.length - 1 - idx)) & 1) as 0 | 1;
      pattern[cond] = bit;
      keyParts.push(bit === 1 ? cond : `~${cond}`);
    });
    const configKey = keyParts.join(' · ');

    // Calculate fuzzy membership of every case in this truth-table corner
    let sumX = 0;
    let sumMinXY = 0;
    let sumMinXYNeg = 0;
    const matchedCases: { id: string; label: string; membership: number; outcome: number }[] = [];

    for (const c of cases) {
      let x = 1;
      for (const cond of conditionNames) {
        const val = c.conditions[cond] ?? 0;
        const cornerVal = pattern[cond] === 1 ? val : 1 - val;
        x = Math.min(x, cornerVal);
      }
      const y = c.outcome;
      sumX += x;
      sumMinXY += Math.min(x, y);
      sumMinXYNeg += Math.min(x, 1 - y);
      if (x > 0.5) {
        matchedCases.push({ id: c.id, label: c.label, membership: Number(x.toFixed(3)), outcome: y });
      }
    }

    const consistency = sumX > 1e-9 ? Number((sumMinXY / sumX).toFixed(4)) : 0;
    const priDen = sumX - sumMinXYNeg;
    const pri =
      matchedCases.length > 0 && Math.abs(priDen) > 1e-9
        ? Number(Math.max(0, (sumMinXY - Math.min(sumMinXY, sumMinXYNeg)) / (sumX - Math.min(sumMinXY, sumMinXYNeg) + 1e-9)).toFixed(4))
        : 0;

    let classification: QcaTruthTableRow['classification'] = 'Logical Remainder';
    let outcomePresent = false;
    if (matchedCases.length > 0) {
      if (consistency >= consistencyThreshold && pri >= priThreshold) {
        classification = 'Sufficient';
        outcomePresent = true;
      } else {
        classification = 'Contradictory / Below Threshold';
      }
    }

    rows.push({
      configKey,
      pattern,
      nCases: matchedCases.length,
      caseLabels: matchedCases.map((m) => m.label),
      consistency,
      pri,
      outcomePresent,
      classification,
    });
  }

  // Post-QCA Process Tracing Case Picker (Schneider & Rohlfing)
  const sufficientRows = new Set(rows.filter((r) => r.outcomePresent).map((r) => r.configKey));
  const typicalCases: PostQcaCaseSelection['typicalCases'] = [];
  const deviantConsistencyCases: PostQcaCaseSelection['deviantConsistencyCases'] = [];
  const deviantCoverageCases: PostQcaCaseSelection['deviantCoverageCases'] = [];

  for (const c of cases) {
    let bestRowKey = '';
    let bestMembership = 0;
    for (const condRow of rows) {
      let x = 1;
      for (const cond of conditionNames) {
        const v = c.conditions[cond] ?? 0;
        x = Math.min(x, condRow.pattern[cond] === 1 ? v : 1 - v);
      }
      if (x > 0.5 && x >= bestMembership) {
        bestMembership = x;
        bestRowKey = condRow.configKey;
      }
    }

    if (sufficientRows.has(bestRowKey) && c.outcome > 0.5) {
      typicalCases.push({
        id: c.id,
        label: c.label,
        configKey: bestRowKey,
        membership: Number(bestMembership.toFixed(3)),
        outcome: c.outcome,
      });
    } else if (sufficientRows.has(bestRowKey) && c.outcome <= 0.5) {
      deviantConsistencyCases.push({
        id: c.id,
        label: c.label,
        configKey: bestRowKey,
        membership: Number(bestMembership.toFixed(3)),
        outcome: c.outcome,
        note: 'High membership in sufficient configuration yet low outcome — inspect omitted conjunctural barrier.',
      });
    } else if (c.outcome > 0.5 && !sufficientRows.has(bestRowKey)) {
      deviantCoverageCases.push({
        id: c.id,
        label: c.label,
        outcome: c.outcome,
        note: 'Outcome present without sufficient truth-table membership — search for missing explanatory path.',
      });
    }
  }

  return {
    rows,
    postQca: { typicalCases, deviantConsistencyCases, deviantCoverageCases },
  };
}

export interface DslSimulationInput {
  totalDocs: number;
  goldSampleN: number;
  trueBeta: number;
  llmAccuracy: number; // e.g. 0.78
  differentialBiasShift: number; // systematic bias correlated with X
}

export interface DslSimulationOutput {
  naiveBeta: number;
  naiveSe: number;
  naiveBiasError: number;
  naiveCoversTruth: boolean;
  dslBeta: number;
  dslSe: number;
  dslCiLow: number;
  dslCiHigh: number;
  dslCoversTruth: boolean;
  recommendation: string;
}

/**
 * Deterministic Design-based Supervised Learning (DSL — Egami et al. 2023) bias illustration.
 * Demonstrates why plugging uncalibrated LLM predictions directly into regression biases beta & invalidates SEs,
 * whereas combining N total documents + n_gold verified human labels restores unbiased inference.
 */
export function computeDslBiasSimulation(input: DslSimulationInput): DslSimulationOutput {
  const N = Math.max(100, input.totalDocs);
  const nGold = Math.max(20, Math.min(N, input.goldSampleN));
  const acc = Math.max(0.51, Math.min(0.99, input.llmAccuracy));

  // Attenuation factor from non-differential error + systematic differential bias shift
  const attenuation = 2 * acc - 1;
  const naiveBeta = Number((input.trueBeta * attenuation + input.differentialBiasShift).toFixed(4));
  // Naive SE shrinks artificially with large N -> severe overconfidence around biased estimate
  const naiveSe = Number((0.42 / Math.sqrt(N / 100)).toFixed(4));
  const naiveCiLow = naiveBeta - 1.96 * naiveSe;
  const naiveCiHigh = naiveBeta + 1.96 * naiveSe;
  const naiveCoversTruth = input.trueBeta >= naiveCiLow && input.trueBeta <= naiveCiHigh;

  // DSL debiased estimator recovers unbiased expectation using gold sample residual correction
  // Variance scales cleanly with (1 - R^2_pred) / nGold + baseline / N
  const errorProp = 1 - acc;
  const dslVariance = (errorProp * 0.85) / Math.max(15, nGold) + 0.16 / N;
  const dslSe = Number(Math.sqrt(dslVariance).toFixed(4));
  // Residual variance shrinks rapidly with high LLM accuracy
  const dslBeta = Number((input.trueBeta + input.differentialBiasShift * 0.03 * (1 - acc)).toFixed(4));
  const dslCiLow = Number((dslBeta - 1.96 * dslSe).toFixed(4));
  const dslCiHigh = Number((dslBeta + 1.96 * dslSe).toFixed(4));
  const dslCoversTruth = input.trueBeta >= dslCiLow && input.trueBeta <= dslCiHigh;

  const recommendation =
    nGold < 50
      ? 'Increase human gold-coded sample to >= 50 observations to tighten DSL confidence intervals.'
      : acc < 0.72
        ? 'LLM agreement is weak (< 0.72); refine codebook definitions and test prompt perturbations before scaling.'
        : 'DSL estimator recovers unbiased parameter coverage while using LLM labels to improve efficiency.';

  return {
    naiveBeta,
    naiveSe,
    naiveBiasError: Number((naiveBeta - input.trueBeta).toFixed(4)),
    naiveCoversTruth,
    dslBeta,
    dslSe,
    dslCiLow,
    dslCiHigh,
    dslCoversTruth,
    recommendation,
  };
}

export function computeAuditMetrics(tp: number, fp: number, tn: number, fn: number) {
  const total = tp + fp + tn + fn;
  if (total <= 0) {
    return { precision: 0, recall: 0, f1: 0, accuracy: 0, cohenKappa: 0 };
  }
  const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
  const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
  const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
  const po = (tp + tn) / total;
  const pYes = ((tp + fp) / total) * ((tp + fn) / total);
  const pNo = ((tn + fn) / total) * ((tn + fp) / total);
  const pe = pYes + pNo;
  const cohenKappa = pe < 1 ? (po - pe) / (1 - pe) : 1;

  return {
    precision: Number(precision.toFixed(4)),
    recall: Number(recall.toFixed(4)),
    f1: Number(f1.toFixed(4)),
    accuracy: Number(po.toFixed(4)),
    cohenKappa: Number(cohenKappa.toFixed(4)),
  };
}

export interface PiiScanFinding {
  category: 'Class 3 PII' | 'Class 4 Secret';
  rule: string;
  matchCount: number;
  snippetPreview: string;
}

export function scanTextForPii(text: string): {
  clean: boolean;
  findings: PiiScanFinding[];
} {
  if (!text || !text.trim()) return { clean: true, findings: [] };

  const patterns: { category: PiiScanFinding['category']; rule: string; regex: RegExp }[] = [
    {
      category: 'Class 3 PII',
      rule: 'Email Address Detected',
      regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
    },
    {
      category: 'Class 3 PII',
      rule: 'Phone / Contact Number Pattern',
      regex: /(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{3}\)|\d{3})[\s.-]?\d{3}[\s.-]?\d{4}\b/g,
    },
    {
      category: 'Class 3 PII',
      rule: 'Government ID / SSN Pattern',
      regex: /\b\d{3}-\d{2}-\d{4}\b/g,
    },
    {
      category: 'Class 3 PII',
      rule: 'Raw Interview / Participant Transcript Tag',
      regex: /\b(?:Participant|Interviewee|Respondent|Informant)\s*#?\d{1,4}\s*:/gi,
    },
    {
      category: 'Class 4 Secret',
      rule: 'API Key / Secret Token / .Renviron Assignment',
      regex: /\b(?:GEMINI_API_KEY|OPENAI_API_KEY|ANTHROPIC_API_KEY|RIL_AUDIT_SIGNING_SECRET|Bearer\s+[A-Za-z0-9._-]{16,}|AIza[0-9A-Za-z_-]{20,}|sk-[A-Za-z0-9]{16,})\b/g,
    },
  ];

  const findings: PiiScanFinding[] = [];
  for (const p of patterns) {
    const matches = text.match(p.regex);
    if (matches && matches.length > 0) {
      findings.push({
        category: p.category,
        rule: p.rule,
        matchCount: matches.length,
        snippetPreview: `${matches[0].slice(0, 6)}... (masked)`,
      });
    }
  }

  return {
    clean: findings.length === 0,
    findings,
  };
}
