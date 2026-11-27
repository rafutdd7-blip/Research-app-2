import type { EvidenceStatusType } from '../types/workspace';

export interface ModuleDefinition {
  id: string;
  number: string;
  title: string;
  shortTitle: string;
  bilingualTitle: string;
  category: string;
  stageMapping: string;
  expectedOutput: string;
  summary: string;
  sourceFiles: string[];
  sections: { id: string; label: string }[];
}

export const CURRICULUM_MODULES: ModuleDefinition[] = [
  {
    id: 'dashboard',
    number: '00',
    title: 'Research Intelligence Lab — Dashboard',
    shortTitle: 'Dashboard',
    bilingualTitle: 'গবেষণা কর্মপ্রবাহ ড্যাশবোর্ড',
    category: 'Workspace',
    stageMapping: 'Overview of 6-Stage Conceptual Funnel & 10-Module Learning Sequence',
    expectedOutput: 'Active Learning Map & Workspace Progress Tracker',
    summary:
      'Central academic research operating environment uniting conceptual design, search configuration, synthesis, R computation, governance, and comparative evaluation.',
    sourceFiles: ['deepseek_html_20261123_f5e255_d20a7bb9.html'],
    sections: [
      { id: 'overview', label: 'Workspace Overview & Progress' },
      { id: 'outcomes', label: 'Learning Outcomes' },
      { id: 'workflow', label: 'Six-Stage Conceptual Funnel' },
      { id: 'architecture', label: 'Three-Layer Research Architecture' },
      { id: 'responsibility', label: 'Human–AI Responsibility' },
      { id: 'outputs', label: 'Outputs & 8-Folder Explorer' },
      { id: 'modules-dir', label: '10-Module Curriculum Directory' },
      { id: 'worked-example', label: 'Bangladesh Worked Example' },
      { id: 'references', label: 'Methodological Foundations' },
    ],
  },
  {
    id: 'm01',
    number: '01',
    title: 'Research Foundations & Conceptual Design',
    shortTitle: 'M01 · Foundations',
    bilingualTitle: 'গবেষণা ভিত্তি, এপিস্টেমোলজি এবং ফ্রেমওয়ার্ক',
    category: 'Foundation',
    stageMapping: 'Pre-Stage Orientation & Master Epistemological Framework',
    expectedOutput: 'Question Framework Choice, Evidence Status Literacy & Master Reference',
    summary:
      'Epistemological, conceptual, and methodological foundations for Generative AI-assisted systematic literature reviews: PICO/PCC/SPIDER/PEO, 6-step Human–AI collaboration cycle, 7 evidence provenance labels, and master glossary.',
    sourceFiles: [
      'deepseek_html_20261123_58b2fb_4e5995ff.html',
      'deepseek_html_20261123_28b4da_121b6195.html',
    ],
    sections: [
      { id: 'm01-paradigms', label: 'Epistemology & Review Paradigms' },
      { id: 'm01-frameworks', label: 'Question Framework Selector' },
      { id: 'm01-loop', label: '6-Step Human–AI Collaboration Loop' },
      { id: 'm01-philosophy', label: 'Philosophy Behind Technical Steps' },
      { id: 'm01-provenance', label: 'Evidence Provenance Taxonomy' },
      { id: 'm01-glossary', label: 'Master Research Glossary' },
      { id: 'm01-quiz', label: 'Foundations Knowledge Check' },
      { id: 'm01-corpus', label: 'Complete Bilingual Master Guide Reference' },
    ],
  },
  {
    id: 'm02',
    number: '02',
    title: 'Research Environment & Project Architecture',
    shortTitle: 'M02 · Environment',
    bilingualTitle: 'গবেষণা পরিবেশ: টুল নির্বাচন থেকে পুনরুৎপাদনযোগ্য ওয়ার্কস্পেস',
    category: 'Setup',
    stageMapping: 'Phase 0 (Tool Stack) & Phase 1 (Reproducible Project Architecture)',
    expectedOutput: 'Functional Research Workspace & Configuration Choice Sheet',
    summary:
      'Tool inventory across 6 categories, institutional access audit, deployment tier selection (Beginner / Intermediate / Advanced), 8-folder template, R + renv bootstrap, Zotero + Better BibTeX, Git + .Renviron secrets, and 14-item readiness audit.',
    sourceFiles: [
      'deepseek_html_20261123_f5bbbf_49cb1207.html',
      'deepseek_html_20261123_243ae8_4891d5b8.html',
    ],
    sections: [
      { id: 'm02-access', label: 'Institutional Access Audit & Deployment Tier' },
      { id: 'm02-config', label: 'Config Choice Sheet & 8-Folder Explorer' },
      { id: 'm02-quiz', label: 'Environment Knowledge Check & 14-Item Audit' },
      { id: 'm02-phase01', label: 'Phase 0 & Phase 1 Complete Setup Guide' },
      { id: 'm02-inventory', label: 'Tool Inventory, Worked Setup & Troubleshooting' },
    ],
  },
  {
    id: 'm03',
    number: '03',
    title: 'Subject Mapping & Scope',
    shortTitle: 'M03 · Stages 1–2',
    bilingualTitle: 'বিস্তৃত আগ্রহ থেকে গবেষণার ক্ষেত্র: Subject Area → Research Area',
    category: 'Research Scope',
    stageMapping: 'Funnel Stage 1 (Subject Area) & Stage 2 (Research Area)',
    expectedOutput: 'Vocabulary Map, Decision Log & Locked Scope Matrix',
    summary:
      'Subject mapping, interdisciplinary vocabulary building, Keep/Revise/Reject/Review discipline filtering, Broad vs Narrow comparison, Scope Statement Builder, progressive Bangladesh worked example, and Exercises A–D.',
    sourceFiles: ['deepseek_html_20261123_1ae9c4_d70c3105.html'],
    sections: [
      { id: 'm03-concept-lab', label: 'Concept Vocabulary & Decision Workbench' },
      { id: 'm03-scope-builder', label: 'Scope Statement Builder & Progression' },
      { id: 'm03-exercises', label: 'Interactive Exercises A–D & Quiz' },
      { id: 'm03-verbatim', label: 'Full Stages 1–2 Bilingual Curriculum' },
    ],
  },
  {
    id: 'm04',
    number: '04',
    title: 'Problem, Puzzle & Research Protocol',
    shortTitle: 'M04 · Stages 3–4',
    bilingualTitle: 'সমস্যা-ক্ষেত্র, Analytical Puzzle এবং গবেষণা-প্রশ্ন নির্ধারণ',
    category: 'Problem Design',
    stageMapping: 'Funnel Stage 3 (Problem Area) & Stage 4 (Problem Identification)',
    expectedOutput: 'Analytical Puzzle, Validated Gap Statement & Locked Problem Formulation',
    summary:
      '5-dimension problem exploration, 5 analytical puzzle types, Weak vs Strong Gap Tester, 4-part problem formulation workspace, Question Converter & Candidate Evaluator, Devil’s Advocate AI critique, 6 feedback loops, and 5-Gate Gap Radar Lab.',
    sourceFiles: [
      'deepseek_html_20261123_75e322_b1d242c5.html',
      'deepseek_html_20261123_717264_a1af757a.html',
    ],
    sections: [
      { id: 'm04-tension', label: '5 Problem Dimensions & Puzzle Typology' },
      { id: 'm04-gap-tester', label: 'Weak vs Strong Gap Tester & 5-Gate Radar' },
      { id: 'm04-question-lock', label: 'Question Converter, Protocol Lock & Feedback Loops' },
      { id: 'm04-continuous-example', label: 'Continuous Bangladesh Worked Example' },
      { id: 'm04-puzzle', label: 'Stages 3–4 Complete Source References' },
    ],
  },
  {
    id: 'm05',
    number: '05',
    title: 'Literature Search & Screening',
    shortTitle: 'M05 · Stage 5',
    bilingualTitle: 'গবেষণা-নকশা, রিভিউ কনফিগারেশন, অনুসন্ধান ও স্ক্রিনিং',
    category: 'Design & Search',
    stageMapping: 'Funnel Stage 5 (Design/Configuration) + Operational Search & Screening',
    expectedOutput: 'Track A/B Configuration, Facets, Layers, Boolean String, Search Log & PRISMA Flow',
    summary:
      'Explicit separation between Track A (Empirical Research Design) and Track B (Literature Review Configuration), topic decomposition facets, 10 adaptive literature layers, Boolean string builder, ≥90% benchmark recall check, EC1–EC6, Search Log CSV export, Kappa calculator, and PRISMA 2020 Flow validator.',
    sourceFiles: [
      'deepseek_html_20261124_1a4d15_c5872105.html',
      'deepseek_html_20261123_29ccf5_afe26cf9.html',
      'deepseek_html_20261124_29ccf5_afe26cf9.html',
    ],
    sections: [
      { id: 'm05-tracks', label: 'Track A (Empirical) vs Track B (Review)' },
      { id: 'm05-facets-layers', label: 'Facet Builder, Boolean & 10 Adaptive Layers' },
      { id: 'm05-prisma', label: 'Search Log, Kappa Calculator & PRISMA Flow' },
      { id: 'm05-verbatim', label: 'Stage 5 Configuration & Search Full Texts' },
    ],
  },
  {
    id: 'm06',
    number: '06',
    title: 'Evidence Mapping & Synthesis',
    shortTitle: 'M06 · Stage 6',
    bilingualTitle: 'লিটারেচার ম্যাপ, তথ্য নিষ্কাশন ও বিশ্লেষণাত্মক সংশ্লেষণ',
    category: 'Synthesis',
    stageMapping: 'Funnel Stage 6 (Literature Mapping)',
    expectedOutput: 'Verified Extraction Matrix, Thematic Clusters, Concept SVG & Gap Map',
    summary:
      'Editable Literature Extraction Matrix with Page-Level Anchoring & verified_by_human gate, multi-label Thematic Cluster Builder, interactive SVG Concept Relationship Map, auto-computed Context × Method matrix, Paradigm Flattening guard, 3 gap types, R Lab exercises, and Bangladesh handoff.',
    sourceFiles: ['deepseek_html_20261124_edf3c7_39a18145.html'],
    sections: [
      { id: 'm06-extraction', label: 'Editable Extraction Matrix (Page-Anchor Gate)' },
      { id: 'm06-clusters-map', label: 'Clusters, SVG Concept Map & Context × Method Matrix' },
      { id: 'm06-verbatim', label: 'Full Stage 6 Literature Mapping Curriculum' },
    ],
  },
  {
    id: 'm07',
    number: '07',
    title: 'R Programming Lab',
    shortTitle: 'M07 · R Lab',
    bilingualTitle: 'R রিসার্চ ল্যাবরেটরি: লিটারেচার ডেটা থেকে পুনরুৎপাদনযোগ্য বিশ্লেষণ',
    category: 'Computation',
    stageMapping: 'Computational Pipeline Across Discovery, Dedup, Bibliometrics & Quarto',
    expectedOutput: 'Reproducible R Scripts, Duplicate Decision Register & Capstone Readiness',
    summary:
      'Complete 14-section R computational lab with Beginner/Intermediate/Advanced path filter, copyable & editable R scripts with expandable line explanations and clearly badged SIMULATED previews, draggable Bibliometric Network Graph, Duplicate Decision Register, Error Clinic, and AI R Assistant Protocol.',
    sourceFiles: [
      'deepseek_html_20261124_43a691_79bbb943.html',
      'deepseek_html_20261124_013630_71eb828c.html',
      'deepseek_html_20261124_d9c785_61f16f81.html',
      'deepseek_html_20261124_d789a0_9dd51d05.html',
    ],
    sections: [
      { id: 'm07-dedup', label: 'Duplicate Audit Register & Bibliometric Graph' },
      { id: 'm07-capstone', label: '8-Step R Workflow Capstone Checklist' },
      { id: 'm07-verbatim', label: 'Full R Laboratory & Editable Previews' },
    ],
  },
  {
    id: 'm08',
    number: '08',
    title: 'Research Governance, Ethics & AI Accountability',
    shortTitle: 'M08 · Governance',
    bilingualTitle: 'গভর্নেন্স, নৈতিকতা এবং গবেষণার অখণ্ডতা',
    category: 'Governance',
    stageMapping: 'Cross-Cutting Evidence Governance, RBAC, Verification & Disclosure',
    expectedOutput: 'AI Use Disclosure Log, Verification Record & 11-Item Governance Audit',
    summary:
      'Human–AI Responsibility Matrix, editable AI Use Log & formatted disclosure generator, 3-step Citation Verification Simulator, Data Safety & Privacy Decision Tool, RBAC directory inspector, Integrity Incident Response, Case Study, and 11-item Governance Readiness Assessment.',
    sourceFiles: ['deepseek_html_20261124_28828f_8f57dff8.html'],
    sections: [
      { id: 'm08-matrix-log', label: 'Responsibility Matrix & AI Use Disclosure Log' },
      { id: 'm08-simulators', label: 'Citation Simulator, Data Privacy & Folder RBAC' },
      { id: 'm08-checklist', label: 'Governance Readiness Checklist' },
      { id: 'm08-verbatim', label: 'Full Module 08 Governance & Policy Curriculum' },
    ],
  },
  {
    id: 'm09',
    number: '09',
    title: 'Final Checklist & Research Quality Assurance',
    shortTitle: 'M09 · QA & Audit',
    bilingualTitle: 'চূড়ান্ত চেকলিস্ট এবং গবেষণার মান নিশ্চয়তা',
    category: 'Quality Control',
    stageMapping: 'End-to-End Methodological Verification & Evidence Traceability Audit',
    expectedOutput: 'Exportable Quality Assurance Report, Traceability Check & Issue Register',
    summary:
      'Master 10-item Execution Checklist, cross-module completion aggregator across Modules 01–10, verified_by_human traceability audit, unresolved question/task register, missing-artifact checker, and printable/Markdown QA report export.',
    sourceFiles: [
      'deepseek_html_20261123_58b2fb_4e5995ff.html',
      'deepseek_html_20261123_f5e255_d20a7bb9.html',
    ],
    sections: [
      { id: 'm09-audit', label: 'Live Evidence Traceability Audit & Export' },
      { id: 'm09-master-checklist', label: 'Master 10-Item SLR & R Execution Checklist' },
      { id: 'm09-matrix', label: 'Curriculum Progress Aggregator (M01–M10)' },
    ],
  },
  {
    id: 'm10',
    number: '10',
    title: 'Comparative AI Evaluation & Research Validation Framework',
    shortTitle: 'M10 · Evaluation & Arm E',
    bilingualTitle: 'তুলনামূলক মূল্যায়ন কাঠামো এবং Arm E আর্কিটেকচার',
    category: 'Evaluation',
    stageMapping: 'Comparative Validation, Metrics Calibration & 5-Stage Arm E Design',
    expectedOutput: 'Evaluated Metrics Sheet, Failure Register & Arm E Audit Checklist',
    summary:
      'Part A provides interactive Confusion Matrix & Metrics calculator (Precision, Recall, Specificity, F1 with zero-denominator N/A handling), Qualitative Rubric, and Failure Register. Part B embeds the complete 17-section Arm E Five-Stage, Human-in-the-Loop, Evidence-Governed Architecture.',
    sourceFiles: [
      'deepseek_html_20261125_76b84c_1865646c.html',
      'deepseek_html_20261124_76b84c_1865646c.html',
    ],
    sections: [
      { id: 'm10-part-a', label: 'Part A · Confusion Matrix & Failure Register' },
      { id: 'm10-arm-e', label: 'Part B · Arm E Diagram, Dual Check & Walkthrough' },
      { id: 'm10-audit-checklist', label: 'Arm E 12-Item Auditability Checklist' },
      { id: 'm10-verbatim', label: 'Complete Arm E 17-Section Specification' },
    ],
  },
];

