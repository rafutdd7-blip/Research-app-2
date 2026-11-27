import type { ContentBlock, ExtractedDoc, InlineRun } from '../types/content';
import { CURRICULUM_MODULES } from './curriculum';
import { MASTER_GLOSSARY } from './glossary';
import { MODULE_CLASS_NOTES } from './classNotes';
import { TECH_PHILOSOPHY_ITEMS } from '../components/common/TechPhilosophyExplorer';
import dashboardDoc from './extracted/dashboard.json';
import masterBnDoc from './extracted/master_bn.json';
import masterEnDoc from './extracted/master_en.json';
import m02EnvDoc from './extracted/m02_env.json';
import m02Phase01Doc from './extracted/m02_phase01.json';
import m03Doc from './extracted/m03_stages12.json';
import m04ProblemDoc from './extracted/m04_problem.json';
import m04PuzzleDoc from './extracted/m04_puzzle.json';
import m05ConfigDoc from './extracted/m05_config.json';
import m05SearchDoc from './extracted/m05_search.json';
import m06Doc from './extracted/m06_mapping.json';
import m07Doc from './extracted/m07_rlab.json';
import m08Doc from './extracted/m08_governance.json';
import m10ArmEDoc from './extracted/m10_arm_e.json';

export const EXTRACTED_DOCS = {
  dashboard: dashboardDoc as ExtractedDoc,
  master_bn: masterBnDoc as ExtractedDoc,
  master_en: masterEnDoc as ExtractedDoc,
  m02_env: m02EnvDoc as ExtractedDoc,
  m02_phase01: m02Phase01Doc as ExtractedDoc,
  m03_stages12: m03Doc as ExtractedDoc,
  m04_problem: m04ProblemDoc as ExtractedDoc,
  m04_puzzle: m04PuzzleDoc as ExtractedDoc,
  m05_config: m05ConfigDoc as ExtractedDoc,
  m05_search: m05SearchDoc as ExtractedDoc,
  m06_mapping: m06Doc as ExtractedDoc,
  m07_rlab: m07Doc as ExtractedDoc,
  m08_governance: m08Doc as ExtractedDoc,
  m10_arm_e: m10ArmEDoc as ExtractedDoc,
};

export interface SearchHit {
  id: string;
  kind: 'module' | 'section' | 'glossary';
  moduleId: string;
  sectionId?: string;
  title: string;
  subtitle: string;
  snippet: string;
  searchText: string;
}

function runsToText(runs: InlineRun[]): string {
  return runs.map((r) => r.text).join('');
}

