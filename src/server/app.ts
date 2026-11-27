import crypto from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import express, { type NextFunction, type Request, type Response } from 'express';
import { GoogleGenAI, Type, type FunctionDeclaration } from '@google/genai';
import { appendServerAudit } from './audit';
import {
  createAuthMiddleware,
  type OriginSecurityConfig,
  SESSION_TTL_MS,
  SlidingWindowRateLimiter,
} from './auth';
import {
  getDefaultBackupRoot,
  getDefaultWorkspaceRoot,
  openServerDatabase,
  verifyDatabaseIntegrity,
  withImmediateTx,
} from './db';
import { createAuditAndBackupRouter } from './routes/auditAndBackup';
import { createAuthRouter } from './routes/auth';
import { createProjectsRouter } from './routes/projects';
import { AiExecuteSchema } from './validation';

const ALLOWED_MODELS = new Set([
  'gemini-4-hydrogen',
  'gemini-3.1-pro-preview',
  'gemini-3-flash-preview',
  'gemini-2.5-pro',
  'gemini-2.5-flash',
]);

function getActiveModel(): string {
  const envModel = (process.env.GEMINI_MODEL || '').trim();
  if (envModel && ALLOWED_MODELS.has(envModel)) return envModel;
  return 'gemini-4-hydrogen';
}

function getGeminiApiKey(): string | null {
  const key = (process.env.GEMINI_API_KEY || '').trim();
  if (!key || key === 'MY_GEMINI_API_KEY') return null;
  return key;
}

const METHODOLOGY_CHECK_FN: FunctionDeclaration = {
  name: 'record_methodology_check',
  description:
    'Log a provisional methodological consistency check verifying Track A vs Track B separation, Six-Stage Funnel alignment, and Five-Class privacy boundaries.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      stageFocus: {
        type: Type.STRING,
        description: 'Stage or subsystem evaluated (e.g., Stage 4 Problem Identification)',
      },
      trackSeparationVerified: {
        type: Type.BOOLEAN,
        description:
          'True if Empirical Study Design (Track A) and Review Config (Track B) remain separated.',
      },
      privacyCompliant: {
        type: Type.BOOLEAN,
        description: 'True if no Class 3 restricted participant data or Class 4 secrets appear in prompt.',
      },
      findingsSummary: {
        type: Type.STRING,
        description: 'Concise epistemic critique summary marking provisional claims clearly.',
      },
    },
    required: ['stageFocus', 'trackSeparationVerified', 'privacyCompliant', 'findingsSummary'],
  },
};

function sanitizeSearchQuery(q: unknown): string | null {
  if (typeof q !== 'string') return null;
  const cleaned = q.replace(/[\r\n\t]+/g, ' ').trim();
  if (cleaned.length < 2 || cleaned.length > 280) return null;
  return cleaned;
}

interface NormalizedScholarlyItem {
  title: string;
  authors: string[];
  year?: string;
  doi?: string;
  url?: string;
  abstractOrExcerpt?: string;
  sourceOrigin: 'openalex' | 'crossref' | 'doaj' | 'pubmed';
}

function reconstructOpenAlexAbstract(
  invIndex: Record<string, number[]> | null | undefined,
): string | undefined {
  if (!invIndex || typeof invIndex !== 'object') return undefined;
  const words: string[] = [];
  for (const [token, positions] of Object.entries(invIndex)) {
    if (!Array.isArray(positions)) continue;
    for (const pos of positions) {
      if (pos >= 0 && pos < 400) {
        words[pos] = token;
      }
    }
  }
  const joined = words.filter(Boolean).join(' ').trim();
  return joined || undefined;
}

async function fetchWithTimeout(url: string, timeoutMs = 9000): Promise<globalThis.Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'ResearchIntelligenceLab/2.1 (mailto:research-lab@example.org)',
        Accept: 'application/json',
      },
    });
  } finally {
    clearTimeout(id);
  }
}

export interface RilAppOptions {
  dbPath?: string;
  workspaceRoot?: string;
  backupRoot?: string;
  sessionTtlMs?: number;
  aiBurstLimitPerMinute?: number;
  searchLimitPerMinute?: number;
  trustProxy?: boolean;
  trustedOrigins?: string[];
  trustedHosts?: string[];
  requireOriginOrRefererOnAuth?: boolean;
}

export interface RilAppInstance {
  app: express.Express;
  db: DatabaseSync;
  dbPath: string;
  walEnabled: boolean;
  schemaVersion: number;
  close: () => void;
}

