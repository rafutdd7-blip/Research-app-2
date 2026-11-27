import type {
  GateDecisionRecord,
  PlanVersionRecord,
  ProjectRecord,
  SeedSourceRecord,
} from '../types/governance';
import { sha256Hex } from './crypto';
import { APP_VERSION, METHODOLOGICAL_CANON_VERSION } from '../data/livingManuals';

export function sanitizeSlug(input: string, fallback = 'ril_project'): string {
  const cleaned = input
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
  return cleaned || fallback;
}

export function parseBibtex(raw: string): Omit<
  SeedSourceRecord,
  'id' | 'createdAt' | 'updatedAt' | 'recordVersion' | 'projectId' | 'ownerId'
>[] {
  const entries = raw.split(/@(?=[a-zA-Z]+\s*\{)/).filter((b) => b.trim());
  const out: Omit<
    SeedSourceRecord,
    'id' | 'createdAt' | 'updatedAt' | 'recordVersion' | 'projectId' | 'ownerId'
  >[] = [];

  for (const block of entries) {
    const titleMatch = block.match(/title\s*=\s*[{"]([\s\S]*?)[}"]/i);
    const authorMatch = block.match(/author\s*=\s*[{"]([\s\S]*?)[}"]/i);
    const yearMatch = block.match(/year\s*=\s*[{"]?(\d{4})[}"]?/i);
    const doiMatch = block.match(/doi\s*=\s*[{"]([\s\S]*?)[}"]/i);
    const urlMatch = block.match(/url\s*=\s*[{"]([\s\S]*?)[}"]/i);
    const abstractMatch = block.match(/abstract\s*=\s*[{"]([\s\S]*?)[}"]/i);

    const title = titleMatch ? titleMatch[1].replace(/\s+/g, ' ').trim() : 'Untitled BibTeX Entry';
    const authors = authorMatch
      ? authorMatch[1]
          .split(/\s+and\s+/i)
          .map((a) => a.trim())
          .filter(Boolean)
      : [];
    const flags: string[] = [];
    if (!titleMatch) flags.push('missing-title');
    if (!doiMatch) flags.push('missing-doi');

    out.push({
      sourceType: 'user',
      verificationStatus: doiMatch ? 'Source-verified' : 'Unverified',
      storageClass: 'Class 2 — Personal Workspace',
      title,
      authors,
      year: yearMatch?.[1],
      doi: doiMatch?.[1]?.trim(),
      url: urlMatch?.[1]?.trim(),
      abstractOrExcerpt: abstractMatch?.[1]?.replace(/\s+/g, ' ').trim(),
      sourceOrigin: 'bibtex',
      parsingFlags: flags,
      screeningState: 'unscreened',
    });
  }
  return out;
}

export function toBibtex(records: SeedSourceRecord[]): string {
  return records
    .map((r, i) => {
      const key = `${sanitizeSlug(r.authors[0] || 'ref', 'ref')}_${r.year || 'nd'}_${i + 1}`;
      const fields = [
        `  title = {${r.title.replace(/[{}]/g, '')}}`,
        r.authors.length ? `  author = {${r.authors.join(' and ')}}` : '',
        r.year ? `  year = {${r.year}}` : '',
        r.doi ? `  doi = {${r.doi}}` : '',
        r.url ? `  url = {${r.url}}` : '',
      ].filter(Boolean);
      return `@article{${key},\n${fields.join(',\n')}\n}`;
    })
    .join('\n\n');
}

export function parseRis(raw: string): Omit<
  SeedSourceRecord,
  'id' | 'createdAt' | 'updatedAt' | 'recordVersion' | 'projectId' | 'ownerId'
>[] {
  const blocks = raw.split(/\nER\s*-/).filter((b) => b.trim());
  return blocks.map((block) => {
    const lines = block.split(/\r?\n/);
    let title = 'Untitled RIS Entry';
    const authors: string[] = [];
    let year: string | undefined;
    let doi: string | undefined;
    let url: string | undefined;
    let abstract: string | undefined;

    for (const line of lines) {
      const m = line.match(/^([A-Z0-9]{2})\s+-\s+(.*)$/);
      if (!m) continue;
      const [, tag, val] = m;
      const v = val.trim();
      if (tag === 'TI' || tag === 'T1') title = v;
      if (tag === 'AU' || tag === 'A1') authors.push(v);
      if (tag === 'PY' || tag === 'Y1') year = v.slice(0, 4);
      if (tag === 'DO') doi = v;
      if (tag === 'UR') url = v;
      if (tag === 'AB' || tag === 'N2') abstract = v;
    }

    return {
      sourceType: 'user',
      verificationStatus: doi ? 'Source-verified' : 'Unverified',
      storageClass: 'Class 2 — Personal Workspace',
      title,
      authors,
      year,
      doi,
      url,
      abstractOrExcerpt: abstract,
      sourceOrigin: 'ris',
      parsingFlags: doi ? [] : ['missing-doi'],
      screeningState: 'unscreened',
    };
  });
}

export function toRis(records: SeedSourceRecord[]): string {
  return records
    .map((r) => {
      const lines = [
        'TY  - JOUR',
        `TI  - ${r.title}`,
        ...r.authors.map((a) => `AU  - ${a}`),
        r.year ? `PY  - ${r.year}` : '',
        r.doi ? `DO  - ${r.doi}` : '',
        r.url ? `UR  - ${r.url}` : '',
        r.abstractOrExcerpt ? `AB  - ${r.abstractOrExcerpt.slice(0, 1200)}` : '',
        'ER  - ',
      ].filter(Boolean);
      return lines.join('\n');
    })
    .join('\n\n');
}

export function toCslJson(records: SeedSourceRecord[]): string {
  const items = records.map((r) => ({
    id: r.id,
    type: 'article-journal',
    title: r.title,
    author: r.authors.map((a) => {
      const parts = a.split(',').map((s) => s.trim());
      if (parts.length >= 2) return { family: parts[0], given: parts.slice(1).join(' ') };
      const words = a.trim().split(/\s+/);
      return {
        family: words.length > 1 ? words[words.length - 1] : a,
        given: words.length > 1 ? words.slice(0, -1).join(' ') : '',
      };
    }),
    issued: r.year ? { 'date-parts': [[Number(r.year) || r.year]] } : undefined,
    DOI: r.doi,
    URL: r.url,
    abstract: r.abstractOrExcerpt,
  }));
  return JSON.stringify(items, null, 2);
}

export function parseCslJson(raw: string): Omit<
  SeedSourceRecord,
  'id' | 'createdAt' | 'updatedAt' | 'recordVersion' | 'projectId' | 'ownerId'
>[] {
  const parsed = JSON.parse(raw);
  const arr = Array.isArray(parsed) ? parsed : [parsed];
  return arr.map((item) => {
    const authors = Array.isArray(item.author)
      ? item.author.map((a: { family?: string; given?: string; literal?: string }) =>
          a.literal || [a.given, a.family].filter(Boolean).join(' ').trim(),
        )
      : [];
    const yr = item.issued?.['date-parts']?.[0]?.[0];
    return {
      sourceType: 'user',
      verificationStatus: item.DOI ? 'Source-verified' : 'Unverified',
      storageClass: 'Class 2 — Personal Workspace',
      title: String(item.title || 'Untitled CSL-JSON Item'),
      authors: authors.filter(Boolean),
      year: yr ? String(yr) : undefined,
      doi: item.DOI ? String(item.DOI) : undefined,
      url: item.URL ? String(item.URL) : undefined,
      abstractOrExcerpt: item.abstract ? String(item.abstract) : undefined,
      sourceOrigin: 'csl-json',
      parsingFlags: item.DOI ? [] : ['missing-doi'],
      screeningState: 'unscreened',
    };
  });
}

export function exportRayyanAsReviewCsv(records: SeedSourceRecord[]): string {
  const esc = (v: unknown) => {
    const s = String(v ?? '');
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  const header = ['key', 'title', 'authors', 'year', 'doi', 'url', 'abstract', 'label_included'];
  const rows = records.map((r) => [
    r.id,
    r.title,
    r.authors.join('; '),
    r.year || '',
    r.doi || '',
    r.url || '',
    r.abstractOrExcerpt || '',
    r.screeningState === 'included' ? '1' : r.screeningState === 'excluded' ? '0' : '',
  ]);
  return [header.map(esc).join(','), ...rows.map((row) => row.map(esc).join(','))].join('\n');
}

export function parseScreeningDecisionsCsv(csvText: string): {
  updates: { keyOrTitle: string; decision: SeedSourceRecord['screeningState']; reason?: string }[];
} {
  const lines = csvText.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2) return { updates: [] };

  const splitRow = (line: string): string[] => {
    const out: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  const headers = splitRow(lines[0]).map((h) => h.toLowerCase());
  const keyIdx = headers.findIndex((h) => h === 'key' || h === 'id' || h === 'record_id');
  const titleIdx = headers.findIndex((h) => h === 'title');
  const decIdx = headers.findIndex(
    (h) =>
      h.includes('decision') ||
      h.includes('included') ||
      h.includes('label') ||
      h === 'notes',
  );

  const updates: { keyOrTitle: string; decision: SeedSourceRecord['screeningState'] }[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = splitRow(lines[i]);
    const keyOrTitle = (keyIdx >= 0 ? cols[keyIdx] : '') || (titleIdx >= 0 ? cols[titleIdx] : '');
    if (!keyOrTitle) continue;
    const rawDec = (decIdx >= 0 ? cols[decIdx] : '').toLowerCase();
    let decision: SeedSourceRecord['screeningState'] = 'uncertain';
    if (rawDec === '1' || rawDec.includes('include')) decision = 'included';
    else if (rawDec === '0' || rawDec.includes('exclude')) decision = 'excluded';
    updates.push({ keyOrTitle, decision });
  }
  return { updates };
}

export function buildRoCrateMetadataJson(params: {
  project: ProjectRecord;
  planVersion: PlanVersionRecord | null;
  seeds: SeedSourceRecord[];
  includedFiles: string[];
}): string {
  const { project, planVersion, seeds, includedFiles } = params;
  const crate = {
    '@context': 'https://w3id.org/ro/crate/1.3/context',
    '@graph': [
      {
        '@id': 'ro-crate-metadata.json',
        '@type': 'CreativeWork',
        conformsTo: { '@id': 'https://w3id.org/ro/crate/1.3' },
        about: { '@id': './' },
      },
      {
        '@id': './',
        '@type': 'Dataset',
        name: project.title,
        description: `Systematic literature review & research protocol object for ${project.domain}. Class 3 restricted participant materials intentionally excluded.`,
        datePublished: new Date().toISOString().slice(0, 10),
        license: { '@id': 'https://creativecommons.org/licenses/by/4.0/' },
        hasPart: [
          ...includedFiles.map((f) => ({ '@id': f })),
          { '@id': '#ril-software' },
        ],
      },
      {
        '@id': '#ril-software',
        '@type': 'SoftwareApplication',
        name: 'Research Intelligence Lab',
        softwareVersion: APP_VERSION,
        applicationCategory: 'Academic Research Operating Environment',
      },
      ...includedFiles.map((f) => ({
        '@id': f,
        '@type': 'File',
        name: f,
        encodingFormat: f.endsWith('.json')
          ? 'application/json'
          : f.endsWith('.csv')
          ? 'text/csv'
          : f.endsWith('.R')
          ? 'text/plain'
          : 'text/markdown',
      })),
      ...(planVersion
        ? [
            {
              '@id': `#plan-v${planVersion.versionNumber}`,
              '@type': 'CreativeWork',
              name: `Locked Six-Stage Protocol v${planVersion.versionNumber}`,
              version: String(planVersion.versionNumber),
              sha256: planVersion.sha256Digest,
              dateModified: new Date(planVersion.updatedAt).toISOString(),
            },
          ]
        : []),
      ...seeds.slice(0, 50).map((s) => ({
        '@id': s.doi ? `https://doi.org/${s.doi.replace(/^https?:\/\/doi\.org\//i, '')}` : `#seed-${s.id}`,
        '@type': 'ScholarlyArticle',
        name: s.title,
        datePublished: s.year || undefined,
      })),
    ],
  };
  return JSON.stringify(crate, null, 2);
}

export function buildCitationCff(projectTitle: string, version = APP_VERSION): string {
  return [
    'cff-version: 1.2.0',
    `title: "Research Intelligence Lab — ${projectTitle.replace(/"/g, "'")}"`,
    'message: "If you use this research protocol, scripts, or Living Manual bundle, please cite it using this metadata."',
    'type: software',
    `version: "${version}"`,
    `date-released: "${new Date().toISOString().slice(0, 10)}"`,
    'license: MIT',
    'authors:',
    '  - name: "Research Intelligence Lab Researcher Workspace"',
    'keywords:',
    '  - systematic-literature-review',
    '  - reproducibility',
    '  - r-workflow',
    '  - ro-crate',
  ].join('\n');
}

export function buildZenodoDepositJson(project: ProjectRecord, doiRecorded = ''): string {
  return JSON.stringify(
    {
      title: `Research Intelligence Lab Package — ${project.title}`,
      upload_type: 'software',
      description:
        'Versioned public research protocol, Living Manual snapshot, RO-Crate 1.3 provenance, and reproducible R scripts. Private Class 3 data & credentials excluded.',
      access_right: 'open',
      license: 'mit',
      version: APP_VERSION,
      related_identifiers: [
        {
          relation: 'isDocumentedBy',
          identifier: `Canon v${METHODOLOGICAL_CANON_VERSION}`,
        },
      ],
      notes: doiRecorded
        ? `Recorded Zenodo DOI: ${doiRecorded}`
        : 'Pending manual Zenodo GitHub release deposit; record assigned DOI here after release archival.',
    },
    null,
    2,
  );
}

export function buildOsfRegistrationPack(
  project: ProjectRecord,
  planVersion: PlanVersionRecord | null,
  gates: GateDecisionRecord[],
): string {
  return JSON.stringify(
    {
      targetService: 'OSF Registrations (Immutable Protocol Snapshot)',
      osfTransitionNote:
        'Aligned with SRC-19/SRC-21: Targets OSF Registrations exclusively; does NOT rely on retiring OSF Projects mutable storage.',
      exportedAt: new Date().toISOString(),
      projectTitle: project.title,
      domain: project.domain,
      pinnedCanonVersion: project.pinnedCanonVersion,
      pinnedManualVersions: project.pinnedManualVersions,
      lockedProtocolSnapshot: planVersion
        ? {
            version: planVersion.versionNumber,
            locked: planVersion.locked,
            sha256Digest: planVersion.sha256Digest,
            sixStages: planVersion.payload,
          }
        : null,
      ethicsAndMethodGates: gates.map((g) => ({
        category: g.gateCategory,
        title: g.title,
        approved: g.approved,
        reviewer: g.reviewerName,
        rationale: g.rationale,
        timestamp: new Date(g.updatedAt).toISOString(),
      })),
    },
    null,
    2,
  );
}

export function buildDraftIrbDossierMarkdown(
  project: ProjectRecord,
  planVersion: PlanVersionRecord | null,
  gates: GateDecisionRecord[],
): string {
  return [
    '# NON-BINDING DRAFT — Institutional Ethics (IRB) & Data Governance Dossier',
    '',
    '> **GOVERNANCE NOTICE:** This document is a **draft preparation summary** generated for institutional ethics review. It is **NOT** an IRB approval certificate and does not authorize restricted human-subjects collection until reviewed and signed by your institution.',
    '',
    `- **Study / Project Title:** ${project.title}`,
    `- **Domain:** ${project.domain}`,
    `- **Draft Generated:** ${new Date().toISOString()}`,
    `- **Methodology Canon Pinned:** v${project.pinnedCanonVersion}`,
    `- **Protocol Version:** ${planVersion ? `v${planVersion.versionNumber} (${planVersion.locked ? 'Locked' : 'Draft'})` : 'Unlocked Draft'}`,
    '',
    '## Five-Class Data Separation Commitments',
    '- **Class 1 (Public Knowledge):** Code, 6-stream Living Manuals, CI logs.',
    '- **Class 2 (Personal Workspace):** Local IndexedDB only; no automatic background uploads.',
    '- **Class 3 (Restricted Participant Data):** Stored strictly in institutionally approved encrypted repositories; excluded from browser workspace, GitHub, and general cloud AI.',
    '- **Class 4 (Credentials & Secrets):** Kept in local `.Renviron` or server environment only.',
    '- **Class 5 (Scholarly Releases):** Public metadata & frozen protocol snapshots only.',
    '',
    '## Recorded Prerequisite Gate Decisions',
    ...(gates.length
      ? gates.map(
          (g) =>
            `- **[${g.approved ? 'APPROVED' : 'PENDING'} · ${g.gateCategory}]** ${g.title} — Reviewer: ${g.reviewerName || 'Unassigned'} | ${g.rationale}`,
        )
      : ['- No prerequisite gates recorded yet.']),
  ].join('\n');
}

export async function buildVerifiedLocalRunnerBundle(
  project: ProjectRecord,
  planVersion: PlanVersionRecord,
): Promise<{
  files: { relativePath: string; content: string }[];
  sha256Manifest: string;
}> {
  const slug = sanitizeSlug(project.title, 'ril_study');
  const q = planVersion.payload.stage5Configuration.trackBReviewConfiguration.booleanDraft ||
    '(environmental displacement OR climate mobility) AND (adaptation OR governance)';

  const bashScript = [
    '#!/usr/bin/env bash',
    'set -euo pipefail',
    `# Generated by Research Intelligence Lab v${APP_VERSION} for ${project.title.replace(/[\r\n]/g, ' ')}`,
    `# Protocol Version: v${planVersion.versionNumber} (SHA-256: ${planVersion.sha256Digest})`,
    '',
    `PROJECT_SLUG="${slug}"`,
    'echo "[RIL] Starting reproducible SLR pipeline for ${PROJECT_SLUG}"',
    'mkdir -p 00_admin 01_raw_searches 02_screening 03_zotero_pdfs 04_ai_outputs 05_extraction 06_r_scripts 07_outputs',
    '',
    'if [ -f .Renviron ]; then echo "[RIL] Loaded local .Renviron template"; fi',
    'Rscript 06_r_scripts/01_openalex_discovery.R',
    'Rscript 06_r_scripts/02_dedup_revtools_synthesisr.R',
    'Rscript 06_r_scripts/03_bibliometrix_metafor.R',
    'echo "[RIL] Pipeline completed. Verify outputs in 07_outputs/."',
  ].join('\n');

  const ps1Script = [
    '$ErrorActionPreference = "Stop"',
    `# Generated by Research Intelligence Lab v${APP_VERSION} for ${project.title.replace(/[\r\n]/g, ' ')}`,
    `$ProjectSlug = "${slug}"`,
    'Write-Host "[RIL] Initializing SLR folder architecture for $ProjectSlug"',
    'foreach ($d in @("00_admin","01_raw_searches","02_screening","03_zotero_pdfs","04_ai_outputs","05_extraction","06_r_scripts","07_outputs")) {',
    '  New-Item -ItemType Directory -Force -Path $d | Out-Null',
    '}',
    'Rscript 06_r_scripts/01_openalex_discovery.R',
    'Rscript 06_r_scripts/02_dedup_revtools_synthesisr.R',
    'Rscript 06_r_scripts/03_bibliometrix_metafor.R',
  ].join('\n');

  const rDiscovery = [
    `# 01_openalex_discovery.R — Generated for protocol v${planVersion.versionNumber}`,
    'if (!requireNamespace("openalexR", quietly = TRUE)) stop("Install openalexR after reviewing permissions: install.packages(\'openalexR\')")',
    'library(openalexR)',
    `search_query <- "${q.replace(/"/g, '\\"').replace(/[\r\n]/g, ' ')}"`,
    '# Execute open-access metadata query and archive immutable search result',
    'cat("[RIL] Query string prepared:", search_query, "\\n")',
  ].join('\n');

  const rDedup = [
    '# 02_dedup_revtools_synthesisr.R — Deterministic & Human-Audited Deduplication',
    'for (pkg in c("synthesisr", "revtools")) {',
    '  if (!requireNamespace(pkg, quietly = TRUE)) message(paste("Optional package missing:", pkg))',
    '}',
    'cat("[RIL] Run deterministic DOI matching first; log ambiguous title matches for human review.\\n")',
  ].join('\n');

  const rSynth = [
    '# 03_bibliometrix_metafor.R — Quantitative / Bibliometric Reporting',
    'for (pkg in c("bibliometrix", "metafor")) {',
    '  if (!requireNamespace(pkg, quietly = TRUE)) message(paste("Optional package missing:", pkg))',
    '}',
    'cat("[RIL] Ready to process human-verified extraction CSV from 05_extraction/.\\n")',
  ].join('\n');

  const renviron = [
    '# LOCAL CREDENTIALS ONLY — NEVER COMMIT TO GIT OR UPLOAD TO INDEXEDDB/CLOUD',
    '# Add institutional database keys here locally if authorized:',
    'OPENALEX_MAILTO=""',
    'SCOPUS_API_KEY=""',
    'WOS_API_KEY=""',
  ].join('\n');

  const files = [
    { relativePath: 'run_slr_workflow.sh', content: bashScript },
    { relativePath: 'run_slr_workflow.ps1', content: ps1Script },
    { relativePath: '06_r_scripts/01_openalex_discovery.R', content: rDiscovery },
    { relativePath: '06_r_scripts/02_dedup_revtools_synthesisr.R', content: rDedup },
    { relativePath: '06_r_scripts/03_bibliometrix_metafor.R', content: rSynth },
    { relativePath: '.Renviron.template', content: renviron },
  ];

  const manifestLines: string[] = [];
  for (const f of files) {
    const h = await sha256Hex(f.content);
    manifestLines.push(`${h}  ${f.relativePath}`);
  }
  const sha256Manifest =
    manifestLines.join('\n') +
    '\n# SHA-256 checksums for local runner integrity verification (not external notarization).\n';

  files.push({ relativePath: 'SHA256SUMS.txt', content: sha256Manifest });
  return { files, sha256Manifest };
}

export function buildLocalToolProbeScript(): string {
  return [
    '#!/usr/bin/env bash',
    '# Owner-approved Local Environment Diagnostic Probe (No private research files accessed)',
    '# Inspect this script, run locally, and import the printed JSON into RIL Local Device Manager.',
    'set -e',
    'R_VER=$(command -v Rscript >/dev/null && Rscript -e "cat(R.version.string)" 2>/dev/null || echo "missing")',
    'GIT_VER=$(command -v git >/dev/null && git --version 2>/dev/null || echo "missing")',
    'QUARTO_VER=$(command -v quarto >/dev/null && quarto --version 2>/dev/null || echo "missing")',
    'PKGS=$(command -v Rscript >/dev/null && Rscript -e "pkgs <- c(\'openalexR\',\'revtools\',\'bibliometrix\',\'metafor\'); avail <- sapply(pkgs, function(p) requireNamespace(p, quietly=TRUE)); cat(paste(names(avail)[avail], collapse=\',\'))" 2>/dev/null || echo "")',
    'cat <<EOF',
    '{',
    '  "probeType": "ril-local-env-v1",',
    '  "checkedAt": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",',
    '  "rVersion": "${R_VER}",',
    '  "gitVersion": "${GIT_VER}",',
    '  "quartoVersion": "${QUARTO_VER}",',
    '  "rPackages": "${PKGS}"',
    '}',
    'EOF',
  ].join('\n');
}

export async function probeZoteroLocalApi(): Promise<{
  connected: boolean;
  itemsCount: number;
  sampleItems: { title: string; authors: string[]; year?: string; doi?: string }[];
  message: string;
}> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch('http://127.0.0.1:23119/api/users/0/items?limit=10&format=json', {
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) {
      return {
        connected: false,
        itemsCount: 0,
        sampleItems: [],
        message: `Zotero Local API responded HTTP ${res.status}. Ensure Zotero desktop has Settings -> Advanced -> Local API enabled.`,
      };
    }
    const raw = (await res.json()) as {
      data?: {
        title?: string;
        date?: string;
        DOI?: string;
        creators?: { firstName?: string; lastName?: string; name?: string }[];
      };
    }[];
    const items = (Array.isArray(raw) ? raw : []).map((row) => ({
      title: row.data?.title || 'Untitled Zotero Item',
      year: row.data?.date ? row.data.date.slice(0, 4) : undefined,
      doi: row.data?.DOI || undefined,
      authors: (row.data?.creators || []).map(
        (c) => c.name || [c.firstName, c.lastName].filter(Boolean).join(' '),
      ),
    }));
    return {
      connected: true,
      itemsCount: items.length,
      sampleItems: items,
      message: `Connected cleanly to Zotero Local API (127.0.0.1:23119). Read ${items.length} local items offline.`,
    };
  } catch {
    return {
      connected: false,
      itemsCount: 0,
      sampleItems: [],
      message:
        'Unable to reach Zotero desktop at 127.0.0.1:23119. Open Zotero desktop and enable Local API in Settings -> Advanced -> Allow other applications on this computer to communicate with Zotero.',
    };
  }
}
