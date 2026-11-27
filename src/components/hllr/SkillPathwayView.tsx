import React from 'react';
import { CheckCircle2, GraduationCap, Sigma } from 'lucide-react';
import { SKILL_PATHWAY_5 } from '../../data/hllrCasesAndLabs';
import { MATH_DEPENDENCY_MATRIX } from '../../data/hllrFramework';
import type { HllrWorkspaceState, SkillLevelId } from '../../types/hllr';
import { CodeSandboxWorkbench } from './CodeSandboxWorkbench';

export const SkillPathwayView: React.FC<{
  hllr: HllrWorkspaceState;
  onUpdateHllr: (patch: Partial<HllrWorkspaceState>) => void;
}> = ({ hllr, onUpdateHllr }) => {
  const activeLevel =
    SKILL_PATHWAY_5.find((s) => s.id === hllr.selectedSkillLevel) || SKILL_PATHWAY_5[0];
  const completedCount = SKILL_PATHWAY_5.filter(
    (s) => Boolean(hllr.completedSkillLevels[s.id]),
  ).length;

  return (
    <div className="space-y-6">
      {/* Level Selector + Progress */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
          <div className="flex items-center gap-2">
            <GraduationCap className="h-4 w-4 text-[var(--accent-teal)]" />
            <div>
              <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
                5-Level Progressive Computational Skill Pathway (L1–L5)
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Run each SQL or Python lab and pass all unit assertions to verify mastery at that tier.
              </p>
            </div>
          </div>
          <div className="font-mono-code text-xs font-bold text-[var(--accent-teal)] tabular-nums">
            {completedCount} / 5 Levels Verified
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-5">
          {SKILL_PATHWAY_5.map((lvl) => {
            const selected = lvl.id === activeLevel.id;
            const done = Boolean(hllr.completedSkillLevels[lvl.id]);
            return (
              <button
                key={lvl.id}
                type="button"
                onClick={() => onUpdateHllr({ selectedSkillLevel: lvl.id as SkillLevelId })}
                className={`rounded-lg border p-3 text-left text-xs transition-colors ${
                  selected
                    ? 'border-[var(--accent-teal)] bg-[var(--accent-teal)] text-white'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono-code font-bold">{lvl.id}</span>
                  {done ? (
                    <CheckCircle2
                      className={`h-3.5 w-3.5 ${
                        selected ? 'text-white' : 'text-[var(--status-success)]'
                      }`}
                    />
                  ) : null}
                </div>
                <div className="mt-1 font-semibold leading-snug">
                  {lvl.title.replace(/^Level \d+\s*·\s*/, '')}
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-xs md:grid-cols-3">
          <div>
            <div className="font-bold text-[var(--text-primary)]">Focus &amp; Prerequisites</div>
            <p className="mt-1 text-[var(--text-secondary)]">{activeLevel.focus}</p>
            <p className="mt-1 text-[var(--text-muted)]">
              <strong>Prereqs:</strong> {activeLevel.prerequisites.join(', ')}
            </p>
          </div>
          <div>
            <div className="font-bold text-[var(--text-primary)]">Target Competencies</div>
            <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[var(--text-secondary)]">
              {activeLevel.targetCompetencies.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </div>
          <div>
            <div className="font-bold text-[var(--accent-teal)]">Validation Milestone</div>
            <p className="mt-1 text-[var(--text-primary)]">{activeLevel.validationMilestone}</p>
          </div>
        </div>
      </div>

      {/* Live Coding Challenge */}
      <CodeSandboxWorkbench
        title={`Skill Challenge · ${activeLevel.title}`}
        initialLanguage={activeLevel.language}
        allowLanguageSwitch={false}
        sqlCode={activeLevel.language === 'sql' ? activeLevel.starterCode : ''}
        pythonCode={activeLevel.language === 'python' ? activeLevel.starterCode : ''}
        tableName={activeLevel.tableName}
        columns={activeLevel.columns}
        rows={activeLevel.sampleRows}
        assertions={activeLevel.assertions}
        onPassedAll={() => {
          if (!hllr.completedSkillLevels[activeLevel.id]) {
            onUpdateHllr({
              completedSkillLevels: {
                ...hllr.completedSkillLevels,
                [activeLevel.id]: true,
              },
            });
          }
        }}
      />

      {/* Mathematical & Computational Dependency Matrix */}
      <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <div className="mb-3 flex items-center gap-2">
          <Sigma className="h-4 w-4 text-[var(--accent-teal)]" />
          <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
            Table 9 · Mathematical &amp; Computational Dependency Matrix
          </h3>
        </div>
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] text-[var(--text-secondary)]">
              <th className="py-2 pr-3">Method Domain</th>
              <th className="py-2 pr-3">Mathematical Formalization</th>
              <th className="py-2 pr-3">R Libraries</th>
              <th className="py-2 pr-3">Python Libraries</th>
              <th className="py-2">Minimum Validation Check</th>
            </tr>
          </thead>
          <tbody>
            {MATH_DEPENDENCY_MATRIX.map((row) => (
              <tr key={row.id} className="border-b border-[var(--border-subtle)]/50 align-top">
                <td className="py-2 pr-3 font-bold text-[var(--text-primary)]">{row.domain}</td>
                <td className="font-mono-code py-2 pr-3 text-[11px] text-[var(--text-secondary)]">
                  {row.formalization}
                </td>
                <td className="font-mono-code py-2 pr-3 text-[11px] text-[var(--accent-teal)]">
                  {row.rLibraries}
                </td>
                <td className="font-mono-code py-2 pr-3 text-[11px] text-[var(--accent-teal)]">
                  {row.pythonLibraries}
                </td>
                <td className="py-2 text-[var(--text-primary)]">{row.minimumCheck}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