export function createRilApp(options: RilAppOptions = {}): RilAppInstance {
  const startTime = Date.now();
  const { db, dbPath, walEnabled, schemaVersion } = openServerDatabase(options.dbPath);
  const workspaceRoot = options.workspaceRoot || getDefaultWorkspaceRoot();
  const backupRoot = options.backupRoot || getDefaultBackupRoot();
  const sessionTtlMs = options.sessionTtlMs ?? SESSION_TTL_MS;
  const envTrustProxy = ['1', 'true', 'yes', 'loopback'].includes(
    String(process.env.RIL_TRUST_PROXY || '').trim().toLowerCase(),
  );
  const trustProxy = options.trustProxy ?? envTrustProxy;
  const originConfig: OriginSecurityConfig = {
    trustProxy,
    trustedOrigins: options.trustedOrigins,
    trustedHosts: options.trustedHosts,
    requireOriginOrRefererOnAuth: options.requireOriginOrRefererOnAuth,
  };

  const app = express();
  app.set('trust proxy', trustProxy ? 1 : false);
  app.use(express.json({ limit: '1mb' }));

  const middleware = createAuthMiddleware(db, originConfig);
  app.use('/api', middleware.attachSession);

  const aiBurstLimiter = new SlidingWindowRateLimiter(
    options.aiBurstLimitPerMinute ?? 15,
    60 * 1000,
  );
  const publicSearchLimiter = new SlidingWindowRateLimiter(
    options.searchLimitPerMinute ?? 30,
    60 * 1000,
  );

  // 1. Health & SQLite / Model Capabilities
  app.get('/api/health', (_req: Request, res: Response) => {
    const keyConfigured = getGeminiApiKey() !== null;
    const integrity = verifyDatabaseIntegrity(db);
    res.json({
      ok: true,
      app: 'Research Intelligence Lab',
      geminiConfigured: keyConfigured,
      activeModel: getActiveModel(),
      uptimeSeconds: Math.round((Date.now() - startTime) / 1000),
      nodeVersion: process.version,
      sqlitePersistence: {
        connected: true,
        walEnabled,
        schemaVersion,
        integrityOk: integrity.ok,
      },
    });
  });

  // 2. Authentication, RBAC, Quotas, Owned Projects & Audit/Backup/Migration Routers
  app.use('/api/auth', createAuthRouter(db, middleware, sessionTtlMs, originConfig));
  app.use('/api/projects', createProjectsRouter(db, middleware, workspaceRoot));
  app.use('/api', createAuditAndBackupRouter(db, dbPath, middleware, backupRoot));

  // 3. Authenticated, CSRF-Protected, Server-Quota-Enforced Gemini AI Execution
  app.post(
    '/api/ai/execute',
    middleware.requireAuth,
    middleware.requireCsrf,
    async (req: Request, res: Response) => {
      try {
        if (req.body?.aiOfflineDisabled === true) {
          res.status(403).json({
            ok: false,
            error: 'AI Offline / Disable toggle is active. Disable offline guard to run live AI.',
          });
          return;
        }

        if (req.body && req.body.aiRole === 'decision-maker') {
          res.status(400).json({
            ok: false,
            error:
              'Role 7 (Autonomous Epistemic Decision-Maker) is permanently prohibited across RIL. Choose Roles 1–6 only.',
          });
          return;
        }

        const parsed = AiExecuteSchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({
            ok: false,
            error:
              'Valid taskClass (A-H), permissible aiRole (Roles 1–6), promptText (1-36,000 chars), and approvedByUser=true payload consent are required.',
          });
          return;
        }

        const user = req.auth!.user;
        const burst = aiBurstLimiter.consume(`ai:${user.id}`);
        if (!burst.allowed) {
          res.setHeader('Retry-After', String(burst.retryAfterSeconds));
          res.status(429).json({
            ok: false,
            error: `AI request burst limit exceeded. Retry after ${burst.retryAfterSeconds}s.`,
          });
          return;
        }

        const { taskClass, aiRole, promptText, contextSummary, enableGrounding } = parsed.data;
        const today = new Date().toISOString().slice(0, 10);
        const payloadHash = crypto
          .createHash('sha256')
          .update(`${promptText}\n${contextSummary || ''}`, 'utf8')
          .digest('hex');

        const quotaCheck = withImmediateTx(db, () => {
          const quotaRow = db
            .prepare('SELECT daily_call_limit FROM user_quotas WHERE user_id = ?')
            .get(user.id) as { daily_call_limit: number } | undefined;
          const dailyCallLimit = quotaRow?.daily_call_limit ?? 25;

          const usedRow = db
            .prepare(
              "SELECT COUNT(*) AS cnt FROM ai_usage_ledger WHERE user_id = ? AND usage_date = ? AND status = 'completed'",
            )
            .get(user.id, today) as { cnt: number };
          const dailyCallsUsed = Number(usedRow?.cnt || 0);

          if (dailyCallsUsed >= dailyCallLimit) {
            const blockId = `aiuse-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
            db.prepare(
              `INSERT INTO ai_usage_ledger (
                id, user_id, usage_date, task_class, model_id, payload_hash, status, created_at
              ) VALUES (?, ?, ?, ?, ?, ?, 'blocked', ?)`,
            ).run(blockId, user.id, today, taskClass, getActiveModel(), payloadHash, Date.now());

            appendServerAudit(
              db,
              {
                actorUserId: user.id,
                actorRole: user.role,
                actorType: 'human',
                cycle: 'Governance',
                action: 'AI_QUOTA_EXCEEDED',
                targetType: 'user_quota',
                targetId: user.id,
                metadata: { dailyCallsUsed, dailyCallLimit, taskClass, payloadHash },
              },
              true,
            );
            return { allowed: false, dailyCallLimit, dailyCallsUsed };
          }
          return { allowed: true, dailyCallLimit, dailyCallsUsed };
        });

        if (!quotaCheck.allowed) {
          res.status(429).json({
            ok: false,
            error: `Daily server AI quota reached (${quotaCheck.dailyCallsUsed}/${quotaCheck.dailyCallLimit}). Request an admin quota increase or continue offline.`,
            quota: {
              dailyCallLimit: quotaCheck.dailyCallLimit,
              dailyCallsUsed: quotaCheck.dailyCallsUsed,
              usageDate: today,
            },
          });
          return;
        }

        const apiKey = getGeminiApiKey();
        if (!apiKey) {
          appendServerAudit(db, {
            actorUserId: user.id,
            actorRole: user.role,
            actorType: 'system',
            cycle: 'Governance',
            action: 'AI_EXECUTION_UNCONFIGURED',
            targetType: 'ai_execution',
            targetId: payloadHash,
            metadata: { taskClass },
          });
          res.status(503).json({
            ok: false,
            error:
              'GEMINI_API_KEY is not configured on the server. Set GEMINI_API_KEY in environment secrets to enable live AI.',
          });
          return;
        }

        const model = getActiveModel();
        const ai = new GoogleGenAI({ apiKey });

        const systemInstruction = [
          'You are the methodological reasoning engine for Research Intelligence Lab (RIL).',
          'Strictly preserve the Six-Stage Conceptual Funnel: (1) Subject Area, (2) Research Area, (3) Problem Area, (4) Problem Identification, (5) Research Design / Review Configuration (keeping Track A Empirical Study Design and Track B Literature Review Configuration explicitly separated), and (6) Literature Mapping.',
          'Epistemic discipline: Mark every hypothesis, synthesis draft, or gap candidate as PROVISIONAL until verified by the human researcher against primary PDFs or authoritative sources. Never fabricate DOIs, citations, page numbers, or empirical results.',
          `Task Class: ${taskClass}. Operational AI Role: ${aiRole || 'methodological'} (Role 7 decision-maker strictly prohibited). Provide crisp, structured academic output with explicit Verified Facts vs Working Hypotheses vs Assumptions vs Recommendations labels where helpful.`,
        ].join(' ');

        const fullPrompt = contextSummary
          ? `${promptText.trim()}\n\n--- APPROVED WORKSPACE CONTEXT ---\n${String(contextSummary).slice(0, 12000)}`
          : promptText.trim();

        const useGrounding = enableGrounding === true;
        const tools = useGrounding
          ? [
              { googleSearch: {} },
              { urlContext: {} },
              { functionDeclarations: [METHODOLOGY_CHECK_FN] },
            ]
          : [{ functionDeclarations: [METHODOLOGY_CHECK_FN] }];

        const response = await ai.models.generateContent({
          model,
          contents: fullPrompt,
          config: {
            systemInstruction,
            tools,
            ...(useGrounding ? { toolConfig: { includeServerSideToolInvocations: true } } : {}),
          },
        });

        const toolTrace: { tool: string; summary: string }[] = [];
        const calls = response.functionCalls || [];
        for (const fc of calls) {
          toolTrace.push({
            tool: fc.name || 'function_call',
            summary: JSON.stringify(fc.args || {}),
          });
        }

        const candidate = response.candidates?.[0];
        const groundingChunks = candidate?.groundingMetadata?.groundingChunks || [];
        const groundingSources = groundingChunks
          .map((ch) => ({
            title: ch.web?.title || 'Grounded Web Source',
            url: ch.web?.uri || '',
          }))
          .filter((s) => Boolean(s.url));

        if (useGrounding) {
          toolTrace.unshift({
            tool: 'google_search_grounding',
            summary: `Returned ${groundingSources.length} grounded web sources.`,
          });
        }

        const ledgerId = `aiuse-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
        withImmediateTx(db, () => {
          db.prepare(
            `INSERT INTO ai_usage_ledger (
              id, user_id, usage_date, task_class, model_id, payload_hash, status, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, 'completed', ?)`,
          ).run(ledgerId, user.id, today, taskClass, model, payloadHash, Date.now());

          appendServerAudit(
            db,
            {
              actorUserId: user.id,
              actorRole: user.role,
              actorType: 'agent',
              cycle: 'CycleA',
              action: 'AI_EXECUTION_COMPLETED',
              targetType: 'ai_execution',
              targetId: ledgerId,
              autonomyTier: 'L1',
              metadata: { taskClass, aiRole: aiRole || 'methodological', model, payloadHash, grounding: useGrounding },
            },
            true,
          );
        });

        const outputText = response.text || '';
        res.json({
          ok: true,
          model,
          taskClass,
          outputText:
            outputText ||
            (toolTrace.length > 0
              ? 'Structured tool check completed cleanly; inspect toolTrace details.'
              : 'Model returned an empty response.'),
          toolTrace,
          groundingSources,
          executedAt: new Date().toISOString(),
          quota: {
            dailyCallLimit: quotaCheck.dailyCallLimit,
            dailyCallsUsed: quotaCheck.dailyCallsUsed + 1,
            usageDate: today,
          },
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unexpected server error executing AI request.';
        res.status(502).json({ ok: false, error: msg });
      }
    },
  );

  // 4. Allowlisted Public Scholarly Search Proxy (OpenAlex, Crossref, DOAJ, PubMed)
  app.post('/api/interop/search', async (req: Request, res: Response) => {
    const ip = String(req.ip || req.socket.remoteAddress || 'unknown');
    const rate = publicSearchLimiter.consume(`search:${ip}`);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSeconds));
      res.status(429).json({
        ok: false,
        error: `Search rate limit exceeded. Retry after ${rate.retryAfterSeconds}s.`,
      });
      return;
    }

    try {
      const { adapter, query, limit } = req.body || {};
      const cleanQuery = sanitizeSearchQuery(query);
      if (!cleanQuery) {
        res.status(400).json({ ok: false, error: 'Search query must be 2–280 characters.' });
        return;
      }
      const maxRows = Math.min(20, Math.max(1, Number(limit) || 8));
      const encoded = encodeURIComponent(cleanQuery);
      const items: NormalizedScholarlyItem[] = [];
      let endpointHost = '';

      if (adapter === 'openalex') {
        endpointHost = 'api.openalex.org';
        const r = await fetchWithTimeout(
          `https://api.openalex.org/works?search=${encoded}&per-page=${maxRows}&select=id,doi,title,publication_year,authorships,abstract_inverted_index,primary_location`,
        );
        if (!r.ok) throw new Error(`OpenAlex HTTP ${r.status}`);
        const json = (await r.json()) as {
          results?: {
            id?: string;
            doi?: string;
            title?: string;
            publication_year?: number;
            authorships?: { author?: { display_name?: string } }[];
            abstract_inverted_index?: Record<string, number[]>;
            primary_location?: { landing_page_url?: string };
          }[];
        };
        for (const w of json.results || []) {
          items.push({
            title: w.title || 'Untitled OpenAlex Work',
            authors: (w.authorships || [])
              .map((a) => a.author?.display_name || '')
              .filter(Boolean)
              .slice(0, 6),
            year: w.publication_year ? String(w.publication_year) : undefined,
            doi: w.doi ? w.doi.replace(/^https?:\/\/doi\.org\//i, '') : undefined,
            url: w.primary_location?.landing_page_url || w.doi || w.id,
            abstractOrExcerpt: reconstructOpenAlexAbstract(w.abstract_inverted_index),
            sourceOrigin: 'openalex',
          });
        }
      } else if (adapter === 'crossref') {
        endpointHost = 'api.crossref.org';
        const r = await fetchWithTimeout(
          `https://api.crossref.org/works?query=${encoded}&rows=${maxRows}`,
        );
        if (!r.ok) throw new Error(`Crossref HTTP ${r.status}`);
        const json = (await r.json()) as {
          message?: {
            items?: {
              DOI?: string;
              URL?: string;
              title?: string[];
              author?: { given?: string; family?: string }[];
              published?: { 'date-parts'?: number[][] };
              abstract?: string;
            }[];
          };
        };
        for (const w of json.message?.items || []) {
          items.push({
            title: w.title?.[0] || 'Untitled Crossref Record',
            authors: (w.author || [])
              .map((a) => [a.given, a.family].filter(Boolean).join(' '))
              .filter(Boolean)
              .slice(0, 6),
            year: w.published?.['date-parts']?.[0]?.[0]
              ? String(w.published['date-parts'][0][0])
              : undefined,
            doi: w.DOI,
            url: w.URL || (w.DOI ? `https://doi.org/${w.DOI}` : undefined),
            abstractOrExcerpt: w.abstract
              ? w.abstract.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
              : undefined,
            sourceOrigin: 'crossref',
          });
        }
      } else if (adapter === 'doaj') {
        endpointHost = 'doaj.org';
        const r = await fetchWithTimeout(
          `https://doaj.org/api/search/articles/${encoded}?pageSize=${maxRows}`,
        );
        if (!r.ok) throw new Error(`DOAJ HTTP ${r.status}`);
        const json = (await r.json()) as {
          results?: {
            bibjson?: {
              title?: string;
              year?: string;
              abstract?: string;
              author?: { name?: string }[];
              identifier?: { type?: string; id?: string }[];
              link?: { url?: string }[];
            };
          }[];
        };
        for (const row of json.results || []) {
          const b = row.bibjson || {};
          const doiObj = (b.identifier || []).find((i) => i.type?.toLowerCase() === 'doi');
          items.push({
            title: b.title || 'Untitled DOAJ Article',
            authors: (b.author || [])
              .map((a) => a.name || '')
              .filter(Boolean)
              .slice(0, 6),
            year: b.year,
            doi: doiObj?.id,
            url: b.link?.[0]?.url || (doiObj?.id ? `https://doi.org/${doiObj.id}` : undefined),
            abstractOrExcerpt: b.abstract,
            sourceOrigin: 'doaj',
          });
        }
      } else if (adapter === 'pubmed') {
        endpointHost = 'eutils.ncbi.nlm.nih.gov';
        const esearchRes = await fetchWithTimeout(
          `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&term=${encoded}&retmax=${maxRows}&retmode=json`,
        );
        if (!esearchRes.ok) throw new Error(`PubMed esearch HTTP ${esearchRes.status}`);
        const esearchJson = (await esearchRes.json()) as {
          esearchresult?: { idlist?: string[] };
        };
        const ids = esearchJson.esearchresult?.idlist || [];
        if (ids.length > 0) {
          const sumRes = await fetchWithTimeout(
            `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=pubmed&id=${ids.join(',')}&retmode=json`,
          );
          if (!sumRes.ok) throw new Error(`PubMed esummary HTTP ${sumRes.status}`);
          const sumJson = (await sumRes.json()) as {
            result?: Record<
              string,
              {
                title?: string;
                pubdate?: string;
                authors?: { name?: string }[];
                elocationid?: string;
              }
            >;
          };
          for (const pmid of ids) {
            const rec = sumJson.result?.[pmid];
            if (!rec) continue;
            const doiMatch = rec.elocationid?.match(/10\.\d{4,9}\/\S+/);
            items.push({
              title: rec.title || `PubMed Record ${pmid}`,
              authors: (rec.authors || [])
                .map((a) => a.name || '')
                .filter(Boolean)
                .slice(0, 6),
              year: rec.pubdate?.slice(0, 4),
              doi: doiMatch?.[0],
              url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`,
              sourceOrigin: 'pubmed',
            });
          }
        }
      } else {
        res.status(400).json({
          ok: false,
          error: 'Unsupported adapter. Allowed: openalex, crossref, doaj, pubmed.',
        });
        return;
      }

      res.json({
        ok: true,
        adapter,
        query: cleanQuery,
        endpointHost,
        fetchedAt: new Date().toISOString(),
        count: items.length,
        items,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Scholarly query failed.';
      res.status(502).json({ ok: false, error: msg });
    }
  });

  // 5. Live Public Research Intelligence Radar Discovery (Zero Private Data Sent)
  app.post('/api/radar/discover', async (req: Request, res: Response) => {
    const ip = String(req.ip || req.socket.remoteAddress || 'unknown');
    const rate = publicSearchLimiter.consume(`radar:${ip}`);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSeconds));
      res.status(429).json({
        ok: false,
        error: `Radar rate limit exceeded. Retry after ${rate.retryAfterSeconds}s.`,
      });
      return;
    }

    const discoveries: {
      title: string;
      category: string;
      sourceName: string;
      sourceUrl: string;
      publishedAt: string;
      summary: string;
    }[] = [];
    const errors: string[] = [];

    try {
      const oaRes = await fetchWithTimeout(
        'https://api.openalex.org/works?search=systematic+review+PRISMA+RO-Crate&sort=publication_date:desc&per-page=4&select=id,doi,title,publication_date,primary_location',
      );
      if (oaRes.ok) {
        const oaJson = (await oaRes.json()) as {
          results?: {
            id?: string;
            doi?: string;
            title?: string;
            publication_date?: string;
            primary_location?: { landing_page_url?: string };
          }[];
        };
        for (const w of oaJson.results || []) {
          discoveries.push({
            title: w.title || 'Recent Systematic Review Methodology Work',
            category: 'F — Research Methodology & Open Science',
            sourceName: 'OpenAlex Public Registry',
            sourceUrl: w.primary_location?.landing_page_url || w.doi || w.id || 'https://openalex.org',
            publishedAt: w.publication_date || new Date().toISOString().slice(0, 10),
            summary:
              'Detected via live public OpenAlex search on systematic review / RO-Crate methodology (no private workspace data transmitted).',
          });
        }
      } else {
        errors.push(`OpenAlex HTTP ${oaRes.status}`);
      }
    } catch (e) {
      errors.push(`OpenAlex: ${e instanceof Error ? e.message : 'unreachable'}`);
    }

    try {
      const ghRes = await fetchWithTimeout(
        'https://api.github.com/repos/quarto-dev/quarto-cli/releases?per_page=2',
      );
      if (ghRes.ok) {
        const rels = (await ghRes.json()) as {
          name?: string;
          tag_name?: string;
          published_at?: string;
          html_url?: string;
        }[];
        for (const rel of rels || []) {
          discoveries.push({
            title: `Quarto Release ${rel.tag_name || rel.name || ''}`.trim(),
            category: 'C — R Packages & Reproducible Workflows',
            sourceName: 'GitHub Public Releases (quarto-dev/quarto-cli)',
            sourceUrl: rel.html_url || 'https://github.com/quarto-dev/quarto-cli/releases',
            publishedAt: rel.published_at?.slice(0, 10) || new Date().toISOString().slice(0, 10),
            summary:
              'Upstream Quarto release check for reproducible academic reporting compatibility.',
          });
        }
      } else {
        errors.push(`GitHub Releases HTTP ${ghRes.status}`);
      }
    } catch (e) {
      errors.push(`GitHub Releases: ${e instanceof Error ? e.message : 'unreachable'}`);
    }

    res.json({
      ok: discoveries.length > 0,
      checkedAt: new Date().toISOString(),
      privacyNote: 'Zero personal project plans, notes, PDFs, or API secrets transmitted.',
      discoveries,
      errors,
    });
  });

  // Safe error boundary for malformed JSON or uncaught route errors (never expose stack/secrets)
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const status =
      typeof err === 'object' && err !== null && 'status' in err && typeof err.status === 'number'
        ? err.status
        : 500;
    const message =
      status === 400 || status === 413
        ? 'Malformed or oversized JSON request payload.'
        : 'Internal server error.';
    res.status(status).json({ ok: false, error: message });
  });

  return {
    app,
    db,
    dbPath,
    walEnabled,
    schemaVersion,
    close: () => {
      try {
        db.close();
      } catch {
        // already closed
      }
    },
  };
}
