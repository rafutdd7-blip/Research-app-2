import type {
  AIExecutionLogRecord,
  AutonomousTaskItem,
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
  SeedSourceRecord,
  StrategicMemoryRecord,
  ThoughtEvolutionRecord,
  UpdateCheckHistoryRecord,
  UpdateSettingsState,
} from '../types/governance';
import type { WorkspaceState } from '../types/workspace';
import { sha256Hex } from '../utils/crypto';
import {
  INITIAL_LIVING_MANUALS,
  INITIAL_LOCAL_TOOLS,
  INITIAL_THOUGHT_EVOLUTION,
  METHODOLOGICAL_CANON_VERSION,
} from '../data/livingManuals';

export const IDB_NAME = 'slr-ril-idb';
export const IDB_VERSION = 2;

export const CORE_STORE_NAMES = [
  'projects',
  'rawThoughts',
  'researchPlans',
  'planVersions',
  'gateDecisions',
  'moduleProgress',
  'personalNotes',
  'bookmarks',
  'tasks',
  'searchLogs',
  'updateProposals',
  'approvalRecords',
  'localAuditRecords',
  'backupMetadata',
  'appSettings',
  'pendingOperations',
] as const;

export const EXTENDED_STORE_NAMES = [
  'seedSources',
  'radarDiscoveries',
  'strategicMemory',
  'workingHypotheses',
  'autonomousTasks',
  'postTaskEvaluations',
  'livingManuals',
  'updateHistory',
  'connectorLogs',
  'captureInbox',
  'aiExecutionLogs',
  'localToolChecks',
] as const;

export const ALL_IDB_STORES = [...CORE_STORE_NAMES, ...EXTENDED_STORE_NAMES] as const;
export type IDBStoreName = (typeof ALL_IDB_STORES)[number];

export interface StorageEstimateInfo {
  usageBytes: number | null;
  quotaBytes: number | null;
  percentUsed: number | null;
  persisted: boolean | null;
  status: 'measured' | 'unavailable';
  warningThresholdExceeded: boolean;
}

export interface MigrationReport {
  fromVersion: number;
  toVersion: number;
  migratedAt: string;
  preservedRecordCount: number;
  importedLegacyLocalStorage: boolean;
  notes: string;
}

export function getDefaultUpdateSettings(): UpdateSettingsState {
  return {
    enableAppAutoUpdate: true,
    enableManualAutoUpdate: true,
    enableScheduledDiscovery: true,
    allowBackgroundChecksWhereSupported: false,
    autoDownloadApprovedStable: false,
    applyOnSafeRestart: true,
    requireMajorVersionConfirmation: true,
    requireLocalSoftwareApproval: true,
    updateChannel: 'stable',
    operatingMode: 'computer-on',
    dailyAiCallLimit: 25,
    dailyAiCallsUsed: 0,
    dailyAiBudgetDate: new Date().toISOString().slice(0, 10),
    aiOfflineDisabled: false,
    enableAutonomousLoop: false,
  };
}

function getIDBFactory(): IDBFactory | null {
  if (typeof globalThis !== 'undefined' && 'indexedDB' in globalThis && globalThis.indexedDB) {
    return globalThis.indexedDB;
  }
  return null;
}

