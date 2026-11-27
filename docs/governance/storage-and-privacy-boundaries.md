# Storage & Five-Class Privacy Boundaries

- **IndexedDB (`slr-ril-idb` v2):** 16 core + 12 extended object stores (28 total) storing Class 2 personal workspaces locally.
- **Cache Isolation:** Workbox runtime caches (`ril-manuals-canon`, `ril-app-fonts`, `workbox-precache`) can be cleared independently via `clearApplicationCachesOnly()` with zero impact on IndexedDB.
- **Five-Class Policy:** Class 1 Public Knowledge, Class 2 Local Workspace, Class 3 Restricted Participant Data (excluded from browser workspace & backups), Class 4 API Secrets (`.Renviron` / server `process.env` only), Class 5 Scholarly Archives (`RO-Crate 1.3`, `CITATION.cff`, `Zenodo`).
- **Backups:** SHA-256 verified JSON & PBKDF2-SHA256 (210k iterations) + AES-GCM-256 encrypted backups.
- **Firebase Cloud Sync:** Explicitly `NOT CONFIGURED` in v1.
