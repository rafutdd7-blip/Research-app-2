export type DataClass =
  | 'Class 1 — Public Shared Knowledge'
  | 'Class 1 — Public Knowledge'
  | 'Class 2 — Personal Workspace'
  | 'Class 3 — Restricted Research'
  | 'Class 4 — Credentials & Secrets'
  | 'Class 5 — Scholarly & Release Records';

export type VerificationStatus =
  | 'Implemented'
  | 'Proposed—not validated'
  | 'Requires external configuration'
  | 'Not run'
  | 'Unverified'
  | 'Source-verified'
  | 'Human-approved'
  | 'Pending';

export type AITaskClass = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H';

export type AutonomyTier = 'L1' | 'L2' | 'L3';
export type OperatingMode = 'computer-on' | 'cloud-only' | 'maintenance';

export interface ProvenanceStamp {
  id: string;
  createdAt: number;
  updatedAt: number;
  recordVersion: number;
  projectId: string;
  ownerId: string;
  sourceType: 'user' | 'ai-assisted' | 'ai-provisional' | 'official-source' | 'system-migration';
  verificationStatus: VerificationStatus;
  storageClass: DataClass;
}

export interface ProjectRecord extends ProvenanceStamp {
  title: string;
  domain: string;
  status: 'draft' | 'locked' | 'amended' | 'archived';
  pinnedManualVersions: Record<string, string>;
  pinnedCanonVersion: string;
  activePlanVersionId: string | null;
  lockedSnapshotCount: number;
  hasRestrictedDataWarning: boolean;
}

export interface RawThoughtRecord extends ProvenanceStamp {
  text: string;
  tags: string[];
  intakeSource?: 'typed' | 'voice' | 'import';
  clarifiedSummary?: string;
}

export interface SeedSourceRecord extends ProvenanceStamp {
  title: string;
  authors: string[];
  year?: string;
  doi?: string;
  url?: string;
  sourceOrigin:
    | 'manual'
    | 'bibtex'
    | 'ris'
    | 'csl-json'
    | 'pdf-local'
    | 'txt-md'
    | 'openalex'
    | 'crossref'
    | 'doaj'
    | 'pubmed'
    | 'zotero'
    | 'zotero-local'
    | 'share-target'
    | 'capture-inbox';
  abstractOrExcerpt?: string;
  parsingFlags: string[];
  copyrightConfirmed?: boolean;
  screeningState: 'unscreened' | 'included' | 'excluded' | 'uncertain';
  screeningSource?: string;
}

export interface SixStagePlanPayload {
  stage1SubjectArea: {
    disciplineMap: string;
    keyTerms: string[];
    coreQuestions: string;
  };
  stage2ResearchArea: {
    scopeBoundaries: string;
    timeframe: string;
    populationOrContext: string;
    exclusionRationale: string;
  };
  stage3ProblemArea: {
    phenomenon: string;
    tensionOrAnomaly: string;
    theoreticalPuzzle: string;
  };
  stage4ProblemIdentification: {
    mainQuestion: string;
    subQuestions: string[];
    questionFramework: 'PICO' | 'PCC' | 'SPIDER' | 'PEO';
    eligibilityCriteria: string[];
  };
  stage5Configuration: {
    activeTrack: 'Track A' | 'Track B' | 'Both';
    trackAEmpiricalDesign: {
      applicable: boolean;
      studyDesign: string;
      samplingPlan: string;
      measurementInstrument: string;
      deferReason: string;
    };
    trackBReviewConfiguration: {
      reviewType: string;
      databases: string[];
      booleanDraft: string;
      screeningRule: string;
    };
  };
  stage6LiteratureMapping: {
    themeArchitecture: string[];
    benchmarkSeedsCount: number;
    gapValidationNotes: string;
  };
}

export interface PlanVersionRecord extends ProvenanceStamp {
  versionNumber: number;
  locked: boolean;
  amendmentReason?: string;
  parentVersionId?: string | null;
  payload: SixStagePlanPayload;
  sha256Digest: string;
}

export interface GateDecisionRecord extends ProvenanceStamp {
  gateCategory:
    | 'Ethics & IRB Compliance'
    | 'Methodology & Theory Fit'
    | 'ethics'
    | 'theoretical-methodological'
    | 'l3-governance'
    | 'local-execution';
  title: string;
  approved: boolean;
  reviewerName: string;
  rationale: string;
}

