# Automated Testing Strategy

- **Unit & Integration (`vitest` + `fake-indexeddb` + Node Web Crypto):**
  - IndexedDB schema v2 initialization, v1 -> v2 upgrade data preservation, selective delete, and `QuotaExceededError` messaging.
  - SHA-256 backup validation, corrupt JSON/digest rejection, and PBKDF2/AES-GCM encryption round-trip.
  - Protocol locking, Pause-Gate blocking, L3 non-escalation, and AI consent/offline guard enforcement.
  - Staged update verification, tampered SHA-256 rejection, independent manual rollback, and `RND-004` protocol impact alerts.
  - BibTeX / RIS / CSL-JSON / RO-Crate 1.3 / Rayyan-ASReview reconciliation and hash-chained local audit verification.
- **Static & Build Verification:** `tsc --noEmit` (`npm run lint`) + `vite build` (`npm run build`).
