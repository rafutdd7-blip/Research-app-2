# Update & Release Policy

- **Staged PWA Lifecycle (`registerType: 'prompt'`):** Checks `/release-manifest.json`, stages in isolated Workbox caches, runs SHA-256 verification (`stageVerifiedUpdateArtifact`), takes a pre-update IndexedDB snapshot, and awaits safe restart / major version confirmation (`DEC-001`..`DEC-011`).
- **Browser Honesty:** Reports `Periodic Background Sync` capability accurately without claiming uninterrupted background updates when closed.
- **Failure Recovery:** Empty/failed downloads or SHA-256 mismatches abort safely while keeping the running application & IndexedDB intact.
