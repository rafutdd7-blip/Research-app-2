# Research Intelligence Lab (RIL) — Development Handover & Technical Evaluation
**Milestone:** Vertical Slice #1 (Remediated) — Persistent Backend, Authentication, Database, Verified Migration & Audit Foundation  
**Repository:** `rafutdd7-blip/Research-Intelligence-Lab`  
**Runtime:** Node.js `v22.23.5`, Express `^4.21.2`, built-in `node:sqlite`, React 19, Vite 8

---

## 1. Architecture Changes & Modified Files

Vertical Slice #1 introduces **Layer 2 (Application Backend)** and **Layer 5 (Persistent Infrastructure)** cleanly alongside the existing React + IndexedDB local-first frontend without breaking Guest Mode, the Six-Stage Conceptual Funnel, Track A/B separation, or any of the original 10 learning modules.

### Backend (`src/server/*`, `src/utils/migrationCanonical.ts`, `server.ts`)
- `src/server/db.ts` — SQLite connection factory (`openServerDatabase`), WAL mode, `PRAGMA foreign_keys = ON`, `PRAGMA busy_timeout = 5000`, `withImmediateTx()`, checksum-verified `schema_migrations` (`v1` + `v2`), immutable/append-only triggers on `plan_versions`, `audit_ledger`, and `audit_checkpoints`, `verifyDatabaseIntegrity()`, `createDatabaseBackup()` (via `node:sqlite` online `backup()`), and hardened `restoreDatabaseFromBackup()` (non-symlink `lstatSync` file check, minimum 100-byte size + 16-byte `SQLite format 3\0` magic header verification, read-only integrity probe, and full exception trapping returning `{ ok: false, error }` without process termination).
- `src/server/auth.ts` — `scrypt` password hashing (`N=16384, r=8, p=1`) + `crypto.timingSafeEqual`, SHA-256 session token hashing, adaptive `HttpOnly` cookies (`Secure; SameSite=None; Partitioned` over HTTPS; `SameSite=Lax` over plain HTTP), hardened `isSameOriginOrTrusted()` (ignores untrusted `X-Forwarded-Host` unless `RIL_TRUST_PROXY=true` and host matches `RIL_TRUSTED_HOSTS`; validates `Origin`, `Referer`, `Sec-Fetch-Site`, and `RIL_TRUSTED_ORIGINS`), `SlidingWindowRateLimiter` with stale-bucket pruning, and `createAuthMiddleware()`.
- `src/server/audit.ts` — Hash-chained `audit_ledger`, recursive array/object metadata sanitization (`sanitizeAuditMetadata`) preserving `payloadHash`/`backupSha256` while redacting nested secrets, `pseudonymizeAuditIdentifier()` for HMAC-based failed-login privacy, HMAC-SHA256 `audit_checkpoints`, and strict `verifyServerAuditChain()` (fails `valid: false` on HMAC mismatch, deleted checkpoint, `entry_count`/`up_to_seq` metadata mismatch, or missing/wrong `RIL_AUDIT_SIGNING_SECRET`).
- `src/server/validation.ts` — Strict Zod schemas for auth, RBAC, quotas, Six-Stage plan payloads, project ownership actions, 8-folder workspace writes, IndexedDB migration batches (`duplicateStrategy`: `'skip-existing' | 'update-drafts-from-local'`, with `'skip'` accepted as alias), and consent-gated AI payloads.
- `src/server/routes/auth.ts` — `/api/auth/me`, `/register`, `/login` (pseudonymized failed/rate-limited email identifier), `/logout`, `/logout-all`, `PATCH /api/auth/users/:id/role` (transactionally blocks sole remaining admin self-demotion with HTTP `409` + `ADMIN_LOCKOUT_PREVENTED`), and `PATCH /api/auth/users/:id/quota`.
- `src/server/routes/projects.ts` — Ownership-checked endpoints for projects, Six-Stage drafts, immutable `plan_versions` locks (`v1`) & explicit amendments (`v2+`), `gate_decisions`, `raw_thoughts`, `seed_sources` (including `DELETE /api/projects/:id/seeds/:seedId`), and 8-folder workspace file storage (`00_admin`–`07_outputs`) with `lstatSync` directory/symlink rejection, `realpathSync` confinement (`HTTP 403` + `WORKSPACE_SYMLINK_ESCAPE_BLOCKED`), `WORKSPACE_FILE_READ` metadata-only auditing, and `03_zotero_pdfs` copyright gating.
- `src/server/routes/auditAndBackup.ts` — `/api/audit`, `/api/audit/verify`, `/api/audit/checkpoint`, `/api/backups`, async-error-wrapped `/api/backups/create` & `/api/backups/restore` (auditing `SERVER_DB_BACKUP_RESTORE_REJECTED`), `/api/migrations/import-idb` (verifying `backupSha256` against canonical serialized 6-store payload and snapshotting overwritten `projects` & `research_plans_draft` into `migration_rollback_snapshots`), and `/api/migrations/:batchId/rollback` (atomically deleting batch additions, restoring overwritten drafts/projects, repairing `active_plan_version_id` & `locked_snapshot_count`, and enforcing idempotent repeated rollback `400`).
- `src/server/app.ts` & `server.ts` — Composable Express app factory (`createRilApp`), configurable proxy/origin hardening (`RIL_TRUST_PROXY`, `RIL_TRUSTED_ORIGINS`, `RIL_TRUSTED_HOSTS`), authenticated CSRF-protected `POST /api/ai/execute`, and scholarly proxies (`/api/interop/search`, `/api/radar/discover`).

