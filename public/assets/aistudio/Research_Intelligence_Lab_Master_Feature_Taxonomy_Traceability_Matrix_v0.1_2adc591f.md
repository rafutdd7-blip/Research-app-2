# Master Feature Taxonomy & Architecture Traceability Matrix

**Project:** Research Intelligence Lab — Generative AI-Assisted SLR & R Workflow  
**Version:** 0.1  
**Research snapshot:** 25 November 2026  
**Status:** Preliminary research/design baseline — not an implementation certification or novelty claim.

## Purpose

This document connects the project requirements to functional features, architecture components, storage/privacy rules, external software benchmarks, update workflows, and acceptance tests. It consolidates the researcher's Implementation Plan and the subsequent platform vision. Proposed features are not represented as already implemented.

## Unified architecture logic

**Cycle A — Research Operations:** Idea → Six-stage plan → Protocol lock → Ethics/theory gates → Execute → Verify → Publish.

**Cycle B — Platform Evolution:** Monitor → Discover → Propose → Test → Human approve → Release → Distribute.

**Shared governance backbone:** Versioning, provenance, storage, privacy, security, ethics, auditability and cost controls.

## Workbook contents translated into this document

1. Feature Taxonomy — 75 feature records
2. Architecture Traceability — 75 feature-to-architecture mappings
3. Platform Benchmarks — 14 products, tools, archives and standards
4. Storage & Privacy — data classes and storage rules
5. Update Lifecycle — 13 update stages
6. Research Mapping — six-stage funnel and Modules 01–10
7. Acceptance Tests — 44 verification tests
8. Decisions & Risks — architecture decisions and risks
9. Source Register — source provenance

> **Interpretation rules:** “Proposed—not validated” means a design requirement, not an implemented feature. A potential research opportunity is not a verified research gap. Product/tool/standard categories must not be ranked as equivalent. Hash chains alone do not prove authorship or trusted time. Cost and free-tier details must be checked before deployment.


---

# 1. Feature Taxonomy

## GOV-001 — Researcher identity profile
- **Domain:** Governance & Identity / Identity
- **Purpose:** Associate approved actions and export records with a researcher identity.
- **Required behaviour:** Optional sign-in; capture only profile fields needed for the chosen operation; allow editing and sign-out.
- **Expected output:** Profile record and attribution metadata.
- **Operating cycle:** Both
- **Execution locus:** Browser + optional cloud
- **Default storage:** Local profile; optional Firebase Auth
- **Privacy/governance:** Do not auto-insert identity into dossiers or commits without consent.
- **Closest reference:** Firebase Auth; Git identity
- **Build vs integrate:** Integrate
- **Priority:** P2
- **Maturity:** Proposed—not validated
- **Dependencies:** Authentication provider; consent UI
- **Acceptance criterion:** User can inspect/edit/remove profile; no hidden profile transfer.
- **Principal risk/open issue:** Identity leakage; unnecessary personal data collection
- **Sources:** SRC-01

## GOV-002 — Guest/local-only mode
- **Domain:** Governance & Identity / Workspace mode
- **Purpose:** Allow useful operation without account or paid backend.
- **Required behaviour:** Start workspace locally; cloud features remain disabled until configured and approved.
- **Expected output:** Local workspace without sign-in.
- **Operating cycle:** Both
- **Execution locus:** Browser/device
- **Default storage:** IndexedDB + local files
- **Privacy/governance:** Default to local-first; explain device-bound persistence.
- **Closest reference:** Local-first software principles
- **Build vs integrate:** Build
- **Priority:** P1
- **Maturity:** Proposed—not validated
- **Dependencies:** IndexedDB; export/import
- **Acceptance criterion:** Core learning and workspace functions work without authentication.
- **Principal risk/open issue:** Browser data eviction; device loss
- **Sources:** SRC-01

## GOV-003 — Five-class data classification
- **Domain:** Governance & Identity / Data classification
- **Purpose:** Prevent public, private, restricted and secret data from being mixed.
- **Required behaviour:** Label shared public knowledge, personal workspace, restricted research data, secrets, scholarly/release records.
- **Expected output:** Classification labels and policy enforcement.
- **Operating cycle:** Both
- **Execution locus:** All layers
- **Default storage:** Metadata + policy rules
- **Privacy/governance:** Restricted data and secrets excluded from public repos and general AI calls.
- **Closest reference:** FAIR4RS; RO-Crate metadata concept
- **Build vs integrate:** Build
- **Priority:** P1
- **Maturity:** Proposed—not validated
- **Dependencies:** Policy schema; UI labels
- **Acceptance criterion:** Every stored object has a class or documented exception.
- **Principal risk/open issue:** Misclassification; accidental publication
- **Sources:** SRC-01;SRC-09;SRC-11

## GOV-004 — Researcher approval controls
- **Domain:** Governance & Identity / Human authority
- **Purpose:** Keep consequential research and release decisions under human control.
- **Required behaviour:** Require explicit approval for protocol amendments, ethics gates, update releases, local installs and external submissions.
- **Expected output:** Timestamped approval/decline record.
- **Operating cycle:** Both
- **Execution locus:** Browser + local agent + central repo
- **Default storage:** Local audit; approved public release metadata only
- **Privacy/governance:** No autonomous change to locked protocol or ethics status.
- **Closest reference:** OSF registration concept; project brief
- **Build vs integrate:** Build
- **Priority:** P1
- **Maturity:** Proposed—not validated
- **Dependencies:** Approval state machine; audit log
- **Acceptance criterion:** Unapproved action cannot pass the relevant gate.
- **Principal risk/open issue:** Automation overreach
- **Sources:** SRC-01;SRC-20

## GOV-005 — Retention and deletion policy
- **Domain:** Governance & Identity / Policy
- **Purpose:** Make data lifecycle explicit and user-controlled.
- **Required behaviour:** Set archive/trash/permanent deletion rules by data class; show effects before deletion.
- **Expected output:** Retention and deletion records.
- **Operating cycle:** Both
- **Execution locus:** Browser/device; optional cloud
- **Default storage:** IndexedDB/local filesystem; optional Firestore
- **Privacy/governance:** Honor institutional retention for restricted data; general app does not decide IRB retention.
- **Closest reference:** Project brief
- **Build vs integrate:** Build
- **Priority:** P1
- **Maturity:** Proposed—not validated
- **Dependencies:** Data classification; export; delete workflow
- **Acceptance criterion:** Selected record deletion is tested; unsynced data is never silently purged.
- **Principal risk/open issue:** Irrecoverable deletion; policy conflict
- **Sources:** SRC-01

## RES-001 — Raw research thought capture
- **Domain:** Research Operations / Idea intake
- **Purpose:** Convert unstructured ideas into structured research inputs without prematurely narrowing them.
- **Required behaviour:** Rich-text/plain-text capture with timestamp, tags and provenance.
- **Expected output:** Raw idea record.
- **Operating cycle:** A
- **Execution locus:** Browser/device
- **Default storage:** IndexedDB
- **Privacy/governance:** Private by default; no AI transmission until user initiates it.
- **Closest reference:** Elicit Research Agent as adjacent workflow
- **Build vs integrate:** Build
- **Priority:** P1
- **Maturity:** Proposed—not validated
- **Dependencies:** Local workspace
- **Acceptance criterion:** Idea survives reload/offline; edit history maintained.
- **Principal risk/open issue:** Premature framing; data loss
- **Sources:** SRC-04;SRC-05

## RES-002 — Seed paper and reference ingestion
- **Domain:** Research Operations / Seed materials
- **Purpose:** Ground early planning in user-selected literature.
- **Required behaviour:** Accept approved .txt/.md/.bib/.ris files and source URLs; validate format and parse metadata.
- **Expected output:** Seed source inventory with unresolved parsing flags.
- **Operating cycle:** A
- **Execution locus:** Browser/device; optional server-side AI after consent
- **Default storage:** Local files + metadata in IndexedDB
- **Privacy/governance:** Do not upload whole copyrighted PDFs by default.
- **Closest reference:** Zotero; Elicit
- **Build vs integrate:** Integrate
- **Priority:** P1
- **Maturity:** Proposed—not validated
- **Dependencies:** File parser; source registry; consent
- **Acceptance criterion:** Each imported item has source identity and parsing status.
- **Principal risk/open issue:** Copyright/privacy; malformed records
- **Sources:** SRC-01;SRC-12

## RES-003 — Research source registry
- **Domain:** Research Operations / Source registry
- **Purpose:** Track source origin and verification status.
- **Required behaviour:** Store DOI/URL, title, publisher, date accessed, source type and verification state.
- **Expected output:** Source records linked to ideas/plans.
- **Operating cycle:** A
- **Execution locus:** Browser/device
- **Default storage:** IndexedDB; exportable
- **Privacy/governance:** Public bibliographic metadata separated from private notes and files.
- **Closest reference:** RO-Crate
- **Build vs integrate:** Build
- **Priority:** P1
- **Maturity:** Proposed—not validated
- **Dependencies:** Metadata schema; DOI/URL validation
- **Acceptance criterion:** Every plan claim linked to source or labelled unverified.
- **Principal risk/open issue:** False source authority
- **Sources:** SRC-09

## RES-004 — Idea clarification and normalization
- **Domain:** Research Operations / AI-assisted planning
- **Purpose:** Help structure the researcher's initial idea without claiming novelty.
- **Required behaviour:** User-triggered AI proposes concepts, scope possibilities, assumptions and unresolved questions.
- **Expected output:** Provisional structured idea.
- **Operating cycle:** A
- **Execution locus:** Server-side Gemini only after consent, or local manual entry
- **Default storage:** Local draft; optional ephemeral API request
- **Privacy/governance:** Show exactly what is sent; no background upload.
- **Closest reference:** Elicit Research Agent
- **Build vs integrate:** Integrate
- **Priority:** P1
- **Maturity:** Proposed—not validated
- **Dependencies:** Gemini server route; consent; output schema
- **Acceptance criterion:** Prompt/input and output are logged; user can reject all suggestions.
- **Principal risk/open issue:** Hallucinated novelty; sensitive context transfer
- **Sources:** SRC-01;SRC-04

## RES-005 — Six-stage plan builder
- **Domain:** Research Operations / Six-stage funnel
- **Purpose:** Create the project's required six-stage research plan.
- **Required behaviour:** Structured editor preserving exact six stage names and their outputs.
- **Expected output:** Six-stage draft plan.
- **Operating cycle:** A
- **Execution locus:** Browser + optional AI server
- **Default storage:** IndexedDB
- **Privacy/governance:** Private by default.
- **Closest reference:** Elicit; Renku project configuration
- **Build vs integrate:** Build
- **Priority:** P1
- **Maturity:** Proposed—not validated
- **Dependencies:** RES-001–004; schema validation
- **Acceptance criterion:** All six stages exist; no stage silently renamed or omitted.
- **Principal risk/open issue:** Stage conflation; incomplete plan
- **Sources:** SRC-01;SRC-02

## RES-006 — Subject Area definition
- **Domain:** Research Operations / Stage 1
- **Purpose:** Record broad disciplinary starting point.
- **Required behaviour:** Researcher enters subject and rationale; AI may suggest alternatives.
- **Expected output:** Stage 1 output.
- **Operating cycle:** A
- **Execution locus:** Browser
- **Default storage:** IndexedDB
- **Privacy/governance:** Private draft.
- **Closest reference:** Project brief
- **Build vs integrate:** Build
- **Priority:** P1
- **Maturity:** Proposed—not validated
- **Dependencies:** RES-005
- **Acceptance criterion:** Stage output saved with decision status.
- **Principal risk/open issue:** Over-narrowing
- **Sources:** SRC-01

## RES-007 — Research Area definition
- **Domain:** Research Operations / Stage 2
- **Purpose:** Narrow subject to a researchable area.
- **Required behaviour:** Capture focus, context and boundaries.
- **Expected output:** Stage 2 output.
- **Operating cycle:** A
- **Execution locus:** Browser
- **Default storage:** IndexedDB
- **Privacy/governance:** Private draft.
- **Closest reference:** Project brief
- **Build vs integrate:** Build
- **Priority:** P1
- **Maturity:** Proposed—not validated
- **Dependencies:** RES-006
- **Acceptance criterion:** Researcher approves or revises stage.
- **Principal risk/open issue:** Premature assumptions
- **Sources:** SRC-01

## RES-008 — Problem Area mapping
- **Domain:** Research Operations / Stage 3
- **Purpose:** Identify domain-level tensions or unresolved themes.
- **Required behaviour:** Map issues, concepts, populations, settings and debates.
- **Expected output:** Problem-area map.
- **Operating cycle:** A
- **Execution locus:** Browser
- **Default storage:** IndexedDB
- **Privacy/governance:** Private draft.
- **Closest reference:** Project brief
- **Build vs integrate:** Build
- **Priority:** P1
- **Maturity:** Proposed—not validated
- **Dependencies:** RES-007
- **Acceptance criterion:** Map separates evidence from proposed interpretations.
- **Principal risk/open issue:** False gap claim
- **Sources:** SRC-01

## RES-009 — Problem Identification
- **Domain:** Research Operations / Stage 4
- **Purpose:** Formulate a defensible research problem/puzzle.
- **Required behaviour:** Record preliminary evidence, competing explanations, assumptions and missing knowledge.
- **Expected output:** Problem statement and evidence ledger.
- **Operating cycle:** A
- **Execution locus:** Browser + optional AI
- **Default storage:** IndexedDB
- **Privacy/governance:** AI use is consent-based.
- **Closest reference:** Problematization literature to be researched separately
- **Build vs integrate:** Build
- **Priority:** P1
- **Maturity:** Proposed—not validated
- **Dependencies:** RES-008; source registry
- **Acceptance criterion:** Potential gap is never labelled verified without review.
- **Principal risk/open issue:** Novelty overclaim
- **Sources:** SRC-01

## RES-010 — Research Design / Review Configuration
- **Domain:** Research Operations / Stage 5
- **Purpose:** Separate empirical design from literature review configuration.
- **Required behaviour:** Separate fields for empirical strategy and review type/configuration.
- **Expected output:** Stage 5 design output.
- **Operating cycle:** A
- **Execution locus:** Browser
- **Default storage:** IndexedDB
- **Privacy/governance:** Private draft.
- **Closest reference:** Project brief
- **Build vs integrate:** Build
- **Priority:** P1
- **Maturity:** Proposed—not validated
- **Dependencies:** RES-009
- **Acceptance criterion:** UI and data schema keep two concepts distinct.
- **Principal risk/open issue:** Category error
- **Sources:** SRC-01

## RES-011 — Literature Mapping
- **Domain:** Research Operations / Stage 6
- **Purpose:** Map the literature landscape before later discovery/execution.
- **Required behaviour:** Capture theoretical, empirical, methodological and contextual mapping dimensions.
- **Expected output:** Stage 6 mapping output.
- **Operating cycle:** A
- **Execution locus:** Browser
- **Default storage:** IndexedDB
- **Privacy/governance:** Private draft.
- **Closest reference:** Project brief
- **Build vs integrate:** Build
- **Priority:** P1
- **Maturity:** Proposed—not validated
- **Dependencies:** RES-010; source registry
- **Acceptance criterion:** Six-stage funnel ends at Literature Mapping as specified.
- **Principal risk/open issue:** Confusion with downstream Literature Discovery
- **Sources:** SRC-01

## RES-012 — Devil's Advocate review
- **Domain:** Research Operations / Critique
- **Purpose:** Expose weak assumptions and alternative framings.
- **Required behaviour:** User-triggered critique per stage; output categorized by evidence, logic and uncertainty.
- **Expected output:** Critique report.
- **Operating cycle:** A
- **Execution locus:** Gemini server after consent
- **Default storage:** Local report; request metadata log
- **Privacy/governance:** No automatic protocol modification.
- **Closest reference:** Custom capability; no exact platform equivalence established
- **Build vs integrate:** Build
- **Priority:** P2
- **Maturity:** Proposed—not validated
- **Dependencies:** RES-005; model; source access
- **Acceptance criterion:** Critique is labelled AI-generated and researcher-reviewed.
- **Principal risk/open issue:** False confidence; adversarial overreach
- **Sources:** SRC-01

## RES-013 — Typed plan schema validation
- **Domain:** Research Operations / Structured output
- **Purpose:** Prevent incomplete or malformed plan outputs.
- **Required behaviour:** Validate required fields, types, status labels and stage order.
- **Expected output:** Valid/invalid structured plan with errors.
- **Operating cycle:** A
- **Execution locus:** Browser/server
- **Default storage:** IndexedDB
- **Privacy/governance:** Do not treat schema validity as factual truth.
- **Closest reference:** Structured output patterns
- **Build vs integrate:** Build
- **Priority:** P1
- **Maturity:** Proposed—not validated
- **Dependencies:** RES-005; schema version
- **Acceptance criterion:** Invalid schema cannot be locked.
- **Principal risk/open issue:** Schema correctness mistaken for evidence validity
- **Sources:** SRC-01

