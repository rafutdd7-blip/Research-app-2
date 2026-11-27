import type { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import { Router, type Request, type Response } from 'express';
import { appendServerAudit, pseudonymizeAuditIdentifier } from '../audit';
import {
  clearSessionCookie,
  createSession,
  hashPasswordScrypt,
  isSameOriginOrTrusted,
  type OriginSecurityConfig,
  revokeAllUserSessions,
  revokeSessionById,
  SESSION_TTL_MS,
  setSessionCookie,
  SlidingWindowRateLimiter,
  type UserRole,
  verifyPasswordScrypt,
} from '../auth';
import { withImmediateTx } from '../db';
import { LoginSchema, QuotaUpdateSchema, RegisterSchema, RoleUpdateSchema } from '../validation';

export function createAuthRouter(
  db: DatabaseSync,
  middleware: {
    requireAuth: (req: Request, res: Response, next: () => void) => void;
    requireCsrf: (req: Request, res: Response, next: () => void) => void;
    requireRole: (roles: UserRole[]) => (req: Request, res: Response, next: () => void) => void;
  },
  sessionTtlMs = SESSION_TTL_MS,
  originConfig: OriginSecurityConfig = {},
): Router {
  const router = Router();
  const loginLimiter = new SlidingWindowRateLimiter(5, 15 * 60 * 1000);
  const registerLimiter = new SlidingWindowRateLimiter(10, 60 * 60 * 1000);

  router.get('/me', (req: Request, res: Response) => {
    if (!req.auth) {
      res.json({
        ok: true,
        authenticated: false,
        user: null,
        csrfToken: null,
      });
      return;
    }

    const today = new Date().toISOString().slice(0, 10);
    const quotaRow = db
      .prepare('SELECT daily_call_limit FROM user_quotas WHERE user_id = ?')
      .get(req.auth.user.id) as { daily_call_limit: number } | undefined;
    const usedRow = db
      .prepare(
        "SELECT COUNT(*) AS cnt FROM ai_usage_ledger WHERE user_id = ? AND usage_date = ? AND status = 'completed'",
      )
      .get(req.auth.user.id, today) as { cnt: number };

    res.json({
      ok: true,
      authenticated: true,
      user: req.auth.user,
      csrfToken: req.auth.csrfToken,
      expiresAt: req.auth.expiresAt,
      quota: {
        dailyCallLimit: quotaRow?.daily_call_limit ?? 25,
        dailyCallsUsed: Number(usedRow?.cnt || 0),
        usageDate: today,
      },
    });
  });

  router.post('/register', (req: Request, res: Response) => {
    if (!isSameOriginOrTrusted(req, originConfig)) {
      res.status(403).json({ ok: false, error: 'Cross-origin registration blocked.' });
      return;
    }

    const ip = String(req.ip || req.socket.remoteAddress || 'unknown');
    const rate = registerLimiter.consume(`reg:${ip}`);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSeconds));
      res.status(429).json({
        ok: false,
        error: 'Too many registration attempts. Please retry later.',
      });
      return;
    }

    const parsed = RegisterSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
      });
      return;
    }

    const email = parsed.data.email.toLowerCase();
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      res.status(409).json({ ok: false, error: 'An account with this email already exists.' });
      return;
    }

    const now = Date.now();
    const userId = `usr-${now}-${crypto.randomBytes(4).toString('hex')}`;
    const { hashHex, saltHex } = hashPasswordScrypt(parsed.data.password);

    const assignedRole = withImmediateTx(db, () => {
      const countRow = db.prepare('SELECT COUNT(*) AS cnt FROM users').get() as { cnt: number };
      // First local account initializes as admin; subsequent registrations default to researcher
      const role: UserRole = Number(countRow.cnt || 0) === 0 ? 'admin' : 'researcher';

      db.prepare(
        `INSERT INTO users (
          id, email, display_name, role, password_hash, password_salt, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      ).run(userId, email, parsed.data.displayName, role, hashHex, saltHex, now, now);

      db.prepare(
        'INSERT INTO user_quotas (user_id, daily_call_limit, updated_at) VALUES (?, ?, ?)',
      ).run(userId, 25, now);

      appendServerAudit(
        db,
        {
          actorUserId: userId,
          actorRole: role,
          actorType: 'human',
          cycle: 'Auth',
          action: 'USER_REGISTERED',
          targetType: 'user',
          targetId: userId,
          metadata: { role, emailDomain: email.split('@')[1] || '' },
        },
        true,
      );

      return role;
    });

    const session = createSession(db, {
      userId,
      userAgent: req.headers['user-agent'],
      ipHint: ip,
      ttlMs: sessionTtlMs,
    });
    setSessionCookie(req, res, session.rawToken, sessionTtlMs);

    res.status(201).json({
      ok: true,
      user: {
        id: userId,
        email,
        displayName: parsed.data.displayName,
        role: assignedRole,
        createdAt: now,
      },
      csrfToken: session.csrfToken,
      expiresAt: session.expiresAt,
    });
  });

  router.post('/login', (req: Request, res: Response) => {
    if (!isSameOriginOrTrusted(req, originConfig)) {
      res.status(403).json({ ok: false, error: 'Cross-origin login blocked.' });
      return;
    }

    const parsed = LoginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, error: 'Valid email and password are required.' });
      return;
    }

    const email = parsed.data.email.toLowerCase();
    const pseudonymousEmailId = pseudonymizeAuditIdentifier(email);
    const ip = String(req.ip || req.socket.remoteAddress || 'unknown');
    const rateKey = `login:${ip}:${email}`;
    const rate = loginLimiter.consume(rateKey);
    if (!rate.allowed) {
      appendServerAudit(db, {
        actorUserId: null,
        actorRole: 'anonymous',
        actorType: 'system',
        cycle: 'Auth',
        action: 'LOGIN_RATE_LIMITED',
        targetType: 'auth',
        targetId: pseudonymousEmailId,
        metadata: { retryAfterSeconds: rate.retryAfterSeconds },
      });
      res.setHeader('Retry-After', String(rate.retryAfterSeconds));
      res.status(429).json({
        ok: false,
        error: `Too many login attempts. Retry after ${rate.retryAfterSeconds}s.`,
      });
      return;
    }

    const row = db
      .prepare(
        'SELECT id, email, display_name, role, password_hash, password_salt, created_at FROM users WHERE email = ?',
      )
      .get(email) as
      | {
          id: string;
          email: string;
          display_name: string;
          role: UserRole;
          password_hash: string;
          password_salt: string;
          created_at: number;
        }
      | undefined;

    if (!row || !verifyPasswordScrypt(parsed.data.password, row.password_salt, row.password_hash)) {
      appendServerAudit(db, {
        actorUserId: row?.id || null,
        actorRole: row?.role || 'anonymous',
        actorType: 'human',
        cycle: 'Auth',
        action: 'LOGIN_FAILED',
        targetType: 'user',
        targetId: row?.id || pseudonymousEmailId,
        metadata: { reason: 'invalid_credentials' },
      });
      res.status(401).json({ ok: false, error: 'Invalid email or password.' });
      return;
    }

    loginLimiter.reset(rateKey);

    const session = createSession(db, {
      userId: row.id,
      userAgent: req.headers['user-agent'],
      ipHint: ip,
      ttlMs: sessionTtlMs,
    });
    setSessionCookie(req, res, session.rawToken, sessionTtlMs);

    appendServerAudit(db, {
      actorUserId: row.id,
      actorRole: row.role,
      actorType: 'human',
      cycle: 'Auth',
      action: 'LOGIN_SUCCEEDED',
      targetType: 'session',
      targetId: session.sessionId,
      metadata: {},
    });

    res.json({
      ok: true,
      user: {
        id: row.id,
        email: row.email,
        displayName: row.display_name,
        role: row.role,
        createdAt: row.created_at,
      },
      csrfToken: session.csrfToken,
      expiresAt: session.expiresAt,
    });
  });

  router.post(
    '/logout',
    middleware.requireAuth,
    middleware.requireCsrf,
    (req: Request, res: Response) => {
      const auth = req.auth!;
      revokeSessionById(db, auth.sessionId);
      clearSessionCookie(req, res);
      appendServerAudit(db, {
        actorUserId: auth.user.id,
        actorRole: auth.user.role,
        actorType: 'human',
        cycle: 'Auth',
        action: 'LOGOUT',
        targetType: 'session',
        targetId: auth.sessionId,
        metadata: {},
      });
      res.json({ ok: true });
    },
  );

  router.post(
    '/logout-all',
    middleware.requireAuth,
    middleware.requireCsrf,
    (req: Request, res: Response) => {
      const auth = req.auth!;
      const revokedCount = revokeAllUserSessions(db, auth.user.id);
      clearSessionCookie(req, res);
      appendServerAudit(db, {
        actorUserId: auth.user.id,
        actorRole: auth.user.role,
        actorType: 'human',
        cycle: 'Auth',
        action: 'LOGOUT_ALL_SESSIONS',
        targetType: 'user',
        targetId: auth.user.id,
        metadata: { revokedCount },
      });
      res.json({ ok: true, revokedCount });
    },
  );

  router.patch(
    '/users/:id/role',
    middleware.requireAuth,
    middleware.requireCsrf,
    middleware.requireRole(['admin']),
    (req: Request, res: Response) => {
      const parsed = RoleUpdateSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ ok: false, error: 'Invalid role.' });
        return;
      }
      const targetUserId = String(req.params.id);
      const outcome = withImmediateTx(db, () => {
        const target = db
          .prepare('SELECT id, role FROM users WHERE id = ?')
          .get(targetUserId) as { id: string; role: UserRole } | undefined;
        if (!target) {
          return { ok: false as const, status: 404, error: 'Target user not found.' };
        }

        if (target.role === 'admin' && parsed.data.role !== 'admin') {
          const adminCountRow = db
            .prepare("SELECT COUNT(*) AS cnt FROM users WHERE role = 'admin'")
            .get() as { cnt: number };
          if (Number(adminCountRow?.cnt || 0) <= 1) {
            appendServerAudit(
              db,
              {
                actorUserId: req.auth!.user.id,
                actorRole: req.auth!.user.role,
                actorType: 'human',
                cycle: 'Governance',
                action: 'ADMIN_LOCKOUT_PREVENTED',
                targetType: 'user',
                targetId: targetUserId,
                autonomyTier: 'L3',
                metadata: {
                  previousRole: target.role,
                  requestedRole: parsed.data.role,
                  reason: 'sole_admin_demotion_blocked',
                },
              },
              true,
            );
            return {
              ok: false as const,
              status: 409,
              error: 'Cannot demote the sole remaining administrator. Assign another administrator first.',
            };
          }
        }

        db.prepare('UPDATE users SET role = ?, updated_at = ? WHERE id = ?').run(
          parsed.data.role,
          Date.now(),
          targetUserId,
        );
        appendServerAudit(
          db,
          {
            actorUserId: req.auth!.user.id,
            actorRole: req.auth!.user.role,
            actorType: 'human',
            cycle: 'Governance',
            action: 'ADMIN_UPDATE_USER_ROLE',
            targetType: 'user',
            targetId: targetUserId,
            autonomyTier: 'L3',
            metadata: { previousRole: target.role, newRole: parsed.data.role },
          },
          true,
        );
        return { ok: true as const };
      });

      if (!outcome.ok) {
        res.status(outcome.status).json({ ok: false, error: outcome.error });
        return;
      }
      res.json({ ok: true, userId: targetUserId, role: parsed.data.role });
    },
  );

  router.patch(
    '/users/:id/quota',
    middleware.requireAuth,
    middleware.requireCsrf,
    middleware.requireRole(['admin']),
    (req: Request, res: Response) => {
      const parsed = QuotaUpdateSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          ok: false,
          error: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
        });
        return;
      }
      const targetUserId = String(req.params.id);
      const target = db.prepare('SELECT id FROM users WHERE id = ?').get(targetUserId);
      if (!target) {
        res.status(404).json({ ok: false, error: 'Target user not found.' });
        return;
      }
      const now = Date.now();
      withImmediateTx(db, () => {
        db.prepare(
          `INSERT INTO user_quotas (user_id, daily_call_limit, updated_at)
           VALUES (?, ?, ?)
           ON CONFLICT(user_id) DO UPDATE SET
             daily_call_limit = excluded.daily_call_limit,
             updated_at = excluded.updated_at`,
        ).run(targetUserId, parsed.data.dailyCallLimit, now);

        appendServerAudit(
          db,
          {
            actorUserId: req.auth!.user.id,
            actorRole: req.auth!.user.role,
            actorType: 'human',
            cycle: 'Governance',
            action: 'ADMIN_UPDATE_USER_QUOTA',
            targetType: 'user_quota',
            targetId: targetUserId,
            autonomyTier: 'L3',
            metadata: { dailyCallLimit: parsed.data.dailyCallLimit },
          },
          true,
        );
      });
      res.json({ ok: true, userId: targetUserId, dailyCallLimit: parsed.data.dailyCallLimit });
    },
  );

  return router;
}
