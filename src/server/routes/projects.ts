import type { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Router, type Request, type Response } from 'express';
import type { z } from 'zod';
import { appendServerAudit } from '../audit';
import { getDefaultWorkspaceRoot, withImmediateTx } from '../db';
import {
  CANONICAL_WORKSPACE_FOLDERS,
  GateDecisionSchema,
  LockPlanSchema,
  ProjectCreateSchema,
  RawThoughtSchema,
  SeedSourceSchema,
  SixStagePlanPayloadSchema,
  WorkspaceFileWriteSchema,
} from '../validation';

interface ProjectRow {
  id: string;
  owner_id: string;
  title: string;
  domain: string;
  status: 'draft' | 'locked' | 'amended' | 'archived';
  pinned_manual_versions_json: string;
  pinned_canon_version: string;
  active_plan_version_id: string | null;
  locked_snapshot_count: number;
  has_restricted_data_warning: number;
  source_type: string;
  verification_status: string;
  storage_class: string;
  client_origin_id: string | null;
  record_version: number;
  created_at: number;
  updated_at: number;
}

function serializeProject(r: ProjectRow) {
  return {
    id: r.id,
    ownerId: r.owner_id,
    projectId: r.id,
    title: r.title,
    domain: r.domain,
    status: r.status,
    pinnedManualVersions: JSON.parse(r.pinned_manual_versions_json || '{}'),
    pinnedCanonVersion: r.pinned_canon_version,
    activePlanVersionId: r.active_plan_version_id,
    lockedSnapshotCount: r.locked_snapshot_count,
    hasRestrictedDataWarning: Boolean(r.has_restricted_data_warning),
    sourceType: r.source_type,
    verificationStatus: r.verification_status,
    storageClass: r.storage_class,
    recordVersion: r.record_version,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

function createBlankPlanPayload() {
  return {
    stage1SubjectArea: { disciplineMap: '', keyTerms: [], coreQuestions: '' },
    stage2ResearchArea: {
      scopeBoundaries: '',
      timeframe: '2015–2026',
      populationOrContext: '',
      exclusionRationale: '',
    },
    stage3ProblemArea: { phenomenon: '', tensionOrAnomaly: '', theoreticalPuzzle: '' },
    stage4ProblemIdentification: {
      mainQuestion: '',
      subQuestions: [],
      questionFramework: 'PCC' as const,
      eligibilityCriteria: [
        'EC1: Population / Actors explicitly bounded',
        'EC2: Core Concept / Phenomenon addressed',
        'EC3: Geographic / Institutional Context matches protocol',
        'EC4: Publication window & document type eligible',
      ],
    },
    stage5Configuration: {
      activeTrack: 'Track B' as const,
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

function ensureOwnedProject(
  db: DatabaseSync,
  projectId: string,
  userId: string,
  res: Response,
): ProjectRow | null {
  const proj = db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId) as
    | ProjectRow
    | undefined;
  if (!proj) {
    res.status(404).json({ ok: false, error: 'Project not found.' });
    return null;
  }
  if (proj.owner_id !== userId) {
    res.status(403).json({
      ok: false,
      error: 'Forbidden: project belongs to another researcher account.',
    });
    return null;
  }
  return proj;
}

export function createProjectsRouter(
  db: DatabaseSync,
  middleware: {
    requireAuth: (req: Request, res: Response, next: () => void) => void;
    requireCsrf: (req: Request, res: Response, next: () => void) => void;
  },
  workspaceRoot = getDefaultWorkspaceRoot(),
): Router {
  const router = Router();
  router.use(middleware.requireAuth);
  router.use(middleware.requireCsrf);

  router.get('/', (req: Request, res: Response) => {
    const userId = req.auth!.user.id;
    const rows = db
      .prepare('SELECT * FROM projects WHERE owner_id = ? ORDER BY updated_at DESC')
      .all(userId) as unknown as ProjectRow[];
    res.json({ ok: true, projects: rows.map(serializeProject) });
  });

  router.post('/', (req: Request, res: Response) => {
    const parsed = ProjectCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
      });
      return;
    }

    const user = req.auth!.user;
    const now = Date.now();
    const projectId = `proj-${now}-${crypto.randomBytes(3).toString('hex')}`;
    const manualPinsJson = JSON.stringify(
      parsed.data.pinnedManualVersions || {
        'user-manual': '2.4.0',
        'methodology-manual': '2.2.0',
        'local-env-manual': '1.9.0',
        'troubleshooting-manual': '1.6.0',
        'methodological-canon': parsed.data.pinnedCanonVersion,
        'software-api-docs': '2.0.0',
      },
    );
    const blankPlanJson = JSON.stringify(createBlankPlanPayload());

    const created = withImmediateTx(db, () => {
      db.prepare(
        `INSERT INTO projects (
          id, owner_id, title, domain, status, pinned_manual_versions_json,
          pinned_canon_version, active_plan_version_id, locked_snapshot_count,
          has_restricted_data_warning, source_type, verification_status,
          storage_class, record_version, created_at, updated_at
        ) VALUES (?, ?, ?, ?, 'draft', ?, ?, NULL, 0, ?, 'user', 'Implemented', 'Class 2 — Personal Workspace', 1, ?, ?)`,
      ).run(
        projectId,
        user.id,
        parsed.data.title,
        parsed.data.domain,
        manualPinsJson,
        parsed.data.pinnedCanonVersion,
        parsed.data.hasRestrictedDataWarning ? 1 : 0,
        now,
        now,
      );

      db.prepare(
        `INSERT INTO research_plans_draft (id, project_id, owner_id, payload_json, record_version, updated_at)
         VALUES (?, ?, ?, ?, 1, ?)`,
      ).run(`draft-${projectId}`, projectId, user.id, blankPlanJson, now);

      appendServerAudit(
        db,
        {
          actorUserId: user.id,
          actorRole: user.role,
          actorType: 'human',
          cycle: 'CycleA',
          action: 'PROJECT_CREATED',
          targetType: 'project',
          targetId: projectId,
          metadata: { title: parsed.data.title, domain: parsed.data.domain },
        },
        true,
      );

      return db.prepare('SELECT * FROM projects WHERE id = ?').get(projectId) as unknown as ProjectRow;
    });

    res.status(201).json({ ok: true, project: serializeProject(created) });
  });

  router.get('/:id', (req: Request, res: Response) => {
    const projectId = String(req.params.id);
    const proj = ensureOwnedProject(db, projectId, req.auth!.user.id, res);
    if (!proj) return;

    const draftRow = db
      .prepare('SELECT payload_json, updated_at, record_version FROM research_plans_draft WHERE project_id = ?')
      .get(projectId) as { payload_json: string; updated_at: number; record_version: number } | undefined;

    const versions = db
      .prepare('SELECT * FROM plan_versions WHERE project_id = ? ORDER BY version_number DESC')
      .all(projectId) as unknown as {
      id: string;
      project_id: string;
      owner_id: string;
      version_number: number;
      locked: number;
      amendment_reason: string;
      parent_version_id: string | null;
      payload_json: string;
      sha256_digest: string;
      created_at: number;
    }[];

    const gates = db
      .prepare('SELECT * FROM gate_decisions WHERE project_id = ? ORDER BY updated_at DESC')
      .all(projectId) as unknown as {
      id: string;
      project_id: string;
      owner_id: string;
      gate_category: string;
      title: string;
      approved: number;
      reviewer_name: string;
      rationale: string;
      record_version: number;
      created_at: number;
      updated_at: number;
    }[];

    const thoughts = db
      .prepare('SELECT * FROM raw_thoughts WHERE project_id = ? ORDER BY created_at DESC')
      .all(projectId) as unknown as {
      id: string;
      project_id: string;
      owner_id: string;
      text: string;
      tags_json: string;
      intake_source: string;
      created_at: number;
      updated_at: number;
    }[];

    const seeds = db
      .prepare('SELECT * FROM seed_sources WHERE project_id = ? ORDER BY created_at DESC')
      .all(projectId) as unknown as {
      id: string;
      project_id: string;
      owner_id: string;
      title: string;
      authors_json: string;
      year: string | null;
      doi: string | null;
      url: string | null;
      source_origin: string;
      abstract_or_excerpt: string | null;
      parsing_flags_json: string;
      copyright_confirmed: number;
      screening_state: string;
      verification_status: string;
      storage_class: string;
      record_version: number;
      created_at: number;
      updated_at: number;
    }[];

    const files = db
      .prepare(
        'SELECT id, folder, relative_path, sha256, size_bytes, storage_class, created_at, updated_at FROM workspace_files WHERE project_id = ? ORDER BY updated_at DESC',
      )
      .all(projectId);

    res.json({
      ok: true,
      project: serializeProject(proj),
      draftPlan: draftRow ? JSON.parse(draftRow.payload_json) : createBlankPlanPayload(),
      planVersions: versions.map((v) => ({
        id: v.id,
        projectId: v.project_id,
        ownerId: v.owner_id,
        versionNumber: v.version_number,
        locked: Boolean(v.locked),
        amendmentReason: v.amendment_reason,
        parentVersionId: v.parent_version_id,
        payload: JSON.parse(v.payload_json),
        sha256Digest: v.sha256_digest,
        createdAt: v.created_at,
        updatedAt: v.created_at,
        recordVersion: v.version_number,
        sourceType: 'user',
        verificationStatus: 'Human-approved',
        storageClass: 'Class 2 — Personal Workspace',
      })),
      gateDecisions: gates.map((g) => ({
        id: g.id,
        projectId: g.project_id,
        ownerId: g.owner_id,
        gateCategory: g.gate_category,
        title: g.title,
        approved: Boolean(g.approved),
        reviewerName: g.reviewer_name,
        rationale: g.rationale,
        recordVersion: g.record_version,
        createdAt: g.created_at,
        updatedAt: g.updated_at,
        sourceType: 'user',
        verificationStatus: g.approved ? 'Human-approved' : 'Pending',
        storageClass: 'Class 2 — Personal Workspace',
      })),
      rawThoughts: thoughts.map((t) => ({
        id: t.id,
        projectId: t.project_id,
        ownerId: t.owner_id,
        text: t.text,
        tags: JSON.parse(t.tags_json || '[]'),
        intakeSource: t.intake_source,
        createdAt: t.created_at,
        updatedAt: t.updated_at,
        recordVersion: 1,
        sourceType: 'user',
        verificationStatus: 'Unverified',
        storageClass: 'Class 2 — Personal Workspace',
      })),
      seedSources: seeds.map((s) => ({
        id: s.id,
        projectId: s.project_id,
        ownerId: s.owner_id,
        title: s.title,
        authors: JSON.parse(s.authors_json || '[]'),
        year: s.year || undefined,
        doi: s.doi || undefined,
        url: s.url || undefined,
        sourceOrigin: s.source_origin,
        abstractOrExcerpt: s.abstract_or_excerpt || undefined,
        parsingFlags: JSON.parse(s.parsing_flags_json || '[]'),
        copyrightConfirmed: Boolean(s.copyright_confirmed),
        screeningState: s.screening_state,
        verificationStatus: s.verification_status,
        storageClass: s.storage_class,
        recordVersion: s.record_version,
        createdAt: s.created_at,
        updatedAt: s.updated_at,
        sourceType: 'user',
      })),
      workspaceFiles: files,
    });
  });

  router.put('/:id/plans/draft', (req: Request, res: Response) => {
    const projectId = String(req.params.id);
    const proj = ensureOwnedProject(db, projectId, req.auth!.user.id, res);
    if (!proj) return;

    const parsed = SixStagePlanPayloadSchema.safeParse(req.body?.payload ?? req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
      });
      return;
    }

    const now = Date.now();
    const payloadJson = JSON.stringify(parsed.data);

    withImmediateTx(db, () => {
      db.prepare(
        `INSERT INTO research_plans_draft (id, project_id, owner_id, payload_json, record_version, updated_at)
         VALUES (?, ?, ?, ?, 1, ?)
         ON CONFLICT(project_id) DO UPDATE SET
           payload_json = excluded.payload_json,
           record_version = research_plans_draft.record_version + 1,
           updated_at = excluded.updated_at`,
      ).run(`draft-${projectId}`, projectId, req.auth!.user.id, payloadJson, now);

      db.prepare('UPDATE projects SET updated_at = ? WHERE id = ?').run(now, projectId);
      appendServerAudit(
        db,
        {
          actorUserId: req.auth!.user.id,
          actorRole: req.auth!.user.role,
          actorType: 'human',
          cycle: 'CycleA',
          action: 'SAVE_SIX_STAGE_DRAFT',
          targetType: 'project',
          targetId: projectId,
          metadata: { activeTrack: parsed.data.stage5Configuration.activeTrack },
        },
        true,
      );
    });

    res.json({ ok: true, updatedAt: now });
  });

  router.post('/:id/plans/lock', (req: Request, res: Response) => {
    const projectId = String(req.params.id);
    const proj = ensureOwnedProject(db, projectId, req.auth!.user.id, res);
    if (!proj) return;

    const parsed = LockPlanSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
      });
      return;
    }

    if (!parsed.data.payload.stage4ProblemIdentification.mainQuestion.trim()) {
      res.status(400).json({
        ok: false,
        error: 'Stage 4 Main Research Question is required before locking a protocol snapshot.',
      });
      return;
    }

    const existingCountRow = db
      .prepare('SELECT COALESCE(MAX(version_number), 0) AS max_ver FROM plan_versions WHERE project_id = ?')
      .get(projectId) as { max_ver: number };
    const existingMax = Number(existingCountRow.max_ver || 0);

    // Explicit protocol amendments (v2+) require an explicit non-empty reason
    if (existingMax >= 1 && (!parsed.data.amendmentReason || parsed.data.amendmentReason.trim().length < 5)) {
      res.status(400).json({
        ok: false,
        error: 'Protocol is already locked. Explicit amendmentReason (>= 5 chars) is required to record a new version.',
      });
      return;
    }

    const nextVer = existingMax + 1;
    const now = Date.now();
    const canonicalPayloadJson = JSON.stringify(parsed.data.payload);
    const sha256Digest = crypto.createHash('sha256').update(canonicalPayloadJson, 'utf8').digest('hex');
    const versionId = `pv-${projectId}-v${nextVer}-${now}`;
    const reason =
      parsed.data.amendmentReason?.trim() ||
      (nextVer === 1 ? 'Initial immutable protocol lock' : 'Explicit protocol amendment');

    const snapshot = withImmediateTx(db, () => {
      db.prepare(
        `INSERT INTO plan_versions (
          id, project_id, owner_id, version_number, locked, amendment_reason,
          parent_version_id, payload_json, sha256_digest, created_at
        ) VALUES (?, ?, ?, ?, 1, ?, ?, ?, ?, ?)`,
      ).run(
        versionId,
        projectId,
        req.auth!.user.id,
        nextVer,
        reason,
        proj.active_plan_version_id,
        canonicalPayloadJson,
        sha256Digest,
        now,
      );

      db.prepare(
        `UPDATE projects
         SET status = ?, active_plan_version_id = ?, locked_snapshot_count = ?, updated_at = ?, record_version = record_version + 1
         WHERE id = ?`,
      ).run(nextVer === 1 ? 'locked' : 'amended', versionId, nextVer, now, projectId);

      appendServerAudit(
        db,
        {
          actorUserId: req.auth!.user.id,
          actorRole: req.auth!.user.role,
          actorType: 'human',
          cycle: 'CycleA',
          action: nextVer === 1 ? 'LOCK_PROTOCOL_SNAPSHOT' : 'AMEND_LOCKED_PROTOCOL',
          targetType: 'plan_version',
          targetId: versionId,
          autonomyTier: 'L3',
          metadata: { projectId, versionNumber: nextVer, sha256Digest, reason },
        },
        true,
      );

      return {
        id: versionId,
        projectId,
        ownerId: req.auth!.user.id,
        versionNumber: nextVer,
        locked: true,
        amendmentReason: reason,
        parentVersionId: proj.active_plan_version_id,
        payload: parsed.data.payload,
        sha256Digest,
        createdAt: now,
      };
    });

    res.status(201).json({ ok: true, planVersion: snapshot });
  });

  router.post('/:id/gates', (req: Request, res: Response) => {
    const projectId = String(req.params.id);
    const proj = ensureOwnedProject(db, projectId, req.auth!.user.id, res);
    if (!proj) return;

    const parsed = GateDecisionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
      });
      return;
    }

    const now = Date.now();
    const user = req.auth!.user;
    const gateId = `gate-${projectId}-${parsed.data.gateCategory.replace(/[^a-z0-9]+/gi, '_')}`;

    const gateRecord = withImmediateTx(db, () => {
      db.prepare(
        `INSERT INTO gate_decisions (
          id, project_id, owner_id, gate_category, title, approved, reviewer_id,
          reviewer_name, rationale, record_version, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
        ON CONFLICT(project_id, gate_category) DO UPDATE SET
          title = excluded.title,
          approved = excluded.approved,
          reviewer_id = excluded.reviewer_id,
          reviewer_name = excluded.reviewer_name,
          rationale = excluded.rationale,
          record_version = gate_decisions.record_version + 1,
          updated_at = excluded.updated_at`,
      ).run(
        gateId,
        projectId,
        user.id,
        parsed.data.gateCategory,
        parsed.data.title,
        parsed.data.approved ? 1 : 0,
        user.id,
        parsed.data.reviewerName,
        parsed.data.rationale,
        now,
        now,
      );

      appendServerAudit(
        db,
        {
          actorUserId: user.id,
          actorRole: user.role,
          actorType: 'human',
          cycle: 'Governance',
          action: parsed.data.approved ? 'APPROVE_PAUSE_GATE' : 'HOLD_PAUSE_GATE',
          targetType: 'gate_decision',
          targetId: gateId,
          autonomyTier: 'L3',
          metadata: { projectId, gateCategory: parsed.data.gateCategory, approved: parsed.data.approved },
        },
        true,
      );

      return db
        .prepare('SELECT * FROM gate_decisions WHERE project_id = ? AND gate_category = ?')
        .get(projectId, parsed.data.gateCategory) as {
        id: string;
        project_id: string;
        gate_category: string;
        title: string;
        approved: number;
        reviewer_name: string;
        rationale: string;
        record_version: number;
        created_at: number;
        updated_at: number;
      };
    });

    res.json({
      ok: true,
      gateDecision: {
        id: gateRecord.id,
        projectId: gateRecord.project_id,
        gateCategory: gateRecord.gate_category,
        title: gateRecord.title,
        approved: Boolean(gateRecord.approved),
        reviewerName: gateRecord.reviewer_name,
        rationale: gateRecord.rationale,
        recordVersion: gateRecord.record_version,
        createdAt: gateRecord.created_at,
        updatedAt: gateRecord.updated_at,
      },
    });
  });

  router.post('/:id/thoughts', (req: Request, res: Response) => {
    const projectId = String(req.params.id);
    const proj = ensureOwnedProject(db, projectId, req.auth!.user.id, res);
    if (!proj) return;

    const parsed = RawThoughtSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, error: 'Valid thought text is required.' });
      return;
    }

    const now = Date.now();
    const id = `th-${now}-${crypto.randomBytes(3).toString('hex')}`;
    withImmediateTx(db, () => {
      db.prepare(
        `INSERT INTO raw_thoughts (id, project_id, owner_id, text, tags_json, intake_source, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(
        id,
        projectId,
        req.auth!.user.id,
        parsed.data.text,
        JSON.stringify(parsed.data.tags),
        parsed.data.intakeSource,
        now,
        now,
      );
      appendServerAudit(
        db,
        {
          actorUserId: req.auth!.user.id,
          actorRole: req.auth!.user.role,
          actorType: 'human',
          cycle: 'CycleA',
          action: 'ADD_RAW_THOUGHT',
          targetType: 'raw_thought',
          targetId: id,
          metadata: { projectId, tagCount: parsed.data.tags.length },
        },
        true,
      );
    });

    res.status(201).json({
      ok: true,
      thought: {
        id,
        projectId,
        ownerId: req.auth!.user.id,
        text: parsed.data.text,
        tags: parsed.data.tags,
        intakeSource: parsed.data.intakeSource,
        createdAt: now,
        updatedAt: now,
      },
    });
  });

  router.post('/:id/seeds', (req: Request, res: Response) => {
    const projectId = String(req.params.id);
    const proj = ensureOwnedProject(db, projectId, req.auth!.user.id, res);
    if (!proj) return;

    const bodyItems = Array.isArray(req.body?.items) ? req.body.items : [req.body];
    if (bodyItems.length === 0 || bodyItems.length > 100) {
      res.status(400).json({ ok: false, error: 'Provide 1 to 100 seed records.' });
      return;
    }

    const validated: z.infer<typeof SeedSourceSchema>[] = [];
    for (const item of bodyItems) {
      const parsed = SeedSourceSchema.safeParse(item);
      if (!parsed.success) {
        res.status(400).json({
          ok: false,
          error: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
        });
        return;
      }
      validated.push(parsed.data);
    }

    const now = Date.now();
    const created = withImmediateTx(db, () => {
      const inserted = [];
      for (let i = 0; i < validated.length; i++) {
        const s = validated[i];
        const id = `seed-${now}-${i}-${crypto.randomBytes(3).toString('hex')}`;
        db.prepare(
          `INSERT INTO seed_sources (
            id, project_id, owner_id, title, authors_json, year, doi, url, source_origin,
            abstract_or_excerpt, parsing_flags_json, copyright_confirmed, screening_state,
            verification_status, storage_class, record_version, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
        ).run(
          id,
          projectId,
          req.auth!.user.id,
          s.title,
          JSON.stringify(s.authors),
          s.year || null,
          s.doi || null,
          s.url || null,
          s.sourceOrigin,
          s.abstractOrExcerpt || null,
          JSON.stringify(s.parsingFlags),
          s.copyrightConfirmed ? 1 : 0,
          s.screeningState,
          s.verificationStatus,
          s.storageClass,
          now + i,
          now + i,
        );
        inserted.push({ id, ...s, projectId, ownerId: req.auth!.user.id, createdAt: now + i });
      }
      appendServerAudit(
        db,
        {
          actorUserId: req.auth!.user.id,
          actorRole: req.auth!.user.role,
          actorType: 'human',
          cycle: 'CycleA',
          action: 'ADD_SEED_SOURCES',
          targetType: 'project',
          targetId: projectId,
          metadata: { count: inserted.length },
        },
        true,
      );
      return inserted;
    });

    res.status(201).json({ ok: true, items: created });
  });

  router.patch('/:id/seeds/:seedId', (req: Request, res: Response) => {
    const projectId = String(req.params.id);
    const seedId = String(req.params.seedId);
    const proj = ensureOwnedProject(db, projectId, req.auth!.user.id, res);
    if (!proj) return;

    const state = req.body?.screeningState;
    if (!['unscreened', 'included', 'excluded', 'uncertain'].includes(state)) {
      res.status(400).json({ ok: false, error: 'Invalid screeningState.' });
      return;
    }

    const info = db
      .prepare(
        'UPDATE seed_sources SET screening_state = ?, record_version = record_version + 1, updated_at = ? WHERE id = ? AND project_id = ? AND owner_id = ?',
      )
      .run(state, Date.now(), seedId, projectId, req.auth!.user.id);
    if (!info.changes) {
      res.status(404).json({ ok: false, error: 'Seed source not found.' });
      return;
    }
    res.json({ ok: true, id: seedId, screeningState: state });
  });

  router.delete('/:id/seeds/:seedId', (req: Request, res: Response) => {
    const projectId = String(req.params.id);
    const seedId = String(req.params.seedId);
    const proj = ensureOwnedProject(db, projectId, req.auth!.user.id, res);
    if (!proj) return;

    const deleted = withImmediateTx(db, () => {
      const info = db
        .prepare('DELETE FROM seed_sources WHERE id = ? AND project_id = ? AND owner_id = ?')
        .run(seedId, projectId, req.auth!.user.id);
      if (!info.changes) {
        return false;
      }
      appendServerAudit(
        db,
        {
          actorUserId: req.auth!.user.id,
          actorRole: req.auth!.user.role,
          actorType: 'human',
          cycle: 'CycleA',
          action: 'DELETE_SEED_SOURCE',
          targetType: 'seed_source',
          targetId: seedId,
          metadata: { projectId },
        },
        true,
      );
      return true;
    });

    if (!deleted) {
      res.status(404).json({ ok: false, error: 'Seed source not found.' });
      return;
    }

    res.json({ ok: true, id: seedId, projectId });
  });

  // Controlled 8-Folder Project Workspace Storage (Path Traversal & Five-Class Guarded)
  router.post('/:id/files', (req: Request, res: Response) => {
    const projectId = String(req.params.id);
    const proj = ensureOwnedProject(db, projectId, req.auth!.user.id, res);
    if (!proj) return;

    const parsed = WorkspaceFileWriteSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
      });
      return;
    }

    if (parsed.data.folder === '03_zotero_pdfs' && !parsed.data.nonCopyrightConfirmed) {
      res.status(400).json({
        ok: false,
        error: 'Copyright/license confirmation required before storing files in 03_zotero_pdfs.',
      });
      return;
    }

    // Strict canonical path confinement check
    const safeProjectId = projectId.replace(/[^A-Za-z0-9_-]/g, '');
    if (safeProjectId !== projectId || !CANONICAL_WORKSPACE_FOLDERS.includes(parsed.data.folder)) {
      res.status(400).json({ ok: false, error: 'Invalid workspace project path or folder.' });
      return;
    }

    const rootAbs = path.resolve(workspaceRoot);
    const projectBaseDir = path.resolve(rootAbs, safeProjectId);
    const folderDir = path.resolve(projectBaseDir, parsed.data.folder);
    const resolvedFile = path.resolve(folderDir, parsed.data.fileName);

    if (
      !projectBaseDir.startsWith(rootAbs + path.sep) ||
      !folderDir.startsWith(projectBaseDir + path.sep) ||
      !resolvedFile.startsWith(folderDir + path.sep)
    ) {
      res.status(400).json({ ok: false, error: 'Path traversal check failed.' });
      return;
    }

    fs.mkdirSync(folderDir, { recursive: true });
    const realRoot = fs.realpathSync(rootAbs);
    const realProjectDir = fs.realpathSync(projectBaseDir);
    const realFolderDir = fs.realpathSync(folderDir);
    if (
      !realProjectDir.startsWith(realRoot + path.sep) ||
      !realFolderDir.startsWith(realProjectDir + path.sep)
    ) {
      res.status(403).json({ ok: false, error: 'Symlink escape detected in workspace directory.' });
      return;
    }
    if (fs.existsSync(resolvedFile)) {
      const existingLstat = fs.lstatSync(resolvedFile);
      if (existingLstat.isSymbolicLink() || existingLstat.isDirectory()) {
        res.status(400).json({ ok: false, error: 'Cannot overwrite symlink or directory target.' });
        return;
      }
    }
    fs.writeFileSync(resolvedFile, parsed.data.content, 'utf8');

    const sizeBytes = Buffer.byteLength(parsed.data.content, 'utf8');
    const sha256 = crypto.createHash('sha256').update(parsed.data.content, 'utf8').digest('hex');
    const relPath = `${parsed.data.folder}/${parsed.data.fileName}`;
    const now = Date.now();
    const fileId = `wf-${now}-${crypto.randomBytes(3).toString('hex')}`;

    withImmediateTx(db, () => {
      db.prepare(
        `INSERT INTO workspace_files (
          id, project_id, owner_id, folder, relative_path, sha256, size_bytes, storage_class, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(project_id, relative_path) DO UPDATE SET
          sha256 = excluded.sha256,
          size_bytes = excluded.size_bytes,
          storage_class = excluded.storage_class,
          updated_at = excluded.updated_at`,
      ).run(
        fileId,
        projectId,
        req.auth!.user.id,
        parsed.data.folder,
        relPath,
        sha256,
        sizeBytes,
        parsed.data.storageClass,
        now,
        now,
      );

      appendServerAudit(
        db,
        {
          actorUserId: req.auth!.user.id,
          actorRole: req.auth!.user.role,
          actorType: 'human',
          cycle: 'CycleA',
          action: 'WORKSPACE_FILE_SAVED',
          targetType: 'workspace_file',
          targetId: relPath,
          metadata: { projectId, sha256, sizeBytes },
        },
        true,
      );
    });

    res.status(201).json({
      ok: true,
      file: {
        relativePath: relPath,
        folder: parsed.data.folder,
        sha256,
        sizeBytes,
        storageClass: parsed.data.storageClass,
        updatedAt: now,
      },
    });
  });

  router.get('/:id/files/read', (req: Request, res: Response) => {
    const projectId = String(req.params.id);
    const proj = ensureOwnedProject(db, projectId, req.auth!.user.id, res);
    if (!proj) return;

    const rel = String(req.query.path || '').trim();
    const safeProjectId = projectId.replace(/[^A-Za-z0-9_-]/g, '');
    if (
      safeProjectId !== projectId ||
      !rel ||
      rel.includes('\0') ||
      path.isAbsolute(rel) ||
      rel.startsWith('/') ||
      rel.startsWith('\\') ||
      rel.split(/[\\/]/).includes('..')
    ) {
      res.status(400).json({ ok: false, error: 'Invalid or unsafe relative workspace path.' });
      return;
    }

    const rootAbs = path.resolve(workspaceRoot);
    const projectBaseDir = path.resolve(rootAbs, safeProjectId);
    const targetFile = path.resolve(projectBaseDir, rel);

    if (
      !projectBaseDir.startsWith(rootAbs + path.sep) ||
      !targetFile.startsWith(projectBaseDir + path.sep)
    ) {
      res.status(400).json({ ok: false, error: 'Invalid or unsafe relative workspace path.' });
      return;
    }

    const relTopFolder = rel.split(/[\\/]/)[0];
    if (!CANONICAL_WORKSPACE_FOLDERS.includes(relTopFolder as (typeof CANONICAL_WORKSPACE_FOLDERS)[number])) {
      res.status(400).json({ ok: false, error: 'Workspace path must reside inside an authorized canonical folder.' });
      return;
    }

    let lstat: fs.Stats;
    try {
      lstat = fs.lstatSync(targetFile);
    } catch {
      res.status(404).json({ ok: false, error: 'Workspace file not found.' });
      return;
    }

    if (lstat.isDirectory()) {
      res.status(400).json({ ok: false, error: 'Requested workspace path is a directory, not a regular file.' });
      return;
    }

    let realBase: string;
    let realTarget: string;
    try {
      realBase = fs.realpathSync(projectBaseDir);
      realTarget = fs.realpathSync(targetFile);
    } catch {
      res.status(404).json({ ok: false, error: 'Workspace file target could not be resolved.' });
      return;
    }

    if (!realTarget.startsWith(realBase + path.sep)) {
      appendServerAudit(db, {
        actorUserId: req.auth!.user.id,
        actorRole: req.auth!.user.role,
        actorType: 'system',
        cycle: 'Governance',
        action: 'WORKSPACE_SYMLINK_ESCAPE_BLOCKED',
        targetType: 'workspace_file',
        targetId: rel,
        metadata: { projectId },
      });
      res.status(403).json({ ok: false, error: 'Symlink path escaping authorized project workspace is forbidden.' });
      return;
    }

    const realStat = fs.statSync(realTarget);
    if (!realStat.isFile()) {
      res.status(400).json({ ok: false, error: 'Requested workspace path is not a regular file.' });
      return;
    }

    const content = fs.readFileSync(realTarget, 'utf8');
    const sha256 = crypto.createHash('sha256').update(content, 'utf8').digest('hex');
    const sizeBytes = Buffer.byteLength(content, 'utf8');

    appendServerAudit(db, {
      actorUserId: req.auth!.user.id,
      actorRole: req.auth!.user.role,
      actorType: 'human',
      cycle: 'CycleA',
      action: 'WORKSPACE_FILE_READ',
      targetType: 'workspace_file',
      targetId: rel,
      metadata: { projectId, folder: relTopFolder, sha256, sizeBytes },
    });

    res.json({ ok: true, relativePath: rel, sha256, content });
  });

  return router;
}
