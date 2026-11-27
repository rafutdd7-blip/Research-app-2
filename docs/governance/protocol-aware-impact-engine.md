# Protocol-Aware Impact Engine (`RND-004`)

- Evaluated strictly client-side via `evaluateLocalProtocolImpact(projects, livingManuals)`.
- Every locked project pins `pinnedManualVersions` and `pinnedCanonVersion` at snapshot lock time (`DEC-009`).
- When a Living Manual advances beyond a locked project's pinned version, a non-destructive Impact Notice alerts the researcher without altering locked protocol rules or leaking project-to-manual mappings to any central server.
