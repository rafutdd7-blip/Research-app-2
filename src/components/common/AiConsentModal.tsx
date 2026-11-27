import React, { useMemo } from 'react';
import { AlertTriangle, Check, ShieldAlert, ShieldCheck, Sparkles, X } from 'lucide-react';
import { useRilEcosystem } from '../../state/RilEcosystemContext';
import { scanTextForPii } from '../../utils/dslAndQcaMath';
import { AI_ROLES_7 } from '../../data/hllrFramework';

export const AiConsentModal: React.FC = () => {
  const {
    pendingConsent,
    aiBusy,
    updateSettings,
    serverHealth,
    authUser,
    serverQuota,
    confirmAiConsent,
    cancelAiConsent,
  } = useRilEcosystem();

  const piiScan = useMemo(() => {
    if (!pendingConsent) return { clean: true, findings: [] };
    return scanTextForPii(
      `${pendingConsent.promptText}\n${pendingConsent.contextSummary || ''}`,
    );
  }, [pendingConsent]);

  if (!pendingConsent) return null;

  const roleSpec = AI_ROLES_7.find(
    (r) => r.id === (pendingConsent.aiRole || 'methodological'),
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-consent-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#080E17]/75 p-4 backdrop-blur-[2px]"
    >
      <div className="w-full max-w-2xl rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
          <div>
            <div className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
              Pre-Flight Transmission Consent · Task Class {pendingConsent.taskClass} ·{' '}
              {roleSpec ? roleSpec.name : 'Role 3 · Methodological Critic'}
            </div>
            <h2
              id="ai-consent-title"
              className="font-display mt-1 text-lg font-bold text-[var(--text-primary)]"
            >
              {pendingConsent.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={cancelAiConsent}
            aria-label="Cancel AI transmission"
            className="rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5">
            <span className="text-[var(--text-secondary)]">
              Model:{' '}
              <strong className="font-mono-code text-[var(--text-primary)]">
                {serverHealth.activeModel}
              </strong>{' '}
              · Grounding:{' '}
              <strong className="text-[var(--text-primary)]">
                {pendingConsent.enableGrounding ? 'Google Search + URL Context' : 'Local Context Only'}
              </strong>
            </span>
            <span className="font-mono-code font-semibold text-[var(--accent-teal)] tabular-nums">
              Server Quota:{' '}
              {authUser && serverQuota
                ? `${serverQuota.dailyCallsUsed} / ${serverQuota.dailyCallLimit} used`
                : `${updateSettings.dailyAiCallsUsed} / ${updateSettings.dailyAiCallLimit} local`}
            </span>
          </div>

          {!authUser ? (
            <div className="flex items-start gap-2 rounded-lg border border-[var(--status-warning)]/40 bg-[var(--status-warning-soft)] p-3 text-[var(--text-primary)]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-warning)]" />
              <div>
                <strong>Guest Mode active (not signed in).</strong>{' '}
                Server AI execution enforces authenticated accounts and SQLite quotas. Sign in under{' '}
                <strong>Storage Governance</strong> to run `/api/ai/execute`.
              </div>
            </div>
          ) : null}

          {!serverHealth.geminiConfigured ? (
            <div className="flex items-start gap-2 rounded-lg border border-[var(--status-error)]/40 bg-[var(--status-error-soft)] p-3 text-[var(--status-error)]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <strong>Server `GEMINI_API_KEY` not detected cleanly via `/api/health`.</strong>{' '}
                Confirming will attempt `/api/ai/execute`; if no secret is configured on the server,
                it will return an explicit error without fabricating output.
              </div>
            </div>
          ) : null}

          {!piiScan.clean ? (
            <div className="rounded-lg border border-[var(--status-error)]/50 bg-[var(--status-error-soft)] p-3 text-[var(--status-error)]">
              <div className="flex items-center gap-1.5 font-bold">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                <span>PII Firewall Blocked Transmission (Class 3 PII / Class 4 Secret Detected)</span>
              </div>
              <ul className="mt-1.5 list-disc space-y-0.5 pl-4">
                {piiScan.findings.map((f, idx) => (
                  <li key={`${f.rule}-${idx}`}>
                    <strong>{f.category}</strong> — {f.rule} ({f.matchCount} match, e.g.{' '}
                    <code className="font-mono-code">{f.snippetPreview}</code>)
                  </li>
                ))}
              </ul>
              <p className="mt-1.5 font-medium">
                Remove identifiable interview markers, emails, or secret keys before executing AI calls.
              </p>
            </div>
          ) : (
            <div className="rounded-lg border border-[var(--status-success)]/35 bg-[var(--status-success-soft)] p-3 text-[var(--status-success)]">
              <div className="flex items-center gap-1.5 font-bold">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Five-Class Privacy Firewall Clean · Role 7 Prohibited</span>
              </div>
              <p className="mt-0.5 text-[var(--text-secondary)]">
                Automated client scan verified zero Class 3 participant identifiers or Class 4 `.Renviron` keys. Role 7 (Decision-Maker) remains blocked.
              </p>
            </div>
          )}

          <div>
            <div className="mb-1 flex items-center justify-between font-semibold text-[var(--text-primary)]">
              <span>Exact Outgoing Prompt &amp; Context Payload ({pendingConsent.estimatedChars} chars)</span>
            </div>
            <pre className="font-mono-code max-h-56 overflow-y-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-code)] p-3 text-[11px] whitespace-pre-wrap text-[#DCE7F2]">
              {pendingConsent.promptText}
              {pendingConsent.contextSummary
                ? `\n\n--- APPROVED CONTEXT ---\n${pendingConsent.contextSummary}`
                : ''}
            </pre>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5 border-t border-[var(--border-subtle)] pt-4">
          <button
            type="button"
            onClick={cancelAiConsent}
            disabled={aiBusy}
            className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          >
            Cancel (Stay Offline)
          </button>
          <button
            type="button"
            onClick={() => void confirmAiConsent()}
            disabled={aiBusy || !piiScan.clean}
            className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent-teal)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-teal-hover)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>
              {!piiScan.clean
                ? 'Blocked by PII Firewall'
                : aiBusy
                  ? 'Executing via Server...'
                  : 'Approve & Execute Call'}
            </span>
            {!aiBusy && piiScan.clean ? <Check className="h-3.5 w-3.5" /> : null}
          </button>
        </div>
      </div>
    </div>
  );
};
