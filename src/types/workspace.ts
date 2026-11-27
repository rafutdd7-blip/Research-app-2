import type { HllrWorkspaceState } from './hllr';

export type ModuleProgressStatus =
  | 'NOT_STARTED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'NEEDS_REVISION';

export type EvidenceStatusType =
  | 'ai-generated'
  | 'researcher-proposed'
  | 'source-supported'
  | 'unverified'
  | 'human-approved'
  | 'evidence-gap'
  | 'research-gap';

export interface WorkspaceBookmark {
  id: string;
  moduleId: string;
  sectionId?: string;
  title: string;
  timestamp: number;
}

export interface WorkspaceRecent {
  moduleId: string;
  sectionId?: string;
  title: string;
  timestamp: number;
}

export interface WorkspaceTask {
  id: string;
  text: string;
  moduleId: string;
  done: boolean;
  createdAt: number;
}

export interface UnresolvedQuestion {
  id: string;
  question: string;
  moduleId: string;
  resolved: boolean;
  createdAt: number;
}

export interface DecisionRecord {
  id: string;
  stage: string;
  item: string;
  status: 'Keep' | 'Revise' | 'Reject' | 'Review';
  rationale: string;
  updatedAt: number;
}

export interface SavedQuery {
  id: string;
  name: string;
  framework: string;
  query: string;
  notes: string;
  createdAt: number;
}

export interface FacetTerm {
  text: string;
  status: 'ai' | 'researcher' | 'source' | 'validated' | 'rejected';
}

export interface SearchLogEntry {
  id: string;
  db: string;
  date: string;
  records: number;
  format: string;
  query: string;
  filters: string;
}

export interface ExtractionSourceRow {
  id: string;
  citation: string;
  context: string;
  method: 'Qualitative' | 'Quantitative' | 'Mixed' | 'Not reported';
  extraction: string;
  pageAnchor: string;
  verifiedByHuman: boolean;
  status: 'AI-proposed' | 'Needs verification' | 'Verified by human';
}

export interface ThematicCluster {
  id: string;
  name: string;
  def: string;
  inc: string;
  exc: string;
  sources: string[];
  confidence: 'Preliminary' | 'Reviewed' | 'Validated';
  overlap: string;
}

export interface AIUseLogEntry {
  id: string;
  date: string;
  stage: string;
  tool: string;
  version: string;
  task: string;
  promptSummary: string;
  verification: string;
  approvedByHuman: boolean;
}

export interface FailureRecord {
  id: string;
  stage: string;
  failureType: string;
  description: string;
  remediation: string;
  status: 'Open' | 'Mitigated';
}

export interface LabDataState {
  accessAudit: Record<string, string>;
  deploymentTier: 'Beginner' | 'Intermediate' | 'Advanced';
  configSheet: Record<string, string>;
  stage3Decisions: Record<string, string>;
  stage4ProtocolLocks: Record<string, boolean>;
  stage5TrackA: {
    applicable: string;
    purpose: string;
    evidence: string;
    unit: string;
    design: string;
    deferReason: string;
  };
  stage5Approach: string;
  stage5Facets: Record<string, FacetTerm[]>;
  stage5Layers: {
    profile: string | null;
    selected: Record<
      string,
      { checked: boolean; rationale: string; concepts: string; status: 'essential' | 'optional' }
    >;
  };
  stage5SearchLog: SearchLogEntry[];
  stage5Prisma: {
    identified: number;
    duplicates: number;
    screenedExcluded: number;
    fullTextExcluded: number;
    included: number;
  };
  stage6Sources: ExtractionSourceRow[];
  stage6Clusters: ThematicCluster[];
  stage7DupDecisions: Record<string, string>;
  stage8AiLog: AIUseLogEntry[];
  stage10Confusion: { tp: number; fp: number; tn: number; fn: number };
  stage10Failures: FailureRecord[];
  hllr?: HllrWorkspaceState;
}

export interface WorkspaceState {
  version: number;
  theme: 'light' | 'dark';
  activeModuleId: string;
  activeSectionId: string | null;
  lastSavedAt: number;
  moduleStatus: Record<string, ModuleProgressStatus>;
  visitedModules: string[];
  recentSections: WorkspaceRecent[];
  bookmarks: WorkspaceBookmark[];
  checklists: Record<string, Record<string, boolean>>;
  sectionNotes: Record<string, string>;
  tasks: WorkspaceTask[];
  unresolvedQuestions: UnresolvedQuestion[];
  decisions: DecisionRecord[];
  savedQueries: SavedQuery[];
  exerciseAnswers: Record<string, string>;
  quizScores: Record<string, { score: number; total: number }>;
  labData: LabDataState;
}