export const SIX_STAGE_FUNNEL = [
  {
    stage: 1,
    name: 'Subject Area',
    bangla: 'বিষয়বস্তু ও পরিভাষা নির্ধারণ',
    moduleId: 'm03',
    purpose: 'Map broad disciplinary territory, build controlled and synonym vocabulary, and avoid premature narrowing.',
    aiRole: 'Propose candidate disciplines, synonyms, and contested terms (no citations or DOIs).',
    humanRole: 'Define initial topic interest and reject inaccurate disciplinary framings.',
    output: 'Vocabulary Map & Candidate Discipline Matrix',
  },
  {
    stage: 2,
    name: 'Research Area',
    bangla: 'গবেষণার ক্ষেত্র সংকোচন',
    moduleId: 'm03',
    purpose: 'Establish disciplinary coherence, geographical bounds, population scope, time window, and feasibility.',
    aiRole: 'Draft broad vs narrow scope matrices and highlight boundary trade-offs.',
    humanRole: 'Lock bounded scope statement grounded in project feasibility.',
    output: 'Scope Statement & Inclusion/Exclusion Boundary',
  },
  {
    stage: 3,
    name: 'Problem Area',
    bangla: 'সমস্যা-ক্ষেত্র ও Analytical Puzzle',
    moduleId: 'm04',
    purpose: 'Identify genuine theoretical contradictions, theory–empirics mismatches, conceptual confusion, or neglected mechanisms.',
    aiRole: 'Surface competing explanations and act as structured Devil’s Advocate.',
    humanRole: 'Verify disagreements directly in primary literature; reject trivial geographic-absence claims.',
    output: 'Verified Analytical Puzzle & Problem-Area Map',
  },
  {
    stage: 4,
    name: 'Problem Identification',
    bangla: 'গবেষণা প্রশ্ন ও প্রোটোকল লক',
    moduleId: 'm04',
    purpose: 'Convert analytical puzzle into an answerable research question using PCC/PICO/SPIDER/PEO and lock protocol parameters.',
    aiRole: 'Suggest question formulations, critiques, and draft structural components.',
    humanRole: 'Finalize exact research question wording, lock protocol scope, and register plan.',
    output: 'Locked Problem Statement & Research Question',
  },
  {
    stage: 5,
    name: 'Research Design / Review Configuration',
    bangla: 'গবেষণা-নকশা বনাম রিভিউ কনফিগারেশন',
    moduleId: 'm05',
    purpose: 'Explicitly separate Track A (Empirical Research Design) from Track B (Literature Review Configuration: facets, adaptive layers, Boolean search, screening, PRISMA).',
    aiRole: 'Generate facet synonyms, query drafts, and screening suggestions marked provisional.',
    humanRole: 'Verify ≥90% benchmark recall, audit 100% of AI exclusions, check Kappa ≥0.80, approve final corpus.',
    output: 'Locked Review Configuration, Search Logs, Screening Register & PRISMA Flow',
  },
  {
    stage: 6,
    name: 'Literature Mapping',
    bangla: 'তথ্য নিষ্কাশন, ম্যাপ ও সংশ্লেষণ',
    moduleId: 'm06',
    purpose: 'Extract source-anchored evidence, build multi-label thematic clusters, inspect debates without paradigm flattening, and validate gaps via 5-Gate checks.',
    aiRole: 'Propose candidate clusters or extraction summaries strictly from human-verified rows.',
    humanRole: 'Verify every row against PDF page numbers (verified_by_human == TRUE) and synthesize analytical gaps.',
    output: 'Verified Extraction Matrix, Conceptual Map & Synthesis Narrative',
  },
];

