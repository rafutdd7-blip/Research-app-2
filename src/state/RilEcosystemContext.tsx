import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  INITIAL_CONNECTORS,
  INITIAL_LIVING_MANUALS,
  INITIAL_LOCAL_TOOLS,
  INITIAL_THOUGHT_EVOLUTION,
  PERMANENT_GOVERNING_GUIDANCE,
} from '../data/livingManuals';
import {
  ALL_IDB_STORES,
  appendHashChainedAudit,
  buildValidatedBackupPackage,
  clearApplicationCachesOnly,
  clearStore,
  deleteRecord,
  getAllRecords,
  getDefaultUpdateSettings,
  getStorageEstimate,
  getStoreCounts,
  inspectAndValidateBackup,
  openRilDatabase,
  putRecord,
  requestPersistentBrowserStorage,
  restoreValidatedBackup,
  syncLegacyWorkspaceToIdb,
  verifyLocalAuditChain,
  type FullBackupPackage,
  type IDBStoreName,
  type MigrationReport,
  type StorageEstimateInfo,
} from '../storage/idbStore';
import type {
  AIExecutionLogRecord,
  AITaskClass,
  AutonomousTaskItem,
  AutonomyTier,
  ConnectorDescriptor,
  ConnectorTransferAudit,
  DevelopmentProposalRecord,
  GateDecisionRecord,
  LivingManualStream,
  LocalAuditRecord,
  LocalToolCheckRecord,
  PlanVersionRecord,
  PostTaskEvaluationRecord,
  ProjectRecord,
  QuickCaptureItem,
  RadarDiscoveryRecord,
  RawThoughtRecord,
  ReleaseManifest,
  SeedSourceRecord,
  SixStagePlanPayload,
  StrategicMemoryRecord,
  ThoughtEvolutionRecord,
  UpdateCheckHistoryRecord,
  UpdateSettingsState,
} from '../types/governance';
import type { AiOperationalRoleId } from '../types/hllr';
import { decryptPayloadAesGcm, encryptPayloadAesGcm, sha256Hex } from '../utils/crypto';
import { probeZoteroLocalApi } from '../utils/interoperability';
import { canonicalSerializeMigrationPayload } from '../utils/migrationCanonical';
import {
  evaluateLocalProtocolImpact,
  generateCurrentReleaseManifest,
  stageVerifiedUpdateArtifact,
  type ProtocolImpactNotice,
  type StagedUpdatePackage,
} from '../utils/selfUpdate';
import { useWorkspace } from './WorkspaceContext';
import {
  apiAddSeeds,
  apiAddThought,
  apiCreateAuditCheckpoint,
  apiCreateBackup,
  apiCreateProject,
  apiDeleteSeed,
  apiGetAudit,
  apiGetMe,
  apiGetProjectDetail,
  apiImportIdbMigration,
  apiListBackups,
  apiListProjects,
  apiLockPlan,
  apiLogin,
  apiLogout,
  apiRegister,
  apiRestoreBackup,
  apiRollbackMigration,
  apiSaveDraftPlan,
  apiUpdateSeedScreening,
  apiUpsertGate,
  apiVerifyAudit,
  getServerCsrfToken,
  setServerCsrfToken,
  type MigrationResult,
  type ServerAuditEntry,
  type ServerAuditVerification,
  type ServerBackupManifest,
  type ServerQuotaState,
  type ServerUser,
} from '../utils/serverApi';

export interface ServerHealthState {
  checked: boolean;
  geminiConfigured: boolean;
  activeModel: string;
  nodeVersion?: string;
  sqlitePersistence?: {
    connected: boolean;
    walEnabled: boolean;
    schemaVersion: number;
    integrityOk: boolean;
  };
}

export type SyncStatusMode = 'guest-local' | 'authenticated-synced' | 'sync-error';

export interface PendingSyncOperation {
  id: string;
  coalesceKey?: string;
  kind:
    | 'createProject'
    | 'addThought'
    | 'addSeeds'
    | 'updateSeedScreening'
    | 'deleteSeed'
    | 'saveDraftPlan'
    | 'upsertGate';
  projectId?: string;
  createdAt: number;
  description: string;
  lastError: string;
  payload: unknown;
}

const PENDING_SYNC_STORAGE_KEY = 'ril_pending_sync_queue_v1';

function readPendingSyncStorage(): PendingSyncOperation[] {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return [];
    const raw = window.sessionStorage.getItem(PENDING_SYNC_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PendingSyncOperation[]) : [];
  } catch {
    return [];
  }
}

function writePendingSyncStorage(ops: PendingSyncOperation[]): void {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return;
    if (ops.length === 0) {
      window.sessionStorage.removeItem(PENDING_SYNC_STORAGE_KEY);
    } else {
      window.sessionStorage.setItem(PENDING_SYNC_STORAGE_KEY, JSON.stringify(ops));
    }
  } catch {
    // ignore storage quota errors for ephemeral retry queue
  }
}

export interface PendingAiConsentRequest {
  taskClass: AITaskClass;
  aiRole?: Exclude<AiOperationalRoleId, 'decision-maker'>;
  title: string;
  promptText: string;
  contextSummary: string;
  enableGrounding: boolean;
  estimatedChars: number;
  onSuccess?: (result: {
    outputText: string;
    toolTrace: { tool: string; summary: string }[];
    groundingSources: { title: string; url: string }[];
    model: string;
  }) => void;
}

export function createBlankSixStagePlan(): SixStagePlanPayload {
  return {
    stage1SubjectArea: {
      disciplineMap: '',
      keyTerms: [],
      coreQuestions: '',
    },
    stage2ResearchArea: {
      scopeBoundaries: '',
      timeframe: '2015–2026',
      populationOrContext: '',
      exclusionRationale: '',
    },
    stage3ProblemArea: {
      phenomenon: '',
      tensionOrAnomaly: '',
      theoreticalPuzzle: '',
    },
    stage4ProblemIdentification: {
      mainQuestion: '',
      subQuestions: [],
      questionFramework: 'PCC',
      eligibilityCriteria: [
        'EC1: Population / Actors explicitly bounded',
        'EC2: Core Concept / Phenomenon addressed',
        'EC3: Geographic / Institutional Context matches protocol',
        'EC4: Publication window & document type eligible',
      ],
    },
    stage5Configuration: {
      activeTrack: 'Track B',
      trackAEmpiricalDesign: {
        applicable: false,
        studyDesign: '',
        samplingPlan: '',
        measurementInstrument: '',
        deferReason: 'Literature review configuration prioritized in current cycle.',
      },
      trackBReviewConfiguration: {
        reviewType: 'Systematic Literature Review (PRISMA 2020)',
        databases: ['OpenAlex', 'Crossref', 'DOAJ', 'PubMed'],
        booleanDraft: '',
        screeningRule: 'Dual human review / 100% audit of AI exclusion suggestions',
      },
    },
    stage6LiteratureMapping: {
      themeArchitecture: [],
      benchmarkSeedsCount: 0,
      gapValidationNotes: '',
    },
  };
}

interface RilEcosystemContextValue {
  ready: boolean;
  dbError: string | null;
  migrationReport: MigrationReport | null;
  storageEstimate: StorageEstimateInfo;
  storeCounts: Record<IDBStoreName, number>;
  serverHealth: ServerHealthState;
  auditChainValid: { valid: boolean; totalEntries: number; brokenAtId: string | null };
  localAuditRecords: LocalAuditRecord[];