## RES-014 — Plan version history
- **Domain:** Research Operations / Versioning
- **Purpose:** Preserve every meaningful approved version.
- **Required behaviour:** Create immutable snapshots with parent version, reason, author and date.
- **Expected output:** Versioned plan history.
- **Operating cycle:** A
- **Execution locus:** Browser; optional private cloud
- **Default storage:** IndexedDB; optional Firestore
- **Privacy/governance:** No public repository for private plans.
- **Closest reference:** Git; OSF Registration concept
- **Build vs integrate:** Build
- **Priority:** P1
- **Maturity:** Proposed—not validated
- **Dependencies:** RES-013; local audit
- **Acceptance criterion:** Older versions remain readable and exportable.
- **Principal risk/open issue:** Version drift
- **Sources:** SRC-20

## RES-015 — Lock six-stage plan
- **Domain:** Research Operations / Protocol lock
- **Purpose:** Prevent casual changes after execution begins.
- **Required behaviour:** Lock snapshot; later changes create amendment/new version, not overwrite.
- **Expected output:** Locked snapshot and lock record.
- **Operating cycle:** A
- **Execution locus:** Browser/device
- **Default storage:** IndexedDB; optional cloud sync
- **Privacy/governance:** Local/private; public registration only by explicit user action.
- **Closest reference:** OSF Registrations
- **Build vs integrate:** Build
- **Priority:** P1
- **Maturity:** Proposed—not validated
- **Dependencies:** RES-014; approval
- **Acceptance criterion:** Locked version remains immutable in app logic.
- **Principal risk/open issue:** False immutability if DB editing possible
- **Sources:** SRC-20

## RES-016 — Versioned protocol amendment
- **Domain:** Research Operations / Protocol amendment
- **Purpose:** Track justified changes after lock.
- **Required behaviour:** Record reason, date, affected stage, old/new values, approval and impact.
- **Expected output:** Amendment record linked to original snapshot.
- **Operating cycle:** A
- **Execution locus:** Browser/device
- **Default storage:** IndexedDB; optional private cloud
- **Privacy/governance:** Never change registered protocol silently.
- **Closest reference:** OSF Registrations
- **Build vs integrate:** Build
- **Priority:** P1
- **Maturity:** Proposed—not validated
- **Dependencies:** RES-015; audit
- **Acceptance criterion:** Amendment creates explicit delta and preserves original.
- **Principal risk/open issue:** Undisclosed post-hoc changes
- **Sources:** SRC-20

## RES-017 — Plan-specific ethics prerequisite gates
- **Domain:** Research Operations / Ethics gates
- **Purpose:** Prevent execution bundles from being released before ethics questions are reviewed.
- **Required behaviour:** Compile plan-sensitive ethics questions; distinguish required institutional review from app checklist.
- **Expected output:** Gate decision record.
- **Operating cycle:** A
- **Execution locus:** Browser; Local Agent for execution gating
- **Default storage:** IndexedDB/local audit
- **Privacy/governance:** No app-level gate substitutes for IRB approval.
- **Closest reference:** Research ethics systems; custom gate logic
- **Build vs integrate:** Build
- **Priority:** P1
- **Maturity:** Proposed—not validated
- **Dependencies:** RES-015; governance rubric
- **Acceptance criterion:** Blocked parts remain blocked until required decisions recorded.
- **Principal risk/open issue:** False claim of ethics approval
- **Sources:** SRC-01

## RES-018 — Theoretical/methodological prerequisite gates
- **Domain:** Research Operations / Theory gates
- **Purpose:** Check conceptual and methodological readiness before execution.
- **Required behaviour:** Generate plan-specific theoretical/methodological hurdles and evidence prompts.
- **Expected output:** Gate record and unresolved issues.
- **Operating cycle:** A
- **Execution locus:** Browser
- **Default storage:** IndexedDB/local audit
- **Privacy/governance:** Private by default.
- **Closest reference:** Custom gate logic
- **Build vs integrate:** Build
- **Priority:** P1
- **Maturity:** Proposed—not validated
- **Dependencies:** RES-015; methodological canon
- **Acceptance criterion:** Unresolved critical hurdle remains visible; no auto-pass.
- **Principal risk/open issue:** Checklist formalism
- **Sources:** SRC-01

## RES-019 — Parts 1–8 execution stepper
- **Domain:** Research Operations / Execution gates
- **Purpose:** Coordinate staged research work after plan lock.
- **Required behaviour:** Each part has status, prerequisites, outputs and exit criteria.
- **Expected output:** Part state and completion evidence.
- **Operating cycle:** A
- **Execution locus:** Browser + local device
- **Default storage:** IndexedDB/local files
- **Privacy/governance:** Private project execution data.
- **Closest reference:** Custom orchestration; Galaxy workflows adjacent
- **Build vs integrate:** Build
- **Priority:** P1
- **Maturity:** Proposed—not validated
- **Dependencies:** RES-017/018; runner
- **Acceptance criterion:** No part unlocks when mandatory gate unresolved.
- **Principal risk/open issue:** Unsafe premature execution
- **Sources:** SRC-01;SRC-22

## RES-020 — Bash/PowerShell/R script bundle generation
- **Domain:** Research Operations / Script generation
- **Purpose:** Prepare reproducible local execution files.
- **Required behaviour:** Generate parameterized, sanitized scripts from approved plan and environment template.
- **Expected output:** Script bundle and manifest.
- **Operating cycle:** A
- **Execution locus:** Server-generated template + local download
- **Default storage:** Local filesystem
- **Privacy/governance:** Never embed credentials; .Renviron template contains placeholders only.
- **Closest reference:** Whole Tale; GitHub releases
- **Build vs integrate:** Build
- **Priority:** P2
- **Maturity:** Proposed—not validated
- **Dependencies:** RES-019; OS target; template tests
- **Acceptance criterion:** Generated scripts pass lint/syntax validation; no secret exposure.
- **Principal risk/open issue:** Unsafe scripts; incorrect assumptions
- **Sources:** SRC-03;SRC-01

## RES-021 — Human-approved local script execution
- **Domain:** Research Operations / Local execution
- **Purpose:** Allow researcher to run approved scripts on their device.
- **Required behaviour:** Local Agent or explicit manual execution; preview commands and permissions first.
- **Expected output:** Execution result and logs.
- **Operating cycle:** A
- **Execution locus:** Local device
- **Default storage:** Local filesystem
- **Privacy/governance:** No remote arbitrary command execution.
- **Closest reference:** Whole Tale; Galaxy; DataLad
- **Build vs integrate:** Build
- **Priority:** P2
- **Maturity:** Proposed—not validated
- **Dependencies:** RES-020; Local Agent
- **Acceptance criterion:** User confirms each privileged/local change; output is recorded.
- **Principal risk/open issue:** Arbitrary code execution
- **Sources:** SRC-03;SRC-22;SRC-08

## RES-022 — Glass-box tool orchestration trace
- **Domain:** Research Operations / Tool trace
- **Purpose:** Make actual system operations inspectable.
- **Required behaviour:** Record tool name, purpose, input summary, output status, source refs, duration and errors.
- **Expected output:** Chronological trace.
- **Operating cycle:** A/B
- **Execution locus:** Server + browser
- **Default storage:** Local audit; public sanitized telemetry only if approved
- **Privacy/governance:** Redact tokens, private prompts and sensitive fields.
- **Closest reference:** GitHub Actions logs; research provenance
- **Build vs integrate:** Build
- **Priority:** P1
- **Maturity:** Proposed—not validated
- **Dependencies:** Tool adapters; logging schema
- **Acceptance criterion:** Trace records only real invoked tools; no fake telemetry.
- **Principal risk/open issue:** Secret leakage; misleading traces
- **Sources:** SRC-01;SRC-14

## RES-023 — Literature search and screening handoff
- **Domain:** Research Operations / Search & screening
- **Purpose:** Connect Module 05 workflows to a research project.
- **Required behaviour:** Store search strings, dates, sources, dedup counts, screening decisions and reasons.
- **Expected output:** Search/screening dataset.
- **Operating cycle:** A
- **Execution locus:** Browser/local research tools
- **Default storage:** Local files + IndexedDB metadata
- **Privacy/governance:** Copyrighted full texts remain local unless permitted.
- **Closest reference:** Elicit; ASReview; Rayyan
- **Build vs integrate:** Integrate
- **Priority:** P2
- **Maturity:** Proposed—not validated
- **Dependencies:** Module 05; citation manager
- **Acceptance criterion:** Records preserve decision history and denominator counts.
- **Principal risk/open issue:** Unreproducible screening
- **Sources:** SRC-04;SRC-22

## RES-024 — Evidence extraction and synthesis handoff
- **Domain:** Research Operations / Evidence & synthesis
- **Purpose:** Connect Module 06 outputs to claims and source passages.
- **Required behaviour:** Capture item ID, field, passage locator, claim links, reviewer status and uncertainty.
- **Expected output:** Evidence matrix and claim map.
- **Operating cycle:** A
- **Execution locus:** Browser/local
- **Default storage:** Local files + IndexedDB
- **Privacy/governance:** Do not invent source passages; maintain copyrighted content safeguards.
- **Closest reference:** Elicit; RO-Crate
- **Build vs integrate:** Integrate
- **Priority:** P2
- **Maturity:** Proposed—not validated
- **Dependencies:** Module 06; source registry
- **Acceptance criterion:** Every substantive claim has evidence links or uncertainty flag.
- **Principal risk/open issue:** Unsupported synthesis
- **Sources:** SRC-04;SRC-09

## RND-001 — Research Opportunity Radar
- **Domain:** Platform Evolution / Research radar
- **Purpose:** Find potentially relevant developments and emerging questions.
- **Required behaviour:** Monitor approved scholarly/open sources; create source-linked proposals.
- **Expected output:** Opportunity inbox.
- **Operating cycle:** B
- **Execution locus:** Scheduled public source checks + browser review
- **Default storage:** Public metadata centrally; private idea notes local
- **Privacy/governance:** No private project content sent in routine checks.
- **Closest reference:** Litmaps; Elicit
- **Build vs integrate:** Build
- **Priority:** P2
- **Maturity:** Proposed—not validated
- **Dependencies:** Source registry; search APIs
- **Acceptance criterion:** Every opportunity cites source and is labelled potential, not verified gap.
- **Principal risk/open issue:** Novelty overclaim; incomplete coverage
- **Sources:** SRC-04;SRC-05

## RND-002 — Official source registry
- **Domain:** Platform Evolution / Source monitoring
- **Purpose:** Prefer authoritative sources for methodology and software updates.
- **Required behaviour:** Maintain allowlist of official standards, APIs, package registries and repositories.
- **Expected output:** Source catalogue with monitoring cadence.
- **Operating cycle:** B
- **Execution locus:** Central scheduled jobs
- **Default storage:** GitHub public repository
- **Privacy/governance:** Only public source metadata.
- **Closest reference:** GitHub Actions scheduled workflows
- **Build vs integrate:** Build
- **Priority:** P1
- **Maturity:** Proposed—not validated
- **Dependencies:** Source policy; workflow schedule
- **Acceptance criterion:** Each monitored source has owner, URL, frequency and failure status.
- **Principal risk/open issue:** Source drift; polling burden
- **Sources:** SRC-14;SRC-15

## RND-003 — Version/document change detection
- **Domain:** Platform Evolution / Change detection
- **Purpose:** Detect new releases or altered documentation.
- **Required behaviour:** Compare version, publication date, metadata, content hash and relevant sections.
- **Expected output:** Change event with old/new reference.
- **Operating cycle:** B
- **Execution locus:** Central automation
- **Default storage:** Public update registry
- **Privacy/governance:** No personal data in request or result.
- **Closest reference:** GitHub Actions; package registries
- **Build vs integrate:** Build
- **Priority:** P1
- **Maturity:** Proposed—not validated
- **Dependencies:** RND-002; connectors
- **Acceptance criterion:** False positives and no-change states reported accurately.
- **Principal risk/open issue:** Website changes mistaken as substantive update
- **Sources:** SRC-14;SRC-15

## RND-004 — Protocol-aware change-impact assessment
- **Domain:** Platform Evolution / Impact analysis
- **Purpose:** Identify projects or artifacts potentially affected by a changed dependency/guideline.
- **Required behaviour:** Use dependency and version references to map change to plans, scripts, manual sections and outputs.
- **Expected output:** Impact report with affected artifacts.
- **Operating cycle:** B
- **Execution locus:** Local/private analysis preferred
- **Default storage:** Private local project index
- **Privacy/governance:** Never upload private project registry to public central hub.
- **Closest reference:** DVC; RO-Crate; Whole Tale
- **Build vs integrate:** Build
- **Priority:** P1
- **Maturity:** Novelty hypothesis—unvalidated
- **Dependencies:** Project dependency graph; version metadata
- **Acceptance criterion:** Impact links are explainable and distinguish potential from confirmed impact.
- **Principal risk/open issue:** False impact alerts; missed dependencies
- **Sources:** SRC-03;SRC-06;SRC-09

## RND-005 — AI-assisted update proposal
- **Domain:** Platform Evolution / Update proposals
- **Purpose:** Draft manual, code, API adapter or workflow changes.
- **Required behaviour:** AI proposes typed patch with source evidence, rationale, affected files and tests.
- **Expected output:** Reviewable proposal/patch.
- **Operating cycle:** B
- **Execution locus:** Cloud AI with explicit public input or local human editing
- **Default storage:** GitHub draft branch for public code; local for private
- **Privacy/governance:** No private workspace content transmitted by default.
- **Closest reference:** GitHub pull requests; AI coding agents
- **Build vs integrate:** Build
- **Priority:** P2
- **Maturity:** Proposed—not validated
- **Dependencies:** RND-003; model access; branch workflow
- **Acceptance criterion:** Patch is labelled AI-generated and cannot auto-merge.
- **Principal risk/open issue:** Unverified patch; hallucinated docs
- **Sources:** SRC-14

## RND-006 — Continuous integration tests
- **Domain:** Platform Evolution / Automated QA
- **Purpose:** Automatically test builds, unit tests, schema and documentation.
- **Required behaviour:** Trigger on pull requests, commits and scheduled runs.
- **Expected output:** Test result artifact.
- **Operating cycle:** B
- **Execution locus:** GitHub-hosted or local runner
- **Default storage:** CI artifacts/reports
- **Privacy/governance:** Use synthetic/public test fixtures; do not upload user data.
- **Closest reference:** GitHub Actions
- **Build vs integrate:** Integrate
- **Priority:** P1
- **Maturity:** Proposed—not validated
- **Dependencies:** Public repo; workflow configuration
- **Acceptance criterion:** Tests run from versioned workflow and report commit SHA.
- **Principal risk/open issue:** Free-tier limits; supply-chain risk
- **Sources:** SRC-14;SRC-15

## RND-007 — Local compatibility test node
- **Domain:** Platform Evolution / Device testing
- **Purpose:** Use installed devices for opt-in tests of OS/browser/R/software combinations.
- **Required behaviour:** Local Agent reports approved version/capability checks and test results.
- **Expected output:** Sanitized compatibility report.
- **Operating cycle:** B
- **Execution locus:** Opt-in local device
- **Default storage:** Local test results; public aggregate only by consent
- **Privacy/governance:** No personal files or project names in diagnostics.
- **Closest reference:** Local runners; Renku/Whole Tale concepts
- **Build vs integrate:** Build
- **Priority:** P2
- **Maturity:** Proposed—not validated
- **Dependencies:** Local Agent; test matrix
- **Acceptance criterion:** Opt-in, revocable, minimal telemetry; test artifacts reproducible.
- **Principal risk/open issue:** Consent; inconsistent device environments
- **Sources:** SRC-02;SRC-03

## RND-008 — Research Intelligence Local Agent (RILA)
- **Domain:** Platform Evolution / Local agent
- **Purpose:** Bridge the PWA to local tools with bounded permissions.
- **Required behaviour:** Pair securely; allowlist operations; require approval for installation and shell execution.
- **Expected output:** Local capability API and audit log.
- **Operating cycle:** B
- **Execution locus:** Installed device
- **Default storage:** Local filesystem; local logs
- **Privacy/governance:** No exposed unauthenticated localhost command endpoint.
- **Closest reference:** Zotero Local API as integration pattern
- **Build vs integrate:** Research required
- **Priority:** P3
- **Maturity:** Proposed—not validated
- **Dependencies:** Native agent packaging; secure IPC; threat model
- **Acceptance criterion:** Unauthenticated arbitrary command execution impossible in tests.
- **Principal risk/open issue:** High security burden; native packaging complexity
- **Sources:** SRC-12

## RND-009 — PWA application update lifecycle
- **Domain:** Platform Evolution / Application updates
- **Purpose:** Update application shell without losing research data.
- **Required behaviour:** Check manifest; stage cache; verify integrity; activate safely; preserve DB migration compatibility.
- **Expected output:** Updated app assets and migration result.
- **Operating cycle:** B
- **Execution locus:** Browser/service worker
- **Default storage:** Cache Storage separate from IndexedDB
- **Privacy/governance:** Update traffic contains no personal research records.
- **Closest reference:** Service Worker/PWA; GitHub releases
- **Build vs integrate:** Integrate
- **Priority:** P2
- **Maturity:** Proposed—not validated
- **Dependencies:** App release manifest; service worker
- **Acceptance criterion:** Update preserves IndexedDB and supports rollback/recovery.
- **Principal risk/open issue:** Browser lifecycle limitations; migration failure
- **Sources:** SRC-16

