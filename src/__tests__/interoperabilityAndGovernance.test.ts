import { describe, expect, it } from 'vitest';
import type {
  GateDecisionRecord,
  PlanVersionRecord,
  ProjectRecord,
  SeedSourceRecord,
} from '../types/governance';
import {
  buildCitationCff,
  buildDraftIrbDossierMarkdown,
  buildOsfRegistrationPack,
  buildRoCrateMetadataJson,
  buildVerifiedLocalRunnerBundle,
  buildZenodoDepositJson,
  exportRayyanAsReviewCsv,
  parseBibtex,
  parseCslJson,
  parseRis,
  parseScreeningDecisionsCsv,
  toBibtex,
  toCslJson,
  toRis,
} from '../utils/interoperability';
import { extractLocalNonCopyrightedPdf } from '../utils/pdfParser';
import { createBlankSixStagePlan } from '../state/RilEcosystemContext';

const sampleProject: ProjectRecord = {
  id: 'proj-int-1',
  createdAt: 1000,
  updatedAt: 1000,
  recordVersion: 1,
  projectId: 'proj-int-1',
  ownerId: 'local-guest',
  sourceType: 'user',
  verificationStatus: 'Human-approved',
  storageClass: 'Class 2 — Personal Workspace',
  title: 'Adaptation Aid Patronage SLR',
  domain: 'Political Ecology',
  status: 'locked',
  pinnedManualVersions: { 'methodological-canon': '3.1.0' },
  pinnedCanonVersion: '3.1.0',
  activePlanVersionId: 'pv-1',
  lockedSnapshotCount: 1,
  hasRestrictedDataWarning: false,
};

const sampleSeeds: SeedSourceRecord[] = [
  {
    id: 'seed-1',
    createdAt: 1000,
    updatedAt: 1000,
    recordVersion: 1,
    projectId: 'proj-int-1',
    ownerId: 'local-guest',
    sourceType: 'user',
    verificationStatus: 'Source-verified',
    storageClass: 'Class 2 — Personal Workspace',
    title: 'Climate Mobility and Local Aid Allocation in Coastal Deltas',
    authors: ['Rahman, A.', 'Sen, K.'],
    year: '2024',
    doi: '10.1016/j.worlddev.2024.106001',
    url: 'https://doi.org/10.1016/j.worlddev.2024.106001',
    abstractOrExcerpt: 'Analyzes Union Parishad distribution decisions.',
    sourceOrigin: 'openalex',
    parsingFlags: [],
    screeningState: 'unscreened',
  },
];

