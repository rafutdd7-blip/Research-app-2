import { sha256Hex } from './crypto';
import type { WorkedCaseSpec } from '../types/hllr';

export interface RQuartoFileArtifact {
  fileName: string;
  content: string;
}

export interface RQuartoBundlePackage {
  bundleTitle: string;
  generatedAt: string;
  files: RQuartoFileArtifact[];
  manifestSha256: string;
}

export async function buildRQuartoReproBundle(params: {
  workedCase: WorkedCaseSpec;
  researcherName?: string;
  aiRoleSummary?: string;
  disclosureEntries?: { stage: string; tool: string; task: string; verification: string }[];
}): Promise<RQuartoBundlePackage> {
  const { workedCase, researcherName = 'Lead Researcher', aiRoleSummary = 'Roles 1–6 only (Role 7 blocked)' } = params;
  const generatedAt = new Date().toISOString();

  const csvHeader = workedCase.columns.join(',');
  const csvRows = workedCase.rows.map((row) =>
    workedCase.columns
      .map((col) => {
        const val = row[col];
        if (val === null || val === undefined) return '';
        const str = String(val);
        return str.includes(',') ? `"${str.replace(/"/g, '""')}"` : str;
      })
      .join(','),
  );
  const sampleCsv = [csvHeader, ...csvRows].join('\n');

  const ingestR = `# 01_ingest_and_clean.R — HLLR-AI Layer 5 Schema & Assertion Contract
# Case: ${workedCase.title}
library(tidyverse)

raw_df <- read_csv("data/${workedCase.tableName}.csv", show_col_types = FALSE)

# Mandatory deterministic schema assertions (10-Step Verification Step 4)
expected_cols <- c(${workedCase.columns.map((c) => `"${c}"`).join(', ')})
stopifnot(all(expected_cols %in% names(raw_df)))
stopifnot(nrow(raw_df) == ${workedCase.rows.length})

write_rds(raw_df, "outputs/${workedCase.tableName}_clean.rds")
cat("Layer 5 assertion passed cleanly. Rows:", nrow(raw_df), "\\n")
`;

  const targetsR = `# _targets.R — Single-Command Reproducible Orchestration (Layer 8)
library(targets)

tar_option_set(packages = c("tidyverse", "fixest", "QCA", "dsl"))

list(
  tar_target(raw_file, "data/${workedCase.tableName}.csv", format = "file"),
  tar_target(clean_data, { source("01_ingest_and_clean.R"); readr::read_rds("outputs/${workedCase.tableName}_clean.rds") }),
  tar_target(model_fit, { source("02_analysis_pipeline.R") }),
  tar_target(report, quarto::quarto_render("manuscript_report.qmd"))
)
`;

  const renvLock = JSON.stringify(
    {
      R: { Version: '4.4.2', Repositories: [{ Name: 'CRAN', URL: 'https://cloud.r-project.org' }] },
      Packages: {
        tidyverse: { Package: 'tidyverse', Version: '2.0.0', Source: 'Repository' },
        fixest: { Package: 'fixest', Version: '0.12.1', Source: 'Repository' },
        QCA: { Package: 'QCA', Version: '3.22', Source: 'Repository' },
        dsl: { Package: 'dsl', Version: '0.1.0', Source: 'Repository' },
        targets: { Package: 'targets', Version: '1.8.0', Source: 'Repository' },
      },
    },
    null,
    2,
  );

  const bibtex = `@article{egami2023using,
  title={Using Imperfect Surrogates for Downstream Inference: Design-Based Supervised Learning for Social Science Applications of Large Language Models},
  author={Egami, Naoki and Hinck, Musashi and Stewart, Brandon M and Wei, Hanying},
  journal={Advances in Neural Information Processing Systems},
  year={2023}
}

@book{curini2020sage,
  title={The SAGE Handbook of Research Methods in Political Science and International Relations},
  editor={Curini, Luigi and Franzese, Robert},
  year={2020},
  publisher={SAGE Publications}
}
`;

  const aiDisclosureLines = (params.disclosureEntries || []).map(
    (d, i) => `${i + 1}. **${d.stage}** — Tool: ${d.tool} | Task: ${d.task} | Human Verification: ${d.verification}`,
  );

  const disclosureMd = `# COPE / ICMJE / ERA AI-Use Disclosure Statement

- **Researcher / Corresponding Author**: ${researcherName}
- **Generated At**: ${generatedAt}
- **Case / Protocol Scope**: ${workedCase.title}
- **Operational Roles Enforced**: ${aiRoleSummary}
- **Governance Policy**: No generative AI tool functioned as co-author or autonomous epistemic decision-maker (Role 7 blocked). All citations, model specifications, and empirical conclusions were verified by human researchers.

## Logged Assisted Tasks
${aiDisclosureLines.length > 0 ? aiDisclosureLines.join('\n') : '- Illustrative bundle generated offline; insert project AI log entries prior to journal submission.'}
`;

  const files: RQuartoFileArtifact[] = [
    { fileName: `data/${workedCase.tableName}.csv`, content: sampleCsv },
    { fileName: '01_ingest_and_clean.R', content: ingestR },
    { fileName: '02_analysis_pipeline.R', content: workedCase.rScript },
    { fileName: '_targets.R', content: targetsR },
    { fileName: 'renv.lock', content: renvLock },
    { fileName: 'manuscript_report.qmd', content: workedCase.quartoTemplate },
    { fileName: 'references.bib', content: bibtex },
    { fileName: 'ai_disclosure_icmje_cope.md', content: disclosureMd },
  ];

  const concatenated = files.map((f) => `${f.fileName}\n${f.content}`).join('\n---\n');
  const manifestSha256 = await sha256Hex(concatenated);

  return {
    bundleTitle: `${workedCase.tableName}-repro-bundle`,
    generatedAt,
    files,
    manifestSha256,
  };
}