export const EVIDENCE_TAXONOMY: {
  type: EvidenceStatusType;
  label: string;
  bangla: string;
  rule: string;
}[] = [
  {
    type: 'ai-generated',
    label: 'AI-Generated Proposal',
    bangla: 'এআই-প্রস্তাবিত (যাচাই বাকি)',
    rule: 'Provisional suggestion produced by an LLM. Cannot enter synthesis or citations without human source verification.',
  },
  {
    type: 'researcher-proposed',
    label: 'Researcher-Proposed Idea',
    bangla: 'গবেষকের প্রাথমিক ধারণা',
    rule: 'Working hypothesis or framing initiated by the human scholar prior to empirical corpus confirmation.',
  },
  {
    type: 'source-supported',
    label: 'Source-Supported Information',
    bangla: 'মূল উৎস-সমর্থিত তথ্য',
    rule: 'Claim directly anchored to an inspected publication with verified DOI/metadata and exact page location.',
  },
  {
    type: 'unverified',
    label: 'Needs Verification / Assumption',
    bangla: 'অযাচাইকৃত / অনুমান',
    rule: 'Unchecked assumption, missing page anchor, or pending DOI lookup; blocked from final reporting.',
  },
  {
    type: 'human-approved',
    label: 'Researcher-Approved Decision',
    bangla: 'গবেষক-অনুমোদিত সিদ্ধান্ত',
    rule: 'Explicit methodological choice recorded by the researcher (not proof of empirical truth).',
  },
  {
    type: 'evidence-gap',
    label: 'Potential Evidence Gap',
    bangla: 'সম্ভাব্য প্রমাণ-ঘাটতি',
    rule: 'Observed empirical absence across inspected databases (must still pass Search-Artifact Gate).',
  },
  {
    type: 'research-gap',
    label: 'Potential Research Gap',
    bangla: 'সম্ভাব্য গবেষণা-ফাঁক',
    rule: 'Analytical tension or explanatory break passing all 5-Gate validation criteria.',
  },
];
