# Model Orchestration Specification

- **Provider-Neutral Interface:** Client calls `/api/ai/execute` with Task Classes `A`–`H` (`AIExecutionLogRecord`).
- **Server-Side Secret Enforcement:** `GEMINI_API_KEY` stays strictly in Node server `process.env` (`server.ts`), never in browser bundles or UI forms.
- **Safety Guards:** Pre-Flight Payload Consent Preview (`AiConsentModal`), configurable daily AI call limit (`dailyAiCallLimit`), and instant AI Offline / Disable toggle (`aiOfflineDisabled`).
- **Hybrid Tooling:** Uses `@google/genai` with `googleSearch`, `urlContext`, and `record_methodology_check` function declarations returning `toolTrace[]` cleanly (`RES-022`).
