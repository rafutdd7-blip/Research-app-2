import React, { useMemo } from 'react';
import { AlertTriangle, CheckCircle2, Download, Printer } from 'lucide-react';
import { CURRICULUM_MODULES } from '../data/curriculum';
import { useWorkspace } from '../state/WorkspaceContext';
import { downloadTextFile } from '../utils/export';
import { ChecklistPanel } from '../components/common/ChecklistPanel';
import { EvidenceStatusTag } from '../components/common/EvidenceStatusTag';
import { MethodologyCallout } from '../components/common/MethodologyCallout';

const MASTER_10_CHECKLIST = [
  { id: 'qa-1', label: '01. Broad curiosity bounded into an explicit Research Area with controlled vocabulary notes' },
  { id: 'qa-2', label: '02. Scholarly puzzle passes Anomaly Anchor & Triviality Gates (not a "no research here" gap)' },
  { id: 'qa-3', label: '03. SLR Research Question explicitly investigates existing scholarship without unverified causal premises' },
  { id: 'qa-4', label: '04. Review Protocol (PCC/PICO + EC1–EC6 + Search Strings) locked prior to full screening' },
  { id: 'qa-5', label: '05. Benchmark validation achieved ≥ 90% recall across known seed literature before harvesting' },
  { id: 'qa-6', label: '06. All raw exports preserved read-only in 01_raw_searches/ and R deduplication audited manually' },
  { id: 'qa-7', label: '07. PRISMA 2020 counts reconcile cleanly across Identification, Screening, Eligibility & Included' },
  { id: 'qa-8', label: '08. Every row in the Extraction Matrix carries a concrete PDF Page Anchor verified by human' },
  { id: 'qa-9', label: '09. AI Use Disclosure Log complete & verified; zero unverified AI citations remain in text' },
  { id: 'qa-10', label: '10. renv.lock, sessionInfo(), and final outputs verified for clean computational reproduction' },
];

