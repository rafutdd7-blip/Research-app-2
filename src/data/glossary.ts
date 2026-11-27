export interface GlossaryEntry {
  term: string;
  category: 'AI & Governance' | 'SLR Methodology' | 'R & Computation' | 'Databases & Tools';
  definition: string;
  moduleId: string;
}

export const MASTER_GLOSSARY: GlossaryEntry[] = [
  {
    term: 'API (Application Programming Interface)',
    category: 'R & Computation',
    definition:
      'দুই সফটওয়্যার সিস্টেমের মধ্যে কাঠামোবদ্ধ তথ্য আদান-প্রদানের মাধ্যম। যেমন আপনার R স্ক্রিপ্ট (client) API key ব্যবহার করে OpenAlex বা Crossref ডেটাবেস থেকে মেটাডেটা সংগ্রহ করে।',
    moduleId: 'm01',
  },
  {
    term: 'renv',
    category: 'R & Computation',
    definition:
      'R প্রজেক্ট-ভিত্তিক dependency ও package version লক করার সিস্টেম (renv.lock)। ভবিষ্যতে প্যাকেজ আপডেট হলেও আপনার বিশ্লেষণ যাতে ভেঙে না যায় তা নিশ্চিত করে।',
    moduleId: 'm02',
  },
  {
    term: 'Git & GitHub',
    category: 'R & Computation',
    definition:
      'Git হলো কোড ও ডকুমেন্ট পরিবর্তনের লোকাল version control ("টাইম মেশিন"); GitHub হলো রিমোট ক্লাউড রিপোজিটরি। PDF বা .Renviron secrets কখনোই Git-এ কমিট করা যাবে না।',
    moduleId: 'm02',
  },
  {
    term: 'Hallucination',
    category: 'AI & Governance',
    definition:
      'Generative AI যখন প্রকৃত উৎস না পেয়ে বিশ্বাসযোগ্য কিন্তু বানোয়াট রেফারেন্স, DOI, লেখক, বা ফলাফল তৈরি করে। প্রতিটি AI আউটপুট মূল উৎসে যাচাই বাধ্যতামূলক।',
    moduleId: 'm01',
  },
  {
    term: 'NotebookLM',
    category: 'Databases & Tools',
    definition:
      'Source-grounded AI workspace যা কেবল আপনার আপলোড করা PDF বা নথির ভেতর থেকে উত্তর দেয়—ফলে উন্মুক্ত ওয়েব LLM-এর তুলনায় citation hallucination ঝুঁকি কম, তবে পৃষ্ঠা-নম্বর যাচাই তবুও জরুরি।',
    moduleId: 'm02',
  },
  {
    term: 'Zotero, Better BibTeX & ZotMoov',
    category: 'Databases & Tools',
    definition:
      'Zotero হলো ওপেন-সোর্স রেফারেন্স ম্যানেজার। Better BibTeX স্থায়ী citation key ও .bib সিঙ্ক দেয়; ZotMoov PDF ফাইলগুলো নির্ধারিত প্রকল্প ফোল্ডারে সংগঠিত রাখে।',
    moduleId: 'm02',
  },
  {
    term: 'OpenAlex',
    category: 'Databases & Tools',
    definition:
      '৩০ কোটির বেশি একাডেমিক রেকর্ডের ওপেন স্কলারলি গ্রাফ ও ডেটাবেস। ২০২৬ থেকে API key ব্যবহারের নীতিমালা মেনে R-এ openalexR দিয়ে কোয়েরি করা হয়।',
    moduleId: 'm02',
  },
  {
    term: 'DOI (Digital Object Identifier)',
    category: 'Databases & Tools',
    definition:
      'প্রতিটি প্রকাশিত গবেষণাপত্রের স্থায়ী ডিজিটাল শনাক্তকারী নম্বর। Crossref বা প্রকাশকের সাইটের মাধ্যমে আসল রেকর্ড যাচাই ও হ্যালুসিনেশন ধরতে ব্যবহৃত হয়।',
    moduleId: 'm08',
  },
  {
    term: "Cohen's Kappa (κ)",
    category: 'SLR Methodology',
    definition:
      'দুই স্বাধীন মানব রিভিউয়ারের স্ক্রিনিং সিদ্ধান্তের মধ্যে chance-corrected আন্তঃ-রিভিউয়ার সামঞ্জস্যের পরিসংখ্যানগত সূচক (সাধারণত ≥ 0.80 উচ্চ সামঞ্জস্য নির্দেশ করে)।',
    moduleId: 'm05',
  },
  {
    term: 'PRISMA 2020',
    category: 'SLR Methodology',
    definition:
      'Preferred Reporting Items for Systematic Reviews and Meta-Analyses — সিস্টেমেটিক রিভিউর ২৭টি রিপোর্টিং চেকপয়েন্ট ও স্ট্যান্ডার্ড ফ্লো ডায়াগ্রাম।',
    moduleId: 'm05',
  },
  {
    term: 'PCC / PICO / SPIDER / PEO',
    category: 'SLR Methodology',
    definition:
      'গবেষণা প্রশ্ন গঠনের চারটি প্রধান কাঠামো: PICO (হস্তক্ষেপ/চিকিৎসা), PCC (স্কোপিং ও সামাজিক বিজ্ঞান), SPIDER (গুণগত/মিশ্র পদ্ধতি), PEO (এক্সপোজার ও ফলাফল)।',
    moduleId: 'm01',
  },
  {
    term: 'Analytical Puzzle',
    category: 'SLR Methodology',
    definition:
      'সাহিত্যে প্রকৃত তাত্ত্বিক দ্বন্দ্ব, প্রত্যাশা-বনাম-প্রমাণের অসামঞ্জস্য, ধারণাগত বিভ্রান্তি বা অস্পষ্ট মেকানিজম—"এখানে কম গবেষণা হয়েছে" এমন সরল দাবি নয়।',
    moduleId: 'm04',
  },
  {
    term: 'Benchmark Recall (≥ 90%)',
    category: 'SLR Methodology',
    definition:
      'আপনার তৈরি বুলিয়ান সার্চ স্ট্রিং পূর্ব-চিহ্নিত ৫–১০টি অপরিহার্য ("must-have") পেপারের অন্তত ৯০% খুঁজে পাচ্ছে কি না তা পরীক্ষার প্রোটোকল গেট।',
    moduleId: 'm05',
  },
  {
    term: 'Paradigm Flattening',
    category: 'SLR Methodology',
    definition:
      'বিভিন্ন তাত্ত্বিক বা পদ্ধতিগত ধারার (paradigm) মধ্যকার মৌলিক মতবিরোধ বা সীমাবদ্ধতাকে কৃত্রিমভাবে একসমান বা সামঞ্জস্যপূর্ণ দেখানোর ত্রুটি।',
    moduleId: 'm06',
  },
  {
    term: 'Page-Level Anchoring',
    category: 'AI & Governance',
    definition:
      'সংশ্লেষণ টেবিলের প্রতিটি দাবি বা নিষ্কাশিত তথ্যের সাথে মূল PDF নথির সুনির্দিষ্ট পৃষ্ঠা নম্বর ও সেকশন যুক্ত থাকা বাধ্যতামূলক করা।',
    moduleId: 'm08',
  },
  {
    term: 'Zero-Autonomous-Override',
    category: 'AI & Governance',
    definition:
      'গভর্নেন্সের অলঙ্ঘনীয় নীতি: AI কোনো পেপার চূড়ান্তভাবে বাদ দেওয়া বা অন্তর্ভুক্ত করতে পারে না—কেবল প্রস্তাব দেয়; প্রতিটি সিদ্ধান্ত মানব গবেষকের অনুমোদন-সাপেক্ষ।',
    moduleId: 'm08',
  },
  {
    term: 'RBAC (Role-Based Access Control)',
    category: 'AI & Governance',
    definition:
      'ফোল্ডার ও ডেটা-স্তরের প্রবেশাধিকার নীতি: কাঁচা ডেটা Read-Only, স্ক্রিনিং মানব Write-Only, নিষ্কাশনে AI কেবল Propose-Only, এবং চূড়ান্ত আউটপুটে AI-এর কোনো সরাসরি লেখা নেই।',
    moduleId: 'm08',
  },
  {
    term: '5-Gate Gap Validation',
    category: 'SLR Methodology',
    definition:
      'কোনো গবেষণা-ফাঁককে বৈধ বলার আগে পাঁচটি পরীক্ষা: (১) Search-Artifact Gate, (২) Triviality Gate, (৩) Anomaly Anchor Gate, (৪) Scope-Condition Gate, (৫) Feasibility Gate।',
    moduleId: 'm04',
  },
  {
    term: 'Arm E (Evidence-Governed Architecture)',
    category: 'AI & Governance',
    definition:
      'Module 10-এ বর্ণিত পাঁচ-পর্যায়ের মানব-তত্ত্বাবধায়িত SLR আর্কিটেকচার যেখানে ডুয়াল-ভেরিফিকেশন, ঝুঁকি-ভিত্তিক পর্যালোচনা ও অডিট ট্রেইল বাধ্যতামূলক।',
    moduleId: 'm10',
  },
  {
    term: 'Quarto (.qmd)',
    category: 'R & Computation',
    definition:
      'RStudio/Positron-ভিত্তিক বৈজ্ঞানিক পাবলিশিং সিস্টেম যা R কোড, আউটপুট টেবিল, চার্ট ও রেফারেন্স একত্র করে রিপ্রোডিউসিবল HTML, PDF বা Word ম্যানুস্ক্রিপ্ট তৈরি করে।',
    moduleId: 'm07',
  },
];
