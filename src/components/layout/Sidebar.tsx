import React, { useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  BookOpenCheck,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
  Clock,
  FolderKanban,
  Home,
  Search,
  X,
} from 'lucide-react';
import { CURRICULUM_MODULES } from '../../data/curriculum';
import { useWorkspace } from '../../state/WorkspaceContext';
import type { ModuleProgressStatus } from '../../types/workspace';

function StatusIcon({ status }: { status?: ModuleProgressStatus }) {
  if (status === 'COMPLETED') {
    return <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#45A87D]" aria-label="Completed" />;
  }
  if (status === 'IN_PROGRESS') {
    return <Clock className="h-3.5 w-3.5 shrink-0 text-[#D6A34A]" aria-label="In progress" />;
  }
  if (status === 'NEEDS_REVISION') {
    return <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#DF6666]" aria-label="Needs revision" />;
  }
  return <Circle className="h-3 w-3 shrink-0 text-[#6F849E]" aria-label="Not started" />;
}

export const Sidebar: React.FC<{
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenSearch: () => void;
  onOpenWorkspace: () => void;
  onOpenManual: () => void;
}> = ({ mobileOpen, onCloseMobile, onOpenSearch, onOpenWorkspace, onOpenManual }) => {
  const { state, navigateTo } = useWorkspace();
  const [expandedModuleId, setExpandedModuleId] = useState<string>(state.activeModuleId);

  const completedCount = Object.values(state.moduleStatus).filter(
    (s) => s === 'COMPLETED',
  ).length;

  const handleSelectModule = (moduleId: string) => {
    navigateTo(moduleId, null);
    setExpandedModuleId(moduleId);
    onCloseMobile();
  };

  const handleSelectSection = (moduleId: string, sectionId: string, label: string) => {
    navigateTo(moduleId, sectionId, label);
    onCloseMobile();
  };

  return (
    <>
      {mobileOpen ? (
        <div
          className="fixed inset-0 z-40 bg-[#101B2B]/60 backdrop-blur-[2px] lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      ) : null}

      <aside
        aria-label="Primary Workspace Navigation"
        className={`fixed inset-y-0 left-0 z-50 flex w-[268px] flex-col bg-[var(--bg-nav)] text-[var(--text-nav)] transition-transform duration-200 lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-4">
          <button
            type="button"
            onClick={() => handleSelectModule('dashboard')}
            className="flex items-center gap-3 text-left"
          >
            <div className="font-mono-code flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[var(--accent-teal)] text-xs font-bold text-white">
              RIL
            </div>
            <div>
              <div className="font-display text-xs font-bold uppercase tracking-wider text-white">
                Research Intelligence Lab
              </div>
              <div className="text-[11px] text-[var(--text-nav-muted)]">
                SLR & R Workflow Environment
              </div>
            </div>
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="rounded p-1 text-[var(--text-nav-muted)] hover:bg-white/10 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="border-b border-white/10 px-4 py-2.5">
          <div className="mb-1 flex items-center justify-between text-[11px] text-[var(--text-nav-muted)]">
            <span className="font-semibold uppercase tracking-wider">Modules Completed</span>
            <span className="font-mono-code font-bold text-white tabular-nums">
              {completedCount} / 10
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full bg-[var(--accent-teal)] transition-all duration-300"
              style={{ width: `${(completedCount / 10) * 100}%` }}
            />
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-2.5 py-3">
          <div className="px-2 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-[var(--accent-amber)]">
            RIL Operating Consoles
          </div>
          <ul className="mb-3 space-y-1 border-b border-white/10 pb-3">
            {[
              { id: 'planner', label: 'Research Planner (Cycle A)', tag: 'A' },
              { id: 'hllr', label: 'HLLR-AI Studio (9 Layers)', tag: 'H9' },
              { id: 'intelligence', label: 'Evolution Engine (Cycle B)', tag: 'B' },
              { id: 'interop', label: 'Interoperability Hub', tag: 'INT' },
              { id: 'manuals', label: 'Living Manuals & Updates', tag: 'UPD' },
              { id: 'storage', label: 'Storage & Governance', tag: 'IDB' },
            ].map((item) => {
              const isActive = state.activeModuleId === item.id;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleSelectModule(item.id)}
                    className={`flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-left text-[13px] font-medium transition-colors ${
                      isActive
                        ? 'bg-[var(--accent-teal)] text-white font-semibold'
                        : 'text-[var(--text-nav)] hover:bg-[var(--bg-nav-hover)]'
                    }`}
                  >
                    <span className="font-mono-code flex h-5 w-7 shrink-0 items-center justify-center rounded bg-white/10 text-[10px] font-bold text-[#F7DDA3]">
                      {item.tag}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>

          <div className="px-2 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-[var(--text-nav-muted)]">
            Workspace &amp; Modules
          </div>
          <ul className="space-y-1">
            {CURRICULUM_MODULES.map((mod) => {
              const isActive = state.activeModuleId === mod.id;
              const isExpanded = expandedModuleId === mod.id;
              const status = state.moduleStatus[mod.id];

              return (
                <li key={mod.id}>
                  <div
                    className={`flex items-center rounded-md transition-colors ${
                      isActive
                        ? 'bg-[var(--accent-teal)]/25 text-white'
                        : 'text-[var(--text-nav)] hover:bg-[var(--bg-nav-hover)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectModule(mod.id)}
                      className="flex min-w-0 flex-1 items-center gap-2.5 px-2.5 py-2 text-left text-[13px] font-medium"
                    >
                      {mod.id === 'dashboard' ? (
                        <Home className="h-4 w-4 shrink-0 text-[var(--accent-amber)]" />
                      ) : (
                        <span
                          className={`font-mono-code flex h-5 w-6 shrink-0 items-center justify-center rounded text-[11px] font-bold ${
                            isActive
                              ? 'bg-[var(--accent-teal)] text-white'
                              : 'bg-white/10 text-[#9FC4C0]'
                          }`}
                        >
                          {mod.number}
                        </span>
                      )}
                      <span className="truncate">
                        {mod.id === 'dashboard'
                          ? 'Dashboard'
                          : mod.shortTitle.replace(/^M\d+\s*·\s*/, '')}
                      </span>
                    </button>

                    <div className="flex items-center gap-1 pr-1.5">
                      {mod.id !== 'dashboard' ? <StatusIcon status={status} /> : null}
                      <button
                        type="button"
                        aria-label={`Toggle sections for ${mod.shortTitle}`}
                        onClick={() =>
                          setExpandedModuleId(isExpanded ? '' : mod.id)
                        }
                        className="rounded p-1 text-[var(--text-nav-muted)] hover:bg-white/10 hover:text-white"
                      >
                        {isExpanded ? (
                          <ChevronDown className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronRight className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>

                  {isExpanded ? (
                    <ul className="mt-1 ml-4 space-y-0.5 border-l border-white/15 pl-2.5">
                      {mod.sections.map((sec) => {
                        const secActive =
                          isActive && state.activeSectionId === sec.id;
                        return (
                          <li key={sec.id}>
                            <button
                              type="button"
                              onClick={() =>
                                handleSelectSection(mod.id, sec.id, sec.label)
                              }
                              className={`block w-full truncate rounded px-2 py-1 text-left text-[12px] transition-colors ${
                                secActive
                                  ? 'bg-white/10 font-semibold text-[var(--accent-amber)]'
                                  : 'text-[var(--text-nav-muted)] hover:bg-white/5 hover:text-white'
                              }`}
                            >
                              {sec.label}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="space-y-1.5 border-t border-white/10 p-3">
          <button
            type="button"
            onClick={() => {
              onOpenSearch();
              onCloseMobile();
            }}
            className="flex w-full items-center justify-between rounded-md border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-white hover:bg-white/10"
          >
            <span className="flex items-center gap-2">
              <Search className="h-3.5 w-3.5 text-[var(--accent-amber)]" />
              <span>Search Curriculum</span>
            </span>
            <kbd className="font-mono-code rounded bg-black/30 px-1.5 py-0.5 text-[10px] text-[var(--text-nav-muted)]">
              Ctrl+K
            </kbd>
          </button>

          <button
            type="button"
            onClick={() => {
              navigateTo('m01', 'm01-glossary', 'Master Research Glossary');
              onCloseMobile();
            }}
            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-xs font-medium text-[var(--text-nav)] hover:bg-white/10"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#9FC4C0]" />
            <span>Master Glossary</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onOpenManual();
              onCloseMobile();
            }}
            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-xs font-medium text-[var(--text-nav)] hover:bg-white/10"
          >
            <BookOpenCheck className="h-3.5 w-3.5 text-[var(--accent-amber)]" />
            <span>User Manual &amp; Class Notes</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onOpenWorkspace();
              onCloseMobile();
            }}
            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-xs font-medium text-[var(--text-nav)] hover:bg-white/10"
          >
            <FolderKanban className="h-3.5 w-3.5 text-[#9FC4C0]" />
            <span>Notes, Tasks & Export</span>
          </button>
        </div>
      </aside>
    </>
  );
};