## RND-010 — Living Manual distribution
- **Domain:** Platform Evolution / Manual updates
- **Purpose:** Update manuals independently from app releases.
- **Required behaviour:** Download approved docs, maintain versions, cache offline, show diff and source.
- **Expected output:** Versioned manual package.
- **Operating cycle:** B
- **Execution locus:** Central GitHub + local PWA cache
- **Default storage:** GitHub public repo; Cache Storage
- **Privacy/governance:** Only public approved documentation centrally stored.
- **Closest reference:** GitHub release; RO-Crate metadata
- **Build vs integrate:** Build
- **Priority:** P1
- **Maturity:** Proposed—not validated
- **Dependencies:** RND-002; versioned docs
- **Acceptance criterion:** Old manual retained; source and approval visible.
- **Principal risk/open issue:** Stale or inconsistent documentation
- **Sources:** SRC-16;SRC-09

## RND-011 — Methodological canon update
- **Domain:** Platform Evolution / Canon governance
- **Purpose:** Maintain standards and guidance without silently rewriting active protocols.
- **Required behaviour:** Draft change; cite source; human review; release new canon version.
- **Expected output:** Versioned methodological canon.
- **Operating cycle:** B
- **Execution locus:** Central repo; local pinned copy
- **Default storage:** Public GitHub + local cache
- **Privacy/governance:** Project-specific notes remain local.
- **Closest reference:** RO-Crate/FAIR4RS concepts
- **Build vs integrate:** Build
- **Priority:** P1
- **Maturity:** Proposed—not validated
- **Dependencies:** RND-010; reviewer policy
- **Acceptance criterion:** Locked projects retain canon version they used.
- **Principal risk/open issue:** Methodological drift; false authority
- **Sources:** SRC-09;SRC-11

## RND-012 — Pull request and human release approval
- **Domain:** Platform Evolution / Release governance
- **Purpose:** Control production changes and provenance.
- **Required behaviour:** Create branch, tests, review, merge, tag and release.
- **Expected output:** Approved release record.
- **Operating cycle:** B
- **Execution locus:** GitHub
- **Default storage:** Public repository
- **Privacy/governance:** Only public content; no private logs or secrets.
- **Closest reference:** GitHub Actions and Releases
- **Build vs integrate:** Integrate
- **Priority:** P1
- **Maturity:** Proposed—not validated
- **Dependencies:** RND-005/006; branch protection
- **Acceptance criterion:** No autonomous merge/release of substantive changes.
- **Principal risk/open issue:** Account compromise; test bypass
- **Sources:** SRC-14;SRC-16

## RND-013 — Zenodo version archive
- **Domain:** Platform Evolution / Scholarly archive
- **Purpose:** Make approved releases citable and persistent.
- **Required behaviour:** Connect GitHub repository; archive new releases; record DOI and metadata.
- **Expected output:** Zenodo record linked to release.
- **Operating cycle:** B
- **Execution locus:** External scholarly archive
- **Default storage:** Zenodo
- **Privacy/governance:** Only approved public release artifacts.
- **Closest reference:** Zenodo GitHub integration
- **Build vs integrate:** Integrate
- **Priority:** P2
- **Maturity:** Proposed—not validated
- **Dependencies:** GitHub release; Zenodo account
- **Acceptance criterion:** DOI maps to exact release and archive status verified.
- **Principal risk/open issue:** Wrong license; archive contains private material
- **Sources:** SRC-17;SRC-18

## RND-014 — OSF Registration export
- **Domain:** Platform Evolution / Protocol archive
- **Purpose:** Prepare protocol snapshots for appropriate preregistration.
- **Required behaviour:** Generate structured registration package; researcher submits through Registration workflow.
- **Expected output:** Registration-ready protocol pack.
- **Operating cycle:** A
- **Execution locus:** Local export + OSF user workflow
- **Default storage:** Local export; OSF Registration after approval
- **Privacy/governance:** No automatic submission; check anonymization/embargo choices.
- **Closest reference:** OSF Registrations
- **Build vs integrate:** Integrate
- **Priority:** P2
- **Maturity:** Proposed—not validated
- **Dependencies:** Locked plan; registration eligibility
- **Acceptance criterion:** Registration timing and amendments are accurately disclosed.
- **Principal risk/open issue:** Misuse as general storage; eligibility mismatch
- **Sources:** SRC-19;SRC-20;SRC-21

## RND-015 — Rollback and recovery
- **Domain:** Platform Evolution / Rollback
- **Purpose:** Recover from defective application/manual release.
- **Required behaviour:** Keep previous version manifest and migration rollback strategy; test recovery.
- **Expected output:** Rollback record and recovered version.
- **Operating cycle:** B
- **Execution locus:** Device + repository
- **Default storage:** Cache/release history/local backup
- **Privacy/governance:** Do not roll back/delete user data.
- **Closest reference:** Git releases; PWA lifecycle
- **Build vs integrate:** Build
- **Priority:** P2
- **Maturity:** Proposed—not validated
- **Dependencies:** RND-009/010/012
- **Acceptance criterion:** Previous app/manual can be restored without losing workspace.
- **Principal risk/open issue:** Irreversible DB migrations
- **Sources:** SRC-16

## DAT-001 — IndexedDB workspace
- **Domain:** Storage & Data Governance / Local database
- **Purpose:** Store structured personal workspace records locally.
- **Required behaviour:** Versioned object stores, migrations, stable IDs, transactions.
- **Expected output:** Offline-capable personal workspace.
- **Operating cycle:** Both
- **Execution locus:** Browser/device
- **Default storage:** IndexedDB
- **Privacy/governance:** Local by default; browser/device-bound.
- **Closest reference:** Local-first principles; browser storage API to validate
- **Build vs integrate:** Build
- **Priority:** P1
- **Maturity:** Proposed—not validated
- **Dependencies:** Data schema; backup/export
- **Acceptance criterion:** Reload/offline tests pass; schema migration preserves records.
- **Principal risk/open issue:** Browser eviction; quota limits
- **Sources:** SRC-01

## DAT-002 — Cache Storage separation
- **Domain:** Storage & Data Governance / Cache
- **Purpose:** Cache app shell and approved public manuals independently from personal data.
- **Required behaviour:** Service worker caches versioned static files and manuals; never clears IndexedDB during routine cache updates.
- **Expected output:** Offline app/manual cache.
- **Operating cycle:** B
- **Execution locus:** Browser
- **Default storage:** Cache Storage
- **Privacy/governance:** Public assets only unless explicitly approved.
- **Closest reference:** PWA service worker architecture
- **Build vs integrate:** Build
- **Priority:** P1
- **Maturity:** Proposed—not validated
- **Dependencies:** PWA; RND-009/010
- **Acceptance criterion:** Cache clear/update leaves personal records untouched.
- **Principal risk/open issue:** Accidental data deletion; stale cache
- **Sources:** SRC-01

## DAT-003 — Local research files
- **Domain:** Storage & Data Governance / Filesystem
- **Purpose:** Keep large files and restricted material in researcher-controlled storage.
- **Required behaviour:** Use explicit File System Access API where supported, otherwise download/select-folder workflow or Local Agent.
- **Expected output:** Local file references and project folder.
- **Operating cycle:** A/B
- **Execution locus:** Local device
- **Default storage:** Filesystem
- **Privacy/governance:** No automatic cloud uploads.
- **Closest reference:** DataLad; Zotero local model
- **Build vs integrate:** Integrate
- **Priority:** P1
- **Maturity:** Proposed—not validated
- **Dependencies:** Browser permissions; optional agent
- **Acceptance criterion:** App clearly shows link/permission state; no false unrestricted access.
- **Principal risk/open issue:** Browser compatibility; file relocation
- **Sources:** SRC-07;SRC-12

## DAT-004 — Shared source/manual repository
- **Domain:** Storage & Data Governance / Public repository
- **Purpose:** Maintain reusable public code and documentation centrally.
- **Required behaviour:** Git repository, branches, PRs, release tags, issues.
- **Expected output:** Public development history.
- **Operating cycle:** B
- **Execution locus:** GitHub
- **Default storage:** Public repository
- **Privacy/governance:** Only reviewed public content; secrets excluded.
- **Closest reference:** GitHub
- **Build vs integrate:** Integrate
- **Priority:** P1
- **Maturity:** Proposed—not validated
- **Dependencies:** Repository setup; governance
- **Acceptance criterion:** Secret scan and content review before merge.
- **Principal risk/open issue:** Accidental disclosure; license violation
- **Sources:** SRC-14;SRC-16

## DAT-005 — Optional Firestore sync
- **Domain:** Storage & Data Governance / Private sync
- **Purpose:** Allow approved personal records to sync across devices.
- **Required behaviour:** UID-owned documents; explicit opt-in; conflict records; export/delete support.
- **Expected output:** Private synchronized records.
- **Operating cycle:** Both
- **Execution locus:** Firebase
- **Default storage:** Firestore only if later configured
- **Privacy/governance:** No restricted research data or credentials by default.
- **Closest reference:** Firebase/Firestore proposed in project brief
- **Build vs integrate:** Future
- **Priority:** P3
- **Maturity:** Optional—not MVP
- **Dependencies:** Firebase project; security rules; billing review
- **Acceptance criterion:** Cross-device test; rules test; conflict resolution test.
- **Principal risk/open issue:** Cost; rules misconfiguration; data leakage
- **Sources:** SRC-01

## DAT-006 — Optional attachment storage
- **Domain:** Storage & Data Governance / Cloud files
- **Purpose:** Support selected non-sensitive attachments if necessary.
- **Required behaviour:** Explicit upload, type/size checks, ownership rules, delete and billing notice.
- **Expected output:** Cloud attachment object.
- **Operating cycle:** Both
- **Execution locus:** Optional Firebase Storage or approved alternative
- **Default storage:** Cloud object storage
- **Privacy/governance:** Off by default; no copyrighted PDF corpus upload by default.
- **Closest reference:** No selected benchmark; architecture option
- **Build vs integrate:** Future
- **Priority:** P3
- **Maturity:** Proposed—not validated
- **Dependencies:** Cloud configuration; consent; cost review
- **Acceptance criterion:** Upload requires consent; ownership and deletion tested.
- **Principal risk/open issue:** Cost; copyright; sensitive data upload
- **Sources:** SRC-01

## DAT-007 — Workspace export/backup
- **Domain:** Storage & Data Governance / Backup
- **Purpose:** Make personal work portable and recoverable.
- **Required behaviour:** Versioned JSON; CSV matrices; Markdown notes; selected files via user action; checksum manifest.
- **Expected output:** Local backup package.
- **Operating cycle:** Both
- **Execution locus:** Browser/device
- **Default storage:** User-selected local destination
- **Privacy/governance:** Never auto-upload backup.
- **Closest reference:** RO-Crate package metadata; Git exports
- **Build vs integrate:** Build
- **Priority:** P1
- **Maturity:** Proposed—not validated
- **Dependencies:** Schema; export serializer
- **Acceptance criterion:** Round-trip export/import test; invalid backup rejected.
- **Principal risk/open issue:** Corrupted or incomplete backup
- **Sources:** SRC-09

## DAT-008 — Restore preview and recovery
- **Domain:** Storage & Data Governance / Recovery
- **Purpose:** Prevent accidental overwrite during import.
- **Required behaviour:** Validate schema, display records to merge/replace, require confirmation, preserve backup copy.
- **Expected output:** Restore report.
- **Operating cycle:** Both
- **Execution locus:** Browser/device
- **Default storage:** IndexedDB/local files
- **Privacy/governance:** No remote restore without configured private sync.
- **Closest reference:** Git version history; local backup
- **Build vs integrate:** Build
- **Priority:** P1
- **Maturity:** Proposed—not validated
- **Dependencies:** DAT-007; migration rules
- **Acceptance criterion:** Restore preview matches actual result; rollback tested.
- **Principal risk/open issue:** Data overwrite
- **Sources:** SRC-01

## DAT-009 — Storage quota monitoring
- **Domain:** Storage & Data Governance / Quota
- **Purpose:** Warn before browser/device storage limits are reached.
- **Required behaviour:** Use available StorageManager estimates; persist request where supported; show unknown when unavailable.
- **Expected output:** Measured usage/quota status.
- **Operating cycle:** Both
- **Execution locus:** Browser/device
- **Default storage:** Browser storage metadata
- **Privacy/governance:** No fabricated usage metrics.
- **Closest reference:** Browser storage APIs to verify at implementation
- **Build vs integrate:** Build
- **Priority:** P2
- **Maturity:** Proposed—not validated
- **Dependencies:** DAT-001/002
- **Acceptance criterion:** Shows real estimate or 'unavailable'; handles quota error.
- **Principal risk/open issue:** Estimates are not guarantees
- **Sources:** SRC-01

## DAT-010 — Credential isolation
- **Domain:** Storage & Data Governance / Secrets
- **Purpose:** Protect Gemini and institutional credentials.
- **Required behaviour:** Server secrets for server calls; local .Renviron for local publisher keys; never client-bundle secrets.
- **Expected output:** Secret-handling policy and config state.
- **Operating cycle:** Both
- **Execution locus:** Local/server secret manager
- **Default storage:** Not in IndexedDB/Firestore/public Git
- **Privacy/governance:** Never log or export secret values.
- **Closest reference:** Implementation Plan
- **Build vs integrate:** Build
- **Priority:** P1
- **Maturity:** Proposed—not validated
- **Dependencies:** Deployment env; Local Agent
- **Acceptance criterion:** Automated secret scan; inspect build bundle and logs.
- **Principal risk/open issue:** Credential compromise
- **Sources:** SRC-01

## DAT-011 — Hash/checksum manifest
- **Domain:** Storage & Data Governance / Audit
- **Purpose:** Verify downloaded/exported artifact integrity.
- **Required behaviour:** Generate SHA-256 for files and manifest; verify expected digest from trusted release metadata.
- **Expected output:** Checksum manifest and verification result.
- **Operating cycle:** Both
- **Execution locus:** Browser/local device
- **Default storage:** Adjacent manifest; audit record
- **Privacy/governance:** Hash is not encryption or proof of authorship/timestamp.
- **Closest reference:** Web Crypto/OS utilities in project brief
- **Build vs integrate:** Build
- **Priority:** P2
- **Maturity:** Proposed—not validated
- **Dependencies:** Manifest format; trusted distribution
- **Acceptance criterion:** Known-file test passes; tampered file fails verification.
- **Principal risk/open issue:** Hash source not trusted; integrity misunderstood
- **Sources:** SRC-01

## DAT-012 — Hash-chained decision ledger
- **Domain:** Storage & Data Governance / Audit chain
- **Purpose:** Make sequence of decisions tamper-evident.
- **Required behaviour:** Each record references prior hash; include schema, actor, event and timestamp provenance.
- **Expected output:** Tamper-evident event chain.
- **Operating cycle:** Both
- **Execution locus:** Local; optional approved publication
- **Default storage:** Local ledger; selected export
- **Privacy/governance:** Do not claim immutable or externally timestamped without anchoring/signing.
- **Closest reference:** Custom; Git history adjacent
- **Build vs integrate:** Research required
- **Priority:** P3
- **Maturity:** Proposed—not validated
- **Dependencies:** DAT-011; canonical event schema
- **Acceptance criterion:** Edit/delete/tamper test detects chain break.
- **Principal risk/open issue:** Hash chaining alone does not prove authenticity
- **Sources:** SRC-01

## DAT-013 — Data retention and deletion controls
- **Domain:** Storage & Data Governance / Deletion
- **Purpose:** Allow controlled archive/trash/restore/permanent deletion.
- **Required behaviour:** Per-class retention; explicit deletion confirmation; unsynced state warnings.
- **Expected output:** Deletion audit record and state.
- **Operating cycle:** Both
- **Execution locus:** Local; optional cloud
- **Default storage:** Storage-specific
- **Privacy/governance:** Restricted data retention governed institutionally.
- **Closest reference:** Project brief
- **Build vs integrate:** Build
- **Priority:** P1
- **Maturity:** Proposed—not validated
- **Dependencies:** Data classification; sync model
- **Acceptance criterion:** Deletion scope preview; recovery/irreversibility clear.
- **Principal risk/open issue:** Conflict with institutional retention duties
- **Sources:** SRC-01

## DAT-014 — AI transmission consent boundary
- **Domain:** Storage & Data Governance / AI privacy
- **Purpose:** Prevent accidental transmission of personal/restricted material to cloud AI.
- **Required behaviour:** Preview exact content, redact, minimize, choose local-only/manual/cloud AI and record consent.
- **Expected output:** AI request receipt and privacy record.
- **Operating cycle:** A/B
- **Execution locus:** Browser + server
- **Default storage:** Local consent log; server transient request
- **Privacy/governance:** No background prompt or file upload.
- **Closest reference:** Project brief; least-data design
- **Build vs integrate:** Build
- **Priority:** P1
- **Maturity:** Proposed—not validated
- **Dependencies:** Gemini backend; classification; UI
- **Acceptance criterion:** No request leaves client without explicit action for private content.
- **Principal risk/open issue:** Sensitive data transmission
- **Sources:** SRC-01

