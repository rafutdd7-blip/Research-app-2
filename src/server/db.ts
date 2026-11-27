import { DatabaseSync, backup as sqliteBackup } from 'node:sqlite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export interface MigrationRecord {
  version: number;
  name: string;
  applied_at: number;
  checksum: string;
}

export interface DatabaseOpenResult {
  db: DatabaseSync;
  dbPath: string;
  walEnabled: boolean;
  schemaVersion: number;
}

const SCHEMA_V1_SQL = `
CREATE TABLE IF NOT EXISTS schema_migrations (
  version INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  applied_at INTEGER NOT NULL,
  checksum TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('researcher', 'reviewer', 'admin')),
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  csrf_token TEXT NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  revoked_at INTEGER,
  user_agent TEXT,
  ip_hint TEXT
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);

CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  domain TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('draft', 'locked', 'amended', 'archived')),
  pinned_manual_versions_json TEXT NOT NULL,
  pinned_canon_version TEXT NOT NULL,
  active_plan_version_id TEXT,
  locked_snapshot_count INTEGER NOT NULL DEFAULT 0,
  has_restricted_data_warning INTEGER NOT NULL DEFAULT 0,
  source_type TEXT NOT NULL,
  verification_status TEXT NOT NULL,
  storage_class TEXT NOT NULL,
  client_origin_id TEXT,
  migration_batch_id TEXT,
  record_version INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_projects_owner ON projects(owner_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_projects_owner_client_origin
  ON projects(owner_id, client_origin_id)
  WHERE client_origin_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS research_plans_draft (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL UNIQUE REFERENCES projects(id) ON DELETE CASCADE,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  payload_json TEXT NOT NULL,
  record_version INTEGER NOT NULL DEFAULT 1,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS plan_versions (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL,
  locked INTEGER NOT NULL DEFAULT 1 CHECK(locked = 1),
  amendment_reason TEXT NOT NULL,
  parent_version_id TEXT,
  payload_json TEXT NOT NULL,
  sha256_digest TEXT NOT NULL,
  migration_batch_id TEXT,
  created_at INTEGER NOT NULL,
  UNIQUE(project_id, version_number)
);
CREATE INDEX IF NOT EXISTS idx_plan_versions_project ON plan_versions(project_id);

CREATE TRIGGER IF NOT EXISTS trg_plan_versions_immutable
BEFORE UPDATE ON plan_versions
BEGIN
  SELECT RAISE(ABORT, 'Locked plan_versions snapshots are immutable; record a new versioned amendment instead.');
END;

CREATE TABLE IF NOT EXISTS gate_decisions (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  gate_category TEXT NOT NULL,
  title TEXT NOT NULL,
  approved INTEGER NOT NULL CHECK(approved IN (0, 1)),
  reviewer_id TEXT,
  reviewer_name TEXT NOT NULL,
  rationale TEXT NOT NULL,
  migration_batch_id TEXT,
  record_version INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE(project_id, gate_category)
);

CREATE TABLE IF NOT EXISTS raw_thoughts (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  tags_json TEXT NOT NULL,
  intake_source TEXT NOT NULL DEFAULT 'typed',
  client_origin_id TEXT,
  migration_batch_id TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_raw_thoughts_origin
  ON raw_thoughts(project_id, client_origin_id)
  WHERE client_origin_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS seed_sources (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  authors_json TEXT NOT NULL,
  year TEXT,
  doi TEXT,
  url TEXT,
  source_origin TEXT NOT NULL,
  abstract_or_excerpt TEXT,
  parsing_flags_json TEXT NOT NULL,
  copyright_confirmed INTEGER NOT NULL DEFAULT 0,
  screening_state TEXT NOT NULL DEFAULT 'unscreened'
    CHECK(screening_state IN ('unscreened', 'included', 'excluded', 'uncertain')),
  verification_status TEXT NOT NULL,
  storage_class TEXT NOT NULL,
  client_origin_id TEXT,
  migration_batch_id TEXT,
  record_version INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_seed_sources_project ON seed_sources(project_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_seed_sources_origin
  ON seed_sources(project_id, client_origin_id)
  WHERE client_origin_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS audit_ledger (
  seq INTEGER PRIMARY KEY AUTOINCREMENT,
  id TEXT NOT NULL UNIQUE,
  timestamp INTEGER NOT NULL,
  actor_user_id TEXT,
  actor_role TEXT NOT NULL,
  actor_type TEXT NOT NULL,
  cycle TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  autonomy_tier TEXT,
  metadata_json TEXT NOT NULL,
  previous_hash TEXT NOT NULL,
  record_hash TEXT NOT NULL
);

CREATE TRIGGER IF NOT EXISTS trg_audit_ledger_no_update
BEFORE UPDATE ON audit_ledger
BEGIN
  SELECT RAISE(ABORT, 'audit_ledger is append-only and cannot be modified.');
END;

CREATE TRIGGER IF NOT EXISTS trg_audit_ledger_no_delete
BEFORE DELETE ON audit_ledger
BEGIN
  SELECT RAISE(ABORT, 'audit_ledger is append-only and cannot be deleted.');
END;

CREATE TABLE IF NOT EXISTS audit_checkpoints (
  id TEXT PRIMARY KEY,
  up_to_seq INTEGER NOT NULL,
  head_hash TEXT NOT NULL,
  entry_count INTEGER NOT NULL,
  hmac_signature TEXT NOT NULL,
  key_mode TEXT NOT NULL CHECK(key_mode IN ('env-hmac', 'ephemeral-process-hmac')),
  created_by TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS user_quotas (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  daily_call_limit INTEGER NOT NULL DEFAULT 25,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS ai_usage_ledger (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  usage_date TEXT NOT NULL,
  task_class TEXT NOT NULL,
  model_id TEXT NOT NULL,
  payload_hash TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('completed', 'blocked', 'error')),
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_ai_usage_user_date ON ai_usage_ledger(user_id, usage_date);

CREATE TABLE IF NOT EXISTS workspace_files (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  folder TEXT NOT NULL,
  relative_path TEXT NOT NULL,
  sha256 TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  storage_class TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE(project_id, relative_path)
);

CREATE TABLE IF NOT EXISTS migration_batches (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  source_client TEXT NOT NULL,
  backup_sha256 TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('pending', 'verified', 'rolled_back', 'failed')),
  summary_json TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  verified_at INTEGER,
  rolled_back_at INTEGER
);
`;

