export type HllrLayerId = 'L1' | 'L2' | 'L3' | 'L4' | 'L5' | 'L6' | 'L7' | 'L8' | 'L9';

export type OperationalSpineId = 'epistemic' | 'computational' | 'governance';

export type AiOperationalRoleId =
  | 'search'
  | 'analytical'
  | 'methodological'
  | 'coding'
  | 'reasoning'
  | 'agentic'
  | 'decision-maker';

export interface HllrLayerSpec {
  id: HllrLayerId;
  number: number;
  name: string;
  spine: OperationalSpineId;
  spineLabel: string;
  coreQuestion: string;
  operationalFunction: string;
  theoreticalFoundations: string[];
  establishedTechniques: string[];
  commonMistakes: string[];
  permissibleAiRoles: AiOperationalRoleId[];
  nonDelegableHumanDecision: string;
  rilLinks: {
    routeId: string;
    sectionId?: string;
    label: string;
  }[];
}

export interface EpistemicStanceSpec {
  id: string;
  tradition: string;
  ontology: string;
  epistemology: string;
  compatibleLogics: string[];
  incompatibleSyncretism: string;
  guidance: string;
}

export interface QuantMethodRow {
  id: string;
  method: string;
  dataStructure: string;
  coreAssumption: string;
  commonPitfall: string;
  rPackage: string;
  pythonPackage: string;
}

export interface MlParadigmRow {
  id: string;
  paradigm: string;
  architecture: string;
  supervision: string;
  strengths: string;
  limitations: string;
  primaryUseCase: string;
}

export interface AiTechniqueSpec {
  id: string;
  number: number;
  name: string;
  layerScope: HllrLayerId;
  aiRole: AiOperationalRoleId;
  purpose: string;
  failureMode: string;
  humanVerificationRule: string;
}

export type TechniqueFamilyId =
  | 'literature'
  | 'conceptual'
  | 'critical'
  | 'qca-mixed'
  | 'quant-text-network'
  | 'synthesis-validation';

export interface TechniqueFamilySpec {
  id: TechniqueFamilyId;
  title: string;
  layers: HllrLayerId[];
  coreLogic: string;
  representativeMethods: string[];
  failureBoundary: string;
}

export type WorkedCaseId =
  | 'un-voting'
  | 'displacement-bangladesh'
  | 'digital-mobilization'
  | 'ipe-sanctions'
  | 'multi-layered-slr';

export interface UnitAssertionSpec {
  id: string;
  label: string;
  type: 'rowCountMin' | 'rowCountExact' | 'requiredColumns' | 'uniqueKey' | 'noNullColumns' | 'stdoutContains';
  expectedNumber?: number;
  columns?: string[];
  keyColumn?: string;
  substring?: string;
}

export interface WorkedCaseSpec {
  id: WorkedCaseId;
  number: number;
  title: string;
  disciplineFocus: string;
  epistemologicalStance: string;
  researchQuestion: string;
  activeLayers: HllrLayerId[];
  datasetName: string;
  datasetSourceNote: string;
  tableName: string;
  columns: string[];
  rows: Record<string, string | number | boolean | null>[];
  layerWalkthrough: { layer: HllrLayerId; action: string }[];
  methodologicalGuardrail: string;
  sqlScript: string;
  pythonScript: string;
  rScript: string;
  quartoTemplate: string;
  assertions: UnitAssertionSpec[];
  chartType: 'line-alignment' | 'bar-admin2' | 'polarity-compare' | 'sanctions-panel' | 'prisma-funnel';
}

export type SkillLevelId = 'L1' | 'L2' | 'L3' | 'L4' | 'L5';

export interface SkillLevelSpec {
  id: SkillLevelId;
  levelNumber: number;
  title: string;
  focus: string;
  prerequisites: string[];
  targetCompetencies: string[];
  validationMilestone: string;
  language: 'sql' | 'python';
  tableName: string;
  columns: string[];
  sampleRows: Record<string, string | number | boolean | null>[];
  starterCode: string;
  solutionCode: string;
  assertions: UnitAssertionSpec[];
}

export interface MathDependencyRow {
  id: string;
  domain: string;
  formalization: string;
  rLibraries: string;
  pythonLibraries: string;
  minimumCheck: string;
}

export interface SlrStage15Spec {
  stage: number;
  name: string;
  layer: HllrLayerId;
  governingStandard: 'JBI / Cochrane Conduct' | 'PRISMA 2020 / PRISMA-S Reporting' | 'Human Governance Gate';
  outputArtifact: string;
  criticalCheck: string;
}

export interface SixGateValidationSpec {
  gateNumber: number;
  id: string;
  name: string;
  question: string;
  passCondition: string;
  failAction: string;
}

export interface ErrorVectorSpec {
  id: string;
  number: number;
  name: string;
  layer: HllrLayerId;
  failureMechanism: string;
  mitigatedByStep: number;
}

export interface TenStepVerificationSpec {
  stepNumber: number;
  id: string;
  title: string;
  protocolAction: string;
  blocksErrorVectors: number[];
  nonDelegableCheck: string;
}

export interface AiRoleSpec {
  id: AiOperationalRoleId;
  number: number;
  name: string;
  allowed: boolean;
  permissibleTasks: string[];
  prohibitedActions: string[];
  mandatoryVerification: string;
}

export interface HllrWorkspaceState {
  activeSubTab: 'architecture' | 'cases' | 'techniques' | 'pathway' | 'governance';
  selectedLayerId: HllrLayerId;
  selectedCaseId: WorkedCaseId;
  selectedSkillLevel: SkillLevelId;
  selectedAiRole: Exclude<AiOperationalRoleId, 'decision-maker'>;
  selectedEpistemicStanceId: string;
  sixGateScores: Record<string, 'pass' | 'revise' | 'pending'>;
  sixGateNotes: Record<string, string>;
  tenStepChecks: Record<string, boolean>;
  preSubmissionChecks: Record<string, boolean>;
  completedSkillLevels: Record<string, boolean>;
  caseScriptEdits: Record<string, string>;
  skillScriptEdits: Record<string, string>;
}