## DAT-015 — Opt-in test network
- **Domain:** Storage & Data Governance / Device participation
- **Purpose:** Use installed devices for compatibility tests without harvesting personal data.
- **Required behaviour:** Device owner pairs agent; allowlisted diagnostic tests; sends minimal sanitized results only when opted in.
- **Expected output:** Compatibility test result.
- **Operating cycle:** B
- **Execution locus:** Local Agent + central test registry
- **Default storage:** Local logs; sanitized public aggregate if approved
- **Privacy/governance:** No files, project names, private prompts or datasets.
- **Closest reference:** Custom; GitHub runners as alternative
- **Build vs integrate:** Research required
- **Priority:** P3
- **Maturity:** Proposed—not validated
- **Dependencies:** RND-007/008; opt-in registry
- **Acceptance criterion:** Consent revocation works; telemetry minimized.
- **Principal risk/open issue:** Covert compute, device security and consent
- **Sources:** SRC-01

## DAT-016 — Open export formats
- **Domain:** Storage & Data Governance / Data portability
- **Purpose:** Prevent lock-in and enable external reuse.
- **Required behaviour:** Export records to JSON/CSV/Markdown/RO-Crate where applicable.
- **Expected output:** Portable research package.
- **Operating cycle:** Both
- **Execution locus:** Browser/local
- **Default storage:** Local files
- **Privacy/governance:** Export excludes restricted data unless user-authorized and policy allows.
- **Closest reference:** RO-Crate 1.3
- **Build vs integrate:** Build
- **Priority:** P2
- **Maturity:** Proposed—not validated
- **Dependencies:** DAT-007; metadata mapping
- **Acceptance criterion:** Export validates against chosen schema/profile.
- **Principal risk/open issue:** Incomplete metadata; incompatible mappings
- **Sources:** SRC-09

## INT-001 — RO-Crate export
- **Domain:** Interoperability & Standards / Research objects
- **Purpose:** Package data, code, software, people, workflows and provenance metadata in a reusable research object.
- **Required behaviour:** Generate ro-crate-metadata.json conforming to selected RO-Crate version/profile.
- **Expected output:** Research object package.
- **Operating cycle:** A
- **Execution locus:** Local/export
- **Default storage:** Local archive/Zenodo if approved
- **Privacy/governance:** Only authorized files included.
- **Closest reference:** RO-Crate 1.3
- **Build vs integrate:** Integrate
- **Priority:** P2
- **Maturity:** Proposed—not validated
- **Dependencies:** DAT-016; metadata mapper
- **Acceptance criterion:** RO-Crate validator passes for declared profile/version.
- **Principal risk/open issue:** Incorrect or incomplete metadata
- **Sources:** SRC-09;SRC-10

## INT-002 — FAIR4RS alignment
- **Domain:** Interoperability & Standards / Software quality
- **Purpose:** Make software findable, accessible, interoperable and reusable.
- **Required behaviour:** Check identifier/version metadata, license, provenance, API/interchange standards and community conventions.
- **Expected output:** FAIR4RS readiness checklist.
- **Operating cycle:** B
- **Execution locus:** Central repository
- **Default storage:** GitHub/Zenodo metadata
- **Privacy/governance:** No private data in public metadata.
- **Closest reference:** FAIR4RS principles
- **Build vs integrate:** Integrate
- **Priority:** P2
- **Maturity:** Proposed—not validated
- **Dependencies:** RND-012/013; license
- **Acceptance criterion:** Checklist cites exact FAIR4RS criteria; no self-certification claim.
- **Principal risk/open issue:** Overclaim compliance
- **Sources:** SRC-11

## INT-003 — Zotero local API connector
- **Domain:** Interoperability & Standards / Reference management
- **Purpose:** Work with local reference library without uploading whole library.
- **Required behaviour:** Connect only after user enables Zotero local API; read metadata; write only with user-authorized local key as applicable.
- **Expected output:** Local reference metadata.
- **Operating cycle:** A
- **Execution locus:** Local device
- **Default storage:** Zotero local DB; app stores references/IDs
- **Privacy/governance:** No network transfer required for local API; local permission required.
- **Closest reference:** Zotero Local API
- **Build vs integrate:** Integrate
- **Priority:** P2
- **Maturity:** Proposed—not validated
- **Dependencies:** RILA or local desktop context; Zotero permission
- **Acceptance criterion:** Offline read tested; unauthorized write rejected.
- **Principal risk/open issue:** Local endpoint abuse; permissions
- **Sources:** SRC-12

## INT-004 — OpenAlex/Crossref/DOAJ/PubMed adapters
- **Domain:** Interoperability & Standards / Open metadata
- **Purpose:** Discover public scholarly metadata from open APIs.
- **Required behaviour:** Adapters with API policy, pagination, rate limits, provenance and query logging.
- **Expected output:** Search records with source provenance.
- **Operating cycle:** A/B
- **Execution locus:** Server or local client depending API
- **Default storage:** Search metadata local
- **Privacy/governance:** Do not send private query context without consent; respect API terms.
- **Closest reference:** Project brief
- **Build vs integrate:** Integrate
- **Priority:** P2
- **Maturity:** Proposed—not validated
- **Dependencies:** API adapters; rate limiting
- **Acceptance criterion:** Adapter tests on public fixtures; source and date retained.
- **Principal risk/open issue:** API changes; source coverage gaps
- **Sources:** SRC-01

## INT-005 — DVC/DataLad integration points
- **Domain:** Interoperability & Standards / Data versioning
- **Purpose:** Delegate large dataset and provenance versioning to established tools where useful.
- **Required behaviour:** Export project manifests and reference local DVC/DataLad dataset state; avoid reimplementing dataset storage.
- **Expected output:** Dataset version reference.
- **Operating cycle:** A
- **Execution locus:** Local device
- **Default storage:** DVC cache/git-annex/remote chosen by researcher
- **Privacy/governance:** Respect separate data permissions and remotes.
- **Closest reference:** DVC; DataLad
- **Build vs integrate:** Integrate
- **Priority:** P3
- **Maturity:** Research required
- **Dependencies:** Local Agent; project manifest
- **Acceptance criterion:** Round-trip version identifier resolves; data not duplicated unnecessarily.
- **Principal risk/open issue:** Complexity; remote storage charges
- **Sources:** SRC-06;SRC-07;SRC-08

## INT-006 — Renku/Whole Tale/Galaxy interoperability
- **Domain:** Interoperability & Standards / Computational environment
- **Purpose:** Reuse execution environment/workflow models where appropriate.
- **Required behaviour:** Evaluate exports/imports for notebooks, container specs, workflow metadata and results.
- **Expected output:** Interoperability adapters or documented handoff.
- **Operating cycle:** A
- **Execution locus:** External/local
- **Default storage:** Reference by URI/version; optional package export
- **Privacy/governance:** Do not copy datasets to external compute without consent.
- **Closest reference:** Renku; Whole Tale; Galaxy
- **Build vs integrate:** Research required
- **Priority:** P3
- **Maturity:** Research required
- **Dependencies:** Platform/API analysis; security review
- **Acceptance criterion:** Prototype demonstrates one real interoperable handoff.
- **Principal risk/open issue:** High integration cost; external compute
- **Sources:** SRC-02;SRC-03;SRC-22

## INT-007 — CITATION.cff/ORCID/DOI metadata
- **Domain:** Interoperability & Standards / Scholarly identity
- **Purpose:** Support credit and citation of software and releases.
- **Required behaviour:** Generate citation metadata and capture persistent IDs when available.
- **Expected output:** Citation file and release metadata.
- **Operating cycle:** B
- **Execution locus:** Central repo/Zenodo
- **Default storage:** Public release metadata
- **Privacy/governance:** Use approved public researcher identity only.
- **Closest reference:** Zenodo; FAIR4RS
- **Build vs integrate:** Integrate
- **Priority:** P2
- **Maturity:** Proposed—not validated
- **Dependencies:** RND-012/013
- **Acceptance criterion:** DOI/version citation resolves to exact release.
- **Principal risk/open issue:** Misattribution; identity privacy
- **Sources:** SRC-11;SRC-17

## UX-001 — Research Command Centre dashboard
- **Domain:** Interface & Learning Experience / Dashboard
- **Purpose:** Show current research, learning, R&D and storage state without fabricated metrics.
- **Required behaviour:** Compose real status widgets and actionable queues.
- **Expected output:** Dashboard view.
- **Operating cycle:** Both
- **Execution locus:** Browser
- **Default storage:** Reads local and connected central status
- **Privacy/governance:** Private project details stay local.
- **Closest reference:** Renku dashboard concept
- **Build vs integrate:** Build
- **Priority:** P1
- **Maturity:** Proposed—not validated
- **Dependencies:** Feature modules
- **Acceptance criterion:** Every metric is sourced; empty/unconfigured states explicit.
- **Principal risk/open issue:** Fake telemetry; overload
- **Sources:** SRC-02

## UX-002 — Unified navigation and global search
- **Domain:** Interface & Learning Experience / Navigation
- **Purpose:** Make all ten modules and workspace functions discoverable.
- **Required behaviour:** Sidebar, breadcrumbs, module routes, Ctrl/Cmd+K search.
- **Expected output:** Navigation/search interactions.
- **Operating cycle:** Both
- **Execution locus:** Browser
- **Default storage:** Search index local
- **Privacy/governance:** Search does not transmit personal text.
- **Closest reference:** Project brief
- **Build vs integrate:** Build
- **Priority:** P1
- **Maturity:** Proposed—not validated
- **Dependencies:** Module integration
- **Acceptance criterion:** All routes accessible keyboard and mobile.
- **Principal risk/open issue:** Navigation inconsistency
- **Sources:** SRC-01

## UX-003 — Module 01–10 learning interface
- **Domain:** Interface & Learning Experience / Learning
- **Purpose:** Preserve ten instructional modules and their intended progression.
- **Required behaviour:** Shared shell with module-specific visual components and original content.
- **Expected output:** Unified learning environment.
- **Operating cycle:** A
- **Execution locus:** Browser
- **Default storage:** Static public content + local progress
- **Privacy/governance:** Personal progress remains local by default.
- **Closest reference:** Existing module set
- **Build vs integrate:** Integrate
- **Priority:** P1
- **Maturity:** Proposed—not validated
- **Dependencies:** 10 HTML sources
- **Acceptance criterion:** All module sections, links and interactions retained.
- **Principal risk/open issue:** Content loss during integration
- **Sources:** SRC-01

## UX-004 — User-controlled learning progress
- **Domain:** Interface & Learning Experience / Progress
- **Purpose:** Track completion without treating page visits as competence.
- **Required behaviour:** Section states: not started/in progress/completed/needs revision.
- **Expected output:** Progress records.
- **Operating cycle:** A
- **Execution locus:** Browser
- **Default storage:** IndexedDB
- **Privacy/governance:** Local by default.
- **Closest reference:** LMS patterns; custom
- **Build vs integrate:** Build
- **Priority:** P2
- **Maturity:** Proposed—not validated
- **Dependencies:** UX-003; DAT-001
- **Acceptance criterion:** State persists and is user-editable.
- **Principal risk/open issue:** False competence inference
- **Sources:** SRC-01

## UX-005 — Living Manual reader
- **Domain:** Interface & Learning Experience / Manual
- **Purpose:** Let users read, search and compare approved manual versions.
- **Required behaviour:** TOC, article, source details, changelog, previous version compare.
- **Expected output:** Documentation interface.
- **Operating cycle:** B
- **Execution locus:** Browser
- **Default storage:** Cache Storage + source repo
- **Privacy/governance:** Public manuals only.
- **Closest reference:** RO-Crate/FAIR4RS version metadata
- **Build vs integrate:** Build
- **Priority:** P1
- **Maturity:** Proposed—not validated
- **Dependencies:** RND-010/011
- **Acceptance criterion:** Version/source/date visible offline.
- **Principal risk/open issue:** Stale manual or unclear status
- **Sources:** SRC-09;SRC-11

## UX-006 — Accessible responsive UI
- **Domain:** Interface & Learning Experience / Accessibility
- **Purpose:** Support keyboard, screen readers, mobile and reduced motion.
- **Required behaviour:** Semantic structure, focus, contrast, labels, responsive layouts.
- **Expected output:** Accessible application screens.
- **Operating cycle:** Both
- **Execution locus:** Browser
- **Default storage:** N/A
- **Privacy/governance:** No extra data collection.
- **Closest reference:** WCAG to be independently evaluated
- **Build vs integrate:** Build
- **Priority:** P1
- **Maturity:** Proposed—not validated
- **Dependencies:** Design system
- **Acceptance criterion:** Keyboard and accessibility tests completed.
- **Principal risk/open issue:** Inaccessible controls
- **Sources:** SRC-01

## UX-007 — Notes/bookmarks/tasks
- **Domain:** Interface & Learning Experience / Personal workspace
- **Purpose:** Capture personal working context across modules.
- **Required behaviour:** Section notes, bookmarks, task lists and unresolved questions.
- **Expected output:** Personal workspace records.
- **Operating cycle:** A
- **Execution locus:** Browser
- **Default storage:** IndexedDB
- **Privacy/governance:** Local by default.
- **Closest reference:** Project brief
- **Build vs integrate:** Build
- **Priority:** P2
- **Maturity:** Proposed—not validated
- **Dependencies:** DAT-001
- **Acceptance criterion:** Export/import retains associations.
- **Principal risk/open issue:** Loss of user work
- **Sources:** SRC-01

## UX-008 — Update and research notifications
- **Domain:** Interface & Learning Experience / Notifications
- **Purpose:** Make important updates visible without interruptive noise.
- **Required behaviour:** Grouped notifications by urgency, source, affected component and approval requirement.
- **Expected output:** Notification inbox.
- **Operating cycle:** Both
- **Execution locus:** Browser
- **Default storage:** Local notification state; public update source
- **Privacy/governance:** No private project telemetry in update check.
- **Closest reference:** GitHub releases; Elicit alerts adjacent
- **Build vs integrate:** Build
- **Priority:** P2
- **Maturity:** Proposed—not validated
- **Dependencies:** RND-001/009/010
- **Acceptance criterion:** Notifications link to evidence and allow dismiss/defer.
- **Principal risk/open issue:** Alert fatigue
- **Sources:** SRC-16


---

# 2. Architecture Traceability

