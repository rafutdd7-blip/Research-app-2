import type {
  ConnectorDescriptor,
  LivingManualStream,
  LocalToolCheckRecord,
  PermanentGuidanceRule,
  ThoughtEvolutionRecord,
} from '../types/governance';

export const APP_VERSION = '2.1.0';
export const DB_SCHEMA_VERSION = 2;
export const METHODOLOGICAL_CANON_VERSION = '3.1.0';

export const PERMANENT_GOVERNING_GUIDANCE: PermanentGuidanceRule[] = [
  {
    id: 'PGG-01',
    pillar: 'Mission & Dual Identity',
    principle:
      'Operate simultaneously as a human-governed Research Operating Environment (Cycle A) and a continuously evolving, self-directed R&D infrastructure (Cycle B).',
    immutableConstraint: 'AI may propose revisions to roadmaps and code, never override scientific authorship or human authority.',
    lockedBy: 'Founding Charter v1.0',
  },
  {
    id: 'PGG-02',
    pillar: 'Scientific & Six-Stage Preservation',
    principle:
      'Preserve the 10-module curriculum and exact Six-Stage Funnel: Subject Area, Research Area, Problem Area, Problem Identification, Research Design / Review Configuration, and Literature Mapping.',
    immutableConstraint: 'Never merge empirical Research Design (Track A) with Literature Review Configuration (Track B) or conflate Funnel stages with search execution.',
    lockedBy: 'Methodology Canon v3.1.0',
  },
  {
    id: 'PGG-03',
    pillar: 'Evidence Provenance & Epistemic Humility',
    principle:
      'Treat AI-generated claims strictly as provisional until primary-source verified; distinguish Verified Facts, Working Hypotheses, Assumptions, and Potential Opportunities.',
    immutableConstraint: 'Never auto-label an automated opportunity or AI output as a verified research gap or independent proof.',
    lockedBy: 'Ethics & Integrity Charter',
  },
  {
    id: 'PGG-04',
    pillar: 'Universal Interoperability (RIL-CORE-INT-001)',
    principle:
      'Coordinate external tools via open standards (BibTeX, RIS, CSL-JSON, RO-Crate 1.3, FAIR4RS) without forcing researcher lock-in or falsely reporting unconfirmed remote actions.',
    immutableConstraint: 'Disconnecting any external connector must never destroy local RIL project records.',
    lockedBy: 'Architecture Standard v1.0',
  },
  {
    id: 'PGG-05',
    pillar: 'Five-Class Data Privacy & Local Sovereignty',
    principle:
      'Default to local-first IndexedDB storage for Class 2 personal workspaces; exclude Class 3 restricted participant data and Class 4 secrets from public repos and general AI prompts.',
    immutableConstraint: 'Routine update checks and radar discovery must never transmit private plans, notes, PDFs, or credentials.',
    lockedBy: 'Privacy Governance Policy',
  },
  {
    id: 'PGG-06',
    pillar: 'Resource, Budget & Low-Storage Discipline',
    principle:
      'Prioritize zero-cost local execution and public CI quotas; bound AI reasoning strictly within configurable daily quotas and instant offline toggles.',
    immutableConstraint: 'AI agents cannot autonomously increase paid API budgets or bypass the offline kill-switch.',
    lockedBy: 'Sustainability Constraint',
  },
  {
    id: 'PGG-07',
    pillar: 'L1–L3 Human Authority Matrix',
    principle:
      'Allow autonomous L1 planning/discovery and L2 isolated testing, while enforcing explicit L3 human sign-off for releases, migrations, protocol amendments, ethics gates, and local commands.',
    immutableConstraint: 'The autonomous engine can never modify its own safety rules, permission ceiling, or approval policies.',
    lockedBy: 'Non-Escalation Mandate',
  },
  {
    id: 'PGG-08',
    pillar: 'Locked Protocol Pinning',
    principle:
      'Pin active manual and methodological canon versions on every locked study protocol so background updates never silently alter active study rules.',
    immutableConstraint: 'Locked protocols mutate only via explicit versioned researcher amendments.',
    lockedBy: 'OSF & Reproducibility Canon',
  },
];