export const Module09QualityAssurance: React.FC = () => {
  const { state, navigateTo } = useWorkspace();

  const modulesList = CURRICULUM_MODULES.filter((m) => m.id !== 'dashboard');

  const auditFindings = useMemo(() => {
    const unverifiedSources = state.labData.stage6Sources.filter((s) => !s.verifiedByHuman);
    const pendingAiLogs = state.labData.stage8AiLog.filter((l) => !l.approvedByHuman);
    const openQuestions = state.unresolvedQuestions.filter((q) => !q.resolved);
    const openTasks = state.tasks.filter((t) => !t.done);
    const openFailures = state.labData.stage10Failures.filter((f) => f.status === 'Open');
    const prisma = state.labData.stage5Prisma;
    const screened = Math.max(0, prisma.identified - prisma.duplicates);
    const assessed = Math.max(0, screened - prisma.screenedExcluded);
    const computedInc = Math.max(0, assessed - prisma.fullTextExcluded);
    const prismaBalanced = prisma.included === computedInc;

    return {
      unverifiedSources,
      pendingAiLogs,
      openQuestions,
      openTasks,
      openFailures,
      prismaBalanced,
    };
  }, [state]);

  const masterCheckMap = state.checklists['m09-master-10-checklist'] || {};
  const masterDoneCount = MASTER_10_CHECKLIST.filter((i) => masterCheckMap[i.id]).length;

  const qaReportMarkdown = useMemo(() => {
    const lines = [
      '# Research Intelligence Lab — Quality Assurance & Reproducibility Audit Report',
      `Generated: ${new Date().toISOString()}`,
      '',
      '## 1. Master 10-Item Execution Checklist',
      `Completed: ${masterDoneCount} / ${MASTER_10_CHECKLIST.length}`,
      ...MASTER_10_CHECKLIST.map(
        (i) => `- [${masterCheckMap[i.id] ? 'x' : ' '}] ${i.label}`,
      ),
      '',
      '## 2. Live Workspace Evidence Traceability Audit',
      `- Unverified Extraction Matrix Rows (Stage 6): ${auditFindings.unverifiedSources.length}`,
      `- Pending AI Use Log Approvals (Stage 8): ${auditFindings.pendingAiLogs.length}`,
      `- Open Unresolved Questions: ${auditFindings.openQuestions.length}`,
      `- Open Research Tasks: ${auditFindings.openTasks.length}`,
      `- Open Failure Modes (Module 10): ${auditFindings.openFailures.length}`,
      `- PRISMA 2020 Arithmetic Balanced: ${auditFindings.prismaBalanced ? 'YES' : 'NEEDS CHECK'}`,
      '',
      '## 3. Module Completion Statuses',
      ...modulesList.map(
        (m) => `- Module ${m.number} (${m.title}): ${state.moduleStatus[m.id] || 'NOT_STARTED'}`,
      ),
    ];
    return lines.join('\n');
  }, [masterDoneCount, masterCheckMap, auditFindings, modulesList, state.moduleStatus]);

  return (
    <div className="space-y-8">
      <MethodologyCallout variant="info" title="Quality Assurance Hub (Live Workspace Telemetry)">
        Unlike static checklists, Module 09 aggregates live state across your entire local SLR Workspace — flagging unverified source extractions, unapproved AI logs, unresolved research questions, and open PRISMA discrepancies before manuscript submission.
      </MethodologyCallout>

      {/* 1. TRACEABILITY AUDIT SNAPSHOT */}
      <section
        id="m09-audit"
        className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
          <div>
            <span className="font-mono-code text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
              Live Cross-Module Audit
            </span>
            <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
              Evidence Traceability &amp; Submission Readiness Audit
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-bold"
            >
              <Printer className="h-3.5 w-3.5" /> Print QA Audit
            </button>
            <button
              type="button"
              onClick={() =>
                downloadTextFile(
                  'slr_qa_audit_report.md',
                  qaReportMarkdown,
                  'text/markdown;charset=utf-8',
                )
              }
              className="inline-flex items-center gap-1.5 rounded bg-[var(--accent-teal)] px-3 py-1.5 text-xs font-bold text-white"
            >
              <Download className="h-3.5 w-3.5" /> Export QA Report (.md)
            </button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              title: 'Stage 6 Unverified Extractions',
              count: auditFindings.unverifiedSources.length,
              ok: auditFindings.unverifiedSources.length === 0,
              actionLabel: 'Inspect Stage 6 Matrix',
              target: 'm06',
              note: 'Every included row must carry a human-verified PDF page anchor.',
            },
            {
              title: 'Stage 8 Pending AI Logs',
              count: auditFindings.pendingAiLogs.length,
              ok: auditFindings.pendingAiLogs.length === 0,
              actionLabel: 'Review AI Use Log',
              target: 'm08',
              note: 'All AI assistance sessions should be reviewed & approved by a human researcher.',
            },
            {
              title: 'Open Unresolved Questions',
              count: auditFindings.openQuestions.length,
              ok: auditFindings.openQuestions.length === 0,
              actionLabel: 'Check Master Checklist',
              target: 'm09',
              note: 'Unresolved conceptual or methodological questions logged in Workspace.',
            },
            {
              title: 'PRISMA Flow Consistency',
              count: auditFindings.prismaBalanced ? 'Balanced' : 'Mismatch',
              ok: auditFindings.prismaBalanced,
              actionLabel: 'Reconcile PRISMA Flow',
              target: 'm05',
              note: 'Identified − Duplicates − T/A Exc − FT Exc must equal Included count.',
            },
            {
              title: 'Module 10 Open Failures',
              count: auditFindings.openFailures.length,
              ok: auditFindings.openFailures.length === 0,
              actionLabel: 'Open Failure Register',
              target: 'm10',
              note: 'Document mitigation strategies for known pipeline failure risks.',
            },
            {
              title: 'Master 10-Item Execution Gate',
              count: `${masterDoneCount}/${MASTER_10_CHECKLIST.length}`,
              ok: masterDoneCount === MASTER_10_CHECKLIST.length,
              actionLabel: 'Complete Below',
              target: 'm09',
              note: 'Final human accountability sign-off prior to journal submission.',
            },
          ].map((card) => (
            <div
              key={card.title}
              className="flex flex-col justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 text-xs"
            >
              <div>
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="font-bold text-[var(--text-primary)]">{card.title}</span>
                  {card.ok ? (
                    <CheckCircle2 className="h-4 w-4 text-[var(--status-success)]" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 text-[var(--status-warning)]" />
                  )}
                </div>
                <div className="font-mono-code my-1 text-2xl font-extrabold tabular-nums text-[var(--accent-teal)]">
                  {card.count}
                </div>
                <p className="text-[var(--text-secondary)]">{card.note}</p>
              </div>
              {card.target !== 'm09' && (
                <button
                  type="button"
                  onClick={() => navigateTo(card.target)}
                  className="mt-3 self-start text-xs font-bold text-[var(--accent-teal)] hover:underline"
                >
                  {card.actionLabel} →
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* 2. MASTER 10-ITEM CHECKLIST */}
      <section id="m09-master-checklist">
        <ChecklistPanel
          checklistId="m09-master-10-checklist"
          title="Master 10-Item SLR & R Execution Checklist"
          subtitle="Comprehensive end-to-end methodological and reproducibility sign-off."
          items={MASTER_10_CHECKLIST}
        />
      </section>

      {/* 3. MODULE COMPLETION MATRIX & OPEN QUESTIONS REGISTER */}
      <section
        id="m09-matrix"
        className="research-surface rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
      >
        <h2 className="font-display mb-4 text-xl font-bold text-[var(--text-primary)]">
          Curriculum Progress Aggregator (Modules 01–10)
        </h2>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          {modulesList.map((m) => {
            const st = state.moduleStatus[m.id] || 'NOT_STARTED';
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => navigateTo(m.id)}
                className="flex flex-col justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-left hover:border-[var(--accent-teal)]"
              >
                <div>
                  <span className="font-mono-code text-[11px] font-bold text-[var(--accent-teal)]">
                    Module {m.number}
                  </span>
                  <div className="mt-0.5 text-xs font-bold text-[var(--text-primary)]">
                    {m.title}
                  </div>
                </div>
                <div className="mt-2">
                  <EvidenceStatusTag
                    status={
                      st === 'COMPLETED'
                        ? 'human-approved'
                        : st === 'IN_PROGRESS'
                          ? 'researcher-proposed'
                          : st === 'NEEDS_REVISION'
                            ? 'unverified'
                            : 'ai-generated'
                    }
                    customLabel={st.replace('_', ' ')}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
