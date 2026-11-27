import type { DatabaseSync } from 'node:sqlite';
import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

export type UserRole = 'researcher' | 'reviewer' | 'admin';

export interface AuthenticatedUser {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  createdAt: number;
}

export interface AuthContext {
  user: AuthenticatedUser;
  sessionId: string;
  csrfToken: string;
  expiresAt: number;
}

declare global {
  namespace Express {
    interface Request {
      auth?: AuthContext;
    }
  }
}

export const SESSION_COOKIE_NAME = 'ril_session';
export const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function hashPasswordScrypt(
  password: string,
  saltHex?: string,
): { hashHex: string; saltHex: string } {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  return {
    hashHex: derived.toString('hex'),
    saltHex: salt,
  };
}

export function verifyPasswordScrypt(
  password: string,
  storedSaltHex: string,
  storedHashHex: string,
): boolean {
  try {
    const derived = crypto.scryptSync(password, storedSaltHex, 64, { N: 16384, r: 8, p: 1 });
    const storedBuf = Buffer.from(storedHashHex, 'hex');
    if (derived.length !== storedBuf.length) return false;
    return crypto.timingSafeEqual(derived, storedBuf);
  } catch {
    return false;
  }
}

export function hashSessionToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken, 'utf8').digest('hex');
}

export function createSession(
  db: DatabaseSync,
  params: { userId: string; userAgent?: string; ipHint?: string; ttlMs?: number },
): { rawToken: string; csrfToken: string; sessionId: string; expiresAt: number } {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashSessionToken(rawToken);
  const csrfToken = crypto.randomBytes(24).toString('hex');
  const now = Date.now();
  const expiresAt = now + (params.ttlMs ?? SESSION_TTL_MS);
  const sessionId = `sess-${now}-${crypto.randomBytes(4).toString('hex')}`;

  db.prepare(
    `INSERT INTO sessions (
      id, token_hash, csrf_token, user_id, created_at, expires_at, revoked_at, user_agent, ip_hint
    ) VALUES (?, ?, ?, ?, ?, ?, NULL, ?, ?)`,
  ).run(
    sessionId,
    tokenHash,
    csrfToken,
    params.userId,
    now,
    expiresAt,
    (params.userAgent || '').slice(0, 200),
    (params.ipHint || '').slice(0, 64),
  );

  return { rawToken, csrfToken, sessionId, expiresAt };
}

export function revokeSessionById(db: DatabaseSync, sessionId: string): void {
  db.prepare('UPDATE sessions SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL').run(
    Date.now(),
    sessionId,
  );
}

export function revokeAllUserSessions(db: DatabaseSync, userId: string): number {
  const info = db
    .prepare('UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL')
    .run(Date.now(), userId);
  return Number(info.changes || 0);
}

export function parseCookieHeader(cookieHeader: string | undefined): Record<string, string> {
  if (!cookieHeader) return {};
  const out: Record<string, string> = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        out[key] = decodeURIComponent(val);
      } catch {
        out[key] = val;
      }
    }
  }
  return out;
}

function isHttpsRequest(req: Request): boolean {
  const proto = String(req.headers['x-forwarded-proto'] || '').toLowerCase();
  return req.secure || proto === 'https';
}