function blocksToText(blocks: ContentBlock[]): string {
  const parts: string[] = [];
  for (const b of blocks) {
    if (b.type === 'heading' || b.type === 'paragraph') {
      parts.push(runsToText(b.runs));
    } else if (b.type === 'list') {
      b.items.forEach((it) => parts.push(runsToText(it)));
    } else if (b.type === 'table') {
      parts.push(b.headers.join(' '));
      b.rows.forEach((row) => row.forEach((cell) => parts.push(runsToText(cell))));
    } else if (b.type === 'code' || b.type === 'prompt') {
      parts.push((b.label || '') + ' ' + b.code);
    } else if (b.type === 'callout' || b.type === 'subcard' || b.type === 'card') {
      parts.push(blocksToText(b.blocks));
    } else if (b.type === 'accordion') {
      parts.push(b.title + ' ' + (b.subtitle || '') + ' ' + blocksToText(b.blocks));
    } else if (b.type === 'grid') {
      parts.push(blocksToText(b.items));
    } else if (b.type === 'checklist') {
      parts.push(b.items.join(' '));
    } else if (b.type === 'glossary') {
      b.items.forEach((g) => parts.push(g.term + ' ' + g.definition));
    } else if (b.type === 'tree') {
      parts.push(b.content);
    }
  }
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

const DOC_TO_MODULE: { doc: ExtractedDoc; moduleId: string; sectionAnchor?: string }[] = [
  { doc: EXTRACTED_DOCS.dashboard, moduleId: 'dashboard' },
  { doc: EXTRACTED_DOCS.master_bn, moduleId: 'm01', sectionAnchor: 'm01-corpus' },
  { doc: EXTRACTED_DOCS.m02_env, moduleId: 'm02', sectionAnchor: 'm02-inventory' },
  { doc: EXTRACTED_DOCS.m02_phase01, moduleId: 'm02', sectionAnchor: 'm02-phase01' },
  { doc: EXTRACTED_DOCS.m03_stages12, moduleId: 'm03', sectionAnchor: 'm03-verbatim' },
  { doc: EXTRACTED_DOCS.m04_problem, moduleId: 'm04', sectionAnchor: 'm04-puzzle' },
  { doc: EXTRACTED_DOCS.m04_puzzle, moduleId: 'm04', sectionAnchor: 'm04-puzzle' },
  { doc: EXTRACTED_DOCS.m05_config, moduleId: 'm05', sectionAnchor: 'm05-verbatim' },
  { doc: EXTRACTED_DOCS.m05_search, moduleId: 'm05', sectionAnchor: 'm05-verbatim' },
  { doc: EXTRACTED_DOCS.m06_mapping, moduleId: 'm06', sectionAnchor: 'm06-verbatim' },
  { doc: EXTRACTED_DOCS.m07_rlab, moduleId: 'm07', sectionAnchor: 'm07-verbatim' },
  { doc: EXTRACTED_DOCS.m08_governance, moduleId: 'm08', sectionAnchor: 'm08-verbatim' },
  { doc: EXTRACTED_DOCS.m10_arm_e, moduleId: 'm10', sectionAnchor: 'm10-verbatim' },
];

let cachedIndex: SearchHit[] | null = null;

export function getSearchIndex(): SearchHit[] {
  if (cachedIndex) return cachedIndex;

  const hits: SearchHit[] = [];

  for (const mod of CURRICULUM_MODULES) {
    hits.push({
      id: `mod-${mod.id}`,
      kind: 'module',
      moduleId: mod.id,
      title: `${mod.number === '00' ? 'Dashboard' : `Module ${mod.number}`}: ${mod.title}`,
      subtitle: mod.bilingualTitle,
      snippet: mod.summary,
      searchText: `${mod.title} ${mod.bilingualTitle} ${mod.category} ${mod.stageMapping} ${mod.summary} ${mod.expectedOutput}`.toLowerCase(),
    });
  }

  for (const g of MASTER_GLOSSARY) {
    hits.push({
      id: `gloss-${g.term}`,
      kind: 'glossary',
      moduleId: 'm01',
      sectionId: 'm01-glossary',
      title: `Glossary: ${g.term}`,
      subtitle: g.category,
      snippet: g.definition,
      searchText: `${g.term} ${g.category} ${g.definition}`.toLowerCase(),
    });
  }

  for (const tp of TECH_PHILOSOPHY_ITEMS) {
    hits.push({
      id: `phil-${tp.id}`,
      kind: 'section',
      moduleId: 'm01',
      sectionId: 'm01-philosophy',
      title: `Philosophy: ${tp.technicalStep}`,
      subtitle: `${tp.philosophyTitle} · ${tp.moduleLabel}`,
      snippet: `${tp.rationale} Failure prevented: ${tp.failurePrevented}`,
      searchText: `${tp.technicalStep} ${tp.philosophyTitle} ${tp.banglaSummary} ${tp.rationale} ${tp.failurePrevented} ${tp.category}`.toLowerCase(),
    });
  }

  for (const cn of MODULE_CLASS_NOTES) {
    hits.push({
      id: `note-${cn.moduleId}`,
      kind: 'section',
      moduleId: cn.moduleId,
      title: `Class Notes: ${cn.title}`,
      subtitle: `Beginner Guide & Pre-Automation Gate`,
      snippet: `${cn.beginnerGoalEn} ${cn.plainAnalogy}`,
      searchText: `${cn.title} ${cn.beginnerGoalEn} ${cn.beginnerGoalBn} ${cn.plainAnalogy} ${cn.howToGuideSteps.join(' ')} ${cn.requiredArtifact}`.toLowerCase(),
    });
  }

  for (const entry of DOC_TO_MODULE) {
    const mod = CURRICULUM_MODULES.find((m) => m.id === entry.moduleId);
    entry.doc.sections.forEach((sec) => {
      const bodyTxt = blocksToText(sec.blocks);
      hits.push({
        id: `sec-${entry.moduleId}-${entry.doc.sourceFile}-${sec.id}`,
        kind: 'section',
        moduleId: entry.moduleId,
        sectionId: entry.sectionAnchor || sec.id,
        title: sec.title || sec.id,
        subtitle: `${mod ? mod.shortTitle : entry.moduleId} · ${sec.kicker || entry.doc.docTitle}`,
        snippet: (sec.lede ? sec.lede + ' — ' : '') + bodyTxt.slice(0, 200),
        searchText: `${sec.title} ${sec.kicker || ''} ${sec.lede || ''} ${bodyTxt}`.toLowerCase(),
      });
    });
  }

  cachedIndex = hits;
  return hits;
}