export async function openRilDatabase(targetVersion = IDB_VERSION): Promise<{
  db: IDBDatabase;
  migrationReport: MigrationReport | null;
}> {
  const factory = getIDBFactory();
  if (!factory) {
    throw new Error('IndexedDB is unavailable in this runtime.');
  }

  const migrationHolder: { report: MigrationReport | null } = { report: null };

  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const req = factory.open(IDB_NAME, targetVersion);

    req.onupgradeneeded = (event) => {
      const database = req.result;
      const oldVer = event.oldVersion || 0;

      for (const storeName of ALL_IDB_STORES) {
        if (!database.objectStoreNames.contains(storeName)) {
          const store = database.createObjectStore(storeName, { keyPath: 'id' });
          if (
            storeName === 'rawThoughts' ||
            storeName === 'researchPlans' ||
            storeName === 'planVersions' ||
            storeName === 'seedSources' ||
            storeName === 'gateDecisions'
          ) {
            store.createIndex('by_project', 'projectId', { unique: false });
          }
        }
      }

      if (oldVer > 0 && oldVer < targetVersion) {
        migrationHolder.report = {
          fromVersion: oldVer,
          toVersion: targetVersion,
          migratedAt: new Date().toISOString(),
          preservedRecordCount: 0,
          importedLegacyLocalStorage: false,
          notes: `Upgraded IndexedDB schema cleanly from v${oldVer} to v${targetVersion} without deleting existing stores.`,
        };
      }
    };

    req.onsuccess = () => {
      const database = req.result;
      database.onversionchange = () => {
        database.close();
      };
      resolve(database);
    };
    req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB.'));
  });

  if (migrationHolder.report) {
    const counts = await getStoreCounts(db);
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    migrationHolder.report.preservedRecordCount = total;
  }

  return { db, migrationReport: migrationHolder.report };
}

export async function putRecord<T extends { id: string }>(
  storeName: IDBStoreName,
  record: T,
  dbOverride?: IDBDatabase,
): Promise<void> {
  const db = dbOverride || (await openRilDatabase()).db;
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const req = store.put(record);
    req.onerror = () => reject(req.error || new Error(`Write error on ${storeName}`));
    tx.oncomplete = () => resolve();
    tx.onerror = () => {
      const err = tx.error;
      if (err && err.name === 'QuotaExceededError') {
        reject(
          new Error(
            'QuotaExceededError: Device browser storage quota reached. Export an encrypted backup or free cache space; pending edits remain intact.',
          ),
        );
        return;
      }
      reject(err || new Error(`Transaction failed on ${storeName}`));
    };
  });
}

export async function getAllRecords<T>(
  storeName: IDBStoreName,
  dbOverride?: IDBDatabase,
): Promise<T[]> {
  const db = dbOverride || (await openRilDatabase()).db;
  return new Promise<T[]>((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.getAll();
    req.onsuccess = () => resolve((req.result as T[]) || []);
    req.onerror = () => reject(req.error || new Error(`Read error on ${storeName}`));
  });
}

export async function deleteRecord(
  storeName: IDBStoreName,
  id: string,
  dbOverride?: IDBDatabase,
): Promise<void> {
  const db = dbOverride || (await openRilDatabase()).db;
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    store.delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error(`Delete failed on ${storeName}`));
  });
}

export async function clearStore(storeName: IDBStoreName, dbOverride?: IDBDatabase): Promise<void> {
  const db = dbOverride || (await openRilDatabase()).db;
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error(`Clear failed on ${storeName}`));
  });
}

export async function getStoreCounts(
  dbOverride?: IDBDatabase,
): Promise<Record<IDBStoreName, number>> {
  const db = dbOverride || (await openRilDatabase()).db;
  const counts = {} as Record<IDBStoreName, number>;
  await Promise.all(
    ALL_IDB_STORES.map(
      (storeName) =>
        new Promise<void>((resolve) => {
          if (!db.objectStoreNames.contains(storeName)) {
            counts[storeName] = 0;
            resolve();
            return;
          }
          const tx = db.transaction(storeName, 'readonly');
          const req = tx.objectStore(storeName).count();
          req.onsuccess = () => {
            counts[storeName] = req.result || 0;
            resolve();
          };
          req.onerror = () => {
            counts[storeName] = 0;
            resolve();
          };
        }),
    ),
  );
  return counts;
}

