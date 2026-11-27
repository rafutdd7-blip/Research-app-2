export interface InlineRun {
  text: string;
  bold?: boolean;
  italic?: boolean;
  code?: boolean;
  href?: string;
}

export type CalloutVariant = 'info' | 'warn' | 'teal' | 'red' | 'amber' | 'green';

export type ContentBlock =
  | { type: 'heading'; level: 3 | 4 | 5; runs: InlineRun[] }
  | { type: 'paragraph'; runs: InlineRun[] }
  | { type: 'list'; ordered: boolean; items: InlineRun[][] }
  | { type: 'table'; headers: string[]; rows: InlineRun[][][] }
  | {
      type: 'code';
      lang?: string;
      tag?: string;
      label?: string;
      code: string;
      explanation?: ContentBlock[];
      simOutput?: string;
    }
  | { type: 'prompt'; lang?: string; label?: string; code: string }
  | { type: 'callout'; variant: CalloutVariant; blocks: ContentBlock[] }
  | {
      type: 'accordion';
      num?: string;
      title: string;
      subtitle?: string;
      defaultOpen?: boolean;
      blocks: ContentBlock[];
    }
  | { type: 'subcard'; title: string; blocks: ContentBlock[] }
  | { type: 'card'; id?: string; blocks: ContentBlock[] }
  | { type: 'grid'; cols: number; items: ContentBlock[] }
  | { type: 'checklist'; items: string[] }
  | { type: 'glossary'; items: { term: string; definition: string }[] }
  | { type: 'tree'; content: string };

export interface SectionAst {
  id: string;
  kicker?: string;
  title: string;
  lede?: string;
  blocks: ContentBlock[];
}

export interface HeroAst {
  kicker?: string;
  title: string;
  subtitle?: string;
  paragraphs: string[];
  chips: string[];
}

export interface ExtractedDoc {
  sourceFile: string;
  docTitle: string;
  hero: HeroAst | null;
  sections: SectionAst[];
}