export const INITIAL_LIVING_MANUALS: LivingManualStream[] = [
  {
    id: 'user-manual',
    title: 'User Manual (RIL Operations)',
    activeVersion: '2.4.0',
    versions: [
      {
        version: '2.4.0',
        publishedAt: '2026-11-25',
        verifiedAt: '2026-11-25',
        approvalStatus: 'Approved',
        changelog:
          'Added PWA Share-Target capture inbox workflow, L1–L3 autonomous console controls, and daily AI call quota guard documentation.',
        affectedSections: ['Quick Capture', 'Autonomous Console', 'AI Budget Toggle'],
        deprecatedInstructions: ['Single-pass unbudgeted background AI polling removed per DEC-007.'],
        compatibilityNote: 'Compatible with App >= 2.0.0 and Schema v2.',
        sources: [
          { label: 'RIL Traceability Matrix v0.1', url: '#matrix-v01' },
          { label: 'PRISMA 2020 Statement', url: 'https://www.prisma-statement.org/' },
        ],
        sections: [
          {
            id: 'um-01',
            heading: '1. Starting Locally in Guest / Local-Only Mode',
            body: 'Research Intelligence Lab launches directly on your device without mandatory sign-in. Personal notes, six-stage drafts, tasks, bookmarks, and search logs live inside IndexedDB (slr-ril-idb), isolated from application shell caches.',
          },
          {
            id: 'um-02',
            heading: '2. AI Budget Caps & Pre-Flight Transmission Preview',
            body: 'Every Gemini-assisted synthesis, Devil’s Advocate critique, or self-reflection cycle enforces your configured daily call cap and requires approving a pre-flight payload preview. Flip the Offline / Disable AI toggle anytime to force 100% deterministic offline operation.',
          },
          {
            id: 'um-03',
            heading: '3. PWA Share Target & Multi-Tool Exchange',
            body: 'On installed Chromium or mobile PWAs, sharing a URL, DOI, or paper title opens the Quick-Capture Inbox directly inside RIL for classification into Class 2 seed literature without automatic cloud transmission.',
          },
        ],
      },
      {
        version: '2.3.0',
        publishedAt: '2026-10-12',
        verifiedAt: '2026-10-14',
        approvalStatus: 'Approved',
        changelog: 'Initial unified shell guide covering Modules 01–10 and legacy localStorage export.',
        affectedSections: ['Modules M01–M10', 'Backup'],
        deprecatedInstructions: ['Legacy primary persistence in localStorage replaced by 16-store IndexedDB.'],
        compatibilityNote: 'Historical snapshot retained for pinned project traceability.',
        sources: [{ label: 'Original User Manual v2.3', url: '#legacy-manual' }],
        sections: [
          {
            id: 'um-23-01',
            heading: '1. Legacy Workspace Storage (Superseded by IndexedDB v2)',
            body: 'Version 2.3 stored workspace state in browser localStorage under slr-ril-workspace-v1. All records automatically migrate into versioned IndexedDB on upgrade.',
          },
        ],
      },
    ],
  },
  {
    id: 'methodology-manual',
    title: 'Research Methodology Manual',
    activeVersion: '2.2.0',
    versions: [
      {
        version: '2.2.0',
        publishedAt: '2026-11-24',
        verifiedAt: '2026-11-25',
        approvalStatus: 'Approved',
        changelog:
          'Clarified strict separation of Track A (Empirical Design) vs. Track B (Review Configuration), Five-Gate Gap validation, and dual Ethics/Methodological pause gates.',
        affectedSections: ['Stage 5 Track A/B', '5-Gate Gap Validation', 'Pause Gates'],
        deprecatedInstructions: ['Never classify "few studies in geographic region X" alone as a validated analytical gap.'],
        compatibilityNote: 'Requires Canon >= 3.1.0.',
        sources: [
          { label: 'JBI Manual for Evidence Synthesis', url: 'https://jbi-global-wiki.refined.site/space/MANUAL' },
          { label: 'Cochrane Handbook', url: 'https://training.cochrane.org/handbook' },
        ],
        sections: [
          {
            id: 'mm-01',
            heading: '1. Six-Stage Conceptual Funnel Invariant',
            body: 'Stages 1–6 (Subject Area -> Research Area -> Problem Area -> Problem Identification -> Research Design / Review Configuration -> Literature Mapping) govern conceptual rigor before mass database harvesting begins.',
          },
          {
            id: 'mm-02',
            heading: '2. Protocol Locking & Non-Silent Amendments',
            body: 'Once locked, a protocol creates an immutable snapshot pinned to its active manual and methodology canon versions. External guideline updates trigger local impact alerts rather than silently altering frozen rules.',
          },
        ],
      },
      {
        version: '2.1.0',
        publishedAt: '2026-09-30',
        verifiedAt: '2026-10-01',
        approvalStatus: 'Approved',
        changelog: 'Pre-gate baseline describing six-stage conceptual progression.',
        affectedSections: ['Stages 1–6'],
        deprecatedInstructions: [],
        compatibilityNote: 'Pinned compatibility for early pilot cohorts.',
        sources: [{ label: 'JBI PCC Guidance', url: 'https://jbi.global/' }],
        sections: [
          {
            id: 'mm-21-01',
            heading: '1. Pre-Gate Funnel Summary',
            body: 'Early draft funnel prior to mandatory software download pause gates.',
          },
        ],
      },
    ],
  },
  {
    id: 'local-env-manual',
    title: 'Local Research Environment Manual',
    activeVersion: '1.9.0',
    versions: [
      {
        version: '1.9.0',
        publishedAt: '2026-11-25',
        verifiedAt: '2026-11-25',
        approvalStatus: 'Approved',
        changelog:
          'Added Zotero Local API (localhost:23119) opt-in guide, owner-gated R/Git/Quarto environment probe scripts, and strict .Renviron secret isolation.',
        affectedSections: ['Zotero Local API', 'R/Quarto/Git Check', '.Renviron Security'],
        deprecatedInstructions: ['Never paste Scopus or Web of Science API keys into browser UI forms or IndexedDB.'],
        compatibilityNote: 'R >= 4.3.0, Quarto >= 1.4, Git >= 2.40, Zotero 7 Local API.',
        sources: [
          { label: 'Zotero Local API v3 Docs', url: 'https://www.zotero.org/support/dev/web_api/v3/local_api' },
          { label: 'RO-Crate 1.3 Specification', url: 'https://www.researchobject.org/ro-crate/specification/1.3/index.html' },
        ],
        sections: [
          {
            id: 'le-01',
            heading: '1. Browser Sandbox Honesty & Local Tooling',
            body: 'Web browsers cannot silently inspect local OS binaries or write outside authorized handles. RIL uses Zotero’s explicit localhost API (when enabled by you in Zotero Preferences) plus downloadable diagnostic probe scripts you inspect and run locally.',
          },
          {
            id: 'le-02',
            heading: '2. Directory Layout (00_admin/ to 07_outputs/)',
            body: 'Where Chrome/Edge supports the File System Access API, RIL can scaffold 00_admin through 07_outputs into your chosen folder; in all other browsers, clean zip/individual downloads remain available with zero data loss.',
          },
        ],
      },
    ],
  },
  {
    id: 'troubleshooting-manual',
    title: 'Troubleshooting & Recovery Manual',
    activeVersion: '1.6.0',
    versions: [
      {
        version: '1.6.0',
        publishedAt: '2026-11-25',
        verifiedAt: '2026-11-25',
        approvalStatus: 'Approved',
        changelog:
          'Documented QuotaExceeded recovery, SHA-256 checksum rejection diagnostics, pre-migration snapshot restoration, and staged PWA update rollback.',
        affectedSections: ['Quota Recovery', 'Checksum Mismatch', 'Rollback'],
        deprecatedInstructions: [],
        compatibilityNote: 'Applies to PWA Self-Update Engine >= 2.1.0.',
        sources: [{ label: 'Storage & Privacy Architecture Governance', url: '#storage-gov' }],
        sections: [
          {
            id: 'tr-01',
            heading: '1. Clearing App Cache Without Losing Research Data',
            body: 'Use "Clear Application Cache Only" inside the Storage & Governance dashboard. It removes Service Worker precache buckets while leaving slr-ril-idb IndexedDB stores and unsynced edits completely untouched.',
          },
          {
            id: 'tr-02',
            heading: '2. Recovering from Failed Updates or Corrupted Backups',
            body: 'Before any major update or schema migration activates, RIL takes an automatic local recovery snapshot. If a staged manifest fails SHA-256 verification, activation aborts automatically and the previous working version stays active.',
          },
        ],
      },
    ],
  },
  {
    id: 'methodological-canon',
    title: 'Methodological Canon (Standards Registry)',
    activeVersion: '3.1.0',
    versions: [
      {
        version: '3.1.0',
        publishedAt: '2026-11-25',
        verifiedAt: '2026-11-25',
        approvalStatus: 'Approved',
        changelog:
          'Updated OSF transition guidance (SRC-19/20/21): frozen archival protocols target OSF Registrations exclusively; added RO-Crate 1.3 & FAIR4RS alignment rules.',
        affectedSections: ['OSF Registrations', 'PRISMA 2020', 'FAIR4RS'],
        deprecatedInstructions: ['Do not configure OSF Projects as mutable central project storage ahead of 2026–2027 read-only transition.'],
        compatibilityNote: 'Canonical baseline pinned by all new locked studies.',
        sources: [
          { label: 'OSF Projects Transition Notice', url: 'https://help.osf.io/article/727-osf-projects-transition' },
          { label: 'FAIR4RS Principles', url: 'https://www.nature.com/articles/s41597-022-01710-x' },
        ],
        sections: [
          {
            id: 'mc-01',
            heading: '1. Canonical Reporting & Archival Standards',
            body: 'Combines PRISMA 2020 flow transparency, Cochrane/JBI/Campbell methodological rigor, UNESCO/NIST AI disclosure accountability, RO-Crate 1.3 packaging, and FAIR4RS self-assessment readiness.',
          },
        ],
      },
    ],
  },
  {
    id: 'software-api-docs',
    title: 'Software, Connector & API Documentation',
    activeVersion: '2.0.0',
    versions: [
      {
        version: '2.0.0',
        publishedAt: '2026-11-25',
        verifiedAt: '2026-11-25',
        approvalStatus: 'Approved',
        changelog:
          'Added OpenAlex, Crossref, DOAJ, PubMed rate-limited adapter specs, BibTeX/RIS/CSL-JSON/RO-Crate schemas, and Phase 3–6 staged REST/MCP extension contracts.',
        affectedSections: ['Scholarly Adapters', 'CSL-JSON / BibTeX / RIS', 'Staged REST/MCP'],
        deprecatedInstructions: [],
        compatibilityNote: 'Matches Integration Layer RIL-CORE-INT-001.',
        sources: [
          { label: 'OpenAlex API Docs', url: 'https://docs.openalex.org/' },
          { label: 'Crossref REST API', url: 'https://api.crossref.org/' },
        ],
        sections: [
          {
            id: 'sa-01',
            heading: '1. Verified External Completion Rule',
            body: 'Exporting a CSV/RIS batch to Rayyan or ASReview logs delivery state as "requested" until screened decisions are imported back into RIL and reconciled ("confirmed_completed").',
          },
        ],
      },
    ],
  },
];

