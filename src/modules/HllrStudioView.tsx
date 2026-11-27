import React from 'react';
import {
  ArrowRight,
  Compass,
  Download,
  FlaskConical,
  GraduationCap,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import {
  createInitialHllrState,
  SIX_GATES_VALIDATION,
  TEN_STEP_VERIFICATION,
} from '../data/hllrFramework';
import { SKILL_PATHWAY_5, WORKED_CASES_5 } from '../data/hllrCasesAndLabs';
import { useWorkspace } from '../state/WorkspaceContext';
import type { HllrWorkspaceState } from '../types/hllr';
import { buildRQuartoReproBundle } from '../utils/rQuartoExporter';
import { downloadZipArchive, type ZipArchiveEntryInput } from '../utils/zipArchive';
import { LayerArchitectureView } from '../components/hllr/LayerArchitectureView';
import { WorkedCasesView } from '../components/hllr/WorkedCasesView';
import { TechniqueWorkbenchesView } from '../components/hllr/TechniqueWorkbenchesView';
import { SkillPathwayView } from '../components/hllr/SkillPathwayView';
import { GovernanceRolesView } from '../components/hllr/GovernanceRolesView';

export const HllrStudioView: React.FC<{
  onOpenVerificationDrawer?: () => void;
}> = ({ onOpenVerificationDrawer }) => {
  const { state, updateLabData, navigateTo } = useWorkspace();
  const hllr = state.labData.hllr || createInitialHllrState();

  const updateHllr = (patch: Partial<HllrWorkspaceState>) => {
    updateLabData((prev) => ({
      ...prev,
      hllr: {
        ...(prev.hllr || createInitialHllrState()),
        ...patch,
      },
    }));
  };

  const gatesPassed = SIX_GATES_VALIDATION.filter(
    (g) => hllr.sixGateScores[g.id] === 'pass',
  ).length;
  const stepsDone = TEN_STEP_VERIFICATION.filter(
    (s) => Boolean(hllr.tenStepChecks[s.id]),
  ).length;
  const skillsDone = Object.values(hllr.completedSkillLevels).filter(Boolean).length;

  const handleExportFullSuiteZip = async () => {
    const entries: ZipArchiveEntryInput[] = [];
    for (const wc of WORKED_CASES_5) {
      const bundle = await buildRQuartoReproBundle({
        workedCase: wc,
        researcherName: state.labData.configSheet.researcherName || 'Lead Researcher',
      });
      const folder = `cases/case_${wc.number}_${wc.tableName}`;
      entries.push({ path: `${folder}/query.sql`, content: wc.sqlScript });
      entries.push({ path: `${folder}/analysis.py`, content: wc.pythonScript });
      for (const f of bundle.files) {
        entries.push({ path: `${folder}/${f.fileName}`, content: f.content });
      }
    }
    for (const lvl of SKILL_PATHWAY_5) {
      const ext = lvl.language === 'sql' ? 'sql' : 'py';
      entries.push({ path: `skill_pathway/${lvl.id}_starter.${ext}`, content: lvl.starterCode });
      entries.push({ path: `skill_pathway/${lvl.id}_solution.${ext}`, content: lvl.solutionCode });
    }
    entries.push({
      path: 'governance/verification_state.json',
      content: JSON.stringify(hllr, null, 2),
    });
    downloadZipArchive('hllr-ai-complete-suite.zip', entries);
  };

  const tabs: {
    id: HllrWorkspaceState['activeSubTab'];
    label: string;
    icon: React.FC<{ className?: string }>;
  }[] = [
    { id: 'architecture', label: '9-Layer Spine & Anti-Syncretism', icon: Layers },
    { id: 'cases', label: '5 Worked Cases & Sandbox', icon: FlaskConical },
    { id: 'techniques', label: '6 Technique Families & Labs', icon: Compass },
    { id: 'pathway', label: '5-Level Skill Pathway', icon: GraduationCap },
    { id: 'governance', label: 'AI Roles (1–6) & 18 Techniques', icon: ShieldCheck },
  ];

  return (
    <div className="space-y-6">
      {/* Studio Header Card */}
      <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <div className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
              Operating Console · HLLR-AI Layered Computational Research Architecture
            </div>
            <h1 className="font-display mt-1 text-2xl font-bold text-[var(--text-primary)]">
              HLLR-AI Studio — 9 Layers, Execution Sandbox &amp; Methodological Governance
            </h1>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              Integrates the 9-Layer Hierarchical Research Stack across 3 Operational Spines, runnable browser SQLite WASM &amp; Python Pyodide execution labs, exportable R + Quarto bundles, QCA &amp; DSL estimators, and global Six-Gate / 10-Step verification protocols.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigateTo('planner')}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-teal)]"
            >
              <span>Research Planner (Cycle A)</span>
              <ArrowRight className="h-3.5 w-3.5 text-[var(--accent-teal)]" />
            </button>
            <button
              type="button"
              onClick={() => navigateTo('m04')}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-teal)]"
            >
              <span>M04 Five-Gate Radar</span>
              <ArrowRight className="h-3.5 w-3.5 text-[var(--accent-teal)]" />
            </button>
            <button
              type="button"
              onClick={() => void handleExportFullSuiteZip()}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-teal)]"
            >
              <Download className="h-3.5 w-3.5 text-[var(--accent-teal)]" />
              <span>Export All Suite (.zip)</span>
            </button>
            {onOpenVerificationDrawer ? (
              <button
                type="button"
                onClick={onOpenVerificationDrawer}
                className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent-teal)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-teal-hover)]"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>6-Gate / 10-Step Validator</span>
              </button>
            ) : null}
          </div>
        </div>

        {/* Crisp Typographic Summary Strip (Zero Pill Clutter) */}
        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[var(--border-subtle)] pt-3 text-xs text-[var(--text-secondary)]">
          <span>
            Active Stance:{' '}
            <strong className="text-[var(--text-primary)]">{hllr.selectedEpistemicStanceId}</strong>
          </span>
          <span className="font-mono-code tabular-nums">
            Six-Gate Gap Test: <strong className="text-[var(--text-primary)]">{gatesPassed}/6</strong>
          </span>
          <span className="font-mono-code tabular-nums">
            10-Step Verification: <strong className="text-[var(--text-primary)]">{stepsDone}/10</strong>
          </span>
          <span className="font-mono-code tabular-nums">
            Skill Pathway: <strong className="text-[var(--text-primary)]">{skillsDone}/5</strong>
          </span>
          <span className="font-mono-code">
            AI Role: <strong className="text-[var(--accent-teal)]">{hllr.selectedAiRole}</strong> (Role 7 Blocked)
          </span>
        </div>

        {/* Clean Underline Tab Bar */}
        <div className="mt-4 flex gap-1 overflow-x-auto border-t border-[var(--border-subtle)] pt-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = hllr.activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => updateHllr({ activeSubTab: tab.id })}
                className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'border-[var(--accent-teal)] text-[var(--accent-teal)]'
                    : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {hllr.activeSubTab === 'architecture' ? (
        <LayerArchitectureView hllr={hllr} onUpdateHllr={updateHllr} />
      ) : null}

      {hllr.activeSubTab === 'cases' ? (
        <WorkedCasesView hllr={hllr} onUpdateHllr={updateHllr} />
      ) : null}

      {hllr.activeSubTab === 'techniques' ? <TechniqueWorkbenchesView /> : null}

      {hllr.activeSubTab === 'pathway' ? (
        <SkillPathwayView hllr={hllr} onUpdateHllr={updateHllr} />
      ) : null}

      {hllr.activeSubTab === 'governance' ? (
        <GovernanceRolesView
          hllr={hllr}
          onUpdateHllr={updateHllr}
          onOpenVerificationDrawer={() => onOpenVerificationDrawer?.()}
        />
      ) : null}
    </div>
  );
};
