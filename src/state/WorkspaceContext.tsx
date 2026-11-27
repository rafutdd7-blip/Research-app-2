import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type {
  AIUseLogEntry,
  DecisionRecord,
  ExtractionSourceRow,
  FailureRecord,
  ModuleProgressStatus,
  SavedQuery,
  SearchLogEntry,
  ThematicCluster,
  UnresolvedQuestion,
  WorkspaceBookmark,
  WorkspaceState,
  WorkspaceTask,
} from '../types/workspace';
import { createInitialHllrState } from '../data/hllrFramework';

export const WORKSPACE_STORAGE_KEY = 'slr-ril-workspace-v1';
export const WORKSPACE_SCHEMA_VERSION = 1;

export function createInitialWorkspaceState(): WorkspaceState {
  return {
    version: WORKSPACE_SCHEMA_VERSION,
    theme: 'light',
    activeModuleId: 'dashboard',
    activeSectionId: null,
    lastSavedAt: Date.now(),
    moduleStatus: {
      m01: 'NOT_STARTED',
      m02: 'NOT_STARTED',
      m03: 'NOT_STARTED',
      m04: 'NOT_STARTED',
      m05: 'NOT_STARTED',
      m06: 'NOT_STARTED',
      m07: 'NOT_STARTED',
      m08: 'NOT_STARTED',
      m09: 'NOT_STARTED',
      m10: 'NOT_STARTED',
    },
    visitedModules: ['dashboard'],
    recentSections: [],
    bookmarks: [],
    checklists: {},
    sectionNotes: {},
    tasks: [],
    unresolvedQuestions: [],
    decisions: [
      {
        id: 'dec-init-1',
        stage: 'Stage 1–2',
        item: 'Scope focus: Local Politics & Adaptation Aid in Coastal/Riverine Bangladesh (2010–2026)',
        status: 'Review',
        rationale: 'Illustrative worked example scope — pending source verification and formal protocol lock.',
        updatedAt: Date.now(),
      },
    ],
    savedQueries: [],
    exerciseAnswers: {},
    quizScores: {},
    labData: {
      accessAudit: {
        OpenAlex: 'Free',
        Crossref: 'Free',
        DOAJ: 'Free',
        Scopus: 'To Check',
        'Web of Science': 'To Check',
        'Semantic Scholar': 'Free',
      },
      deploymentTier: 'Beginner',
      configSheet: {
        researcherName: '',
        tier: 'Beginner (GUI + Zero Code)',
        databases: 'OpenAlex, DOAJ, Crossref',
        refManager: 'Zotero 7 + Better BibTeX',
        screeningTool: 'Rayyan (Free)',
        aiSearch: 'ChatGPT / Perplexity (query drafting only)',
        aiReader: 'NotebookLM (uploaded PDFs only)',
      },
      stage3Decisions: {
        'Phenomenon is clearly stated': 'keep',
        'Observation is source-supported (not AI-invented)': 'review',
        'Tension is real, not merely a vocabulary mismatch': 'review',
        'Why-it-matters argument is articulated': 'keep',
        'Puzzle is not just a rephrasing of "no research here"': 'keep',
      },
      stage4ProtocolLocks: {},
      stage5TrackA: {
        applicable: 'no',
        purpose: '',
        evidence: '',
        unit: '',
        design: '',
        deferReason: 'Literature review configuration selected; empirical study design deferred until synthesis identifies validated gap.',
      },
      stage5Approach: 'Systematic Literature Review (SLR) / Scoping Review',
      stage5Facets: {
        actor: [{ text: 'Displacement-affected communities', status: 'ai' }],
        concept: [
          { text: 'Environmental displacement', status: 'ai' },
          { text: 'Climate mobility', status: 'ai' },
        ],
        mechanism: [
          { text: 'Local political relationships', status: 'ai' },
          { text: 'Political patronage', status: 'ai' },
        ],
        context: [
          { text: 'Bangladesh', status: 'ai' },
          { text: 'Coastal Bangladesh', status: 'ai' },
        ],
        outcome: [
          { text: 'Access to adaptation resources', status: 'ai' },
          { text: 'Adaptation aid allocation', status: 'ai' },
        ],
      },
      stage5Layers: {
        profile: null,
        selected: {},
      },
      stage5SearchLog: [
        {
          id: 'sl-sample-1',
          db: 'OpenAlex (Illustrative)',
          date: '2026-11-24',
          records: 0,
          format: 'CSV / RDS',
          query: '("climate migrant*" OR "environmental displace*") AND ("adaptation aid" OR patronage) AND (Bangladesh)',
          filters: '2010–2026, Articles & Reviews (Illustrative sample — replace with actual run)',
        },
      ],
      stage5Prisma: {
        identified: 0,
        duplicates: 0,
        screenedExcluded: 0,
        fullTextExcluded: 0,
        included: 0,
      },
      stage6Sources: [
        {
          id: 'SRC-SAMPLE-01',
          citation: 'Placeholder Row — Replace with Verified Included Source',
          context: 'Coastal Bangladesh',
          method: 'Qualitative',
          extraction: 'Example: Inspect original PDF page before switching status to Verified by human.',
          pageAnchor: 'Pending PDF check',
          verifiedByHuman: false,
          status: 'Needs verification',
        },
      ],
      stage6Clusters: [
        {
          id: 'CL-01',
          name: 'Environmental Displacement Drivers & Typologies',
          def: 'Conceptual & empirical characterization of climate-linked mobility.',
          inc: 'Studies explicitly analyzing riverbank erosion, salinity, or cyclone displacement.',
          exc: 'Purely meteorological hazard projections without population mobility.',
          sources: [],
          confidence: 'Preliminary',
          overlap: 'CL-02',
        },
        {
          id: 'CL-02',
          name: 'Local Political Economy & Patronage Mediation',
          def: 'Role of Union Parishad networks, brokers, and local power in aid allocation.',
          inc: 'Studies inspecting local institutional distribution mechanisms.',
          exc: 'Macro-level international climate finance commitments only.',
          sources: [],
          confidence: 'Preliminary',
          overlap: 'CL-01, CL-03',
        },
        {
          id: 'CL-03',
          name: 'Adaptation Governance & Institutional Targeting',
          def: 'Formal eligibility rules vs actual implementation in adaptation delivery.',
          inc: 'Policy implementation, targeting criteria, or local governance audits.',
          exc: 'Engineering-only infrastructure designs.',
          sources: [],
          confidence: 'Preliminary',
          overlap: 'CL-02',
        },
      ],
      stage7DupDecisions: {},
      stage8AiLog: [
        {
          id: 'ailog-1',
          date: '2026-11-24',
          stage: 'Stage 1–2',
          tool: 'Example Log Entry',
          version: 'N/A',
          task: 'Synonym brainstorming (replace with actual session)',
          promptSummary: 'Requested candidate terms without citations or DOIs',
          verification: 'Checked against domain glossaries and benchmark papers',
          approvedByHuman: false,
        },
      ],
      stage10Confusion: { tp: 0, fp: 0, tn: 0, fn: 0 },
      stage10Failures: [
        {
          id: 'FAIL-01',
          stage: 'Stage 5 (Screening)',
          failureType: 'Non-English Abstract Exclusion Risk',
          description: 'Model flags regional/Bangla-language record as EXCLUDE due to English-only heuristic.',
          remediation: 'Route to UNCERTAIN queue; 100% human audit of all AI EXCLUDE suggestions.',
          status: 'Open',
        },
      ],
      hllr: createInitialHllrState(),
    },
  };
}

