# Known Limitations & Honest Disclosure

1. **Firebase Sync:** `NOT CONFIGURED` in v1; all persistence runs strictly in local browser IndexedDB (`slr-ril-idb`).
2. **External Academic Portals:** Live Zenodo & OSF submission endpoints, Google Docs, Word, and Overleaf cloud sync remain Phase 3–6 staged contracts (`Requires external configuration` / manual deposit).
3. **Browser Sandbox Boundaries:** The PWA cannot silently inspect local OS R/Git/Quarto binaries without user-executed diagnostic probe import, nor execute periodic background sync reliably while closed on all platforms.
4. **Live Gemini Calls:** Require `GEMINI_API_KEY` configured in the server environment; missing keys return HTTP 503 explicitly without fabricated responses.
