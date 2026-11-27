export interface ModuleClassNote {
  moduleId: string;
  moduleNumber: string;
  title: string;
  beginnerGoalEn: string;
  beginnerGoalBn: string;
  plainAnalogy: string;
  howToGuideSteps: string[];
  askResearcherBeforeAutomation: {
    id: string;
    question: string;
  }[];
  requiredArtifact: string;
  commonBeginnerMistake: string;
}

export const MODULE_CLASS_NOTES: ModuleClassNote[] = [
  {
    moduleId: 'dashboard',
    moduleNumber: '00',
    title: 'Dashboard — Command Center & 8-Folder Research Directory',
    beginnerGoalEn:
      'Understand the two maps before you begin: the 6-Stage thinking funnel (how your ideas narrow) and the 10-Module work plan (what software/folder step you execute next).',
    beginnerGoalBn:
      'গবেষণা শুরুর আগে দুটি মানচিত্র বুঝে নিন: আপনার চিন্তা কীভাবে সংকুচিত হবে (৬-ধাপের ফানেল) এবং কম্পিউটারে কোন ফোল্ডারে কোন কাজ সংরক্ষণ করবেন (১০-মডিউল ওয়ার্কফ্লো)।',
    plainAnalogy:
      'Think of the Dashboard like an airline cockpit pre-flight board: you never take off until you know your destination, your folder storage rules, and which checklists are still open.',
    howToGuideSteps: [
      'Click through all 6 stages in the Six-Stage Conceptual Funnel to see how broad curiosity becomes a verified literature map.',
      'Click the 8 folders inside SLR_RESEARCH_PROJECT/ (00_admin/ to 07_outputs/) to learn which folders are Read-Only vs. where AI notes are quarantined.',
      'Click "Philosophy Behind Every Technical Step" or open Module 01 when you are ready to set your question framework.',
    ],
    askResearcherBeforeAutomation: [
      {
        id: 'gate-dash-1',
        question: 'Have you separated whether your project is a Literature Review (Track B) or a Primary Field Study (Track A)?',
      },
      {
        id: 'gate-dash-2',
        question: 'Do you commit to keeping 01_raw_searches/ untouched and logging AI sessions in 04_ai_outputs/?',
      },
    ],
    requiredArtifact: 'Active Workspace Orientation & Folder Discipline Setup',
    commonBeginnerMistake:
      'Jumping straight into ChatGPT/AI search prompts before defining your Scope, Folder boundaries, and Question Framework.',
  },
  {
    moduleId: 'm01',
    moduleNumber: '01',
    title: 'Module 01 — Research Foundations, Epistemology & Technical Philosophy',
    beginnerGoalEn:
      'Pick the right Question Framework (PCC, PICO, SPIDER, or PEO), learn the 7 Evidence Status labels, and understand WHY each technical safeguard exists.',
    beginnerGoalBn:
      'আপনার গবেষণার উপযোগী Question Framework (যেমন সামাজিক বিজ্ঞানের জন্য PCC) নির্বাচন করুন এবং ৭টি প্রমাণ-অবস্থা (Evidence Status) চিনুন।',
    plainAnalogy:
      'Before building a house, you choose whether it is a bridge, clinic, or apartment (PCC vs. PICO) and label raw bricks separately from inspected walls.',
    howToGuideSteps: [
      'Use the Question Framework Selector: choose PCC for scoping/social science reviews, PICO for interventions, SPIDER for qualitative studies, or PEO for exposures.',
      'Study the 6-Step Human–AI Collaboration Loop and the Philosophy Behind Every Technical Step table.',
      'Check the Master Glossary for unfamiliar terms (renv, Cohen’s κ, PRISMA, Hallucination) and pass the short Knowledge Check.',
    ],
    askResearcherBeforeAutomation: [
      {
        id: 'gate-m01-1',
        question: 'Which exact question framework (PCC / PICO / SPIDER / PEO) fits your research goal, and why?',
      },
      {
        id: 'gate-m01-2',
        question: 'Do you agree that any AI-generated output stays marked "unverified" until anchored to an inspected primary source?',
      },
    ],
    requiredArtifact: 'Selected Question Framework & Evidence Provenance Literacy',
    commonBeginnerMistake:
      'Treating a "Researcher-Approved" note or plausible AI summary as proven empirical fact without page-level verification.',
  },
  {
    moduleId: 'm02',
    moduleNumber: '02',
    title: 'Module 02 — Research Environment, Tool Stack & Security Architecture',
    beginnerGoalEn:
      'Audit which databases your university actually gives you access to, pick your technical comfort tier (Beginner/Intermediate/Advanced), and build your safe 8-folder + Git + Zotero workspace.',
    beginnerGoalBn:
      'পেইড টুল কেনার আগে আপনার প্রতিষ্ঠানের ডেটাবেস অ্যাক্সেস যাচাই করুন, নিজের দক্ষতা অনুযায়ী Tier বাছাই করুন এবং নিরাপদ R + Zotero ওয়ার্কস্পেস তৈরি করুন।',
    plainAnalogy:
      'Setting up a chemistry lab: label toxic/confidential drawers (.gitignore/.Renviron), lock raw ingredients (01_raw_searches/), and keep Zotero out of real-time cloud file conflicts.',
    howToGuideSteps: [
      'Mark your institutional access status for OpenAlex, Crossref, DOAJ, Scopus, and Web of Science.',
      'Select Tier 1 (Beginner, $0 GUI/Web + Zotero + Rayyan) if you are new to coding; move to Tier 2/3 when ready for R scripts.',
      'Fill in the Configuration Choice Sheet and download environment_config.md into 00_admin/. Complete the 14-Item Readiness Audit.',
    ],
    askResearcherBeforeAutomation: [
      {
        id: 'gate-m02-1',
        question: 'Are API keys stored solely inside local .Renviron and excluded in .gitignore before initializing Git or R scripts?',
      },
      {
        id: 'gate-m02-2',
        question: 'Are copyrighted PDFs (03_zotero_pdfs/) kept outside public Git repositories and unapproved public AI uploaders?',
      },
    ],
    requiredArtifact: '00_admin/environment_config.md & Verified 14-Item Environment Audit',
    commonBeginnerMistake:
      'Putting zotero.sqlite inside an active Google Drive/Dropbox sync folder (causing database corruption) or committing .Renviron secrets to GitHub.',
  },
  {
    moduleId: 'm03',
    moduleNumber: '03',
    title: 'Module 03 — Stages 1–2: From Broad Curiosity to Bounded Research Area',
    beginnerGoalEn:
      'Turn a broad subject interest into a well-defined Research Area by testing vocabulary boundaries and formally recording Keep / Revise / Reject / Review decisions.',
    beginnerGoalBn:
      'বিস্তৃত আগ্রহ থেকে অপ্রাসঙ্গিক বা বিতর্কিত পরিভাষা ছেঁকে ফেলে একটি সুস্পষ্ট ও বাস্তবসম্মত Research Area (গবেষণার ক্ষেত্র) নির্ধারণ করুন।',
    plainAnalogy:
      'Zooming a camera lens cleanly: you still haven’t picked the exact mystery yet (Stage 3), but you now know which neighborhood, time window, and terms are inside the frame.',
    howToGuideSteps: [
      'Inspect the 4 candidate concepts in the Vocabulary Explorer and observe why legally contested labels (like "climate refugee") need careful scoping.',
      'Assign Keep / Revise / Reject / Review status to each candidate concept—these sync directly to your Research Workspace.',
      'Fill out the Scope Statement Builder (Topic, Lens, Population, Context, Timeframe) and complete Exercises A–D.',
    ],
    askResearcherBeforeAutomation: [
      {
        id: 'gate-m03-1',
        question: 'Have you personally inspected contested terms in real scholarship instead of trusting AI topic scores (e.g., 9/10)?',
      },
      {
        id: 'gate-m03-2',
        question: 'Does your Scope Statement clearly bound Population, Phenomenon, Geography, and Timeframe?',
      },
    ],
    requiredArtifact: 'Decision Log (Keep/Revise/Reject) & Bounded Scope Statement',
    commonBeginnerMistake:
      'Assuming a bounded Research Area is already a Research Problem or trusting arbitrary numeric AI topic ratings.',
  },
  {
    moduleId: 'm04',
    moduleNumber: '04',
    title: 'Module 04 — Stages 3–4: Scholarly Puzzle, 5-Gate Validation & Protocol Lock',
    beginnerGoalEn:
      'Find a real scholarly tension (contradiction, theory–empirics mismatch, conceptual confusion, or neglected mechanism), test it against the 5 Validation Gates, convert your question to SLR format, and lock your Protocol.',
    beginnerGoalBn:
      '"এই এলাকায় কোনো গবেষণা হয়নি"—এমন দুর্বল দাবি বাদ দিয়ে প্রকৃত তাত্ত্বিক বা প্রমাণগত টানাপোড়েন (Puzzle) খুঁজে বের করুন এবং প্রোটোকল লক করুন।',
    plainAnalogy:
      'A detective writing the formal warrant before searching the building: you must prove there is a real contradiction to investigate and freeze your search rules before looking at evidence.',
    howToGuideSteps: [
      'Compare the 5 Problem Dimensions and 5 Puzzle Types to diagnose what kind of scholarly tension your literature shows.',
      'Practice with the Weak vs. Strong Gap Classifier, then score your own puzzle on the 5-Gate Validation Radar (target ≥20/25).',
      'Convert any empirical causal wording ("Does X cause Y?") into SLR wording ("How has existing scholarship examined...?") and lock all 8 Protocol items.',
    ],
    askResearcherBeforeAutomation: [
      {
        id: 'gate-m04-1',
        question: 'Does your puzzle pass the Triviality Gate (grounded in a real anomaly or contradiction, not merely "few studies exist here")?',
      },
      {
        id: 'gate-m04-2',
        question: 'Have you stripped unverified causal claims from your Research Question and locked EC1–EC6 before running full searches?',
      },
    ],
    requiredArtifact: 'Locked SLR Protocol, Verified Gap Statement & Non-Causal Research Question',
    commonBeginnerMistake:
      'Asking an empirical fieldwork question ("Does patronage cause exclusion?") inside a Systematic Literature Review instead of asking how scholarship has investigated it.',
  },
  {
    moduleId: 'm05',
    moduleNumber: '05',
    title: 'Module 05 — Stage 5: Review Configuration, Boolean Search, Kappa & PRISMA 2020',
    beginnerGoalEn:
      'Build concept facets, choose relevant literature layers, assemble a Boolean query, verify ≥90% recall on known seed papers, log every database run, check inter-rater Kappa (κ), and balance your PRISMA 2020 counts.',
    beginnerGoalBn:
      'বিষয়টিকে ফ্যাসেটে ভেঙে বুলিয়ান সার্চ স্ট্রিং তৈরি করুন, অন্তত ৯০% বেঞ্চমার্ক রিকল যাচাই করুন, প্রতিটি সার্চ লগ করুন এবং PRISMA 2020 ফ্লো হিসাব মেলান।',
    plainAnalogy:
      'Casting a calibrated fishing net: before trawling the ocean (full search), drop it over a known tank of 8 fish (seed benchmark papers) to verify at least 90% get caught.',
    howToGuideSteps: [
      'Confirm Track B (Literature Review Configuration) is active and document whether Track A (Empirical) is deferred.',
      'Add synonyms across the 5 PCC facets, click term badges to mark verification status, and test recall on your Benchmark Calculator (if <90%, loop back 5→4).',
      'Log each database export into the Search Execution Log (export CSV for 00_admin/), compute Cohen’s κ, and reconcile PRISMA 2020 numbers.',
    ],
    askResearcherBeforeAutomation: [
      {
        id: 'gate-m05-1',
        question: 'Did your draft Boolean string achieve ≥ 90% recall on known benchmark seed papers before mass database harvesting?',
      },
      {
        id: 'gate-m05-2',
        question: 'Are non-English or ambiguous records routed to an UNCERTAIN human queue with 100% human audit of AI exclusions?',
      },
    ],
    requiredArtifact: 'Saved Boolean Queries, stage5_search_log.csv, κ Calculation & Balanced PRISMA Flow',
    commonBeginnerMistake:
      'Copying an unvalidated AI Boolean query directly into Scopus or letting an English-trained LLM discard local Bangla studies without human inspection.',
  },
  {
    moduleId: 'm06',
    moduleNumber: '06',
    title: 'Module 06 — Stage 6: Literature Mapping, Extraction Matrix & Synthesis',
    beginnerGoalEn:
      'Extract findings into a structured table where every claim carries an exact PDF page anchor, inspect Context × Method coverage gaps dynamically, and cluster themes without flattening context.',
    beginnerGoalBn:
      'প্রতিটি গবেষণা থেকে নির্দিষ্ট PDF পৃষ্ঠা-নম্বরসহ তথ্য নিষ্কাশন করুন, কনটেক্সট × মেথড ম্যাট্রিক্সে শূন্যস্থান দেখুন এবং প্রসঙ্গ নষ্ট না করে থিম তৈরি করুন।',
    plainAnalogy:
      'An evidence courtroom ledger: no witness quote enters the final brief unless you write down the exact exhibit page number where you read it.',
    howToGuideSteps: [
      'Add source rows to the Literature Extraction Matrix; observe that "Verified by human" stays locked until you enter a real PDF Page Anchor.',
      'Click nodes in the Interactive Concept Relationship Map and watch the Context × Method Evidence Matrix auto-update from your rows.',
      'Organize validated findings into Thematic Clusters (CL-01..CL-0N) and export stage6_extraction_matrix.csv.',
    ],
    askResearcherBeforeAutomation: [
      {
        id: 'gate-m06-1',
        question: 'Have you personally opened the primary PDF and typed the exact page/table anchor before clicking Verified by human?',
      },
      {
        id: 'gate-m06-2',
        question: 'Does your synthesis preserve Context & Method boundaries instead of generalizing localized findings globally?',
      },
    ],
    requiredArtifact: 'Page-Anchored Extraction Matrix (CSV) & Validated Thematic Clusters',
    commonBeginnerMistake:
      'Marking AI-summarized claims as verified without checking the original PDF page, or flattening contradictory paradigms into one generic sentence.',
  },
  {
    moduleId: 'm07',
    moduleNumber: '07',
    title: 'Module 07 — R Programming Research Laboratory (Simulated Browser Guide)',
    beginnerGoalEn:
      'Learn how R automates repeatable tasks—API metadata retrieval, DOI normalization, fuzzy duplicate detection, Kappa, and bibliometric mapping—while keeping human judgment on every borderline decision.',
    beginnerGoalBn:
      'কীভাবে R ব্যবহার করে পুনরুৎপাদনযোগ্যভাবে ডুপ্লিকেট শনাক্ত, কাপা হিসাব ও বিবলিওমেট্রিক ম্যাপ তৈরি করবেন তা শিখুন (ব্রাউজারে সিমুলেটেড প্রিভিউসহ)।',
    plainAnalogy:
      'R is your transparent lab robot: it follows exact written recipes (renv + scripts) so any reviewer gets identical numbers, while stopping at borderline pairs (DUP-001..005) to ask you.',
    howToGuideSteps: [
      'Filter scripts by Beginner, Intermediate, or Advanced difficulty depending on your coding comfort.',
      'Practice resolving the 5 Human Duplicate Verification Queue items (Remove Duplicate vs. Keep Both vs. Manual PDF Check) and export the audit JSON.',
      'Drag nodes in the Co-Occurrence Network and copy verified R scripts from the verbatim blocks into your local RStudio/Positron 06_r_scripts/ folder.',
    ],
    askResearcherBeforeAutomation: [
      {
        id: 'gate-m07-1',
        question: 'Have you initialized renv::init() and confirmed 01_raw_searches/ is backed up read-only before running R deduplication?',
      },
      {
        id: 'gate-m07-2',
        question: 'Did you manually inspect borderline fuzzy matches (preprint vs. published) instead of auto-deleting them?',
      },
    ],
    requiredArtifact: 'stage7_duplicate_audit_log.json, Local R Scripts & 8-Step Capstone Checklist',
    commonBeginnerMistake:
      'Assuming browser previews run live R, or auto-deleting fuzzy title matches without checking whether one is a preprint and one is an updated journal article.',
  },
  {
    moduleId: 'm08',
    moduleNumber: '08',
    title: 'Module 08 — AI Governance, Research Ethics & Transparent Disclosure',
    beginnerGoalEn:
      'Maintain a complete manuscript AI Use Disclosure Log, practice catching hallucinated citations, check copyright/IRB data safety, and enforce folder RBAC permissions.',
    beginnerGoalBn:
      'গবেষণায় AI ব্যবহারের প্রতিটি ধাপ নথিভুক্ত করুন, ভুয়া সাইটেশন যাচাইয়ের অনুশীলন করুন এবং কপিরাইট ও ডেটা নিরাপত্তার নিয়ম মেনে চলুন।',
    plainAnalogy:
      'Journal ethics disclosure is like financial auditing: using software is fine when disclosed accurately, verified independently, and restricted from confidential raw data.',
    howToGuideSteps: [
      'Review the 8-Row Human–AI Responsibility Matrix to verify which roles AI can never hold.',
      'Log every real AI prompt session in the AI Use Disclosure Log, toggle Human Approved only after verification, and export your Methods disclosure statement.',
      'Run the 3-Step Citation Verification Drill and inspect the Data Safety Matrix + RBAC Folder Inspector.',
    ],
    askResearcherBeforeAutomation: [
      {
        id: 'gate-m08-1',
        question: 'Does the dataset or document contain zero confidential interview notes, personal participant IDs, or restricted copyrighted PDFs before prompting public AI?',
      },
      {
        id: 'gate-m08-2',
        question: 'Have all references been verified independently via DOI / Crossref / OpenAlex / publisher archive?',
      },
    ],
    requiredArtifact: 'ai_use_disclosure_statement.txt & Governance Readiness Sign-off',
    commonBeginnerMistake:
      'Asking an AI chatbot to verify its own citations or uploading IRB-protected qualitative transcripts into public AI tools.',
  },
  {
    moduleId: 'm09',
    moduleNumber: '09',
    title: 'Module 09 — Final Checklist & Live Quality Assurance Audit Hub',
    beginnerGoalEn:
      'Run an end-to-end health check across your whole project before writing or submitting your paper: catch unverified extractions, pending AI approvals, PRISMA mismatches, and open failure risks.',
    beginnerGoalBn:
      'পাণ্ডুলিপি জমা দেওয়ার আগে পুরো প্রকল্পের একটি লাইভ স্বাস্থ্য-পরীক্ষা চালান: অযাচাইকৃত রো, অমীমাংসিত প্রশ্ন এবং PRISMA হিসাবের অসংগতি ধরুন।',
    plainAnalogy:
      'Final airline safety inspection before boarding: one dashboard checks every fuel gauge, logbook, and open warning light across all modules.',
    howToGuideSteps: [
      'Inspect the 6 Live Cross-Module Audit cards at the top; click any card showing pending items to fix them directly in Modules 05, 06, 08, or 10.',
      'Complete the Master 10-Item SLR & R Execution Checklist honestly.',
      'Download your slr_qa_audit_report.md or print the page for your thesis appendix / 00_admin/ archive.',
    ],
    askResearcherBeforeAutomation: [
      {
        id: 'gate-m09-1',
        question: 'Are Stage 6 unverified rows = 0, Stage 8 pending AI logs = 0, and PRISMA arithmetic balanced?',
      },
      {
        id: 'gate-m09-2',
        question: 'Are all unresolved methodology questions and open pipeline failures consciously resolved or documented as limitations?',
      },
    ],
    requiredArtifact: 'slr_qa_audit_report.md & Signed Master 10-Item Checklist',
    commonBeginnerMistake:
      'Submitting a review without reconciling PRISMA counts or leaving sample/placeholder AI logs unapproved.',
  },
  {
    moduleId: 'm10',
    moduleNumber: '10',
    title: 'Module 10 — Comparative Evaluation & Arm E Five-Stage Architecture',
    beginnerGoalEn:
      'Evaluate how accurately your screening/verification performed (Precision, Recall, F1), classify pipeline failures, and inspect the formal Arm E 5-Stage Human-in-the-Loop Blueprint.',
    beginnerGoalBn:
      'স্ক্রিনিংয়ের নির্ভুলতা (Precision, Recall, F1) পরিমাপ করুন, সম্ভাব্য ত্রুটি নথিভুক্ত করুন এবং ৫-ধাপের Arm E মানব-নিয়ন্ত্রিত আর্কিটেকচার বুঝে নিন।',
    plainAnalogy:
      'Crash-testing your methodology: measuring false alarms vs. missed papers mathematically so you know exactly how reliable your human+AI loop was.',
    howToGuideSteps: [
      'Use the Focus View bar to switch between Part A (Metrics & Risk) and Part B (Arm E Architecture & Audit).',
      'Enter your actual pilot TP / FP / TN / FN screening counts (or load illustrative numbers) to see Recall, Precision, Specificity, and F1.',
      'Step through the 5 Arm E Checkpoints, compare Dual Verification Option A vs. B, walk through the 6-Step Failure Propagation drill, and verify the 12-Item Audit Checklist.',
    ],
    askResearcherBeforeAutomation: [
      {
        id: 'gate-m10-1',
        question: 'Are you entering measured human-audited TP/FP/TN/FN counts rather than assumed benchmark percentages?',
      },
      {
        id: 'gate-m10-2',
        question: 'Which Stage 5 Dual Verification model (Option A Dual Human vs. Option B Audit Sample) governs your team?',
      },
    ],
    requiredArtifact: 'Evaluated Screening Metrics, Failure Register & 12-Item Arm E Audit',
    commonBeginnerMistake:
      'Evaluating accuracy alone on imbalanced literature screening datasets while ignoring False Negatives (missed relevant papers / low Recall).',
  },
];