export const INITIAL_THOUGHT_EVOLUTION: ThoughtEvolutionRecord[] = [
  {
    id: 'te-init-1',
    topic: 'HYP-STORAGE-01 · Local-First IndexedDB Persistence',
    currentVersion: 1,
    currentPosition:
      'Adopt a lightweight 28-store IndexedDB workspace first with explicit backup previews, keeping optional cloud sync disabled until local QA passes.',
    epistemicType: 'Verified Fact',
    history: [
      {
        version: 1,
        position:
          'Adopt a lightweight 28-store IndexedDB workspace first with explicit backup previews, keeping optional cloud sync disabled until local QA passes.',
        reasonForRevision:
          'Traceability Matrix DEC-002/011 & Risk RISK-004: localStorage hits ~5MB caps and lacks indexed queries; unconfigured cloud creates billing & privacy risks.',
        timestamp: Date.now() - 86400000 * 3,
      },
    ],
  },
  {
    id: 'te-init-2',
    topic: 'HYP-OSF-02 · OSF Registrations vs OSF Projects',
    currentVersion: 2,
    currentPosition:
      'Target OSF Registrations strictly for frozen preregistered protocol snapshots and rely on GitHub + Zenodo for mutable code/manual versioning and persistent DOIs.',
    epistemicType: 'Verified Fact',
    history: [
      {
        version: 1,
        position: 'Use OSF Projects as central mutable project collaboration storage.',
        reasonForRevision: 'Initial architectural assumption before OSF transition notice.',
        timestamp: Date.now() - 86400000 * 4,
      },
      {
        version: 2,
        position:
          'Target OSF Registrations strictly for frozen preregistered protocol snapshots and rely on GitHub + Zenodo for mutable code/manual versioning and persistent DOIs.',
        reasonForRevision:
          'SRC-19 / SRC-21: OSF Projects phases out new projects Nov 2026 and becomes read-only Feb 2027, whereas OSF Registrations continues uninterrupted.',
        timestamp: Date.now() - 86400000 * 2,
      },
    ],
  },
  {
    id: 'te-init-3',
    topic: 'HYP-IMPACT-03 · Protocol-Aware Change Impact Assessment',
    currentVersion: 1,
    currentPosition:
      'Test whether client-side dependency pinning + impact notifications reduce undisclosed methodological drift without leaking private project graphs.',
    epistemicType: 'Working Hypothesis',
    history: [
      {
        version: 1,
        position:
          'Test whether client-side dependency pinning + impact notifications reduce undisclosed methodological drift without leaking private project graphs.',
        reasonForRevision:
          'Matrix RND-004 & DEC-008: Flagged for comparative empirical evaluation in Module 10 rather than claiming unvalidated product novelty.',
        timestamp: Date.now() - 86400000,
      },
    ],
  },
];

