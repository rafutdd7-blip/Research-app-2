import type { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import { withImmediateTx } from './db';

export interface ServerAuditInput {
  actorUserId: string | null;
  actorRole: string;
  actorType: 'human' | 'agent' | 'system';
  cycle: 'CycleA' | 'CycleB' | 'Governance' | 'Auth' | 'Migration';
  action: string;
  targetType: string;
  targetId: string;
  autonomyTier?: 'L1' | 'L2' | 'L3' | null;
  metadata?: Record<string, unknown>;
}

export interface ServerAuditRow {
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

export interface AuditCheckpointRow {
  id: string;
  up_to_seq: number;
  head_hash: string;
  entry_count: number;
  hmac_signature: string;
  key_mode: 'env-hmac' | 'ephemeral-process-hmac';
  created_by: string;
  created_at: number;
}

const EPHEMERAL_HMAC_KEY = crypto.randomBytes(32);

function getSigningKey(): { key: Buffer; mode: 'env-hmac' | 'ephemeral-process-hmac' } {
  const configured = (process.env.RIL_AUDIT_SIGNING_SECRET || '').trim();
  if (configured) {
    return {
      key: crypto.createHash('sha256').update(configured, 'utf8').digest(),
      mode: 'env-hmac',
    };
  }
  return {
    key: EPHEMERAL_HMAC_KEY,
    mode: 'ephemeral-process-hmac',
  };
}

export function pseudonymizeAuditIdentifier(identifier: string): string {
  const normalized = identifier.trim().toLowerCase();
  const { key } = getSigningKey();
  const digest = crypto
    .createHmac('sha256', key)
    .update(`ril-audit-id:${normalized}`, 'utf8')
    .digest('hex')
    .slice(0, 24);
  return `email-hmac:${digest}`;
}

const SENSITIVE_KEY_PATTERN =
  /pass(word|phrase)?|secret|token|cookie|api[-_]?key|authorization|credential|salt|password[-_]?hash|token[-_]?hash/i;

function sanitizeAuditValue(val: unknown, depth = 0): unknown {
  if (depth > 6) {
    return '[TRUNCATED]';
  }
  if (typeof val === 'string') {
    return val.slice(0, 500);
  }
  if (typeof val === 'number' || typeof val === 'boolean' || val === null) {
    return val;
  }
  if (Array.isArray(val)) {
    return val.slice(0, 20).map((item) => sanitizeAuditValue(item, depth + 1));
  }
  if (typeof val === 'object') {
    return sanitizeAuditObject(val as Record<string, unknown>, depth + 1);
  }
  return undefined;
}

function sanitizeAuditObject(
  input: Record<string, unknown>,
  depth = 0,
): Record<string, unknown> {
  if (depth > 6) {
    return {};
  }
  const clean: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(input)) {
    if (SENSITIVE_KEY_PATTERN.test(key)) {
      clean[key] = '[REDACTED]';
      continue;
    }
    const sanitized = sanitizeAuditValue(val, depth);
    if (sanitized !== undefined) {
      clean[key] = sanitized;
    }
  }
  return clean;
}

export function sanitizeAuditMetadata(input: unknown): Record<string, unknown> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return {};
  }
  return sanitizeAuditObject(input as Record<string, unknown>, 0);
}

function computeAuditRecordHash(fields: {
  id: string;
  timestamp: number;
  actorUserId: string | null;
  actorRole: string;
  actorType: string;
  cycle: string;
  action: string;
  targetType: string;
  targetId: string;
  autonomyTier: string | null;
  metadataJson: string;
  previousHash: string;
}): string {
  const canonical = JSON.stringify([
    fields.id,
    fields.timestamp,
    fields.actorUserId,
    fields.actorRole,
    fields.actorType,
    fields.cycle,
    fields.action,
    fields.targetType,
    fields.targetId,
    fields.autonomyTier,
    fields.metadataJson,
    fields.previousHash,
  ]);
  return crypto.createHash('sha256').update(canonical, 'utf8').digest('hex');
}

