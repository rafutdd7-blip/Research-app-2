import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Compass,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import {
  AI_ROLES_7,
  EPISTEMIC_STANCES,
  HLLR_LAYERS,
} from '../../data/hllrFramework';
import type { HllrLayerId, HllrWorkspaceState, OperationalSpineId } from '../../types/hllr';
import { useWorkspace } from '../../state/WorkspaceContext';

const SPINE_META: { id: OperationalSpineId; label: string; range: string; summary: string }[] = [
  {
    id: 'epistemic',
    label: 'Spine 1 · Epistemic & Conceptual',
    range: 'Layers L1–L4',
    summary: 'Framing puzzles, corpus architecture, Goertz/Sartori concepts & causal/interpretive identification.',
  },
  {
    id: 'computational',
    label: 'Spine 2 · Computational & Empirical',
    range: 'Layers L5–L7',
    summary: 'Tidy SQL schemas, econometric/QCA/DSL estimation, spatial & network modeling, triangulation.',
  },
  {
    id: 'governance',
    label: 'Spine 3 · Verification & Governance',
    range: 'Layers L8–L9',
    summary: '10-Step Verification (17 Error Vectors), PII firewall, Role-7 block & COPE/ICMJE/ERA disclosure.',
  },
];

export const LayerArchitectureView: React.FC<{
  hllr: HllrWorkspaceState;
  onUpdateHllr: (patch: Partial<HllrWorkspaceState>) => void;
}> = ({ hllr, onUpdateHllr }) => {
  const { navigateTo } = useWorkspace();
  const activeLayer =
    HLLR_LAYERS.find((l) => l.id === hllr.selectedLayerId) || HLLR_LAYERS[0];
  const activeStance =
    EPISTEMIC_STANCES.find((s) => s.id === hllr.selectedEpistemicStanceId) ||
    EPISTEMIC_STANCES[1];

  return (
    <div className="space-y-6">
      {/* Three Operational Spines Header Grid */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {SPINE_META.map((spine) => {
          const isSpineActive = activeLayer.spine === spine.id;
          return (
            <div
              key={spine.id}
              className={`rounded-xl border p-4 transition-colors ${
                isSpineActive
                  ? 'border-[var(--accent-teal)] bg-[var(--accent-teal-soft)]/35'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
              }`}
            >
              <div className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
                {spine.range}
              </div>
              <h3 className="font-display mt-0.5 text-sm font-bold text-[var(--text-primary)]">
                {spine.label}
              </h3>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">{spine.summary}</p>
            </div>
          );
        })}
      </div>

      {/* Interactive 9-Layer Selector + Detail Workbench */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Layer Stack (4 cols) */}
        <div className="space-y-1.5 lg:col-span-4">
          <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            <Layers className="h-3.5 w-3.5 text-[var(--accent-teal)]" />
            <span>9-Layer Research Stack (L1–L9)</span>
          </div>
          {HLLR_LAYERS.map((layer) => {
            const selected = layer.id === activeLayer.id;
            return (
              <button
                key={layer.id}
                type="button"
                onClick={() => onUpdateHllr({ selectedLayerId: layer.id as HllrLayerId })}
                className={`flex w-full items-start gap-3 rounded-lg border px-3.5 py-2.5 text-left transition-colors ${
                  selected
                    ? 'border-[var(--accent-teal)] bg-[var(--accent-teal)] text-white'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                }`}
              >
                <span
                  className={`font-mono-code mt-0.5 flex h-6 w-7 shrink-0 items-center justify-center rounded text-[11px] font-bold ${
                    selected
                      ? 'bg-white/20 text-white'
                      : 'bg-[var(--bg-subtle)] text-[var(--accent-teal)]'
                  }`}
                >
                  {layer.id}
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-bold">{layer.name}</div>
                  <div
                    className={`mt-0.5 text-[11px] ${
                      selected ? 'text-white/80' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {layer.spineLabel}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right Layer Deep Inspection Card (8 cols) */}
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
            <div>
              <div className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
                Layer {activeLayer.number} · {activeLayer.spineLabel}
              </div>
              <h3 className="font-display mt-1 text-lg font-bold text-[var(--text-primary)]">
                {activeLayer.name}
              </h3>
              <p className="font-serif-academic mt-1 text-sm italic text-[var(--text-secondary)]">
                {activeLayer.coreQuestion}
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {activeLayer.rilLinks.map((lnk) => (
                <button
                  key={`${lnk.routeId}-${lnk.label}`}
                  type="button"
                  onClick={() => navigateTo(lnk.routeId, lnk.sectionId || null, lnk.label)}
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-teal)] hover:border-[var(--accent-teal)]"
                >
                  <span>{lnk.label}</span>
                  <ArrowRight className="h-3 w-3" />
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 space-y-4 text-xs">
            <p className="leading-relaxed text-[var(--text-primary)]">
              {activeLayer.operationalFunction}
            </p>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
                <div className="font-bold text-[var(--text-primary)]">
                  Theoretical Foundations &amp; Techniques
                </div>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-[var(--text-secondary)]">
                  {activeLayer.theoreticalFoundations.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                  {activeLayer.establishedTechniques.map((t) => (
                    <li key={t} className="text-[var(--text-primary)]">
                      {t}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-lg border border-[var(--status-warning)]/35 bg-[var(--status-warning-soft)]/50 p-3.5">
                <div className="flex items-center gap-1.5 font-bold text-[var(--status-warning)]">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span>Common Pitfalls &amp; Failure Modes</span>
                </div>
                <ul className="mt-2 list-disc space-y-1 pl-4 text-[var(--text-primary)]">
                  {activeLayer.commonMistakes.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                <div className="font-semibold text-[var(--text-secondary)]">
                  Permissible AI Roles (Roles 1–6)
                </div>
                <div className="mt-1.5 space-y-1">
                  {activeLayer.permissibleAiRoles.map((rid) => {
                    const role = AI_ROLES_7.find((r) => r.id === rid);
                    return (
                      <div key={rid} className="flex items-center gap-1.5 text-[var(--text-primary)]">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--accent-teal)]" />
                        <span>{role?.name || rid}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-lg border border-[var(--accent-teal)]/35 bg-[var(--accent-teal-soft)]/30 p-3">
                <div className="flex items-center gap-1.5 font-semibold text-[var(--accent-teal)]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Non-Delegable Human Judgment</span>
                </div>
                <p className="mt-1.5 text-[var(--text-primary)]">
                  {activeLayer.nonDelegableHumanDecision}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Epistemological Compatibility & Anti-Syncretism Inspector */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-[var(--accent-teal)]" />
            <div>
              <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                Epistemological Compatibility &amp; Anti-Syncretism Selector
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Prevent ontological contradictions between your research question, inferential logic, and AI usage.
              </p>
            </div>
          </div>

          <select
            aria-label="Select Epistemological Stance"
            value={activeStance.id}
            onChange={(e) => onUpdateHllr({ selectedEpistemicStanceId: e.target.value })}
            className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
          >
            {EPISTEMIC_STANCES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.tradition}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 text-xs md:grid-cols-3">
          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="font-bold text-[var(--text-primary)]">Ontology &amp; Epistemology</div>
            <p className="mt-1.5 text-[var(--text-secondary)]">
              <strong>Ontology:</strong> {activeStance.ontology}
            </p>
            <p className="mt-1.5 text-[var(--text-secondary)]">
              <strong>Epistemology:</strong> {activeStance.epistemology}
            </p>
          </div>

          <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5">
            <div className="font-bold text-[var(--accent-teal)]">Compatible Inferential Logics</div>
            <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[var(--text-primary)]">
              {activeStance.compatibleLogics.map((log) => (
                <li key={log}>{log}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-lg border border-[var(--status-error)]/30 bg-[var(--status-error-soft)]/50 p-3.5">
            <div className="font-bold text-[var(--status-error)]">
              Anti-Syncretism Boundary
            </div>
            <p className="mt-1.5 text-[var(--text-primary)]">
              {activeStance.incompatibleSyncretism}
            </p>
            <p className="mt-2 font-medium text-[var(--text-secondary)]">
              <strong>Protocol Guidance:</strong> {activeStance.guidance}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