export const INITIAL_CONNECTORS: ConnectorDescriptor[] = [
  {
    id: 'openalex',
    name: 'OpenAlex',
    category: 'Literature & Discovery',
    mode: 'Live API',
    capabilities: ['Connect', 'Import', 'Orchestrate'],
    authMethod: 'Public REST API (politeness header supported, no secret required)',
    formats: ['JSON', 'CSL-JSON', 'BibTeX', 'CSV'],
    syncSupport: 'Query-logged pull import (provenance stored locally)',
    privacyImpact: 'Sends only explicit search query string; never sends workspace notes or PDFs.',
    costNote: 'Free open scholarly index within polite rate limits.',
    enabled: true,
    lastSuccessfulAt: null,
  },
  {
    id: 'crossref',
    name: 'Crossref',
    category: 'Literature & Discovery',
    mode: 'Live API',
    capabilities: ['Connect', 'Import'],
    authMethod: 'Public REST Metadata API',
    formats: ['JSON', 'CSL-JSON', 'BibTeX'],
    syncSupport: 'Pull metadata & DOI verification',
    privacyImpact: 'Transmits only DOI or bibliographic query string on user click.',
    costNote: 'Free public metadata endpoint.',
    enabled: true,
    lastSuccessfulAt: null,
  },
  {
    id: 'doaj',
    name: 'DOAJ',
    category: 'Literature & Discovery',
    mode: 'Live API',
    capabilities: ['Connect', 'Import'],
    authMethod: 'Public REST API v3',
    formats: ['JSON', 'CSL-JSON', 'BibTeX'],
    syncSupport: 'Open-access journal article pull import',
    privacyImpact: 'Transmits only user search terms.',
    costNote: 'Free open-access API.',
    enabled: true,
    lastSuccessfulAt: null,
  },
  {
    id: 'pubmed',
    name: 'PubMed (NCBI E-Utilities)',
    category: 'Literature & Discovery',
    mode: 'Live API',
    capabilities: ['Connect', 'Import'],
    authMethod: 'Public NCBI E-Utilities REST',
    formats: ['JSON', 'RIS', 'CSV'],
    syncSupport: 'Pull search & summary retrieval',
    privacyImpact: 'Transmits only explicit query string on user request.',
    costNote: 'Free (3 req/s rate limit honored server-side).',
    enabled: true,
    lastSuccessfulAt: null,
  },
  {
    id: 'zotero-local',
    name: 'Zotero Local API',
    category: 'Reference Management',
    mode: 'Local API',
    capabilities: ['Connect', 'Import', 'Export'],
    authMethod: 'Localhost HTTP (127.0.0.1:23119) enabled in desktop Zotero Preferences',
    formats: ['CSL-JSON', 'BibTeX', 'RIS'],
    syncSupport: 'Offline-capable local metadata read + BibTeX/RIS exchange (never auto-uploads library)',
    privacyImpact: 'Zero network traffic leaves your computer.',
    costNote: 'Free open-source local software.',
    enabled: true,
    lastSuccessfulAt: null,
  },
  {
    id: 'rayyan-asreview',
    name: 'Rayyan & ASReview Handoff',
    category: 'Screening',
    mode: 'File Handoff',
    capabilities: ['Import', 'Export', 'Orchestrate'],
    authMethod: 'Standardized CSV / RIS round-trip screening packets',
    formats: ['CSV', 'RIS'],
    syncSupport: 'Reconciles screening decisions on re-import (tracks Sent vs Confirmed Completed)',
    privacyImpact: '100% local file export/import under researcher control.',
    costNote: 'Free file handoff; Rayyan/ASReview own terms apply externally.',
    enabled: true,
    lastSuccessfulAt: null,
  },
  {
    id: 'r-quarto-git',
    name: 'R, Quarto & Git Reproducible Pipeline',
    category: 'Analysis',
    mode: 'File Handoff',
    capabilities: ['Export', 'Orchestrate'],
    authMethod: 'Pause-gated .sh / .ps1 / .R scripts + .Renviron.template + owner-run probe JSON',
    formats: ['R', 'Bash', 'PowerShell', 'JSON', 'Quarto'],
    syncSupport: 'Imports environment probe reports back into Local Device Manager',
    privacyImpact: 'Browser never accesses OS shell silently; institutional API keys stay in local .Renviron.',
    costNote: 'Free open-source local software.',
    enabled: true,
    lastSuccessfulAt: null,
  },
  {
    id: 'zenodo-osf-rocrate',
    name: 'RO-Crate 1.3, Zenodo & OSF Registrations',
    category: 'Repositories & Archives',
    mode: 'File Handoff',
    capabilities: ['Export'],
    authMethod: 'Standards-compliant release bundle + manual deposit/DOI recording',
    formats: ['RO-Crate 1.3 (JSON-LD)', 'CITATION.cff', '.zenodo.json', 'OSF Snapshot JSON'],
    syncSupport: 'Immutable release & registration prep (no OSF Projects mutable storage dependency)',
    privacyImpact: 'Blocks Class 3 restricted data unless explicitly acknowledged.',
    costNote: 'Free open repositories within platform limits.',
    enabled: true,
    lastSuccessfulAt: null,
  },
  {
    id: 'gemini-server',
    name: 'Gemini AI Orchestrator (Provider-Neutral Interface)',
    category: 'AI & Extensibility',
    mode: 'Live API',
    capabilities: ['Connect', 'Orchestrate', 'Extend'],
    authMethod: 'Server-side GEMINI_API_KEY + Daily Call Limit + Pre-Flight Consent Preview',
    formats: ['Structured JSON', 'Markdown', 'Trace Logs'],
    syncSupport: 'Consent-gated execution log recorded locally',
    privacyImpact: 'Only explicitly previewed & approved text leaves device; instant offline disable toggle.',
    costNote: 'Free/paid tier depends on server secret; daily quota prevents runaway spend.',
    enabled: true,
    lastSuccessfulAt: null,
  },
  {
    id: 'rest-mcp-extension',
    name: 'Authenticated REST API, Webhooks & MCP Server',
    category: 'AI & Extensibility',
    mode: 'Planned (Phase 3–6)',
    capabilities: ['Connect', 'Orchestrate', 'Extend'],
    authMethod: 'Documented Phase 3–4 contract (Not Active in Release 1)',
    formats: ['OpenAPI JSON', 'MCP JSON-RPC', 'Webhooks'],
    syncSupport: 'Scheduled after Phase 1–2 stabilization & security threat modeling',
    privacyImpact: 'Requires scoped bearer tokens and explicit per-tool permissions.',
    costNote: 'Zero cost until deployed.',
    enabled: false,
    lastSuccessfulAt: null,
  },
  {
    id: 'writing-docs-overleaf',
    name: 'Google Docs, Word & Overleaf Sync Adapters',
    category: 'Writing & Publishing',
    mode: 'Planned (Phase 3–6)',
    capabilities: ['Export', 'Synchronise'],
    authMethod: 'Future OAuth / cloud adapters (use BibTeX, CSL-JSON & Markdown export today)',
    formats: ['BibTeX (Active Export)', 'CSL-JSON (Active)', 'Markdown (Active)'],
    syncSupport: 'Direct live cloud editing deferred; portable file export active now',
    privacyImpact: 'No background cloud document access in Release 1.',
    costNote: 'Requires future OAuth verification.',
    enabled: false,
    lastSuccessfulAt: null,
  },
];

