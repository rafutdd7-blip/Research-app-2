import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createInitialWorkspaceState } from '../state/WorkspaceContext';
import {
  ALL_IDB_STORES,
  IDB_NAME,
  appendHashChainedAudit,
  buildValidatedBackupPackage,
  clearApplicationCachesOnly,
  clearStore,
  getAllRecords,
  getStoreCounts,
  inspectAndValidateBackup,
  openRilDatabase,
  putRecord,
  restoreValidatedBackup,
  syncLegacyWorkspaceToIdb,
  verifyLocalAuditChain,
} from '../storage/idbStore';
import { decryptPayloadAesGcm, encryptPayloadAesGcm, sha256Hex } from '../utils/crypto';
import type { LocalAuditRecord } from '../types/governance';

async function resetIndexedDb() {
  await new Promise<void>((resolve) => {
    const req = indexedDB.deleteDatabase(IDB_NAME);
    req.onsuccess = () => resolve();
    req.onerror = () => resolve();
    req.onblocked = () => resolve();
  });
}

describe('IndexedDB Storage, Migration, Encryption & Tamper-Evident Audit', () => {
  beforeEach(async () => {
    await resetIndexedDb();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('creates all 28 core and extended object stores on v2 initialization', async () => {
    const { db } = await openRilDatabase();
    for (const storeName of ALL_IDB_STORES) {
      expect(db.objectStoreNames.contains(storeName)).toBe(true);
    }
    db.close();
  });

  it('preserves existing records during v1 -> v2 schema upgrade', async () => {
    // Open as v1 first and seed a project record
    await new Promise<void>((resolve, reject) => {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('projects')) {
          db.createObjectStore('projects', { keyPath: 'id' });
        }
      };
      req.onsuccess = () => {
        const db = req.result;
        const tx = db.transaction('projects', 'readwrite');
        tx.objectStore('projects').put({ id: 'legacy-p1', title: 'Legacy v1 Project' });
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => reject(tx.error);
      };
      req.onerror = () => reject(req.error);
    });

    const { db, migrationReport } = await openRilDatabase(2);
    expect(migrationReport).not.toBeNull();
    expect(migrationReport?.fromVersion).toBe(1);
    expect(migrationReport?.toVersion).toBe(2);
    const projects = await getAllRecords<{ id: string; title: string }>('projects', db);
    expect(projects.some((p) => p.id === 'legacy-p1')).toBe(true);
    db.close();
  });

  it('syncs legacy WorkspaceState, exports validated SHA-256 backup, rejects tampering, and restores cleanly', async () => {
    const ws = createInitialWorkspaceState();
    ws.sectionNotes['m01'] = 'Preserved note across backup & restore.';
    ws.tasks.push({
      id: 't-test-1',
      text: 'Verify PRISMA 2020 checklist',
      moduleId: 'm06',
      done: false,
      createdAt: Date.now(),
    });

    await syncLegacyWorkspaceToIdb(ws);
    const pkg = await buildValidatedBackupPackage(ws);
    expect(pkg.packageType).toBe('ril-full-workspace-backup');
    expect(pkg.secretsExcluded).toBe(true);

    const json = JSON.stringify(pkg);
    const validInspect = await inspectAndValidateBackup(json);
    expect(validInspect.ok).toBe(true);

    // Tamper checksum mismatch check
    const tamperedObj = { ...pkg, workspace: { ...pkg.workspace, theme: 'dark' } };
    const tamperedCheck = await inspectAndValidateBackup(JSON.stringify(tamperedObj));
    expect(tamperedCheck.ok).toBe(false);

    // Future schema version rejection check
    const futureObj = { ...pkg, schemaVersion: 99 };
    const futureCheck = await inspectAndValidateBackup(JSON.stringify(futureObj));
    expect(futureCheck.ok).toBe(false);

    // Clear and restore cleanly
    await clearStore('projects');
    await restoreValidatedBackup(pkg);
    const restoredCounts = await getStoreCounts();
    expect(restoredCounts.projects).toBeGreaterThan(0);
    expect(restoredCounts.livingManuals).toBe(6);
  });

  it('encrypts and decrypts backups with PBKDF2 + AES-GCM-256 and rejects wrong passphrases', async () => {
    const payload = JSON.stringify({ study: 'Coastal Adaptation SLR', secretSafe: true });
    const envelope = await encryptPayloadAesGcm(payload, 'correct-horse-battery');
    expect(envelope.cipher).toBe('AES-GCM-256');
    expect(envelope.kdf).toBe('PBKDF2-SHA256');

    const decrypted = await decryptPayloadAesGcm(envelope, 'correct-horse-battery');
    expect(decrypted).toBe(payload);

    await expect(decryptPayloadAesGcm(envelope, 'wrong-passphrase')).rejects.toThrow();
  });

  it('detects tampering in hash-chained localAuditRecords', async () => {
    await appendHashChainedAudit({
      actor: 'human',
      cycle: 'CycleA',
      action: 'LOCK_PROTOCOL',
      target: 'proj-1',
    });
    const second = await appendHashChainedAudit({
      actor: 'agent',
      cycle: 'CycleB',
      action: 'RADAR_SCAN',
      target: 'openalex',
    });

    const okRes = await verifyLocalAuditChain();
    expect(okRes.valid).toBe(true);
    expect(okRes.totalEntries).toBe(2);

    // Tamper second entry target without updating hash
    const tampered: LocalAuditRecord = { ...second, target: 'tampered-target' };
    await putRecord('localAuditRecords', tampered);
    const brokenRes = await verifyLocalAuditChain();
    expect(brokenRes.valid).toBe(false);
    expect(brokenRes.brokenAtId).toBe(second.id);
  });

  it('orders same-millisecond local audit records deterministically via monotonic seq across rapid bursts', async () => {
    const fixedTs = 1764000000000;
    vi.spyOn(Date, 'now').mockReturnValue(fixedTs);

    const inserted: LocalAuditRecord[] = [];
    for (let i = 0; i < 20; i++) {
      const rec = await appendHashChainedAudit({
        actor: 'system',
        cycle: 'Governance',
        action: `BURST_ACTION_${i}`,
        target: `item-${i}`,
      });
      inserted.push(rec);
    }

    expect(inserted.every((r) => r.timestamp === fixedTs)).toBe(true);
    expect(inserted.map((r) => r.seq)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));

    // Verify repeatedly to confirm zero nondeterministic ordering
    for (let run = 0; run < 3; run++) {
      const check = await verifyLocalAuditChain();
      expect(check.valid).toBe(true);
      expect(check.totalEntries).toBe(20);
      expect(check.brokenAtId).toBeNull();
    }
  });

  it('remains backward-compatible with legacy seq-less localAuditRecords and continues chaining monotonically', async () => {
    const legacy1Input = JSON.stringify({
      id: 'aud-legacy-1',
      timestamp: 1000,
      actor: 'system',
      cycle: 'Governance',
      action: 'LEGACY_INIT',
      target: 'boot',
      previousHash: 'GENESIS-0000',
    });
    const legacy1Hash = await sha256Hex(legacy1Input);
    await putRecord('localAuditRecords', {
      id: 'aud-legacy-1',
      timestamp: 1000,
      actor: 'system',
      cycle: 'Governance',
      action: 'LEGACY_INIT',
      target: 'boot',
      previousHash: 'GENESIS-0000',
      recordHash: legacy1Hash,
    });

    const appended = await appendHashChainedAudit({
      actor: 'human',
      cycle: 'CycleA',
      action: 'POST_LEGACY_EVENT',
      target: 'proj-legacy',
    });
    expect(appended.previousHash).toBe(legacy1Hash);
    expect(appended.seq).toBe(2);

    const check = await verifyLocalAuditChain();
    expect(check.valid).toBe(true);
    expect(check.totalEntries).toBe(2);
  });

  it('clears only application cache buckets without touching IndexedDB records', async () => {
    const ws = createInitialWorkspaceState();
    await syncLegacyWorkspaceToIdb(ws);

    const deletedKeys: string[] = [];
    (globalThis as unknown as { caches: unknown }).caches = {
      keys: async () => ['workbox-precache-v2', 'ril-manuals-canon', 'unrelated-bucket'],
      delete: async (k: string) => {
        deletedKeys.push(k);
        return true;
      },
    };

    const res = await clearApplicationCachesOnly();
    expect(res.clearedCacheNames).toEqual(['workbox-precache-v2', 'ril-manuals-canon']);
    expect(deletedKeys).not.toContain('unrelated-bucket');
    expect(res.indexedDbUntouched).toBe(true);

    const counts = await getStoreCounts();
    expect(counts.projects).toBeGreaterThan(0);
  });
});
