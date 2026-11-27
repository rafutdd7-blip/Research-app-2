import React, { useState } from 'react';
import {
  Ban,
  Download,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  AI_ROLES_7,
  AI_TECHNIQUES_REGISTRY,
} from '../../data/hllrFramework';
import type { HllrWorkspaceState } from '../../types/hllr';
import { useRilEcosystem } from '../../state/RilEcosystemContext';
import { useWorkspace } from '../../state/WorkspaceContext';
import { downloadTextFile } from '../../utils/export';

export const GovernanceRolesView: React.FC<{
  hllr: HllrWorkspaceState;
  onUpdateHllr: (patch: Partial<HllrWorkspaceState>) => void;
  onOpenVerificationDrawer: () => void;
}> = ({ hllr, onUpdateHllr, onOpenVerificationDrawer }) => {
  const { requestAiExecution, aiLastError } = useRilEcosystem();
  const { state, addAiLogEntry } = useWorkspace();
  const [criticPrompt, setCriticPrompt] = useState(
    'Audit whether a Two-Way Fixed Effects specification on UNGA ideal-point alignment risks post-treatment collider bias if alliance treaties are controlled for.',
  );
  const [criticOutput, setCriticOutput] = useState<string | null>(null);
  const [layerFilter, setLayerFilter] = useState<string>('ALL');

  const filteredTechniques =
    layerFilter === 'ALL'
      ? AI_TECHNIQUES_REGISTRY
      : AI_TECHNIQUES_REGISTRY.filter((t) => t.layerScope === layerFilter);

  const handleRunCritic = () => {
    setCriticOutput(null);
    requestAiExecution({
      taskClass: 'B',
      aiRole: hllr.selectedAiRole,
      title: 'HLLR-AI Operational Critic (Roles 1–6 Enforced)',
      promptText: criticPrompt,
      contextSummary: `Selected Epistemic Stance: ${hllr.selectedEpistemicStanceId}; Active Layer: ${hllr.selectedLayerId}; Operational Role: ${hllr.selectedAiRole}`,
      enableGrounding: false,
      estimatedChars: criticPrompt.length + 140,
      onSuccess: (res) => {
        setCriticOutput(res.outputText);
        addAiLogEntry({
          date: new Date().toISOString().slice(0, 10),
          stage: `HLLR ${hllr.selectedLayerId}`,
          tool: res.model,
          version: 'Active Server Proxy',
          task: `Role: ${hllr.selectedAiRole}`,
          promptSummary: criticPrompt.slice(0, 120),
          verification: 'Pending human researcher audit against primary design criteria',
          approvedByHuman: false,
        });
      },
    });
  };

  const handleExportDisclosure = () => {
    const md = [
      '# COPE / ICMJE / ERA Pre-Submission AI Disclosure Report',
      `Generated: ${new Date().toISOString()}`,
      `Researcher: ${state.labData.configSheet.researcherName || 'Lead Researcher'}`,
      'Policy: Role 7 (Autonomous Decision-Maker) permanently blocked across UI and server API.',
      '',
      '## Logged AI Sessions',
      ...state.labData.stage8AiLog.map(
        (e, idx) =>
          `${idx + 1}. [${e.date}] ${e.stage} | ${e.tool} | ${e.task} | Human Verification: ${e.verification} | Approved: ${e.approvedByHuman ? 'YES' : 'Pending'}`,
      ),
    ].join('\n');
    downloadTextFile('cope-icmje-ai-disclosure.md', md, 'text/markdown');
  };

  return (
    <div className="space-y-6">
      {/* 7 Non-Equivalent AI Operational Roles Matrix */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
          <div>
            <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
              7 Non-Equivalent AI Operational Roles (Role 7 Blocked Globally)
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Select a permitted operational role (Roles 1–6) for your session. Role 7 is blocked at UI, client consent, and `/api/ai/execute` validation layers.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenVerificationDrawer}
              className="rounded-md border border-[var(--accent-teal)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-teal)] hover:bg-[var(--accent-teal-soft)]/40"
            >
              Open 6-Gate &amp; 10-Step Drawer
            </button>
            <button
              type="button"
              onClick={handleExportDisclosure}
              className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent-teal)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-teal-hover)]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export COPE/ICMJE Disclosure</span>
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {AI_ROLES_7.map((role) => {
            const isSelected = role.allowed && hllr.selectedAiRole === role.id;
            return (
              <div
                key={role.id}
                className={`rounded-lg border p-3.5 text-xs ${
                  !role.allowed
                    ? 'border-[var(--status-error)]/50 bg-[var(--status-error-soft)]/50'
                    : isSelected
                      ? 'border-[var(--accent-teal)] bg-[var(--accent-teal-soft)]/35'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="font-bold text-[var(--text-primary)]">{role.name}</div>
                  {role.allowed ? (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateHllr({
                          selectedAiRole: role.id as Exclude<typeof role.id, 'decision-maker'>,
                        })
                      }
                      className={`rounded px-2 py-0.5 text-[11px] font-semibold ${
                        isSelected
                          ? 'bg-[var(--accent-teal)] text-white'
                          : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {isSelected ? 'Active' : 'Select'}
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-mono-code text-[10px] font-bold uppercase text-[var(--status-error)]">
                      <Ban className="h-3 w-3" />
                      <span>BLOCKED</span>
                    </span>
                  )}
                </div>
                {role.permissibleTasks.length > 0 ? (
                  <p className="mt-1.5 text-[var(--text-secondary)]">
                    <strong>Permitted:</strong> {role.permissibleTasks.join('; ')}
                  </p>
                ) : null}
                <p className="mt-1 text-[var(--text-primary)]">
                  <strong>Prohibited:</strong> {role.prohibitedActions.join('; ')}
                </p>
                <p className="mt-1 text-[11px] text-[var(--accent-teal)]">
                  <strong>Human Check:</strong> {role.mandatoryVerification}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Live Role-Enforced Methodological Critic Runner */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[var(--accent-teal)]" />
            <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
              Pre-Flight Protected AI Critic Console (Active Role: {hllr.selectedAiRole})
            </h3>
          </div>
          <span className="font-mono-code text-[11px] text-[var(--text-muted)]">
            PII Firewall + Role-7 Block Active
          </span>
        </div>

        <textarea
          aria-label="HLLR AI Critic Prompt"
          rows={3}
          value={criticPrompt}
          onChange={(e) => setCriticPrompt(e.target.value)}
          className="mt-3 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs text-[var(--text-primary)]"
        />

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-[var(--text-secondary)]">
            Every run triggers pre-flight PII scan, consent modal, and disclosure ledger logging.
          </span>
          <button
            type="button"
            onClick={handleRunCritic}
            className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent-teal)] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-teal-hover)]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Run Critic via Server Consent</span>
          </button>
        </div>

        {aiLastError ? (
          <div className="mt-3 rounded-md border border-[var(--status-error)]/40 bg-[var(--status-error-soft)] p-3 text-xs text-[var(--status-error)]">
            {aiLastError}
          </div>
        ) : null}

        {criticOutput ? (
          <pre className="mt-3 max-h-60 overflow-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs whitespace-pre-wrap text-[var(--text-primary)]">
            {criticOutput}
          </pre>
        ) : null}
      </div>

      {/* Table 6: 18 AI Techniques Registry */}
      <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
            Table 6 · 18 Specialized AI Techniques Across Layers L1–L9
          </h3>
          <select
            aria-label="Filter AI techniques by layer"
            value={layerFilter}
            onChange={(e) => setLayerFilter(e.target.value)}
            className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)]"
          >
            <option value="ALL">All Layers (18 techniques)</option>
            {['L1', 'L2', 'L3', 'L5', 'L6', 'L7', 'L8', 'L9'].map((l) => (
              <option key={l} value={l}>
                Layer {l}
              </option>
            ))}
          </select>
        </div>

        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] text-[var(--text-secondary)]">
              <th className="py-2 pr-3">#</th>
              <th className="py-2 pr-3">Technique</th>
              <th className="py-2 pr-3">Layer / Role</th>
              <th className="py-2 pr-3">Failure Mode</th>
              <th className="py-2">Mandatory Human Verification</th>
            </tr>
          </thead>
          <tbody>
            {filteredTechniques.map((tech) => (
              <tr key={tech.id} className="border-b border-[var(--border-subtle)]/50 align-top">
                <td className="font-mono-code py-2 pr-3 font-bold tabular-nums text-[var(--text-muted)]">
                  {String(tech.number).padStart(2, '0')}
                </td>
                <td className="py-2 pr-3">
                  <div className="font-bold text-[var(--text-primary)]">{tech.name}</div>
                  <div className="text-[var(--text-secondary)]">{tech.purpose}</div>
                </td>
                <td className="font-mono-code py-2 pr-3 text-[11px] text-[var(--accent-teal)]">
                  {tech.layerScope} · {tech.aiRole}
                </td>
                <td className="py-2 pr-3 text-[var(--status-warning)]">{tech.failureMode}</td>
                <td className="py-2 text-[var(--text-primary)]">{tech.humanVerificationRule}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