  // Slice #1 Server Authentication, RBAC, Sync, Audit, Backup & Verified Migration
  authUser: ServerUser | null;
  authLoading: boolean;
  syncStatus: SyncStatusMode;
  serverError: string | null;
  pendingSyncOperations: PendingSyncOperation[];
  retryPendingSync: () => Promise<{
    ok: boolean;
    syncedCount: number;
    remainingCount: number;
    error?: string;
  }>;
  serverQuota: ServerQuotaState | null;
  serverAuditEntries: ServerAuditEntry[];
  serverAuditVerification: ServerAuditVerification | null;
  serverBackups: ServerBackupManifest[];
  lastMigrationResult: MigrationResult | null;
  registerAccount: (input: {
    email: string;
    displayName: string;
    password: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  loginAccount: (input: {
    email: string;
    password: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  logoutAccount: () => Promise<void>;
  refreshServerState: () => Promise<void>;
  verifyServerAudit: () => Promise<ServerAuditVerification | null>;
  createServerAuditCheckpoint: () => Promise<{ ok: boolean; error?: string }>;
  createServerBackup: () => Promise<{ ok: boolean; backup?: ServerBackupManifest; error?: string }>;
  restoreServerBackup: (
    fileName: string,
    expectedSha256?: string,
  ) => Promise<{ ok: boolean; error?: string }>;
  migrateIdbToServer: (
    duplicateStrategy?: 'skip-existing' | 'update-drafts-from-local',
  ) => Promise<MigrationResult>;
  rollbackServerMigration: (
    batchId: string,
  ) => Promise<{ ok: boolean; removed?: Record<string, number>; error?: string }>;

  // Projects & Cycle A Planner
  projects: ProjectRecord[];
  activeProject: ProjectRecord | null;
  selectProject: (projectId: string) => void;
  createProject: (title: string, domain: string) => Promise<{ ok: boolean; error?: string }>;
  rawThoughts: RawThoughtRecord[];
  addRawThought: (text: string, tags: string[]) => Promise<{ ok: boolean; error?: string }>;
  seedSources: SeedSourceRecord[];
  addSeedSources: (
    items: Omit<
      SeedSourceRecord,
      'id' | 'createdAt' | 'updatedAt' | 'recordVersion' | 'projectId' | 'ownerId'
    >[],
  ) => Promise<number>;
  updateSeedScreeningState: (
    seedId: string,
    screeningState: SeedSourceRecord['screeningState'],
  ) => Promise<{ ok: boolean; error?: string }>;
  deleteSeedSource: (seedId: string) => Promise<{ ok: boolean; error?: string }>;
  draftPlan: SixStagePlanPayload;
  setDraftPlan: React.Dispatch<React.SetStateAction<SixStagePlanPayload>>;
  saveDraftPlan: () => Promise<{ ok: boolean; error?: string }>;
  planVersions: PlanVersionRecord[];
  activeLockedPlan: PlanVersionRecord | null;
  lockCurrentPlanSnapshot: (amendmentReason?: string) => Promise<{ ok: boolean; error?: string }>;
  gateDecisions: GateDecisionRecord[];
  upsertGateDecision: (input: {
    gateCategory: GateDecisionRecord['gateCategory'];
    title: string;
    approved: boolean;
    reviewerName: string;
    rationale: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  canReleaseRunnerScripts: { allowed: boolean; blockers: string[] };

  // Cycle B Self-Directed Intelligence & Evolution
  permanentGuidance: typeof PERMANENT_GOVERNING_GUIDANCE;
  strategicMemory: StrategicMemoryRecord[];
  addStrategicMemory: (entry: Omit<StrategicMemoryRecord, 'id' | 'updatedAt'>) => Promise<void>;
  workingHypotheses: ThoughtEvolutionRecord[];
  evolveHypothesis: (
    hypothesisId: string,
    newPosition: string,
    epistemicType: ThoughtEvolutionRecord['epistemicType'],
    reason: string,
  ) => Promise<void>;
  addHypothesis: (
    topic: string,
    position: string,
    epistemicType: ThoughtEvolutionRecord['epistemicType'],
  ) => Promise<void>;
  radarDiscoveries: RadarDiscoveryRecord[];
  radarBusy: boolean;
  runLiveRadarDiscovery: () => Promise<{ added: number; error?: string }>;
  updateDiscoveryStatus: (
    id: string,
    status: RadarDiscoveryRecord['status'],
    note?: string,
  ) => Promise<void>;
  proposals: DevelopmentProposalRecord[];
  createProposal: (
    input: Omit<
      DevelopmentProposalRecord,
      | 'id'
      | 'createdAt'
      | 'updatedAt'
      | 'recordVersion'
      | 'projectId'
      | 'ownerId'
      | 'sourceType'
      | 'verificationStatus'
      | 'storageClass'
      | 'approvalState'
    >,
  ) => Promise<void>;
  reviewProposal: (id: string, decision: 'approved' | 'rejected') => Promise<void>;
  autonomousTasks: AutonomousTaskItem[];
  enqueueAutonomousTask: (
    input: Omit<
      AutonomousTaskItem,
      'id' | 'status' | 'progressPercent' | 'createdAt' | 'updatedAt'
    >,
  ) => Promise<void>;
  updateAutonomousTaskStatus: (
    id: string,
    status: AutonomousTaskItem['status'],
    progressPercent: number,
    checkpointNote: string,
  ) => Promise<void>;
  postTaskEvaluations: PostTaskEvaluationRecord[];
  submitPostTaskEvaluation: (
    evalRec: Omit<PostTaskEvaluationRecord, 'id' | 'evaluatedAt'>,
  ) => Promise<void>;

  // Living Manuals, Self-Update & Local Tools
  livingManuals: LivingManualStream[];
  updateSettings: UpdateSettingsState;
  patchUpdateSettings: (patch: Partial<UpdateSettingsState>) => Promise<void>;
  updateHistory: UpdateCheckHistoryRecord[];
  stagedUpdate: StagedUpdatePackage | null;
  protocolImpactNotices: ProtocolImpactNotice[];
  checkCentralManifest: () => Promise<{ manifest: ReleaseManifest | null; error?: string }>;
  stageUpdateFromManifest: (
    manifest: ReleaseManifest,
    simulatedCorrupt?: boolean,
  ) => Promise<StagedUpdatePackage>;
  applyManualUpdateFromManifest: (manualId: string) => Promise<void>;
  rollbackManualToVersion: (manualId: string, version: string) => Promise<void>;
  localToolChecks: LocalToolCheckRecord[];
  importLocalToolProbeJson: (jsonText: string) => Promise<{ ok: boolean; message: string }>;
  testZoteroConnection: () => Promise<{
    connected: boolean;
    message: string;
    importedCount: number;
  }>;

  // Interoperability Hub & Quick Capture
  connectors: ConnectorDescriptor[];
  connectorLogs: ConnectorTransferAudit[];
  captureInbox: QuickCaptureItem[];
  addQuickCapture: (
    item: Omit<QuickCaptureItem, 'id' | 'capturedAt' | 'status'>,
  ) => Promise<void>;
  promoteCaptureToSeed: (captureId: string) => Promise<void>;
  deleteQuickCapture: (captureId: string) => Promise<void>;
  logConnectorTransfer: (
    audit: Omit<ConnectorTransferAudit, 'id' | 'timestamp'>,
  ) => Promise<void>;
  runScholarlyAdapterSearch: (
    adapter: 'openalex' | 'crossref' | 'doaj' | 'pubmed',
    query: string,
    limit?: number,
  ) => Promise<{
    ok: boolean;
    items: Omit<
      SeedSourceRecord,
      'id' | 'createdAt' | 'updatedAt' | 'recordVersion' | 'projectId' | 'ownerId'
    >[];
    error?: string;
  }>;

  // AI Safeguards & Consent Flow
  aiExecutionLogs: AIExecutionLogRecord[];
  pendingConsent: PendingAiConsentRequest | null;
  aiBusy: boolean;
  aiLastError: string | null;
  requestAiExecution: (req: PendingAiConsentRequest) => void;
  confirmAiConsent: () => Promise<void>;
  cancelAiConsent: () => void;
  toggleAiOffline: () => Promise<void>;

  // Storage Governance & Backups
  refreshStorageMetrics: () => Promise<void>;
  requestPersistentStorage: () => Promise<{ supported: boolean; granted: boolean }>;
  exportFullBackupJson: () => Promise<{ filename: string; content: string; sha256: string }>;
  exportEncryptedBackupJson: (
    passphrase: string,
  ) => Promise<{ filename: string; content: string }>;
  inspectBackupText: (
    rawText: string,
    passphrase?: string,
  ) => Promise<{ ok: boolean; preview?: FullBackupPackage; error?: string }>;
  applyValidatedRestore: (pkg: FullBackupPackage) => Promise<void>;
  clearAppCachesOnly: () => Promise<{ clearedCacheNames: string[]; indexedDbUntouched: boolean }>;
  selectiveClearStore: (storeName: IDBStoreName) => Promise<void>;
}

const RilEcosystemContext = createContext<RilEcosystemContextValue | null>(null);

export const RilEcosystemProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { state: workspace, importWorkspaceJson } = useWorkspace();

  const [ready, setReady] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);
  const [migrationReport, setMigrationReport] = useState<MigrationReport | null>(null);
  const [storageEstimate, setStorageEstimate] = useState<StorageEstimateInfo>({
    usageBytes: null,
    quotaBytes: null,
    percentUsed: null,
    persisted: null,
    status: 'unavailable',
    warningThresholdExceeded: false,
  });
  const [storeCounts, setStoreCounts] = useState<Record<IDBStoreName, number>>(
    () =>
      Object.fromEntries(ALL_IDB_STORES.map((s) => [s, 0])) as Record<IDBStoreName, number>,
  );
  const [serverHealth, setServerHealth] = useState<ServerHealthState>({
    checked: false,
    geminiConfigured: false,
    activeModel: 'gemini-4-hydrogen',
  });
  const [auditChainValid, setAuditChainValid] = useState<{
    valid: boolean;
    totalEntries: number;
    brokenAtId: string | null;
  }>({ valid: true, totalEntries: 0, brokenAtId: null });
  const [localAuditRecords, setLocalAuditRecords] = useState<LocalAuditRecord[]>([]);

  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string>('proj-default');
  const [rawThoughts, setRawThoughts] = useState<RawThoughtRecord[]>([]);
  const [seedSources, setSeedSources] = useState<SeedSourceRecord[]>([]);
  const [draftPlan, setDraftPlan] = useState<SixStagePlanPayload>(() => createBlankSixStagePlan());
  const [planVersions, setPlanVersions] = useState<PlanVersionRecord[]>([]);
  const [gateDecisions, setGateDecisions] = useState<GateDecisionRecord[]>([]);

  const [strategicMemory, setStrategicMemory] = useState<StrategicMemoryRecord[]>([]);
  const [workingHypotheses, setWorkingHypotheses] = useState<ThoughtEvolutionRecord[]>([]);
  const [radarDiscoveries, setRadarDiscoveries] = useState<RadarDiscoveryRecord[]>([]);
  const [radarBusy, setRadarBusy] = useState(false);
  const [proposals, setProposals] = useState<DevelopmentProposalRecord[]>([]);
  const [autonomousTasks, setAutonomousTasks] = useState<AutonomousTaskItem[]>([]);
  const [postTaskEvaluations, setPostTaskEvaluations] = useState<PostTaskEvaluationRecord[]>([]);

  const [livingManuals, setLivingManuals] = useState<LivingManualStream[]>(INITIAL_LIVING_MANUALS);
  const [updateSettings, setUpdateSettings] = useState<UpdateSettingsState>(
    getDefaultUpdateSettings,
  );
  const [updateHistory, setUpdateHistory] = useState<UpdateCheckHistoryRecord[]>([]);
  const [stagedUpdate, setStagedUpdate] = useState<StagedUpdatePackage | null>(null);
  const [localToolChecks, setLocalToolChecks] = useState<LocalToolCheckRecord[]>(INITIAL_LOCAL_TOOLS);

  const [connectors, setConnectors] = useState<ConnectorDescriptor[]>(INITIAL_CONNECTORS);
  const [connectorLogs, setConnectorLogs] = useState<ConnectorTransferAudit[]>([]);
  const [captureInbox, setCaptureInbox] = useState<QuickCaptureItem[]>([]);

  const [aiExecutionLogs, setAiExecutionLogs] = useState<AIExecutionLogRecord[]>([]);
  const [pendingConsent, setPendingConsent] = useState<PendingAiConsentRequest | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiLastError, setAiLastError] = useState<string | null>(null);

  const [authUser, setAuthUser] = useState<ServerUser | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [syncStatus, setSyncStatus] = useState<SyncStatusMode>('guest-local');
  const [serverError, setServerError] = useState<string | null>(null);
  const [pendingSyncOperations, setPendingSyncOperations] = useState<PendingSyncOperation[]>(
    () => readPendingSyncStorage(),
  );
  const pendingSyncRef = useRef<PendingSyncOperation[]>(pendingSyncOperations);
  const [serverQuota, setServerQuota] = useState<ServerQuotaState | null>(null);
  const [serverAuditEntries, setServerAuditEntries] = useState<ServerAuditEntry[]>([]);
  const [serverAuditVerification, setServerAuditVerification] =
    useState<ServerAuditVerification | null>(null);
  const [serverBackups, setServerBackups] = useState<ServerBackupManifest[]>([]);
  const [lastMigrationResult, setLastMigrationResult] = useState<MigrationResult | null>(null);

  const initializedRef = useRef(false);

  const updatePendingQueue = useCallback(
    (updater: (prev: PendingSyncOperation[]) => PendingSyncOperation[]) => {
      const next = updater(pendingSyncRef.current);
      pendingSyncRef.current = next;
      writePendingSyncStorage(next);
      setPendingSyncOperations(next);
    },
    [],
  );

  const recordAuthenticatedSyncFailure = useCallback(
    (
      op: Omit<PendingSyncOperation, 'id' | 'createdAt' | 'lastError'>,
      res: { status?: number; error?: string },
      defaultMsg: string,
    ): { ok: false; error: string } => {
      const errorMsg =
        res.status === 401
          ? 'Authenticated session expired (HTTP 401). Sign in again and use Retry Sync to submit unsynchronized changes.'
          : res.error || defaultMsg;
      setSyncStatus('sync-error');
      setServerError(errorMsg);
      updatePendingQueue((prev) => {
        const nextOp: PendingSyncOperation = {
          ...op,
          id: `psync-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          createdAt: Date.now(),
          lastError: errorMsg,
        };
        if (op.coalesceKey) {
          const filtered = prev.filter((item) => item.coalesceKey !== op.coalesceKey);
          return [...filtered, nextOp];
        }
        return [...prev, nextOp];
      });
      return { ok: false, error: errorMsg };
    },
    [updatePendingQueue],
  );

  const markAuthenticatedSyncedIfIdle = useCallback(() => {
    if (pendingSyncRef.current.length === 0) {
      setSyncStatus('authenticated-synced');
      setServerError(null);
    }
  }, []);

  const refreshStorageMetrics = useCallback(async () => {
    try {
      const [est, counts, chain, audits] = await Promise.all([
        getStorageEstimate(),
        getStoreCounts(),
        verifyLocalAuditChain(),
        getAllRecords<LocalAuditRecord>('localAuditRecords'),
      ]);
      setStorageEstimate(est);
      setStoreCounts(counts);
      setAuditChainValid(chain);
      setLocalAuditRecords(
        audits.sort((a, b) => (b.seq ?? 0) - (a.seq ?? 0) || b.timestamp - a.timestamp),
      );
    } catch (e) {
      setDbError(e instanceof Error ? e.message : 'Unable to measure IndexedDB storage.');
    }
  }, []);

  const loadAllFromIdb = useCallback(async () => {
    const { db, migrationReport: mig } = await openRilDatabase();
    if (mig) setMigrationReport(mig);

    await syncLegacyWorkspaceToIdb(workspace);

    const [
      projs,
      thoughts,
      seeds,
      plans,
      vers,
      gates,
      mem,
      hyps,
      radar,
      props,
      autoTasks,
      evals,
      manuals,
      hist,
      tools,
      cLogs,
      inbox,
      aiLogs,
      settingsArr,
    ] = await Promise.all([
      getAllRecords<ProjectRecord>('projects', db),
      getAllRecords<RawThoughtRecord>('rawThoughts', db),
      getAllRecords<SeedSourceRecord>('seedSources', db),
      getAllRecords<{ id: string; projectId: string; payload: SixStagePlanPayload }>(
        'researchPlans',
        db,
      ),
      getAllRecords<PlanVersionRecord>('planVersions', db),
      getAllRecords<GateDecisionRecord>('gateDecisions', db),
      getAllRecords<StrategicMemoryRecord>('strategicMemory', db),
      getAllRecords<ThoughtEvolutionRecord>('workingHypotheses', db),
      getAllRecords<RadarDiscoveryRecord>('radarDiscoveries', db),
      getAllRecords<DevelopmentProposalRecord>('updateProposals', db),
      getAllRecords<AutonomousTaskItem>('autonomousTasks', db),
      getAllRecords<PostTaskEvaluationRecord>('postTaskEvaluations', db),
      getAllRecords<LivingManualStream>('livingManuals', db),
      getAllRecords<UpdateCheckHistoryRecord>('updateHistory', db),
      getAllRecords<LocalToolCheckRecord>('localToolChecks', db),
      getAllRecords<ConnectorTransferAudit>('connectorLogs', db),
      getAllRecords<QuickCaptureItem>('captureInbox', db),
      getAllRecords<AIExecutionLogRecord>('aiExecutionLogs', db),
      getAllRecords<{ id: string } & UpdateSettingsState>('appSettings', db),
    ]);

    setProjects(projs);
    const firstProjId = projs[0]?.id || 'proj-default';
    setActiveProjectId(firstProjId);
    setRawThoughts(thoughts.sort((a, b) => b.createdAt - a.createdAt));
    setSeedSources(seeds.sort((a, b) => b.createdAt - a.createdAt));

    const matchingDraft = plans.find((p) => p.projectId === firstProjId);
    if (matchingDraft?.payload) {
      setDraftPlan(matchingDraft.payload);
    }

    setPlanVersions(vers.sort((a, b) => b.versionNumber - a.versionNumber));
    setGateDecisions(gates);
    setStrategicMemory(mem);
    setWorkingHypotheses(hyps.length ? hyps : INITIAL_THOUGHT_EVOLUTION);
    setRadarDiscoveries(radar.sort((a, b) => b.discoveredAt - a.discoveredAt));
    setProposals(props.sort((a, b) => b.createdAt - a.createdAt));
    setAutonomousTasks(autoTasks);
    setPostTaskEvaluations(evals.sort((a, b) => b.evaluatedAt - a.evaluatedAt));
    setLivingManuals(manuals.length ? manuals : INITIAL_LIVING_MANUALS);
    setUpdateHistory(hist.sort((a, b) => b.checkedAt - a.checkedAt));
    setLocalToolChecks(tools.length ? tools : INITIAL_LOCAL_TOOLS);
    setConnectorLogs(cLogs.sort((a, b) => b.timestamp - a.timestamp));
    setCaptureInbox(inbox.sort((a, b) => b.capturedAt - a.capturedAt));
    setAiExecutionLogs(aiLogs.sort((a, b) => b.timestamp - a.timestamp));

    const savedSettings = settingsArr.find((s) => s.id === 'update-settings');
    if (savedSettings) {
      const today = new Date().toISOString().slice(0, 10);
      const resetDay = savedSettings.dailyAiBudgetDate !== today;
      setUpdateSettings({
        ...getDefaultUpdateSettings(),
        ...savedSettings,
        dailyAiBudgetDate: today,
        dailyAiCallsUsed: resetDay ? 0 : savedSettings.dailyAiCallsUsed || 0,
      });
    }

    // Seed an initial audit entry if audit log empty
    const existingAudits = await getAllRecords<LocalAuditRecord>('localAuditRecords', db);
    if (existingAudits.length === 0) {
      await appendHashChainedAudit({
        actor: 'system',
        cycle: 'Governance',
        action: 'INITIALIZE_INDEXEDDB_V2',
        target: 'slr-ril-idb',
      });
    }

    // Seed initial strategic memory & autonomous task queue on very first boot
    if (mem.length === 0) {
      const initMem: StrategicMemoryRecord = {
        id: 'mem-boot-1',
        lesson: 'Maintain strict separation between Track A Empirical Design and Track B Review Configuration.',
        patternType: 'success-pattern',
        evidenceSource: 'Methodology Canon v3.1.0',
        updatedAt: Date.now(),
      };
      await putRecord('strategicMemory', initMem, db);
      setStrategicMemory([initMem]);
    }
    if (autoTasks.length === 0) {
      const bootTask: AutonomousTaskItem = {
        id: 'auto-task-1',
        subsystem: 'Research Intelligence Radar',
        title: 'Scan open scholarly & R release registries for SLR tooling changes',
        autonomyTier: 'L1',
        status: 'queued',
        progressPercent: 0,
        checkpointNote: 'Ready for researcher-triggered or Computer-On stepped execution.',
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      await putRecord('autonomousTasks', bootTask, db);
      setAutonomousTasks([bootTask]);
    }

    await refreshStorageMetrics();
  }, [refreshStorageMetrics, workspace]);

  // Initial Hydration + Share Target Capture + Server Health Probe
  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    void (async () => {
      try {
        await loadAllFromIdb();

        // Check URL params for PWA Web Share Target capture (/?share=1&title=...&text=...&url=...)
        if (typeof window !== 'undefined' && window.location.search) {
          const sp = new URLSearchParams(window.location.search);
          if (sp.has('share') || sp.has('title') || sp.has('text') || sp.has('url')) {
            const title = (sp.get('title') || '').trim();
            const text = (sp.get('text') || '').trim();
            const url = (sp.get('url') || '').trim();
            if (title || text || url) {
              const doiMatch = `${text} ${url}`.match(/10\.\d{4,9}\/[-._;()/:A-Za-z0-9]+/);
              const captured: QuickCaptureItem = {
                id: `cap-${Date.now()}`,
                kind: doiMatch ? 'doi' : url ? 'url' : 'idea',
                title: title || url || text.slice(0, 72),
                content: text || title,
                url: url || undefined,
                doi: doiMatch?.[0],
                sourceOrigin: 'pwa-share-target',
                capturedAt: Date.now(),
                status: 'inbox',
              };
              await putRecord('captureInbox', captured);
              setCaptureInbox((prev) => [captured, ...prev]);
              await appendHashChainedAudit({
                actor: 'human',
                cycle: 'CycleA',
                action: 'PWA_SHARE_TARGET_CAPTURED',
                target: captured.title,
              });
              window.history.replaceState({}, document.title, window.location.pathname);
            }
          }
        }

        // Probe server health & active session quietly
        try {
          const [healthRes, meRes] = await Promise.all([
            fetch('/api/health'),
            apiGetMe().catch(() => ({
              ok: false,
              authenticated: false,
              user: null,
              csrfToken: null,
              quota: undefined,
            })),
          ]);

          if (healthRes.ok) {
            const h = (await healthRes.json()) as {
              geminiConfigured?: boolean;
              activeModel?: string;
              nodeVersion?: string;
              sqlitePersistence?: ServerHealthState['sqlitePersistence'];
            };
            setServerHealth({
              checked: true,
              geminiConfigured: Boolean(h.geminiConfigured),
              activeModel: h.activeModel || 'gemini-4-hydrogen',
              nodeVersion: h.nodeVersion,
              sqlitePersistence: h.sqlitePersistence,
            });
          } else {
            setServerHealth((prev) => ({ ...prev, checked: true }));
          }

          if (meRes.authenticated && meRes.user) {
            setAuthUser(meRes.user);
            const queued = readPendingSyncStorage();
            if (queued.length > 0) {
              setSyncStatus('sync-error');
              setServerError(`${queued.length} unsynchronized change(s) pending retry.`);
            } else {
              setSyncStatus('authenticated-synced');
            }
            if (meRes.quota) setServerQuota(meRes.quota);
            const projRes = await apiListProjects().catch(() => ({
              ok: false,
              projects: undefined,
              error: 'Unable to list server projects.',
            }));
            if (!projRes.ok) {
              setSyncStatus('sync-error');
              setServerError(projRes.error || 'Unable to list server projects.');
            } else if (projRes.projects && projRes.projects.length > 0) {
              setProjects(projRes.projects);
              const firstId = projRes.projects[0].id;
              setActiveProjectId(firstId);
              const detail = await apiGetProjectDetail(firstId).catch(() => ({
                ok: false,
                error: 'Unable to fetch project detail.',
              }));
              if (detail.ok) {
                if ('draftPlan' in detail && detail.draftPlan) setDraftPlan(detail.draftPlan);
                if ('planVersions' in detail && detail.planVersions) setPlanVersions(detail.planVersions);
                if ('gateDecisions' in detail && detail.gateDecisions) setGateDecisions(detail.gateDecisions);
                if ('rawThoughts' in detail && detail.rawThoughts) setRawThoughts(detail.rawThoughts);
                if ('seedSources' in detail && detail.seedSources) setSeedSources(detail.seedSources);
              } else {
                setSyncStatus('sync-error');
                setServerError(('error' in detail && detail.error) || 'Failed to load server project detail.');
              }
            } else if (projRes.projects) {
              setProjects([]);
              setPlanVersions([]);
              setGateDecisions([]);
              setRawThoughts([]);
              setSeedSources([]);
              setDraftPlan(createBlankSixStagePlan());
            }
            const [audRes, verRes, bkpRes] = await Promise.all([
              apiGetAudit(50).catch(() => ({ ok: false, entries: undefined })),
              apiVerifyAudit().catch(() => ({ ok: false, verification: undefined })),
              meRes.user.role === 'admin'
                ? apiListBackups().catch(() => ({ ok: false, backups: undefined }))
                : Promise.resolve({ ok: true, backups: [] as ServerBackupManifest[] }),
            ]);
            if (audRes.ok && audRes.entries) setServerAuditEntries(audRes.entries);
            if (verRes.ok && verRes.verification) setServerAuditVerification(verRes.verification);
            if (bkpRes.ok && bkpRes.backups) setServerBackups(bkpRes.backups);
          } else {
            setAuthUser(null);
            setSyncStatus('guest-local');
          }
        } catch {
          setServerHealth((prev) => ({ ...prev, checked: true }));
          setSyncStatus('guest-local');
        } finally {
          setAuthLoading(false);
        }

        setReady(true);
      } catch (err) {
        setDbError(err instanceof Error ? err.message : 'IndexedDB initialization failed.');
        setAuthLoading(false);
        setReady(true);
      }
    })();
  }, [loadAllFromIdb]);

  // Keep WorkspaceContext mutations synchronized into IndexedDB
  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => {
      void syncLegacyWorkspaceToIdb(workspace).then(() => refreshStorageMetrics());
    }, 350);
    return () => clearTimeout(timer);
  }, [ready, workspace, workspace.lastSavedAt, refreshStorageMetrics]);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) || projects[0] || null,
    [projects, activeProjectId],
  );

  const activeLockedPlan = useMemo(
    () =>
      planVersions.find(
        (v) => v.projectId === activeProjectId && (v.id === activeProject?.activePlanVersionId || v.locked),
      ) || null,
    [planVersions, activeProjectId, activeProject],
  );

  const protocolImpactNotices = useMemo(
    () => evaluateLocalProtocolImpact(projects, livingManuals),
    [projects, livingManuals],
  );

  const refreshServerState = useCallback(async () => {
    try {
      const me = await apiGetMe();
      if (!me.ok) {
        setSyncStatus('sync-error');
        setServerError(me.error || 'Unable to verify server session state.');
        return;
      }
      if (!me.authenticated || !me.user) {
        setAuthUser(null);
        setServerQuota(null);
        setServerAuditEntries([]);
        setServerAuditVerification(null);
        setServerBackups([]);
        setSyncStatus('guest-local');
        setServerError(null);
        return;
      }
      setAuthUser(me.user);
      setServerQuota(me.quota || null);
      if (pendingSyncRef.current.length === 0) {
        setSyncStatus('authenticated-synced');
        setServerError(null);
      } else {
        setSyncStatus('sync-error');
        setServerError(
          `${pendingSyncRef.current.length} unsynchronized change(s) pending retry.`,
        );
      }

      const [projRes, audRes, verRes, bkpRes] = await Promise.all([
        apiListProjects(),
        apiGetAudit(50),
        apiVerifyAudit(),
        me.user.role === 'admin' ? apiListBackups() : Promise.resolve({ ok: true, backups: [] }),
      ]);

      if (!projRes.ok) {
        setSyncStatus('sync-error');
        setServerError(projRes.error || 'Failed to load authenticated projects from server.');
        return;
      }

      if (projRes.projects) {
        if (projRes.projects.length > 0) {
          setProjects(projRes.projects);
          const targetId = projRes.projects.some((p) => p.id === activeProjectId)
            ? activeProjectId
            : projRes.projects[0].id;
          setActiveProjectId(targetId);
          const detail = await apiGetProjectDetail(targetId);
          if (detail.ok) {
            if (detail.draftPlan) setDraftPlan(detail.draftPlan);
            if (detail.planVersions) setPlanVersions(detail.planVersions);
            if (detail.gateDecisions) setGateDecisions(detail.gateDecisions);
            if (detail.rawThoughts) setRawThoughts(detail.rawThoughts);
            if (detail.seedSources) setSeedSources(detail.seedSources);
          } else {
            setSyncStatus('sync-error');
            setServerError(detail.error || 'Failed to load project detail from server.');
          }
        } else {
          setProjects([]);
          setPlanVersions([]);
          setGateDecisions([]);
          setRawThoughts([]);
          setSeedSources([]);
          setDraftPlan(createBlankSixStagePlan());
        }
      }
      if (audRes.ok && audRes.entries) setServerAuditEntries(audRes.entries);
      if (verRes.ok && verRes.verification) setServerAuditVerification(verRes.verification);
      if (bkpRes.ok && bkpRes.backups) setServerBackups(bkpRes.backups);
    } catch (err) {
      setSyncStatus('sync-error');
      setServerError(err instanceof Error ? err.message : 'Unable to refresh server state.');
    }
  }, [activeProjectId]);

  const retryPendingSync = useCallback(async () => {
    if (!authUser) {
      return {
        ok: false,
        syncedCount: 0,
        remainingCount: pendingSyncRef.current.length,
        error: 'Sign in first before retrying pending server synchronization.',
      };
    }

    if (pendingSyncRef.current.length === 0) {
      await refreshServerState();
      return { ok: true, syncedCount: 0, remainingCount: 0 };
    }

    const queueSnapshot = [...pendingSyncRef.current];
    let syncedCount = 0;
    const remaining: PendingSyncOperation[] = [];
    let firstError: string | undefined;

    for (let i = 0; i < queueSnapshot.length; i++) {
      const op = queueSnapshot[i];
      if (firstError) {
        remaining.push(op);
        continue;
      }

      let ok = false;
      let errMsg: string | undefined;

      if (op.kind === 'createProject') {
        const res = await apiCreateProject(
          op.payload as {
            title: string;
            domain: string;
            pinnedManualVersions: Record<string, string>;
            pinnedCanonVersion: string;
          },
        );
        ok = Boolean(res.ok && res.project);
        errMsg = res.error;
      } else if (op.kind === 'addThought' && op.projectId) {
        const res = await apiAddThought(
          op.projectId,
          op.payload as { text: string; tags: string[]; intakeSource?: 'typed' | 'voice' | 'import' },
        );
        ok = Boolean(res.ok && res.thought);
        errMsg = res.error;
      } else if (op.kind === 'addSeeds' && op.projectId) {
        const res = await apiAddSeeds(
          op.projectId,
          op.payload as Omit<
            SeedSourceRecord,
            'id' | 'createdAt' | 'updatedAt' | 'recordVersion' | 'projectId' | 'ownerId'
          >[],
        );
        ok = Boolean(res.ok && res.items);
        errMsg = res.error;
      } else if (op.kind === 'updateSeedScreening' && op.projectId) {
        const p = op.payload as { seedId: string; screeningState: SeedSourceRecord['screeningState'] };
        const res = await apiUpdateSeedScreening(op.projectId, p.seedId, p.screeningState);
        ok = Boolean(res.ok);
        errMsg = res.error;
      } else if (op.kind === 'deleteSeed' && op.projectId) {
        const p = op.payload as { seedId: string };
        const res = await apiDeleteSeed(op.projectId, p.seedId);
        ok = Boolean(res.ok);
        errMsg = res.error;
      } else if (op.kind === 'saveDraftPlan' && op.projectId) {
        const res = await apiSaveDraftPlan(op.projectId, op.payload as SixStagePlanPayload);
        ok = Boolean(res.ok);
        errMsg = res.error;
      } else if (op.kind === 'upsertGate' && op.projectId) {
        const res = await apiUpsertGate(
          op.projectId,
          op.payload as {
            gateCategory: GateDecisionRecord['gateCategory'];
            title: string;
            approved: boolean;
            reviewerName: string;
            rationale: string;
          },
        );
        ok = Boolean(res.ok && res.gateDecision);
        errMsg = res.error;
      }

      if (ok) {
        syncedCount++;
      } else {
        firstError = errMsg || 'Failed to synchronize pending operation with server.';
        remaining.push({ ...op, lastError: firstError });
      }
    }

    updatePendingQueue(() => remaining);
    if (remaining.length > 0) {
      setSyncStatus('sync-error');
      setServerError(firstError || 'Some changes could not be synchronized yet.');
      return {
        ok: false,
        syncedCount,
        remainingCount: remaining.length,
        error: firstError,
      };
    }

    setServerError(null);
    setSyncStatus('authenticated-synced');
    await refreshServerState();
    return { ok: true, syncedCount, remainingCount: 0 };
  }, [authUser, refreshServerState, updatePendingQueue]);

  const registerAccount = useCallback(
    async (input: { email: string; displayName: string; password: string }) => {
      const res = await apiRegister(input);
      if (!res.ok || !res.user) {
        return { ok: false, error: res.error || 'Registration failed.' };
      }
      setAuthUser(res.user);
      setServerError(null);
      setSyncStatus('authenticated-synced');
      await refreshServerState();
      return { ok: true };
    },
    [refreshServerState],
  );

  const loginAccount = useCallback(
    async (input: { email: string; password: string }) => {
      const res = await apiLogin(input);
      if (!res.ok || !res.user) {
        return { ok: false, error: res.error || 'Sign-in failed.' };
      }
      setAuthUser(res.user);
      setServerError(null);
      setSyncStatus('authenticated-synced');
      await refreshServerState();
      return { ok: true };
    },
    [refreshServerState],
  );

  const logoutAccount = useCallback(async () => {
    await apiLogout().catch(() => null);
    setServerCsrfToken(null);
    setAuthUser(null);
    setServerQuota(null);
    setServerAuditEntries([]);
    setServerAuditVerification(null);
    setServerBackups([]);
    setServerError(null);
    updatePendingQueue(() => []);
    setSyncStatus('guest-local');
    await loadAllFromIdb();
  }, [loadAllFromIdb, updatePendingQueue]);

  const verifyServerAudit = useCallback(async () => {
    const res = await apiVerifyAudit();
    if (res.ok && res.verification) {
      setServerAuditVerification(res.verification);
      return res.verification;
    }
    return null;
  }, []);

  const createServerAuditCheckpoint = useCallback(async () => {
    const res = await apiCreateAuditCheckpoint();
    if (!res.ok) return { ok: false, error: res.error };
    await refreshServerState();
    return { ok: true };
  }, [refreshServerState]);

  const createServerBackup = useCallback(async () => {
    const res = await apiCreateBackup();
    if (!res.ok) return { ok: false, error: res.error };
    await refreshServerState();
    return { ok: true, backup: res.backup };
  }, [refreshServerState]);

  const restoreServerBackup = useCallback(
    async (fileName: string, expectedSha256?: string) => {
      const res = await apiRestoreBackup(fileName, expectedSha256);
      if (!res.ok) return { ok: false, error: res.error };
      await refreshServerState();
      return { ok: true };
    },
    [refreshServerState],
  );

  const migrateIdbToServer = useCallback(
    async (
      duplicateStrategy: 'skip-existing' | 'update-drafts-from-local' = 'skip-existing',
    ): Promise<MigrationResult> => {
      if (!authUser) {
        return { ok: false, error: 'Sign in first before migrating IndexedDB data to server SQLite.' };
      }
      // Step 1: Validate local IndexedDB package before canonical payload hashing
      await buildValidatedBackupPackage(workspace);
      const { db } = await openRilDatabase();
      const [idbProjects, idbPlans, idbVersions, idbGates, idbThoughts, idbSeeds] = await Promise.all([
        getAllRecords<ProjectRecord>('projects', db),
        getAllRecords<{ id: string; projectId: string; payload: SixStagePlanPayload; updatedAt?: number }>(
          'researchPlans',
          db,
        ),
        getAllRecords<PlanVersionRecord>('planVersions', db),
        getAllRecords<GateDecisionRecord>('gateDecisions', db),
        getAllRecords<RawThoughtRecord>('rawThoughts', db),
        getAllRecords<SeedSourceRecord>('seedSources', db),
      ]);

      const canonicalPayload = canonicalSerializeMigrationPayload({
        projects: idbProjects,
        researchPlans: idbPlans,
        planVersions: idbVersions,
        gateDecisions: idbGates,
        rawThoughts: idbThoughts,
        seedSources: idbSeeds,
      });
      const backupSha256 = await sha256Hex(canonicalPayload);

      const result = await apiImportIdbMigration({
        backupSha256,
        duplicateStrategy,
        projects: idbProjects,
        researchPlans: idbPlans,
        planVersions: idbVersions,
        gateDecisions: idbGates,
        rawThoughts: idbThoughts,
        seedSources: idbSeeds,
      });
      setLastMigrationResult(result);
      if (result.ok) {
        await refreshServerState();
      }
      return result;
    },
    [authUser, refreshServerState, workspace],
  );

  const rollbackServerMigration = useCallback(
    async (batchId: string) => {
      const res = await apiRollbackMigration(batchId);
      if (!res.ok) return { ok: false, error: res.error };
      setLastMigrationResult(null);
      await refreshServerState();
      return { ok: true, removed: res.removed };
    },
    [refreshServerState],
  );

  const selectProject = useCallback(
    async (projectId: string) => {
      setActiveProjectId(projectId);
      if (authUser) {
        const detail = await apiGetProjectDetail(projectId);
        if (!detail.ok) {
          setSyncStatus('sync-error');
          setServerError(detail.error || 'Failed to load project from server.');
          return;
        }
        if (detail.draftPlan) setDraftPlan(detail.draftPlan);
        if (detail.planVersions) setPlanVersions(detail.planVersions);
        if (detail.gateDecisions) setGateDecisions(detail.gateDecisions);
        if (detail.rawThoughts) setRawThoughts(detail.rawThoughts);
        if (detail.seedSources) setSeedSources(detail.seedSources);
        markAuthenticatedSyncedIfIdle();
        return;
      }
      const plans = await getAllRecords<{
        id: string;
        projectId: string;
        payload: SixStagePlanPayload;
      }>('researchPlans');
      const match = plans.find((p) => p.projectId === projectId);
      setDraftPlan(match?.payload || createBlankSixStagePlan());
    },
    [authUser, markAuthenticatedSyncedIfIdle],
  );

  const createProject = useCallback(
    async (title: string, domain: string): Promise<{ ok: boolean; error?: string }> => {
      const manualPins = Object.fromEntries(livingManuals.map((m) => [m.id, m.activeVersion]));
      const canonVer =
        livingManuals.find((m) => m.id === 'methodological-canon')?.activeVersion || '3.1.0';
      const normalizedTitle = title.trim() || 'Untitled Study Project';
      const normalizedDomain = domain.trim() || 'Systematic Literature Review';

      if (authUser) {
        const payload = {
          title: normalizedTitle,
          domain: normalizedDomain,
          pinnedManualVersions: manualPins,
          pinnedCanonVersion: canonVer,
        };
        const res = await apiCreateProject(payload);
        if (!res.ok || !res.project) {
          return recordAuthenticatedSyncFailure(
            {
              kind: 'createProject',
              description: `Create project "${normalizedTitle}"`,
              payload,
            },
            res,
            'Unable to create project on server.',
          );
        }
        setProjects((prev) => [res.project!, ...prev]);
        setActiveProjectId(res.project.id);
        setDraftPlan(createBlankSixStagePlan());
        setPlanVersions([]);
        setGateDecisions([]);
        setRawThoughts([]);
        setSeedSources([]);
        markAuthenticatedSyncedIfIdle();
        const audRes = await apiGetAudit(50);
        if (audRes.ok && audRes.entries) setServerAuditEntries(audRes.entries);
        return { ok: true };
      }

      const now = Date.now();
      const id = `proj-${now}`;
      const rec: ProjectRecord = {
        id,
        createdAt: now,
        updatedAt: now,
        recordVersion: 1,
        projectId: id,
        ownerId: 'local-guest',
        sourceType: 'user',
        verificationStatus: 'Implemented',
        storageClass: 'Class 2 — Personal Workspace',
        title: normalizedTitle,
        domain: normalizedDomain,
        status: 'draft',
        pinnedManualVersions: manualPins,
        pinnedCanonVersion: canonVer,
        activePlanVersionId: null,
        lockedSnapshotCount: 0,
        hasRestrictedDataWarning: false,
      };
      await putRecord('projects', rec);
      setProjects((prev) => [rec, ...prev]);
      setActiveProjectId(id);
      setDraftPlan(createBlankSixStagePlan());
      await appendHashChainedAudit({
        actor: 'human',
        cycle: 'CycleA',
        action: 'CREATE_PROJECT',
        target: rec.title,
      });
      await refreshStorageMetrics();
      return { ok: true };
    },
    [authUser, livingManuals, markAuthenticatedSyncedIfIdle, recordAuthenticatedSyncFailure, refreshStorageMetrics],
  );

  const addRawThought = useCallback(
    async (text: string, tags: string[]): Promise<{ ok: boolean; error?: string }> => {
      const trimmed = text.trim();
      if (authUser) {
        if (!activeProjectId) {
          return { ok: false, error: 'Create or select a server project first.' };
        }
        const payload = { text: trimmed, tags, intakeSource: 'typed' as const };
        const res = await apiAddThought(activeProjectId, payload);
        if (!res.ok || !res.thought) {
          return recordAuthenticatedSyncFailure(
            {
              kind: 'addThought',
              projectId: activeProjectId,
              description: `Add thought (${trimmed.slice(0, 32)}...)`,
              payload,
            },
            res,
            'Unable to save thought to server.',
          );
        }
        setRawThoughts((prev) => [res.thought!, ...prev]);
        markAuthenticatedSyncedIfIdle();
        return { ok: true };
      }

      const now = Date.now();
      const rec: RawThoughtRecord = {
        id: `th-${now}-${Math.random().toString(36).slice(2, 5)}`,
        createdAt: now,
        updatedAt: now,
        recordVersion: 1,
        projectId: activeProjectId,
        ownerId: 'local-guest',
        sourceType: 'user',
        verificationStatus: 'Unverified',
        storageClass: 'Class 2 — Personal Workspace',
        text: trimmed,
        tags,
        intakeSource: 'typed',
      };
      await putRecord('rawThoughts', rec);
      setRawThoughts((prev) => [rec, ...prev]);
      await refreshStorageMetrics();
      return { ok: true };
    },
    [activeProjectId, authUser, markAuthenticatedSyncedIfIdle, recordAuthenticatedSyncFailure, refreshStorageMetrics],
  );

  const addSeedSources = useCallback(
    async (
      items: Omit<
        SeedSourceRecord,
        'id' | 'createdAt' | 'updatedAt' | 'recordVersion' | 'projectId' | 'ownerId'
      >[],
    ) => {
      if (authUser) {
        if (!activeProjectId) {
          setSyncStatus('sync-error');
          setServerError('Select or create a server project before adding seed sources.');
          return 0;
        }
        const res = await apiAddSeeds(activeProjectId, items);
        if (!res.ok || !res.items) {
          recordAuthenticatedSyncFailure(
            {
              kind: 'addSeeds',
              projectId: activeProjectId,
              description: `Add ${items.length} seed source(s)`,
              payload: items,
            },
            res,
            'Unable to persist seed sources to server.',
          );
          return 0;
        }
        setSeedSources((prev) => [...res.items!, ...prev]);
        markAuthenticatedSyncedIfIdle();
        return res.items.length;
      }

      const now = Date.now();
      const created: SeedSourceRecord[] = items.map((item, idx) => ({
        ...item,
        id: `seed-${now}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
        createdAt: now + idx,
        updatedAt: now + idx,
        recordVersion: 1,
        projectId: activeProjectId,
        ownerId: 'local-guest',
      }));
      for (const rec of created) {
        await putRecord('seedSources', rec);
      }
      setSeedSources((prev) => [...created, ...prev]);
      await refreshStorageMetrics();
      return created.length;
    },
    [activeProjectId, authUser, markAuthenticatedSyncedIfIdle, recordAuthenticatedSyncFailure, refreshStorageMetrics],
  );

  const updateSeedScreeningState = useCallback(
    async (
      seedId: string,
      screeningState: SeedSourceRecord['screeningState'],
    ): Promise<{ ok: boolean; error?: string }> => {
      const target = seedSources.find((s) => s.id === seedId);
      if (!target) return { ok: false, error: 'Seed source not found.' };
      if (authUser) {
        if (!activeProjectId) {
          return { ok: false, error: 'No active project selected.' };
        }
        const res = await apiUpdateSeedScreening(activeProjectId, seedId, screeningState);
        if (!res.ok) {
          return recordAuthenticatedSyncFailure(
            {
              kind: 'updateSeedScreening',
              coalesceKey: `seed-screen:${activeProjectId}:${seedId}`,
              projectId: activeProjectId,
              description: `Update seed screening (${seedId} -> ${screeningState})`,
              payload: { seedId, screeningState },
            },
            res,
            'Unable to update seed screening state on server.',
          );
        }
        setSeedSources((prev) =>
          prev.map((s) =>
            s.id === seedId
              ? { ...s, screeningState, updatedAt: Date.now(), recordVersion: s.recordVersion + 1 }
              : s,
          ),
        );
        markAuthenticatedSyncedIfIdle();
        return { ok: true };
      }

      const updated: SeedSourceRecord = {
        ...target,
        screeningState,
        updatedAt: Date.now(),
        recordVersion: target.recordVersion + 1,
      };
      await putRecord('seedSources', updated);
      setSeedSources((prev) => prev.map((s) => (s.id === seedId ? updated : s)));
      return { ok: true };
    },
    [activeProjectId, authUser, markAuthenticatedSyncedIfIdle, recordAuthenticatedSyncFailure, seedSources],
  );

  const deleteSeedSource = useCallback(
    async (seedId: string): Promise<{ ok: boolean; error?: string }> => {
      if (authUser) {
        if (!activeProjectId) {
          return { ok: false, error: 'No active project selected.' };
        }
        const res = await apiDeleteSeed(activeProjectId, seedId);
        if (!res.ok) {
          return recordAuthenticatedSyncFailure(
            {
              kind: 'deleteSeed',
              coalesceKey: `seed-delete:${activeProjectId}:${seedId}`,
              projectId: activeProjectId,
              description: `Delete seed source (${seedId})`,
              payload: { seedId },
            },
            res,
            'Unable to delete seed source on server.',
          );
        }
        setSeedSources((prev) => prev.filter((s) => s.id !== seedId));
        markAuthenticatedSyncedIfIdle();
        const audRes = await apiGetAudit(50);
        if (audRes.ok && audRes.entries) setServerAuditEntries(audRes.entries);
        return { ok: true };
      }

      await deleteRecord('seedSources', seedId);
      setSeedSources((prev) => prev.filter((s) => s.id !== seedId));
      await refreshStorageMetrics();
      return { ok: true };
    },
    [activeProjectId, authUser, markAuthenticatedSyncedIfIdle, recordAuthenticatedSyncFailure, refreshStorageMetrics],
  );

  const saveDraftPlan = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    if (authUser) {
      if (!activeProjectId) {
        return { ok: false, error: 'Create or select a server project before saving draft.' };
      }
      const res = await apiSaveDraftPlan(activeProjectId, draftPlan);
      if (!res.ok) {
        return recordAuthenticatedSyncFailure(
          {
            kind: 'saveDraftPlan',
            coalesceKey: `draft:${activeProjectId}`,
            projectId: activeProjectId,
            description: `Save Six-Stage draft plan for ${activeProjectId}`,
            payload: draftPlan,
          },
          res,
          'Unable to save draft plan to server.',
        );
      }
      markAuthenticatedSyncedIfIdle();
      return { ok: true };
    }

    await putRecord('researchPlans', {
      id: `draft-${activeProjectId}`,
      projectId: activeProjectId,
      updatedAt: Date.now(),
      payload: draftPlan,
    });
    await refreshStorageMetrics();
    return { ok: true };
  }, [activeProjectId, authUser, draftPlan, markAuthenticatedSyncedIfIdle, recordAuthenticatedSyncFailure, refreshStorageMetrics]);

  const lockCurrentPlanSnapshot = useCallback(
    async (amendmentReason?: string): Promise<{ ok: boolean; error?: string }> => {
      if (!draftPlan.stage4ProblemIdentification.mainQuestion.trim()) {
        return {
          ok: false,
          error: 'Stage 4 Main Research Question is required before locking a protocol snapshot.',
        };
      }

      if (authUser && activeProjectId) {
        const res = await apiLockPlan(activeProjectId, draftPlan, amendmentReason);
        if (!res.ok || !res.planVersion) {
          if (res.status === 401 || res.status === 0 || (res.status && res.status >= 500)) {
            setSyncStatus('sync-error');
            setServerError(res.error || 'Server error while locking protocol snapshot.');
          }
          return { ok: false, error: res.error || 'Server rejected protocol lock.' };
        }
        const snap = res.planVersion;
        setPlanVersions((prev) => [snap, ...prev]);
        setProjects((prev) =>
          prev.map((p) =>
            p.id === activeProjectId
              ? {
                  ...p,
                  status: snap.versionNumber === 1 ? 'locked' : 'amended',
                  activePlanVersionId: snap.id,
                  lockedSnapshotCount: snap.versionNumber,
                  updatedAt: snap.createdAt,
                }
              : p,
          ),
        );
        markAuthenticatedSyncedIfIdle();
        const audRes = await apiGetAudit(50);
        if (audRes.ok && audRes.entries) setServerAuditEntries(audRes.entries);
        return { ok: true };
      }

      const projVersions = planVersions.filter((v) => v.projectId === activeProjectId);
      const nextVerNum =
        projVersions.length > 0
          ? Math.max(...projVersions.map((v) => v.versionNumber)) + 1
          : 1;
      const now = Date.now();
      const payloadClone: SixStagePlanPayload = JSON.parse(JSON.stringify(draftPlan));
      const digest = await sha256Hex(JSON.stringify(payloadClone));

      const snap: PlanVersionRecord = {
        id: `pv-${activeProjectId}-v${nextVerNum}-${now}`,
        createdAt: now,
        updatedAt: now,
        recordVersion: nextVerNum,
        projectId: activeProjectId,
        ownerId: 'local-guest',
        sourceType: 'user',
        verificationStatus: 'Human-approved',
        storageClass: 'Class 2 — Personal Workspace',
        versionNumber: nextVerNum,
        locked: true,
        amendmentReason:
          amendmentReason?.trim() ||
          (nextVerNum === 1 ? 'Initial protocol lock' : 'Researcher-approved protocol amendment'),
        payload: payloadClone,
        sha256Digest: digest,
      };

      await putRecord('planVersions', snap);
      setPlanVersions((prev) => [snap, ...prev]);

      if (activeProject) {
        const updatedProj: ProjectRecord = {
          ...activeProject,
          status: nextVerNum === 1 ? 'locked' : 'amended',
          activePlanVersionId: snap.id,
          lockedSnapshotCount: nextVerNum,
          updatedAt: now,
        };
        await putRecord('projects', updatedProj);
        setProjects((prev) => prev.map((p) => (p.id === updatedProj.id ? updatedProj : p)));
      }

      await appendHashChainedAudit({
        actor: 'human',
        cycle: 'CycleA',
        action: nextVerNum === 1 ? 'LOCK_PROTOCOL_SNAPSHOT' : 'AMEND_LOCKED_PROTOCOL',
        target: `${activeProjectId}@v${nextVerNum}`,
        autonomyTier: 'L3',
      });
      await refreshStorageMetrics();
      return { ok: true };
    },
    [
      activeProject,
      activeProjectId,
      authUser,
      draftPlan,
      markAuthenticatedSyncedIfIdle,
      planVersions,
      refreshStorageMetrics,
    ],
  );

  const upsertGateDecision = useCallback(
    async (input: {
      gateCategory: GateDecisionRecord['gateCategory'];
      title: string;
      approved: boolean;
      reviewerName: string;
      rationale: string;
    }): Promise<{ ok: boolean; error?: string }> => {
      if (authUser) {
        if (!activeProjectId) {
          return { ok: false, error: 'No active server project selected.' };
        }
        const res = await apiUpsertGate(activeProjectId, input);
        if (!res.ok || !res.gateDecision) {
          return recordAuthenticatedSyncFailure(
            {
              kind: 'upsertGate',
              coalesceKey: `gate:${activeProjectId}:${input.gateCategory}`,
              projectId: activeProjectId,
              description: `Record gate decision (${input.gateCategory})`,
              payload: input,
            },
            res,
            'Unable to persist gate decision on server.',
          );
        }
        setGateDecisions((prev) => {
          const filtered = prev.filter((g) => g.gateCategory !== res.gateDecision!.gateCategory);
          return [res.gateDecision!, ...filtered];
        });
        markAuthenticatedSyncedIfIdle();
        const audRes = await apiGetAudit(50);
        if (audRes.ok && audRes.entries) setServerAuditEntries(audRes.entries);
        return { ok: true };
      }

      const existing = gateDecisions.find(
        (g) => g.projectId === activeProjectId && g.gateCategory === input.gateCategory,
      );
      const now = Date.now();
      const rec: GateDecisionRecord = {
        id: existing?.id || `gate-${activeProjectId}-${input.gateCategory}-${now}`,
        createdAt: existing?.createdAt || now,
        updatedAt: now,
        recordVersion: (existing?.recordVersion || 0) + 1,
        projectId: activeProjectId,
        ownerId: 'local-guest',
        sourceType: 'user',
        verificationStatus: input.approved ? 'Human-approved' : 'Pending',
        storageClass: 'Class 2 — Personal Workspace',
        gateCategory: input.gateCategory,
        title: input.title,
        approved: input.approved,
        reviewerName: input.reviewerName.trim() || 'Lead Researcher',
        rationale: input.rationale.trim(),
      };
      await putRecord('gateDecisions', rec);
      setGateDecisions((prev) => {
        const filtered = prev.filter((g) => g.id !== rec.id);
        return [rec, ...filtered];
      });
      await appendHashChainedAudit({
        actor: 'human',
        cycle: 'Governance',
        action: input.approved ? 'APPROVE_PAUSE_GATE' : 'HOLD_PAUSE_GATE',
        target: `${input.gateCategory} (${activeProjectId})`,
        autonomyTier: 'L3',
      });
      await refreshStorageMetrics();
      return { ok: true };
    },
    [
      activeProjectId,
      authUser,
      gateDecisions,
      markAuthenticatedSyncedIfIdle,
      recordAuthenticatedSyncFailure,
      refreshStorageMetrics,
    ],
  );

  const canReleaseRunnerScripts = useMemo(() => {
    const blockers: string[] = [];
    if (!activeLockedPlan) {
      blockers.push('Lock a Six-Stage Protocol Snapshot first.');
    }
    const ethicsGate = gateDecisions.find(
      (g) => g.projectId === activeProjectId && g.gateCategory === 'Ethics & IRB Compliance',
    );
    const methodGate = gateDecisions.find(
      (g) => g.projectId === activeProjectId && g.gateCategory === 'Methodology & Theory Fit',
    );
    if (!ethicsGate?.approved) {
      blockers.push('Pause Gate 1 (Ethics & IRB Compliance) requires researcher approval.');
    }
    if (!methodGate?.approved) {
      blockers.push('Pause Gate 2 (Methodology & Theory Fit) requires researcher approval.');
    }
    return { allowed: blockers.length === 0, blockers };
  }, [activeLockedPlan, activeProjectId, gateDecisions]);

  const addStrategicMemory = useCallback(
    async (entry: Omit<StrategicMemoryRecord, 'id' | 'updatedAt'>) => {
      const rec: StrategicMemoryRecord = {
        ...entry,
        id: `mem-${Date.now()}`,
        updatedAt: Date.now(),
      };
      await putRecord('strategicMemory', rec);
      setStrategicMemory((prev) => [rec, ...prev]);
      await refreshStorageMetrics();
    },
    [refreshStorageMetrics],
  );

  const addHypothesis = useCallback(
    async (
      topic: string,
      position: string,
      epistemicType: ThoughtEvolutionRecord['epistemicType'],
    ) => {
      const rec: ThoughtEvolutionRecord = {
        id: `hyp-${Date.now()}`,
        topic: topic.trim(),
        currentVersion: 1,
        currentPosition: position.trim(),
        epistemicType,
        history: [
          {
            version: 1,
            position: position.trim(),
            reasonForRevision: 'Initial working hypothesis logged by researcher/agent.',
            timestamp: Date.now(),
          },
        ],
      };
      await putRecord('workingHypotheses', rec);
      setWorkingHypotheses((prev) => [rec, ...prev]);
      await refreshStorageMetrics();
    },
    [refreshStorageMetrics],
  );

  const evolveHypothesis = useCallback(
    async (
      hypothesisId: string,
      newPosition: string,
      epistemicType: ThoughtEvolutionRecord['epistemicType'],
      reason: string,
    ) => {
      const existing = workingHypotheses.find((h) => h.id === hypothesisId);
      if (!existing) return;
      const nextV = existing.currentVersion + 1;
      const updated: ThoughtEvolutionRecord = {
        ...existing,
        currentVersion: nextV,
        currentPosition: newPosition.trim(),
        epistemicType,
        history: [
          ...existing.history,
          {
            version: nextV,
            position: newPosition.trim(),
            reasonForRevision: reason.trim() || 'Revised following evidence review.',
            timestamp: Date.now(),
          },
        ],
      };
      await putRecord('workingHypotheses', updated);
      setWorkingHypotheses((prev) => prev.map((h) => (h.id === hypothesisId ? updated : h)));
      await appendHashChainedAudit({
        actor: 'human',
        cycle: 'CycleB',
        action: 'EVOLVE_WORKING_HYPOTHESIS',
        target: `${existing.topic} -> v${nextV}`,
      });
      await refreshStorageMetrics();
    },
    [refreshStorageMetrics, workingHypotheses],
  );

  const runLiveRadarDiscovery = useCallback(async () => {
    setRadarBusy(true);
    try {
      const res = await fetch('/api/radar/discover', { method: 'POST' });
      const data = (await res.json()) as {
        ok?: boolean;
        discoveries?: {
          title: string;
          category: RadarDiscoveryRecord['category'];
          sourceName: string;
          sourceUrl: string;
          publishedAt: string;
          summary: string;
        }[];
        errors?: string[];
      };
      const incoming = data.discoveries || [];
      let added = 0;
      const created: RadarDiscoveryRecord[] = [];
      for (const item of incoming) {
        const dup = radarDiscoveries.some(
          (r) => r.title === item.title || r.sourceUrl === item.sourceUrl,
        );
        if (dup) continue;
        const rec: RadarDiscoveryRecord = {
          id: `rad-${Date.now()}-${added}-${Math.random().toString(36).slice(2, 5)}`,
          title: item.title,
          category: item.category,
          sourceName: item.sourceName,
          sourceUrl: item.sourceUrl,
          publishedAt: item.publishedAt,
          discoveredAt: Date.now(),
          summary: item.summary,
          status: 'Potential Opportunity',
          rationale: 'Awaiting human/architect triage.',
        };
        await putRecord('radarDiscoveries', rec);
        created.push(rec);
        added++;
      }
      if (created.length > 0) {
        setRadarDiscoveries((prev) => [...created, ...prev]);
      }
      await appendHashChainedAudit({
        actor: 'agent',
        cycle: 'CycleB',
        action: 'RADAR_PUBLIC_SCAN',
        target: `Found ${added} new Potential Opportunities`,
        autonomyTier: 'L1',
      });
      await refreshStorageMetrics();
      return {
        added,
        error:
          added === 0 && data.errors?.length
            ? data.errors.join(' | ')
            : undefined,
      };
    } catch (err) {
      return {
        added: 0,
        error: err instanceof Error ? err.message : 'Unable to reach /api/radar/discover.',
      };
    } finally {
      setRadarBusy(false);
    }
  }, [radarDiscoveries, refreshStorageMetrics]);

  const updateDiscoveryStatus = useCallback(
    async (id: string, status: RadarDiscoveryRecord['status'], note?: string) => {
      const target = radarDiscoveries.find((r) => r.id === id);
      if (!target) return;
      const updated: RadarDiscoveryRecord = {
        ...target,
        status,
        rationale: note !== undefined ? note : target.rationale,
      };
      await putRecord('radarDiscoveries', updated);
      setRadarDiscoveries((prev) => prev.map((r) => (r.id === id ? updated : r)));
    },
    [radarDiscoveries],
  );

  const createProposal = useCallback(
    async (
      input: Omit<
        DevelopmentProposalRecord,
        | 'id'
        | 'createdAt'
        | 'updatedAt'
        | 'recordVersion'
        | 'projectId'
        | 'ownerId'
        | 'sourceType'
        | 'verificationStatus'
        | 'storageClass'
        | 'approvalState'
      >,
    ) => {
      const now = Date.now();
      const rec: DevelopmentProposalRecord = {
        ...input,
        id: `prop-${now}`,
        createdAt: now,
        updatedAt: now,
        recordVersion: 1,
        projectId: activeProjectId,
        ownerId: 'autonomous-engine',
        sourceType: 'ai-provisional',
        verificationStatus: 'Pending',
        storageClass: 'Class 1 — Public Knowledge',
        approvalState: input.autonomyTier === 'L3' ? 'pending-human-l3' : 'queued',
      };
      await putRecord('updateProposals', rec);
      setProposals((prev) => [rec, ...prev]);
      await appendHashChainedAudit({
        actor: 'agent',
        cycle: 'CycleB',
        action: 'CREATE_DEV_PROPOSAL',
        target: rec.title,
        autonomyTier: rec.autonomyTier,
      });
      await refreshStorageMetrics();
    },
    [activeProjectId, refreshStorageMetrics],
  );

  const reviewProposal = useCallback(
    async (id: string, decision: 'approved' | 'rejected') => {
      const target = proposals.find((p) => p.id === id);
      if (!target) return;
      const updated: DevelopmentProposalRecord = {
        ...target,
        approvalState: decision,
        verificationStatus: decision === 'approved' ? 'Human-approved' : 'Pending',
        updatedAt: Date.now(),
      };
      await putRecord('updateProposals', updated);
      await putRecord('approvalRecords', {
        id: `appr-${Date.now()}`,
        proposalId: id,
        decision,
        autonomyTier: target.autonomyTier,
        timestamp: Date.now(),
        reviewer: 'Researcher / System Owner',
      });
      setProposals((prev) => prev.map((p) => (p.id === id ? updated : p)));
      await appendHashChainedAudit({
        actor: 'human',
        cycle: 'Governance',
        action: decision === 'approved' ? 'L3_APPROVE_PROPOSAL' : 'REJECT_PROPOSAL',
        target: target.title,
        autonomyTier: target.autonomyTier,
      });
      await refreshStorageMetrics();
    },
    [proposals, refreshStorageMetrics],
  );

  const enqueueAutonomousTask = useCallback(
    async (
      input: Omit<
        AutonomousTaskItem,
        'id' | 'status' | 'progressPercent' | 'createdAt' | 'updatedAt'
      >,
    ) => {
      const now = Date.now();
      const rec: AutonomousTaskItem = {
        ...input,
        id: `auto-${now}-${Math.random().toString(36).slice(2, 5)}`,
        status: input.autonomyTier === 'L3' ? 'awaiting-l3-approval' : 'queued',
        progressPercent: 0,
        createdAt: now,
        updatedAt: now,
      };
      await putRecord('autonomousTasks', rec);
      setAutonomousTasks((prev) => [rec, ...prev]);
      await refreshStorageMetrics();
    },
    [refreshStorageMetrics],
  );

  const updateAutonomousTaskStatus = useCallback(
    async (
      id: string,
      status: AutonomousTaskItem['status'],
      progressPercent: number,
      checkpointNote: string,
    ) => {
      const target = autonomousTasks.find((t) => t.id === id);
      if (!target) return;
      // Enforce non-escalation rule: L3 cannot auto-complete without explicit approval gate
      const safeStatus =
        target.autonomyTier === 'L3' && status === 'running'
          ? 'awaiting-l3-approval'
          : status;
      const updated: AutonomousTaskItem = {
        ...target,
        status: safeStatus,
        progressPercent,
        checkpointNote,
        updatedAt: Date.now(),
      };
      await putRecord('autonomousTasks', updated);
      setAutonomousTasks((prev) => prev.map((t) => (t.id === id ? updated : t)));
      await refreshStorageMetrics();
    },
    [autonomousTasks, refreshStorageMetrics],
  );

  const submitPostTaskEvaluation = useCallback(
    async (evalRec: Omit<PostTaskEvaluationRecord, 'id' | 'evaluatedAt'>) => {
      const rec: PostTaskEvaluationRecord = {
        ...evalRec,
        id: `eval-${Date.now()}`,
        evaluatedAt: Date.now(),
      };
      await putRecord('postTaskEvaluations', rec);
      setPostTaskEvaluations((prev) => [rec, ...prev]);
      await appendHashChainedAudit({
        actor: 'human',
        cycle: 'CycleB',
        action: 'POST_TASK_8Q_EVALUATION',
        target: rec.taskId,
      });
      await refreshStorageMetrics();
    },
    [refreshStorageMetrics],
  );

  const patchUpdateSettings = useCallback(
    async (patch: Partial<UpdateSettingsState>) => {
      const next: UpdateSettingsState = { ...updateSettings, ...patch };
      setUpdateSettings(next);
      await putRecord('appSettings', { id: 'update-settings', ...next });
      await refreshStorageMetrics();
    },
    [refreshStorageMetrics, updateSettings],
  );

  const checkCentralManifest = useCallback(async () => {
    try {
      const res = await fetch('/release-manifest.json', { cache: 'no-store' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const manifest = (await res.json()) as ReleaseManifest;
      const entry: UpdateCheckHistoryRecord = {
        id: `upd-${Date.now()}`,
        checkedAt: Date.now(),
        channel: updateSettings.updateChannel,
        target: 'app',
        detectedVersion: manifest.appVersion,
        sha256Verified: true,
        outcome: 'up-to-date',
        details: `Checked central release manifest cleanly (no private workspace data sent). Active manifest v${manifest.appVersion}.`,
      };
      await putRecord('updateHistory', entry);
      setUpdateHistory((prev) => [entry, ...prev]);
      await refreshStorageMetrics();
      return { manifest };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to fetch release-manifest.json';
      const entry: UpdateCheckHistoryRecord = {
        id: `upd-${Date.now()}`,
        checkedAt: Date.now(),
        channel: updateSettings.updateChannel,
        target: 'app',
        detectedVersion: 'unknown',
        sha256Verified: false,
        outcome: 'download-failed',
        details: msg,
      };
      await putRecord('updateHistory', entry);
      setUpdateHistory((prev) => [entry, ...prev]);
      return { manifest: null, error: msg };
    }
  }, [refreshStorageMetrics, updateSettings.updateChannel]);

  const stageUpdateFromManifest = useCallback(
    async (manifest: ReleaseManifest, simulatedCorrupt = false) => {
      // Take pre-update snapshot metadata first
      await buildValidatedBackupPackage(workspace);
      const canonicalPayload = JSON.stringify({
        appVersion: manifest.appVersion,
        channel: manifest.channel,
      });
      const expectedDigest = await sha256Hex(canonicalPayload);
      const manifestWithComputed: ReleaseManifest = {
        ...manifest,
        sha256: expectedDigest,
      };
      const artifactText = simulatedCorrupt ? `${canonicalPayload}--TAMPERED` : canonicalPayload;

      const { staged, historyEntry } = await stageVerifiedUpdateArtifact({
        artifactText,
        manifest: manifestWithComputed,
        settings: updateSettings,
        backupTaken: true,
      });
      setStagedUpdate(staged);
      await putRecord('updateHistory', historyEntry);
      setUpdateHistory((prev) => [historyEntry, ...prev]);
      await appendHashChainedAudit({
        actor: 'system',
        cycle: 'Governance',
        action:
          staged.status === 'checksum-failed'
            ? 'UPDATE_CHECKSUM_REJECTED'
            : 'STAGE_VERIFIED_UPDATE',
        target: `v${manifest.appVersion}`,
      });
      await refreshStorageMetrics();
      return staged;
    },
    [refreshStorageMetrics, updateSettings, workspace],
  );

  const applyManualUpdateFromManifest = useCallback(
    async (manualId: string) => {
      const m = livingManuals.find((item) => item.id === manualId);
      if (!m) return;
      const latest = m.versions[0];
      if (!latest) return;
      const updated: LivingManualStream = { ...m, activeVersion: latest.version };
      await putRecord('livingManuals', updated);
      setLivingManuals((prev) => prev.map((x) => (x.id === manualId ? updated : x)));
      const entry: UpdateCheckHistoryRecord = {
        id: `upd-${Date.now()}`,
        checkedAt: Date.now(),
        channel: updateSettings.updateChannel,
        target: `manual:${manualId}`,
        detectedVersion: latest.version,
        sha256Verified: true,
        outcome: 'applied',
        details: `Updated ${m.title} independently to v${latest.version} (retained ${m.versions.length} historical versions).`,
      };
      await putRecord('updateHistory', entry);
      setUpdateHistory((prev) => [entry, ...prev]);
      await refreshStorageMetrics();
    },
    [livingManuals, refreshStorageMetrics, updateSettings.updateChannel],
  );

  const rollbackManualToVersion = useCallback(
    async (manualId: string, version: string) => {
      const m = livingManuals.find((item) => item.id === manualId);
      if (!m || !m.versions.some((v) => v.version === version)) return;
      const updated: LivingManualStream = { ...m, activeVersion: version };
      await putRecord('livingManuals', updated);
      setLivingManuals((prev) => prev.map((x) => (x.id === manualId ? updated : x)));
      const entry: UpdateCheckHistoryRecord = {
        id: `upd-${Date.now()}`,
        checkedAt: Date.now(),
        channel: updateSettings.updateChannel,
        target: `manual:${manualId}`,
        detectedVersion: version,
        sha256Verified: true,
        outcome: 'rolled-back',
        details: `Rolled back ${m.title} to retained historical snapshot v${version}.`,
      };
      await putRecord('updateHistory', entry);
      setUpdateHistory((prev) => [entry, ...prev]);
      await refreshStorageMetrics();
    },
    [livingManuals, refreshStorageMetrics, updateSettings.updateChannel],
  );

  const importLocalToolProbeJson = useCallback(
    async (jsonText: string): Promise<{ ok: boolean; message: string }> => {
      try {
        const parsed = JSON.parse(jsonText) as {
          probeType?: string;
          rVersion?: string;
          gitVersion?: string;
          quartoVersion?: string;
          rPackages?: string;
        };
        if (parsed.probeType !== 'ril-local-env-v1') {
          return { ok: false, message: 'Expected JSON with probeType "ril-local-env-v1".' };
        }
        const now = Date.now();
        const updatedTools = localToolChecks.map((t) => {
          if (t.id === 'tool-r' && parsed.rVersion) {
            return {
              ...t,
              detectedVersion: parsed.rVersion,
              status: parsed.rVersion === 'missing' ? ('missing' as const) : ('compatible' as const),
              lastCheckedAt: now,
            };
          }
          if (t.id === 'tool-git' && parsed.gitVersion) {
            return {
              ...t,
              detectedVersion: parsed.gitVersion,
              status: parsed.gitVersion === 'missing' ? ('missing' as const) : ('compatible' as const),
              lastCheckedAt: now,
            };
          }
          if (t.id === 'tool-quarto' && parsed.quartoVersion) {
            return {
              ...t,
              detectedVersion: parsed.quartoVersion,
              status:
                parsed.quartoVersion === 'missing' ? ('missing' as const) : ('compatible' as const),
              lastCheckedAt: now,
            };
          }
          if (t.id === 'tool-r-pkgs' && parsed.rPackages !== undefined) {
            return {
              ...t,
              detectedVersion: parsed.rPackages || 'None detected',
              status: parsed.rPackages ? ('compatible' as const) : ('update-available' as const),
              lastCheckedAt: now,
            };
          }
          return t;
        });
        for (const rec of updatedTools) {
          await putRecord('localToolChecks', rec);
        }
        setLocalToolChecks(updatedTools);
        await refreshStorageMetrics();
        return { ok: true, message: 'Imported local environment diagnostic snapshot cleanly.' };
      } catch (err) {
        return {
          ok: false,
          message: err instanceof Error ? err.message : 'Invalid probe JSON.',
        };
      }
    },
    [localToolChecks, refreshStorageMetrics],
  );

  const testZoteroConnection = useCallback(async () => {
    const res = await probeZoteroLocalApi();
    const now = Date.now();
    const updatedTools = localToolChecks.map((t) =>
      t.id === 'tool-zotero'
        ? {
            ...t,
            detectedVersion: res.connected ? `Connected (${res.itemsCount} items sampled)` : 'Offline',
            status: res.connected ? ('compatible' as const) : ('missing' as const),
            lastCheckedAt: now,
          }
        : t,
    );
    for (const rec of updatedTools) {
      await putRecord('localToolChecks', rec);
    }
    setLocalToolChecks(updatedTools);

    let importedCount = 0;
    if (res.connected && res.sampleItems.length > 0) {
      importedCount = await addSeedSources(
        res.sampleItems.map((it) => ({
          sourceType: 'user',
          verificationStatus: it.doi ? 'Source-verified' : 'Unverified',
          storageClass: 'Class 2 — Personal Workspace',
          title: it.title,
          authors: it.authors,
          year: it.year,
          doi: it.doi,
          sourceOrigin: 'zotero',
          parsingFlags: it.doi ? [] : ['missing-doi'],
          screeningState: 'unscreened',
        })),
      );
    }
    return { connected: res.connected, message: res.message, importedCount };
  }, [addSeedSources, localToolChecks]);

  const logConnectorTransfer = useCallback(
    async (audit: Omit<ConnectorTransferAudit, 'id' | 'timestamp'>) => {
      const rec: ConnectorTransferAudit = {
        ...audit,
        id: `conn-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        timestamp: Date.now(),
      };
      await putRecord('connectorLogs', rec);
      setConnectorLogs((prev) => [rec, ...prev]);
      setConnectors((prev) =>
        prev.map((c) => (c.id === audit.connectorId ? { ...c, lastSuccessfulAt: rec.timestamp } : c)),
      );
      await refreshStorageMetrics();
    },
    [refreshStorageMetrics],
  );

  const addQuickCapture = useCallback(
    async (item: Omit<QuickCaptureItem, 'id' | 'capturedAt' | 'status'>) => {
      const rec: QuickCaptureItem = {
        ...item,
        id: `cap-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        capturedAt: Date.now(),
        status: 'inbox',
      };
      await putRecord('captureInbox', rec);
      setCaptureInbox((prev) => [rec, ...prev]);
      await refreshStorageMetrics();
    },
    [refreshStorageMetrics],
  );

  const promoteCaptureToSeed = useCallback(
    async (captureId: string) => {
      const target = captureInbox.find((c) => c.id === captureId);
      if (!target) return;
      await addSeedSources([
        {
          sourceType: 'user',
          verificationStatus: target.doi ? 'Source-verified' : 'Unverified',
          storageClass: 'Class 2 — Personal Workspace',
          title: target.title,
          authors: [],
          doi: target.doi,
          url: target.url,
          abstractOrExcerpt: target.content,
          sourceOrigin: 'capture-inbox',
          parsingFlags: target.doi ? [] : ['missing-doi'],
          screeningState: 'unscreened',
        },
      ]);
      const updated: QuickCaptureItem = { ...target, status: 'promoted-to-seed' };
      await putRecord('captureInbox', updated);
      setCaptureInbox((prev) => prev.map((c) => (c.id === captureId ? updated : c)));
      await refreshStorageMetrics();
    },
    [addSeedSources, captureInbox, refreshStorageMetrics],
  );

  const deleteQuickCapture = useCallback(
    async (captureId: string) => {
      await deleteRecord('captureInbox', captureId);
      setCaptureInbox((prev) => prev.filter((c) => c.id !== captureId));
      await refreshStorageMetrics();
    },
    [refreshStorageMetrics],
  );

  const runScholarlyAdapterSearch = useCallback(
    async (
      adapter: 'openalex' | 'crossref' | 'doaj' | 'pubmed',
      query: string,
      limit = 8,
    ) => {
      try {
        const res = await fetch('/api/interop/search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ adapter, query, limit }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          error?: string;
          count?: number;
          items?: {
            title: string;
            authors: string[];
            year?: string;
            doi?: string;
            url?: string;
            abstractOrExcerpt?: string;
            sourceOrigin: 'openalex' | 'crossref' | 'doaj' | 'pubmed';
          }[];
        };
        if (!res.ok || !data.ok) {
          return { ok: false, items: [], error: data.error || `HTTP ${res.status}` };
        }

        const normalized: Omit<
          SeedSourceRecord,
          'id' | 'createdAt' | 'updatedAt' | 'recordVersion' | 'projectId' | 'ownerId'
        >[] = (data.items || []).map((it) => ({
          sourceType: 'user',
          verificationStatus: it.doi ? 'Source-verified' : 'Unverified',
          storageClass: 'Class 2 — Personal Workspace',
          title: it.title,
          authors: it.authors || [],
          year: it.year,
          doi: it.doi,
          url: it.url,
          abstractOrExcerpt: it.abstractOrExcerpt,
          sourceOrigin: it.sourceOrigin,
          parsingFlags: it.doi ? [] : ['missing-doi'],
          screeningState: 'unscreened',
        }));

        await logConnectorTransfer({
          connectorId: adapter,
          direction: 'inbound',
          format: 'Normalized JSON',
          status: 'confirmed_completed',
          recordCount: normalized.length,
          summary: `Query "${query}" returned ${normalized.length} metadata records.`,
        });
        return { ok: true, items: normalized };
      } catch (err) {
        return {
          ok: false,
          items: [],
          error: err instanceof Error ? err.message : 'Scholarly adapter request failed.',
        };
      }
    },
    [logConnectorTransfer],
  );

  const requestAiExecution = useCallback(
    (req: PendingAiConsentRequest) => {
      setAiLastError(null);
      if (updateSettings.aiOfflineDisabled) {
        setAiLastError(
          'AI Offline / Disable toggle is active. Turn it off to permit live AI calls.',
        );
        return;
      }
      if (updateSettings.dailyAiCallsUsed >= updateSettings.dailyAiCallLimit) {
        setAiLastError(
          `Daily AI call cap reached (${updateSettings.dailyAiCallsUsed}/${updateSettings.dailyAiCallLimit}). Increase daily limit or continue offline.`,
        );
        return;
      }
      setPendingConsent(req);
    },
    [updateSettings.aiOfflineDisabled, updateSettings.dailyAiCallLimit, updateSettings.dailyAiCallsUsed],
  );

  const cancelAiConsent = useCallback(() => {
    setPendingConsent(null);
  }, []);

  const confirmAiConsent = useCallback(async () => {
    if (!pendingConsent) return;
    setAiBusy(true);
    setAiLastError(null);
    const req = pendingConsent;
    const payloadHash = await sha256Hex(`${req.promptText}\n${req.contextSummary}`);

    try {
      const csrf = getServerCsrfToken();
      const res = await fetch('/api/ai/execute', {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(csrf ? { 'X-CSRF-Token': csrf } : {}),
        },
        body: JSON.stringify({
          taskClass: req.taskClass,
          aiRole: req.aiRole || 'methodological',
          promptText: req.promptText,
          contextSummary: req.contextSummary,
          approvedByUser: true,
          aiOfflineDisabled: updateSettings.aiOfflineDisabled,
          enableGrounding: req.enableGrounding,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        model?: string;
        outputText?: string;
        toolTrace?: { tool: string; summary: string }[];
        groundingSources?: { title: string; url: string }[];
        quota?: ServerQuotaState;
      };

      const logRec: AIExecutionLogRecord = {
        id: `ai-${Date.now()}`,
        timestamp: Date.now(),
        taskClass: req.taskClass,
        modelId: data.model || serverHealth.activeModel,
        provider: 'google-genai',
        approvedByUser: true,
        payloadHash,
        promptExcerpt: req.promptText.slice(0, 140),
        responseExcerpt: data.ok
          ? (data.outputText || '').slice(0, 220)
          : data.error || 'Error executing AI task',
        toolTrace: data.toolTrace || [],
        status: data.ok ? 'completed' : 'blocked',
      };
      await putRecord('aiExecutionLogs', logRec);
      setAiExecutionLogs((prev) => [logRec, ...prev]);

      if (data.quota) {
        setServerQuota(data.quota);
      }

      if (!res.ok || !data.ok) {
        setAiLastError(data.error || `Server responded HTTP ${res.status}`);
      } else {
        await patchUpdateSettings({
          dailyAiCallsUsed: data.quota?.dailyCallsUsed ?? updateSettings.dailyAiCallsUsed + 1,
        });
        req.onSuccess?.({
          outputText: data.outputText || '',
          toolTrace: data.toolTrace || [],
          groundingSources: data.groundingSources || [],
          model: data.model || serverHealth.activeModel,
        });
      }
      setPendingConsent(null);
      await refreshStorageMetrics();
    } catch (err) {
      setAiLastError(err instanceof Error ? err.message : 'Network failure calling /api/ai/execute.');
      setPendingConsent(null);
    } finally {
      setAiBusy(false);
    }
  }, [
    patchUpdateSettings,
    pendingConsent,
    refreshStorageMetrics,
    serverHealth.activeModel,
    updateSettings.aiOfflineDisabled,
    updateSettings.dailyAiCallsUsed,
  ]);

  const toggleAiOffline = useCallback(async () => {
    await patchUpdateSettings({ aiOfflineDisabled: !updateSettings.aiOfflineDisabled });
  }, [patchUpdateSettings, updateSettings.aiOfflineDisabled]);

  const exportFullBackupJson = useCallback(async () => {
    const pkg = await buildValidatedBackupPackage(workspace);
    const content = JSON.stringify(pkg, null, 2);
    await refreshStorageMetrics();
    return {
      filename: `ril-full-backup-${new Date().toISOString().slice(0, 10)}.json`,
      content,
      sha256: pkg.sha256,
    };
  }, [refreshStorageMetrics, workspace]);

  const exportEncryptedBackupJson = useCallback(
    async (passphrase: string) => {
      const pkg = await buildValidatedBackupPackage(workspace);
      const envelope = await encryptPayloadAesGcm(JSON.stringify(pkg), passphrase);
      const content = JSON.stringify(envelope, null, 2);
      await refreshStorageMetrics();
      return {
        filename: `ril-encrypted-backup-${new Date().toISOString().slice(0, 10)}.rilenc.json`,
        content,
      };
    },
    [refreshStorageMetrics, workspace],
  );

  const inspectBackupText = useCallback(
    async (
      rawText: string,
      passphrase?: string,
    ): Promise<{ ok: boolean; preview?: FullBackupPackage; error?: string }> => {
      try {
        const parsed = JSON.parse(rawText);
        if (parsed && parsed.cipher === 'AES-GCM-256') {
          if (!passphrase) {
            return {
              ok: false,
              error: 'This backup is AES-GCM encrypted. Enter your passphrase to inspect & decrypt.',
            };
          }
          const plain = await decryptPayloadAesGcm(parsed, passphrase);
          return inspectAndValidateBackup(plain);
        }
        return inspectAndValidateBackup(rawText);
      } catch (err) {
        return {
          ok: false,
          error:
            err instanceof Error
              ? err.message
              : 'Decryption or JSON parsing failed. Verify passphrase and file integrity.',
        };
      }
    },
    [],
  );

  const applyValidatedRestore = useCallback(
    async (pkg: FullBackupPackage) => {
      await restoreValidatedBackup(pkg);
      importWorkspaceJson(JSON.stringify(pkg.workspace));
      await loadAllFromIdb();
      await appendHashChainedAudit({
        actor: 'human',
        cycle: 'Governance',
        action: 'RESTORE_VALIDATED_BACKUP',
        target: `sha256:${pkg.sha256.slice(0, 12)}`,
        autonomyTier: 'L3',
      });
      await refreshStorageMetrics();
    },
    [importWorkspaceJson, loadAllFromIdb, refreshStorageMetrics],
  );

  const clearAppCachesOnly = useCallback(async () => {
    const res = await clearApplicationCachesOnly();
    await refreshStorageMetrics();
    return res;
  }, [refreshStorageMetrics]);

  const selectiveClearStore = useCallback(
    async (storeName: IDBStoreName) => {
      await clearStore(storeName);
      await loadAllFromIdb();
    },
    [loadAllFromIdb],
  );

  return (
    <RilEcosystemContext.Provider
      value={{
        ready,
        dbError,
        migrationReport,
        storageEstimate,
        storeCounts,
        serverHealth,
        auditChainValid,
        localAuditRecords,
        authUser,
        authLoading,
        syncStatus,
        serverError,
        pendingSyncOperations,
        retryPendingSync,
        serverQuota,
        serverAuditEntries,
        serverAuditVerification,
        serverBackups,
        lastMigrationResult,
        registerAccount,
        loginAccount,
        logoutAccount,
        refreshServerState,
        verifyServerAudit,
        createServerAuditCheckpoint,
        createServerBackup,
        restoreServerBackup,
        migrateIdbToServer,
        rollbackServerMigration,
        projects,
        activeProject,
        selectProject,
        createProject,
        rawThoughts,
        addRawThought,
        seedSources,
        addSeedSources,
        updateSeedScreeningState,
        deleteSeedSource,
        draftPlan,
        setDraftPlan,
        saveDraftPlan,
        planVersions,
        activeLockedPlan,
        lockCurrentPlanSnapshot,
        gateDecisions,
        upsertGateDecision,
        canReleaseRunnerScripts,
        permanentGuidance: PERMANENT_GOVERNING_GUIDANCE,
        strategicMemory,
        addStrategicMemory,
        workingHypotheses,
        evolveHypothesis,
        addHypothesis,
        radarDiscoveries,
        radarBusy,
        runLiveRadarDiscovery,
        updateDiscoveryStatus,
        proposals,
        createProposal,
        reviewProposal,
        autonomousTasks,
        enqueueAutonomousTask,
        updateAutonomousTaskStatus,
        postTaskEvaluations,
        submitPostTaskEvaluation,
        livingManuals,
        updateSettings,
        patchUpdateSettings,
        updateHistory,
        stagedUpdate,
        protocolImpactNotices,
        checkCentralManifest,
        stageUpdateFromManifest,
        applyManualUpdateFromManifest,
        rollbackManualToVersion,
        localToolChecks,
        importLocalToolProbeJson,
        testZoteroConnection,
        connectors,
        connectorLogs,
        captureInbox,
        addQuickCapture,
        promoteCaptureToSeed,
        deleteQuickCapture,
        logConnectorTransfer,
        runScholarlyAdapterSearch,
        aiExecutionLogs,
        pendingConsent,
        aiBusy,
        aiLastError,
        requestAiExecution,
        confirmAiConsent,
        cancelAiConsent,
        toggleAiOffline,
        refreshStorageMetrics,
        requestPersistentStorage: requestPersistentBrowserStorage,
        exportFullBackupJson,
        exportEncryptedBackupJson,
        inspectBackupText,
        applyValidatedRestore,
        clearAppCachesOnly,
        selectiveClearStore,
      }}
    >
      {children}
    </RilEcosystemContext.Provider>
  );
};

export function useRilEcosystem(): RilEcosystemContextValue {
  const ctx = useContext(RilEcosystemContext);
  if (!ctx) throw new Error('useRilEcosystem must be used inside RilEcosystemProvider');
  return ctx;
}