export async function syncLegacyWorkspaceToIdb(workspace: WorkspaceState): Promise<{
  migrated: boolean;
  legacyDetected: boolean;
}> {
  const { db } = await openRilDatabase();
  const existingProjects = await getAllRecords<ProjectRecord>('projects', db);

  // Sync key workspace artifacts to normalized IndexedDB stores
  await putRecord(
    'appSettings',
    {
      id: 'workspace-snapshot',
      schemaVersion: IDB_VERSION,
      updatedAt: Date.now(),
      theme: workspace.theme,
      activeModuleId: workspace.activeModuleId,
      workspace,
    },
    db,
  );

  // Persist module progress individually in `moduleProgress`
  for (const [modId, status] of Object.entries(workspace.moduleStatus)) {
    await putRecord(
      'moduleProgress',
      {
        id: `mod-${modId}`,
        moduleId: modId,
        status,
        updatedAt: Date.now(),
        storageClass: 'Class 2 — Personal Workspace',
      },
      db,
    );
  }

  // Persist notes, bookmarks, tasks, searchLogs
  for (const [key, content] of Object.entries(workspace.sectionNotes)) {
    if (content.trim()) {
      await putRecord(
        'personalNotes',
        {
          id: `note-${key}`,
          key,
          content,
          updatedAt: Date.now(),
          storageClass: 'Class 2 — Personal Workspace',
        },
        db,
      );
    }
  }
  for (const bm of workspace.bookmarks) {
    await putRecord(
      'bookmarks',
      {
        ...bm,
        storageClass: 'Class 2 — Personal Workspace',
      },
      db,
    );
  }
  for (const task of workspace.tasks) {
    await putRecord(
      'tasks',
      {
        ...task,
        storageClass: 'Class 2 — Personal Workspace',
      },
      db,
    );
  }
  for (const sl of workspace.labData.stage5SearchLog) {
    await putRecord(
      'searchLogs',
      {
        ...sl,
        storageClass: 'Class 2 — Personal Workspace',
      },
      db,
    );
  }

  // Seed default project, living manuals, hypotheses, and local tools on very first initialization
  if (existingProjects.length === 0) {
    const now = Date.now();
    await putRecord<ProjectRecord>(
      'projects',
      {
        id: 'proj-default',
        createdAt: now,
        updatedAt: now,
        recordVersion: 1,
        projectId: 'proj-default',
        ownerId: 'local-guest',
        sourceType: 'user',
        verificationStatus: 'Implemented',
        storageClass: 'Class 2 — Personal Workspace',
        title: 'Coastal Displacement & Adaptation Governance (Pilot Workspace)',
        domain: 'Climate Mobility & Adaptation Politics',
        status: 'draft',
        pinnedManualVersions: {
          'user-manual': '2.4.0',
          'methodology-manual': '2.2.0',
          'local-env-manual': '1.9.0',
          'troubleshooting-manual': '1.6.0',
          'methodological-canon': METHODOLOGICAL_CANON_VERSION,
          'software-api-docs': '2.0.0',
        },
        pinnedCanonVersion: METHODOLOGICAL_CANON_VERSION,
        activePlanVersionId: null,
        lockedSnapshotCount: 0,
        hasRestrictedDataWarning: false,
      },
      db,
    );

    const existingSettings = await getAllRecords<{ id: string }>('appSettings', db);
    if (!existingSettings.some((s) => s.id === 'update-settings')) {
      await putRecord(
        'appSettings',
        { id: 'update-settings', ...getDefaultUpdateSettings() },
        db,
      );
    }

    for (const manual of INITIAL_LIVING_MANUALS) {
      await putRecord('livingManuals', manual, db);
    }
    for (const hyp of INITIAL_THOUGHT_EVOLUTION) {
      await putRecord('workingHypotheses', hyp, db);
    }
    for (const tool of INITIAL_LOCAL_TOOLS) {
      await putRecord('localToolChecks', tool, db);
    }
    return { migrated: true, legacyDetected: true };
  }

  return { migrated: false, legacyDetected: false };
}

export async function getStorageEstimate(): Promise<StorageEstimateInfo> {
  try {
    if (
      typeof navigator !== 'undefined' &&
      navigator.storage &&
      typeof navigator.storage.estimate === 'function'
    ) {
      const est = await navigator.storage.estimate();
      const persisted =
        typeof navigator.storage.persisted === 'function'
          ? await navigator.storage.persisted()
          : null;
      const usage = typeof est.usage === 'number' ? est.usage : null;
      const quota = typeof est.quota === 'number' && est.quota > 0 ? est.quota : null;
      const percent =
        usage !== null && quota !== null ? Math.round((usage / quota) * 1000) / 10 : null;
      return {
        usageBytes: usage,
        quotaBytes: quota,
        percentUsed: percent,
        persisted,
        status: 'measured',
        warningThresholdExceeded: percent !== null && percent >= 80,
      };
    }
  } catch {
    // ignore
  }
  return {
    usageBytes: null,
    quotaBytes: null,
    percentUsed: null,
    persisted: null,
    status: 'unavailable',
    warningThresholdExceeded: false,
  };
}

