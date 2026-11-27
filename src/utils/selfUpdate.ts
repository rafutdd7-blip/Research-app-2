import type {
  LivingManualStream,
  ProjectRecord,
  ReleaseManifest,
  UpdateCheckHistoryRecord,
  UpdateSettingsState,
} from '../types/governance';
import { sha256Hex, verifyChecksum } from './crypto';
import { APP_VERSION, INITIAL_LIVING_MANUALS } from '../data/livingManuals';

export interface StagedUpdatePackage {
  manifest: ReleaseManifest;
  stagedAt: number;
  checksumVerified: boolean;
  workspaceBackupCreated: boolean;
  status: 'staged-ready' | 'major-confirmation-required' | 'checksum-failed' | 'download-failed';
  errorMessage?: string;
}

export interface ProtocolImpactNotice {
  projectId: string;
  projectTitle: string;
  manualId: string;
  pinnedVersion: string;
  availableVersion: string;
  impactQuestions: {
    question: string;
    assessment: string;
  }[];
  requiresResearcherDecision: boolean;
}

export function checkBackgroundSyncSupport(): {
  serviceWorkerSupported: boolean;
  periodicSyncSupported: boolean;
  capabilitySummary: string;
} {
  const swSupported = typeof navigator !== 'undefined' && 'serviceWorker' in navigator;
  const periodicSupported =
    swSupported &&
    typeof globalThis !== 'undefined' &&
    'ServiceWorkerRegistration' in globalThis &&
    'periodicSync' in (globalThis.ServiceWorkerRegistration?.prototype || {});
  return {
    serviceWorkerSupported: swSupported,
    periodicSyncSupported: periodicSupported,
    capabilitySummary: periodicSupported
      ? 'Foreground-on-launch + browser Periodic Background Sync API detected (not guaranteed across all OS power modes).'
      : 'Foreground-on-launch checks only — browser does not permit background periodic execution when closed.',
  };
}

export async function generateCurrentReleaseManifest(
  channel: 'stable' | 'beta' = 'stable',
  manuals: LivingManualStream[] = INITIAL_LIVING_MANUALS,
): Promise<ReleaseManifest> {
  const payloadSummary = `${APP_VERSION}:${channel}:${manuals.map((m) => `${m.id}@${m.activeVersion}`).join('|')}`;
  const digest = await sha256Hex(payloadSummary);
  const manualEntries = await Promise.all(
    manuals.map(async (m) => {
      const activeVer = m.versions.find((v) => v.version === m.activeVersion) || m.versions[0];
      return {
        id: m.id,
        version: m.activeVersion,
        publishedAt: activeVer?.publishedAt || new Date().toISOString().slice(0, 10),
        sha256: await sha256Hex(JSON.stringify(activeVer)),
      };
    }),
  );

  return {
    appVersion: channel === 'beta' ? `${APP_VERSION}-rc.1` : APP_VERSION,
    schemaVersion: 2,
    channel,
    publishedAt: new Date().toISOString().slice(0, 10),
    minCompatibleAppVersion: '2.0.0',
    majorUpgrade: false,
    sha256: digest,
    releaseNotes: [
      'Self-Directed Evolution Console & 12-Subsystem Adaptive Queue',
      'Universal Interoperability Engine (OpenAlex, Crossref, DOAJ, PubMed, Zotero Local, RO-Crate 1.3)',
      '16+ Store Local-First IndexedDB & Staged SHA-256 PWA Updates',
    ],
    manuals: manualEntries,
    compatibilityMatrix: {
      rMin: '4.3.0',
      quartoMin: '1.4.0',
      gitMin: '2.40.0',
      zoteroApi: 'v3 Local (127.0.0.1:23119)',
    },
  };
}

export async function stageVerifiedUpdateArtifact(params: {
  artifactText: string;
  manifest: ReleaseManifest;
  settings: UpdateSettingsState;
  backupTaken: boolean;
}): Promise<{
  staged: StagedUpdatePackage;
  historyEntry: UpdateCheckHistoryRecord;
}> {
  const { artifactText, manifest, settings, backupTaken } = params;

  if (!artifactText) {
    const historyEntry: UpdateCheckHistoryRecord = {
      id: `upd-${Date.now()}`,
      checkedAt: Date.now(),
      channel: manifest.channel,
      target: 'app',
      detectedVersion: manifest.appVersion,
      sha256Verified: false,
      outcome: 'download-failed',
      details: 'Update download failed or returned empty artifact; running version preserved.',
    };
    return {
      staged: {
        manifest,
        stagedAt: Date.now(),
        checksumVerified: false,
        workspaceBackupCreated: backupTaken,
        status: 'download-failed',
        errorMessage: historyEntry.details,
      },
      historyEntry,
    };
  }

  const checksumOk = await verifyChecksum(artifactText, manifest.sha256);
  if (!checksumOk) {
    const historyEntry: UpdateCheckHistoryRecord = {
      id: `upd-${Date.now()}`,
      checkedAt: Date.now(),
      channel: manifest.channel,
      target: 'app',
      detectedVersion: manifest.appVersion,
      sha256Verified: false,
      outcome: 'checksum-rejected',
      details: `SHA-256 verification failed for v${manifest.appVersion}. Update aborted safely.`,
    };
    return {
      staged: {
        manifest,
        stagedAt: Date.now(),
        checksumVerified: false,
        workspaceBackupCreated: backupTaken,
        status: 'checksum-failed',
        errorMessage: historyEntry.details,
      },
      historyEntry,
    };
  }

  const needsMajorConfirm = manifest.majorUpgrade && settings.requireMajorVersionConfirmation;
  const historyEntry: UpdateCheckHistoryRecord = {
    id: `upd-${Date.now()}`,
    checkedAt: Date.now(),
    channel: manifest.channel,
    target: 'app',
    detectedVersion: manifest.appVersion,
    sha256Verified: true,
    outcome: 'staged',
    details: needsMajorConfirm
      ? `Verified v${manifest.appVersion} staged cleanly; awaiting Major Version Confirmation.`
      : `Verified v${manifest.appVersion} staged in isolated cache (${settings.applyOnSafeRestart ? 'applies on safe restart' : 'ready to apply'}).`,
  };

  return {
    staged: {
      manifest,
      stagedAt: Date.now(),
      checksumVerified: true,
      workspaceBackupCreated: backupTaken,
      status: needsMajorConfirm ? 'major-confirmation-required' : 'staged-ready',
    },
    historyEntry,
  };
}

export function evaluateLocalProtocolImpact(
  projects: ProjectRecord[],
  manuals: LivingManualStream[],
): ProtocolImpactNotice[] {
  const notices: ProtocolImpactNotice[] = [];
  for (const proj of projects) {
    for (const manual of manuals) {
      const pinned = proj.pinnedManualVersions[manual.id];
      if (pinned && pinned !== manual.activeVersion) {
        notices.push({
          projectId: proj.id,
          projectTitle: proj.title,
          manualId: manual.id,
          pinnedVersion: pinned,
          availableVersion: manual.activeVersion,
          requiresResearcherDecision: proj.status === 'locked' || proj.status === 'amended',
          impactQuestions: [
            {
              question: 'Does this change affect locked methodology or scripts?',
              assessment: `${manual.title} moved from pinned v${pinned} to v${manual.activeVersion}. Locked study remains unchanged unless you record an explicit protocol amendment.`,
            },
            {
              question: 'Where is project-to-manual mapping evaluated?',
              assessment: 'Strictly client-side in browser IndexedDB (never uploaded to central public registry).',
            },
          ],
        });
      }
    }
  }
  return notices;
}
