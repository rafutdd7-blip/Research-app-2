# Living Manual Governance Specification

- Six independently versioned offline streams stored in IndexedDB (`livingManuals`) and Workbox runtime cache (`ril-manuals-canon`):
  1. `user-manual` (v2.4.0, historical v2.3.0 retained)
  2. `methodology-manual` (v2.2.0, historical v2.1.0 retained)
  3. `local-env-manual` (v1.9.0)
  4. `troubleshooting-manual` (v1.6.0)
  5. `methodological-canon` (v3.1.0)
  6. `software-api-docs` (v2.0.0)
- Researchers may compare changelogs and roll back active streams to retained historical versions without altering application code.