export function appendServerAudit(
  db: DatabaseSync,
  input: ServerAuditInput,
  insideActiveTx = false,
): ServerAuditRow {
  const runInsert = () => {
    const prev = db
      .prepare('SELECT seq, record_hash FROM audit_ledger ORDER BY seq DESC LIMIT 1')
      .get() as { seq: number; record_hash: string } | undefined;

    const previousHash = prev?.record_hash || 'GENESIS_0000000000000000';
    const timestamp = Date.now();
    const id = `srv-aud-${timestamp}-${crypto.randomBytes(4).toString('hex')}`;
    const metadataJson = JSON.stringify(sanitizeAuditMetadata(input.metadata || {}));
    const autonomyTier = input.autonomyTier || null;

    const recordHash = computeAuditRecordHash({
      id,
      timestamp,
      actorUserId: input.actorUserId,
      actorRole: input.actorRole,
      actorType: input.actorType,
      cycle: input.cycle,
      action: input.action,
      targetType: input.targetType,
      targetId: input.targetId,
      autonomyTier,
      metadataJson,
      previousHash,
    });

    const info = db
      .prepare(
        `INSERT INTO audit_ledger (
          id, timestamp, actor_user_id, actor_role, actor_type, cycle, action,
          target_type, target_id, autonomy_tier, metadata_json, previous_hash, record_hash
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        id,
        timestamp,
        input.actorUserId,
        input.actorRole,
        input.actorType,
        input.cycle,
        input.action,
        input.targetType,
        input.targetId,
        autonomyTier,
        metadataJson,
        previousHash,
        recordHash,
      );

    return {
      seq: Number(info.lastInsertRowid),
      id,
      timestamp,
      actor_user_id: input.actorUserId,
      actor_role: input.actorRole,
      actor_type: input.actorType,
      cycle: input.cycle,
      action: input.action,
      target_type: input.targetType,
      target_id: input.targetId,
      autonomy_tier: autonomyTier,
      metadata_json: metadataJson,
      previous_hash: previousHash,
      record_hash: recordHash,
    };
  };

  return insideActiveTx ? runInsert() : withImmediateTx(db, runInsert);
}

function computeCheckpointHmac(
  key: Buffer,
  payload: { upToSeq: number; headHash: string; entryCount: number; createdAt: number },
): string {
  const canonical = JSON.stringify([
    payload.upToSeq,
    payload.headHash,
    payload.entryCount,
    payload.createdAt,
  ]);
  return crypto.createHmac('sha256', key).update(canonical, 'utf8').digest('hex');
}

export function createSignedAuditCheckpoint(
  db: DatabaseSync,
  createdBy: string,
): AuditCheckpointRow {
  const head = db
    .prepare('SELECT seq, record_hash FROM audit_ledger ORDER BY seq DESC LIMIT 1')
    .get() as { seq: number; record_hash: string } | undefined;
  const countRow = db
    .prepare('SELECT COUNT(*) AS cnt FROM audit_ledger')
    .get() as { cnt: number };

  const upToSeq = head?.seq || 0;
  const headHash = head?.record_hash || 'GENESIS_0000000000000000';
  const entryCount = Number(countRow.cnt || 0);
  const createdAt = Date.now();
  const id = `chk-${createdAt}-${crypto.randomBytes(3).toString('hex')}`;
  const { key, mode } = getSigningKey();
  const hmacSignature = computeCheckpointHmac(key, {
    upToSeq,
    headHash,
    entryCount,
    createdAt,
  });

  db.prepare(
    `INSERT INTO audit_checkpoints (
      id, up_to_seq, head_hash, entry_count, hmac_signature, key_mode, created_by, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(id, upToSeq, headHash, entryCount, hmacSignature, mode, createdBy, createdAt);

  return {
    id,
    up_to_seq: upToSeq,
    head_hash: headHash,
    entry_count: entryCount,
    hmac_signature: hmacSignature,
    key_mode: mode,
    created_by: createdBy,
    created_at: createdAt,
  };
}

export function verifyServerAuditChain(db: DatabaseSync): {
  valid: boolean;
  totalEntries: number;
  brokenAtSeq: number | null;
  brokenAtId: string | null;
  failureReason: string | null;
  latestHash: string;
  checkpointsTotal: number;
  checkpointsVerified: number;
  checkpointIssues: string[];
  guarantees: string[];
  limitations: string[];
} {
  const rows = db
    .prepare('SELECT * FROM audit_ledger ORDER BY seq ASC')
    .all() as unknown as ServerAuditRow[];

  let expectedPrev = 'GENESIS_0000000000000000';
  let expectedSeq = 1;
  let brokenAtSeq: number | null = null;
  let brokenAtId: string | null = null;
  let failureReason: string | null = null;

  for (const row of rows) {
    if (row.seq !== expectedSeq || row.previous_hash !== expectedPrev) {
      brokenAtSeq = row.seq;
      brokenAtId = row.id;
      failureReason = 'Ledger sequence gap or previous_hash mismatch.';
      break;
    }
    const recomputed = computeAuditRecordHash({
      id: row.id,
      timestamp: row.timestamp,
      actorUserId: row.actor_user_id,
      actorRole: row.actor_role,
      actorType: row.actor_type,
      cycle: row.cycle,
      action: row.action,
      targetType: row.target_type,
      targetId: row.target_id,
      autonomyTier: row.autonomy_tier,
      metadataJson: row.metadata_json,
      previousHash: row.previous_hash,
    });
    if (recomputed !== row.record_hash) {
      brokenAtSeq = row.seq;
      brokenAtId = row.id;
      failureReason = 'Ledger record_hash mismatch.';
      break;
    }
    expectedPrev = row.record_hash;
    expectedSeq++;
  }

  const checkpoints = db
    .prepare('SELECT * FROM audit_checkpoints ORDER BY created_at DESC LIMIT 100')
    .all() as unknown as AuditCheckpointRow[];
  const checkpointIds = new Set(checkpoints.map((cp) => cp.id));

  // Verify no checkpoint referenced in audit_ledger was deleted out-of-band
  const checkpointIssues: string[] = [];
  for (const row of rows) {
    if (row.action === 'AUDIT_CHECKPOINT_CREATED' && !checkpointIds.has(row.target_id)) {
      const msg = `Audit checkpoint ${row.target_id} recorded at seq #${row.seq} is missing from audit_checkpoints.`;
      checkpointIssues.push(msg);
      if (brokenAtSeq === null) {
        brokenAtSeq = row.seq;
        brokenAtId = row.target_id;
        failureReason = msg;
      }
    }
  }

  const { key, mode } = getSigningKey();
  let checkpointsVerified = 0;
  for (const cp of checkpoints) {
    const ledgerRow =
      cp.up_to_seq === 0
        ? { record_hash: 'GENESIS_0000000000000000' }
        : (db
            .prepare('SELECT record_hash FROM audit_ledger WHERE seq = ?')
            .get(cp.up_to_seq) as { record_hash: string } | undefined);

    if (!ledgerRow || ledgerRow.record_hash !== cp.head_hash) {
      const msg = `Checkpoint ${cp.id} head_hash mismatch at seq #${cp.up_to_seq}.`;
      checkpointIssues.push(msg);
      if (brokenAtSeq === null) {
        brokenAtSeq = cp.up_to_seq;
        brokenAtId = cp.id;
        failureReason = msg;
      }
      continue;
    }

    const actualPrefixCountRow = db
      .prepare('SELECT COUNT(*) AS cnt FROM audit_ledger WHERE seq <= ?')
      .get(cp.up_to_seq) as { cnt: number };
    if (Number(actualPrefixCountRow?.cnt || 0) !== cp.entry_count) {
      const msg = `Checkpoint ${cp.id} entry_count mismatch (expected ${cp.entry_count}, found ${Number(actualPrefixCountRow?.cnt || 0)}).`;
      checkpointIssues.push(msg);
      if (brokenAtSeq === null) {
        brokenAtSeq = cp.up_to_seq;
        brokenAtId = cp.id;
        failureReason = msg;
      }
      continue;
    }

    if (cp.key_mode === 'env-hmac' && mode !== 'env-hmac') {
      const msg = `Checkpoint ${cp.id} requires RIL_AUDIT_SIGNING_SECRET, which is not configured.`;
      checkpointIssues.push(msg);
      if (brokenAtSeq === null) {
        brokenAtSeq = cp.up_to_seq;
        brokenAtId = cp.id;
        failureReason = msg;
      }
      continue;
    }

    if (cp.key_mode !== mode) {
      const msg = `Checkpoint ${cp.id} key_mode (${cp.key_mode}) does not match active key_mode (${mode}); cannot verify HMAC.`;
      checkpointIssues.push(msg);
      if (brokenAtSeq === null) {
        brokenAtSeq = cp.up_to_seq;
        brokenAtId = cp.id;
        failureReason = msg;
      }
      continue;
    }

    const expectedHmac = computeCheckpointHmac(key, {
      upToSeq: cp.up_to_seq,
      headHash: cp.head_hash,
      entryCount: cp.entry_count,
      createdAt: cp.created_at,
    });
    const sigA = Buffer.from(expectedHmac, 'utf8');
    const sigB = Buffer.from(cp.hmac_signature || '', 'utf8');
    if (sigA.length !== sigB.length || !crypto.timingSafeEqual(sigA, sigB)) {
      const msg = `Checkpoint ${cp.id} HMAC signature mismatch at seq #${cp.up_to_seq}.`;
      checkpointIssues.push(msg);
      if (brokenAtSeq === null) {
        brokenAtSeq = cp.up_to_seq;
        brokenAtId = cp.id;
        failureReason = msg;
      }
      continue;
    }

    checkpointsVerified++;
  }

  return {
    valid: brokenAtSeq === null && checkpointIssues.length === 0,
    totalEntries: rows.length,
    brokenAtSeq,
    brokenAtId,
    failureReason,
    latestHash: rows.length ? rows[rows.length - 1].record_hash : 'GENESIS_0000000000000000',
    checkpointsTotal: checkpoints.length,
    checkpointsVerified,
    checkpointIssues,
    guarantees: [
      'Detects post-hoc modification, deletion, or out-of-order insertion of rows inside audit_ledger.',
      'SQLite triggers block UPDATE and DELETE operations on audit_ledger and audit_checkpoints during normal SQL execution.',
      'Verifies checkpoint HMAC-SHA256 signatures, sequence coverage, and cross-checks against AUDIT_CHECKPOINT_CREATED ledger entries.',
      'Metadata sanitizer recursively strips passwords, tokens, API keys, and passphrases prior to persistence.',
    ],
    limitations: [
      'Local hash-chaining and HMAC checkpoints are tamper-evident locally, not externally notarized cryptographic proof.',
      'An attacker with OS root access could replace the entire SQLite file and recompute the chain unless RIL_AUDIT_SIGNING_SECRET and backups/checkpoints are stored off-host.',
      'Ephemeral-process HMAC checkpoints cannot verify after server restarts unless RIL_AUDIT_SIGNING_SECRET is configured.',
    ],
  };
}