const SCHEMA_V2_SQL = `
CREATE TRIGGER IF NOT EXISTS trg_audit_checkpoints_no_update
BEFORE UPDATE ON audit_checkpoints
BEGIN
  SELECT RAISE(ABORT, 'audit_checkpoints is append-only and cannot be modified.');
END;

CREATE TRIGGER IF NOT EXISTS trg_audit_checkpoints_no_delete
BEFORE DELETE ON audit_checkpoints
BEGIN
  SELECT RAISE(ABORT, 'audit_checkpoints is append-only and cannot be deleted.');
END;

CREATE TABLE IF NOT EXISTS migration_rollback_snapshots (
  id TEXT PRIMARY KEY,
  batch_id TEXT NOT NULL REFERENCES migration_batches(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  entity_type TEXT NOT NULL CHECK(entity_type IN ('project', 'research_plan_draft')),
  entity_id TEXT NOT NULL,
  previous_state_json TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_mig_snapshots_batch ON migration_rollback_snapshots(batch_id);
`;

const MIGRATIONS: { version: number; name: string; sql: string }[] = [
  {
    version: 1,
    name: 'v1_initial_ril_persistence_auth_audit',
    sql: SCHEMA_V1_SQL,
  },
  {
    version: 2,
    name: 'v2_checkpoint_immutability_and_rollback_snapshots',
    sql: SCHEMA_V2_SQL,
  },
];

export function withImmediateTx<T>(db: DatabaseSync, fn: () => T): T {
  db.exec('BEGIN IMMEDIATE;');
  try {
    const res = fn();
    db.exec('COMMIT;');
    return res;
  } catch (err) {
    try {
      db.exec('ROLLBACK;');
    } catch {
      // ignore rollback errors if connection already rolled back
    }
    throw err;
  }
}

