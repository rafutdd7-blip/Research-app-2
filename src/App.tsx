import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { CURRICULUM_MODULES } from './data/curriculum';
import { WorkspaceProvider, useWorkspace } from './state/WorkspaceContext';
import { RilEcosystemProvider } from './state/RilEcosystemContext';
import { Sidebar } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { PwaLifecycleBar } from './components/layout/PwaLifecycleBar';
import { ModuleHeader } from './components/layout/ModuleHeader';
import { CommandSearchModal } from './components/layout/CommandSearchModal';
import { WorkspaceDrawer } from './components/layout/WorkspaceDrawer';
import { UserManualModal } from './components/layout/UserManualModal';
import { AiConsentModal } from './components/common/AiConsentModal';
import { GlobalVerificationDrawer } from './components/common/GlobalVerificationDrawer';

import { DashboardView } from './modules/DashboardView';
import { ResearchPlannerView } from './modules/ResearchPlannerView';
import { HllrStudioView } from './modules/HllrStudioView';
import { IntelligenceEngineView } from './modules/IntelligenceEngineView';
import { InteroperabilityHubView } from './modules/InteroperabilityHubView';
import { LivingManualsUpdateView } from './modules/LivingManualsUpdateView';
import { StorageGovernanceView } from './modules/StorageGovernanceView';
import { Module01Foundations } from './modules/Module01Foundations';
import { Module02Environment } from './modules/Module02Environment';
import { Module03Stages12 } from './modules/Module03Stages12';
import { Module04Stages34 } from './modules/Module04Stages34';
import { Module05Stage5 } from './modules/Module05Stage5';
import { Module06Stage6 } from './modules/Module06Stage6';
import { Module07RLab } from './modules/Module07RLab';
import { Module08Governance } from './modules/Module08Governance';
import { Module09QualityAssurance } from './modules/Module09QualityAssurance';
import { Module10Evaluation } from './modules/Module10Evaluation';

const CONSOLE_ROUTE_IDS = new Set([
  'planner',
  'hllr',
  'intelligence',
  'interop',
  'manuals',
  'storage',
]);

const ShellContent: React.FC = () => {
  const { state, navigateTo } = useWorkspace();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [verificationOpen, setVerificationOpen] = useState(false);

  // Route PWA Share Target launches cleanly into Interoperability Hub Inbox
  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.search) {
      const sp = new URLSearchParams(window.location.search);
      if (sp.has('share') || sp.has('title') || sp.has('text') || sp.has('url')) {
        navigateTo('interop');
      }
    }
  }, [navigateTo]);

  // Global Cmd+K / Ctrl+K shortcut for Command Search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const isConsoleRoute = CONSOLE_ROUTE_IDS.has(state.activeModuleId);
  const currentIdx = CURRICULUM_MODULES.findIndex((m) => m.id === state.activeModuleId);
  const activeMeta =
    currentIdx >= 0 ? CURRICULUM_MODULES[currentIdx] : CURRICULUM_MODULES[0];
  const prevModule = !isConsoleRoute && currentIdx > 0 ? CURRICULUM_MODULES[currentIdx - 1] : null;
  const nextModule =
    !isConsoleRoute && currentIdx >= 0 && currentIdx < CURRICULUM_MODULES.length - 1
      ? CURRICULUM_MODULES[currentIdx + 1]
      : null;

  const renderModuleBody = () => {
    switch (state.activeModuleId) {
      case 'planner':
        return <ResearchPlannerView />;
      case 'hllr':
        return <HllrStudioView onOpenVerificationDrawer={() => setVerificationOpen(true)} />;
      case 'intelligence':
        return <IntelligenceEngineView />;
      case 'interop':
        return <InteroperabilityHubView />;
      case 'manuals':
        return <LivingManualsUpdateView />;
      case 'storage':
        return <StorageGovernanceView />;
      case 'm01':
        return <Module01Foundations />;
      case 'm02':
        return <Module02Environment />;
      case 'm03':
        return <Module03Stages12 />;
      case 'm04':
        return <Module04Stages34 />;
      case 'm05':
        return <Module05Stage5 />;
      case 'm06':
        return <Module06Stage6 />;
      case 'm07':
        return <Module07RLab />;
      case 'm08':
        return <Module08Governance />;
      case 'm09':
        return <Module09QualityAssurance />;
      case 'm10':
        return <Module10Evaluation />;
      case 'dashboard':
      default:
        return <DashboardView />;
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] lg:pl-[268px]">
      <Sidebar
        mobileOpen={sidebarOpen}
        onCloseMobile={() => setSidebarOpen(false)}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenWorkspace={() => setDrawerOpen(true)}
        onOpenManual={() => setManualOpen(true)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          onOpenMobileMenu={() => setSidebarOpen(true)}
          onOpenSearch={() => setSearchOpen(true)}
          onOpenWorkspace={() => setDrawerOpen(true)}
          onOpenVerification={() => setVerificationOpen(true)}
        />
        <PwaLifecycleBar />

        <main className="mx-auto w-full max-w-[1260px] flex-1 px-4 py-6 sm:px-8">
          {!isConsoleRoute && activeMeta.id !== 'dashboard' ? (
            <ModuleHeader module={activeMeta} />
          ) : null}

          {renderModuleBody()}

          {/* Prev / Next Module Footer Navigation (Curriculum Modules) */}
          {!isConsoleRoute ? (
            <nav
              aria-label="Module Sequence Navigation"
              className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-6"
            >
              {prevModule ? (
                <button
                  type="button"
                  onClick={() => navigateTo(prevModule.id)}
                  className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-left text-xs font-semibold hover:border-[var(--accent-teal)]"
                >
                  <ChevronLeft className="h-4 w-4 text-[var(--accent-teal)]" />
                  <div>
                    <div className="font-mono-code text-[10px] uppercase text-[var(--text-secondary)]">
                      Previous · Module {prevModule.number}
                    </div>
                    <div className="font-bold text-[var(--text-primary)]">{prevModule.title}</div>
                  </div>
                </button>
              ) : (
                <div />
              )}

              {nextModule && (
                <button
                  type="button"
                  onClick={() => navigateTo(nextModule.id)}
                  className="inline-flex items-center gap-2 rounded-lg border border-[var(--accent-teal)]/40 bg-[var(--bg-surface)] px-4 py-2.5 text-right text-xs font-semibold hover:bg-[var(--accent-teal-soft)]/40"
                >
                  <div>
                    <div className="font-mono-code text-[10px] uppercase text-[var(--accent-teal)]">
                      Next · Module {nextModule.number}
                    </div>
                    <div className="font-bold text-[var(--text-primary)]">{nextModule.title}</div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-[var(--accent-teal)]" />
                </button>
              )}
            </nav>
          ) : null}
        </main>
      </div>

      <CommandSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
      <WorkspaceDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
      <UserManualModal open={manualOpen} onClose={() => setManualOpen(false)} />
      <GlobalVerificationDrawer open={verificationOpen} onClose={() => setVerificationOpen(false)} />
      <AiConsentModal />
    </div>
  );
};

export default function App() {
  return (
    <WorkspaceProvider>
      <RilEcosystemProvider>
        <ShellContent />
      </RilEcosystemProvider>
    </WorkspaceProvider>
  );
}
