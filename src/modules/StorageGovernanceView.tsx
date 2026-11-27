import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  Database,
  Download,
  FolderPlus,
  HardDrive,
  KeyRound,
  Lock,
  LogOut,
  RefreshCw,
  RotateCcw,
  Server,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { useRilEcosystem } from '../state/RilEcosystemContext';
import {
  ALL_IDB_STORES,
  IDB_NAME,
  IDB_VERSION,
  isFileSystemAccessSupported,
  scaffoldProjectFoldersInChosenDirectory,
  type FullBackupPackage,
  type IDBStoreName,
} from '../storage/idbStore';
import { downloadTextFile } from '../utils/export';

function formatBytes(bytes: number | null): string {
  if (bytes === null) return 'Not exposed by browser';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const StorageGovernanceView: React.FC = () => {
  const {
    migrationReport,
    storageEstimate,
    storeCounts,
    serverHealth,
    auditChainValid,
    localAuditRecords,
    aiExecutionLogs,
    authUser,
    syncStatus,
    serverError,
    pendingSyncOperations,
    retryPendingSync,
    serverQuota,
    serverAuditEntries,
    serverAuditVerification,
    serverBackups,
    lastMigrationResult,
    registerAccount,
    loginAccount,
    logoutAccount,
    refreshServerState,
    verifyServerAudit,
    createServerAuditCheckpoint,
    createServerBackup,
    restoreServerBackup,
    migrateIdbToServer,
    rollbackServerMigration,
    refreshStorageMetrics,
    requestPersistentStorage,
    exportFullBackupJson,
    exportEncryptedBackupJson,
    inspectBackupText,
    applyValidatedRestore,
    clearAppCachesOnly,
    selectiveClearStore,
  } = useRilEcosystem();

  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [encPassphrase, setEncPassphrase] = useState('');
  const [decryptPassphrase, setDecryptPassphrase] = useState('');
  const [pendingRestorePkg, setPendingRestorePkg] = useState<FullBackupPackage | null>(null);
  const [selectedClearStore, setSelectedClearStore] = useState<IDBStoreName>('captureInbox');

  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authDisplayName, setAuthDisplayName] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [dupStrategy, setDupStrategy] = useState<'skip-existing' | 'update-drafts-from-local'>(
    'skip-existing',
  );
  const [migBusy, setMigBusy] = useState(false);
  const [retryBusy, setRetryBusy] = useState(false);

  const fsSupported = isFileSystemAccessSupported();

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    try {
      const res =
        authMode === 'register'
          ? await registerAccount({
              email: authEmail,
              displayName: authDisplayName,
              password: authPassword,
            })
          : await loginAccount({ email: authEmail, password: authPassword });

      if (!res.ok) {
        setStatusMsg(res.error || 'Authentication failed.');
      } else {
        setAuthPassword('');
        setStatusMsg(
          authMode === 'register'
            ? 'Server account created and signed in cleanly. Session secured via HttpOnly cookie + CSRF guard.'
            : 'Signed in to RIL persistent SQLite backend cleanly.',
        );
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleRunMigration = async () => {
    setMigBusy(true);
    try {
      const res = await migrateIdbToServer(dupStrategy);
      if (!res.ok) {
        setStatusMsg(`Migration rejected: ${res.error}`);
      } else {
        setStatusMsg(
          `Verified migration batch ${res.batchId} complete (${res.summary?.projectsInserted ?? 0} projects inserted, ${res.summary?.projectsSkippedDuplicate ?? 0} duplicates skipped). Local IndexedDB data preserved untouched.`,
        );
      }
    } finally {
      setMigBusy(false);
    }
  };

  const handleScaffoldFolders = async () => {
    const readmeFiles = [
      { relativePath: '00_admin/README.md', content: '# 00_admin — Protocol Locks & Audit Logs\n' },
      { relativePath: '01_raw_searches/README.md', content: '# 01_raw_searches — Immutable Raw Exports\n' },
      { relativePath: '02_screening/README.md', content: '# 02_screening — Screening Decisions & Kappa\n' },
      { relativePath: '03_zotero_pdfs/.gitignore', content: '*.pdf\n' },
      { relativePath: '04_ai_outputs/README.md', content: '# 04_ai_outputs — AI Disclosure & Audit Logs\n' },
      { relativePath: '05_extraction/README.md', content: '# 05_extraction — Page-Anchored Matrices\n' },
      { relativePath: '06_r_scripts/README.md', content: '# 06_r_scripts — R Pipeline\n' },
      { relativePath: '07_outputs/README.md', content: '# 07_outputs — Verified Manuscript & Figures\n' },
    ];
    const res = await scaffoldProjectFoldersInChosenDirectory(readmeFiles);
    setStatusMsg(
      res.ok
        ? `Created 8-folder SLR research tree cleanly inside "${res.folderName}" (${res.writtenCount} files written).`
        : res.error || 'Folder scaffold cancelled.',
    );
  };

  const handleBackupUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = await inspectBackupText(text, decryptPassphrase || undefined);
    if (!res.ok || !res.preview) {
      setPendingRestorePkg(null);
      setStatusMsg(`Backup validation rejected: ${res.error}`);
    } else {
      setPendingRestorePkg(res.preview);
      setStatusMsg(
        `SHA-256 checksum & schema v${res.preview.schemaVersion} verified cleanly. Review summary below before confirming restore.`,
      );
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      {/* HEADER + QUOTA TELEMETRY */}
      <section className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <div className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
              Local IndexedDB ({IDB_NAME} · v{IDB_VERSION}) + Server SQLite (Schema v
              {serverHealth.sqlitePersistence?.schemaVersion ?? 1})
            </div>
            <h1 className="font-display mt-1 text-2xl font-bold text-[var(--text-primary)]">
              Storage Governance, Server Auth, Verified Migration &amp; Audit
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Guest Mode preserves all 28 IndexedDB object stores locally. When signed in, 6 core research stores sync with SQLite (projects, researchPlans, planVersions, gateDecisions, rawThoughts, seedSources), while the remaining 22 operational stores remain browser-local.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void refreshStorageMetrics()}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-semibold hover:border-[var(--accent-teal)]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Re-measure Quota</span>
            </button>
            <button
              type="button"
              onClick={() =>
                void requestPersistentStorage().then((r) =>
                  setStatusMsg(
                    r.supported
                      ? `Browser persistent storage ${r.granted ? 'granted' : 'not auto-granted by browser policy'}.`
                      : 'navigator.storage.persist() unavailable in this browser.',
                  ),
                )
              }
              className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent-teal)] px-3 py-2 text-xs font-bold text-white"
            >
              <HardDrive className="h-3.5 w-3.5" />
              <span>Request Persistent Storage</span>
            </button>
          </div>
        </div>

        {/* Measured Storage Metrics */}
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 text-xs">
            <div className="text-[11px] font-semibold uppercase text-[var(--text-muted)]">
              Measured Usage / Quota
            </div>
            <div className="font-mono-code mt-1 text-base font-bold text-[var(--text-primary)] tabular-nums">
              {formatBytes(storageEstimate.usageBytes)} / {formatBytes(storageEstimate.quotaBytes)}
            </div>
            <div className="text-[11px] text-[var(--text-secondary)]">
              {storageEstimate.percentUsed !== null
                ? `${storageEstimate.percentUsed}% used`
                : 'Measured when StorageManager exposed'}
            </div>
          </div>

          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 text-xs">
            <div className="text-[11px] font-semibold uppercase text-[var(--text-muted)]">
              Browser Persistence
            </div>
            <div className="font-mono-code mt-1 text-base font-bold text-[var(--text-primary)]">
              {storageEstimate.persisted === true
                ? 'PERSISTED'
                : storageEstimate.persisted === false
                ? 'BEST-EFFORT'
                : 'UNAVAILABLE'}
            </div>
            <div className="text-[11px] text-[var(--text-secondary)]">
              Export backups periodically for external safety
            </div>
          </div>

          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 text-xs">
            <div className="text-[11px] font-semibold uppercase text-[var(--text-muted)]">
              Local Audit Chain Integrity
            </div>
            <div
              className={`font-mono-code mt-1 text-base font-bold ${
                auditChainValid.valid
                  ? 'text-[var(--status-success)]'
                  : 'text-[var(--status-error)]'
              }`}
            >
              {auditChainValid.valid ? 'CHAIN INTACT' : 'TAMPER DETECTED'}
            </div>
            <div className="font-mono-code text-[11px] text-[var(--text-secondary)] tabular-nums">
              {auditChainValid.totalEntries} SHA-256 linked entries
            </div>
          </div>

          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 text-xs">
            <div className="text-[11px] font-semibold uppercase text-[var(--text-muted)]">
              Server Synchronization Mode
            </div>
            <div
              className={`font-mono-code mt-1 text-base font-bold ${
                syncStatus === 'authenticated-synced'
                  ? 'text-[var(--status-success)]'
                  : syncStatus === 'sync-error'
                  ? 'text-[var(--status-error)]'
                  : 'text-[var(--accent-amber-ink)]'
              }`}
            >
              {syncStatus === 'authenticated-synced'
                ? 'SQLITE SYNCED'
                : syncStatus === 'sync-error'
                ? 'SYNC ERROR'
                : 'GUEST · LOCAL ONLY'}
            </div>
            <div className="text-[11px] text-[var(--text-secondary)]">
              {serverHealth.sqlitePersistence?.connected
                ? `SQLite ${serverHealth.sqlitePersistence.walEnabled ? 'WAL' : 'ready'} · v${serverHealth.sqlitePersistence.schemaVersion}`
                : 'Sign in below to persist on server'}
            </div>
          </div>
        </div>

        {migrationReport ? (
          <div className="mt-3 rounded-lg border border-[var(--status-success)]/40 bg-[var(--status-success-soft)] px-3.5 py-2 text-xs text-[var(--status-success)]">
            Schema migrated cleanly from v{migrationReport.fromVersion} to v{migrationReport.toVersion} ·{' '}
            {migrationReport.preservedRecordCount} records preserved.
          </div>
        ) : null}

        {syncStatus === 'sync-error' || serverError ? (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--status-error)]/40 bg-[var(--status-error-soft)] px-3.5 py-2.5 text-xs text-[var(--status-error)]">
            <div>
              <strong>Server Synchronization Error:</strong>{' '}
              {serverError || 'Unable to reach persistent SQLite backend.'}{' '}
              {pendingSyncOperations.length > 0
                ? `(${pendingSyncOperations.length} pending change(s) preserved in queue; Guest IndexedDB untouched.)`
                : null}
            </div>
            <button
              type="button"
              disabled={retryBusy}
              onClick={() => {
                setRetryBusy(true);
                void retryPendingSync()
                  .then((r) =>
                    setStatusMsg(
                      r.ok
                        ? `Synchronized ${r.syncedCount} pending change(s) to server cleanly.`
                        : `Retry incomplete (${r.remainingCount} remaining): ${r.error}`,
                    ),
                  )
                  .finally(() => setRetryBusy(false));
              }}
              className="inline-flex items-center gap-1.5 rounded bg-[var(--status-error)] px-3 py-1 font-bold text-white disabled:opacity-50"
            >
              <RefreshCw className="h-3 w-3" />
              <span>{retryBusy ? 'Retrying...' : 'Retry Sync'}</span>
            </button>
          </div>
        ) : null}

        {statusMsg ? (
          <div className="mt-3 rounded-lg border border-[var(--accent-teal)]/40 bg-[var(--accent-teal-soft)] px-3.5 py-2.5 text-xs font-semibold text-[var(--text-primary)]">
            {statusMsg}
          </div>
        ) : null}
      </section>

      {/* SERVER AUTHENTICATION, RBAC & EXPLICIT INDEXEDDB -> SQLITE MIGRATION */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
              <KeyRound className="h-4 w-4 text-[var(--accent-teal)]" />
              <span>Researcher Account, Session &amp; RBAC</span>
            </h2>
            {authUser ? (
              <span className="font-mono-code rounded border border-[var(--accent-teal)]/40 bg-[var(--accent-teal-soft)] px-2 py-0.5 text-[10px] font-bold uppercase text-[var(--accent-teal)]">
                Role: {authUser.role}
              </span>
            ) : (
              <span className="font-mono-code text-[10px] font-bold uppercase text-[var(--accent-amber-ink)]">
                Guest Mode
              </span>
            )}
          </div>

          {authUser ? (
            <div className="mt-3 space-y-3">
              <div className="rounded-lg border border-[var(--status-success)]/40 bg-[var(--status-success-soft)] p-3">
                <div className="font-bold text-[var(--status-success)]">
                  Authenticated as {authUser.displayName} ({authUser.email})
                </div>
                <div className="font-mono-code mt-1 text-[11px] text-[var(--text-primary)]">
                  Server AI Quota: {serverQuota?.dailyCallsUsed ?? 0} /{' '}
                  {serverQuota?.dailyCallLimit ?? 25} calls today · Session guarded by HttpOnly cookie + CSRF token
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void refreshServerState()}
                  className="inline-flex items-center gap-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 font-semibold hover:border-[var(--accent-teal)]"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Sync Server State</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void logoutAccount().then(() =>
                      setStatusMsg('Signed out cleanly and returned to Guest Local Mode.'),
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded border border-[var(--status-error)]/40 bg-[var(--status-error-soft)] px-3 py-1.5 font-bold text-[var(--status-error)]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={(e) => void handleAuthSubmit(e)} className="mt-3 space-y-2.5">
              <p className="text-[var(--text-secondary)]">
                Guest Mode keeps everything locally inside IndexedDB. Sign in or register to enable SQLite persistence, owned projects, server-side AI quotas, and signed audit checkpoints. The first registered account initializes as admin.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setAuthMode('login')}
                  className={`rounded px-2.5 py-1 font-bold ${
                    authMode === 'login'
                      ? 'bg-[var(--accent-teal)] text-white'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg-canvas)]'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMode('register')}
                  className={`rounded px-2.5 py-1 font-bold ${
                    authMode === 'register'
                      ? 'bg-[var(--accent-teal)] text-white'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg-canvas)]'
                  }`}
                >
                  Create Account
                </button>
              </div>

              {authMode === 'register' ? (
                <input
                  type="text"
                  required
                  value={authDisplayName}
                  onChange={(e) => setAuthDisplayName(e.target.value)}
                  placeholder="Display name (e.g., Dr. A. Rahman)"
                  className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5"
                />
              ) : null}
              <input
                type="email"
                required
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="Researcher email"
                className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5"
              />
              <input
                type="password"
                required
                minLength={authMode === 'register' ? 8 : 1}
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                placeholder={
                  authMode === 'register' ? 'Password (min 8 chars, scrypt hashed)' : 'Password'
                }
                className="w-full rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5"
              />
              <button
                type="submit"
                disabled={authBusy}
                className="rounded bg-[var(--accent-teal)] px-3.5 py-1.5 font-bold text-white disabled:opacity-50"
              >
                {authBusy
                  ? 'Authenticating...'
                  : authMode === 'register'
                  ? 'Register & Start Authenticated Session'
                  : 'Sign In to Server Backend'}
              </button>
            </form>
          )}
        </section>

        {/* Explicit IndexedDB -> SQLite Verified Migration */}
        <section className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-xs">
          <h2 className="font-display flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
            <ArrowRightLeft className="h-4 w-4 text-[var(--accent-teal)]" />
            <span>Explicit IndexedDB → Server SQLite Migration</span>
          </h2>
          <p className="mt-1 text-[var(--text-secondary)]">
            Verifies the canonical SHA-256 digest of the 6 core research stores (projects, researchPlans, planVersions, gateDecisions, rawThoughts, seedSources), detects duplicate IDs and version conflicts, snapshots overwritten drafts for atomic rollback, and leaves all 28 local IndexedDB stores untouched. The other 22 operational stores remain local-only.
          </p>

          <div className="font-mono-code mt-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-[11px] text-[var(--text-primary)]">
            Local IndexedDB Ready: {storeCounts.projects ?? 0} projects ·{' '}
            {storeCounts.rawThoughts ?? 0} thoughts · {storeCounts.seedSources ?? 0} seeds ·{' '}
            {storeCounts.planVersions ?? 0} locked snapshots · {storeCounts.gateDecisions ?? 0} gates
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <select
              value={dupStrategy}
              onChange={(e) =>
                setDupStrategy(
                  e.target.value as 'skip-existing' | 'update-drafts-from-local',
                )
              }
              aria-label="Duplicate conflict handling strategy"
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 font-semibold"
            >
              <option value="skip-existing">
                skip-existing: Skip existing server projects &amp; drafts
              </option>
              <option value="update-drafts-from-local">
                update-drafts-from-local: Update server drafts from local IndexedDB
              </option>
            </select>
            <button
              type="button"
              disabled={!authUser || migBusy}
              onClick={() => void handleRunMigration()}
              className="inline-flex items-center gap-1.5 rounded bg-[var(--accent-teal)] px-3.5 py-1.5 font-bold text-white disabled:opacity-45"
            >
              <ArrowRightLeft className="h-3.5 w-3.5" />
              <span>{migBusy ? 'Migrating...' : 'Verify & Migrate to SQLite'}</span>
            </button>
          </div>

          {lastMigrationResult?.ok && lastMigrationResult.summary ? (
            <div className="mt-3 rounded-lg border border-[var(--status-success)]/40 bg-[var(--status-success-soft)] p-3">
              <div className="font-bold text-[var(--status-success)]">
                Migration Batch {lastMigrationResult.batchId} Verified (Local IndexedDB Preserved)
              </div>
              <div className="font-mono-code mt-1 text-[11px] text-[var(--text-primary)]">
                Inserted: {lastMigrationResult.summary.projectsInserted} projects,{' '}
                {lastMigrationResult.summary.plansImported} plans,{' '}
                {lastMigrationResult.summary.lockedVersionsImported} locked snapshots,{' '}
                {lastMigrationResult.summary.thoughtsImported} thoughts,{' '}
                {lastMigrationResult.summary.seedsImported} seeds · Updated from local:{' '}
                {lastMigrationResult.summary.projectsUpdatedFromLocal ?? 0} projects /{' '}
                {lastMigrationResult.summary.plansUpdatedFromLocal ?? 0} drafts · Skipped duplicates:{' '}
                {lastMigrationResult.summary.projectsSkippedDuplicate} · Version conflicts:{' '}
                {lastMigrationResult.summary.versionConflictsDetected.length}
              </div>
              {lastMigrationResult.batchId ? (
                <button
                  type="button"
                  onClick={() =>
                    void rollbackServerMigration(lastMigrationResult.batchId!).then((r) =>
                      setStatusMsg(
                        r.ok
                          ? `Rolled back batch ${lastMigrationResult.batchId} cleanly.`
                          : `Rollback failed: ${r.error}`,
                      ),
                    )
                  }
                  className="mt-2 inline-flex items-center gap-1 rounded border border-[var(--status-error)]/40 bg-[var(--bg-surface)] px-2.5 py-1 font-bold text-[var(--status-error)]"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Rollback Migration Batch</span>
                </button>
              ) : null}
            </div>
          ) : null}
        </section>
      </div>

      {/* SERVER SQLITE BACKUP/RESTORE & HASH-CHAINED SERVER AUDIT */}
      {authUser ? (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
                <Server className="h-4 w-4 text-[var(--accent-teal)]" />
                <span>Server Hash-Chained Audit &amp; Checkpoints</span>
              </h2>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => void verifyServerAudit()}
                  className="rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 font-semibold hover:border-[var(--accent-teal)]"
                >
                  Verify Chain
                </button>
                {authUser.role === 'admin' || authUser.role === 'reviewer' ? (
                  <button
                    type="button"
                    onClick={() =>
                      void createServerAuditCheckpoint().then((r) =>
                        setStatusMsg(
                          r.ok
                            ? 'Signed server audit checkpoint created cleanly.'
                            : `Checkpoint blocked: ${r.error}`,
                        ),
                      )
                    }
                    className="rounded bg-[var(--bg-nav)] px-2.5 py-1 font-bold text-white"
                  >
                    Sign Checkpoint
                  </button>
                ) : null}
              </div>
            </div>

            {serverAuditVerification ? (
              <div className="mt-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                <div
                  className={`font-mono-code font-bold ${
                    serverAuditVerification.valid
                      ? 'text-[var(--status-success)]'
                      : 'text-[var(--status-error)]'
                  }`}
                >
                  {serverAuditVerification.valid
                    ? `CHAIN VERIFIED · ${serverAuditVerification.totalEntries} entries · ${serverAuditVerification.checkpointsVerified}/${serverAuditVerification.checkpointsTotal} signed checkpoints valid`
                    : serverAuditVerification.brokenAtSeq !== null
                    ? `TAMPER DETECTED AT SEQ #${serverAuditVerification.brokenAtSeq}${serverAuditVerification.failureReason ? ` · ${serverAuditVerification.failureReason}` : ''}`
                    : `AUDIT VERIFICATION FAILED · ${serverAuditVerification.failureReason || 'Checkpoint or signing key verification error'}`}
                </div>
                <div className="mt-1.5 text-[11px] text-[var(--text-secondary)]">
                  <strong>Limitation disclosure:</strong> {serverAuditVerification.limitations[0]}{' '}
                  {serverAuditVerification.limitations[2]}
                </div>
              </div>
            ) : null}

            <div className="mt-3 max-h-48 space-y-1.5 overflow-y-auto">
              {serverAuditEntries.slice(0, 12).map((entry) => (
                <div
                  key={entry.id}
                  className="rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2"
                >
                  <div className="font-mono-code flex justify-between text-[10px] font-bold text-[var(--accent-teal)]">
                    <span>
                      #{entry.seq} · {entry.cycle} · {entry.action}
                    </span>
                    <span>{new Date(entry.timestamp).toLocaleTimeString()}</span>
                  </div>
                  <div className="truncate text-[11px] text-[var(--text-primary)]">
                    {entry.target_type}: {entry.target_id}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
                <Database className="h-4 w-4 text-[var(--accent-teal)]" />
                <span>Server SQLite Backup &amp; Verified Restore</span>
              </h2>
              {authUser.role === 'admin' ? (
                <button
                  type="button"
                  onClick={() =>
                    void createServerBackup().then((r) =>
                      setStatusMsg(
                        r.ok
                          ? `Created verified SQLite backup ${r.backup?.fileName} (PRAGMA integrity_check: ${r.backup?.integrityCheck}).`
                          : `Backup error: ${r.error}`,
                      ),
                    )
                  }
                  className="rounded bg-[var(--accent-teal)] px-3 py-1.5 font-bold text-white"
                >
                  Create SQLite Backup
                </button>
              ) : (
                <span className="font-mono-code text-[10px] text-[var(--text-muted)]">
                  Admin role required
                </span>
              )}
            </div>

            <div className="mt-3 max-h-56 space-y-2 overflow-y-auto">
              {authUser.role !== 'admin' ? (
                <p className="text-[var(--text-secondary)]">
                  Only an admin account can create or restore server-wide SQLite backups.
                </p>
              ) : serverBackups.length === 0 ? (
                <p className="text-[var(--text-muted)]">
                  No server SQLite backups created yet. Click &ldquo;Create SQLite Backup&rdquo; to generate a SHA-256 verified snapshot.
                </p>
              ) : (
                serverBackups.map((b) => (
                  <div
                    key={b.backupId}
                    className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-mono-code truncate font-bold text-[var(--text-primary)]">
                        {b.fileName}
                      </div>
                      <div className="font-mono-code text-[10px] text-[var(--text-muted)]">
                        sha256:{b.sha256.slice(0, 12)}… · {formatBytes(b.sizeBytes)} · check:{' '}
                        {b.integrityCheck}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        void restoreServerBackup(b.fileName, b.sha256).then((r) =>
                          setStatusMsg(
                            r.ok
                              ? `Restored SQLite database from ${b.fileName} and verified integrity cleanly.`
                              : `Restore failed: ${r.error}`,
                          ),
                        )
                      }
                      className="rounded border border-[var(--accent-teal)] px-2.5 py-1 font-bold text-[var(--accent-teal)] hover:bg-[var(--accent-teal-soft)]"
                    >
                      Restore
                    </button>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      ) : null}

      {/* BACKUPS + CACHE ISOLATION + FOLDER SCAFFOLD */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* JSON + Encrypted Backup & Restore */}
        <section className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-xs">
          <h2 className="font-display flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
            <Lock className="h-4 w-4 text-[var(--accent-teal)]" />
            <span>Validated JSON &amp; PBKDF2/AES-GCM Encrypted Backups</span>
          </h2>
          <p className="mt-1 text-[var(--text-secondary)]">
            Exports include SHA-256 verification metadata and automatically omit Class 3 institutional datasets and Class 4 secrets.
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                void exportFullBackupJson().then((b) => {
                  downloadTextFile(b.filename, b.content, 'application/json');
                  setStatusMsg(`Exported SHA-256 verified JSON backup (${b.sha256.slice(0, 12)}...).`);
                })
              }
              className="inline-flex items-center gap-1.5 rounded bg-[var(--accent-teal)] px-3.5 py-2 font-bold text-white"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export Validated JSON Backup</span>
            </button>
          </div>

          <div className="mt-3 flex flex-wrap gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
            <input
              type="password"
              value={encPassphrase}
              onChange={(e) => setEncPassphrase(e.target.value)}
              placeholder="Passphrase (min 8 chars) for AES-GCM-256"
              className="flex-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5"
            />
            <button
              type="button"
              onClick={() => {
                if (encPassphrase.length < 8) {
                  setStatusMsg('Use a passphrase of at least 8 characters to encrypt.');
                  return;
                }
                void exportEncryptedBackupJson(encPassphrase).then((b) => {
                  downloadTextFile(b.filename, b.content, 'application/json');
                  setStatusMsg(`Exported PBKDF2 + AES-GCM encrypted backup: ${b.filename}`);
                });
              }}
              className="rounded bg-[var(--bg-nav)] px-3 py-1.5 font-bold text-white"
            >
              Export Encrypted (.rilenc.json)
            </button>
          </div>

          <div className="mt-4 space-y-2 border-t border-[var(--border-subtle)] pt-3">
            <div className="font-bold text-[var(--text-primary)]">
              Inspect &amp; Restore Validated Backup
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                type="password"
                value={decryptPassphrase}
                onChange={(e) => setDecryptPassphrase(e.target.value)}
                placeholder="Passphrase (only if .rilenc.json encrypted)"
                className="flex-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5"
              />
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-[var(--accent-teal)] px-3 py-1.5 font-bold text-[var(--accent-teal)]">
                <Upload className="h-3.5 w-3.5" />
                <span>Select Backup File</span>
                <input
                  type="file"
                  accept=".json,.rilenc.json"
                  onChange={(e) => void handleBackupUpload(e)}
                  className="hidden"
                />
              </label>
            </div>

            {pendingRestorePkg ? (
              <div className="rounded-lg border border-[var(--status-success)]/40 bg-[var(--status-success-soft)] p-3">
                <div className="font-bold text-[var(--status-success)]">
                  Verified Package Ready · Schema v{pendingRestorePkg.schemaVersion}
                </div>
                <div className="font-mono-code mt-1 text-[11px] text-[var(--text-primary)]">
                  Exported: {pendingRestorePkg.exportedAt} · Projects:{' '}
                  {pendingRestorePkg.recordCounts.projects ?? 0} · Seeds:{' '}
                  {pendingRestorePkg.recordCounts.seedSources ?? 0}
                </div>
                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      void applyValidatedRestore(pendingRestorePkg).then(() => {
                        setPendingRestorePkg(null);
                        setStatusMsg('Backup restored across IndexedDB & Workspace cleanly.');
                      })
                    }
                    className="rounded bg-[var(--status-success)] px-3 py-1.5 font-bold text-white"
                  >
                    Confirm &amp; Restore Workspace
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingRestorePkg(null)}
                    className="rounded border border-[var(--border-subtle)] px-2.5 py-1.5 font-semibold"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </section>

        {/* Cache Separation + Folder Scaffold + Selective Delete */}
        <section className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-xs">
          <h2 className="font-display flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
            <ShieldCheck className="h-4 w-4 text-[var(--accent-teal)]" />
            <span>Cache Isolation, Local Folders &amp; Selective Recovery</span>
          </h2>

          <div className="mt-3 space-y-3">
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <div className="font-bold text-[var(--text-primary)]">
                Clear Application Caches Only (Zero Research Data Loss)
              </div>
              <p className="mt-0.5 text-[var(--text-secondary)]">
                Deletes Workbox shell &amp; manual HTTP caches while leaving all 28 IndexedDB research stores completely untouched.
              </p>
              <button
                type="button"
                onClick={() =>
                  void clearAppCachesOnly().then((res) =>
                    setStatusMsg(
                      `Cleared ${res.clearedCacheNames.length} cache buckets. IndexedDB preserved: ${res.indexedDbUntouched}.`,
                    ),
                  )
                }
                className="mt-2 rounded border border-[var(--accent-teal)] px-3 py-1.5 font-bold text-[var(--accent-teal)] hover:bg-[var(--accent-teal-soft)]"
              >
                Clear App &amp; Manual Cache Only
              </button>
            </div>

            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
              <div className="font-bold text-[var(--text-primary)]">
                Scaffold 8-Folder SLR Tree on Local Disk
              </div>
              <p className="mt-0.5 text-[var(--text-secondary)]">
                {fsSupported
                  ? 'File System Access API detected. Choose a local directory to write 00_admin/ through 07_outputs/.'
                  : 'File System Access API not available in this browser; download script bundle in Research Planner instead.'}
              </p>
              <button
                type="button"
                disabled={!fsSupported}
                onClick={() => void handleScaffoldFolders()}
                className="mt-2 inline-flex items-center gap-1.5 rounded bg-[var(--bg-nav)] px-3 py-1.5 font-bold text-white disabled:opacity-45"
              >
                <FolderPlus className="h-3.5 w-3.5" />
                <span>Create 00_admin–07_outputs in Folder</span>
              </button>
            </div>

            <div className="rounded-lg border border-[var(--status-error)]/30 bg-[var(--status-error-soft)]/50 p-3.5">
              <div className="flex items-center gap-1.5 font-bold text-[var(--status-error)]">
                <AlertTriangle className="h-3.5 w-3.5" />
                <span>Selective Store Deletion</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                <select
                  value={selectedClearStore}
                  onChange={(e) => setSelectedClearStore(e.target.value as IDBStoreName)}
                  aria-label="Select IndexedDB store to clear"
                  className="flex-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5"
                >
                  {ALL_IDB_STORES.map((s) => (
                    <option key={s} value={s}>
                      {s} ({storeCounts[s] ?? 0} records)
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() =>
                    void selectiveClearStore(selectedClearStore).then(() =>
                      setStatusMsg(`Cleared store "${selectedClearStore}" cleanly.`),
                    )
                  }
                  className="inline-flex items-center gap-1 rounded bg-[var(--status-error)] px-3 py-1.5 font-bold text-white"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Clear Store</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* ALL 28 INDEXEDDB STORES INVENTORY */}
      <section className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <h2 className="font-display flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
          <Database className="h-4 w-4 text-[var(--accent-teal)]" />
          <span>IndexedDB Object Store Inventory ({ALL_IDB_STORES.length} Stores)</span>
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
          {ALL_IDB_STORES.map((store) => (
            <div
              key={store}
              className="rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 text-xs"
            >
              <div className="font-mono-code truncate text-[11px] font-semibold text-[var(--text-primary)]">
                {store}
              </div>
              <div className="font-mono-code text-sm font-bold text-[var(--accent-teal)] tabular-nums">
                {storeCounts[store] ?? 0}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* AI EXECUTION LOGS & LOCAL HASH-CHAINED AUDIT */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-xs">
          <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
            Consent-Gated AI Execution Log ({aiExecutionLogs.length})
          </h2>
          <div className="mt-3 max-h-56 space-y-1.5 overflow-y-auto">
            {aiExecutionLogs.length === 0 ? (
              <p className="text-[var(--text-muted)]">No AI calls executed yet.</p>
            ) : (
              aiExecutionLogs.map((l) => (
                <div
                  key={l.id}
                  className="rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5"
                >
                  <div className="font-mono-code flex justify-between text-[10px] font-bold text-[var(--accent-teal)]">
                    <span>
                      Class {l.taskClass} · {l.modelId} · {l.status}
                    </span>
                    <span>{new Date(l.timestamp).toLocaleString()}</span>
                  </div>
                  <div className="mt-1 truncate text-[var(--text-primary)]">{l.promptExcerpt}</div>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-xs">
          <h2 className="font-display flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
            <CheckCircle2 className="h-4 w-4 text-[var(--status-success)]" />
            <span>Hash-Chained Local Audit Log ({localAuditRecords.length})</span>
          </h2>
          <div className="mt-3 max-h-56 space-y-1.5 overflow-y-auto">
            {localAuditRecords.slice(0, 20).map((a) => (
              <div
                key={a.id}
                className="rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5"
              >
                <div className="font-mono-code flex justify-between text-[10px] font-bold text-[var(--accent-teal)]">
                  <span>
                    {a.cycle} · {a.action}
                  </span>
                  <span>{new Date(a.timestamp).toLocaleTimeString()}</span>
                </div>
                <div className="mt-0.5 text-[var(--text-primary)]">{a.target}</div>
                <div className="font-mono-code truncate text-[10px] text-[var(--text-muted)]">
                  hash:{a.recordHash.slice(0, 14)}… ← prev:{a.previousHash.slice(0, 10)}…
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