describe('Universal Interoperability (BibTeX, RIS, CSL-JSON, Rayyan, RO-Crate 1.3, Runner Bundle)', () => {
  it('round-trips BibTeX, RIS, and CSL-JSON accurately', () => {
    const bib = toBibtex(sampleSeeds);
    const parsedBib = parseBibtex(bib);
    expect(parsedBib.length).toBe(1);
    expect(parsedBib[0].doi).toBe('10.1016/j.worlddev.2024.106001');
    expect(parsedBib[0].authors.length).toBe(2);

    const ris = toRis(sampleSeeds);
    const parsedRis = parseRis(ris);
    expect(parsedRis.length).toBe(1);
    expect(parsedRis[0].title).toContain('Coastal Deltas');
    expect(parsedRis[0].year).toBe('2024');

    const csl = toCslJson(sampleSeeds);
    const parsedCsl = parseCslJson(csl);
    expect(parsedCsl.length).toBe(1);
    expect(parsedCsl[0].doi).toBe('10.1016/j.worlddev.2024.106001');
  });

  it('reconciles Rayyan / ASReview CSV export and re-imported decisions cleanly', () => {
    const csv = exportRayyanAsReviewCsv(sampleSeeds);
    expect(csv).toContain('seed-1');
    const returnedCsv = `${csv.split('\n')[0]}\nseed-1,Climate Mobility and Local Aid Allocation in Coastal Deltas,Rahman; Sen,2024,10.1016/j.worlddev.2024.106001,,Abstract,1`;
    const parsed = parseScreeningDecisionsCsv(returnedCsv);
    expect(parsed.updates.length).toBe(1);
    expect(parsed.updates[0].keyOrTitle).toBe('seed-1');
    expect(parsed.updates[0].decision).toBe('included');
  });

  it('builds valid RO-Crate 1.3 JSON-LD, CITATION.cff, Zenodo JSON, OSF Registration & non-binding Draft IRB', () => {
    const plan: PlanVersionRecord = {
      id: 'pv-1',
      createdAt: 1000,
      updatedAt: 1000,
      recordVersion: 1,
      projectId: 'proj-int-1',
      ownerId: 'local-guest',
      sourceType: 'user',
      verificationStatus: 'Human-approved',
      storageClass: 'Class 2 — Personal Workspace',
      versionNumber: 1,
      locked: true,
      amendmentReason: 'Initial lock',
      payload: createBlankSixStagePlan(),
      sha256Digest: 'abc123',
    };
    const gates: GateDecisionRecord[] = [
      {
        id: 'g1',
        createdAt: 1000,
        updatedAt: 1000,
        recordVersion: 1,
        projectId: 'proj-int-1',
        ownerId: 'local-guest',
        sourceType: 'user',
        verificationStatus: 'Human-approved',
        storageClass: 'Class 2 — Personal Workspace',
        gateCategory: 'Ethics & IRB Compliance',
        title: 'Ethics Gate',
        approved: true,
        reviewerName: 'Dr. Lead',
        rationale: 'Class 3 omitted',
      },
    ];

    const ro = JSON.parse(
      buildRoCrateMetadataJson({
        project: sampleProject,
        planVersion: plan,
        seeds: sampleSeeds,
        includedFiles: ['CITATION.cff'],
      }),
    );
    expect(ro['@context']).toBe('https://w3id.org/ro/crate/1.3/context');
    expect(Array.isArray(ro['@graph'])).toBe(true);

    expect(buildCitationCff(sampleProject.title)).toContain('cff-version: 1.2.0');
    expect(buildZenodoDepositJson(sampleProject)).toContain('"upload_type": "software"');
    expect(buildOsfRegistrationPack(sampleProject, plan, gates)).toContain('OSF Registrations');
    expect(buildDraftIrbDossierMarkdown(sampleProject, plan, gates)).toContain('NON-BINDING DRAFT');
  });

  it('generates verified local runner bundle with SHA256SUMS.txt and zero embedded API secrets', async () => {
    const plan: PlanVersionRecord = {
      id: 'pv-1',
      createdAt: 1000,
      updatedAt: 1000,
      recordVersion: 1,
      projectId: 'proj-int-1',
      ownerId: 'local-guest',
      sourceType: 'user',
      verificationStatus: 'Human-approved',
      storageClass: 'Class 2 — Personal Workspace',
      versionNumber: 1,
      locked: true,
      amendmentReason: 'Initial lock',
      payload: createBlankSixStagePlan(),
      sha256Digest: 'deadbeef',
    };

    const bundle = await buildVerifiedLocalRunnerBundle(sampleProject, plan);
    const names = bundle.files.map((f) => f.relativePath);
    expect(names).toContain('run_slr_workflow.sh');
    expect(names).toContain('run_slr_workflow.ps1');
    expect(names).toContain('.Renviron.template');
    expect(names).toContain('SHA256SUMS.txt');

    const renviron = bundle.files.find((f) => f.relativePath === '.Renviron.template')?.content || '';
    expect(renviron).toContain('OPENALEX_MAILTO=""');
    expect(renviron).toContain('SCOPUS_API_KEY=""');
  });

  it('blocks PDF extraction unless researcher confirms non-copyrighted/authorized rights', async () => {
    const fakePdf = new File(['%PDF-1.4'], 'sample.pdf', { type: 'application/pdf' });
    const blocked = await extractLocalNonCopyrightedPdf(fakePdf, false);
    expect(blocked.ok).toBe(false);
    expect(blocked.error).toContain('Copyright confirmation required');
  });
});
