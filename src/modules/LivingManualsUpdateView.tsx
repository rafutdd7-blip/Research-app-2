import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpenCheck,
  CheckCircle2,
  Cpu,
  Download,
  History,
  Lock,
  RefreshCw,
  RotateCcw,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  Upload,
} from 'lucide-react';
import { Tabs } from '../components/common/Tabs';
import { APP_VERSION } from '../data/livingManuals';
import { useRilEcosystem } from '../state/RilEcosystemContext';
import { downloadTextFile } from '../utils/export';
import { buildLocalToolProbeScript } from '../utils/interoperability';
import { checkBackgroundSyncSupport } from '../utils/selfUpdate';

export const LivingManualsUpdateView: React.FC = () => {
  const {
    livingManuals,
    updateSettings,
    patchUpdateSettings,
    updateHistory,
    stagedUpdate,
    protocolImpactNotices,
    checkCentralManifest,
    stageUpdateFromManifest,
    applyManualUpdateFromManifest,
    rollbackManualToVersion,
    localToolChecks,
    importLocalToolProbeJson,
    testZoteroConnection,
  } = useRilEcosystem();

  const [activeTab, setActiveTab] = useState('manuals');
  const [selectedManualId, setSelectedManualId] = useState(livingManuals[0]?.id || 'user-manual');
  const [compareVersion, setCompareVersion] = useState<string>('');
  const [manifestMsg, setManifestMsg] = useState<string | null>(null);
  const [probeMsg, setProbeMsg] = useState<string | null>(null);
  const [probePaste, setProbePaste] = useState('');

  const bgSupport = checkBackgroundSyncSupport();
  const activeManual =
    livingManuals.find((m) => m.id === selectedManualId) || livingManuals[0];
  const currentVersionSnap =
    activeManual?.versions.find((v) => v.version === activeManual.activeVersion) ||
    activeManual?.versions[0];
  const olderVersionSnap = activeManual?.versions.find((v) => v.version === compareVersion) || null;

  const handleCheckAndStage = async (simulateTamper = false) => {
    const res = await checkCentralManifest();
    if (!res.manifest) {
      setManifestMsg(`Manifest check failed cleanly: ${res.error}`);
      return;
    }
    const staged = await stageUpdateFromManifest(res.manifest, simulateTamper);
    if (staged.status === 'checksum-failed') {
      setManifestMsg(
        `Integrity guard triggered: ${staged.errorMessage} Current v${APP_VERSION} remains untouched.`,
      );
    } else {
      setManifestMsg(
        `Verified v${staged.manifest.appVersion} staged in isolated cache cleanly with pre-update backup.`,
      );
    }
  };

  return (
    <div className="space-y-6">
      <section className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
              Post-Installation Self-Update &amp; 6 Independently Versioned Living Manuals
            </div>
            <h1 className="font-display mt-1 text-2xl font-bold text-[var(--text-primary)]">
              Living Manuals, Staged PWA Updates &amp; Local Device Manager
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              App v{APP_VERSION} · Channel:{' '}
              <strong className="uppercase">{updateSettings.updateChannel}</strong> ·{' '}
              {bgSupport.capabilitySummary}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleCheckAndStage(false)}
            className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent-teal)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--accent-teal-hover)]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Check Manifest &amp; Verify Integrity</span>
          </button>
        </div>

        {manifestMsg ? (
          <div className="mt-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs font-medium text-[var(--text-primary)]">
            {manifestMsg}
          </div>
        ) : null}

        {protocolImpactNotices.length > 0 ? (
          <div className="mt-4 rounded-lg border border-[var(--accent-amber)]/50 bg-[var(--accent-amber-soft)] p-3.5 text-xs text-[var(--accent-amber-ink)]">
            <div className="flex items-center gap-1.5 font-bold">
              <ShieldAlert className="h-4 w-4" />
              <span>
                RND-004 Client-Side Protocol Impact Notice ({protocolImpactNotices.length})
              </span>
            </div>
            {protocolImpactNotices.map((n, i) => (
              <div key={i} className="mt-1">
                <strong>{n.projectTitle}:</strong> Pinned to {n.manualId} v{n.pinnedVersion}, while
                stream is now v{n.availableVersion}. Locked study remains protected unless you
                explicitly amend it.
              </div>
            ))}
          </div>
        ) : null}
      </section>

      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: 'manuals', label: `Living Manuals (${livingManuals.length})` },
          { id: 'updates', label: `App Updates & Rollback (${updateHistory.length})` },
          { id: 'settings', label: '11 Update Settings Controls' },
          { id: 'localtools', label: `Local Device Manager (${localToolChecks.length})` },
        ]}
      />

      {/* TAB 1: 6 LIVING MANUAL STREAMS */}
      {activeTab === 'manuals' && activeManual && currentVersionSnap ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <aside className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 lg:col-span-4">
            <h2 className="font-display mb-3 text-sm font-bold uppercase tracking-wider text-[var(--text-primary)]">
              6 Independent Manual Streams
            </h2>
            <div className="space-y-1.5">
              {livingManuals.map((m) => {
                const active = m.id === activeManual.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setSelectedManualId(m.id);
                      setCompareVersion('');
                    }}
                    className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-xs ${
                      active
                        ? 'bg-[var(--accent-teal)] text-white font-bold'
                        : 'border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:border-[var(--accent-teal)]'
                    }`}
                  >
                    <span className="truncate">{m.title}</span>
                    <span className="font-mono-code text-[11px]">v{m.activeVersion}</span>
                  </button>
                );
              })}
            </div>
          </aside>

          <section className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 lg:col-span-8">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
              <div>
                <div className="font-mono-code text-[11px] font-bold uppercase text-[var(--accent-teal)]">
                  Active Snapshot v{activeManual.activeVersion} · {currentVersionSnap.approvalStatus}
                </div>
                <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                  {activeManual.title}
                </h2>
                <div className="font-mono-code mt-1 text-[11px] text-[var(--text-muted)]">
                  Published: {currentVersionSnap.publishedAt} · {currentVersionSnap.compatibilityNote}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void applyManualUpdateFromManifest(activeManual.id)}
                  className="inline-flex items-center gap-1 rounded bg-[var(--accent-teal)] px-3 py-1.5 text-xs font-bold text-white"
                >
                  <BookOpenCheck className="h-3.5 w-3.5" />
                  <span>Sync Latest Approved</span>
                </button>
                {activeManual.versions.length > 1 ? (
                  <select
                    value={compareVersion}
                    onChange={(e) => setCompareVersion(e.target.value)}
                    aria-label="Compare or rollback to historical version"
                    className="rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs font-semibold"
                  >
                    <option value="">Retained Versions ({activeManual.versions.length})...</option>
                    {activeManual.versions.map((v) => (
                      <option key={v.version} value={v.version}>
                        v{v.version} ({v.publishedAt})
                      </option>
                    ))}
                  </select>
                ) : null}
              </div>
            </div>

            <div className="mt-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 text-xs">
              <strong className="text-[var(--text-primary)]">Changelog:</strong>{' '}
              <span className="text-[var(--text-secondary)]">{currentVersionSnap.changelog}</span>
              {currentVersionSnap.deprecatedInstructions.length > 0 ? (
                <div className="mt-2 text-[var(--status-warning)]">
                  <strong>Deprecated:</strong>{' '}
                  {currentVersionSnap.deprecatedInstructions.join(' | ')}
                </div>
              ) : null}
            </div>

            {olderVersionSnap && olderVersionSnap.version !== activeManual.activeVersion ? (
              <div className="mt-4 rounded-lg border border-[var(--accent-amber)]/45 bg-[var(--accent-amber-soft)] p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong className="text-[var(--accent-amber-ink)]">
                    Historical Snapshot Comparison: v{olderVersionSnap.version} (Published{' '}
                    {olderVersionSnap.publishedAt})
                  </strong>
                  <button
                    type="button"
                    onClick={() =>
                      void rollbackManualToVersion(activeManual.id, olderVersionSnap.version)
                    }
                    className="inline-flex items-center gap-1 rounded bg-[var(--bg-nav)] px-2.5 py-1 text-[11px] font-bold text-white"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Pin / Rollback to v{olderVersionSnap.version}</span>
                  </button>
                </div>
                <p className="mt-1 text-[var(--text-primary)]">{olderVersionSnap.changelog}</p>
              </div>
            ) : null}

            <div className="mt-5 space-y-4">
              {currentVersionSnap.sections.map((sec) => (
                <article
                  key={sec.id}
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 p-4"
                >
                  <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                    {sec.heading}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {sec.body}
                  </p>
                </article>
              ))}
            </div>
          </section>
        </div>
      ) : null}

      {/* TAB 2: STAGED PWA UPDATES & RECOVERY */}
      {activeTab === 'updates' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 lg:col-span-6">
            <h2 className="font-display flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
              <ShieldCheck className="h-4 w-4 text-[var(--accent-teal)]" />
              <span>SHA-256 Staged Update Verification &amp; Recovery</span>
            </h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Verify how RIL protects workspace records: updates are hashed, backed up, and isolated before activation. Test corrupted-checksum rejection safely below.
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void handleCheckAndStage(false)}
                className="inline-flex items-center gap-1.5 rounded bg-[var(--accent-teal)] px-3.5 py-2 text-xs font-bold text-white"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Stage Valid SHA-256 Package</span>
              </button>
              <button
                type="button"
                onClick={() => void handleCheckAndStage(true)}
                className="inline-flex items-center gap-1.5 rounded border border-[var(--status-error)]/50 bg-[var(--status-error-soft)] px-3.5 py-2 text-xs font-bold text-[var(--status-error)]"
              >
                <AlertTriangle className="h-3.5 w-3.5" />
                <span>Verify Corrupted Checksum Rejection</span>
              </button>
            </div>

            {stagedUpdate ? (
              <div className="mt-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-xs">
                <div className="font-mono-code font-bold text-[var(--accent-teal)]">
                  Staged Status: {stagedUpdate.status.toUpperCase()}
                </div>
                <div className="mt-1 text-[var(--text-primary)]">
                  Target: v{stagedUpdate.manifest.appVersion} · Backup Created:{' '}
                  {stagedUpdate.workspaceBackupCreated ? 'Yes' : 'No'} · SHA-256 Verified:{' '}
                  {stagedUpdate.checksumVerified ? 'Yes' : 'Rejected'}
                </div>
                {stagedUpdate.errorMessage ? (
                  <div className="mt-1 font-semibold text-[var(--status-error)]">
                    {stagedUpdate.errorMessage}
                  </div>
                ) : null}
              </div>
            ) : null}
          </section>

          <section className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 lg:col-span-6">
            <h2 className="font-display flex items-center gap-2 text-base font-bold text-[var(--text-primary)]">
              <History className="h-4 w-4 text-[var(--accent-amber)]" />
              <span>Update &amp; Rollback History</span>
            </h2>
            <div className="mt-3 max-h-72 space-y-2 overflow-y-auto text-xs">
              {updateHistory.length === 0 ? (
                <p className="text-[var(--text-muted)]">No update events logged yet.</p>
              ) : (
                updateHistory.map((h) => (
                  <div
                    key={h.id}
                    className="rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2.5"
                  >
                    <div className="flex items-center justify-between font-mono-code text-[10px] font-bold">
                      <span className="text-[var(--accent-teal)]">
                        {h.target} · v{h.detectedVersion} · {h.outcome.toUpperCase()}
                      </span>
                      <span className="text-[var(--text-muted)]">
                        {new Date(h.checkedAt).toLocaleString()}
                      </span>
                    </div>
                    <div className="mt-1 text-[var(--text-primary)]">{h.details}</div>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      ) : null}

      {/* TAB 3: ALL 11 UPDATE SETTINGS CONTROLS */}
      {activeTab === 'settings' ? (
        <section className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
          <h2 className="font-display flex items-center gap-2 text-lg font-bold text-[var(--text-primary)]">
            <Settings2 className="h-4 w-4 text-[var(--accent-teal)]" />
            <span>11 Researcher-Controlled Update &amp; Autonomy Governance Settings</span>
          </h2>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {(
              [
                ['enableAppAutoUpdate', '1. Automatic Application Update Checks'],
                ['enableManualAutoUpdate', '2. Independent Living Manual Updates'],
                ['enableScheduledDiscovery', '3. Research Intelligence Radar Discovery'],
                ['allowBackgroundChecksWhereSupported', '4. Background Checks (Where Browser Permits)'],
                ['autoDownloadApprovedStable', '5. Auto-Download Approved Stable Artifacts'],
                ['applyOnSafeRestart', '6. Stage & Apply Only on Safe Restart'],
                ['requireMajorVersionConfirmation', '7. Require Major Version Upgrade Confirmation'],
                ['requireLocalSoftwareApproval', '8. Require Explicit Approval for Local Tools (R/Git/Quarto)'],
                ['aiOfflineDisabled', '9. Instant AI Offline / Disable Guard'],
                ['enableAutonomousLoop', '10. Arm Stepped Autonomous R&D Queue'],
              ] as const
            ).map(([key, label]) => (
              <label
                key={key}
                className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3 text-xs font-semibold text-[var(--text-primary)]"
              >
                <span>{label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(updateSettings[key])}
                  onChange={(e) => void patchUpdateSettings({ [key]: e.target.checked })}
                  className="h-4 w-4 accent-[var(--accent-teal)]"
                />
              </label>
            ))}

            <label className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3 text-xs font-semibold text-[var(--text-primary)]">
              <span>11. Release Channel Selection</span>
              <select
                value={updateSettings.updateChannel}
                onChange={(e) =>
                  void patchUpdateSettings({
                    updateChannel: e.target.value as 'stable' | 'beta',
                  })
                }
                className="rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-bold"
              >
                <option value="stable">Stable (Recommended)</option>
                <option value="beta">Beta / RC</option>
              </select>
            </label>
          </div>
        </section>
      ) : null}

      {/* TAB 4: LOCAL DEVICE MANAGER */}
      {activeTab === 'localtools' ? (
        <section className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
            <div>
              <h2 className="font-display flex items-center gap-2 text-lg font-bold text-[var(--text-primary)]">
                <Cpu className="h-4 w-4 text-[var(--accent-teal)]" />
                <span>Browser-Honest Local Environment &amp; Device Manager</span>
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Browser PWAs cannot silently execute shell commands on your OS. Download &amp; inspect `check_ril_env.sh`, run it explicitly if desired, and import its JSON summary below.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  downloadTextFile('check_ril_env.sh', buildLocalToolProbeScript())
                }
                className="inline-flex items-center gap-1.5 rounded bg-[var(--bg-nav)] px-3 py-2 text-xs font-bold text-white"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download Diagnostic Probe (.sh)</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  void testZoteroConnection().then((r) => setProbeMsg(r.message))
                }
                className="inline-flex items-center gap-1.5 rounded border border-[var(--accent-teal)] px-3 py-2 text-xs font-bold text-[var(--accent-teal)]"
              >
                <Terminal className="h-3.5 w-3.5" />
                <span>Probe Zotero Local API</span>
              </button>
            </div>
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {localToolChecks.map((t) => (
              <div
                key={t.id}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 text-xs"
              >
                <div className="flex items-center justify-between">
                  <strong className="text-[var(--text-primary)]">{t.toolName}</strong>
                  <span className="font-mono-code text-[10px] font-bold uppercase text-[var(--accent-teal)]">
                    {t.status}
                  </span>
                </div>
                <div className="font-mono-code mt-1 text-[11px] text-[var(--text-primary)]">
                  Detected: {t.detectedVersion} · Recommended: {t.recommendedVersion}
                </div>
                <div className="mt-1 text-[11px] text-[var(--text-muted)]">
                  {t.verificationMethod}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-xs">
            <div className="font-bold text-[var(--text-primary)]">
              Import Owner-Executed Probe JSON (`ril-local-env-v1`)
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              <input
                type="text"
                value={probePaste}
                onChange={(e) => setProbePaste(e.target.value)}
                placeholder='{"probeType":"ril-local-env-v1","rVersion":"R version 4.4.1","gitVersion":"git version 2.45.0","quartoVersion":"1.5.57","rPackages":"openalexR,revtools"}'
                className="font-mono-code flex-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px]"
              />
              <button
                type="button"
                onClick={() => {
                  if (!probePaste.trim()) return;
                  void importLocalToolProbeJson(probePaste).then((r) => setProbeMsg(r.message));
                }}
                className="inline-flex items-center gap-1 rounded bg-[var(--accent-teal)] px-3 py-1.5 font-bold text-white"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Import Snapshot</span>
              </button>
            </div>
            {probeMsg ? (
              <div className="mt-2 font-semibold text-[var(--accent-teal)]">{probeMsg}</div>
            ) : null}
          </div>
        </section>
      ) : null}
    </div>
  );
};