export const INITIAL_LOCAL_TOOLS: LocalToolCheckRecord[] = [
  {
    id: 'tool-r',
    toolName: 'R',
    detectedVersion: 'Not checked (run local probe)',
    recommendedVersion: '>= 4.3.0',
    status: 'restricted-by-browser',
    lastCheckedAt: null,
    verificationMethod: 'Browser sandbox cannot inspect OS binaries directly; import local probe JSON',
    ownerApprovedForScript: false,
  },
  {
    id: 'tool-r-pkgs',
    toolName: 'R Packages (openalexR/revtools/bibliometrix/metafor)',
    detectedVersion: 'Not checked (run local probe)',
    recommendedVersion: 'CRAN latest verified',
    status: 'restricted-by-browser',
    lastCheckedAt: null,
    verificationMethod: 'Verify via owner-approved check_ril_env.R output import',
    ownerApprovedForScript: false,
  },
  {
    id: 'tool-git',
    toolName: 'Git',
    detectedVersion: 'Not checked (run local probe)',
    recommendedVersion: '>= 2.40.0',
    status: 'restricted-by-browser',
    lastCheckedAt: null,
    verificationMethod: 'Verify via owner-approved probe script output import',
    ownerApprovedForScript: false,
  },
  {
    id: 'tool-quarto',
    toolName: 'Quarto',
    detectedVersion: 'Not checked (run local probe)',
    recommendedVersion: '>= 1.4.0',
    status: 'restricted-by-browser',
    lastCheckedAt: null,
    verificationMethod: 'Verify via owner-approved probe script output import',
    ownerApprovedForScript: false,
  },
  {
    id: 'tool-zotero',
    toolName: 'Zotero Local API',
    detectedVersion: 'Not connected',
    recommendedVersion: 'Zotero 7 Local API (127.0.0.1:23119)',
    status: 'not-checked',
    lastCheckedAt: null,
    verificationMethod: 'Direct opt-in browser check to http://localhost:23119/api/',
    ownerApprovedForScript: false,
  },
];

