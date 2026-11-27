# Full Beginner User Manual & Class Notes — Research Intelligence Lab (SLR & R Workflow)

## Part 1: Architectural Clarification

### 1. Can this platform be used as an AI-powered automated research software directory?
- **What it is today:** A structured **Academic Research Operating Environment** running locally in your browser (`slr-ril-workspace-v1` persistence). It serves as a curated research software directory across your **8-Folder Project Architecture (`00_admin/` to `07_outputs/`)**, guides Tier-matched tool selection (**Beginner / Intermediate / Advanced**), builds Boolean queries, computes Cohen's κ and PRISMA 2020 counts, enforces PDF page anchoring, and provides simulated browser previews for R scripts (real R executes locally in RStudio/Positron).
- **How it connects to AI automation safely:** Under the platform's **Human-in-the-Loop (Arm E)** governance model, any AI or automated tool acts strictly as a *provisional drafter*—never as an autonomous gatekeeper.

### 2. Does it ask the researcher the necessary steps before proceeding with technical automation?
- **Yes — via Mandatory Pre-Automation Researcher Gates:** Before proceeding with automated/computational tools in any module, the system surfaces explicit human prerequisite questions (inside each module's **Beginner Class Notes & Human Gate** banner and before key exports/saves like Boolean Query locking and Extraction verification). Technical steps pause for confirmation until the researcher verifies prerequisites such as ≥90% benchmark recall, read-only raw archives, PDF page anchors, and confidentiality clearance.

---

## Part 2: Complete Beginner Class Notes (Modules 00–10)

### Module 00 (Dashboard) — Command Center & 8-Folder Directory
- **In Simple Words:** Understand the two maps first: the **6-Stage Conceptual Funnel** (how your ideas narrow) and the **10-Module Operational Workflow** (which folder/tool step runs next).
- **Step-by-Step:** Click all 6 stages in the Funnel Explorer → click every folder inside `SLR_RESEARCH_PROJECT/` (`00_admin/` to `07_outputs/`) → open **Philosophy Behind Every Technical Step** or **Module 01**.
- **Ask Researcher Before Proceeding:** Did you separate Review Configuration (Track B) from Empirical Field Design (Track A), and commit to keeping `01_raw_searches/` untouched?

### Module 01 — Research Foundations & Technical Philosophy
- **In Simple Words:** Choose your Question Framework (`PCC` for scoping/social sciences, `PICO` for interventions, `SPIDER` for qualitative, `PEO` for exposures), learn the **7 Evidence Status Labels**, and understand the *Philosophy Behind Every Technical Step*.
- **Ask Researcher Before Proceeding:** Which Question Framework fits your question, and do you treat all AI suggestions as provisional (`unverified`) until checked against primary publications?

### Module 02 — Research Environment & Security Architecture
- **In Simple Words:** Check which databases your institution already pays for (Scopus/WoS vs. free OpenAlex/Crossref/DOAJ), select your technical comfort tier, download `00_admin/environment_config.md`, and complete the 14-item Readiness Audit.
- **Ask Researcher Before Proceeding:** Are API keys kept strictly inside local `.Renviron` (never committed to Git) and are copyrighted PDFs excluded from public Git & public AI tools?

### Module 03 — Stages 1–2: Subject Area → Research Area
- **In Simple Words:** Narrow a broad topic into a clear **Research Area** by filtering contested terms (like "climate refugee"), recording Keep/Revise/Reject/Review decisions, and drafting your Scope Statement.
- **Ask Researcher Before Proceeding:** Have you inspected contested concepts in real scholarship instead of trusting numeric AI topic scores?

### Module 04 — Stages 3–4: Scholarly Puzzle, 5-Gate Radar & Protocol Lock
- **In Simple Words:** Avoid weak "no study exists in district X" gaps. Diagnose a genuine **Scholarly Tension**, test it on the **5-Gate Validation Radar** (aim ≥20/25), convert empirical wording into SLR wording, and lock your 8-item Protocol.
- **Ask Researcher Before Proceeding:** Does your puzzle pass the Triviality Gate and have unverified causal premises been removed from the SLR question?

### Module 05 — Stage 5: Review Configuration, Boolean Search, Kappa & PRISMA 2020
- **In Simple Words:** Split concepts into PCC facets, test your Boolean string against 5–10 known benchmark seed papers (target **≥90% recall**), log every database run, compute Cohen's κ, and balance your PRISMA 2020 flow diagram.
- **Ask Researcher Before Proceeding:** Did your query achieve ≥90% benchmark recall, and are non-English/ambiguous records routed to an `UNCERTAIN` human queue with 100% exclusion audit?

### Module 06 — Stage 6: Literature Mapping & Page-Anchored Synthesis
- **In Simple Words:** Extract claims into the matrix with concrete **PDF Page Anchors** (the system blocks `Verified by human` without one), inspect the SVG Concept Map + Context × Method coverage gaps, and organize Thematic Clusters.
- **Ask Researcher Before Proceeding:** Did you personally verify the PDF page/table anchor for every row marked verified, without flattening local context?

### Module 07 — R Programming Research Laboratory
- **In Simple Words:** Use R (`renv`, `synthesisr`, `revtools`, `irr`, `bibliometrix`, Quarto) locally for repeatable deduplication and bibliometrics while adjudicating borderline duplicates manually (`DUP-001..005`). *(Browser code previews are clearly labeled SIMULATED PREVIEW.)*
- **Ask Researcher Before Proceeding:** Have you initialized `renv::init()`, kept `01_raw_searches/` read-only, and scheduled manual inspection for fuzzy duplicate pairs?

### Module 08 — Governance, Ethics & Research Integrity
- **In Simple Words:** Log every AI prompt session in the **AI Use Disclosure Log**, practice catching fabricated citations (`Citation Verification Drill`), check copyright/IRB rules in the **Data Safety Matrix**, and verify RBAC folder boundaries.
- **Ask Researcher Before Proceeding:** Have you stripped confidential/IRB data and confirmed zero unverified AI citations remain?

### Module 09 — Final Checklist & Live Quality Assurance Audit Hub
- **In Simple Words:** Run a live audit across all saved Workspace work before writing or submitting: fix any unverified Stage 6 rows, pending Stage 8 AI logs, or PRISMA mismatches, complete the Master 10-Item Checklist, and export `slr_qa_audit_report.md`.
- **Ask Researcher Before Proceeding:** Are Stage 6 unverified rows = 0, pending AI approvals = 0, and PRISMA counts reconciled?

### Module 10 — Comparative Evaluation & Arm E Architecture
- **In Simple Words:** Enter real TP/FP/TN/FN pilot screening counts to calculate Precision, Recall, Specificity, and F1, maintain your **Failure Classification Register**, and audit your workflow against the **Arm E 5-Stage Human-in-the-Loop Blueprint**.
- **Ask Researcher Before Proceeding:** Are you inputting audited counts rather than assumed percentages, and which Dual Verification protocol (Option A vs. Option B) governs Stage 5?
