import type {
  GateDecisionRecord,
  PlanVersionRecord,
  ProjectRecord,
  RawThoughtRecord,
  SeedSourceRecord,
  SixStagePlanPayload,
} from '../types/governance';

export type ServerUserRole = 'researcher' | 'reviewer' | 'admin';

export interface ServerUser {
  id: string;
  email: string;
  displayName: string;
  role: ServerUserRole;
  createdAt: number;
}

export interface ServerQuotaState {
  dailyCallLimit: number;
  dailyCallsUsed: number;
  usageDate: string;
}

export interface ServerAuditEntry {
  seq: number;
  id: string;
  timestamp: number;
  actor_user_id: string | null;
  actor_role: string;
  actor_type: string;
  cycle: string;
  action: string;
  target_type: string;
  target_id: string;
  autonomy_tier: string | null;
  metadata_json: string;
  previous_hash: string;
  record_hash: string;
}

export interface ServerAuditVerification {
  valid: boolean;
  totalEntries: number;
  brokenAtSeq: number | null;
  brokenAtId: string | null;
  latestHash: string;
  checkpointsTotal: number;
  checkpointsVerified: number;
  failureReason?: string;
  checkpointIssues?: { id: string; reason: string }[];
  guarantees: string[];
  limitations: string[];
}

export interface ServerBackupManifest {
  backupId: string;
  fileName: string;
  sha256: string;
  sizeBytes: number;
  integrityCheck: string;
  createdAt: string;
}

export interface MigrationSummary {
  projectsInserted: number;
  projectsUpdatedFromLocal?: number;
  projectsSkippedDuplicate: number;
  versionConflictsDetected: { projectId: string; localVersion: number; serverVersion: number }[];
  plansImported: number;
  plansUpdatedFromLocal?: number;
  lockedVersionsImported: number;
  gatesImported: number;
  thoughtsImported: number;
  seedsImported: number;
}

export interface MigrationResult {
  ok: boolean;
  batchId?: string;
  status?: string;
  duplicateStrategy?: 'skip-existing' | 'update-drafts-from-local';
  summary?: MigrationSummary;
  localDataPreserved?: boolean;
  storeMapping?: {
    migratedToSqlite: string[];
    localOnlyIndexedDb: string[];
  };
  error?: string;
}

let inMemoryCsrfToken: string | null = null;

export function getServerCsrfToken(): string | null {
  return inMemoryCsrfToken;
}

export function setServerCsrfToken(token: string | null): void {
  inMemoryCsrfToken = token;
}

