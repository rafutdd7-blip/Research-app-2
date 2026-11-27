// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CURRICULUM_MODULES, SIX_STAGE_FUNNEL } from '../data/curriculum';
import {
  RilEcosystemProvider,
  useRilEcosystem,
} from '../state/RilEcosystemContext';
import { WorkspaceProvider } from '../state/WorkspaceContext';
import { IDB_NAME, getAllRecords, openRilDatabase } from '../storage/idbStore';
import type { ProjectRecord, SeedSourceRecord } from '../types/governance';
import {
  LOCAL_ONLY_IDB_STORES,
  MIGRATED_SQLITE_STORES,
} from '../utils/migrationCanonical';

async function resetIndexedDb() {
  await new Promise<void>((resolve) => {
    const req = indexedDB.deleteDatabase(IDB_NAME);
    req.onsuccess = () => resolve();
    req.onerror = () => resolve();
    req.onblocked = () => resolve();
  });
}

async function flushUi(ms = 40) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, ms));
  });
}

describe('Priority D — Canonical 10-Module Curriculum & Six-Stage Funnel Preservation', () => {
  it('preserves exact 10 learning modules, canonical titles, Six-Stage Funnel, and all 52 section anchors', () => {
    const learningModules = CURRICULUM_MODULES.filter((m) => m.id !== 'dashboard');
    expect(learningModules).toHaveLength(10);

    expect(learningModules.map((m) => [m.id, m.number, m.title])).toEqual([
      ['m01', '01', 'Research Foundations & Conceptual Design'],
      ['m02', '02', 'Research Environment & Project Architecture'],
      ['m03', '03', 'Subject Mapping & Scope'],
      ['m04', '04', 'Problem, Puzzle & Research Protocol'],
      ['m05', '05', 'Literature Search & Screening'],
      ['m06', '06', 'Evidence Mapping & Synthesis'],
      ['m07', '07', 'R Programming Lab'],
      ['m08', '08', 'Research Governance, Ethics & AI Accountability'],
      ['m09', '09', 'Final Checklist & Research Quality Assurance'],
      ['m10', '10', 'Comparative AI Evaluation & Research Validation Framework'],
    ]);

    expect(SIX_STAGE_FUNNEL).toHaveLength(6);
    expect(SIX_STAGE_FUNNEL.map((s) => s.stage)).toEqual([1, 2, 3, 4, 5, 6]);

    const allSections = CURRICULUM_MODULES.flatMap((m) => m.sections);
    expect(allSections.length).toBe(52);
    expect(new Set(allSections.map((s) => s.id)).size).toBe(52);

    expect(MIGRATED_SQLITE_STORES).toHaveLength(6);
    expect(LOCAL_ONLY_IDB_STORES).toHaveLength(22);
    expect(MIGRATED_SQLITE_STORES.length + LOCAL_ONLY_IDB_STORES.length).toBe(28);
  });
});