| Requirement ID | Feature | Logical component | UI surface | Execution plane | Primary store | Permission / human gate | Test ID | Priority |
|---|---|---|---|---|---|---|---|---|
| GOV-001 | Researcher identity profile | Unified Application Shell & Learning UI | Dashboard / Learning / Manual / Workspace | Browser/PWA | Static assets in Cache Storage; user state in IndexedDB | User-controlled settings and actions | TST-GOV-001 | P2 |
| GOV-002 | Guest/local-only mode | Unified Application Shell & Learning UI | Dashboard / Learning / Manual / Workspace | Browser/PWA | Static assets in Cache Storage; user state in IndexedDB | User-controlled settings and actions | TST-GOV-002 | P1 |
| GOV-003 | Five-class data classification | Unified Application Shell & Learning UI | Dashboard / Learning / Manual / Workspace | Browser/PWA | Static assets in Cache Storage; user state in IndexedDB | User-controlled settings and actions | TST-GOV-003 | P1 |
| GOV-004 | Researcher approval controls | Unified Application Shell & Learning UI | Dashboard / Learning / Manual / Workspace | Browser/PWA | Static assets in Cache Storage; user state in IndexedDB | User-controlled settings and actions | TST-GOV-004 | P1 |
| GOV-005 | Retention and deletion policy | Unified Application Shell & Learning UI | Dashboard / Learning / Manual / Workspace | Browser/PWA | Static assets in Cache Storage; user state in IndexedDB | User-controlled settings and actions | TST-GOV-005 | P1 |
| RES-001 | Raw research thought capture | Research Planner & Protocol Engine | Research Planner / Stage workspace | Browser; cloud AI only on explicit request; local runner for execution | IndexedDB + local files; optional Firestore | Researcher approves plan lock, amendments and execution | TST-RES-001 | P1 |
| RES-002 | Seed paper and reference ingestion | Research Planner & Protocol Engine | Research Planner / Stage workspace | Browser; cloud AI only on explicit request; local runner for execution | IndexedDB + local files; optional Firestore | Researcher approves plan lock, amendments and execution | TST-RES-002 | P1 |
| RES-003 | Research source registry | Research Planner & Protocol Engine | Research Planner / Stage workspace | Browser; cloud AI only on explicit request; local runner for execution | IndexedDB + local files; optional Firestore | Researcher approves plan lock, amendments and execution | TST-RES-003 | P1 |
| RES-004 | Idea clarification and normalization | Research Planner & Protocol Engine | Research Planner / Stage workspace | Browser; cloud AI only on explicit request; local runner for execution | IndexedDB + local files; optional Firestore | Researcher approves plan lock, amendments and execution | TST-RES-004 | P1 |
| RES-005 | Six-stage plan builder | Research Planner & Protocol Engine | Research Planner / Stage workspace | Browser; cloud AI only on explicit request; local runner for execution | IndexedDB + local files; optional Firestore | Researcher approves plan lock, amendments and execution | TST-RES-005 | P1 |
| RES-006 | Subject Area definition | Research Planner & Protocol Engine | Research Planner / Stage workspace | Browser; cloud AI only on explicit request; local runner for execution | IndexedDB + local files; optional Firestore | Researcher approves plan lock, amendments and execution | TST-RES-006 | P1 |
| RES-007 | Research Area definition | Research Planner & Protocol Engine | Research Planner / Stage workspace | Browser; cloud AI only on explicit request; local runner for execution | IndexedDB + local files; optional Firestore | Researcher approves plan lock, amendments and execution | TST-RES-007 | P1 |
| RES-008 | Problem Area mapping | Research Planner & Protocol Engine | Research Planner / Stage workspace | Browser; cloud AI only on explicit request; local runner for execution | IndexedDB + local files; optional Firestore | Researcher approves plan lock, amendments and execution | TST-RES-008 | P1 |
| RES-009 | Problem Identification | Research Planner & Protocol Engine | Research Planner / Stage workspace | Browser; cloud AI only on explicit request; local runner for execution | IndexedDB + local files; optional Firestore | Researcher approves plan lock, amendments and execution | TST-RES-009 | P1 |
| RES-010 | Research Design / Review Configuration | Research Planner & Protocol Engine | Research Planner / Stage workspace | Browser; cloud AI only on explicit request; local runner for execution | IndexedDB + local files; optional Firestore | Researcher approves plan lock, amendments and execution | TST-RES-010 | P1 |
| RES-011 | Literature Mapping | Research Planner & Protocol Engine | Research Planner / Stage workspace | Browser; cloud AI only on explicit request; local runner for execution | IndexedDB + local files; optional Firestore | Researcher approves plan lock, amendments and execution | TST-RES-011 | P1 |
| RES-012 | Devil's Advocate review | Research Planner & Protocol Engine | Research Planner / Stage workspace | Browser; cloud AI only on explicit request; local runner for execution | IndexedDB + local files; optional Firestore | Researcher approves plan lock, amendments and execution | TST-RES-012 | P2 |
| RES-013 | Typed plan schema validation | Research Planner & Protocol Engine | Research Planner / Stage workspace | Browser; cloud AI only on explicit request; local runner for execution | IndexedDB + local files; optional Firestore | Researcher approves plan lock, amendments and execution | TST-RES-013 | P1 |
| RES-014 | Plan version history | Research Planner & Protocol Engine | Research Planner / Stage workspace | Browser; cloud AI only on explicit request; local runner for execution | IndexedDB + local files; optional Firestore | Researcher approves plan lock, amendments and execution | TST-RES-014 | P1 |
| RES-015 | Lock six-stage plan | Research Planner & Protocol Engine | Research Planner / Stage workspace | Browser; cloud AI only on explicit request; local runner for execution | IndexedDB + local files; optional Firestore | Researcher approves plan lock, amendments and execution | TST-RES-015 | P1 |
| RES-016 | Versioned protocol amendment | Research Planner & Protocol Engine | Research Planner / Stage workspace | Browser; cloud AI only on explicit request; local runner for execution | IndexedDB + local files; optional Firestore | Researcher approves plan lock, amendments and execution | TST-RES-016 | P1 |
| RES-017 | Plan-specific ethics prerequisite gates | Research Planner & Protocol Engine | Research Planner / Stage workspace | Browser; cloud AI only on explicit request; local runner for execution | IndexedDB + local files; optional Firestore | Researcher approves plan lock, amendments and execution | TST-RES-017 | P1 |
| RES-018 | Theoretical/methodological prerequisite gates | Research Planner & Protocol Engine | Research Planner / Stage workspace | Browser; cloud AI only on explicit request; local runner for execution | IndexedDB + local files; optional Firestore | Researcher approves plan lock, amendments and execution | TST-RES-018 | P1 |
| RES-019 | Parts 1–8 execution stepper | Research Planner & Protocol Engine | Research Planner / Stage workspace | Browser; cloud AI only on explicit request; local runner for execution | IndexedDB + local files; optional Firestore | Researcher approves plan lock, amendments and execution | TST-RES-019 | P1 |
| RES-020 | Bash/PowerShell/R script bundle generation | Research Planner & Protocol Engine | Research Planner / Stage workspace | Browser; cloud AI only on explicit request; local runner for execution | IndexedDB + local files; optional Firestore | Researcher approves plan lock, amendments and execution | TST-RES-020 | P2 |
| RES-021 | Human-approved local script execution | Research Planner & Protocol Engine | Research Planner / Stage workspace | Browser; cloud AI only on explicit request; local runner for execution | IndexedDB + local files; optional Firestore | Researcher approves plan lock, amendments and execution | TST-RES-021 | P2 |
| RES-022 | Glass-box tool orchestration trace | Research Planner & Protocol Engine | Research Planner / Stage workspace | Browser; cloud AI only on explicit request; local runner for execution | IndexedDB + local files; optional Firestore | Researcher approves plan lock, amendments and execution | TST-RES-022 | P1 |
| RES-023 | Literature search and screening handoff | Research Planner & Protocol Engine | Research Planner / Stage workspace | Browser; cloud AI only on explicit request; local runner for execution | IndexedDB + local files; optional Firestore | Researcher approves plan lock, amendments and execution | TST-RES-023 | P2 |
| RES-024 | Evidence extraction and synthesis handoff | Research Planner & Protocol Engine | Research Planner / Stage workspace | Browser; cloud AI only on explicit request; local runner for execution | IndexedDB + local files; optional Firestore | Researcher approves plan lock, amendments and execution | TST-RES-024 | P2 |
| RND-001 | Research Opportunity Radar | R&D Radar & Update Orchestrator | R&D Centre / Update Centre / Development Lab | Scheduled central jobs + browser; Local Agent for device checks | Public GitHub registry + local cache; private project map local | Human review for merge/release; device-owner approval for installation | TST-RND-001 | P2 |
| RND-002 | Official source registry | R&D Radar & Update Orchestrator | R&D Centre / Update Centre / Development Lab | Scheduled central jobs + browser; Local Agent for device checks | Public GitHub registry + local cache; private project map local | Human review for merge/release; device-owner approval for installation | TST-RND-002 | P1 |
| RND-003 | Version/document change detection | R&D Radar & Update Orchestrator | R&D Centre / Update Centre / Development Lab | Scheduled central jobs + browser; Local Agent for device checks | Public GitHub registry + local cache; private project map local | Human review for merge/release; device-owner approval for installation | TST-RND-003 | P1 |
| RND-004 | Protocol-aware change-impact assessment | R&D Radar & Update Orchestrator | R&D Centre / Update Centre / Development Lab | Scheduled central jobs + browser; Local Agent for device checks | Public GitHub registry + local cache; private project map local | Human review for merge/release; device-owner approval for installation | TST-RND-004 | P1 |
| RND-005 | AI-assisted update proposal | R&D Radar & Update Orchestrator | R&D Centre / Update Centre / Development Lab | Scheduled central jobs + browser; Local Agent for device checks | Public GitHub registry + local cache; private project map local | Human review for merge/release; device-owner approval for installation | TST-RND-005 | P2 |
| RND-006 | Continuous integration tests | R&D Radar & Update Orchestrator | R&D Centre / Update Centre / Development Lab | Scheduled central jobs + browser; Local Agent for device checks | Public GitHub registry + local cache; private project map local | Human review for merge/release; device-owner approval for installation | TST-RND-006 | P1 |
| RND-007 | Local compatibility test node | R&D Radar & Update Orchestrator | R&D Centre / Update Centre / Development Lab | Scheduled central jobs + browser; Local Agent for device checks | Public GitHub registry + local cache; private project map local | Human review for merge/release; device-owner approval for installation | TST-RND-007 | P2 |
| RND-008 | Research Intelligence Local Agent (RILA) | R&D Radar & Update Orchestrator | R&D Centre / Update Centre / Development Lab | Scheduled central jobs + browser; Local Agent for device checks | Public GitHub registry + local cache; private project map local | Human review for merge/release; device-owner approval for installation | TST-RND-008 | P3 |
| RND-009 | PWA application update lifecycle | R&D Radar & Update Orchestrator | R&D Centre / Update Centre / Development Lab | Scheduled central jobs + browser; Local Agent for device checks | Public GitHub registry + local cache; private project map local | Human review for merge/release; device-owner approval for installation | TST-RND-009 | P2 |
| RND-010 | Living Manual distribution | R&D Radar & Update Orchestrator | R&D Centre / Update Centre / Development Lab | Scheduled central jobs + browser; Local Agent for device checks | Public GitHub registry + local cache; private project map local | Human review for merge/release; device-owner approval for installation | TST-RND-010 | P1 |
| RND-011 | Methodological canon update | R&D Radar & Update Orchestrator | R&D Centre / Update Centre / Development Lab | Scheduled central jobs + browser; Local Agent for device checks | Public GitHub registry + local cache; private project map local | Human review for merge/release; device-owner approval for installation | TST-RND-011 | P1 |
| RND-012 | Pull request and human release approval | R&D Radar & Update Orchestrator | R&D Centre / Update Centre / Development Lab | Scheduled central jobs + browser; Local Agent for device checks | Public GitHub registry + local cache; private project map local | Human review for merge/release; device-owner approval for installation | TST-RND-012 | P1 |
| RND-013 | Zenodo version archive | R&D Radar & Update Orchestrator | R&D Centre / Update Centre / Development Lab | Scheduled central jobs + browser; Local Agent for device checks | Public GitHub registry + local cache; private project map local | Human review for merge/release; device-owner approval for installation | TST-RND-013 | P2 |
| RND-014 | OSF Registration export | R&D Radar & Update Orchestrator | R&D Centre / Update Centre / Development Lab | Scheduled central jobs + browser; Local Agent for device checks | Public GitHub registry + local cache; private project map local | Human review for merge/release; device-owner approval for installation | TST-RND-014 | P2 |
| RND-015 | Rollback and recovery | R&D Radar & Update Orchestrator | R&D Centre / Update Centre / Development Lab | Scheduled central jobs + browser; Local Agent for device checks | Public GitHub registry + local cache; private project map local | Human review for merge/release; device-owner approval for installation | TST-RND-015 | P2 |
| DAT-001 | IndexedDB workspace | Local Data Layer & Governance Manager | Storage & Data Governance Centre | Browser/device; optional private cloud | IndexedDB, Cache Storage, local filesystem; optional Firestore | Explicit consent for upload, sync, restore and deletion | TST-DAT-001 | P1 |
| DAT-002 | Cache Storage separation | Local Data Layer & Governance Manager | Storage & Data Governance Centre | Browser/device; optional private cloud | IndexedDB, Cache Storage, local filesystem; optional Firestore | Explicit consent for upload, sync, restore and deletion | TST-DAT-002 | P1 |
| DAT-003 | Local research files | Local Data Layer & Governance Manager | Storage & Data Governance Centre | Browser/device; optional private cloud | IndexedDB, Cache Storage, local filesystem; optional Firestore | Explicit consent for upload, sync, restore and deletion | TST-DAT-003 | P1 |
| DAT-004 | Shared source/manual repository | Local Data Layer & Governance Manager | Storage & Data Governance Centre | Browser/device; optional private cloud | IndexedDB, Cache Storage, local filesystem; optional Firestore | Explicit consent for upload, sync, restore and deletion | TST-DAT-004 | P1 |
| DAT-005 | Optional Firestore sync | Local Data Layer & Governance Manager | Storage & Data Governance Centre | Browser/device; optional private cloud | IndexedDB, Cache Storage, local filesystem; optional Firestore | Explicit consent for upload, sync, restore and deletion | TST-DAT-005 | P3 |
| DAT-006 | Optional attachment storage | Local Data Layer & Governance Manager | Storage & Data Governance Centre | Browser/device; optional private cloud | IndexedDB, Cache Storage, local filesystem; optional Firestore | Explicit consent for upload, sync, restore and deletion | TST-DAT-006 | P3 |
| DAT-007 | Workspace export/backup | Local Data Layer & Governance Manager | Storage & Data Governance Centre | Browser/device; optional private cloud | IndexedDB, Cache Storage, local filesystem; optional Firestore | Explicit consent for upload, sync, restore and deletion | TST-DAT-007 | P1 |
| DAT-008 | Restore preview and recovery | Local Data Layer & Governance Manager | Storage & Data Governance Centre | Browser/device; optional private cloud | IndexedDB, Cache Storage, local filesystem; optional Firestore | Explicit consent for upload, sync, restore and deletion | TST-DAT-008 | P1 |
| DAT-009 | Storage quota monitoring | Local Data Layer & Governance Manager | Storage & Data Governance Centre | Browser/device; optional private cloud | IndexedDB, Cache Storage, local filesystem; optional Firestore | Explicit consent for upload, sync, restore and deletion | TST-DAT-009 | P2 |
| DAT-010 | Credential isolation | Local Data Layer & Governance Manager | Storage & Data Governance Centre | Browser/device; optional private cloud | IndexedDB, Cache Storage, local filesystem; optional Firestore | Explicit consent for upload, sync, restore and deletion | TST-DAT-010 | P1 |
| DAT-011 | Hash/checksum manifest | Local Data Layer & Governance Manager | Storage & Data Governance Centre | Browser/device; optional private cloud | IndexedDB, Cache Storage, local filesystem; optional Firestore | Explicit consent for upload, sync, restore and deletion | TST-DAT-011 | P2 |
| DAT-012 | Hash-chained decision ledger | Local Data Layer & Governance Manager | Storage & Data Governance Centre | Browser/device; optional private cloud | IndexedDB, Cache Storage, local filesystem; optional Firestore | Explicit consent for upload, sync, restore and deletion | TST-DAT-012 | P3 |
| DAT-013 | Data retention and deletion controls | Local Data Layer & Governance Manager | Storage & Data Governance Centre | Browser/device; optional private cloud | IndexedDB, Cache Storage, local filesystem; optional Firestore | Explicit consent for upload, sync, restore and deletion | TST-DAT-013 | P1 |
| DAT-014 | AI transmission consent boundary | Local Data Layer & Governance Manager | Storage & Data Governance Centre | Browser/device; optional private cloud | IndexedDB, Cache Storage, local filesystem; optional Firestore | Explicit consent for upload, sync, restore and deletion | TST-DAT-014 | P1 |
| DAT-015 | Opt-in test network | Local Data Layer & Governance Manager | Storage & Data Governance Centre | Browser/device; optional private cloud | IndexedDB, Cache Storage, local filesystem; optional Firestore | Explicit consent for upload, sync, restore and deletion | TST-DAT-015 | P3 |
| DAT-016 | Open export formats | Local Data Layer & Governance Manager | Storage & Data Governance Centre | Browser/device; optional private cloud | IndexedDB, Cache Storage, local filesystem; optional Firestore | Explicit consent for upload, sync, restore and deletion | TST-DAT-016 | P2 |
| INT-001 | RO-Crate export | Interop Adapter & Research Object Exporter | Integrations / Export / Archive | Local Agent or browser export; external services by user action | Local project + external reference identifiers | User selects targets and approves publication | TST-INT-001 | P2 |
| INT-002 | FAIR4RS alignment | Interop Adapter & Research Object Exporter | Integrations / Export / Archive | Local Agent or browser export; external services by user action | Local project + external reference identifiers | User selects targets and approves publication | TST-INT-002 | P2 |
| INT-003 | Zotero local API connector | Interop Adapter & Research Object Exporter | Integrations / Export / Archive | Local Agent or browser export; external services by user action | Local project + external reference identifiers | User selects targets and approves publication | TST-INT-003 | P2 |
| INT-004 | OpenAlex/Crossref/DOAJ/PubMed adapters | Interop Adapter & Research Object Exporter | Integrations / Export / Archive | Local Agent or browser export; external services by user action | Local project + external reference identifiers | User selects targets and approves publication | TST-INT-004 | P2 |
| INT-005 | DVC/DataLad integration points | Interop Adapter & Research Object Exporter | Integrations / Export / Archive | Local Agent or browser export; external services by user action | Local project + external reference identifiers | User selects targets and approves publication | TST-INT-005 | P3 |
| INT-006 | Renku/Whole Tale/Galaxy interoperability | Interop Adapter & Research Object Exporter | Integrations / Export / Archive | Local Agent or browser export; external services by user action | Local project + external reference identifiers | User selects targets and approves publication | TST-INT-006 | P3 |
| INT-007 | CITATION.cff/ORCID/DOI metadata | Interop Adapter & Research Object Exporter | Integrations / Export / Archive | Local Agent or browser export; external services by user action | Local project + external reference identifiers | User selects targets and approves publication | TST-INT-007 | P2 |
| UX-001 | Research Command Centre dashboard | Unified Application Shell & Learning UI | Dashboard / Learning / Manual / Workspace | Browser/PWA | Static assets in Cache Storage; user state in IndexedDB | User-controlled settings and actions | TST-UX-001 | P1 |
| UX-002 | Unified navigation and global search | Unified Application Shell & Learning UI | Dashboard / Learning / Manual / Workspace | Browser/PWA | Static assets in Cache Storage; user state in IndexedDB | User-controlled settings and actions | TST-UX-002 | P1 |
| UX-003 | Module 01–10 learning interface | Unified Application Shell & Learning UI | Dashboard / Learning / Manual / Workspace | Browser/PWA | Static assets in Cache Storage; user state in IndexedDB | User-controlled settings and actions | TST-UX-003 | P1 |
| UX-004 | User-controlled learning progress | Unified Application Shell & Learning UI | Dashboard / Learning / Manual / Workspace | Browser/PWA | Static assets in Cache Storage; user state in IndexedDB | User-controlled settings and actions | TST-UX-004 | P2 |
| UX-005 | Living Manual reader | Unified Application Shell & Learning UI | Dashboard / Learning / Manual / Workspace | Browser/PWA | Static assets in Cache Storage; user state in IndexedDB | User-controlled settings and actions | TST-UX-005 | P1 |
| UX-006 | Accessible responsive UI | Unified Application Shell & Learning UI | Dashboard / Learning / Manual / Workspace | Browser/PWA | Static assets in Cache Storage; user state in IndexedDB | User-controlled settings and actions | TST-UX-006 | P1 |
| UX-007 | Notes/bookmarks/tasks | Unified Application Shell & Learning UI | Dashboard / Learning / Manual / Workspace | Browser/PWA | Static assets in Cache Storage; user state in IndexedDB | User-controlled settings and actions | TST-UX-007 | P2 |
| UX-008 | Update and research notifications | Unified Application Shell & Learning UI | Dashboard / Learning / Manual / Workspace | Browser/PWA | Static assets in Cache Storage; user state in IndexedDB | User-controlled settings and actions | TST-UX-008 | P2 |