export function getDefaultDbPath(): string {
  const configured = (process.env.RIL_DB_PATH || '').trim();
  if (configured) return configured;
  return path.resolve(process.cwd(), '.ril-data', 'ril.db');
}

export function getDefaultWorkspaceRoot(): string {
  const configured = (process.env.RIL_WORKSPACE_ROOT || '').trim();
  if (configured) return path.resolve(configured);
  return path.resolve(process.cwd(), '.ril-data', 'workspaces');
}

export function getDefaultBackupRoot(): string {
  const configured = (process.env.RIL_BACKUP_ROOT || '').trim();
  if (configured) return path.resolve(configured);
  return path.resolve(process.cwd(), '.ril-data', 'backups');
}

export function openServerDatabase(customPath?: string): DatabaseOpenResult {
  const dbPath = customPath || getDefaultDbPath();
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec('PRAGMA busy_timeout = 5000;');
  db.exec('PRAGMA temp_store = MEMORY;');

  let walEnabled = false;
  if (dbPath !== ':memory:') {
    const modeRow = db.prepare('PRAGMA journal_mode = WAL;').get() as { journal_mode?: string } | undefined;
    walEnabled = String(modeRow?.journal_mode || '').toLowerCase() === 'wal';
    db.exec('PRAGMA synchronous = NORMAL;');
  }

  // Bootstrap schema_migrations table first so migrations can be tracked atomically
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      applied_at INTEGER NOT NULL,
      checksum TEXT NOT NULL
    );
  `);

  const appliedRows = db
    .prepare('SELECT version, checksum FROM schema_migrations ORDER BY version ASC')
    .all() as unknown as { version: number; checksum: string }[];
  const appliedMap = new Map(appliedRows.map((r) => [r.version, r.checksum]));

  for (const mig of MIGRATIONS) {
    const checksum = crypto.createHash('sha256').update(mig.sql, 'utf8').digest('hex');
    const existing = appliedMap.get(mig.version);
    if (existing) {
      if (existing !== checksum) {
        throw new Error(
          `Schema migration checksum mismatch for v${mig.version} (${mig.name}). Refusing to mutate database.`,
        );
      }
      continue;
    }
    withImmediateTx(db, () => {
      db.exec(mig.sql);
      db.prepare(
        'INSERT INTO schema_migrations (version, name, applied_at, checksum) VALUES (?, ?, ?, ?)',
      ).run(mig.version, mig.name, Date.now(), checksum);
    });
  }

  const latestRow = db
    .prepare('SELECT COALESCE(MAX(version), 0) AS version FROM schema_migrations')
    .get() as { version: number };

  return {
    db,
    dbPath,
    walEnabled,
    schemaVersion: latestRow.version,
  };
}

export function verifyDatabaseIntegrity(db: DatabaseSync): {
  ok: boolean;
  quickCheck: string;
  schemaVersion: number;
} {
  const row = db.prepare('PRAGMA integrity_check;').get() as { integrity_check?: string } | undefined;
  const quickCheck = String(row?.integrity_check || 'unknown');
  const verRow = db
    .prepare('SELECT COALESCE(MAX(version), 0) AS version FROM schema_migrations')
    .get() as { version: number };
  return {
    ok: quickCheck.toLowerCase() === 'ok',
    quickCheck,
    schemaVersion: verRow.version,
  };
}

export async function createDatabaseBackup(
  db: DatabaseSync,
  backupDir = getDefaultBackupRoot(),
): Promise<{
  backupId: string;
  filePath: string;
  manifestPath: string;
  sha256: string;
  sizeBytes: number;
  integrityCheck: string;
  createdAt: string;
}> {
  fs.mkdirSync(backupDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupId = `ril-db-${stamp}-${crypto.randomBytes(3).toString('hex')}`;
  const filePath = path.join(backupDir, `${backupId}.db`);
  const manifestPath = path.join(backupDir, `${backupId}.manifest.json`);

  await sqliteBackup(db, filePath);

  const checkDb = new DatabaseSync(filePath, { readOnly: true });
  let integrityCheck = 'unknown';
  try {
    const row = checkDb.prepare('PRAGMA integrity_check;').get() as
      | { integrity_check?: string }
      | undefined;
    integrityCheck = String(row?.integrity_check || 'unknown');
  } finally {
    checkDb.close();
  }

  const bytes = fs.readFileSync(filePath);
  const sha256 = crypto.createHash('sha256').update(bytes).digest('hex');
  const createdAt = new Date().toISOString();

  fs.writeFileSync(
    manifestPath,
    JSON.stringify(
      {
        backupId,
        fileName: path.basename(filePath),
        sha256,
        sizeBytes: bytes.length,
        integrityCheck,
        createdAt,
      },
      null,
      2,
    ),
    'utf8',
  );

  return {
    backupId,
    filePath,
    manifestPath,
    sha256,
    sizeBytes: bytes.length,
    integrityCheck,
    createdAt,
  };
}

export async function restoreDatabaseFromBackup(params: {
  backupFilePath: string;
  expectedSha256?: string;
  targetDbPath: string;
}): Promise<{ ok: boolean; error?: string; restoredAt?: string; integrityCheck?: string }> {
  const resolvedBackup = path.resolve(params.backupFilePath);
  let stat: fs.Stats;
  try {
    stat = fs.lstatSync(resolvedBackup);
  } catch {
    return { ok: false, error: 'Backup SQLite file not found.' };
  }
  if (!stat.isFile() || stat.isSymbolicLink()) {
    return { ok: false, error: 'Backup path must be a regular SQLite file.' };
  }
  if (stat.size < 100) {
    return { ok: false, error: 'Backup SQLite file is empty or truncated.' };
  }

  let buf: Buffer;
  try {
    buf = fs.readFileSync(resolvedBackup);
  } catch {
    return { ok: false, error: 'Unable to read backup SQLite file.' };
  }

  const sqliteMagic = 'SQLite format 3\0';
  if (buf.subarray(0, 16).toString('utf8') !== sqliteMagic) {
    return { ok: false, error: 'Backup file is not a valid SQLite database format.' };
  }

  const actualSha = crypto.createHash('sha256').update(buf).digest('hex');
  if (params.expectedSha256 && params.expectedSha256 !== actualSha) {
    return {
      ok: false,
      error: `Backup SHA-256 mismatch (expected ${params.expectedSha256.slice(0, 12)}, got ${actualSha.slice(0, 12)}).`,
    };
  }

  // Validate backup SQLite file integrity and schema before overwriting active DB
  let probe: DatabaseSync | null = null;
  let integrity = 'unknown';
  try {
    probe = new DatabaseSync(resolvedBackup, { readOnly: true });
    const row = probe.prepare('PRAGMA integrity_check;').get() as
      | { integrity_check?: string }
      | undefined;
    integrity = String(row?.integrity_check || 'unknown');
    if (integrity.toLowerCase() !== 'ok') {
      return { ok: false, error: `Backup failed PRAGMA integrity_check: ${integrity}` };
    }
    const tables = probe
      .prepare(
        "SELECT COUNT(*) AS cnt FROM sqlite_master WHERE type='table' AND name IN ('projects', 'schema_migrations', 'audit_ledger')",
      )
      .get() as { cnt?: number } | undefined;
    if (Number(tables?.cnt || 0) < 3) {
      return { ok: false, error: 'Backup file does not contain required RIL schema tables.' };
    }
  } catch {
    return {
      ok: false,
      error: 'Backup file failed SQLite validation and could not be opened safely.',
    };
  } finally {
    try {
      probe?.close();
    } catch {
      // ignore close error on invalid handle
    }
  }

  // Restore atomically using node:sqlite backup() from validated source into target DB
  let srcDb: DatabaseSync | null = null;
  try {
    srcDb = new DatabaseSync(resolvedBackup, { readOnly: true });
    await sqliteBackup(srcDb, params.targetDbPath);
  } catch {
    return {
      ok: false,
      error: 'SQLite backup restoration failed; active database remained untouched.',
    };
  } finally {
    try {
      srcDb?.close();
    } catch {
      // ignore close error
    }
  }

  return {
    ok: true,
    restoredAt: new Date().toISOString(),
    integrityCheck: integrity,
  };
}