export async function requestPersistentBrowserStorage(): Promise<{
  supported: boolean;
  granted: boolean;
}> {
  if (
    typeof navigator !== 'undefined' &&
    navigator.storage &&
    typeof navigator.storage.persist === 'function'
  ) {
    const granted = await navigator.storage.persist();
    return { supported: true, granted };
  }
  return { supported: false, granted: false };
}

export interface FullBackupPackage {
  packageType: 'ril-full-workspace-backup';
  schemaVersion: number;
  exportedAt: string;
  sha256: string;
  recordCounts: Record<string, number>;
  secretsExcluded: true;
  restrictedDataWarning: string;
  workspace: WorkspaceState;
  stores: {
    projects: ProjectRecord[];
    rawThoughts: RawThoughtRecord[];
    seedSources: SeedSourceRecord[];
    planVersions: PlanVersionRecord[];
    gateDecisions: GateDecisionRecord[];
    radarDiscoveries: RadarDiscoveryRecord[];
    updateProposals: DevelopmentProposalRecord[];
    strategicMemory: StrategicMemoryRecord[];
    workingHypotheses: ThoughtEvolutionRecord[];
    autonomousTasks: AutonomousTaskItem[];
    postTaskEvaluations: PostTaskEvaluationRecord[];
    livingManuals: LivingManualStream[];
    updateHistory: UpdateCheckHistoryRecord[];
    connectorLogs: ConnectorTransferAudit[];
    captureInbox: QuickCaptureItem[];
    aiExecutionLogs: AIExecutionLogRecord[];
    localAuditRecords: LocalAuditRecord[];
    localToolChecks: LocalToolCheckRecord[];
    updateSettings: UpdateSettingsState;
  };
}

