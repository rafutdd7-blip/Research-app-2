import React from 'react';
import {
  Check,
  FolderKanban,
  Menu,
  Moon,
  Printer,
  Search,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { CURRICULUM_MODULES } from '../../data/curriculum';
import { useWorkspace } from '../../state/WorkspaceContext';

export const Header: React.FC<{
  onOpenMobileMenu: () => void;
  onOpenSearch: () => void;
  onOpenWorkspace: () => void;
  onOpenVerification?: () => void;
}> = ({ onOpenMobileMenu, onOpenSearch, onOpenWorkspace, onOpenVerification }) => {
  const { state, storageAvailable, setTheme, navigateTo } = useWorkspace();
  const CONSOLE_LABELS: Record<string, string> = {
    planner: 'Research Planner (Cycle A)',
    hllr: 'HLLR-AI Studio (9-Layer Architecture)',
    intelligence: 'Evolution Engine (Cycle B)',
    interop: 'Interoperability Hub (RIL-CORE-INT-001)',
    manuals: 'Living Manuals & Self-Update',
    storage: 'Storage Governance & Backups',
  };
  const activeMod = CURRICULUM_MODULES.find((m) => m.id === state.activeModuleId) || null;
  const consoleLabel = CONSOLE_LABELS[state.activeModuleId];
  const openTasks = state.tasks.filter((t) => !t.done).length;
  const openQuestions = state.unresolvedQuestions.filter((q) => !q.resolved).length;
  const pendingCount = openTasks + openQuestions;

  return (
    <header
      data-app-header="true"
      className="sticky top-0 z-30 flex h-[60px] items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-4 backdrop-blur-sm md:h-[68px] md:px-6"
    >
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <nav
          data-breadcrumb-nav="true"
          aria-label="Breadcrumb"
          className="flex min-w-0 items-center gap-1.5 text-xs md:text-sm"
        >
          <button
            type="button"
            onClick={() => navigateTo('dashboard')}
            className="font-semibold whitespace-nowrap text-[var(--text-secondary)] hover:text-[var(--accent-teal)]"
          >
            Dashboard
          </button>
          {consoleLabel ? (
            <>
              <span className="text-[var(--text-muted)]">/</span>
              <span className="font-display truncate font-bold text-[var(--text-primary)]">
                {consoleLabel}
              </span>
            </>
          ) : activeMod && activeMod.id !== 'dashboard' ? (
            <>
              <span className="text-[var(--text-muted)]">/</span>
              <span className="font-display truncate font-bold text-[var(--text-primary)]">
                Module {activeMod.number}: {activeMod.shortTitle.replace(/^M\d+\s*·\s*/, '')}
              </span>
            </>
          ) : null}
        </nav>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <span
          className="hidden items-center gap-1 text-[11px] font-medium text-[var(--text-muted)] sm:inline-flex"
          title={
            storageAvailable
              ? 'Changes automatically saved to browser localStorage'
              : 'Browser localStorage unavailable; session state kept in memory'
          }
        >
          <Check className="h-3 w-3 text-[var(--status-success)]" />
          <span>{storageAvailable ? 'Saved locally' : 'Memory only'}</span>
        </span>

        <button
          type="button"
          onClick={onOpenSearch}
          className="inline-flex items-center gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
        >
          <Search className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Search</span>
          <kbd className="font-mono-code hidden rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-1 text-[10px] md:inline">
            Ctrl+K
          </kbd>
        </button>

        {onOpenVerification ? (
          <button
            type="button"
            onClick={onOpenVerification}
            title="Open Global Six-Gate & 10-Step Verification Protocol"
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap text-[var(--text-primary)] hover:border-[var(--accent-teal)] hover:bg-[var(--bg-subtle)]"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent-teal)]" />
            <span className="hidden lg:inline">6-Gate / 10-Step</span>
          </button>
        ) : null}

        <button
          type="button"
          onClick={onOpenWorkspace}
          className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
        >
          <FolderKanban className="h-3.5 w-3.5 text-[var(--accent-teal)]" />
          <span className="hidden md:inline">Workspace</span>
          {pendingCount > 0 ? (
            <span className="font-mono-code rounded bg-[var(--accent-amber-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--accent-amber-ink)] tabular-nums">
              {pendingCount}
            </span>
          ) : null}
        </button>

        <button
          type="button"
          onClick={() => window.print()}
          aria-label="Print current view"
          title="Print current module"
          className="hidden h-8 w-8 items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] sm:inline-flex"
        >
          <Printer className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={() => setTheme(state.theme === 'dark' ? 'light' : 'dark')}
          aria-label={`Switch to ${state.theme === 'dark' ? 'light' : 'dark'} theme`}
          title={`Switch to ${state.theme === 'dark' ? 'light' : 'dark'} theme`}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
        >
          {state.theme === 'dark' ? (
            <Sun className="h-3.5 w-3.5 text-[var(--accent-amber)]" />
          ) : (
            <Moon className="h-3.5 w-3.5" />
          )}
        </button>
      </div>
    </header>
  );
};