### Traceability interpretation
- Each Requirement ID matches a Feature ID in the Feature Taxonomy.
- Test IDs map to the Acceptance Tests section.
- Runtime, store and approval gates are architectural proposals unless explicitly marked as already existing.


---

# 3. Platform Benchmarks

## Renku
- **Type:** Research platform
- **Documented capability:** Projects connect data sources, code repositories and compute environments/sessions; public/private access and resource classes.
- **Closest matching features:** Integrated workspace; computational research environment; project structure.
- **Reuse/integration opportunity:** Project/data/code/environment connection model; session/resource configuration.
- **Limits / non-equivalence:** Does not document the complete protocol-aware self-maintaining, ethical R&D system proposed here.
- **Cost/access note:** Hosted compute/resource availability and costs must be checked for chosen instance.
- **Comparability warning:** Platform comparison; closest integrated research-environment analogue.
- **Evidence URL:** https://docs.renkulab.io/en/latest/docs/users/projects/guides/create-a-project/
- **Evidence status:** Official docs reviewed

## Whole Tale
- **Type:** Research platform
- **Documented capability:** Captures data, code, environment, execution and provenance in a reproducible computational research object; can publish and re-run.
- **Closest matching features:** Reproducibility; local/remote execution concepts; publication of computational artifacts.
- **Reuse/integration opportunity:** Research object model; environment capture; execution record and archive handoff.
- **Limits / non-equivalence:** Not a full SLR planner, research opportunity radar or platform self-update governance system.
- **Cost/access note:** Public academic platform availability documented; operational sustainability and current resource limits need review.
- **Comparability warning:** Platform comparison; computational reproducibility analogue.
- **Evidence URL:** https://wholetale.readthedocs.io/en/stable/
- **Evidence status:** Official docs reviewed

## Galaxy Project
- **Type:** Computational workflow platform
- **Documented capability:** Workflows sequence tools and dataset actions; can be annotated, shared, published, imported and reused; histories support reproducibility.
- **Closest matching features:** Workflow orchestration; histories; reusable computational pipelines.
- **Reuse/integration opportunity:** Workflow graph, history and reusable execution patterns.
- **Limits / non-equivalence:** Not a general IR/SLR protocol governance or local-first personal research manager.
- **Cost/access note:** Hosted instance policies/resources vary by Galaxy server.
- **Comparability warning:** Platform comparison; domain-specific computational platform.
- **Evidence URL:** https://galaxyproject.org/learn/advanced-workflow/
- **Evidence status:** Official docs reviewed

## Elicit
- **Type:** AI research product
- **Documented capability:** Systematic Review workflow covers setup, gathering, screening, extraction and report; Research Agent and Reports are distinct workflows.
- **Closest matching features:** AI research assistance; literature discovery; screening; extraction.
- **Reuse/integration opportunity:** Guided research workflow concepts; source-grounded research assistance; user interface patterns.
- **Limits / non-equivalence:** Does not replace local R&D maintenance, code repository, unrestricted local execution or independent research governance.
- **Cost/access note:** Dedicated Systematic Review workflow is plan-restricted; current official help states Pro/Scale/Enterprise and usage limits.
- **Comparability warning:** Commercial product vs proposed architecture; do not assume equivalent access or open platform.
- **Evidence URL:** https://support.elicit.com/en/articles/14759154-systematic-reviews-in-elicit
- **Evidence status:** Official docs reviewed; plan limits noted

## ASReview
- **Type:** Open-source screening tool
- **Documented capability:** Active-learning support for screening records in evidence synthesis.
- **Closest matching features:** Human-in-the-loop title/abstract screening.
- **Reuse/integration opportunity:** Screening workflow and transparent human judgement.
- **Limits / non-equivalence:** Not a full end-to-end SLR manager or general research infrastructure.
- **Cost/access note:** Open-source; hosting/deployment requirements depend on selected mode.
- **Comparability warning:** Specialist tool, not full-platform comparator.
- **Evidence URL:** https://asreview.nl/
- **Evidence status:** Official project site; feature review pending

## Rayyan
- **Type:** Evidence synthesis platform
- **Documented capability:** Reference screening and review workflow capabilities.
- **Closest matching features:** Screening and evidence review.
- **Reuse/integration opportunity:** Screening interface and reviewer workflow patterns.
- **Limits / non-equivalence:** Not a full local research computing, software maintenance or versioned knowledge platform.
- **Cost/access note:** Plan/feature limits require current pricing review before decision.
- **Comparability warning:** Specialist workflow platform.
- **Evidence URL:** https://www.rayyan.ai/
- **Evidence status:** Initial benchmark; detailed feature verification pending

## DVC
- **Type:** CLI / data science tooling
- **Documented capability:** Data, pipeline and experiment management; works with Git; platform/language agnostic; does not replace Git.
- **Closest matching features:** Data/version tracking; pipelines; experiment history.
- **Reuse/integration opportunity:** Metadata-based tracking of datasets and experiment artifacts; Git interoperability.
- **Limits / non-equivalence:** Does not provide full GUI, ethics gates, SLR planning or broad research orchestration.
- **Cost/access note:** Open-source core; remote storage and companion services may create costs.
- **Comparability warning:** Component comparison, not end-user platform comparison.
- **Evidence URL:** https://doc.dvc.org/user-guide
- **Evidence status:** Official docs reviewed

## DataLad
- **Type:** CLI / research data management
- **Documented capability:** Git/git-annex-based dataset versioning, large-file tracking, nested datasets and provenance.
- **Closest matching features:** Local-first data management; data provenance; reproducible dataset access.
- **Reuse/integration opportunity:** Dataset identity, content IDs, nesting and provenance model.
- **Limits / non-equivalence:** Does not replace research planner, literature screening or full application update manager.
- **Cost/access note:** Free/open-source tool; storage remotes may have independent costs.
- **Comparability warning:** Component comparison; strong local data architecture reference.
- **Evidence URL:** https://www.datalad.org/
- **Evidence status:** Official docs reviewed

## Research Object Crate (RO-Crate)
- **Type:** Metadata / packaging specification
- **Documented capability:** JSON-LD research object metadata for data, files, people, software, equipment, workflows, licences and provenance.
- **Closest matching features:** Research artifact packaging; provenance; portability; archive metadata.
- **Reuse/integration opportunity:** Adopt/extend standard rather than inventing proprietary research package format.
- **Limits / non-equivalence:** Not an application or storage service; implementation and validation tooling still required.
- **Cost/access note:** Open specification; licensing/extension terms should be checked for implementation.
- **Comparability warning:** Standard comparison, not product comparison.
- **Evidence URL:** https://www.researchobject.org/ro-crate/specification/1.3/index.html
- **Evidence status:** RO-Crate 1.3 reviewed

## GitHub + Actions
- **Type:** Code hosting and CI/CD platform
- **Documented capability:** Git repositories, releases, workflow jobs triggered by events, schedules or manual dispatch.
- **Closest matching features:** Public code/manual repository; automated tests; release pipeline.
- **Reuse/integration opportunity:** Branch/PR/release workflow and scheduled automation.
- **Limits / non-equivalence:** Not a private research database, scholarly registration service or complete local device agent.
- **Cost/access note:** Plan-specific Actions quotas and repository visibility affect cost.
- **Comparability warning:** Infrastructure component; public vs private use matters.
- **Evidence URL:** https://docs.github.com/en/actions/concepts/workflows-and-actions/workflows
- **Evidence status:** Official docs reviewed

## Zenodo
- **Type:** Scholarly repository
- **Documented capability:** Can archive GitHub releases and issue persistent DOI records for release artifacts.
- **Closest matching features:** Versioned public software/manual archive.
- **Reuse/integration opportunity:** Release-to-archive integration and DOI metadata.
- **Limits / non-equivalence:** Not a live development repository or private data sync engine.
- **Cost/access note:** Service-specific limits/terms should be checked before archiving large artifacts.
- **Comparability warning:** Scholarly archive, not collaborative development platform.
- **Evidence URL:** https://help.zenodo.org/docs/github/enable-repository/
- **Evidence status:** Official docs reviewed

## Zotero
- **Type:** Reference manager
- **Documented capability:** Stores data locally by default; local API supports offline access when enabled; metadata and file sync are distinct.
- **Closest matching features:** Local bibliography management; local integration.
- **Reuse/integration opportunity:** Local API integration; do not duplicate reference management unnecessarily.
- **Limits / non-equivalence:** Not a research execution or software versioning platform.
- **Cost/access note:** Data syncing and file syncing are distinct; current storage plans/limits require review.
- **Comparability warning:** Reference manager, not research OS.
- **Evidence URL:** https://www.zotero.org/support/dev/web_api/v3/local_api
- **Evidence status:** Official docs reviewed

## OSF Registrations
- **Type:** Preregistration / registration service
- **Documented capability:** Time-stamped research plan record with transparent update history; Registrations continue during OSF Projects transition.
- **Closest matching features:** Protocol snapshot and preregistration.
- **Reuse/integration opportunity:** Registration export and linking of related outputs.
- **Limits / non-equivalence:** Do not use as mutable manual repository or generic app storage.
- **Cost/access note:** OSF Projects transition affects project storage/workflows; Registrations unaffected per current notice.
- **Comparability warning:** Registration service, not general project storage.
- **Evidence URL:** https://help.osf.io/article/330-registrations
- **Evidence status:** Official docs reviewed; transition noted

## FAIR4RS
- **Type:** Research software principles
- **Documented capability:** Principles for findable, accessible, interoperable and reusable research software.
- **Closest matching features:** Software metadata, identifiers, license, provenance and reuse policy.
- **Reuse/integration opportunity:** Use as a quality framework and checklist.
- **Limits / non-equivalence:** Not a software product or certification badge.
- **Cost/access note:** Open scholarly principles; implementation cost is organizational/technical.
- **Comparability warning:** Principles framework, not product comparator.
- **Evidence URL:** https://www.nature.com/articles/s41597-022-01710-x
- **Evidence status:** Peer-reviewed framework


---

# 4. Storage & Privacy

## Class 1 — Public shared knowledge
- **Examples:** Public source code, approved manuals, public update manifests, release notes
- **Default home:** GitHub public repository; local cache
- **Central/public allowed?:** Yes, after review/license check
- **Optional cloud?:** Not required
- **Allowed transfer trigger:** Approved PR/release
- **Access control:** Repository permissions and branch protection
- **Backup/recovery:** Git history; release archive
- **Retention/deletion:** Version history retained under repo policy
- **Prohibited handling:** No secrets or private project data
- **Verification:** Secret scan; public-content review

## Class 2 — Personal workspace
- **Examples:** Ideas, drafts, plan drafts, notes, bookmarks, progress
- **Default home:** IndexedDB/local filesystem
- **Central/public allowed?:** No by default
- **Optional cloud?:** Optional Firestore after explicit opt-in
- **Allowed transfer trigger:** User enables sync and approves data categories
- **Access control:** Device/browser; UID ownership if cloud
- **Backup/recovery:** JSON export + local encrypted backup option
- **Retention/deletion:** User-controlled; project-specific retention
- **Prohibited handling:** No automatic upload during update checks
- **Verification:** Offline persistence and export/import test

## Class 3 — Restricted research
- **Examples:** Interview transcripts, participant identifiers, consent forms, confidential datasets
- **Default home:** Institution-approved restricted storage
- **Central/public allowed?:** No
- **Optional cloud?:** Only if institution explicitly approves
- **Allowed transfer trigger:** Institutional DMP, ethics and access approval
- **Access control:** Institutional roles, encryption, least privilege
- **Backup/recovery:** Institution-approved backup and retention
- **Retention/deletion:** Per ethics approval, law and DMP
- **Prohibited handling:** No public repo; no general Gemini upload; no default app sync
- **Verification:** Access and transfer audit

## Class 4 — Secrets
- **Examples:** API keys, .Renviron secrets, tokens, publisher credentials
- **Default home:** Local OS secret manager or server secret manager
- **Central/public allowed?:** Never
- **Optional cloud?:** Only approved secret manager; never user workspace sync
- **Allowed transfer trigger:** Explicit server deployment or local setup
- **Access control:** Least privilege; rotate/revoke
- **Backup/recovery:** Secure recovery procedure; never plain export
- **Retention/deletion:** Rotate and revoke per policy
- **Prohibited handling:** No client bundle, IndexedDB, Git, logs or Firestore profile fields
- **Verification:** Secret scanning and bundle inspection

## Class 5 — Scholarly/release records
- **Examples:** Approved software releases, public manuals, eligible registrations, public research packages
- **Default home:** GitHub release; Zenodo; OSF Registration where appropriate
- **Central/public allowed?:** Yes, after approval and rights review
- **Optional cloud?:** External archive is intentional publication
- **Allowed transfer trigger:** Explicit release/registration authorization
- **Access control:** Publisher/account permissions; public record rules
- **Backup/recovery:** Persistent DOI/version records where supported
- **Retention/deletion:** Platform archive policies and license apply
- **Prohibited handling:** No confidential files or accidental private metadata
- **Verification:** DOI resolution; archive manifest verification

## Application assets
- **Examples:** JS/CSS/icons/public images/service worker
- **Default home:** Cache Storage; release artifact
- **Central/public allowed?:** Public assets only
- **Optional cloud?:** Not applicable
- **Allowed transfer trigger:** Application release
- **Access control:** Integrity-verified release
- **Backup/recovery:** Previous release manifest/cache
- **Retention/deletion:** Replace cache by version; preserve workspace
- **Prohibited handling:** Never mix cache clear with personal-data deletion
- **Verification:** Upgrade/rollback tests

## Manual and methodological canon
- **Examples:** User manual, environment manual, approved public methodological guidance
- **Default home:** GitHub versioned docs; PWA cache
- **Central/public allowed?:** Public approved content only
- **Optional cloud?:** Not required
- **Allowed transfer trigger:** Editor approval and version release
- **Access control:** Public read; maintainer write
- **Backup/recovery:** Version history; prior versions pinned
- **Retention/deletion:** Retain historic versions for project traceability
- **Prohibited handling:** Do not overwrite canon used by locked plan
- **Verification:** Manual diff; source and version check

## Local research references
- **Examples:** Zotero library metadata and file attachments
- **Default home:** Zotero local database/files
- **Central/public allowed?:** No wholesale public upload
- **Optional cloud?:** Use Zotero's own sync only under user's choice
- **Allowed transfer trigger:** User's Zotero sync settings
- **Access control:** Zotero access settings; local API permission
- **Backup/recovery:** Zotero sync/backups per user configuration
- **Retention/deletion:** Zotero/user policy
- **Prohibited handling:** Do not duplicate or upload entire library by default
- **Verification:** Local API permission and offline test

## Research artifact package
- **Examples:** Selected code/data/workflows/provenance metadata
- **Default home:** Local project; export as RO-Crate
- **Central/public allowed?:** Only if rights/ethics allow
- **Optional cloud?:** Optional archive to Zenodo or approved repository
- **Allowed transfer trigger:** Researcher explicitly selects package contents
- **Access control:** Project and repository permissions
- **Backup/recovery:** RO-Crate export + separate backup
- **Retention/deletion:** Project DMP and repository terms
- **Prohibited handling:** RO-Crate metadata does not itself authorize disclosure
- **Verification:** Validator and content inventory