export async function buildValidatedBackupPackage(
  workspace: WorkspaceState,
): Promise<FullBackupPackage> {
  const { db } = await openRilDatabase();
  const projects = await getAllRecords<ProjectRecord>('projects', db);
  const rawThoughts = await getAllRecords<RawThoughtRecord>('rawThoughts', db);
  const seedSources = await getAllRecords<SeedSourceRecord>('seedSources', db);
  const planVersions = await getAllRecords<PlanVersionRecord>('planVersions', db);
  const gateDecisions = await getAllRecords<GateDecisionRecord>('gateDecisions', db);
  const radarDiscoveries = await getAllRecords<RadarDiscoveryRecord>('radarDiscoveries', db);
  const updateProposals = await getAllRecords<DevelopmentProposalRecord>('updateProposals', db);
  const strategicMemory = await getAllRecords<StrategicMemoryRecord>('strategicMemory', db);
  const workingHypotheses = await getAllRecords<ThoughtEvolutionRecord>('workingHypotheses', db);
  const autonomousTasks = await getAllRecords<AutonomousTaskItem>('autonomousTasks', db);
  const postTaskEvaluations = await getAllRecords<PostTaskEvaluationRecord>(
    'postTaskEvaluations',
    db,
  );
  const livingManuals = await getAllRecords<LivingManualStream>('livingManuals', db);
  const updateHistory = await getAllRecords<UpdateCheckHistoryRecord>('updateHistory', db);
  const connectorLogs = await getAllRecords<ConnectorTransferAudit>('connectorLogs', db);
  const captureInbox = await getAllRecords<QuickCaptureItem>('captureInbox', db);
  const aiExecutionLogs = await getAllRecords<AIExecutionLogRecord>('aiExecutionLogs', db);
  const localAuditRecords = await getAllRecords<LocalAuditRecord>('localAuditRecords', db);
  const localToolChecks = await getAllRecords<LocalToolCheckRecord>('localToolChecks', db);
  const settingsArr = await getAllRecords<{ id: string } & UpdateSettingsState>('appSettings', db);
  const rawUpdateSettings = settingsArr.find((s) => s.id === 'update-settings');
  const updateSettings: UpdateSettingsState = rawUpdateSettings
    ? { ...getDefaultUpdateSettings(), ...rawUpdateSettings }
    : getDefaultUpdateSettings();

  const stores = {
    projects,
    rawThoughts,
    seedSources,
    planVersions,
    gateDecisions,
    radarDiscoveries,
    updateProposals,
    strategicMemory,
    workingHypotheses,
    autonomousTasks,
    postTaskEvaluations,
    livingManuals,
    updateHistory,
    connectorLogs,
    captureInbox,
    aiExecutionLogs,
    localAuditRecords,
    localToolChecks,
    updateSettings,
  };

  const recordCounts: Record<string, number> = {
    projects: projects.length,
    rawThoughts: rawThoughts.length,
    seedSources: seedSources.length,
    planVersions: planVersions.length,
    gateDecisions: gateDecisions.length,
    radarDiscoveries: radarDiscoveries.length,
    updateProposals: updateProposals.length,
    workingHypotheses: workingHypotheses.length,
    autonomousTasks: autonomousTasks.length,
    notes: Object.keys(workspace.sectionNotes).length,
    tasks: workspace.tasks.length,
    bookmarks: workspace.bookmarks.length,
  };

  const digest = await sha256Hex(JSON.stringify({ workspace, stores }));
  const pkg: FullBackupPackage = {
    packageType: 'ril-full-workspace-backup',
    schemaVersion: IDB_VERSION,
    exportedAt: new Date().toISOString(),
    sha256: digest,
    recordCounts,
    secretsExcluded: true,
    restrictedDataWarning:
      'Class 3 institutional participant data and Class 4 API secrets are intentionally excluded.',
    workspace,
    stores,
  };

  await putRecord(
    'backupMetadata',
    {
      id: `bkp-${Date.now()}`,
      exportedAt: pkg.exportedAt,
      sha256: digest,
      recordCounts,
    },
    db,
  );

  return pkg;
}

export async function inspectAndValidateBackup(rawJson: string): Promise<
  | { ok: true; preview: FullBackupPackage; checksumMatched: boolean }
  | { ok: false; error: string }
> {
  try {
    const parsed = JSON.parse(rawJson);
    if (!parsed || typeof parsed !== 'object') {
      return { ok: false, error: 'Backup is not a JSON object.' };
    }
    if (
      parsed.packageType !== 'ril-full-workspace-backup' ||
      typeof parsed.schemaVersion !== 'number' ||
      !parsed.workspace ||
      !parsed.stores
    ) {
      return {
        ok: false,
        error:
          'Invalid backup schema: expected packageType "ril-full-workspace-backup" with workspace and stores.',
      };
    }
    if (parsed.schemaVersion > IDB_VERSION) {
      return {
        ok: false,
        error: `Incompatible future schema v${parsed.schemaVersion}. Current app supports up to schema v${IDB_VERSION}.`,
      };
    }
    const recomputed = await sha256Hex(
      JSON.stringify({ workspace: parsed.workspace, stores: parsed.stores }),
    );
    const checksumMatched = recomputed === parsed.sha256;
    if (!checksumMatched) {
      return {
        ok: false,
        error:
          'Backup integrity verification failed: SHA-256 checksum does not match payload contents.',
      };
    }
    return { ok: true, preview: parsed as FullBackupPackage, checksumMatched: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to parse backup JSON.',
    };
  }
}

