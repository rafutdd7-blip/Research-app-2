# Local Device & Environment Update Specification

- Browser-sandboxed PWAs cannot inspect local OS binaries directly; R, CRAN packages, Git, and Quarto default to `restricted-by-browser` until the researcher inspects and executes `check_ril_env.sh` and imports the JSON snapshot (`ril-local-env-v1`).
- Zotero desktop connects directly via local opt-in HTTP probe to `127.0.0.1:23119/api/users/0/items`.
- Runner script bundles (`.sh`, `.ps1`, `.R`, `.Renviron.template`, `SHA256SUMS.txt`) remain locked behind Ethics & Methodology Pause Gates.
