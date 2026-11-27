export interface CanonicalMigrationSubsetInput {
  projects?: unknown[];
  researchPlans?: unknown[];
  planVersions?: unknown[];
  gateDecisions?: unknown[];
  rawThoughts?: unknown[];
  seedSources?: unknown[];
}

export const MIGRATED_SQLITE_STORES = [
  'projects',
  'researchPlans',
  'planVersions',
  'gateDecisions',
  'rawThoughts',
  'seedSources',
] as const;

export const LOCAL_ONLY_IDB_STORES = [
  'moduleProgress',
  'personalNotes',
  'bookmarks',
  'tasks',
  'searchLogs',
  'livingManuals',
  'updateProposals',
  'approvalRecords',
  'localAuditRecords',
  'backupMetadata',
  'appSettings',
  'pendingOperations',
  'radarDiscoveries',
  'strategicMemory',
  'workingHypotheses',
  'autonomousTasks',
  'postTaskEvaluations',
  'updateHistory',
  'connectorLogs',
  'captureInbox',
  'aiExecutionLogs',
  'localToolChecks',
] as const;

function canonicalizeValue(value: unknown): unknown {
  if (value === null || typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => (item === undefined ? null : canonicalizeValue(item)));
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    const keys = Object.keys(value as Record<string, unknown>).sort();
    for (const k of keys) {
      const v = (value as Record<string, unknown>)[k];
      if (v !== undefined) {
        out[k] = canonicalizeValue(v);
      }
    }
    return out;
  }
  return null;
}

export function canonicalSerializeMigrationPayload(input: CanonicalMigrationSubsetInput): string {
  const normalized = {
    projects: Array.isArray(input.projects) ? input.projects : [],
    researchPlans: Array.isArray(input.researchPlans) ? input.researchPlans : [],
    planVersions: Array.isArray(input.planVersions) ? input.planVersions : [],
    gateDecisions: Array.isArray(input.gateDecisions) ? input.gateDecisions : [],
    rawThoughts: Array.isArray(input.rawThoughts) ? input.rawThoughts : [],
    seedSources: Array.isArray(input.seedSources) ? input.seedSources : [],
  };
  return JSON.stringify(canonicalizeValue(normalized));
}
