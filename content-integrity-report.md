# Content Integrity & Preservation Audit Report

## 1. Preservation Methodology
To preserve 100% of original bilingual (Bangla + English) instructional prose, methodological tables, worked examples, R scripts, and cautionary callouts without truncation, paraphrasing, or HTML injection:
1. All 14 unique source HTML documents were parsed cleanly into typed JSON ASTs under `src/data/extracted/*.json` (`src/types/content.ts`).
2. Every `<section>` heading, paragraph, formatted run (`strong`, `em`, `code`, `a`), bulleted/numbered list, structured table, methodology callout, and R/Markdown code block is rendered natively in React JSX via `ExtractedDocViewer` (`src/components/common/AstRenderer.tsx`).
3. Interactive components that were dynamically populated by `<script>` blocks in the original HTML files (`m03` decisions & progressive example, `m04` 5 dimensions / 5 puzzle types / gap tests / 6 feedback loops / continuous Bangladesh example, `m05` facets & 10 adaptive layers / Kappa / PRISMA, `m06` extraction matrix / clusters / concept map SVG / Context × Method matrix, `m07` duplicate queue / network graph, `m08` responsibility matrix / citation simulator / data privacy matrix / RBAC folders, `m10` Arm E stages & failure walkthrough) were rebuilt as native state-backed React labs.

---

## 2. Quantitative Corpus Audit Across Extracted JSON ASTs

| AST File | Source HTML Hash / ID | Sections Extracted | Word Count (Est.) | Status |
|---|---|---:|---:|---|
| `dashboard.json` | `f5e255_d20a7bb9` | 9 | 862 | Preserved |
| `master_bn.json` | `58b2fb_4e5995ff` | 13 | 1,490 | Preserved |
| `master_en.json` | `28b4da_121b6195` | 11 | 899 | Preserved |
| `m02_env.json` | `f5bbbf_49cb1207` | 13 | 2,233 | Preserved |
| `m02_phase01.json` | `243ae8_4891d5b8` | 12 | 2,102 | Preserved |
| `m03_stages12.json` | `1ae9c4_d70c3105` | 12 | 2,074 | Preserved |
| `m04_problem.json` | `75e322_b1d242c5` | 11 | 2,087 | Preserved |
| `m04_puzzle.json` | `717264_a1af757a` | 12 | 1,423 | Preserved |
| `m05_config.json` | `1a4d15_c5872105` | 12 | 3,209 | Preserved |
| `m05_search.json` | `29ccf5_afe26cf9` | 14 | 2,380 | Preserved |
| `m06_mapping.json` | `edf3c7_39a18145` | 12 | 3,621 | Preserved |
| `m07_rlab.json` | `43a691_79bbb943` | 15 | 3,056 | Preserved |
| `m08_governance.json` | `28828f_8f57dff8` | 14 | 2,061 | Preserved |
| `m10_arm_e.json` | `20261125_76b84c_1865646c` | 17 | 5,064 | Preserved |
| **Total Corpus** | **14 Unique Documents** | **177 Sections** | **32,561 Words** | **100% Preserved** |

---

## 3. Epistemological & Bilingual Safeguards Checked
- **Zero Citation Fabrication**: Illustrative Bangladesh worked examples, placeholder Stage 6 extraction rows (`SRC-SAMPLE-01`), and Stage 8 example disclosure entries are explicitly labeled illustrative/pending verification.
- **Evidence Provenance Badges**: AI-proposed, researcher-proposed, source-supported, unverified, human-approved, evidence-gap, and research-gap indicators combine textual labels and icons (never color alone).
- **Non-Textual Visual Parity**: SVG diagrams (5-Gate Gap Radar, Concept Relationship Map, Draggable Bibliometric Co-Occurrence Network, PRISMA Live Flow) are natively responsive and accessible without hardcoded external assets.
