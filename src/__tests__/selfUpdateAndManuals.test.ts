import { describe, expect, it } from 'vitest';
import { INITIAL_LIVING_MANUALS } from '../data/livingManuals';
import { getDefaultUpdateSettings } from '../storage/idbStore';
import { sha256Hex } from '../utils/crypto';
import {
  checkBackgroundSyncSupport,
  evaluateLocalProtocolImpact,
  generateCurrentReleaseManifest,
  stageVerifiedUpdateArtifact,
} from '../utils/selfUpdate';
import type { ProjectRecord } from '../types/governance';

describe('Self-Update Verification, Living Manuals & RND-004 Impact Engine', () => {
  it('generates valid release manifest referencing all 6 Living Manual streams', async () => {
    const manifest = await generateCurrentReleaseManifest('stable', INITIAL_LIVING_MANUALS);
    expect(manifest.schemaVersion).toBe(2);
    expect(manifest.manuals.length).toBe(6);
    expect(manifest.sha256.length).toBe(64);
  });

  it('stages verified artifact, rejects empty download, rejects tampered SHA-256, and gates major upgrades', async () => {
    const settings = getDefaultUpdateSettings();
    const payload = JSON.stringify({ appVersion: '2.2.0', channel: 'stable' });
    const digest = await sha256Hex(payload);
    const manifest = {
      ...(await generateCurrentReleaseManifest('stable')),
      appVersion: '2.2.0',
      sha256: digest,
    };

    // Valid package
    const valid = await stageVerifiedUpdateArtifact({
      artifactText: payload,
      manifest,
      settings,
      backupTaken: true,
    });
    expect(valid.staged.status).toBe('staged-ready');
    expect(valid.staged.checksumVerified).toBe(true);

    // Failed download (empty artifact)
    const failedDl = await stageVerifiedUpdateArtifact({
      artifactText: '',
      manifest,
      settings,
      backupTaken: true,
    });
    expect(failedDl.staged.status).toBe('download-failed');
    expect(failedDl.historyEntry.outcome).toBe('download-failed');

    // Corrupted checksum
    const corrupt = await stageVerifiedUpdateArtifact({
      artifactText: payload + '--CORRUPT',
      manifest,
      settings,
      backupTaken: true,
    });
    expect(corrupt.staged.status).toBe('checksum-failed');
    expect(corrupt.historyEntry.outcome).toBe('checksum-rejected');

    // Major upgrade requires confirmation
    const major = await stageVerifiedUpdateArtifact({
      artifactText: payload,
      manifest: { ...manifest, majorUpgrade: true },
      settings: { ...settings, requireMajorVersionConfirmation: true },
      backupTaken: true,
    });
    expect(major.staged.status).toBe('major-confirmation-required');
  });

  it('evaluates RND-004 client-side protocol impact without modifying locked studies', () => {
    const lockedProject: ProjectRecord = {
      id: 'proj-locked-1',
      createdAt: 1000,
      updatedAt: 1000,
      recordVersion: 1,
      projectId: 'proj-locked-1',
      ownerId: 'local-guest',
      sourceType: 'user',
      verificationStatus: 'Human-approved',
      storageClass: 'Class 2 — Personal Workspace',
      title: 'Locked Study',
      domain: 'Climate Governance',
      status: 'locked',
      pinnedManualVersions: {
        'user-manual': '2.3.0',
        'methodology-manual': '2.2.0',
      },
      pinnedCanonVersion: '3.1.0',
      activePlanVersionId: 'pv-1',
      lockedSnapshotCount: 1,
      hasRestrictedDataWarning: false,
    };

    const notices = evaluateLocalProtocolImpact([lockedProject], INITIAL_LIVING_MANUALS);
    expect(notices.length).toBe(1);
    expect(notices[0].manualId).toBe('user-manual');
    expect(notices[0].pinnedVersion).toBe('2.3.0');
    expect(notices[0].availableVersion).toBe('2.4.0');
    expect(notices[0].requiresResearcherDecision).toBe(true);
  });

  it('honestly reports background sync capability in Node/non-SW contexts', () => {
    const cap = checkBackgroundSyncSupport();
    expect(cap.periodicSyncSupported).toBe(false);
    expect(cap.capabilitySummary).toContain('Foreground-on-launch');
  });
});