export interface PermanentGuidanceRule {
  id: string;
  pillar: string;
  principle: string;
  immutableConstraint: string;
  lockedBy: string;
}

export interface StrategicMemoryRecord {
  id: string;
  lesson: string;
  patternType: 'success-pattern' | 'failure-lesson' | 'heuristic';
  evidenceSource: string;
  updatedAt: number;
}

export interface ThoughtEvolutionRecord {
  id: string;
  topic: string;
  currentVersion: number;
  currentPosition: string;
  epistemicType: 'Verified Fact' | 'Working Hypothesis' | 'Assumption' | 'Recommendation';
  history: {
    version: number;
    position: string;
    reasonForRevision: string;
    timestamp: number;
  }[];
}

export type SubsystemId =
  | 'strategic-intelligence'
  | 'research-discovery'
  | 'architecture-audit'
  | 'product-ux'
  | 'ai-orchestration'
  | 'software-development'
  | 'interoperability'
  | 'quality-assurance'
  | 'security-governance'
  | 'documentation-maintenance'
  | 'release-deployment'
  | 'cost-resource'
  | 'Research Intelligence Radar'
  | 'Living Manual Engine'
  | 'Protocol Impact Evaluator'
  | 'QA & Regression Suite'
  | 'Release Packaging'
  | (string & {});

export type DiscoveryCategory = string;

export type DiscoveryStatus =
  | 'Potential Opportunity'
  | 'Under Human Review'
  | 'Accepted'
  | 'Deferred'
  | 'Rejected'
  | 'DISCOVERED'
  | 'SOURCE_VERIFIED'
  | 'AI_INTERPRETED'
  | 'RESEARCHER_REVIEW_REQUIRED'
  | 'ACCEPTED'
  | 'REJECTED'
  | 'ARCHIVED';

export interface RadarDiscoveryRecord {
  id: string;
  title: string;
  category: DiscoveryCategory;
  sourceName: string;
  sourceUrl: string;
  publishedAt: string;
  discoveredAt: number;
  summary: string;
  status: DiscoveryStatus;
  rationale: string;
}

export interface DevelopmentProposalRecord extends ProvenanceStamp {
  title: string;
  problemStatement: string;
  evidenceSources: string[];
  proposedSolution: string;
  affectedLayers: string[];
  impactedManuals: string[];
  riskAssessment: string;
  costAndResourceImpact: string;
  privacyAndSecurityReview: string;
  requiredTests: string[];
  rollbackPlan: string;
  autonomyTier: AutonomyTier;
  targetReleaseChannel: 'stable' | 'beta';
  approvalState: 'pending-human-l3' | 'queued' | 'approved' | 'rejected';
}

export interface AutonomousTaskItem {
  id: string;
  subsystem: SubsystemId;
  title: string;
  autonomyTier: AutonomyTier;
  status:
    | 'queued'
    | 'running'
    | 'paused'
    | 'checkpointed'
    | 'awaiting-l3-approval'
    | 'blocked-l3'
    | 'completed'
    | 'failed';
  progressPercent: number;
  checkpointNote: string;
  createdAt: number;
  updatedAt: number;
}

export interface PostTaskEvaluationRecord {
  id: string;
  taskId: string;
  evaluatedAt: number;
  q1GoalAchieved: boolean;
  q2AlignmentPreserved: boolean;
  q3MistakesOrRisks: string;
  q4BetterNextApproach: string;
  q5ManualUpdateNeeded: boolean;
  q6NewCapabilityUnlocked: string;
  q7NextPriorityShift: string;
  q8ConfidenceScore: number;
  summaryNotes: string;
}

export interface LivingManualVersion {
  version: string;
  publishedAt: string;
  verifiedAt: string;
  approvalStatus: 'Approved' | 'Draft' | 'Deprecated';
  changelog: string;
  affectedSections: string[];
  deprecatedInstructions: string[];
  compatibilityNote: string;
  sources: { label: string; url: string }[];
  sections: { id: string; heading: string; body: string }[];
}

export interface LivingManualStream {
  id:
    | 'user-manual'
    | 'methodology-manual'
    | 'local-env-manual'
    | 'troubleshooting-manual'
    | 'methodological-canon'
    | 'software-api-docs';
  title: string;
  activeVersion: string;
  versions: LivingManualVersion[];
}