describe('Priority B3 — Client Sync Error Handling, Retry Queue & Guest Mode Preservation', () => {
  let container: HTMLDivElement;
  let root: Root | null = null;
  const originalFetch = globalThis.fetch;

  beforeEach(async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    window.localStorage.clear();
    window.sessionStorage.clear();
    await resetIndexedDb();
    container = document.createElement('div');
    document.body.appendChild(container);
  });

  afterEach(async () => {
    if (root) {
      await act(async () => {
        root?.unmount();
      });
      root = null;
    }
    container.remove();
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('transitions to sync-error on server HTTP 500/network/401 failure without falling back to local-guest IndexedDB, deletes seeds on server, and recovers via retryPendingSync', async () => {
    let failDraftPut = false;
    let failNetworkThought = false;
    let failSeedDelete = false;
    let expireSessionOnGate = false;
    const deletedSeedCalls: string[] = [];

    const initialServerProject: ProjectRecord = {
      id: 'srv-proj-1',
      createdAt: 1000,
      updatedAt: 1000,
      recordVersion: 1,
      projectId: 'srv-proj-1',
      ownerId: 'user-srv-1',
      sourceType: 'user',
      verificationStatus: 'Implemented',
      storageClass: 'Class 2 — Personal Workspace',
      title: 'Authenticated Study',
      domain: 'Policy',
      status: 'draft',
      pinnedManualVersions: {},
      pinnedCanonVersion: '3.1.0',
      activePlanVersionId: null,
      lockedSnapshotCount: 0,
      hasRestrictedDataWarning: false,
    };

    const initialServerSeed: SeedSourceRecord = {
      id: 'srv-seed-1',
      createdAt: 1000,
      updatedAt: 1000,
      recordVersion: 1,
      projectId: 'srv-proj-1',
      ownerId: 'user-srv-1',
      sourceType: 'user',
      verificationStatus: 'Source-verified',
      storageClass: 'Class 2 — Personal Workspace',
      title: 'Server Seed To Delete',
      authors: ['Author, A.'],
      sourceOrigin: 'manual',
      parsingFlags: [],
      screeningState: 'unscreened',
    };

    globalThis.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString();
      const method = (init?.method || 'GET').toUpperCase();

      if (url === '/api/health') {
        return new Response(
          JSON.stringify({
            ok: true,
            geminiConfigured: false,
            activeModel: 'gemini-4-hydrogen',
            sqlitePersistence: {
              connected: true,
              walEnabled: true,
              schemaVersion: 2,
              integrityOk: true,
            },
          }),
          { status: 200 },
        );
      }

      if (url === '/api/auth/me') {
        return new Response(
          JSON.stringify({
            ok: true,
            authenticated: true,
            user: {
              id: 'user-srv-1',
              email: 'researcher@example.org',
              displayName: 'Lead Researcher',
              role: 'researcher',
              createdAt: 1000,
            },
            csrfToken: 'csrf-test-token',
            quota: { dailyCallLimit: 25, dailyCallsUsed: 0, usageDate: '2026-11-25' },
          }),
          { status: 200 },
        );
      }

      if (url === '/api/projects' && method === 'GET') {
        return new Response(JSON.stringify({ ok: true, projects: [initialServerProject] }), { status: 200 });
      }

      if (url === '/api/projects/srv-proj-1' && method === 'GET') {
        return new Response(
          JSON.stringify({
            ok: true,
            project: initialServerProject,
            planVersions: [],
            gateDecisions: [],
            rawThoughts: [],
            seedSources: [initialServerSeed],
          }),
          { status: 200 },
        );
      }

      if (url.startsWith('/api/audit/verify')) {
        return new Response(JSON.stringify({ ok: true, verification: { valid: true, totalEntries: 1, brokenAtSeq: null, brokenAtId: null, latestHash: 'a', checkpointsTotal: 0, checkpointsVerified: 0, guarantees: [], limitations: [] } }), { status: 200 });
      }

      if (url.startsWith('/api/audit')) {
        return new Response(JSON.stringify({ ok: true, entries: [] }), { status: 200 });
      }

      if (url === '/api/projects/srv-proj-1/plans/draft' && method === 'PUT') {
        if (failDraftPut) {
          return new Response(JSON.stringify({ ok: false, error: 'Simulated SQLite busy 500' }), { status: 500 });
        }
        return new Response(JSON.stringify({ ok: true, updatedAt: Date.now() }), { status: 200 });
      }

      if (url === '/api/projects/srv-proj-1/thoughts' && method === 'POST') {
        if (failNetworkThought) {
          throw new Error('Simulated network disconnect');
        }
        return new Response(
          JSON.stringify({
            ok: true,
            thought: {
              id: 'srv-th-1',
              createdAt: Date.now(),
              updatedAt: Date.now(),
              recordVersion: 1,
              projectId: 'srv-proj-1',
              ownerId: 'user-srv-1',
              sourceType: 'user',
              verificationStatus: 'Unverified',
              storageClass: 'Class 2 — Personal Workspace',
              text: 'Recovered thought',
              tags: ['retry'],
              intakeSource: 'typed',
            },
          }),
          { status: 201 },
        );
      }

      if (url === '/api/projects/srv-proj-1/seeds/srv-seed-1' && method === 'DELETE') {
        deletedSeedCalls.push(url);
        if (failSeedDelete) {
          return new Response(JSON.stringify({ ok: false, error: 'Seed delete rejected 500' }), { status: 500 });
        }
        return new Response(JSON.stringify({ ok: true, deleted: true }), { status: 200 });
      }

      if (url === '/api/projects/srv-proj-1/gates' && method === 'POST') {
        if (expireSessionOnGate) {
          return new Response(JSON.stringify({ ok: false, error: 'Authentication required.' }), { status: 401 });
        }
        return new Response(
          JSON.stringify({
            ok: true,
            gateDecision: {
              id: 'srv-gate-1',
              createdAt: Date.now(),
              updatedAt: Date.now(),
              recordVersion: 1,
              projectId: 'srv-proj-1',
              ownerId: 'user-srv-1',
              sourceType: 'user',
              verificationStatus: 'Human-approved',
              storageClass: 'Class 2 — Personal Workspace',
              gateCategory: 'Ethics & IRB Compliance',
              title: 'Ethics',
              approved: true,
              reviewerName: 'Lead',
              rationale: 'Clean',
            },
          }),
          { status: 200 },
        );
      }

      return new Response(JSON.stringify({ ok: false, error: `Unexpected ${method} ${url}` }), { status: 404 });
    }) as typeof fetch;

    const ctxHolder: { current: ReturnType<typeof useRilEcosystem> | null } = { current: null };
    const Probe: React.FC = () => {
      ctxHolder.current = useRilEcosystem();
      return null;
    };

    root = createRoot(container);
    await act(async () => {
      root!.render(
        React.createElement(
          WorkspaceProvider,
          null,
          React.createElement(RilEcosystemProvider, null, React.createElement(Probe)),
        ),
      );
    });
    await flushUi(80);

    const ctx = () => {
      if (!ctxHolder.current) throw new Error('Context not mounted');
      return ctxHolder.current;
    };

    expect(ctx().ready).toBe(true);
    expect(ctx().authUser?.id).toBe('user-srv-1');
    expect(ctx().syncStatus).toBe('authenticated-synced');

    // Snapshot IndexedDB baseline before authenticated failures
    const { db } = await openRilDatabase();
    const initialIdbThoughts = await getAllRecords('rawThoughts', db);
    const initialIdbPlans = await getAllRecords('researchPlans', db);
    const initialIdbSeeds = await getAllRecords('seedSources', db);
    const initialIdbGates = await getAllRecords('gateDecisions', db);

    // 1. Trigger HTTP 500 on saveDraftPlan -> must enter sync-error and NOT write to local-guest IndexedDB
    failDraftPut = true;
    await act(async () => {
      const saveRes = await ctx().saveDraftPlan();
      expect(saveRes.ok).toBe(false);
    });
    expect(ctx().syncStatus).toBe('sync-error');
    expect(ctx().serverError).toContain('Simulated SQLite busy 500');
    expect(ctx().pendingSyncOperations.length).toBe(1);
    expect((await getAllRecords('researchPlans', db)).length).toBe(initialIdbPlans.length);

    // 2. Trigger network throw on addRawThought -> stays in sync-error & queues op without local-guest write
    failNetworkThought = true;
    await act(async () => {
      const thRes = await ctx().addRawThought('Should queue on disconnect', ['net']);
      expect(thRes.ok).toBe(false);
    });
    expect(ctx().syncStatus).toBe('sync-error');
    expect(ctx().pendingSyncOperations.length).toBe(2);
    expect((await getAllRecords('rawThoughts', db)).length).toBe(initialIdbThoughts.length);

    // 3. Trigger HTTP 401 session expiry on gate decision -> clear message + queued, no local-guest gate write
    expireSessionOnGate = true;
    await act(async () => {
      const gRes = await ctx().upsertGateDecision({
        gateCategory: 'Ethics & IRB Compliance',
        title: 'Ethics',
        approved: true,
        reviewerName: 'Lead',
        rationale: 'Clean',
      });
      expect(gRes.ok).toBe(false);
      expect(gRes.error).toContain('401');
    });
    expect(ctx().syncStatus).toBe('sync-error');
    expect(ctx().serverError).toContain('401');
    expect(ctx().pendingSyncOperations.length).toBe(3);
    expect((await getAllRecords('gateDecisions', db)).length).toBe(initialIdbGates.length);

    // 4. Trigger HTTP 500 on deleteSeedSource -> seed remains visible until server confirms delete
    failSeedDelete = true;
    await act(async () => {
      const delFail = await ctx().deleteSeedSource('srv-seed-1');
      expect(delFail.ok).toBe(false);
    });
    expect(deletedSeedCalls).toHaveLength(1);
    expect(ctx().seedSources.some((s) => s.id === 'srv-seed-1')).toBe(true);
    expect(ctx().pendingSyncOperations.length).toBe(4);
    expect((await getAllRecords('seedSources', db)).length).toBe(initialIdbSeeds.length);

    // 5. Recover server connectivity & session -> retryPendingSync drains queue & transitions cleanly to authenticated-synced
    failDraftPut = false;
    failNetworkThought = false;
    failSeedDelete = false;
    expireSessionOnGate = false;

    await act(async () => {
      const retryRes = await ctx().retryPendingSync();
      expect(retryRes.ok).toBe(true);
      expect(retryRes.syncedCount).toBe(4);
      expect(retryRes.remainingCount).toBe(0);
    });
    await flushUi(40);
    expect(ctx().syncStatus).toBe('authenticated-synced');
    expect(ctx().serverError).toBeNull();
    expect(ctx().pendingSyncOperations).toHaveLength(0);
    expect(deletedSeedCalls).toHaveLength(2);
    db.close();
  });

  it('preserves Guest Mode local IndexedDB workflows when unauthenticated', async () => {
    globalThis.fetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url === '/api/health') {
        return new Response(JSON.stringify({ ok: true, geminiConfigured: false }), { status: 200 });
      }
      if (url === '/api/auth/me') {
        return new Response(
          JSON.stringify({ ok: true, authenticated: false, user: null, csrfToken: null }),
          { status: 200 },
        );
      }
      return new Response(JSON.stringify({ ok: false }), { status: 404 });
    }) as typeof fetch;

    const ctxHolder: { current: ReturnType<typeof useRilEcosystem> | null } = { current: null };
    const Probe: React.FC = () => {
      ctxHolder.current = useRilEcosystem();
      return null;
    };

    root = createRoot(container);
    await act(async () => {
      root!.render(
        React.createElement(
          WorkspaceProvider,
          null,
          React.createElement(RilEcosystemProvider, null, React.createElement(Probe)),
        ),
      );
    });
    await flushUi(80);

    const ctx = () => {
      if (!ctxHolder.current) throw new Error('Context not mounted');
      return ctxHolder.current;
    };

    expect(ctx().authUser).toBeNull();
    expect(ctx().syncStatus).toBe('guest-local');

    await act(async () => {
      const projRes = await ctx().createProject('Guest Study', 'Social Policy');
      expect(projRes.ok).toBe(true);
      const count = await ctx().addSeedSources([
        {
          sourceType: 'user',
          verificationStatus: 'Unverified',
          storageClass: 'Class 2 — Personal Workspace',
          title: 'Local Guest Paper',
          authors: ['Guest, A.'],
          sourceOrigin: 'manual',
          parsingFlags: [],
          screeningState: 'unscreened',
        },
      ]);
      expect(count).toBe(1);
    });

    expect(ctx().syncStatus).toBe('guest-local');
    expect(ctx().projects.some((p) => p.title === 'Guest Study')).toBe(true);
    expect(ctx().seedSources.some((s) => s.title === 'Local Guest Paper')).toBe(true);
  });
});
