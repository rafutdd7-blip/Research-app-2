import type { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Router, type NextFunction, type Request, type Response } from 'express';
import {
  canonicalSerializeMigrationPayload,
  LOCAL_ONLY_IDB_STORES,
  MIGRATED_SQLITE_STORES,
} from '../../utils/migrationCanonical';
import {
  appendServerAudit,
  createSignedAuditCheckpoint,
  verifyServerAuditChain,
} from '../audit';
import type { UserRole } from '../auth';
import {
  createDatabaseBackup,
  getDefaultBackupRoot,
  restoreDatabaseFromBackup,
  verifyDatabaseIntegrity,
  withImmediateTx,
} from '../db';
import { IdbMigrationSchema } from '../validation';

function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<void>,
) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function createAuditAndBackupRouter(
  db: DatabaseSync,
  dbPath: string,
  middleware: {
    requireAuth: (req: Request, res: Response, next: () => void) => void;
    requireCsrf: (req: Request, res: Response, next: () => void) => void;
    requireRole: (roles: UserRole[]) => (req: Request, res: Response, next: () => void) => void;
  },
  backupRoot = getDefaultBackupRoot(),
): Router {
  const router = Router();
  router.use(middleware.requireAuth);
  router.use(middleware.requireCsrf);

  // List audit entries visible to user (admin/reviewer can audit all; researcher sees own)
  router.get('/audit', (req: Request, res: Response) => {
    const user = req.auth!.user;
    const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 50));
    const rows =
      user.role === 'admin' || user.role === 'reviewer'
        ? db.prepare('SELECT * FROM audit_ledger ORDER BY seq DESC LIMIT ?').all(limit)
        : db
            .prepare(
              'SELECT * FROM audit_ledger WHERE actor_user_id = ? ORDER BY seq DESC LIMIT ?',
            )
            .all(user.id, limit);

    res.json({ ok: true, entries: rows });
  });

  router.get('/audit/verify', (_req: Request, res: Response) => {
    const verification = verifyServerAuditChain(db);
    res.json({ ok: true, verification });
  });

  router.post(
    '/audit/checkpoint',
    middleware.requireRole(['admin', 'reviewer']),
    (req: Request, res: Response) => {
      const cp = createSignedAuditCheckpoint(db, req.auth!.user.id);
      appendServerAudit(db, {
        actorUserId: req.auth!.user.id,
        actorRole: req.auth!.user.role,
        actorType: 'human',
        cycle: 'Governance',
        action: 'AUDIT_CHECKPOINT_CREATED',
        targetType: 'audit_checkpoint',
        targetId: cp.id,
        autonomyTier: 'L3',
        metadata: { upToSeq: cp.up_to_seq, keyMode: cp.key_mode },
      });
      res.status(201).json({ ok: true, checkpoint: cp });
    },
  );

  router.get(
    '/backups',
    middleware.requireRole(['admin']),
    (_req: Request, res: Response) => {
      if (!fs.existsSync(backupRoot)) {
        res.json({ ok: true, backups: [] });
        return;
      }
      const files = fs
        .readdirSync(backupRoot)
        .filter((f) => f.endsWith('.manifest.json'))
        .sort()
        .reverse()
        .slice(0, 30)
        .map((f) => JSON.parse(fs.readFileSync(path.join(backupRoot, f), 'utf8')));
      res.json({ ok: true, backups: files });
    },
  );

  router.post(
    '/backups/create',
    middleware.requireRole(['admin']),
    asyncHandler(async (req: Request, res: Response) => {
      if (dbPath === ':memory:') {
        res.status(400).json({
          ok: false,
          error: 'File backup is unavailable for in-memory test database unless file-backed.',
        });
        return;
      }
      const backup = await createDatabaseBackup(db, backupRoot);
      appendServerAudit(db, {
        actorUserId: req.auth!.user.id,
        actorRole: req.auth!.user.role,
        actorType: 'human',
        cycle: 'Governance',
        action: 'SERVER_DB_BACKUP_CREATED',
        targetType: 'database_backup',
        targetId: backup.backupId,
        autonomyTier: 'L3',
        metadata: { sha256: backup.sha256, sizeBytes: backup.sizeBytes },
      });
      res.status(201).json({
        ok: true,
        backup: {
          backupId: backup.backupId,
          fileName: path.basename(backup.filePath),
          sha256: backup.sha256,
          sizeBytes: backup.sizeBytes,
          integrityCheck: backup.integrityCheck,
          createdAt: backup.createdAt,
        },
      });
    }),
  );

  router.post(
    '/backups/restore',
    middleware.requireRole(['admin']),
    asyncHandler(async (req: Request, res: Response) => {
      if (dbPath === ':memory:') {
        res.status(400).json({ ok: false, error: 'Cannot restore over in-memory database.' });
        return;
      }
      const fileName = String(req.body?.fileName || '').trim();
      const expectedSha256 = req.body?.expectedSha256 ? String(req.body.expectedSha256) : undefined;
      if (!fileName || !/^[A-Za-z0-9._-]+\.db$/.test(fileName)) {
        res.status(400).json({ ok: false, error: 'Valid backup .db filename is required.' });
        return;
      }

      const resolvedRoot = path.resolve(backupRoot);
      const targetBackup = path.resolve(resolvedRoot, fileName);
      if (!targetBackup.startsWith(resolvedRoot + path.sep)) {
        res.status(400).json({ ok: false, error: 'Invalid backup path.' });
        return;
      }

      const result = await restoreDatabaseFromBackup({
        backupFilePath: targetBackup,
        expectedSha256,
        targetDbPath: dbPath,
      });
      if (!result.ok) {
        appendServerAudit(db, {
          actorUserId: req.auth!.user.id,
          actorRole: req.auth!.user.role,
          actorType: 'human',
          cycle: 'Governance',
          action: 'SERVER_DB_BACKUP_RESTORE_REJECTED',
          targetType: 'database_backup',
          targetId: fileName,
          autonomyTier: 'L3',
          metadata: { reason: result.error || 'Backup validation failed.' },
        });
        res.status(400).json(result);
        return;
      }
      const integrity = verifyDatabaseIntegrity(db);
      appendServerAudit(db, {
        actorUserId: req.auth!.user.id,
        actorRole: req.auth!.user.role,
        actorType: 'human',
        cycle: 'Governance',
        action: 'SERVER_DB_BACKUP_RESTORED',
        targetType: 'database_backup',
        targetId: fileName,
        autonomyTier: 'L3',
        metadata: { integrityOk: integrity.ok },
      });
      res.json({ ok: true, restoredAt: result.restoredAt, integrity });
    }),
  );

  // Explicit IndexedDB -> SQLite Versioned Migration + Canonical Checksum Verification + Atomic Snapshot Rollback
  router.post('/migrations/import-idb', (req: Request, res: Response) => {
    const parsed = IdbMigrationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
      });
      return;
    }

    const user = req.auth!.user;
    const data = parsed.data;
    const normalizedStrategy: 'skip-existing' | 'update-drafts-from-local' =
      data.duplicateStrategy === 'update-drafts-from-local'
        ? 'update-drafts-from-local'
        : 'skip-existing';

    // Verify backupSha256 against canonical serialization of the actual submitted migration payload
    const canonicalJson = canonicalSerializeMigrationPayload({
      projects: req.body?.projects,
      researchPlans: req.body?.researchPlans,
      planVersions: req.body?.planVersions,
      gateDecisions: req.body?.gateDecisions,
      rawThoughts: req.body?.rawThoughts,
      seedSources: req.body?.seedSources,
    });
    const expectedSha = crypto.createHash('sha256').update(canonicalJson, 'utf8').digest('hex');
    const receivedSha = data.backupSha256.toLowerCase();
    const bufA = Buffer.from(expectedSha, 'utf8');
    const bufB = Buffer.from(receivedSha, 'utf8');
    if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
      appendServerAudit(db, {
        actorUserId: user.id,
        actorRole: user.role,
        actorType: 'human',
        cycle: 'Migration',
        action: 'IDB_MIGRATION_CHECKSUM_REJECTED',
        targetType: 'migration_batch',
        targetId: 'unverified-payload',
        metadata: { expectedShaPrefix: expectedSha.slice(0, 12) },
      });
      res.status(400).json({
        ok: false,
        error:
          'Migration payload SHA-256 checksum mismatch against canonical serialized records. Export or recompute package integrity before migrating.',
      });
      return;
    }

    const now = Date.now();
    const batchId = `mig-${now}-${crypto.randomBytes(3).toString('hex')}`;

    const summary = {
      projectsInserted: 0,
      projectsUpdatedFromLocal: 0,
      projectsSkippedDuplicate: 0,
      versionConflictsDetected: [] as { projectId: string; localVersion: number; serverVersion: number }[],
      plansImported: 0,
      plansUpdatedFromLocal: 0,
      lockedVersionsImported: 0,
      gatesImported: 0,
      thoughtsImported: 0,
      seedsImported: 0,
    };

    const projectIdMap = new Map<string, string>();
    const snapshottedProjects = new Set<string>();
    const snapshottedDrafts = new Set<string>();

    const saveProjectSnapshotOnce = (projectId: string) => {
      if (snapshottedProjects.has(projectId)) return;
      const prevProj = db
        .prepare(
          `SELECT id, title, domain, status, active_plan_version_id, locked_snapshot_count, record_version, updated_at
           FROM projects WHERE id = ? AND owner_id = ?`,
        )
        .get(projectId, user.id) as Record<string, unknown> | undefined;
      if (!prevProj) return;
      snapshottedProjects.add(projectId);
      db.prepare(
        `INSERT INTO migration_rollback_snapshots (
          id, batch_id, user_id, entity_type, entity_id, previous_state_json, created_at
        ) VALUES (?, ?, ?, 'project', ?, ?, ?)`,
      ).run(
        `migsnp-${now}-${crypto.randomBytes(4).toString('hex')}`,
        batchId,
        user.id,
        projectId,
        JSON.stringify(prevProj),
        now,
      );
    };

    withImmediateTx(db, () => {
      db.prepare(
        `INSERT INTO migration_batches (id, user_id, source_client, backup_sha256, status, summary_json, created_at)
         VALUES (?, ?, 'indexeddb-slr-ril-idb-v2', ?, 'pending', '{}', ?)`,
      ).run(batchId, user.id, expectedSha, now);

      for (const p of data.projects) {
        const existing = db
          .prepare('SELECT id, title, domain, record_version FROM projects WHERE owner_id = ? AND client_origin_id = ?')
          .get(user.id, p.id) as { id: string; title: string; domain: string; record_version: number } | undefined;

        if (existing) {
          projectIdMap.set(p.id, existing.id);
          if (p.recordVersion !== existing.record_version) {
            summary.versionConflictsDetected.push({
              projectId: p.id,
              localVersion: p.recordVersion,
              serverVersion: existing.record_version,
            });
          }
          if (normalizedStrategy === 'update-drafts-from-local') {
            saveProjectSnapshotOnce(existing.id);
            db.prepare(
              `UPDATE projects
               SET title = ?, domain = ?, record_version = record_version + 1, updated_at = ?
               WHERE id = ? AND owner_id = ?`,
            ).run(p.title, p.domain, p.updatedAt || now, existing.id, user.id);
            summary.projectsUpdatedFromLocal++;
          } else {
            summary.projectsSkippedDuplicate++;
          }
          continue;
        }

        const newProjId = `proj-mig-${now}-${crypto.randomBytes(3).toString('hex')}`;
        projectIdMap.set(p.id, newProjId);
        db.prepare(
          `INSERT INTO projects (
            id, owner_id, title, domain, status, pinned_manual_versions_json,
            pinned_canon_version, active_plan_version_id, locked_snapshot_count,
            has_restricted_data_warning, source_type, verification_status,
            storage_class, client_origin_id, migration_batch_id, record_version,
            created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, 0, ?, 'system-migration', 'Implemented', 'Class 2 — Personal Workspace', ?, ?, ?, ?, ?)`,
        ).run(
          newProjId,
          user.id,
          p.title,
          p.domain,
          p.status,
          JSON.stringify(p.pinnedManualVersions || {}),
          p.pinnedCanonVersion || '3.1.0',
          p.hasRestrictedDataWarning ? 1 : 0,
          p.id,
          batchId,
          p.recordVersion || 1,
          p.createdAt || now,
          p.updatedAt || now,
        );
        summary.projectsInserted++;
      }

      for (const plan of data.researchPlans) {
        const mappedProjId = projectIdMap.get(plan.projectId);
        if (!mappedProjId) continue;
        const existingDraft = db
          .prepare(
            'SELECT id, project_id, owner_id, payload_json, record_version, updated_at FROM research_plans_draft WHERE project_id = ?',
          )
          .get(mappedProjId) as Record<string, unknown> | undefined;
        if (existingDraft && normalizedStrategy === 'skip-existing') continue;

        if (existingDraft && !snapshottedDrafts.has(mappedProjId)) {
          snapshottedDrafts.add(mappedProjId);
          db.prepare(
            `INSERT INTO migration_rollback_snapshots (
              id, batch_id, user_id, entity_type, entity_id, previous_state_json, created_at
            ) VALUES (?, ?, ?, 'research_plan_draft', ?, ?, ?)`,
          ).run(
            `migsnp-${now}-${crypto.randomBytes(4).toString('hex')}`,
            batchId,
            user.id,
            mappedProjId,
            JSON.stringify(existingDraft),
            now,
          );
          summary.plansUpdatedFromLocal++;
        }

        db.prepare(
          `INSERT INTO research_plans_draft (id, project_id, owner_id, payload_json, record_version, updated_at)
           VALUES (?, ?, ?, ?, 1, ?)
           ON CONFLICT(project_id) DO UPDATE SET
             payload_json = excluded.payload_json,
             record_version = research_plans_draft.record_version + 1,
             updated_at = excluded.updated_at`,
        ).run(
          `draft-${mappedProjId}`,
          mappedProjId,
          user.id,
          JSON.stringify(plan.payload),
          plan.updatedAt || now,
        );
        summary.plansImported++;
      }

      for (const pv of data.planVersions) {
        const mappedProjId = projectIdMap.get(pv.projectId);
        if (!mappedProjId) continue;
        const dupVer = db
          .prepare('SELECT id FROM plan_versions WHERE project_id = ? AND version_number = ?')
          .get(mappedProjId, pv.versionNumber);
        if (dupVer) continue;

        const targetProj = db
          .prepare('SELECT migration_batch_id FROM projects WHERE id = ?')
          .get(mappedProjId) as { migration_batch_id: string | null } | undefined;
        if (targetProj && targetProj.migration_batch_id !== batchId) {
          saveProjectSnapshotOnce(mappedProjId);
        }

        const newPvId = `pv-mig-${now}-${pv.versionNumber}-${crypto.randomBytes(2).toString('hex')}`;
        db.prepare(
          `INSERT INTO plan_versions (
            id, project_id, owner_id, version_number, locked, amendment_reason,
            parent_version_id, payload_json, sha256_digest, migration_batch_id, created_at
          ) VALUES (?, ?, ?, ?, 1, ?, NULL, ?, ?, ?, ?)`,
        ).run(
          newPvId,
          mappedProjId,
          user.id,
          pv.versionNumber,
          pv.amendmentReason,
          JSON.stringify(pv.payload),
          pv.sha256Digest,
          batchId,
          pv.createdAt || now,
        );
        db.prepare(
          `UPDATE projects
           SET active_plan_version_id = ?,
               locked_snapshot_count = (SELECT COUNT(*) FROM plan_versions WHERE project_id = ?)
           WHERE id = ?`,
        ).run(newPvId, mappedProjId, mappedProjId);
        summary.lockedVersionsImported++;
      }

      for (const g of data.gateDecisions) {
        const mappedProjId = projectIdMap.get(g.projectId);
        if (!mappedProjId) continue;
        const dupGate = db
          .prepare('SELECT id FROM gate_decisions WHERE project_id = ? AND gate_category = ?')
          .get(mappedProjId, g.gateCategory);
        if (dupGate) continue;

        db.prepare(
          `INSERT INTO gate_decisions (
            id, project_id, owner_id, gate_category, title, approved, reviewer_id,
            reviewer_name, rationale, migration_batch_id, record_version, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
        ).run(
          `gate-mig-${now}-${crypto.randomBytes(3).toString('hex')}`,
          mappedProjId,
          user.id,
          g.gateCategory,
          g.title,
          g.approved ? 1 : 0,
          user.id,
          g.reviewerName,
          g.rationale,
          batchId,
          g.updatedAt || now,
          g.updatedAt || now,
        );
        summary.gatesImported++;
      }

      for (const th of data.rawThoughts) {
        const mappedProjId = projectIdMap.get(th.projectId);
        if (!mappedProjId) continue;
        const dupTh = db
          .prepare('SELECT id FROM raw_thoughts WHERE project_id = ? AND client_origin_id = ?')
          .get(mappedProjId, th.id);
        if (dupTh) continue;

        db.prepare(
          `INSERT INTO raw_thoughts (
            id, project_id, owner_id, text, tags_json, intake_source, client_origin_id,
            migration_batch_id, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        ).run(
          `th-mig-${now}-${crypto.randomBytes(3).toString('hex')}`,
          mappedProjId,
          user.id,
          th.text,
          JSON.stringify(th.tags || []),
          th.intakeSource || 'import',
          th.id,
          batchId,
          th.createdAt || now,
          th.createdAt || now,
        );
        summary.thoughtsImported++;
      }

      for (let i = 0; i < data.seedSources.length; i++) {
        const s = data.seedSources[i];
        const mappedProjId = projectIdMap.get(s.projectId);
        if (!mappedProjId) continue;
        const dupSeed = db
          .prepare('SELECT id FROM seed_sources WHERE project_id = ? AND client_origin_id = ?')
          .get(mappedProjId, s.id);
        if (dupSeed) continue;

        db.prepare(
          `INSERT INTO seed_sources (
            id, project_id, owner_id, title, authors_json, year, doi, url, source_origin,
            abstract_or_excerpt, parsing_flags_json, copyright_confirmed, screening_state,
            verification_status, storage_class, client_origin_id, migration_batch_id,
            record_version, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
        ).run(
          `seed-mig-${now}-${i}-${crypto.randomBytes(2).toString('hex')}`,
          mappedProjId,
          user.id,
          s.title,
          JSON.stringify(s.authors || []),
          s.year || null,
          s.doi || null,
          s.url || null,
          s.sourceOrigin,
          s.abstractOrExcerpt || null,
          JSON.stringify(s.parsingFlags || []),
          s.copyrightConfirmed ? 1 : 0,
          s.screeningState,
          s.verificationStatus,
          s.storageClass,
          s.id,
          batchId,
          s.createdAt || now,
          s.createdAt || now,
        );
        summary.seedsImported++;
      }

      // Verify post-migration record counts match before marking verified
      const verifiedProjCount = (
        db
          .prepare('SELECT COUNT(*) AS cnt FROM projects WHERE migration_batch_id = ?')
          .get(batchId) as { cnt: number }
      ).cnt;
      if (Number(verifiedProjCount) !== summary.projectsInserted) {
        throw new Error('Migration verification count mismatch.');
      }

      db.prepare(
        "UPDATE migration_batches SET status = 'verified', summary_json = ?, verified_at = ? WHERE id = ?",
      ).run(JSON.stringify(summary), Date.now(), batchId);

      appendServerAudit(
        db,
        {
          actorUserId: user.id,
          actorRole: user.role,
          actorType: 'human',
          cycle: 'Migration',
          action: 'IDB_MIGRATION_VERIFIED',
          targetType: 'migration_batch',
          targetId: batchId,
          metadata: {
            backupSha256: expectedSha,
            duplicateStrategy: normalizedStrategy,
            ...summary,
          },
        },
        true,
      );
    });

    res.status(201).json({
      ok: true,
      batchId,
      status: 'verified',
      duplicateStrategy: normalizedStrategy,
      summary,
      localDataPreserved: true,
      storeMapping: {
        migratedToSqlite: MIGRATED_SQLITE_STORES,
        localOnlyIndexedDb: LOCAL_ONLY_IDB_STORES,
      },
    });
  });

  router.post('/migrations/:batchId/rollback', (req: Request, res: Response) => {
    const batchId = String(req.params.batchId);
    const user = req.auth!.user;
    const batch = db
      .prepare('SELECT * FROM migration_batches WHERE id = ? AND user_id = ?')
      .get(batchId, user.id) as { id: string; status: string } | undefined;

    if (!batch) {
      res.status(404).json({ ok: false, error: 'Migration batch not found.' });
      return;
    }
    if (batch.status === 'rolled_back') {
      res.status(400).json({ ok: false, error: 'Migration batch was already rolled back.' });
      return;
    }

    const removed = withImmediateTx(db, () => {
      const snapshots = db
        .prepare(
          'SELECT entity_type, entity_id, previous_state_json FROM migration_rollback_snapshots WHERE batch_id = ? AND user_id = ?',
        )
        .all(batchId, user.id) as unknown as {
        entity_type: 'project' | 'research_plan_draft';
        entity_id: string;
        previous_state_json: string;
      }[];

      const touchedExistingProjectIds = new Set<string>(
        db
          .prepare('SELECT DISTINCT project_id FROM plan_versions WHERE migration_batch_id = ? AND owner_id = ?')
          .all(batchId, user.id)
          .map((r) => String((r as { project_id: string }).project_id)),
      );

      const sDel = db
        .prepare('DELETE FROM seed_sources WHERE migration_batch_id = ? AND owner_id = ?')
        .run(batchId, user.id).changes;
      const tDel = db
        .prepare('DELETE FROM raw_thoughts WHERE migration_batch_id = ? AND owner_id = ?')
        .run(batchId, user.id).changes;
      const gDel = db
        .prepare('DELETE FROM gate_decisions WHERE migration_batch_id = ? AND owner_id = ?')
        .run(batchId, user.id).changes;
      const pvDel = db
        .prepare('DELETE FROM plan_versions WHERE migration_batch_id = ? AND owner_id = ?')
        .run(batchId, user.id).changes;
      const pDel = db
        .prepare('DELETE FROM projects WHERE migration_batch_id = ? AND owner_id = ?')
        .run(batchId, user.id).changes;

      let draftsRestored = 0;
      let projectsRestored = 0;

      for (const snap of snapshots) {
        const prev = JSON.parse(snap.previous_state_json) as Record<string, unknown>;
        if (snap.entity_type === 'research_plan_draft') {
          const projStillExists = db
            .prepare('SELECT id FROM projects WHERE id = ? AND owner_id = ?')
            .get(String(prev.project_id), user.id);
          if (projStillExists) {
            db.prepare(
              `INSERT INTO research_plans_draft (id, project_id, owner_id, payload_json, record_version, updated_at)
               VALUES (?, ?, ?, ?, ?, ?)
               ON CONFLICT(project_id) DO UPDATE SET
                 payload_json = excluded.payload_json,
                 record_version = excluded.record_version,
                 updated_at = excluded.updated_at`,
            ).run(
              String(prev.id),
              String(prev.project_id),
              user.id,
              String(prev.payload_json),
              Number(prev.record_version || 1),
              Number(prev.updated_at || Date.now()),
            );
            draftsRestored++;
          }
        } else if (snap.entity_type === 'project') {
          const info = db
            .prepare(
              `UPDATE projects
               SET title = ?, domain = ?, status = ?, active_plan_version_id = ?,
                   locked_snapshot_count = ?, record_version = ?, updated_at = ?
               WHERE id = ? AND owner_id = ?`,
            )
            .run(
              String(prev.title),
              String(prev.domain),
              String(prev.status),
              prev.active_plan_version_id ? String(prev.active_plan_version_id) : null,
              Number(prev.locked_snapshot_count || 0),
              Number(prev.record_version || 1),
              Number(prev.updated_at || Date.now()),
              String(prev.id),
              user.id,
            );
          if (info.changes) projectsRestored++;
        }
      }

      // Consistency repair pass for any surviving projects whose migrated planVersions were removed
      for (const pid of touchedExistingProjectIds) {
        const surviving = db
          .prepare('SELECT id FROM projects WHERE id = ? AND owner_id = ?')
          .get(pid, user.id);
        if (!surviving) continue;
        const latestVer = db
          .prepare(
            'SELECT id FROM plan_versions WHERE project_id = ? ORDER BY version_number DESC LIMIT 1',
          )
          .get(pid) as { id: string } | undefined;
        const countRow = db
          .prepare('SELECT COUNT(*) AS cnt FROM plan_versions WHERE project_id = ?')
          .get(pid) as { cnt: number };
        db.prepare(
          'UPDATE projects SET active_plan_version_id = ?, locked_snapshot_count = ? WHERE id = ? AND owner_id = ?',
        ).run(latestVer?.id || null, Number(countRow?.cnt || 0), pid, user.id);
      }

      db.prepare("UPDATE migration_batches SET status = 'rolled_back', rolled_back_at = ? WHERE id = ?").run(
        Date.now(),
        batchId,
      );

      appendServerAudit(
        db,
        {
          actorUserId: user.id,
          actorRole: user.role,
          actorType: 'human',
          cycle: 'Migration',
          action: 'IDB_MIGRATION_ROLLED_BACK',
          targetType: 'migration_batch',
          targetId: batchId,
          autonomyTier: 'L3',
          metadata: { pDel, pvDel, gDel, tDel, sDel, draftsRestored, projectsRestored },
        },
        true,
      );

      return {
        projects: pDel,
        planVersions: pvDel,
        gates: gDel,
        thoughts: tDel,
        seeds: sDel,
        draftsRestored,
        projectsRestored,
      };
    });

    res.json({ ok: true, batchId, status: 'rolled_back', removed });
  });

  return router;
}