## CI/test artifacts
- **Examples:** Build logs, test results, sanitized compatibility reports
- **Default home:** GitHub Actions artifacts or local CI
- **Central/public allowed?:** Public only if non-sensitive and intended
- **Optional cloud?:** GitHub-hosted CI according to plan
- **Allowed transfer trigger:** Workflow execution
- **Access control:** Repository workflow permissions
- **Backup/recovery:** Retain essential test summaries; artifact expiry policy
- **Retention/deletion:** Configured workflow retention
- **Prohibited handling:** Never upload user project data or secrets
- **Verification:** Workflow permission review

## Local device diagnostics
- **Examples:** OS/browser/R version and approved test result
- **Default home:** Local Agent local logs
- **Central/public allowed?:** Only minimized, opt-in aggregate
- **Optional cloud?:** Optional central report
- **Allowed transfer trigger:** User opt-in per device/test
- **Access control:** Local agent pairing and token scope
- **Backup/recovery:** Local diagnostic export if needed
- **Retention/deletion:** Short configurable retention
- **Prohibited handling:** No file names, research content, keystrokes or hidden telemetry
- **Verification:** Consent/revocation test


---

# 5. Update Lifecycle

## UPD-01 — Source registry
- **Trigger/input:** Maintainer-approved list of official sources
- **Automated action:** Check source endpoint, publication/release metadata and allowed cadence
- **Human gate:** Approve source list and cadence
- **Output/record:** Source registry version
- **Where stored:** GitHub public repo
- **Privacy boundary:** Only public sources; no personal query context
- **Failure/rollback:** Disable failing source and report stale status
- **Acceptance test:** Source allowlist test

## UPD-02 — Discovery
- **Trigger/input:** Scheduled workflow or manual check
- **Automated action:** Retrieve new publication/version metadata
- **Human gate:** No approval to detect; approval needed before adopting
- **Output/record:** Discovery event
- **Where stored:** Public update registry
- **Privacy boundary:** No private project data transmitted
- **Failure/rollback:** Record request errors/rate limits; backoff
- **Acceptance test:** Scheduled/manual discovery test

## UPD-03 — Change detection
- **Trigger/input:** New version/date/content digest
- **Automated action:** Compare current and previous records; flag possible changes
- **Human gate:** Review ambiguous change
- **Output/record:** Change event with old/new IDs
- **Where stored:** Public registry
- **Privacy boundary:** Public documentation only
- **Failure/rollback:** Do not treat HTML change as meaningful policy change automatically
- **Acceptance test:** Known change/no-change fixtures

## UPD-04 — Relevance mapping
- **Trigger/input:** Change event plus component/source map
- **Automated action:** Map to modules, manual sections, dependencies and software adapters
- **Human gate:** Review impact classification
- **Output/record:** Affected-component map
- **Where stored:** Public repo for public components; local for private project links
- **Privacy boundary:** Private project mappings stay local
- **Failure/rollback:** Mark unknown impact; no false assurance
- **Acceptance test:** Impact mapping test

## UPD-05 — AI interpretation
- **Trigger/input:** Verified source excerpts and change metadata
- **Automated action:** Draft summary, implications, manual/code proposal and uncertainty
- **Human gate:** Human reviews factual interpretation
- **Output/record:** AI proposal with citations and uncertainty
- **Where stored:** Draft branch or local proposal
- **Privacy boundary:** Send only public material unless content-specific consent
- **Failure/rollback:** Quarantine unsupported claims
- **Acceptance test:** Citation and evidence audit

## UPD-06 — Patch drafting
- **Trigger/input:** Approved issue/proposal
- **Automated action:** Generate or prepare code/doc patch
- **Human gate:** Maintainer approves patch contents
- **Output/record:** Pull request / patch bundle
- **Where stored:** GitHub branch or local branch
- **Privacy boundary:** No user research data in patch
- **Failure/rollback:** Reject or revert malformed patch
- **Acceptance test:** Diff review test

## UPD-07 — Automated testing
- **Trigger/input:** Pull request or scheduled test
- **Automated action:** Build, lint, unit, integration, security and link checks
- **Human gate:** Human review of critical test failures
- **Output/record:** CI test report tied to commit SHA
- **Where stored:** GitHub Actions/local runner
- **Privacy boundary:** Use public/synthetic fixtures
- **Failure/rollback:** Fail closed for release; retain previous release
- **Acceptance test:** CI regression test

## UPD-08 — Device compatibility
- **Trigger/input:** Opt-in Local Agent job
- **Automated action:** Test target versions and report sanitized result
- **Human gate:** Device owner approves every local operation
- **Output/record:** Compatibility result
- **Where stored:** Local log; opt-in sanitized registry
- **Privacy boundary:** No private files/project identifiers
- **Failure/rollback:** No install unless approved; restore prior environment where feasible
- **Acceptance test:** Agent permission and compatibility test

## UPD-09 — Release approval
- **Trigger/input:** Passing tests + reviewed change
- **Automated action:** Prepare release manifest, changelog, checksums and compatibility statement
- **Human gate:** Maintainer/researcher approval
- **Output/record:** Signed/approved release metadata where feasible
- **Where stored:** GitHub release
- **Privacy boundary:** Public artifacts only
- **Failure/rollback:** No approval = no stable release
- **Acceptance test:** Protected branch/release test

## UPD-10 — Distribution
- **Trigger/input:** New approved app/manual release
- **Automated action:** PWA checks manifest; stages cache/manual version; verifies artifact
- **Human gate:** User chooses apply timing for significant updates; manual updates may auto-cache
- **Output/record:** Local installed version and update status
- **Where stored:** Device Cache Storage + local metadata
- **Privacy boundary:** No workspace contents sent during update check
- **Failure/rollback:** Keep current version usable; rollback if migration/test fails
- **Acceptance test:** Update preserves IndexedDB test

## UPD-11 — Scholarly archiving
- **Trigger/input:** Approved public tagged release
- **Automated action:** Trigger Zenodo archive and record DOI/status
- **Human gate:** Explicit publication/license approval
- **Output/record:** DOI and archive link
- **Where stored:** Zenodo
- **Privacy boundary:** No private/restricted files
- **Failure/rollback:** Mark archive pending/failed rather than claim complete
- **Acceptance test:** DOI and archived-release test

## UPD-12 — Project impact notification
- **Trigger/input:** New manual/canon/software version
- **Automated action:** Compare pinned project versions and show possible impacts
- **Human gate:** Researcher decides amendment/retest
- **Output/record:** Impact notification and decision
- **Where stored:** Private local project workspace
- **Privacy boundary:** Do not upload project map centrally
- **Failure/rollback:** No silent amendment; retain original version
- **Acceptance test:** Locked plan version pinning test

## UPD-13 — Rollback and post-release review
- **Trigger/input:** Critical defect or failed migration
- **Automated action:** Mark release withdrawn/known issue; offer previous version and data recovery steps
- **Human gate:** Human authorizes rollback
- **Output/record:** Rollback record and incident report
- **Where stored:** GitHub release history + local update log
- **Privacy boundary:** No private logs public
- **Failure/rollback:** Never delete user data during rollback
- **Acceptance test:** Rollback and migration recovery test


---

# 6. Research Mapping

## Research Operations — Six-stage 1 — Subject Area
- **User task:** Define broad disciplinary starting point
- **System capabilities:** Idea capture; subject mapping; reflection prompts
- **Inputs:** Raw thought; context
- **Outputs:** Subject-area record
- **Key human decision:** Approve subject scope
- **External/adjacent tools:** Manual input; AI optional
- **Storage/version rule:** Local draft; stage version
- **Exit criterion:** Subject area recorded with rationale

## Research Operations — Six-stage 2 — Research Area
- **User task:** Narrow domain and context
- **System capabilities:** Research-area mapping; concept boundaries
- **Inputs:** Subject-area record; seed sources
- **Outputs:** Research-area record
- **Key human decision:** Approve narrowing
- **External/adjacent tools:** OpenAlex/Crossref discovery as later task
- **Storage/version rule:** Local draft; source links
- **Exit criterion:** Research area bounded

## Research Operations — Six-stage 3 — Problem Area
- **User task:** Map debates and unresolved areas
- **System capabilities:** Concept clusters; issue mapping; source evidence
- **Inputs:** Research-area record; literature map
- **Outputs:** Problem-area map
- **Key human decision:** Separate supported debates from assumptions
- **External/adjacent tools:** Zotero; Elicit/other review tool optional
- **Storage/version rule:** Claims linked to sources
- **Exit criterion:** Problem area justified

## Research Operations — Six-stage 4 — Problem Identification
- **User task:** Formulate puzzle/problem
- **System capabilities:** Problematization support; alternative explanations; critique
- **Inputs:** Problem map; evidence
- **Outputs:** Problem statement and candidate gap
- **Key human decision:** Do not claim verified gap without literature evidence
- **External/adjacent tools:** Elicit; literature search tools
- **Storage/version rule:** Version and provenance retained
- **Exit criterion:** Problem is defensible and scoped

## Research Operations — Six-stage 5 — Research Design / Review Configuration
- **User task:** Separate empirical research design from review configuration
- **System capabilities:** Design builder; review configuration fields
- **Inputs:** Problem/question
- **Outputs:** Empirical design + review configuration as separate objects
- **Key human decision:** Approve design fit and ethical requirements
- **External/adjacent tools:** Methods references; R tools later
- **Storage/version rule:** Separate schema objects
- **Exit criterion:** Both configurations explicit

## Research Operations — Six-stage 6 — Literature Mapping
- **User task:** Map conceptual/theoretical/empirical/methodological field
- **System capabilities:** Evidence map; theoretical map; contextual matrix
- **Inputs:** Seed literature; mapped sources
- **Outputs:** Literature mapping output
- **Key human decision:** Approve mapping claims
- **External/adjacent tools:** Zotero; Elicit; ASReview; Rayyan as external tools
- **Storage/version rule:** Source-level provenance
- **Exit criterion:** Map complete enough to begin later discovery

## Research Operations — Modules 01–02
- **User task:** Foundations and research environment
- **System capabilities:** Conceptual tools; project structure; research environment
- **Inputs:** Research plan
- **Outputs:** Epistemic design and project scaffold
- **Key human decision:** Approve project assumptions and setup
- **External/adjacent tools:** R, Git, Zotero, Quarto
- **Storage/version rule:** Local project folder; version control
- **Exit criterion:** Workspace reproducible

## Research Operations — Modules 03–04
- **User task:** Scope, problem, puzzle and protocol
- **System capabilities:** Boundary builder; question critique; protocol
- **Inputs:** Six-stage plan
- **Outputs:** Research protocol
- **Key human decision:** Lock or revise plan
- **External/adjacent tools:** AI optional; source registry
- **Storage/version rule:** Locked snapshot; amendments separate
- **Exit criterion:** Protocol approved

## Research Operations — Module 05
- **User task:** Literature discovery and screening
- **System capabilities:** Query builder; API adapters; screening handoff
- **Inputs:** Protocol, eligibility criteria
- **Outputs:** Search log; screening dataset
- **Key human decision:** Adjudicate ambiguous decisions
- **External/adjacent tools:** OpenAlex, Crossref, PubMed, DOAJ, Rayyan, ASReview
- **Storage/version rule:** Local corpus; search logs versioned
- **Exit criterion:** Screening denominator and decisions traceable

## Research Operations — Module 06
- **User task:** Evidence extraction and synthesis
- **System capabilities:** Evidence matrix; claim-source-passage links; synthesis planning
- **Inputs:** Included studies/full texts
- **Outputs:** Evidence map and synthesis
- **Key human decision:** Approve evidence and interpretation
- **External/adjacent tools:** Zotero; R; Elicit as optional support
- **Storage/version rule:** Local docs; RO-Crate export where suitable
- **Exit criterion:** Synthesis claims traceable

## Research Operations — Module 07
- **User task:** Computational analysis
- **System capabilities:** R scripts; Quarto; reproducible environment
- **Inputs:** Data, code, protocol
- **Outputs:** Analysis outputs and reports
- **Key human decision:** Approve analysis code/results
- **External/adjacent tools:** R, Quarto, Git, DVC/DataLad
- **Storage/version rule:** Local environment lock; code in Git; data version references
- **Exit criterion:** Analysis can be rerun

## Research Operations — Module 08
- **User task:** Governance and ethics
- **System capabilities:** AI Use Log; risk register; privacy controls
- **Inputs:** Protocol and data plan
- **Outputs:** Governance record
- **Key human decision:** Institutional ethics decision remains external
- **External/adjacent tools:** Institutional IRB; local policies
- **Storage/version rule:** Restricted data in approved location
- **Exit criterion:** Requirements satisfied/recorded

## Research Operations — Module 09
- **User task:** Quality assurance
- **System capabilities:** Readiness checklist; traceability audit
- **Inputs:** All project artifacts
- **Outputs:** QA report
- **Key human decision:** Researcher resolves open risks
- **External/adjacent tools:** Git; checksums; RO-Crate
- **Storage/version rule:** Versioned QA evidence
- **Exit criterion:** Unresolved issues explicit

## Research Operations — Module 10
- **User task:** Comparative validation
- **System capabilities:** Benchmark, testing and failure analysis
- **Inputs:** Workflow configs; corpus; human reference labels
- **Outputs:** Validation report
- **Key human decision:** Approve workflow changes based on results
- **External/adjacent tools:** Research tools under comparison
- **Storage/version rule:** Benchmark versioned; labels protected
- **Exit criterion:** Evaluation design and results reproducible

## Platform Evolution — Continuous discovery
- **User task:** Monitor public developments
- **System capabilities:** Source registry; scheduled checks; opportunity radar
- **Inputs:** Official sources
- **Outputs:** Discovery events and opportunity cards
- **Key human decision:** Select which ideas merit investigation
- **External/adjacent tools:** GitHub Actions; official APIs
- **Storage/version rule:** Public registry; private ideas local
- **Exit criterion:** No unsourced update treated as fact

## Platform Evolution — Development lifecycle
- **User task:** Improve application and manual
- **System capabilities:** Issue → branch → patch → tests → review → release
- **Inputs:** Approved proposal
- **Outputs:** Release package
- **Key human decision:** Human release approval
- **External/adjacent tools:** GitHub, Actions, Zenodo
- **Storage/version rule:** Versioned code and manual; archive exact release
- **Exit criterion:** Release has provenance and test report


---

# 7. Acceptance Tests