export interface UpdateSettingsState {
  enableAppAutoUpdate: boolean;
  enableManualAutoUpdate: boolean;
  enableScheduledDiscovery: boolean;
  allowBackgroundChecksWhereSupported: boolean;
  autoDownloadApprovedStable: boolean;
  applyOnSafeRestart: boolean;
  requireMajorVersionConfirmation: boolean;
  requireLocalSoftwareApproval: boolean;
  updateChannel: 'stable' | 'beta';
  operatingMode: OperatingMode;
  dailyAiCallLimit: number;
  dailyAiCallsUsed: number;
  dailyAiBudgetDate: string;
  aiOfflineDisabled: boolean;
  enableAutonomousLoop: boolean;
}

export interface UpdateCheckHistoryRecord {
  id: string;
  checkedAt: number;
  channel: 'stable' | 'beta';
  target: 'app' | 'manuals' | 'local-tools' | `manual:${string}`;
  detectedVersion: string;
  sha256Verified: boolean;
  outcome: 'up-to-date' | 'staged' | 'applied' | 'checksum-rejected' | 'download-failed' | 'rolled-back';
  details: string;
}

export interface LocalToolCheckRecord {
  id: string;
  toolName: 'R' | 'R Packages (openalexR/revtools/bibliometrix/metafor)' | 'Git' | 'Quarto' | 'Zotero Local API';
  detectedVersion: string;
  recommendedVersion: string;
  status:
    | 'compatible'
    | 'missing'
    | 'update-available'
    | 'update-recommended'
    | 'not-checked'
    | 'restricted-by-browser';
  lastCheckedAt: number | null;
  verificationMethod: string;
  ownerApprovedForScript: boolean;
}

export interface ConnectorDescriptor {
  id: string;
  name: string;
  category:
    | 'Literature & Discovery'
    | 'Reference Management'
    | 'Screening'
    | 'Analysis'
    | 'Writing & Publishing'
    | 'Repositories & Archives'
    | 'AI & Extensibility';
  mode: 'Live API' | 'Local API' | 'File Handoff' | 'Planned (Phase 3–6)';
  capabilities: ('Connect' | 'Import' | 'Export' | 'Synchronise' | 'Orchestrate' | 'Extend')[];
  authMethod: string;
  formats: string[];
  syncSupport: string;
  privacyImpact: string;
  costNote: string;
  enabled: boolean;
  lastSuccessfulAt: number | null;
}

export interface ConnectorTransferAudit {
  id: string;
  timestamp: number;
  connectorId: string;
  direction: 'inbound' | 'outbound' | 'import' | 'export' | 'sync';
  format: string;
  status: 'requested' | 'confirmed_completed' | 'failed';
  recordCount: number;
  summary: string;
}

export interface QuickCaptureItem {
  id: string;
  kind: 'doi' | 'url' | 'idea';
  title: string;
  content: string;
  url?: string;
  doi?: string;
  sourceOrigin: 'pwa-share-target' | 'manual-inbox';
  capturedAt: number;
  status: 'inbox' | 'promoted-to-seed' | 'archived';
}

export interface AIExecutionLogRecord {
  id: string;
  timestamp: number;
  taskClass: AITaskClass;
  modelId: string;
  provider: string;
  approvedByUser: boolean;
  payloadHash: string;
  promptExcerpt: string;
  responseExcerpt: string;
  toolTrace: { tool: string; summary: string }[];
  status: 'completed' | 'blocked' | 'error';
}

export interface LocalAuditRecord {
  id: string;
  seq?: number;
  timestamp: number;
  actor: 'human' | 'agent' | 'system' | 'researcher' | 'governance-agent' | 'qa-agent';
  cycle: 'CycleA' | 'CycleB' | 'Governance' | 'A' | 'B';
  action: string;
  target: string;
  autonomyTier?: AutonomyTier;
  previousHash: string;
  recordHash: string;
  disclaimer: 'Tamper-evident local integrity chain (not external cryptographic notarization)';
}

export interface ReleaseManifest {
  appVersion: string;
  schemaVersion: number;
  channel: 'stable' | 'beta';
  publishedAt: string;
  minCompatibleAppVersion: string;
  majorUpgrade: boolean;
  sha256: string;
  releaseNotes: string[];
  manuals: {
    id: LivingManualStream['id'];
    version: string;
    publishedAt: string;
    sha256: string;
  }[];
  compatibilityMatrix: {
    rMin: string;
    quartoMin: string;
    gitMin: string;
    zoteroApi: string;
  };
}
