import { z } from 'zod';

export const CANONICAL_WORKSPACE_FOLDERS = [
  '00_admin',
  '01_raw_searches',
  '02_screening',
  '03_zotero_pdfs',
  '04_ai_outputs',
  '05_extraction',
  '06_r_scripts',
  '07_outputs',
] as const;

export const RegisterSchema = z.object({
  email: z.string().trim().email().max(160),
  displayName: z.string().trim().min(2).max(80),
  password: z.string().min(8).max(128),
});

export const LoginSchema = z.object({
  email: z.string().trim().email().max(160),
  password: z.string().min(1).max(128),
});

export const RoleUpdateSchema = z.object({
  role: z.enum(['researcher', 'reviewer', 'admin']),
});

export const QuotaUpdateSchema = z.object({
  dailyCallLimit: z.number().int().min(0).max(500),
});

export const SixStagePlanPayloadSchema = z.object({
  stage1SubjectArea: z.object({
    disciplineMap: z.string().max(4000),
    keyTerms: z.array(z.string().max(160)).max(60),
    coreQuestions: z.string().max(4000),
  }),
  stage2ResearchArea: z.object({
    scopeBoundaries: z.string().max(4000),
    timeframe: z.string().max(160),
    populationOrContext: z.string().max(2000),
    exclusionRationale: z.string().max(4000),
  }),
  stage3ProblemArea: z.object({
    phenomenon: z.string().max(4000),
    tensionOrAnomaly: z.string().max(4000),
    theoreticalPuzzle: z.string().max(4000),
  }),
  stage4ProblemIdentification: z.object({
    mainQuestion: z.string().max(2000),
    subQuestions: z.array(z.string().max(1000)).max(20),
    questionFramework: z.enum(['PICO', 'PCC', 'SPIDER', 'PEO']),
    eligibilityCriteria: z.array(z.string().max(600)).max(30),
  }),
  stage5Configuration: z.object({
    activeTrack: z.enum(['Track A', 'Track B', 'Both']),
    trackAEmpiricalDesign: z.object({
      applicable: z.boolean(),
      studyDesign: z.string().max(2000),
      samplingPlan: z.string().max(2000),
      measurementInstrument: z.string().max(2000),
      deferReason: z.string().max(2000),
    }),
    trackBReviewConfiguration: z.object({
      reviewType: z.string().max(300),
      databases: z.array(z.string().max(120)).max(30),
      booleanDraft: z.string().max(6000),
      screeningRule: z.string().max(1000),
    }),
  }),
  stage6LiteratureMapping: z.object({
    themeArchitecture: z.array(z.string().max(300)).max(40),
    benchmarkSeedsCount: z.number().int().min(0).max(5000),
    gapValidationNotes: z.string().max(6000),
  }),
});

export const ProjectCreateSchema = z.object({
  title: z.string().trim().min(2).max(200),
  domain: z.string().trim().min(2).max(160).default('Systematic Literature Review'),
  pinnedManualVersions: z.record(z.string(), z.string()).optional(),
  pinnedCanonVersion: z.string().trim().min(1).max(32).default('3.1.0'),
  hasRestrictedDataWarning: z.boolean().default(false),
});

export const LockPlanSchema = z.object({
  payload: SixStagePlanPayloadSchema,
  amendmentReason: z.string().trim().max(500).optional(),
});

export const GateDecisionSchema = z.object({
  gateCategory: z.enum([
    'Ethics & IRB Compliance',
    'Methodology & Theory Fit',
    'ethics',
    'theoretical-methodological',
    'l3-governance',
    'local-execution',
  ]),
  title: z.string().trim().min(2).max(200),
  approved: z.boolean(),
  reviewerName: z.string().trim().min(2).max(120),
  rationale: z.string().trim().min(2).max(2000),
});

export const RawThoughtSchema = z.object({
  text: z.string().trim().min(1).max(6000),
  tags: z.array(z.string().trim().max(80)).max(25).default([]),
  intakeSource: z.enum(['typed', 'voice', 'import']).default('typed'),
});

export const SeedSourceSchema = z.object({
  title: z.string().trim().min(1).max(500),
  authors: z.array(z.string().max(160)).max(40).default([]),
  year: z.string().max(16).optional(),
  doi: z.string().max(200).optional(),
  url: z.string().max(1000).optional(),
  sourceOrigin: z.string().trim().min(1).max(40).default('manual'),
  abstractOrExcerpt: z.string().max(6000).optional(),
  parsingFlags: z.array(z.string().max(60)).max(20).default([]),
  copyrightConfirmed: z.boolean().optional(),
  screeningState: z.enum(['unscreened', 'included', 'excluded', 'uncertain']).default('unscreened'),
  verificationStatus: z.string().max(60).default('Unverified'),
  storageClass: z.string().max(80).default('Class 2 — Personal Workspace'),
});