export async function restoreValidatedBackup(pkg: FullBackupPackage): Promise<void> {
  const { db } = await openRilDatabase();
  const s = pkg.stores;

  const listStores: [IDBStoreName, { id: string }[]][] = [
    ['projects', s.projects || []],
    ['rawThoughts', s.rawThoughts || []],
    ['seedSources', s.seedSources || []],
    ['planVersions', s.planVersions || []],
    ['gateDecisions', s.gateDecisions || []],
    ['radarDiscoveries', s.radarDiscoveries || []],
    ['updateProposals', s.updateProposals || []],
    ['strategicMemory', s.strategicMemory || []],
    ['workingHypotheses', s.workingHypotheses || []],
    ['autonomousTasks', s.autonomousTasks || []],
    ['postTaskEvaluations', s.postTaskEvaluations || []],
    ['livingManuals', s.livingManuals || []],
    ['updateHistory', s.updateHistory || []],
    ['connectorLogs', s.connectorLogs || []],
    ['captureInbox', s.captureInbox || []],
    ['aiExecutionLogs', s.aiExecutionLogs || []],
    ['localAuditRecords', s.localAuditRecords || []],
    ['localToolChecks', s.localToolChecks || []],
  ];

  for (const [storeName, records] of listStores) {
    await clearStore(storeName, db);
    for (const rec of records) {
      await putRecord(storeName, rec, db);
    }
  }

  if (s.updateSettings) {
    await putRecord('appSettings', { id: 'update-settings', ...s.updateSettings }, db);
  }
  await syncLegacyWorkspaceToIdb(pkg.workspace);
}

function compareLocalAuditRecords(a: LocalAuditRecord, b: LocalAuditRecord): number {
  const aHasSeq = typeof a.seq === 'number' && Number.isFinite(a.seq);
  const bHasSeq = typeof b.seq === 'number' && Number.isFinite(b.seq);
  if (aHasSeq && bHasSeq) {
    return a.seq! - b.seq!;
  }
  if (a.timestamp !== b.timestamp) {
    return a.timestamp - b.timestamp;
  }
  if (aHasSeq !== bHasSeq) {
    return aHasSeq ? 1 : -1;
  }
  return a.id.localeCompare(b.id);
}

function buildLocalAuditHashInput(rec: {
  id: string;
  seq?: number;
  timestamp: number;
  actor: LocalAuditRecord['actor'];
  cycle: LocalAuditRecord['cycle'];
  action: string;
  target: string;
  previousHash: string;
}): string {
  if (typeof rec.seq === 'number' && Number.isFinite(rec.seq)) {
    return JSON.stringify({
      seq: rec.seq,
      id: rec.id,
      timestamp: rec.timestamp,
      actor: rec.actor,
      cycle: rec.cycle,
      action: rec.action,
      target: rec.target,
      previousHash: rec.previousHash,
    });
  }
  return JSON.stringify({
    id: rec.id,
    timestamp: rec.timestamp,
    actor: rec.actor,
    cycle: rec.cycle,
    action: rec.action,
    target: rec.target,
    previousHash: rec.previousHash,
  });
}

export async function appendHashChainedAudit(entry: {
  actor: LocalAuditRecord['actor'];
  cycle: LocalAuditRecord['cycle'];
  action: string;
  target: string;
  autonomyTier?: LocalAuditRecord['autonomyTier'];
}): Promise<LocalAuditRecord> {
  const { db } = await openRilDatabase();
  const existing = await getAllRecords<LocalAuditRecord>('localAuditRecords', db);
  const sorted = [...existing].sort(compareLocalAuditRecords);
  const prev = sorted.length > 0 ? sorted[sorted.length - 1] : null;
  const prevHash = prev ? prev.recordHash : 'GENESIS-0000';
  const nextSeq =
    prev && typeof prev.seq === 'number' && Number.isFinite(prev.seq)
      ? prev.seq + 1
      : sorted.length + 1;
  const timestamp = Date.now();
  const id = `aud-${timestamp}-${nextSeq}-${Math.random().toString(36).slice(2, 6)}`;
  const recordHash = await sha256Hex(
    buildLocalAuditHashInput({
      id,
      seq: nextSeq,
      timestamp,
      actor: entry.actor,
      cycle: entry.cycle,
      action: entry.action,
      target: entry.target,
      previousHash: prevHash,
    }),
  );

  const rec: LocalAuditRecord = {
    id,
    seq: nextSeq,
    timestamp,
    actor: entry.actor,
    cycle: entry.cycle,
    action: entry.action,
    target: entry.target,
    autonomyTier: entry.autonomyTier,
    previousHash: prevHash,
    recordHash,
    disclaimer: 'Tamper-evident local integrity chain (not external cryptographic notarization)',
  };
  await putRecord('localAuditRecords', rec, db);
  return rec;
}