| Test ID | Area | Scenario | Expected result | Verification method | Priority | Execution status |
|---|---|---|---|---|---|---|
| TST-001 | Local storage | Save a draft, reload browser | Draft remains intact | Automated browser test + manual spot check | P1 | Not run |
| TST-002 | Offline | Disconnect network, create/edit a draft | Local draft remains accessible and queued only if cloud sync configured | Offline browser test | P1 | Not run |
| TST-003 | Database migration | Upgrade IndexedDB schema with existing records | Existing data migrates without loss; migration report produced | Migration fixture test | P1 | Not run |
| TST-004 | Quota | Simulate quota exceeded | Clear error shown; unsynced data preserved; no silent cleanup | Quota/error simulation | P1 | Not run |
| TST-005 | Cache separation | Clear app cache | Personal IndexedDB records remain intact | Browser storage test | P1 | Not run |
| TST-006 | Backup export | Export full workspace JSON | Schema version, counts and checksum manifest included | Export test | P1 | Not run |
| TST-007 | Backup import | Import valid export to clean workspace | Records and links restored correctly | Round-trip test | P1 | Not run |
| TST-008 | Backup validation | Import malformed or incompatible JSON | Rejected with actionable error; existing data unchanged | Negative test | P1 | Not run |
| TST-009 | Deletion | Delete selected workspace record | Preview and confirmation; selected record deleted only | UI + database test | P1 | Not run |
| TST-010 | Unsynced data | Close app with pending local edits | Edits remain locally available | Crash/reload test | P1 | Not run |
| TST-011 | Secrets | Inspect built JS and public repo | No API keys or private credentials found | Secret scan + bundle inspection | P1 | Not run |
| TST-012 | Privacy | Run routine update check | No private project, file or research content transmitted | Network request inspection | P1 | Not run |
| TST-013 | AI consent | Attempt cloud AI processing without consent | No private content request is sent | Network inspection | P1 | Not run |
| TST-014 | Public repo | Attempt to include restricted file in release | Release check blocks/flags file | Release validation test | P1 | Not run |
| TST-015 | Manual update | Publish a new manual version in test repo | App detects and caches new manual independently of app version | Version manifest integration test | P1 | Not run |
| TST-016 | Manual pinning | Open old locked project after manual update | Project still identifies its original manual/canon version | Project version test | P1 | Not run |
| TST-017 | PWA update | Stage new app release | Current app remains usable until safe activation | Service worker lifecycle test | P1 | Not run |
| TST-018 | PWA migration | Activate new app with DB migration | Workspace preserved and migration status shown | Upgrade test | P1 | Not run |
| TST-019 | Rollback | Simulate broken release | Previous supported version/recovery path available; user data preserved | Rollback test | P1 | Not run |
| TST-020 | Update manifest | Manifest contains version, URL, checksum, compatibility | Schema and integrity validation pass | Schema test | P1 | Not run |
| TST-021 | Source discovery | Scheduled official-source check | Source ID, URL, date, status and result captured | Workflow test | P1 | Not run |
| TST-022 | Change detection | Run same source twice without changes | Second run reports no change; no duplicate update card | Fixture test | P1 | Not run |
| TST-023 | AI update proposal | Generate manual/code proposal from source | Proposal includes source, rationale, affected files, uncertainty and tests | Review fixture | P1 | Not run |
| TST-024 | Human approval | Attempt release without approval | Release blocked | Permission/state machine test | P1 | Not run |
| TST-025 | CI pipeline | Open test pull request | Build/lint/tests run and are tied to commit SHA | GitHub Actions run | P1 | Not run |
| TST-026 | Device agent | Call local endpoint without pairing | Request denied | Security test | P1 | Not run |
| TST-027 | Device agent | Request non-allowlisted shell command | Command rejected and logged | Agent security test | P1 | Not run |
| TST-028 | Device agent | Install/update a local package | Explicit owner approval required | Local agent workflow test | P1 | Not run |
| TST-029 | Research plan | Lock six-stage plan | Immutable snapshot created with version | Plan state test | P1 | Not run |
| TST-030 | Research amendment | Change a locked plan | New amendment/version created; original remains intact | Plan version test | P1 | Not run |
| TST-031 | Ethics gate | Try to release gated script with required gate pending | Release/execution remains blocked | Gate workflow test | P1 | Not run |
| TST-032 | Tool trace | Run actual integration call | Trace shows actual tool, input summary, output status and source; no fake row | Integration test | P1 | Not run |
| TST-033 | Checksum | Modify a downloaded artifact after manifest creation | Verification fails | Known-file/tamper test | P1 | Not run |
| TST-034 | Hash chain | Modify an earlier ledger event | Chain validation detects inconsistency | Tamper test | P1 | Not run |
| TST-035 | Zenodo | Create public test release | Correct version archived; DOI record resolves | Test repository/release workflow | P1 | Not run |
| TST-036 | OSF | Generate registration pack | Registration-specific content; no assumption of OSF Projects as mutable store | Export review | P1 | Not run |
| TST-037 | RO-Crate | Export a sample research package | Metadata conforms to selected RO-Crate profile/version | RO-Crate validator | P1 | Not run |
| TST-038 | Zotero | Connect to local API while offline | Authorized local metadata read works; no public upload | Local API integration test | P1 | Not run |
| TST-039 | R environment | Check installed R/package versions | Only version/compatibility metadata collected when user permits | Agent diagnostic test | P1 | Not run |
| TST-040 | Accessibility | Operate main screens keyboard-only | All controls reachable and focus visible | Manual accessibility audit | P1 | Not run |
| TST-041 | Responsive | Use dashboard on mobile/tablet | Navigation and tables remain usable | Viewport/browser test | P1 | Not run |
| TST-042 | Module integrity | Compare integrated modules with originals | No substantive content, reference or interaction omitted without logged change | Content diff audit | P1 | Not run |
| TST-043 | Research opportunity | Create opportunity from article | Clearly marked potential opportunity, not verified research gap | Workflow review | P1 | Not run |
| TST-044 | Research governance | Export restricted-data project | System warns/blocks unsuitable export according to classification | Policy test | P1 | Not run |

Execution status defaults to **Not run**. Change it only after an actual test has been performed.


---

# 8. Decisions & Risks

## DEC-001 — Single HTML vs full-stack app
- **Type:** Architecture decision
- **Current recommendation:** Use maintainable React/PWA architecture; do not force single-file packaging for full-stack features.
- **Reason/evidence:** Plan includes local runtime, server-side AI, Firebase/PWA and device integrations.
- **Impact if unresolved:** Single-file architecture conflicts with native/local and server features.
- **Status:** Recommended
- **Next action:** Confirm AI Studio current project scaffold before implementation.

## DEC-002 — Default storage model
- **Type:** Storage decision
- **Current recommendation:** Local-first IndexedDB + local filesystem; optional Firestore later.
- **Reason/evidence:** Supports private workspace and low recurring infrastructure burden.
- **Impact if unresolved:** Cloud dependence adds cost/privacy obligations.
- **Status:** Recommended
- **Next action:** Implement/test local data layer first.

## DEC-003 — Public vs private GitHub
- **Type:** Repository decision
- **Current recommendation:** Public repo only for reviewed reusable code/manual; private research data remains local/restricted.
- **Reason/evidence:** GitHub releases and Actions support development/release workflow; public repository requires disclosure controls.
- **Impact if unresolved:** Accidental data publication.
- **Status:** Recommended
- **Next action:** Create classification and pre-release checks.

## DEC-004 — Zenodo role
- **Type:** Archive decision
- **Current recommendation:** Archive approved tagged public releases; do not use as live workspace.
- **Reason/evidence:** Zenodo GitHub integration ingests new releases and archives them.
- **Impact if unresolved:** Wrong archive purpose or unreviewed release publication.
- **Status:** Recommended
- **Next action:** Test with non-sensitive sample release.

## DEC-005 — OSF Projects as central storage
- **Type:** OSF decision
- **Current recommendation:** Do not use OSF Projects as mutable central storage; use Registrations only where appropriate.
- **Reason/evidence:** OSF Projects transition: new projects unavailable from Nov 16, 2026 and projects read-only Feb 19, 2027; registrations continue.
- **Impact if unresolved:** Architecture would depend on a changing/retiring workflow.
- **Status:** Resolved with caution
- **Next action:** Use OSF Registration workflow and separate file repository.

## DEC-006 — Is a native Local Agent necessary?
- **Type:** Local agent
- **Current recommendation:** Not in MVP; design secure extension and use explicit script workflow initially.
- **Reason/evidence:** Browser/PWA cannot gain arbitrary filesystem/shell access.
- **Impact if unresolved:** Security and packaging burden; unrealistic device control claims.
- **Status:** Recommended
- **Next action:** Prototype after local-first PWA and threat model.

## DEC-007 — Always-on AI calls
- **Type:** AI cost
- **Current recommendation:** Do not use continuous paid Gemini calls; use scheduled public discovery plus user-triggered AI analysis and quotas.
- **Reason/evidence:** Low-budget objective; AI API usage may incur cost or limits.
- **Impact if unresolved:** Uncontrolled API bills.
- **Status:** Recommended
- **Next action:** Define daily/monthly call budgets and disable switch.

## DEC-008 — Is the integrated architecture novel?
- **Type:** Research novelty
- **Current recommendation:** Treat as research hypothesis, not claim.
- **Reason/evidence:** Existing products cover major component capabilities.
- **Impact if unresolved:** Premature novelty claim weakens proposal.
- **Status:** Open
- **Next action:** Complete comparative platform study and interviews.

## DEC-009 — Can manual/canon auto-update a locked study?
- **Type:** Protocol versioning
- **Current recommendation:** No. Pin version; create impact notice and researcher-approved amendment.
- **Reason/evidence:** Research transparency and registration logic.
- **Impact if unresolved:** Undisclosed protocol drift.
- **Status:** Resolved
- **Next action:** Implement project-level manual/canon pins.

## DEC-010 — Where do restricted participant data live?
- **Type:** Data governance
- **Current recommendation:** Institutionally approved storage only; exclude from generic app by default.
- **Reason/evidence:** Ethics and data-management duties vary by institution and study.
- **Impact if unresolved:** Privacy/ethics breach.
- **Status:** Open
- **Next action:** Review relevant institutional DMP/IRB requirements.

## DEC-011 — Firebase in MVP?
- **Type:** Cloud sync
- **Current recommendation:** Optional future layer; local-only mode remains fully functional.
- **Reason/evidence:** Avoid recurring costs and security complexity at initial stage.
- **Impact if unresolved:** Cross-device convenience unavailable initially.
- **Status:** Recommended
- **Next action:** Add only after storage tests and cost review.

## DEC-012 — Can all platforms be directly ranked?
- **Type:** Platform comparability
- **Current recommendation:** No. Separate platforms, tools, standards, archives and methods.
- **Reason/evidence:** Elicit/Renku are platforms; DVC/DataLad are tools; RO-Crate/FAIR4RS are standards/principles.
- **Impact if unresolved:** Invalid ranking and category error.
- **Status:** Resolved
- **Next action:** Use capability-level feature matrix.

## RISK-001 — Local Agent remote command execution
- **Type:** Security risk
- **Current recommendation:** Use authenticated pairing, strict allowlist, typed actions and explicit confirmation.
- **Reason/evidence:** Local machine access is high privilege.
- **Impact if unresolved:** Compromise could affect device/files.
- **Status:** Open
- **Next action:** Complete threat model before agent build.

## RISK-002 — Research data accidentally transmitted to AI
- **Type:** Privacy risk
- **Current recommendation:** Content-specific consent, minimization, redaction and local-only mode.
- **Reason/evidence:** Cloud AI processing crosses device boundary.
- **Impact if unresolved:** Sensitive/confidential data exposure.
- **Status:** Open
- **Next action:** Add request preview and network tests.

## RISK-003 — Hash chain misrepresented as immutable proof
- **Type:** Reproducibility risk
- **Current recommendation:** Describe only as tamper-evident; use trusted signatures/timestamps if required.
- **Reason/evidence:** Hash chaining alone does not establish authorship or external timestamp.
- **Impact if unresolved:** Overclaim of audit certification.
- **Status:** Open
- **Next action:** Specify signed manifest and trust model.

## RISK-004 — Browser local storage eviction
- **Type:** Operational risk
- **Current recommendation:** Export/backup reminders and local filesystem option; storage estimates are not guarantees.
- **Reason/evidence:** Browser-managed quotas can vary.
- **Impact if unresolved:** Loss of working data.
- **Status:** Open
- **Next action:** Test quota and recovery.

## RISK-005 — Automated workflows exceed free allowances
- **Type:** Cost risk
- **Current recommendation:** Conservative schedules, public repo eligibility review, usage alerts and manual fallback.
- **Reason/evidence:** Free tiers and service quotas change.
- **Impact if unresolved:** Unexpected cost or paused workflows.
- **Status:** Open
- **Next action:** Verify plans before deployment.

## RISK-006 — AI-generated source/manual update is wrong
- **Type:** Method risk
- **Current recommendation:** Source-grounded proposal, human review, tests and changelog.
- **Reason/evidence:** Automated discovery is not evidence validation.
- **Impact if unresolved:** Incorrect methodology or code distributed.
- **Status:** Open
- **Next action:** Define reviewer checklist.

## RISK-007 — PWA update breaks user database
- **Type:** Compatibility risk
- **Current recommendation:** Versioned migrations, staged rollout, backup and rollback tests.
- **Reason/evidence:** App and data schemas evolve independently.
- **Impact if unresolved:** Workspace inaccessible or corrupted.
- **Status:** Open
- **Next action:** Implement migration test fixtures.

## RISK-008 — Opportunity Radar declares research gaps
- **Type:** Research integrity risk
- **Current recommendation:** Label potential opportunity until systematic evidence review confirms gap.
- **Reason/evidence:** Search coverage incomplete; novelty requires review.
- **Impact if unresolved:** False novelty claim.
- **Status:** Open
- **Next action:** Enforce status taxonomy in UI/schema.


---

# 9. Source Register

| Source ID | Title | Source type | Evidence used for | URL / file | Evidence class | Checked date |
|---|---|---|---|---|---|---|
| SRC-01 | Implementation Plan supplied by researcher | User-provided project specification | Six-stage planner, dual gates, 13 platform tools, 6 local tools, Firebase/Firestore proposal, PWA, exports | /mnt/data/implementation_plan (1).md | User source; governing project brief | 2026-11-25 |
| SRC-02 | Renku — Create a project | Official product documentation | Renku project connects data sources, code repositories and compute sessions; projects can be public/private | https://docs.renkulab.io/en/latest/docs/users/projects/guides/create-a-project/ | Official documentation | 2026-11-25 |
| SRC-03 | Whole Tale documentation | Official product documentation | Computational research artifacts; environment, code, data, execution and provenance; publishing/re-execution | https://wholetale.readthedocs.io/en/stable/ | Official documentation | 2026-11-25 |
| SRC-04 | Elicit — Systematic Reviews | Official product documentation | Guided review setup, paper gathering, screening, extraction and report; plan-based access/usage limits | https://support.elicit.com/en/articles/14759154-systematic-reviews-in-elicit | Official product documentation | 2026-11-25 |
| SRC-05 | Elicit — Getting started/workflows | Official product documentation | Research Agent, Research Report and Systematic Review distinctions; systematic review access is subscription-dependent | https://support.elicit.com/en/articles/14757543-getting-started-which-workflow-should-i-use | Official product documentation | 2026-11-25 |
| SRC-06 | DVC User Guide | Official product documentation | Data/ML pipeline and experiment management; works with Git; language and platform agnostic; does not replace Git | https://doc.dvc.org/user-guide | Official documentation | 2026-11-25 |
| SRC-07 | DataLad — Overview | Official project documentation | Git/git-annex-based dataset versioning, large-file handling, provenance, nested datasets and local workflows | https://www.datalad.org/ | Official project documentation | 2026-11-25 |
| SRC-08 | DataLad — Basic principles | Official project documentation | Dataset identity, content identifiers, nested datasets and dataset operations | https://docs.datalad.org/en/stable/basics.html | Official documentation | 2026-11-25 |
| SRC-09 | RO-Crate 1.3 specification | Community specification | JSON-LD metadata for research objects, files, contextual entities, provenance, workflows and reuse | https://www.researchobject.org/ro-crate/specification/1.3/index.html | Community technical specification | 2026-11-25 |
| SRC-10 | RO-Crate technical overview | Community specification | Research package metadata for authors, license, identifiers, provenance and distribution | https://www.researchobject.org/ro-crate/technical_overview | Community technical specification | 2026-11-25 |
| SRC-11 | FAIR Principles for Research Software (FAIR4RS) | Peer-reviewed article | Findability, accessibility, interoperability and reusability principles for research software | https://www.nature.com/articles/s41597-022-01710-x | Peer-reviewed article | 2026-11-25 |
| SRC-12 | Zotero Local API | Official product documentation | Local API on localhost, offline use, local database access with user-enabled setting | https://www.zotero.org/support/dev/web_api/v3/local_api | Official documentation | 2026-11-25 |
| SRC-13 | Zotero Syncing | Official product documentation | Local-first storage; metadata sync and file sync are distinct | https://www.zotero.org/support/sync | Official documentation | 2026-11-25 |
| SRC-14 | GitHub Actions workflows | Official product documentation | Event-, schedule- and manual-triggered workflows composed of jobs and steps | https://docs.github.com/en/actions/concepts/workflows-and-actions/workflows | Official documentation | 2026-11-25 |
| SRC-15 | GitHub Actions workflow syntax | Official product documentation | Workflow YAML syntax, schedule triggers, jobs and configuration | https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax | Official documentation | 2026-11-25 |
| SRC-16 | GitHub Releases | Official product documentation | Versioned releases package software, release notes and downloadable assets; based on Git tags | https://docs.github.com/en/repositories/releasing-projects-on-github/about-releases | Official documentation | 2026-11-25 |
| SRC-17 | Zenodo GitHub integration | Official product documentation | Connected GitHub repositories can have new releases automatically ingested and archived | https://help.zenodo.org/docs/github/enable-repository/ | Official documentation | 2026-11-25 |
| SRC-18 | Zenodo — Archive a release from GitHub | Official product documentation | Release archival workflow and DOI record | https://help.zenodo.org/docs/github/archive-software/github-upload/ | Official documentation | 2026-11-25 |
| SRC-19 | OSF Projects Transition | Official platform notice | OSF Projects phased out Nov 2026–Feb 2027; new projects/components closed Nov 16 2026; projects read-only Feb 19 2027; Registrations/Preprints unaffected | https://help.osf.io/article/727-osf-projects-transition | Official platform notice | 2026-11-25 |
| SRC-20 | OSF Registrations | Official product documentation | Registrations provide a time-stamped record of research plans and their updates; registration workflow continues | https://help.osf.io/article/330-registrations | Official documentation | 2026-11-25 |
| SRC-21 | OSF Registration and project transition details | Official platform notice | Registrations continue; OSF Projects no longer suitable as mutable general collaboration/storage space after transition | https://help.osf.io/article/759-details-of-osf-projects-transition | Official platform notice | 2026-11-25 |
| SRC-22 | Galaxy workflows | Official product documentation | Reusable workflows built from ordered tools/data actions; workflows can be annotated, shared, published, imported and reused | https://galaxyproject.org/learn/advanced-workflow/ | Official documentation | 2026-11-25 |
| SRC-23 | Research reproducibility in Galaxy | Official training documentation | Published workflows and histories can be inspected and reused to reproduce analyses | https://training.galaxyproject.org/training-material/topics/introduction/tutorials/galaxy-reproduce/tutorial.html | Official training documentation | 2026-11-25 |

## Limitations and next research tasks

- Full API contract validation remains outstanding.
- A code-level threat model and security review remain outstanding.
- User interviews and problem validation remain outstanding.
- Dependency-by-dependency license review remains outstanding.
- Product novelty has not been established.
- Current cost, quotas and service availability should be rechecked before implementation.
- Platform comparisons are capability-level, not an empirical ranking.
