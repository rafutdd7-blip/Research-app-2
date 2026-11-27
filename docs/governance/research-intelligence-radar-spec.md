# Research Intelligence Radar Specification

- **Endpoint:** `POST /api/radar/discover` (server-side) and `.github/workflows/radar-discovery.yml` (scheduled public CI).
- **Allowlisted Sources:** Public OpenAlex Works API (`api.openalex.org`) and GitHub Public Releases (`api.github.com/repos/quarto-dev/quarto-cli/releases`).
- **Epistemic Labeling Rule:** All incoming items enter IndexedDB `radarDiscoveries` strictly with status `Potential Opportunity`. Human or L3-governed triage is required before promoting any item to development or methodology changes.
- **Privacy Guarantee:** Zero personal project plans, notes, PDFs, or secrets are transmitted during discovery scans.