export const FAIR4RS_CHECKLIST = [
  {
    id: 'F1',
    principle: 'F1 · Persistent Identifier & Versioned Metadata',
    criteria: 'Software release includes versioned CITATION.cff, Zenodo DOI prep metadata, and RO-Crate 1.3 identifiers.',
    currentState: 'Ready for Manual Deposit (DOI assigned upon Zenodo release)',
  },
  {
    id: 'A1',
    principle: 'A1 · Open Retrieval via Standard Protocols',
    criteria: 'Installable PWA and source repository accessible via HTTPS and public Git without proprietary lock-in.',
    currentState: 'Implemented via Vite PWA + GitHub Repo Workflows',
  },
  {
    id: 'I1',
    principle: 'I1 · Community Data & Metadata Interchange Standards',
    criteria: 'Exports BibTeX, RIS, CSL-JSON, CSV, Markdown, and RO-Crate 1.3 JSON-LD using community schemas.',
    currentState: 'Implemented in Export Engine',
  },
  {
    id: 'R1',
    principle: 'R1 · Clear Licensing & Provenance History',
    criteria: 'Includes explicit open-source license metadata, changelog, Living Manuals, and SHA-256 verification manifests.',
    currentState: 'Self-Assessed Readiness Only (Not External Certification)',
  },
];