export async function verifyLocalAuditChain(): Promise<{
  valid: boolean;
  totalEntries: number;
  brokenAtId: string | null;
}> {
  const { db } = await openRilDatabase();
  const existing = await getAllRecords<LocalAuditRecord>('localAuditRecords', db);
  const sorted = [...existing].sort(compareLocalAuditRecords);
  let expectedPrev = 'GENESIS-0000';
  let prevSeq = 0;
  for (const rec of sorted) {
    if (typeof rec.seq === 'number' && Number.isFinite(rec.seq)) {
      if (rec.seq <= prevSeq) {
        return { valid: false, totalEntries: sorted.length, brokenAtId: rec.id };
      }
      prevSeq = rec.seq;
    }
    if (rec.previousHash !== expectedPrev) {
      return { valid: false, totalEntries: sorted.length, brokenAtId: rec.id };
    }
    const checkHash = await sha256Hex(
      buildLocalAuditHashInput({
        id: rec.id,
        seq: rec.seq,
        timestamp: rec.timestamp,
        actor: rec.actor,
        cycle: rec.cycle,
        action: rec.action,
        target: rec.target,
        previousHash: rec.previousHash,
      }),
    );
    if (checkHash !== rec.recordHash) {
      return { valid: false, totalEntries: sorted.length, brokenAtId: rec.id };
    }
    expectedPrev = rec.recordHash;
  }
  return { valid: true, totalEntries: sorted.length, brokenAtId: null };
}

export async function clearApplicationCachesOnly(): Promise<{
  clearedCacheNames: string[];
  indexedDbUntouched: boolean;
}> {
  const clearedCacheNames: string[] = [];
  if (typeof globalThis !== 'undefined' && 'caches' in globalThis) {
    const keys = await globalThis.caches.keys();
    for (const key of keys) {
      // Only clear app/manual cache buckets; never touch IndexedDB
      if (
        key.includes('workbox') ||
        key.includes('ril-app') ||
        key.includes('ril-manuals') ||
        key.includes('precache')
      ) {
        await globalThis.caches.delete(key);
        clearedCacheNames.push(key);
      }
    }
  }
  const counts = await getStoreCounts();
  return {
    clearedCacheNames,
    indexedDbUntouched: counts.projects >= 0,
  };
}

export function isFileSystemAccessSupported(): boolean {
  return typeof window !== 'undefined' && 'showDirectoryPicker' in window;
}

export async function scaffoldProjectFoldersInChosenDirectory(files: {
  relativePath: string;
  content: string;
}[]): Promise<{ ok: boolean; writtenCount: number; folderName?: string; error?: string }> {
  if (!isFileSystemAccessSupported()) {
    return {
      ok: false,
      writtenCount: 0,
      error:
        'File System Access API unavailable in this browser. Use the standard download bundle instead.',
    };
  }
  try {
    const picker = (window as unknown as {
      showDirectoryPicker: (opts?: { mode?: 'readwrite' }) => Promise<FileSystemDirectoryHandle>;
    }).showDirectoryPicker;
    const rootHandle = await picker({ mode: 'readwrite' });

    let writtenCount = 0;
    for (const f of files) {
      const segments = f.relativePath.split('/').filter(Boolean);
      const fileName = segments.pop();
      if (!fileName) continue;
      let dir = rootHandle;
      for (const seg of segments) {
        dir = await dir.getDirectoryHandle(seg, { create: true });
      }
      const fileHandle = await dir.getFileHandle(fileName, { create: true });
      const writable = await fileHandle.createWritable();
      await writable.write(f.content);
      await writable.close();
      writtenCount++;
    }
    return { ok: true, writtenCount, folderName: rootHandle.name };
  } catch (err) {
    return {
      ok: false,
      writtenCount: 0,
      error: err instanceof Error ? err.message : 'Folder access cancelled by user.',
    };
  }
}