### Frontend (`src/utils/serverApi.ts`, `src/utils/migrationCanonical.ts`, `src/storage/idbStore.ts`, `src/state/RilEcosystemContext.tsx`, Views)
- `src/utils/serverApi.ts` — Credentialed HTTP client safely catching network/non-JSON errors with HTTP status codes and `apiDeleteSeed()`.
- `src/utils/migrationCanonical.ts` — Shared deterministic key-sorted serializer (`canonicalSerializeMigrationPayload`) and explicit store boundary constants (`MIGRATED_SQLITE_STORES` = 6 stores; `LOCAL_ONLY_IDB_STORES` = 22 stores).
- `src/storage/idbStore.ts` — Hash-chained `localAuditRecords` with monotonic `seq` ordering resolving same-millisecond timestamp collisions while preserving backward compatibility with legacy `seq`-less entries.
- `src/state/RilEcosystemContext.tsx` — Preserves local IndexedDB Guest Mode cleanly while adding `authUser`, `syncStatus` (`guest-local` | `authenticated-synced` | `sync-error`), `pendingSyncOperations`, `retryPendingSync()`, explicit IndexedDB migration using canonical `backupSha256`, and strict non-fallback guarantees (authenticated server failures enter `sync-error` + queue retry items without writing into `'local-guest'` IndexedDB).
- `src/modules/StorageGovernanceView.tsx`, `src/modules/ResearchPlannerView.tsx` — Sync error banners with `Retry Sync`, explicit `'skip-existing'` / `'update-drafts-from-local'` strategy selector, clear 6-migrated vs 22-local-only store disclosure, and error-aware `Save Draft` / `Create Study` handlers.
- `src/data/curriculum.ts` — Canonical 10 learning module titles, Six-Stage Funnel, and all 52 section anchors preserved verbatim.

---

## 2. Database Schema (`v1` -> `v2_checkpoint_immutability_and_rollback_snapshots`)

- **Schema v1 Tables:** `schema_migrations`, `users`, `sessions`, `projects`, `research_plans_draft`, `plan_versions`, `gate_decisions`, `raw_thoughts`, `seed_sources`, `audit_ledger`, `audit_checkpoints`, `user_quotas`, `ai_usage_ledger`, `workspace_files`, `migration_batches`.
- **Schema v2 Additions (Additive & Backward-Compatible):**
  - `migration_rollback_snapshots`: stores pre-migration JSON snapshots of overwritten `projects` and `research_plans_draft` rows keyed by `batch_id` so `POST /api/migrations/:batchId/rollback` atomically restores prior server state.
  - `trg_audit_checkpoints_no_update` / `trg_audit_checkpoints_no_delete`: enforce SQLite-level immutability on signed audit checkpoints.
  - Existing v1 rows, `plan_versions` locks, `schema_migrations` checksums, and `.ril-data/ril.db` data upgrade cleanly in-place without resetting the database.

---

## 3. Proxy, Origin & Environment Configuration

