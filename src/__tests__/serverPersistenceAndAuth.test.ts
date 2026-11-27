import { afterEach, describe, expect, it } from 'vitest';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { createRilApp, type RilAppInstance } from '../server/app';
import { appendServerAudit, verifyServerAuditChain } from '../server/audit';
import { canonicalSerializeMigrationPayload } from '../utils/migrationCanonical';

interface CookieJar {
  cookieHeader: string;
  csrfToken: string;
}

class HttpTestClient {
  public cookie = '';
  public csrfToken = '';

  constructor(private readonly baseUrl: string) {}

  async request<T = Record<string, unknown>>(
    method: string,
    urlPath: string,
    body?: unknown,
    extraHeaders: Record<string, string> = {},
  ): Promise<{ status: number; data: T & { ok?: boolean; error?: string }; headers: Headers }> {
    const headers: Record<string, string> = { ...extraHeaders };
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    if (this.cookie && !('cookie' in headers)) {
      headers['Cookie'] = this.cookie;
    }
    if (
      this.csrfToken &&
      !['GET', 'HEAD', 'OPTIONS'].includes(method.toUpperCase()) &&
      !('X-CSRF-Token' in headers)
    ) {
      headers['X-CSRF-Token'] = this.csrfToken;
    }

    const res = await fetch(`${this.baseUrl}${urlPath}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    const setCookie = res.headers.get('set-cookie');
    if (setCookie) {
      const pair = setCookie.split(';')[0];
      if (pair.endsWith('=')) {
        this.cookie = '';
      } else {
        this.cookie = pair;
      }
    }

    const data = (await res.json()) as T & {
      ok?: boolean;
      error?: string;
      csrfToken?: string;
    };
    if (data && typeof data.csrfToken === 'string') {
      this.csrfToken = data.csrfToken;
    }
    return { status: res.status, data, headers: res.headers };
  }

  snapshotJar(): CookieJar {
    return { cookieHeader: this.cookie, csrfToken: this.csrfToken };
  }
}

async function startTempServer(options: {
  tempDir?: string;
  sessionTtlMs?: number;
  trustProxy?: boolean;
  trustedOrigins?: string[];
  trustedHosts?: string[];
} = {}): Promise<{
  dir: string;
  dbPath: string;
  workspaceRoot: string;
  backupRoot: string;
  baseUrl: string;
  instance: RilAppInstance;
  closeServer: () => Promise<void>;
}> {
  const dir = options.tempDir || fs.mkdtempSync(path.join(os.tmpdir(), 'ril-slice1-'));
  const dbPath = path.join(dir, 'ril-test.db');
  const workspaceRoot = path.join(dir, 'workspaces');
  const backupRoot = path.join(dir, 'backups');

  const instance = createRilApp({
    dbPath,
    workspaceRoot,
    backupRoot,
    sessionTtlMs: options.sessionTtlMs,
    trustProxy: options.trustProxy,
    trustedOrigins: options.trustedOrigins,
    trustedHosts: options.trustedHosts,
  });

  const server = http.createServer(instance.app);
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve());
  });
  const addr = server.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  return {
    dir,
    dbPath,
    workspaceRoot,
    backupRoot,
    baseUrl,
    instance,
    closeServer: () =>
      new Promise<void>((resolve) => {
        server.close(() => {
          instance.close();
          resolve();
        });
      }),
  };
}

const cleanupDirs: string[] = [];
const activeClosers: (() => Promise<void>)[] = [];
const originalSigningSecret = process.env.RIL_AUDIT_SIGNING_SECRET;

afterEach(async () => {
  if (originalSigningSecret === undefined) {
    delete process.env.RIL_AUDIT_SIGNING_SECRET;
  } else {
    process.env.RIL_AUDIT_SIGNING_SECRET = originalSigningSecret;
  }
  while (activeClosers.length) {
    const closeFn = activeClosers.pop();
    if (closeFn) await closeFn().catch(() => null);
  }
  while (cleanupDirs.length) {
    const d = cleanupDirs.pop();
    if (d && fs.existsSync(d)) {
      fs.rmSync(d, { recursive: true, force: true });
    }
  }
});

describe('Vertical Slice #1 — SQLite Persistence, Auth, RBAC, Security & Audit Integrity', () => {
  it('enforces scrypt hashing, session cookies, CSRF, origin guard, rate limit, session expiry, and secret-free audit logs', async () => {
    const srv = await startTempServer();
    cleanupDirs.push(srv.dir);
    activeClosers.push(srv.closeServer);

    // Health check reports WAL + schema v2
    const health = await fetch(`${srv.baseUrl}/api/health`).then((r) => r.json());
    expect(health.ok).toBe(true);
    expect(health.sqlitePersistence.walEnabled).toBe(true);
    expect(health.sqlitePersistence.schemaVersion).toBe(2);
    expect(health.sqlitePersistence.integrityOk).toBe(true);

    // Unauthenticated protected route -> 401
    const unauth = await new HttpTestClient(srv.baseUrl).request('GET', '/api/projects');
    expect(unauth.status).toBe(401);

    // Register first user -> admin
    const admin = new HttpTestClient(srv.baseUrl);
    const regAdmin = await admin.request<{ user: { id: string; role: string } }>(
      'POST',
      '/api/auth/register',
      {
        email: 'lead.admin@example.org',
        displayName: 'Lead Admin',
        password: 'SuperSecretPassword!99',
      },
    );
    expect(regAdmin.status).toBe(201);
    expect(regAdmin.data.user.role).toBe('admin');
    expect(admin.cookie).toContain('ril_session=');

    // Verify DB never stores plaintext password
    const storedUser = srv.instance.db
      .prepare('SELECT password_hash, password_salt FROM users WHERE id = ?')
      .get(regAdmin.data.user.id) as { password_hash: string; password_salt: string };
    expect(storedUser.password_hash).not.toContain('SuperSecretPassword!99');
    expect(storedUser.password_hash.length).toBe(128);
    expect(storedUser.password_salt.length).toBe(32);

    // Register second user -> researcher
    const researcher = new HttpTestClient(srv.baseUrl);
    const regRes = await researcher.request<{ user: { id: string; role: string } }>(
      'POST',
      '/api/auth/register',
      {
        email: 'researcher.two@example.org',
        displayName: 'Researcher Two',
        password: 'AnotherPassword!88',
      },
    );
    expect(regRes.status).toBe(201);
    expect(regRes.data.user.role).toBe('researcher');

    // CSRF missing / bogus -> 403
    const noCsrf = await admin.request(
      'POST',
      '/api/projects',
      { title: 'Should Fail', domain: 'Policy' },
      { 'X-CSRF-Token': 'invalid-csrf-token' },
    );
    expect(noCsrf.status).toBe(403);

    // Untrusted Origin -> 403
    const badOrigin = await admin.request(
      'POST',
      '/api/projects',
      { title: 'Evil Cross Origin', domain: 'Policy' },
      { Origin: 'https://evil-attacker.example' },
    );
    expect(badOrigin.status).toBe(403);

    // Logout revokes active session
    const oldSnapshot = researcher.snapshotJar();
    const out = await researcher.request('POST', '/api/auth/logout', {});
    expect(out.status).toBe(200);

    const replayAfterLogout = await new HttpTestClient(srv.baseUrl).request(
      'GET',
      '/api/projects',
      undefined,
      { Cookie: oldSnapshot.cookieHeader },
    );
    expect(replayAfterLogout.status).toBe(401);

    // Login rate limiting after 5 failed attempts -> 429 & no password leaked in audit
    const brute = new HttpTestClient(srv.baseUrl);
    for (let i = 0; i < 5; i++) {
      const fail = await brute.request('POST', '/api/auth/login', {
        email: 'researcher.two@example.org',
        password: `WrongPassAttempt${i}`,
      });
      expect(fail.status).toBe(401);
    }
    const lockedOut = await brute.request('POST', '/api/auth/login', {
      email: 'researcher.two@example.org',
      password: 'AnotherPassword!88',
    });
    expect(lockedOut.status).toBe(429);
    expect(lockedOut.headers.get('retry-after')).toBeTruthy();

    const auditDump = JSON.stringify(
      srv.instance.db.prepare('SELECT * FROM audit_ledger').all(),
    );
    expect(auditDump).not.toContain('WrongPassAttempt');
    expect(auditDump).not.toContain('SuperSecretPassword!99');
    expect(auditDump).not.toContain('AnotherPassword!88');

    // Short TTL session expiration test on same DB file
    await srv.closeServer();
    const shortSrv = await startTempServer({ tempDir: srv.dir, sessionTtlMs: 50 });
    activeClosers.push(shortSrv.closeServer);

    const ephemeralClient = new HttpTestClient(shortSrv.baseUrl);
    const shortLogin = await ephemeralClient.request('POST', '/api/auth/login', {
      email: 'lead.admin@example.org',
      password: 'SuperSecretPassword!99',
    });
    expect(shortLogin.status).toBe(200);
    await new Promise((r) => setTimeout(r, 80));
    const expiredCheck = await ephemeralClient.request('GET', '/api/projects');
    expect(expiredCheck.status).toBe(401);
  });

  it('enforces cross-user project isolation, RBAC, immutable protocol locks/amendments, gates, and server restart persistence', async () => {
    const srv = await startTempServer();
    cleanupDirs.push(srv.dir);
    activeClosers.push(srv.closeServer);

    const admin = new HttpTestClient(srv.baseUrl);
    await admin.request('POST', '/api/auth/register', {
      email: 'owner.a@example.org',
      displayName: 'Owner A',
      password: 'PasswordAlpha!123',
    });

    const userB = new HttpTestClient(srv.baseUrl);
    const regB = await userB.request<{ user: { id: string } }>('POST', '/api/auth/register', {
      email: 'researcher.b@example.org',
      displayName: 'Researcher B',
      password: 'PasswordBravo!123',
    });

    // Owner A creates project
    const createdProj = await admin.request<{ project: { id: string } }>('POST', '/api/projects', {
      title: 'Coastal Governance SLR',
      domain: 'Climate Adaptation',
    });
    expect(createdProj.status).toBe(201);
    const projId = createdProj.data.project.id;

    // Cross-user isolation: User B cannot view, edit, lock, or upload files to Owner A's project
    expect((await userB.request('GET', `/api/projects/${projId}`)).status).toBe(403);
    expect(
      (
        await userB.request('POST', `/api/projects/${projId}/thoughts`, {
          text: 'Intrusion attempt',
          tags: ['bad'],
        })
      ).status,
    ).toBe(403);

    // RBAC: researcher cannot access admin backup or role mutation
    expect((await userB.request('POST', '/api/backups/create', {})).status).toBe(403);
    expect(
      (
        await userB.request('PATCH', `/api/auth/users/${regB.data.user.id}/role`, {
          role: 'admin',
        })
      ).status,
    ).toBe(403);
    expect((await userB.request('POST', '/api/audit/checkpoint', {})).status).toBe(403);

    // Admin promotes User B to reviewer -> can checkpoint audit, still cannot backup DB
    const promote = await admin.request('PATCH', `/api/auth/users/${regB.data.user.id}/role`, {
      role: 'reviewer',
    });
    expect(promote.status).toBe(200);
    expect((await userB.request('POST', '/api/audit/checkpoint', {})).status).toBe(201);
    expect((await userB.request('POST', '/api/backups/create', {})).status).toBe(403);

    // Save Six-Stage Draft, lock v1, enforce amendmentReason on v2, record gates, thoughts & seeds
    const validPlan = {
      stage1SubjectArea: {
        disciplineMap: 'Climate governance & policy',
        keyTerms: ['managed retreat', 'coastal resilience'],
        coreQuestions: 'How do coastal cities govern adaptation?',
      },
      stage2ResearchArea: {
        scopeBoundaries: 'South Asia 2015-2026',
        timeframe: '2015-2026',
        populationOrContext: 'Coastal municipalities',
        exclusionRationale: 'Exclude non-empirical opinion pieces',
      },
      stage3ProblemArea: {
        phenomenon: 'Uneven adaptation funding',
        tensionOrAnomaly: 'High vulnerability despite policy adoption',
        theoreticalPuzzle: 'Institutional decoupling in local governance',
      },
      stage4ProblemIdentification: {
        mainQuestion: 'What institutional mechanisms explain coastal adaptation uptake?',
        subQuestions: ['Which financing rules enable equity?'],
        questionFramework: 'PCC' as const,
        eligibilityCriteria: ['EC1: Coastal urban', 'EC2: Peer-reviewed'],
      },
      stage5Configuration: {
        activeTrack: 'Track B' as const,
        trackAEmpiricalDesign: {
          applicable: false,
          studyDesign: '',
          samplingPlan: '',
          measurementInstrument: '',
          deferReason: 'Phase 1 is SLR only',
        },
        trackBReviewConfiguration: {
          reviewType: 'Systematic Literature Review (PRISMA 2020)',
          databases: ['OpenAlex', 'Crossref'],
          booleanDraft: '("coastal adaptation" AND governance)',
          screeningRule: 'Dual review',
        },
      },
      stage6LiteratureMapping: {
        themeArchitecture: ['Financing', 'Equity'],
        benchmarkSeedsCount: 1,
        gapValidationNotes: 'Verified gap in municipal fiscal rules',
      },
    };

    expect(
      (await admin.request('PUT', `/api/projects/${projId}/plans/draft`, { payload: validPlan }))
        .status,
    ).toBe(200);

    const lockV1 = await admin.request<{ planVersion: { id: string; versionNumber: number } }>(
      'POST',
      `/api/projects/${projId}/plans/lock`,
      { payload: validPlan },
    );
    expect(lockV1.status).toBe(201);
    expect(lockV1.data.planVersion.versionNumber).toBe(1);

    // Direct SQL mutation on locked plan_versions blocked by SQLite trigger
    expect(() =>
      srv.instance.db
        .prepare("UPDATE plan_versions SET amendment_reason = 'tampered' WHERE id = ?")
        .run(lockV1.data.planVersion.id),
    ).toThrow(/immutable/i);

    // Second lock without explicit amendmentReason rejected
    const missingReason = await admin.request('POST', `/api/projects/${projId}/plans/lock`, {
      payload: validPlan,
    });
    expect(missingReason.status).toBe(400);

    // Second lock with explicit amendmentReason succeeds -> v2
    const updatedPlan = {
      ...validPlan,
      stage6LiteratureMapping: {
        ...validPlan.stage6LiteratureMapping,
        gapValidationNotes: 'Amended after benchmark screening check',
      },
    };
    const lockV2 = await admin.request<{ planVersion: { versionNumber: number } }>(
      'POST',
      `/api/projects/${projId}/plans/lock`,
      { payload: updatedPlan, amendmentReason: 'Added benchmark screening validation note' },
    );
    expect(lockV2.status).toBe(201);
    expect(lockV2.data.planVersion.versionNumber).toBe(2);

    // Record dual gates, thoughts & seed sources
    expect(
      (
        await admin.request('POST', `/api/projects/${projId}/gates`, {
          gateCategory: 'Ethics & IRB Compliance',
          title: 'Ethics Gate',
          approved: true,
          reviewerName: 'IRB Chair',
          rationale: 'Metadata only',
        })
      ).status,
    ).toBe(200);
    expect(
      (
        await admin.request('POST', `/api/projects/${projId}/gates`, {
          gateCategory: 'Methodology & Theory Fit',
          title: 'Method Gate',
          approved: true,
          reviewerName: 'Method Reviewer',
          rationale: 'Track A/B strictly separated',
        })
      ).status,
    ).toBe(200);
    expect(
      (
        await admin.request('POST', `/api/projects/${projId}/thoughts`, {
          text: 'Compare fiscal decentralization across deltas',
          tags: ['fiscal', 'delta'],
        })
      ).status,
    ).toBe(201);
    expect(
      (
        await admin.request('POST', `/api/projects/${projId}/seeds`, {
          items: [
            {
              title: 'Adaptive Coastal Governance Study',
              authors: ['Rahman, A.'],
              year: '2025',
              doi: '10.1000/test-doi',
              sourceOrigin: 'openalex',
            },
          ],
        })
      ).status,
    ).toBe(201);

    // Full server close & restart against same SQLite DB file
    await srv.closeServer();
    const restarted = await startTempServer({ tempDir: srv.dir });
    activeClosers.push(restarted.closeServer);

    const reAuth = new HttpTestClient(restarted.baseUrl);
    expect(
      (
        await reAuth.request('POST', '/api/auth/login', {
          email: 'owner.a@example.org',
          password: 'PasswordAlpha!123',
        })
      ).status,
    ).toBe(200);

    const detail = await reAuth.request<{
      project: { status: string; lockedSnapshotCount: number };
      planVersions: { versionNumber: number }[];
      gateDecisions: { approved: boolean }[];
      rawThoughts: { text: string }[];
      seedSources: { title: string }[];
    }>('GET', `/api/projects/${projId}`);

    expect(detail.status).toBe(200);
    expect(detail.data.project.status).toBe('amended');
    expect(detail.data.project.lockedSnapshotCount).toBe(2);
    expect(detail.data.planVersions.length).toBe(2);
    expect(detail.data.gateDecisions.length).toBe(2);
    expect(detail.data.rawThoughts[0].text).toContain('fiscal decentralization');
    expect(detail.data.seedSources[0].title).toBe('Adaptive Coastal Governance Study');
  });

  it('protects project workspace folders against path traversal, enforces copyright gate, checks audit tampering, enforces AI quotas, backs up/restores DB, and runs verified migration + rollback', async () => {
    const srv = await startTempServer();
    cleanupDirs.push(srv.dir);
    activeClosers.push(srv.closeServer);

    const admin = new HttpTestClient(srv.baseUrl);
    const regAdmin = await admin.request<{ user: { id: string } }>('POST', '/api/auth/register', {
      email: 'infra.admin@example.org',
      displayName: 'Infra Admin',
      password: 'InfraPassword!777',
    });

    const pRes = await admin.request<{ project: { id: string } }>('POST', '/api/projects', {
      title: 'Pre-Existing Server Study',
      domain: 'Health Policy',
    });
    const projId = pRes.data.project.id;

    // Path traversal & copyright gate in workspace files
    expect(
      (
        await admin.request('POST', `/api/projects/${projId}/files`, {
          folder: '00_admin',
          fileName: '../escape.txt',
          content: 'malicious',
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await admin.request('POST', `/api/projects/${projId}/files`, {
          folder: '03_zotero_pdfs',
          fileName: 'article.txt',
          content: 'pdf text',
          nonCopyrightConfirmed: false,
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await admin.request('POST', `/api/projects/${projId}/files`, {
          folder: '00_admin',
          fileName: 'protocol-note.md',
          content: '# Locked note',
        })
      ).status,
    ).toBe(201);
    const readBack = await admin.request<{ content: string }>(
      'GET',
      `/api/projects/${projId}/files/read?path=00_admin/protocol-note.md`,
    );
    expect(readBack.status).toBe(200);
    expect(readBack.data.content).toBe('# Locked note');
    expect(
      (
        await admin.request(
          'GET',
          `/api/projects/${projId}/files/read?path=../../package.json`,
        )
      ).status,
    ).toBe(400);

    // Server-side AI quota & consent enforcement
    expect(
      (
        await new HttpTestClient(srv.baseUrl).request('POST', '/api/ai/execute', {
          taskClass: 'A',
          promptText: 'Draft study',
          approvedByUser: true,
        })
      ).status,
    ).toBe(401);
    expect(
      (
        await admin.request('POST', '/api/ai/execute', {
          taskClass: 'A',
          promptText: 'Draft study',
          approvedByUser: false,
        })
      ).status,
    ).toBe(400);
    // Set user quota to 0 via admin endpoint and verify server blocks with 429
    expect(
      (
        await admin.request('PATCH', `/api/auth/users/${regAdmin.data.user.id}/quota`, {
          dailyCallLimit: 0,
        })
      ).status,
    ).toBe(200);
    const quotaHit = await admin.request('POST', '/api/ai/execute', {
      taskClass: 'A',
      promptText: 'Should be quota-blocked',
      approvedByUser: true,
    });
    expect(quotaHit.status).toBe(429);

    // Explicit IndexedDB -> SQLite Migration, Duplicate & Conflict Detection, Verification & Rollback
    const mig1Payload = {
      projects: [
        {
          id: 'idb-proj-1',
          title: 'Migrated IDB Study',
          domain: 'Public Health',
          status: 'draft',
          recordVersion: 1,
        },
      ],
      rawThoughts: [
        {
          id: 'idb-th-1',
          projectId: 'idb-proj-1',
          text: 'Migrated local thought',
          tags: ['triage'],
        },
      ],
      seedSources: [
        {
          id: 'idb-seed-1',
          projectId: 'idb-proj-1',
          title: 'Migrated Seed Article',
          authors: ['Doe, J.'],
          sourceOrigin: 'bibtex',
        },
      ],
    };
    const mig1Sha = crypto
      .createHash('sha256')
      .update(canonicalSerializeMigrationPayload(mig1Payload))
      .digest('hex');

    const mig1 = await admin.request<{
      batchId: string;
      localDataPreserved: boolean;
      summary: {
        projectsInserted: number;
        plansImported: number;
        thoughtsImported: number;
        seedsImported: number;
      };
    }>('POST', '/api/migrations/import-idb', {
      backupSha256: mig1Sha,
      duplicateStrategy: 'skip-existing',
      ...mig1Payload,
    });
    expect(mig1.status).toBe(201);
    expect(mig1.data.localDataPreserved).toBe(true);
    expect(mig1.data.summary.projectsInserted).toBe(1);
    expect(mig1.data.summary.thoughtsImported).toBe(1);
    expect(mig1.data.summary.seedsImported).toBe(1);

    // Re-importing with bumped local recordVersion reports duplicate skip + version conflict cleanly
    const migDupPayload = {
      projects: [
        {
          id: 'idb-proj-1',
          title: 'Migrated IDB Study Edited Locally',
          domain: 'Public Health',
          status: 'draft',
          recordVersion: 3,
        },
      ],
    };
    const migDupSha = crypto
      .createHash('sha256')
      .update(canonicalSerializeMigrationPayload(migDupPayload))
      .digest('hex');

    const migDup = await admin.request<{
      summary: {
        projectsInserted: number;
        projectsSkippedDuplicate: number;
        versionConflictsDetected: { projectId: string; localVersion: number; serverVersion: number }[];
      };
    }>('POST', '/api/migrations/import-idb', {
      backupSha256: migDupSha,
      duplicateStrategy: 'skip-existing',
      ...migDupPayload,
    });
    expect(migDup.status).toBe(201);
    expect(migDup.data.summary.projectsInserted).toBe(0);
    expect(migDup.data.summary.projectsSkippedDuplicate).toBe(1);
    expect(migDup.data.summary.versionConflictsDetected[0]).toEqual({
      projectId: 'idb-proj-1',
      localVersion: 3,
      serverVersion: 1,
    });

    // Rollback first migration batch: migrated project removed, pre-existing project preserved
    const rb = await admin.request<{ removed: { projects: number } }>(
      'POST',
      `/api/migrations/${mig1.data.batchId}/rollback`,
      {},
    );
    expect(rb.status).toBe(200);
    expect(rb.data.removed.projects).toBe(1);

    const projListAfterRollback = await admin.request<{ projects: { id: string }[] }>(
      'GET',
      '/api/projects',
    );
    expect(projListAfterRollback.data.projects.map((p) => p.id)).toEqual([projId]);

    // Backup DB, mutate state afterward, verify corrupted SHA rejection, then restore cleanly
    const bkp = await admin.request<{ backup: { fileName: string; sha256: string; integrityCheck: string } }>(
      'POST',
      '/api/backups/create',
      {},
    );
    expect(bkp.status).toBe(201);
    expect(bkp.data.backup.integrityCheck).toBe('ok');

    // Mutate DB post-backup
    const afterBackupProj = await admin.request<{ project: { id: string } }>('POST', '/api/projects', {
      title: 'Post-Backup Study To Revert',
      domain: 'Policy',
    });
    expect(afterBackupProj.status).toBe(201);

    // Reject restore when expectedSha256 mismatches
    expect(
      (
        await admin.request('POST', '/api/backups/restore', {
          fileName: bkp.data.backup.fileName,
          expectedSha256: '0'.repeat(64),
        })
      ).status,
    ).toBe(400);

    // Valid restore reverts Post-Backup Study cleanly
    const restored = await admin.request<{ integrity: { ok: boolean } }>('POST', '/api/backups/restore', {
      fileName: bkp.data.backup.fileName,
      expectedSha256: bkp.data.backup.sha256,
    });
    expect(restored.status).toBe(200);
    expect(restored.data.integrity.ok).toBe(true);

    const listRestored = await admin.request<{ projects: { title: string }[] }>('GET', '/api/projects');
    expect(listRestored.data.projects.map((p) => p.title)).toEqual(['Pre-Existing Server Study']);

    // Verify intact audit chain + signed checkpoint, then prove out-of-band tampering detection
    await admin.request('POST', '/api/audit/checkpoint', {});
    const cleanAudit = await admin.request<{ verification: { valid: boolean; checkpointsVerified: number } }>(
      'GET',
      '/api/audit/verify',
    );
    expect(cleanAudit.data.verification.valid).toBe(true);
    expect(cleanAudit.data.verification.checkpointsVerified).toBeGreaterThanOrEqual(1);

    // Triggers block normal UPDATE / DELETE
    expect(() =>
      srv.instance.db.prepare("UPDATE audit_ledger SET action = 'FORGED' WHERE seq = 1").run(),
    ).toThrow(/append-only/i);

    // Simulate out-of-band file tamper by dropping trigger and mutating seq=2
    srv.instance.db.exec('DROP TRIGGER trg_audit_ledger_no_update;');
    srv.instance.db.prepare("UPDATE audit_ledger SET action = 'FORGED_OUT_OF_BAND' WHERE seq = 2").run();
    const tamperedAudit = verifyServerAuditChain(srv.instance.db);
    expect(tamperedAudit.valid).toBe(false);
    expect(tamperedAudit.brokenAtSeq).toBe(2);
  });

  it('A1: safely rejects corrupt, empty, missing, and traversal backup restores without crashing server or losing active DB', async () => {
    const srv = await startTempServer();
    cleanupDirs.push(srv.dir);
    activeClosers.push(srv.closeServer);

    const admin = new HttpTestClient(srv.baseUrl);
    await admin.request('POST', '/api/auth/register', {
      email: 'a1.admin@example.org',
      displayName: 'A1 Admin',
      password: 'PasswordA1!999',
    });

    const pRes = await admin.request<{ project: { id: string } }>('POST', '/api/projects', {
      title: 'Protected Live Study',
      domain: 'Environmental Policy',
    });
    expect(pRes.status).toBe(201);

    fs.mkdirSync(srv.backupRoot, { recursive: true });
    // Corrupt non-SQLite binary file
    fs.writeFileSync(path.join(srv.backupRoot, 'corrupt.db'), 'not-a-valid-sqlite-database-at-all');
    // 0-byte empty file
    fs.writeFileSync(path.join(srv.backupRoot, 'empty.db'), '');

    const corruptRes = await admin.request('POST', '/api/backups/restore', { fileName: 'corrupt.db' });
    expect(corruptRes.status).toBe(400);
    expect(corruptRes.data.ok).toBe(false);

    const emptyRes = await admin.request('POST', '/api/backups/restore', { fileName: 'empty.db' });
    expect(emptyRes.status).toBe(400);
    expect(emptyRes.data.ok).toBe(false);

    const missingRes = await admin.request('POST', '/api/backups/restore', { fileName: 'does-not-exist.db' });
    expect(missingRes.status).toBe(400);

    const traversalRes = await admin.request('POST', '/api/backups/restore', { fileName: '../ril-test.db' });
    expect(traversalRes.status).toBe(400);

    // Server remains healthy and live database completely intact
    const health = await fetch(`${srv.baseUrl}/api/health`).then((r) => r.json());
    expect(health.ok).toBe(true);
    const liveProjects = await admin.request<{ projects: { title: string }[] }>('GET', '/api/projects');
    expect(liveProjects.status).toBe(200);
    expect(liveProjects.data.projects.map((p) => p.title)).toEqual(['Protected Live Study']);

    const rejAudits = srv.instance.db
      .prepare("SELECT action, target_id FROM audit_ledger WHERE action = 'SERVER_DB_BACKUP_RESTORE_REJECTED'")
      .all() as { action: string; target_id: string }[];
    expect(rejAudits.length).toBeGreaterThanOrEqual(3);
  });

  it('A2: hardens Origin, Referer, X-Forwarded-Host spoofing, and trustedOrigins allowlist without breaking JSON APIs or reverse-proxy HTTPS', async () => {
    const srv = await startTempServer({
      trustProxy: true,
      trustedOrigins: ['https://ril-trusted.example'],
      trustedHosts: ['ril-proxy.example'],
    });
    cleanupDirs.push(srv.dir);
    activeClosers.push(srv.closeServer);

    const admin = new HttpTestClient(srv.baseUrl);
    await admin.request('POST', '/api/auth/register', {
      email: 'a2.admin@example.org',
      displayName: 'A2 Admin',
      password: 'PasswordA2!999',
    });

    // Spoofed X-Forwarded-Host matching attacker Origin must be rejected (403)
    const spoofed = await admin.request(
      'POST',
      '/api/projects',
      { title: 'Spoof Attempt', domain: 'Policy' },
      {
        Origin: 'https://evil.example',
        'X-Forwarded-Host': 'evil.example',
        'X-Forwarded-Proto': 'https',
      },
    );
    expect(spoofed.status).toBe(403);

    // Origin: null must be rejected (403)
    const nullOrigin = await admin.request(
      'POST',
      '/api/projects',
      { title: 'Null Origin', domain: 'Policy' },
      { Origin: 'null' },
    );
    expect(nullOrigin.status).toBe(403);

    // Mismatched Referer without Origin must be rejected (403)
    const badReferer = await admin.request(
      'POST',
      '/api/projects',
      { title: 'Bad Referer', domain: 'Policy' },
      { Referer: 'https://attacker.example/exploit.html' },
    );
    expect(badReferer.status).toBe(403);

    // Sec-Fetch-Site: cross-site must be rejected (403)
    const crossSite = await admin.request(
      'POST',
      '/api/projects',
      { title: 'Cross Site Fetch', domain: 'Policy' },
      { 'Sec-Fetch-Site': 'cross-site' },
    );
    expect(crossSite.status).toBe(403);

    // Configured trustedOrigin passes cleanly
    const trustedOriginPass = await admin.request<{ project: { id: string } }>(
      'POST',
      '/api/projects',
      { title: 'Trusted Origin Study', domain: 'Policy' },
      { Origin: 'https://ril-trusted.example' },
    );
    expect(trustedOriginPass.status).toBe(201);

    // Reverse proxy HTTPS with allowlisted X-Forwarded-Host and matching Origin succeeds
    const proxyHttpsPass = await admin.request<{ project: { id: string } }>(
      'POST',
      '/api/projects',
      { title: 'Proxy HTTPS Study', domain: 'Policy' },
      {
        Origin: 'https://ril-proxy.example',
        'X-Forwarded-Host': 'ril-proxy.example',
        'X-Forwarded-Proto': 'https',
      },
    );
    expect(proxyHttpsPass.status).toBe(201);
  });

  it('A3: validates audit checkpoints with HMAC key matching, metadata checks, immutability triggers, and key mismatch detection', async () => {
    process.env.RIL_AUDIT_SIGNING_SECRET = 'signing-secret-alpha-2026';
    const srv = await startTempServer();
    cleanupDirs.push(srv.dir);
    activeClosers.push(srv.closeServer);

    const admin = new HttpTestClient(srv.baseUrl);
    await admin.request('POST', '/api/auth/register', {
      email: 'a3.admin@example.org',
      displayName: 'A3 Admin',
      password: 'PasswordA3!999',
    });
    await admin.request('POST', '/api/projects', { title: 'Audit Test Study', domain: 'Policy' });

    const cpRes = await admin.request<{ checkpoint: { id: string; key_mode: string } }>(
      'POST',
      '/api/audit/checkpoint',
      {},
    );
    expect(cpRes.status).toBe(201);
    expect(cpRes.data.checkpoint.key_mode).toBe('env-hmac');
    const cpId = cpRes.data.checkpoint.id;

    // Valid check
    expect(verifyServerAuditChain(srv.instance.db).valid).toBe(true);

    // Triggers block direct SQL UPDATE and DELETE on audit_checkpoints
    expect(() =>
      srv.instance.db.prepare('UPDATE audit_checkpoints SET entry_count = 999 WHERE id = ?').run(cpId),
    ).toThrow(/append-only/i);
    expect(() =>
      srv.instance.db.prepare('DELETE FROM audit_checkpoints WHERE id = ?').run(cpId),
    ).toThrow(/append-only/i);

    // Wrong signing key fails verification
    process.env.RIL_AUDIT_SIGNING_SECRET = 'wrong-signing-key';
    const wrongKeyCheck = verifyServerAuditChain(srv.instance.db);
    expect(wrongKeyCheck.valid).toBe(false);
    expect(wrongKeyCheck.failureReason).toMatch(/checkpoint|signature|key/i);

    // Missing signing key fails verification
    delete process.env.RIL_AUDIT_SIGNING_SECRET;
    const missingKeyCheck = verifyServerAuditChain(srv.instance.db);
    expect(missingKeyCheck.valid).toBe(false);

    // Restart with correct secret verifies cleanly
    await srv.closeServer();
    process.env.RIL_AUDIT_SIGNING_SECRET = 'signing-secret-alpha-2026';
    const restarted = await startTempServer({ tempDir: srv.dir });
    activeClosers.push(restarted.closeServer);
    expect(verifyServerAuditChain(restarted.instance.db).valid).toBe(true);

    // Out-of-band tampered HMAC fails verification
    restarted.instance.db.exec('DROP TRIGGER trg_audit_checkpoints_no_update;');
    restarted.instance.db
      .prepare('UPDATE audit_checkpoints SET hmac_signature = ? WHERE id = ?')
      .run('f'.repeat(64), cpId);
    expect(verifyServerAuditChain(restarted.instance.db).valid).toBe(false);

    // Out-of-band deleted checkpoint detected when AUDIT_CHECKPOINT_CREATED exists in audit_ledger
    restarted.instance.db.exec('DROP TRIGGER trg_audit_checkpoints_no_delete;');
    restarted.instance.db.prepare('DELETE FROM audit_checkpoints WHERE id = ?').run(cpId);
    const deletedCpCheck = verifyServerAuditChain(restarted.instance.db);
    expect(deletedCpCheck.valid).toBe(false);
    expect(deletedCpCheck.failureReason).toMatch(/deleted|missing/i);
  });

  it('A4: blocks directory reads, escaping symlinks, path traversal, and cross-user reads while auditing valid workspace reads without content leakage', async () => {
    const srv = await startTempServer();
    cleanupDirs.push(srv.dir);
    activeClosers.push(srv.closeServer);

    const owner = new HttpTestClient(srv.baseUrl);
    await owner.request('POST', '/api/auth/register', {
      email: 'a4.owner@example.org',
      displayName: 'A4 Owner',
      password: 'PasswordA4!999',
    });
    const otherUser = new HttpTestClient(srv.baseUrl);
    await otherUser.request('POST', '/api/auth/register', {
      email: 'a4.other@example.org',
      displayName: 'A4 Other',
      password: 'PasswordA4!888',
    });

    const pRes = await owner.request<{ project: { id: string } }>('POST', '/api/projects', {
      title: 'Workspace File Safety Study',
      domain: 'Policy',
    });
    const projId = pRes.data.project.id;

    // Write valid file
    expect(
      (
        await owner.request('POST', `/api/projects/${projId}/files`, {
          folder: '00_admin',
          fileName: 'secret-notes.md',
          content: 'SENSITIVE_MANUSCRIPT_TEXT_DO_NOT_AUDIT',
        })
      ).status,
    ).toBe(201);

    // Valid read succeeds + logs WORKSPACE_FILE_READ without file contents
    const okRead = await owner.request<{ content: string }>(
      'GET',
      `/api/projects/${projId}/files/read?path=00_admin/secret-notes.md`,
    );
    expect(okRead.status).toBe(200);
    expect(okRead.data.content).toBe('SENSITIVE_MANUSCRIPT_TEXT_DO_NOT_AUDIT');
    const readAuditDump = JSON.stringify(
      srv.instance.db.prepare("SELECT * FROM audit_ledger WHERE action = 'WORKSPACE_FILE_READ'").all(),
    );
    expect(readAuditDump).toContain('00_admin/secret-notes.md');
    expect(readAuditDump).not.toContain('SENSITIVE_MANUSCRIPT_TEXT_DO_NOT_AUDIT');

    // Directory read returns 400 (not 500 EISDIR)
    const dirRead = await owner.request('GET', `/api/projects/${projId}/files/read?path=00_admin`);
    expect(dirRead.status).toBe(400);

    // Cross-user read blocked with 403
    expect(
      (await otherUser.request('GET', `/api/projects/${projId}/files/read?path=00_admin/secret-notes.md`)).status,
    ).toBe(403);

    // URL-encoded traversal or absolute path returns 400
    expect(
      (await owner.request('GET', `/api/projects/${projId}/files/read?path=00_admin/%2e%2e/01_raw_searches`)).status,
    ).toBe(400);
    expect(
      (await owner.request('GET', `/api/projects/${projId}/files/read?path=/etc/passwd`)).status,
    ).toBe(400);

    // Create external file + escaping symlink inside 00_admin
    const outsideSecret = path.join(srv.dir, 'outside-secret.txt');
    fs.writeFileSync(outsideSecret, 'OUTSIDE_SECRET_DATA');
    const escapingLink = path.join(srv.workspaceRoot, projId, '00_admin', 'escape-link.txt');
    const internalLink = path.join(srv.workspaceRoot, projId, '00_admin', 'safe-link.md');
    fs.symlinkSync(outsideSecret, escapingLink);
    fs.symlinkSync(path.join(srv.workspaceRoot, projId, '00_admin', 'secret-notes.md'), internalLink);

    // Escaping symlink blocked with 403 and audited
    const escapeRead = await owner.request(
      'GET',
      `/api/projects/${projId}/files/read?path=00_admin/escape-link.txt`,
    );
    expect(escapeRead.status).toBe(403);
    const escapeAudit = srv.instance.db
      .prepare("SELECT action FROM audit_ledger WHERE action = 'WORKSPACE_SYMLINK_ESCAPE_BLOCKED'")
      .all();
    expect(escapeAudit.length).toBeGreaterThanOrEqual(1);

    // Internal symlink confined inside workspace succeeds cleanly
    const internalRead = await owner.request<{ content: string }>(
      'GET',
      `/api/projects/${projId}/files/read?path=00_admin/safe-link.md`,
    );
    expect(internalRead.status).toBe(200);
    expect(internalRead.data.content).toBe('SENSITIVE_MANUSCRIPT_TEXT_DO_NOT_AUDIT');
  });

  it('A5: recursively sanitizes nested audit secrets while preserving payloadHash and pseudonymizes failed-login emails from reviewer view', async () => {
    const srv = await startTempServer();
    cleanupDirs.push(srv.dir);
    activeClosers.push(srv.closeServer);

    const admin = new HttpTestClient(srv.baseUrl);
    await admin.request('POST', '/api/auth/register', {
      email: 'a5.admin@example.org',
      displayName: 'A5 Admin',
      password: 'PasswordA5!999',
    });

    const reviewer = new HttpTestClient(srv.baseUrl);
    const revReg = await reviewer.request<{ user: { id: string } }>('POST', '/api/auth/register', {
      email: 'a5.reviewer@example.org',
      displayName: 'A5 Reviewer',
      password: 'PasswordA5!888',
    });
    await admin.request('PATCH', `/api/auth/users/${revReg.data.user.id}/role`, { role: 'reviewer' });

    // Trigger failed login for a private target email
    await new HttpTestClient(srv.baseUrl).request('POST', '/api/auth/login', {
      email: 'private.victim@example.org',
      password: 'WrongPassword!1',
    });

    // Reviewer inspects audit entries -> must NOT see raw victim email
    const revAudit = await reviewer.request<{ entries: { action: string; target_id: string }[] }>(
      'GET',
      '/api/audit?limit=30',
    );
    expect(revAudit.status).toBe(200);
    const failedEntry = revAudit.data.entries.find((e) => e.action === 'LOGIN_FAILED');
    expect(failedEntry).toBeDefined();
    expect(failedEntry?.target_id).toMatch(/^email-hmac:[a-f0-9]{24}$/);
    expect(JSON.stringify(revAudit.data.entries)).not.toContain('private.victim@example.org');

    // Verify nested object/array secret sanitization preserves payloadHash / backupSha256
    appendServerAudit(srv.instance.db, {
      actorUserId: null,
      actorRole: 'system',
      actorType: 'system',
      cycle: 'Governance',
      action: 'TEST_NESTED_REDACTION',
      targetType: 'test',
      targetId: 't1',
      metadata: {
        payloadHash: 'abc123payloadhash',
        backupSha256: 'def456backupsha',
        nested: {
          apiKey: 'LIVE_SECRET_KEY',
          safeLabel: 'keep-me',
        },
        items: [{ token: 'SECRET_BEARER', title: 'visible-title' }],
      },
    });
    const row = srv.instance.db
      .prepare("SELECT metadata_json FROM audit_ledger WHERE action = 'TEST_NESTED_REDACTION'")
      .get() as { metadata_json: string };
    const meta = JSON.parse(row.metadata_json);
    expect(meta.payloadHash).toBe('abc123payloadhash');
    expect(meta.backupSha256).toBe('def456backupsha');
    expect(meta.nested.apiKey).toBe('[REDACTED]');
    expect(meta.nested.safeLabel).toBe('keep-me');
    expect(meta.items[0].token).toBe('[REDACTED]');
    expect(meta.items[0].title).toBe('visible-title');
  });

  it('B1/B2/B3/C2: enforces canonical migration checksum, atomic rollback restoring overwritten drafts/project pointers, seed DELETE API, and sole-admin lockout protection', async () => {
    const srv = await startTempServer();
    cleanupDirs.push(srv.dir);
    activeClosers.push(srv.closeServer);

    const admin = new HttpTestClient(srv.baseUrl);
    const regAdmin = await admin.request<{ user: { id: string } }>('POST', '/api/auth/register', {
      email: 'b1.admin@example.org',
      displayName: 'B1 Admin',
      password: 'PasswordB1!999',
    });
    const secondUser = new HttpTestClient(srv.baseUrl);
    const regSecond = await secondUser.request<{ user: { id: string } }>('POST', '/api/auth/register', {
      email: 'b1.second@example.org',
      displayName: 'B1 Second',
      password: 'PasswordB1!888',
    });

    // C2: Sole remaining admin cannot demote themselves (409)
    const selfDemote = await admin.request('PATCH', `/api/auth/users/${regAdmin.data.user.id}/role`, {
      role: 'researcher',
    });
    expect(selfDemote.status).toBe(409);
    const lockoutLog = srv.instance.db
      .prepare("SELECT action FROM audit_ledger WHERE action = 'ADMIN_LOCKOUT_PREVENTED'")
      .all();
    expect(lockoutLog.length).toBeGreaterThanOrEqual(1);

    // Promote second user to admin -> now demoting first admin succeeds (200)
    expect(
      (await admin.request('PATCH', `/api/auth/users/${regSecond.data.user.id}/role`, { role: 'admin' })).status,
    ).toBe(200);
    expect(
      (await admin.request('PATCH', `/api/auth/users/${regAdmin.data.user.id}/role`, { role: 'researcher' })).status,
    ).toBe(200);
    // Restore admin role to first user via second admin for remaining tests
    expect(
      (await secondUser.request('PATCH', `/api/auth/users/${regAdmin.data.user.id}/role`, { role: 'admin' })).status,
    ).toBe(200);

    // Create existing server project with locked v1 + original draft + seed source
    const pRes = await admin.request<{ project: { id: string } }>('POST', '/api/projects', {
      title: 'Original Server Study',
      domain: 'Policy',
    });
    const projId = pRes.data.project.id;

    const basePlan = {
      stage1SubjectArea: { disciplineMap: 'Original Discipline', keyTerms: ['alpha'], coreQuestions: 'Q1' },
      stage2ResearchArea: { scopeBoundaries: 'Original Scope', timeframe: '2020-2026', populationOrContext: 'Cities', exclusionRationale: 'None' },
      stage3ProblemArea: { phenomenon: 'P1', tensionOrAnomaly: 'T1', theoreticalPuzzle: 'Z1' },
      stage4ProblemIdentification: { mainQuestion: 'Original Main Question?', subQuestions: [], questionFramework: 'PCC' as const, eligibilityCriteria: ['EC1'] },
      stage5Configuration: {
        activeTrack: 'Track B' as const,
        trackAEmpiricalDesign: { applicable: false, studyDesign: '', samplingPlan: '', measurementInstrument: '', deferReason: 'SLR' },
        trackBReviewConfiguration: { reviewType: 'PRISMA 2020', databases: ['OpenAlex'], booleanDraft: 'q', screeningRule: 'Dual' },
      },
      stage6LiteratureMapping: { themeArchitecture: ['Theme A'], benchmarkSeedsCount: 1, gapValidationNotes: 'Original Notes' },
    };
    await admin.request('PUT', `/api/projects/${projId}/plans/draft`, { payload: basePlan });
    const v1 = await admin.request<{ planVersion: { id: string } }>('POST', `/api/projects/${projId}/plans/lock`, {
      payload: basePlan,
    });
    const v1Id = v1.data.planVersion.id;

    // B3: Seed add + DELETE /api/projects/:id/seeds/:seedId + non-owner 403
    const addedSeeds = await admin.request<{ items: { id: string }[] }>('POST', `/api/projects/${projId}/seeds`, {
      items: [{ title: 'Deletable Seed Paper', authors: ['Smith, A.'], sourceOrigin: 'manual' }],
    });
    const seedId = addedSeeds.data.items[0].id;
    expect((await secondUser.request('DELETE', `/api/projects/${projId}/seeds/${seedId}`)).status).toBe(403);
    const delSeed = await admin.request<{ ok: boolean; id: string }>('DELETE', `/api/projects/${projId}/seeds/${seedId}`);
    expect(delSeed.status).toBe(200);
    expect(delSeed.data.ok).toBe(true);
    expect(delSeed.data.id).toBe(seedId);
    expect((await admin.request('DELETE', `/api/projects/${projId}/seeds/${seedId}`)).status).toBe(404);

    // B1: Mismatched migration backupSha256 rejected 400
    const tamperedDraftPlan = {
      ...basePlan,
      stage1SubjectArea: { ...basePlan.stage1SubjectArea, disciplineMap: 'Overwritten By Local Migration' },
    };

    // First import proj-local-orig cleanly so client_origin_id matches
    const origLocalPayload = {
      projects: [
        {
          id: 'local-orig-p1',
          title: 'Initial Local Title',
          domain: 'Health',
          status: 'draft' as const,
          recordVersion: 1,
        },
      ],
      researchPlans: [{ id: 'rp-1', projectId: 'local-orig-p1', payload: basePlan }],
      planVersions: [
        {
          id: 'pv-local-v1',
          projectId: 'local-orig-p1',
          versionNumber: 1,
          amendmentReason: 'Initial lock',
          payload: basePlan,
          sha256Digest: 'a'.repeat(64),
        },
      ],
    };
    const origSha = crypto
      .createHash('sha256')
      .update(canonicalSerializeMigrationPayload(origLocalPayload))
      .digest('hex');

    // Reject wrong checksum
    expect(
      (
        await admin.request('POST', '/api/migrations/import-idb', {
          backupSha256: 'b'.repeat(64),
          duplicateStrategy: 'skip-existing',
          ...origLocalPayload,
        })
      ).status,
    ).toBe(400);

    // Import initial batch cleanly
    const batch1 = await admin.request<{ batchId: string }>('POST', '/api/migrations/import-idb', {
      backupSha256: origSha,
      duplicateStrategy: 'skip-existing',
      ...origLocalPayload,
    });
    expect(batch1.status).toBe(201);

    // B2: Run update-drafts-from-local migration overwriting existing draft & title + adding v2 snapshot
    const overwritePayload = {
      projects: [
        {
          id: 'local-orig-p1',
          title: 'Overwritten Local Title',
          domain: 'Overwritten Domain',
          status: 'amended' as const,
          recordVersion: 2,
        },
        {
          id: 'local-brand-new-p2',
          title: 'Brand New Batch 2 Project',
          domain: 'Law',
          status: 'draft' as const,
          recordVersion: 1,
        },
      ],
      researchPlans: [{ id: 'rp-1', projectId: 'local-orig-p1', payload: tamperedDraftPlan }],
      planVersions: [
        {
          id: 'pv-local-v2',
          projectId: 'local-orig-p1',
          versionNumber: 2,
          amendmentReason: 'Overwriting amendment v2',
          payload: tamperedDraftPlan,
          sha256Digest: 'c'.repeat(64),
        },
      ],
    };
    const overwriteSha = crypto
      .createHash('sha256')
      .update(canonicalSerializeMigrationPayload(overwritePayload))
      .digest('hex');

    const batch2 = await admin.request<{
      batchId: string;
      summary: { projectsUpdatedFromLocal: number; plansUpdatedFromLocal: number; projectsInserted: number };
    }>('POST', '/api/migrations/import-idb', {
      backupSha256: overwriteSha,
      duplicateStrategy: 'update-drafts-from-local',
      ...overwritePayload,
    });
    expect(batch2.status).toBe(201);
    expect(batch2.data.summary.projectsUpdatedFromLocal).toBe(1);
    expect(batch2.data.summary.plansUpdatedFromLocal).toBe(1);
    expect(batch2.data.summary.projectsInserted).toBe(1);

    // Verify overwritten state exists before rollback
    const serverOrigProj = srv.instance.db
      .prepare('SELECT id FROM projects WHERE client_origin_id = ?')
      .get('local-orig-p1') as { id: string };
    const beforeRb = await admin.request<{
      project: { title: string; lockedSnapshotCount: number };
      draftPlan: typeof basePlan;
      planVersions: { versionNumber: number }[];
    }>('GET', `/api/projects/${serverOrigProj.id}`);
    expect(beforeRb.data.project.title).toBe('Overwritten Local Title');
    expect(beforeRb.data.draftPlan.stage1SubjectArea.disciplineMap).toBe('Overwritten By Local Migration');
    expect(beforeRb.data.planVersions.length).toBe(2);

    // Atomic rollback restores overwritten draft, project title/pointers, and deletes batch 2 additions
    const rb2 = await admin.request<{
      removed: { projects: number; planVersions: number; draftsRestored: number; projectsRestored: number };
    }>('POST', `/api/migrations/${batch2.data.batchId}/rollback`, {});
    expect(rb2.status).toBe(200);
    expect(rb2.data.removed.projects).toBe(1);
    expect(rb2.data.removed.planVersions).toBe(1);
    expect(rb2.data.removed.draftsRestored).toBe(1);
    expect(rb2.data.removed.projectsRestored).toBe(1);

    const afterRb = await admin.request<{
      project: { title: string; lockedSnapshotCount: number };
      draftPlan: typeof basePlan;
      planVersions: { versionNumber: number }[];
    }>('GET', `/api/projects/${serverOrigProj.id}`);
    expect(afterRb.data.project.title).toBe('Initial Local Title');
    expect(afterRb.data.project.lockedSnapshotCount).toBe(1);
    expect(afterRb.data.draftPlan.stage1SubjectArea.disciplineMap).toBe('Original Discipline');
    expect(afterRb.data.planVersions.map((v) => v.versionNumber)).toEqual([1]);

    // Original pre-migration server project also untouched (with active v1 lock intact)
    const origServerDetail = await admin.request<{ project: { activePlanVersionId: string } }>(
      'GET',
      `/api/projects/${projId}`,
    );
    expect(origServerDetail.data.project.activePlanVersionId).toBe(v1Id);

    // Repeated rollback returns 400 cleanly
    expect((await admin.request('POST', `/api/migrations/${batch2.data.batchId}/rollback`, {})).status).toBe(400);
  });
});