interface WorkspaceContextValue {
  state: WorkspaceState;
  storageAvailable: boolean;
  setTheme: (theme: 'light' | 'dark') => void;
  navigateTo: (moduleId: string, sectionId?: string | null, sectionTitle?: string) => void;
  setModuleStatus: (moduleId: string, status: ModuleProgressStatus) => void;
  toggleBookmark: (item: Omit<WorkspaceBookmark, 'id' | 'timestamp'>) => void;
  isBookmarked: (moduleId: string, sectionId?: string) => boolean;
  setChecklistItem: (checklistId: string, itemId: string, checked: boolean) => void;
  resetChecklist: (checklistId: string) => void;
  setSectionNote: (key: string, note: string) => void;
  addTask: (text: string, moduleId: string) => void;
  toggleTask: (id: string) => void;
  deleteTask: (id: string) => void;
  addQuestion: (question: string, moduleId: string) => void;
  toggleQuestionResolved: (id: string) => void;
  deleteQuestion: (id: string) => void;
  upsertDecision: (dec: Omit<DecisionRecord, 'id' | 'updatedAt'> & { id?: string }) => void;
  deleteDecision: (id: string) => void;
  saveQuery: (q: Omit<SavedQuery, 'id' | 'createdAt'>) => void;
  deleteQuery: (id: string) => void;
  setExerciseAnswer: (key: string, val: string) => void;
  setQuizScore: (quizId: string, score: number, total: number) => void;
  updateLabData: (updater: (prev: WorkspaceState['labData']) => WorkspaceState['labData']) => void;
  exportWorkspaceJson: () => string;
  importWorkspaceJson: (raw: string) => { ok: boolean; error?: string; summary?: string };
  resetWorkspace: () => void;
  // Helper mutators for specific lab arrays
  addSearchLogEntry: (entry: Omit<SearchLogEntry, 'id'>) => void;
  deleteSearchLogEntry: (id: string) => void;
  addExtractionRow: (row: Omit<ExtractionSourceRow, 'id'>) => void;
  updateExtractionRow: (id: string, patch: Partial<ExtractionSourceRow>) => void;
  deleteExtractionRow: (id: string) => void;
  updateCluster: (id: string, patch: Partial<ThematicCluster>) => void;
  addCluster: (cluster: ThematicCluster) => void;
  addAiLogEntry: (entry: Omit<AIUseLogEntry, 'id'>) => void;
  deleteAiLogEntry: (id: string) => void;
  addFailureRecord: (entry: Omit<FailureRecord, 'id'>) => void;
  toggleFailureStatus: (id: string) => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

function loadState(): { state: WorkspaceState; available: boolean } {
  const base = createInitialWorkspaceState();
  try {
    const raw = window.localStorage.getItem(WORKSPACE_STORAGE_KEY);
    if (!raw) return { state: base, available: true };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { state: base, available: true };
    return {
      available: true,
      state: {
        ...base,
        ...parsed,
        moduleStatus: { ...base.moduleStatus, ...(parsed.moduleStatus || {}) },
        labData: {
          ...base.labData,
          ...(parsed.labData || {}),
          hllr: {
            ...(base.labData.hllr || createInitialHllrState()),
            ...(parsed.labData?.hllr || {}),
          },
        },
      },
    };
  } catch {
    return { state: base, available: false };
  }
}

export const WorkspaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [init] = useState(() => loadState());
  const [state, setState] = useState<WorkspaceState>(init.state);
  const [storageAvailable, setStorageAvailable] = useState<boolean>(init.available);

  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.theme]);

  const commit = useCallback((updater: (prev: WorkspaceState) => WorkspaceState) => {
    setState((prev) => {
      const next = { ...updater(prev), lastSavedAt: Date.now() };
      try {
        window.localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(next));
        setStorageAvailable(true);
      } catch {
        setStorageAvailable(false);
      }
      return next;
    });
  }, []);

  const setTheme = useCallback(
    (theme: 'light' | 'dark') => {
      commit((p) => ({ ...p, theme }));
    },
    [commit],
  );

  const navigateTo = useCallback(
    (moduleId: string, sectionId: string | null = null, sectionTitle?: string) => {
      commit((p) => {
        const visited = p.visitedModules.includes(moduleId)
          ? p.visitedModules
          : [...p.visitedModules, moduleId];
        const prevStatus = p.moduleStatus[moduleId];
        const nextModuleStatus =
          moduleId !== 'dashboard' && prevStatus === 'NOT_STARTED'
            ? { ...p.moduleStatus, [moduleId]: 'IN_PROGRESS' as ModuleProgressStatus }
            : p.moduleStatus;
        const recentEntry = {
          moduleId,
          sectionId: sectionId || undefined,
          title: sectionTitle || moduleId.toUpperCase(),
          timestamp: Date.now(),
        };
        const filteredRecent = p.recentSections.filter(
          (r) => !(r.moduleId === moduleId && r.sectionId === (sectionId || undefined)),
        );
        return {
          ...p,
          activeModuleId: moduleId,
          activeSectionId: sectionId,
          visitedModules: visited,
          moduleStatus: nextModuleStatus,
          recentSections: [recentEntry, ...filteredRecent].slice(0, 12),
        };
      });
      if (sectionId) {
        setTimeout(() => {
          const el = document.getElementById(sectionId);
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 80);
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [commit],
  );

  const setModuleStatus = useCallback(
    (moduleId: string, status: ModuleProgressStatus) => {
      commit((p) => ({
        ...p,
        moduleStatus: { ...p.moduleStatus, [moduleId]: status },
      }));
    },
    [commit],
  );

  const isBookmarked = useCallback(
    (moduleId: string, sectionId?: string) =>
      state.bookmarks.some(
        (b) => b.moduleId === moduleId && (b.sectionId || undefined) === (sectionId || undefined),
      ),
    [state.bookmarks],
  );

  const toggleBookmark = useCallback(
    (item: Omit<WorkspaceBookmark, 'id' | 'timestamp'>) => {
      commit((p) => {
        const exists = p.bookmarks.some(
          (b) =>
            b.moduleId === item.moduleId &&
            (b.sectionId || undefined) === (item.sectionId || undefined),
        );
        if (exists) {
          return {
            ...p,
            bookmarks: p.bookmarks.filter(
              (b) =>
                !(
                  b.moduleId === item.moduleId &&
                  (b.sectionId || undefined) === (item.sectionId || undefined)
                ),
            ),
          };
        }
        return {
          ...p,
          bookmarks: [
            { ...item, id: 'bm-' + Date.now(), timestamp: Date.now() },
            ...p.bookmarks,
          ],
        };
      });
    },
    [commit],
  );

  const setChecklistItem = useCallback(
    (checklistId: string, itemId: string, checked: boolean) => {
      commit((p) => ({
        ...p,
        checklists: {
          ...p.checklists,
          [checklistId]: {
            ...(p.checklists[checklistId] || {}),
            [itemId]: checked,
          },
        },
      }));
    },
    [commit],
  );

  const resetChecklist = useCallback(
    (checklistId: string) => {
      commit((p) => {
        const copy = { ...p.checklists };
        delete copy[checklistId];
        return { ...p, checklists: copy };
      });
    },
    [commit],
  );

  const setSectionNote = useCallback(
    (key: string, note: string) => {
      commit((p) => ({
        ...p,
        sectionNotes: { ...p.sectionNotes, [key]: note },
      }));
    },
    [commit],
  );

  const addTask = useCallback(
    (text: string, moduleId: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      commit((p) => ({
        ...p,
        tasks: [
          {
            id: 'task-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
            text: trimmed,
            moduleId,
            done: false,
            createdAt: Date.now(),
          },
          ...p.tasks,
        ],
      }));
    },
    [commit],
  );

  const toggleTask = useCallback(
    (id: string) => {
      commit((p) => ({
        ...p,
        tasks: p.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)),
      }));
    },
    [commit],
  );

  const deleteTask = useCallback(
    (id: string) => {
      commit((p) => ({
        ...p,
        tasks: p.tasks.filter((t) => t.id !== id),
      }));
    },
    [commit],
  );

  const addQuestion = useCallback(
    (question: string, moduleId: string) => {
      const trimmed = question.trim();
      if (!trimmed) return;
      commit((p) => ({
        ...p,
        unresolvedQuestions: [
          {
            id: 'uq-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
            question: trimmed,
            moduleId,
            resolved: false,
            createdAt: Date.now(),
          },
          ...p.unresolvedQuestions,
        ],
      }));
    },
    [commit],
  );

  const toggleQuestionResolved = useCallback(
    (id: string) => {
      commit((p) => ({
        ...p,
        unresolvedQuestions: p.unresolvedQuestions.map((q) =>
          q.id === id ? { ...q, resolved: !q.resolved } : q,
        ),
      }));
    },
    [commit],
  );

  const deleteQuestion = useCallback(
    (id: string) => {
      commit((p) => ({
        ...p,
        unresolvedQuestions: p.unresolvedQuestions.filter((q) => q.id !== id),
      }));
    },
    [commit],
  );

  const upsertDecision = useCallback(
    (dec: Omit<DecisionRecord, 'id' | 'updatedAt'> & { id?: string }) => {
      commit((p) => {
        if (dec.id) {
          return {
            ...p,
            decisions: p.decisions.map((d) =>
              d.id === dec.id ? { ...d, ...dec, updatedAt: Date.now() } : d,
            ),
          };
        }
        return {
          ...p,
          decisions: [
            {
              id: 'dec-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
              stage: dec.stage,
              item: dec.item,
              status: dec.status,
              rationale: dec.rationale,
              updatedAt: Date.now(),
            },
            ...p.decisions,
          ],
        };
      });
    },
    [commit],
  );

  const deleteDecision = useCallback(
    (id: string) => {
      commit((p) => ({ ...p, decisions: p.decisions.filter((d) => d.id !== id) }));
    },
    [commit],
  );

  const saveQuery = useCallback(
    (q: Omit<SavedQuery, 'id' | 'createdAt'>) => {
      commit((p) => ({
        ...p,
        savedQueries: [
          {
            ...q,
            id: 'qry-' + Date.now(),
            createdAt: Date.now(),
          },
          ...p.savedQueries,
        ],
      }));
    },
    [commit],
  );

  const deleteQuery = useCallback(
    (id: string) => {
      commit((p) => ({ ...p, savedQueries: p.savedQueries.filter((q) => q.id !== id) }));
    },
    [commit],
  );

  const setExerciseAnswer = useCallback(
    (key: string, val: string) => {
      commit((p) => ({
        ...p,
        exerciseAnswers: { ...p.exerciseAnswers, [key]: val },
      }));
    },
    [commit],
  );

  const setQuizScore = useCallback(
    (quizId: string, score: number, total: number) => {
      commit((p) => ({
        ...p,
        quizScores: { ...p.quizScores, [quizId]: { score, total } },
      }));
    },
    [commit],
  );

  const updateLabData = useCallback(
    (updater: (prev: WorkspaceState['labData']) => WorkspaceState['labData']) => {
      commit((p) => ({ ...p, labData: updater(p.labData) }));
    },
    [commit],
  );

  const exportWorkspaceJson = useCallback(() => {
    return JSON.stringify(state, null, 2);
  }, [state]);

  const importWorkspaceJson = useCallback(
    (raw: string): { ok: boolean; error?: string; summary?: string } => {
      try {
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') {
          return { ok: false, error: 'Invalid JSON object.' };
        }
        if (typeof parsed.version !== 'number' || !parsed.moduleStatus || !parsed.labData) {
          return {
            ok: false,
            error: 'JSON does not match the Research Intelligence Lab workspace schema.',
          };
        }
        const base = createInitialWorkspaceState();
        const merged: WorkspaceState = {
          ...base,
          ...parsed,
          moduleStatus: { ...base.moduleStatus, ...parsed.moduleStatus },
          labData: {
            ...base.labData,
            ...parsed.labData,
            hllr: {
              ...(base.labData.hllr || createInitialHllrState()),
              ...(parsed.labData?.hllr || {}),
            },
          },
          lastSavedAt: Date.now(),
        };
        setState(merged);
        try {
          window.localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(merged));
        } catch {
          // fallback handled cleanly
        }
        return {
          ok: true,
          summary: `Restored ${Object.keys(merged.sectionNotes).length} notes, ${merged.tasks.length} tasks, and ${merged.bookmarks.length} bookmarks.`,
        };
      } catch (e) {
        return {
          ok: false,
          error: e instanceof Error ? e.message : 'Unable to parse workspace JSON.',
        };
      }
    },
    [],
  );

  const resetWorkspace = useCallback(() => {
    const fresh = createInitialWorkspaceState();
    setState(fresh);
    try {
      window.localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
  }, []);

  const addSearchLogEntry = useCallback(
    (entry: Omit<SearchLogEntry, 'id'>) => {
      updateLabData((prev) => ({
        ...prev,
        stage5SearchLog: [
          ...prev.stage5SearchLog,
          { ...entry, id: 'sl-' + Date.now() },
        ],
      }));
    },
    [updateLabData],
  );

  const deleteSearchLogEntry = useCallback(
    (id: string) => {
      updateLabData((prev) => ({
        ...prev,
        stage5SearchLog: prev.stage5SearchLog.filter((e) => e.id !== id),
      }));
    },
    [updateLabData],
  );

  const addExtractionRow = useCallback(
    (row: Omit<ExtractionSourceRow, 'id'>) => {
      updateLabData((prev) => ({
        ...prev,
        stage6Sources: [
          ...prev.stage6Sources,
          { ...row, id: `SRC-${String(prev.stage6Sources.length + 1).padStart(2, '0')}` },
        ],
      }));
    },
    [updateLabData],
  );

  const updateExtractionRow = useCallback(
    (id: string, patch: Partial<ExtractionSourceRow>) => {
      updateLabData((prev) => ({
        ...prev,
        stage6Sources: prev.stage6Sources.map((r) => (r.id === id ? { ...r, ...patch } : r)),
      }));
    },
    [updateLabData],
  );

  const deleteExtractionRow = useCallback(
    (id: string) => {
      updateLabData((prev) => ({
        ...prev,
        stage6Sources: prev.stage6Sources.filter((r) => r.id !== id),
      }));
    },
    [updateLabData],
  );

  const updateCluster = useCallback(
    (id: string, patch: Partial<ThematicCluster>) => {
      updateLabData((prev) => ({
        ...prev,
        stage6Clusters: prev.stage6Clusters.map((c) => (c.id === id ? { ...c, ...patch } : c)),
      }));
    },
    [updateLabData],
  );

  const addCluster = useCallback(
    (cluster: ThematicCluster) => {
      updateLabData((prev) => ({
        ...prev,
        stage6Clusters: [...prev.stage6Clusters, cluster],
      }));
    },
    [updateLabData],
  );

  const addAiLogEntry = useCallback(
    (entry: Omit<AIUseLogEntry, 'id'>) => {
      updateLabData((prev) => ({
        ...prev,
        stage8AiLog: [{ ...entry, id: 'ailog-' + Date.now() }, ...prev.stage8AiLog],
      }));
    },
    [updateLabData],
  );

  const deleteAiLogEntry = useCallback(
    (id: string) => {
      updateLabData((prev) => ({
        ...prev,
        stage8AiLog: prev.stage8AiLog.filter((e) => e.id !== id),
      }));
    },
    [updateLabData],
  );

  const addFailureRecord = useCallback(
    (entry: Omit<FailureRecord, 'id'>) => {
      updateLabData((prev) => ({
        ...prev,
        stage10Failures: [
          ...prev.stage10Failures,
          { ...entry, id: `FAIL-${String(prev.stage10Failures.length + 1).padStart(2, '0')}` },
        ],
      }));
    },
    [updateLabData],
  );

  const toggleFailureStatus = useCallback(
    (id: string) => {
      updateLabData((prev) => ({
        ...prev,
        stage10Failures: prev.stage10Failures.map((f) =>
          f.id === id ? { ...f, status: f.status === 'Open' ? 'Mitigated' : 'Open' } : f,
        ),
      }));
    },
    [updateLabData],
  );

  return (
    <WorkspaceContext.Provider
      value={{
        state,
        storageAvailable,
        setTheme,
        navigateTo,
        setModuleStatus,
        toggleBookmark,
        isBookmarked,
        setChecklistItem,
        resetChecklist,
        setSectionNote,
        addTask,
        toggleTask,
        deleteTask,
        addQuestion,
        toggleQuestionResolved,
        deleteQuestion,
        upsertDecision,
        deleteDecision,
        saveQuery,
        deleteQuery,
        setExerciseAnswer,
        setQuizScore,
        updateLabData,
        exportWorkspaceJson,
        importWorkspaceJson,
        resetWorkspace,
        addSearchLogEntry,
        deleteSearchLogEntry,
        addExtractionRow,
        updateExtractionRow,
        deleteExtractionRow,
        updateCluster,
        addCluster,
        addAiLogEntry,
        deleteAiLogEntry,
        addFailureRecord,
        toggleFailureStatus,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
};

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return ctx;
}