For production or custom reverse-proxy deployments:
- `RIL_TRUST_PROXY=true` — Enable Express `trust proxy` and allowlisted `X-Forwarded-Host` evaluation (disabled by default to prevent header spoofing).
- `RIL_TRUSTED_HOSTS` — Comma-separated hostnames accepted from `X-Forwarded-Host` when `RIL_TRUST_PROXY=true`.
- `RIL_TRUSTED_ORIGINS` — Comma-separated allowed `Origin` values (e.g., `https://ril.university.edu`).
- `RIL_AUDIT_SIGNING_SECRET` — Persistent HMAC secret used for `audit_checkpoints` verification across server restarts (recommended in all production environments; without it, process-ephemeral checkpoints cannot verify cleanly across restarts).

---

## 4. Existing IndexedDB Preservation & Migration Procedure

1. **Explicit 6-vs-22 Store Boundary (`slr-ril-idb` v2, 28 Object Stores Total):**
   - **Migrated to Server SQLite (6 Core Stores):** `projects`, `researchPlans` (drafts), `planVersions` (immutable snapshots), `gateDecisions`, `rawThoughts`, `seedSources`.
   - **Browser-Local Only (22 Operational Stores):** `moduleProgress`, `personalNotes`, `bookmarks`, `tasks`, `searchLogs`, `livingManuals`, `updateProposals`, `approvalRecords`, `localAuditRecords`, `backupMetadata`, `appSettings`, `pendingOperations`, `radarDiscoveries`, `strategicMemory`, `workingHypotheses`, `autonomousTasks`, `postTaskEvaluations`, `updateHistory`, `connectorLogs`, `captureInbox`, `aiExecutionLogs`, `localToolChecks`.
2. **Canonical Migration Flow:**
   - Validates local IndexedDB backup integrity first, computes `backupSha256` from `canonicalSerializeMigrationPayload(...)` over the exact 6 migrated stores, supports `skip-existing` (preserve server drafts) or `update-drafts-from-local` (snapshot & update server drafts from local), and leaves **100% of browser IndexedDB stores untouched**.
3. **Atomic Rollback:** `POST /api/migrations/:batchId/rollback` atomically deletes only rows created by `batchId`, restores pre-existing drafts and project metadata from `migration_rollback_snapshots`, recomputes `active_plan_version_id` and `locked_snapshot_count`, and prevents duplicate rollback execution (`HTTP 400`).

---

## 5. Audit Integrity — What It Guarantees vs Limitations

- **Guarantees:**
  1. Sequential SHA-256 linking (`record_hash` commits `id`, `timestamp`, `actor`, `cycle`, `action`, `target`, `metadata_json`, and `previous_hash`).
  2. Triggers block SQL `UPDATE` and `DELETE` on `audit_ledger` and `audit_checkpoints` during normal DB operation.
  3. HMAC-SHA256 checkpoints verify prefix continuity and detect tampered HMAC signatures, altered `entry_count`/`up_to_seq` metadata, deleted checkpoints, or missing/wrong signing secrets (`valid: false`).
  4. Recursive `sanitizeAuditMetadata()` redacts nested secrets in objects/arrays while retaining SHA-256 integrity digests, and failed login identifiers are pseudonymized via HMAC.
- **Limitations:**
  1. Single-node SQLite relies on host security for off-host key/backup isolation; set `RIL_AUDIT_SIGNING_SECRET` externally so checkpoints survive server restarts.
  2. External cryptographic notarization (TSA / WORM off-host log sink) is not yet included in Slice #1.

---

## 6. Known Limitations & Next Slice Preview

- **Not Yet Implemented (Future Vertical Slices):**
  - Slice #2: Managed background job queue, SREI/PRISMA deduplication worker, Python execution sandbox (Python `3.11.2` installed in environment).
  - Slice #3: R (`Rscript`) & Quarto CLI runtime integration (`Rscript` and `quarto` are not installed in this container).
- **Gemini Key:** `GEMINI_API_KEY` is currently unset; `/api/ai/execute` enforces auth, CSRF, consent, and SQLite daily quota checks and returns HTTP `503` until `GEMINI_API_KEY` is configured on the server.

---

## 7. Recovery & Verification Commands

```bash
npm run lint        # TypeScript check (tsc --noEmit)
npm run build       # Vite production bundle
npm test            # Runs all Vitest suites (frontend, C1, D, B3 client sync, and Slice #1 remediated server suites)
npm run dev         # Starts Express + SQLite + Vite on port 3000
```
