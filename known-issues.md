# Known Issues, Scope Boundaries & Methodological Disclosures

## 1. Browser-Only Simulated R Previews (Module 07)
- This application runs completely client-side in React/Vite and does **not** execute a live R runtime or WebR kernel inside the browser.
- All code output previews in Module 07 (`EXTRACTED_DOCS.m07_rlab` and editable R code blocks) are clearly labeled **SIMULATED PREVIEW** illustrations. Researchers should copy/export scripts to their local RStudio/Positron project (`06_r_scripts/`) and manage package versions with `renv::snapshot()`.

## 2. Local-Only Persistence (`localStorage`)
- Research workspace state (`slr-ril-workspace-v1`) is stored locally in the user's browser `localStorage` rather than a multi-user cloud backend database.
- Clearing browser site data without first exporting JSON via the **Workspace Drawer → Export Workspace JSON** will reset saved notes, tasks, extraction rows, and checklists. Use periodic JSON exports and Git tracking for institutional multi-researcher workflows.

## 3. Source Corpus Notes (Missing Standalone M01 & M09 HTMLs)
- The original uploaded bundle under `/public/assets/aistudio/` contained 20 HTML files, including 3 exact MD5 duplicate pairs and 3 superseded Module 07 drafts, leaving 14 unique source documents.
- No standalone `01-foundations.html` or `09-checklist.html` files existed in the upload. Module 01 content was synthesized faithfully from `master_bn.json` (Section B) and `master_en.json`, while Module 09 implements the Master 10-Item Execution Checklist (`master_bn.json` Section J) combined with live Workspace evidence traceability checks.

## 4. External Font CDN Offline Fallback
- Google Fonts (`Manrope`, `Plus Jakarta Sans`, `Lora`, `Noto Sans Bengali`, `Hind Siliguri`, `JetBrains Mono`) are linked in `index.html`. In strictly offline environments, typography degrades gracefully to the CSS system stacks defined in `src/index.css`.