export const WorkspaceFileWriteSchema = z.object({
  folder: z.enum(CANONICAL_WORKSPACE_FOLDERS),
  fileName: z
    .string()
    .trim()
    .min(1)
    .max(120)
    .regex(/^[A-Za-z0-9._-]+$/, 'File name may only contain letters, numbers, dot, underscore, and hyphen.'),
  content: z.string().max(512_000),
  storageClass: z
    .enum(['Class 1 — Public Knowledge', 'Class 2 — Personal Workspace', 'Class 5 — Scholarly & Release Records'])
    .default('Class 2 — Personal Workspace'),
  nonCopyrightConfirmed: z.boolean().default(false),
});

export const IdbMigrationSchema = z.object({
  backupSha256: z.string().trim().regex(/^[a-f0-9]{64}$/i, 'Valid 64-char SHA-256 backup checksum required.'),
  duplicateStrategy: z
    .enum(['skip-existing', 'update-drafts-from-local', 'skip'])
    .default('skip-existing'),
  projects: z
    .array(
      z.object({
        id: z.string().min(1).max(120),
        title: z.string().min(1).max(200),
        domain: z.string().min(1).max(160),
        status: z.enum(['draft', 'locked', 'amended', 'archived']).default('draft'),
        pinnedManualVersions: z.record(z.string(), z.string()).default({}),
        pinnedCanonVersion: z.string().default('3.1.0'),
        activePlanVersionId: z.string().nullable().default(null),
        lockedSnapshotCount: z.number().int().min(0).default(0),
        hasRestrictedDataWarning: z.boolean().default(false),
        createdAt: z.number().optional(),
        updatedAt: z.number().optional(),
        recordVersion: z.number().int().min(1).default(1),
      }),
    )
    .max(100),
  researchPlans: z
    .array(
      z.object({
        id: z.string().min(1),
        projectId: z.string().min(1),
        payload: SixStagePlanPayloadSchema,
        updatedAt: z.number().optional(),
      }),
    )
    .max(100)
    .default([]),
  planVersions: z
    .array(
      z.object({
        id: z.string().min(1),
        projectId: z.string().min(1),
        versionNumber: z.number().int().min(1),
        amendmentReason: z.string().default('Migrated protocol snapshot'),
        payload: SixStagePlanPayloadSchema,
        sha256Digest: z.string().min(16),
        createdAt: z.number().optional(),
      }),
    )
    .max(300)
    .default([]),
  gateDecisions: z
    .array(
      z.object({
        id: z.string().min(1),
        projectId: z.string().min(1),
        gateCategory: z.string().min(1),
        title: z.string().min(1),
        approved: z.boolean(),
        reviewerName: z.string().default('Lead Researcher'),
        rationale: z.string().default(''),
        updatedAt: z.number().optional(),
      }),
    )
    .max(200)
    .default([]),
  rawThoughts: z
    .array(
      z.object({
        id: z.string().min(1),
        projectId: z.string().min(1),
        text: z.string().min(1).max(6000),
        tags: z.array(z.string()).default([]),
        intakeSource: z.enum(['typed', 'voice', 'import']).optional(),
        createdAt: z.number().optional(),
      }),
    )
    .max(500)
    .default([]),
  seedSources: z
    .array(
      z.object({
        id: z.string().min(1),
        projectId: z.string().min(1),
        title: z.string().min(1).max(500),
        authors: z.array(z.string()).default([]),
        year: z.string().optional(),
        doi: z.string().optional(),
        url: z.string().optional(),
        sourceOrigin: z.string().default('manual'),
        abstractOrExcerpt: z.string().optional(),
        parsingFlags: z.array(z.string()).default([]),
        copyrightConfirmed: z.boolean().optional(),
        screeningState: z.enum(['unscreened', 'included', 'excluded', 'uncertain']).default('unscreened'),
        verificationStatus: z.string().default('Unverified'),
        storageClass: z.string().default('Class 2 — Personal Workspace'),
        createdAt: z.number().optional(),
      }),
    )
    .max(2000)
    .default([]),
});

export const AiExecuteSchema = z.object({
  taskClass: z.enum(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']),
  aiRole: z
    .enum(['search', 'analytical', 'methodological', 'coding', 'reasoning', 'agentic'])
    .optional(),
  promptText: z.string().trim().min(1).max(36000),
  contextSummary: z.string().max(12000).optional(),
  approvedByUser: z.literal(true),
  aiOfflineDisabled: z.boolean().optional(),
  enableGrounding: z.boolean().optional(),
});