export function setSessionCookie(req: Request, res: Response, rawToken: string, maxAgeMs: number): void {
  const https = isHttpsRequest(req);
  const maxAgeSec = Math.max(0, Math.floor(maxAgeMs / 1000));
  const attrs = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(rawToken)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${maxAgeSec}`,
    ...(https ? ['Secure', 'SameSite=None', 'Partitioned'] : ['SameSite=Lax']),
  ];
  res.setHeader('Set-Cookie', attrs.join('; '));
}

export function clearSessionCookie(req: Request, res: Response): void {
  const https = isHttpsRequest(req);
  const attrs = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
    ...(https ? ['Secure', 'SameSite=None', 'Partitioned'] : ['SameSite=Lax']),
  ];
  res.setHeader('Set-Cookie', attrs.join('; '));
}

export interface OriginSecurityConfig {
  trustProxy?: boolean;
  trustedOrigins?: string[];
  trustedHosts?: string[];
  requireOriginOrRefererOnAuth?: boolean;
}

function normalizeOriginList(raw: string[] | undefined): Set<string> {
  const out = new Set<string>();
  const envRaw = (process.env.RIL_TRUSTED_ORIGINS || '').trim();
  const combined = [
    ...(raw || []),
    ...(envRaw ? envRaw.split(',').map((s) => s.trim()) : []),
  ];
  for (const entry of combined) {
    if (!entry) continue;
    try {
      out.add(new URL(entry).origin);
    } catch {
      // ignore malformed origin entries
    }
  }
  return out;
}

function normalizeHostList(raw: string[] | undefined): Set<string> {
  const out = new Set<string>();
  const envRaw = (process.env.RIL_TRUSTED_HOSTS || '').trim();
  const combined = [
    ...(raw || []),
    ...(envRaw ? envRaw.split(',').map((s) => s.trim()) : []),
  ];
  for (const entry of combined) {
    if (entry) out.add(entry.toLowerCase());
  }
  return out;
}

function isOriginAllowedAgainstRequest(
  originUrl: URL,
  req: Request,
  config: OriginSecurityConfig,
): boolean {
  if (originUrl.protocol !== 'http:' && originUrl.protocol !== 'https:') {
    return false;
  }

  const trustedOrigins = normalizeOriginList(config.trustedOrigins);
  if (trustedOrigins.has(originUrl.origin)) {
    return true;
  }

  const originHost = originUrl.host.toLowerCase();
  const requestHost = String(req.headers.host || '').trim().toLowerCase();
  if (requestHost && originHost === requestHost) {
    return true;
  }

  // Only consult X-Forwarded-Host when trusted proxy mode is explicitly enabled
  // AND the forwarded host is in an explicit trusted host allowlist.
  if (config.trustProxy) {
    const trustedHosts = normalizeHostList(config.trustedHosts);
    const forwardedHost = String(req.headers['x-forwarded-host'] || '')
      .split(',')[0]
      .trim()
      .toLowerCase();
    if (forwardedHost && originHost === forwardedHost && trustedHosts.has(forwardedHost)) {
      return true;
    }
  }

  return false;
}

export function isSameOriginOrTrusted(
  req: Request,
  config: OriginSecurityConfig = {},
): boolean {
  const originHeader = req.headers.origin;
  if (typeof originHeader === 'string') {
    const trimmedOrigin = originHeader.trim();
    if (!trimmedOrigin || trimmedOrigin.toLowerCase() === 'null') {
      return false;
    }
    try {
      const parsedOrigin = new URL(trimmedOrigin);
      return isOriginAllowedAgainstRequest(parsedOrigin, req, config);
    } catch {
      return false;
    }
  }

  const refererHeader = req.headers.referer;
  if (typeof refererHeader === 'string' && refererHeader.trim()) {
    try {
      const parsedReferer = new URL(refererHeader.trim());
      return isOriginAllowedAgainstRequest(parsedReferer, req, config);
    } catch {
      return false;
    }
  }

  // Missing both Origin and Referer:
  // Reject explicit cross-site browser Fetch Metadata signals and non-JSON simple form submissions.
  const fetchSite = String(req.headers['sec-fetch-site'] || '').trim().toLowerCase();
  if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') {
    return false;
  }
  const fetchMode = String(req.headers['sec-fetch-mode'] || '').trim().toLowerCase();
  if (fetchMode === 'navigate') {
    return false;
  }
  const method = req.method.toUpperCase();
  if (method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS') {
    const contentType = String(req.headers['content-type'] || '').toLowerCase();
    if (contentType && !contentType.includes('application/json')) {
      return false;
    }
    if (config.requireOriginOrRefererOnAuth) {
      return false;
    }
  }

  return true;
}

export class SlidingWindowRateLimiter {
  private buckets = new Map<string, number[]>();

  constructor(
    private readonly maxHits: number,
    private readonly windowMs: number,
  ) {}

  consume(key: string): { allowed: boolean; remaining: number; retryAfterSeconds: number } {
    const now = Date.now();
    const cutoff = now - this.windowMs;
    if (this.buckets.size > 1000) {
      for (const [k, timestamps] of this.buckets.entries()) {
        if (!timestamps.some((ts) => ts > cutoff)) {
          this.buckets.delete(k);
        }
      }
    }
    const prev = (this.buckets.get(key) || []).filter((ts) => ts > cutoff);
    if (prev.length >= this.maxHits) {
      const oldest = prev[0];
      const retryAfterSeconds = Math.max(1, Math.ceil((oldest + this.windowMs - now) / 1000));
      this.buckets.set(key, prev);
      return { allowed: false, remaining: 0, retryAfterSeconds };
    }
    prev.push(now);
    this.buckets.set(key, prev);
    return {
      allowed: true,
      remaining: Math.max(0, this.maxHits - prev.length),
      retryAfterSeconds: 0,
    };
  }

  reset(key: string): void {
    this.buckets.delete(key);
  }
}

export function createAuthMiddleware(
  db: DatabaseSync,
  originConfig: OriginSecurityConfig = {},
) {
  const attachSession = (req: Request, _res: Response, next: NextFunction) => {
    const cookies = parseCookieHeader(req.headers.cookie);
    const rawToken = cookies[SESSION_COOKIE_NAME];
    if (!rawToken) {
      next();
      return;
    }

    const tokenHash = hashSessionToken(rawToken);
    const row = db
      .prepare(
        `SELECT s.id AS session_id, s.csrf_token, s.expires_at, s.revoked_at,
                u.id AS user_id, u.email, u.display_name, u.role, u.created_at
         FROM sessions s
         JOIN users u ON u.id = s.user_id
         WHERE s.token_hash = ?`,
      )
      .get(tokenHash) as
      | {
          session_id: string;
          csrf_token: string;
          expires_at: number;
          revoked_at: number | null;
          user_id: string;
          email: string;
          display_name: string;
          role: UserRole;
          created_at: number;
        }
      | undefined;

    if (!row || row.revoked_at !== null || row.expires_at <= Date.now()) {
      next();
      return;
    }

    req.auth = {
      sessionId: row.session_id,
      csrfToken: row.csrf_token,
      expiresAt: row.expires_at,
      user: {
        id: row.user_id,
        email: row.email,
        displayName: row.display_name,
        role: row.role,
        createdAt: row.created_at,
      },
    };
    next();
  };

  const requireAuth = (req: Request, res: Response, next: NextFunction) => {
    if (!req.auth) {
      res.status(401).json({
        ok: false,
        error: 'Authentication required. Sign in to access protected RIL server resources.',
      });
      return;
    }
    next();
  };

  const requireCsrf = (req: Request, res: Response, next: NextFunction) => {
    const method = req.method.toUpperCase();
    if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
      next();
      return;
    }
    if (!isSameOriginOrTrusted(req, originConfig)) {
      res.status(403).json({
        ok: false,
        error: 'Cross-origin mutating request rejected by origin guard.',
      });
      return;
    }
    if (!req.auth) {
      res.status(401).json({ ok: false, error: 'Authentication required.' });
      return;
    }
    const headerToken = String(req.headers['x-csrf-token'] || '');
    const expected = req.auth.csrfToken;
    const a = Buffer.from(headerToken, 'utf8');
    const b = Buffer.from(expected, 'utf8');
    if (a.length !== b.length || a.length === 0 || !crypto.timingSafeEqual(a, b)) {
      res.status(403).json({
        ok: false,
        error: 'Invalid or missing CSRF protection token (X-CSRF-Token).',
      });
      return;
    }
    next();
  };

  const requireRole =
    (allowedRoles: UserRole[]) => (req: Request, res: Response, next: NextFunction) => {
      if (!req.auth) {
        res.status(401).json({ ok: false, error: 'Authentication required.' });
        return;
      }
      if (!allowedRoles.includes(req.auth.user.role)) {
        res.status(403).json({
          ok: false,
          error: `Insufficient role permissions. Required one of: ${allowedRoles.join(', ')}.`,
        });
        return;
      }
      next();
    };

  return { attachSession, requireAuth, requireCsrf, requireRole };
}