async function apiJson<T>(
  url: string,
  options: { method?: string; body?: unknown; includeCsrf?: boolean } = {},
): Promise<T & { ok: boolean; status?: number; error?: string }> {
  const method = options.method || 'GET';
  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.includeCsrf && inMemoryCsrfToken) {
    headers['X-CSRF-Token'] = inMemoryCsrfToken;
  }

  let res: Response;
  try {
    res = await fetch(url, {
      method,
      credentials: 'include',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch (err) {
    return {
      ok: false,
      status: 0,
      error: err instanceof Error ? err.message : 'Network request failed while contacting server.',
    } as T & { ok: boolean; status?: number; error?: string };
  }

  let data = {} as T & { ok?: boolean; error?: string };
  try {
    const rawText = await res.text();
    if (rawText.trim().length > 0) {
      data = JSON.parse(rawText) as T & { ok?: boolean; error?: string };
    }
  } catch {
    return {
      ok: false,
      status: res.status,
      error: `Server returned non-JSON response (HTTP ${res.status}).`,
    } as T & { ok: boolean; status?: number; error?: string };
  }

  return {
    ...data,
    status: res.status,
    ok: res.ok && data.ok !== false,
    error: data.error || (!res.ok ? `HTTP ${res.status}` : undefined),
  };
}

export async function apiGetMe(): Promise<{
  ok: boolean;
  authenticated: boolean;
  user: ServerUser | null;
  csrfToken: string | null;
  quota?: ServerQuotaState;
  error?: string;
}> {
  const data = await apiJson<{
    authenticated: boolean;
    user: ServerUser | null;
    csrfToken: string | null;
    quota?: ServerQuotaState;
  }>('/api/auth/me');
  if (data.authenticated && data.csrfToken) {
    inMemoryCsrfToken = data.csrfToken;
  } else if (!data.authenticated) {
    inMemoryCsrfToken = null;
  }
  return data;
}

export async function apiRegister(input: {
  email: string;
  displayName: string;
  password: string;
}): Promise<{
  ok: boolean;
  user?: ServerUser;
  csrfToken?: string;
  error?: string;
}> {
  const data = await apiJson<{ user?: ServerUser; csrfToken?: string }>('/api/auth/register', {
    method: 'POST',
    body: input,
  });
  if (data.ok && data.csrfToken) {
    inMemoryCsrfToken = data.csrfToken;
  }
  return data;
}

export async function apiLogin(input: {
  email: string;
  password: string;
}): Promise<{
  ok: boolean;
  user?: ServerUser;
  csrfToken?: string;
  error?: string;
}> {
  const data = await apiJson<{ user?: ServerUser; csrfToken?: string }>('/api/auth/login', {
    method: 'POST',
    body: input,
  });
  if (data.ok && data.csrfToken) {
    inMemoryCsrfToken = data.csrfToken;
  }
  return data;
}

export async function apiLogout(): Promise<{ ok: boolean; error?: string }> {
  const data = await apiJson<Record<string, unknown>>('/api/auth/logout', {
    method: 'POST',
    includeCsrf: true,
    body: {},
  });
  if (data.ok) inMemoryCsrfToken = null;
  return data;
}

export async function apiListProjects(): Promise<{
  ok: boolean;
  status?: number;
  projects?: ProjectRecord[];
  error?: string;
}> {
  return apiJson<{ projects?: ProjectRecord[] }>('/api/projects');
}

export async function apiCreateProject(input: {
  title: string;
  domain: string;
  pinnedManualVersions: Record<string, string>;
  pinnedCanonVersion: string;
}): Promise<{ ok: boolean; status?: number; project?: ProjectRecord; error?: string }> {
  return apiJson<{ project?: ProjectRecord }>('/api/projects', {
    method: 'POST',
    includeCsrf: true,
    body: input,
  });
}

export async function apiGetProjectDetail(projectId: string): Promise<{
  ok: boolean;
  status?: number;
  project?: ProjectRecord;
  draftPlan?: SixStagePlanPayload;
  planVersions?: PlanVersionRecord[];
  gateDecisions?: GateDecisionRecord[];
  rawThoughts?: RawThoughtRecord[];
  seedSources?: SeedSourceRecord[];
  error?: string;
}> {
  return apiJson(`/api/projects/${encodeURIComponent(projectId)}`);
}

export async function apiSaveDraftPlan(
  projectId: string,
  payload: SixStagePlanPayload,
): Promise<{ ok: boolean; status?: number; updatedAt?: number; error?: string }> {
  return apiJson(`/api/projects/${encodeURIComponent(projectId)}/plans/draft`, {
    method: 'PUT',
    includeCsrf: true,
    body: { payload },
  });
}

export async function apiLockPlan(
  projectId: string,
  payload: SixStagePlanPayload,
  amendmentReason?: string,
): Promise<{ ok: boolean; status?: number; planVersion?: PlanVersionRecord; error?: string }> {
  return apiJson(`/api/projects/${encodeURIComponent(projectId)}/plans/lock`, {
    method: 'POST',
    includeCsrf: true,
    body: { payload, amendmentReason },
  });
}

export async function apiUpsertGate(
  projectId: string,
  input: {
    gateCategory: GateDecisionRecord['gateCategory'];
    title: string;
    approved: boolean;
    reviewerName: string;
    rationale: string;
  },
): Promise<{ ok: boolean; status?: number; gateDecision?: GateDecisionRecord; error?: string }> {
  return apiJson(`/api/projects/${encodeURIComponent(projectId)}/gates`, {
    method: 'POST',
    includeCsrf: true,
    body: input,
  });
}

export async function apiAddThought(
  projectId: string,
  input: { text: string; tags: string[]; intakeSource?: 'typed' | 'voice' | 'import' },
): Promise<{ ok: boolean; status?: number; thought?: RawThoughtRecord; error?: string }> {
  return apiJson(`/api/projects/${encodeURIComponent(projectId)}/thoughts`, {
    method: 'POST',
    includeCsrf: true,
    body: input,
  });
}

export async function apiAddSeeds(
  projectId: string,
  items: Omit<
    SeedSourceRecord,
    'id' | 'createdAt' | 'updatedAt' | 'recordVersion' | 'projectId' | 'ownerId'
  >[],
): Promise<{ ok: boolean; status?: number; items?: SeedSourceRecord[]; error?: string }> {
  return apiJson(`/api/projects/${encodeURIComponent(projectId)}/seeds`, {
    method: 'POST',
    includeCsrf: true,
    body: { items },
  });
}

export async function apiUpdateSeedScreening(
  projectId: string,
  seedId: string,
  screeningState: SeedSourceRecord['screeningState'],
): Promise<{ ok: boolean; status?: number; error?: string }> {
  return apiJson(
    `/api/projects/${encodeURIComponent(projectId)}/seeds/${encodeURIComponent(seedId)}`,
    {
      method: 'PATCH',
      includeCsrf: true,
      body: { screeningState },
    },
  );
}

export async function apiDeleteSeed(
  projectId: string,
  seedId: string,
): Promise<{ ok: boolean; deleted?: boolean; status?: number; error?: string }> {
  return apiJson(
    `/api/projects/${encodeURIComponent(projectId)}/seeds/${encodeURIComponent(seedId)}`,
    {
      method: 'DELETE',
      includeCsrf: true,
    },
  );
}

export async function apiGetAudit(limit = 50): Promise<{
  ok: boolean;
  entries?: ServerAuditEntry[];
  error?: string;
}> {
  return apiJson(`/api/audit?limit=${limit}`);
}

export async function apiVerifyAudit(): Promise<{
  ok: boolean;
  verification?: ServerAuditVerification;
  error?: string;
}> {
  return apiJson('/api/audit/verify');
}

export async function apiCreateAuditCheckpoint(): Promise<{
  ok: boolean;
  checkpoint?: { id: string; up_to_seq: number; key_mode: string };
  error?: string;
}> {
  return apiJson('/api/audit/checkpoint', {
    method: 'POST',
    includeCsrf: true,
    body: {},
  });
}

export async function apiListBackups(): Promise<{
  ok: boolean;
  backups?: ServerBackupManifest[];
  error?: string;
}> {
  return apiJson('/api/backups');
}

export async function apiCreateBackup(): Promise<{
  ok: boolean;
  backup?: ServerBackupManifest;
  error?: string;
}> {
  return apiJson('/api/backups/create', {
    method: 'POST',
    includeCsrf: true,
    body: {},
  });
}

export async function apiRestoreBackup(
  fileName: string,
  expectedSha256?: string,
): Promise<{
  ok: boolean;
  restoredAt?: string;
  integrity?: { ok: boolean; quickCheck: string; schemaVersion: number };
  error?: string;
}> {
  return apiJson('/api/backups/restore', {
    method: 'POST',
    includeCsrf: true,
    body: { fileName, expectedSha256 },
  });
}

export async function apiImportIdbMigration(payload: unknown): Promise<MigrationResult> {
  return apiJson('/api/migrations/import-idb', {
    method: 'POST',
    includeCsrf: true,
    body: payload,
  });
}

export async function apiRollbackMigration(batchId: string): Promise<{
  ok: boolean;
  batchId?: string;
  removed?: Record<string, number>;
  error?: string;
}> {
  return apiJson(`/api/migrations/${encodeURIComponent(batchId)}/rollback`, {
    method: 'POST',
    includeCsrf: true,
    body: {},
  });
}