export function buildFullUserManualMarkdown(): string {
  const header = `# Research Intelligence Lab — Complete Beginner User Manual & Class Notes
Generated: ${new Date().toISOString().slice(0, 10)}

## Part 1: Architectural Clarification — AI Software Directory & Pre-Automation Gatekeeping
1. **Can this platform serve as an AI-Assisted Research Software Directory & Human-in-the-Loop Orchestrator?**
   - **Current Scope:** Runs cleanly client-side as a structured Research Operating Environment covering the 8-folder project template (\`00_admin/\` through \`07_outputs/\`), tier-matched research tools (OpenAlex, Zotero, Rayyan, R/renv, NotebookLM, Quarto), interactive calculators, and persistent local state (\`slr-ril-workspace-v1\`). R script previews are simulated for learning; live R executes locally in RStudio/Positron.
   - **Pre-Automation "Ask the Researcher First" Protocol:** Under the platform's *Zero Autonomous Override* rule, technical automation never makes silent scientific decisions. Before running any automated step (query assembly, R deduplication, screening triage, or extraction), each module presents **Mandatory Researcher Gate Questions** that pause the workflow until the human verifies prerequisites (e.g., ≥90% benchmark recall, read-only raw files, PDF page anchors, and data privacy clearance).

---

## Part 2: Module-by-Module Beginner Class Notes (Modules 00–10)
`;

  const body = MODULE_CLASS_NOTES.map(
    (n) => `### Module ${n.moduleNumber}: ${n.title}
- **In Simple Words (EN):** ${n.beginnerGoalEn}
- **সহজ কথায় (BN):** ${n.beginnerGoalBn}
- **Everyday Analogy:** ${n.plainAnalogy}
- **How to Guide This Module Step-by-Step:**
${n.howToGuideSteps.map((s, idx) => `  ${idx + 1}. ${s}`).join('\n')}
- **Ask the Researcher Before Technical Automation:**
${n.askResearcherBeforeAutomation.map((q) => `  - [ ] ${q.question}`).join('\n')}
- **Expected Output / Artifact:** ${n.requiredArtifact}
- **Common Beginner Mistake to Avoid:** ${n.commonBeginnerMistake}
`,
  ).join('\n---\n\n');

  return header + '\n' + body;
}
