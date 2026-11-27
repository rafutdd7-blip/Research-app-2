import React from 'react';
import type { ContentBlock, ExtractedDoc, InlineRun, SectionAst } from '../../types/content';
import { Accordion } from './Accordion';
import { ChecklistPanel } from './ChecklistPanel';
import { CodeBlock } from './CodeBlock';
import { MethodologyCallout } from './MethodologyCallout';

export const InlineRunsRenderer: React.FC<{ runs: InlineRun[] }> = ({ runs }) => {
  return (
    <>
      {runs.map((run, idx) => {
        if (run.text === '\n') return <br key={idx} />;
        let el: React.ReactNode = run.text;
        if (run.code) {
          el = (
            <code className="font-mono-code rounded bg-[var(--accent-teal-soft)] px-1.5 py-0.5 text-[0.86em] text-[var(--accent-teal)]">
              {el}
            </code>
          );
        }
        if (run.bold) {
          el = <strong className="font-semibold text-[var(--text-primary)]">{el}</strong>;
        }
        if (run.italic) {
          el = <em className="italic">{el}</em>;
        }
        if (run.href && (run.href.startsWith('http://') || run.href.startsWith('https://'))) {
          el = (
            <a
              href={run.href}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[var(--accent-teal)] underline underline-offset-2 hover:text-[var(--accent-teal-hover)]"
            >
              {el}
            </a>
          );
        }
        return <React.Fragment key={idx}>{el}</React.Fragment>;
      })}
    </>
  );
};

export const BlockRenderer: React.FC<{
  block: ContentBlock;
  docPrefix: string;
  blockKey: string;
  editableCode?: boolean;
}> = ({ block, docPrefix, blockKey, editableCode = false }) => {
  switch (block.type) {
    case 'heading': {
      if (block.level === 3) {
        return (
          <h3 className="font-display mt-6 mb-2.5 text-[19px] font-bold text-[var(--text-primary)]">
            <InlineRunsRenderer runs={block.runs} />
          </h3>
        );
      }
      if (block.level === 4) {
        return (
          <h4 className="font-display mt-4 mb-2 text-[16px] font-bold text-[var(--text-primary)]">
            <InlineRunsRenderer runs={block.runs} />
          </h4>
        );
      }
      return (
        <h5 className="font-display mt-3 mb-1.5 text-[14.5px] font-bold text-[var(--accent-teal)]">
          <InlineRunsRenderer runs={block.runs} />
        </h5>
      );
    }

    case 'paragraph':
      return (
        <p className="prose-measure mb-3 text-[15.5px] leading-[1.78] text-[var(--text-primary)]">
          <InlineRunsRenderer runs={block.runs} />
        </p>
      );

    case 'list': {
      const ListTag = block.ordered ? 'ol' : 'ul';
      return (
        <ListTag
          className={`prose-measure mb-3.5 space-y-1.5 pl-5 text-[15px] leading-[1.75] text-[var(--text-primary)] ${
            block.ordered ? 'list-decimal' : 'list-disc'
          }`}
        >
          {block.items.map((itemRuns, i) => (
            <li key={i}>
              <InlineRunsRenderer runs={itemRuns} />
            </li>
          ))}
        </ListTag>
      );
    }

    case 'table':
      return (
        <div className="research-surface my-4 overflow-x-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <table className="w-full min-w-[540px] border-collapse text-left text-[13.5px]">
            {block.headers.length > 0 ? (
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]/75">
                  {block.headers.map((h, hi) => (
                    <th
                      key={hi}
                      className="px-3.5 py-2.5 text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
            ) : null}
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {block.rows.map((row, ri) => (
                <tr key={ri} className="hover:bg-[var(--bg-subtle)]/35">
                  {row.map((cellRuns, ci) => (
                    <td
                      key={ci}
                      className="px-3.5 py-2.5 align-top leading-relaxed text-[var(--text-primary)]"
                    >
                      <InlineRunsRenderer runs={cellRuns} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );

    case 'code':
      return (
        <CodeBlock
          code={block.code}
          lang={block.lang}
          tag={block.tag}
          label={block.label}
          editable={editableCode}
          explanation={block.explanation}
          simOutput={block.simOutput}
        />
      );

    case 'prompt':
      return (
        <CodeBlock
          code={block.code}
          lang="PROMPT"
          label={block.label}
          isPrompt
          editable
        />
      );

    case 'tree':
      return (
        <pre className="font-mono-code my-4 overflow-x-auto rounded-lg border border-[#1E2E42] bg-[var(--bg-code)] p-4 text-[13px] leading-relaxed text-[#CFE0EC]">
          {block.content}
        </pre>
      );

    case 'callout':
      return (
        <MethodologyCallout variant={block.variant}>
          <BlockListRenderer blocks={block.blocks} docPrefix={docPrefix} editableCode={editableCode} />
        </MethodologyCallout>
      );

    case 'accordion':
      return (
        <Accordion
          num={block.num}
          title={block.title}
          subtitle={block.subtitle}
          defaultOpen={block.defaultOpen}
        >
          <BlockListRenderer blocks={block.blocks} docPrefix={docPrefix} editableCode={editableCode} />
        </Accordion>
      );

    case 'subcard':
      return (
        <div className="my-3 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)]/55 p-4">
          {block.title ? (
            <h5 className="font-display mb-2 text-sm font-bold text-[var(--accent-teal)]">
              {block.title}
            </h5>
          ) : null}
          <BlockListRenderer blocks={block.blocks} docPrefix={docPrefix} editableCode={editableCode} />
        </div>
      );

    case 'card':
      return (
        <div className="research-surface my-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <BlockListRenderer blocks={block.blocks} docPrefix={docPrefix} editableCode={editableCode} />
        </div>
      );

    case 'grid': {
      const colsCls =
        block.cols === 4
          ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
          : block.cols === 3
            ? 'grid-cols-1 md:grid-cols-3'
            : 'grid-cols-1 md:grid-cols-2';
      return (
        <div className={`my-3 grid gap-3.5 ${colsCls}`}>
          {block.items.map((item, idx) => (
            <BlockRenderer
              key={idx}
              block={item}
              docPrefix={docPrefix}
              blockKey={`${blockKey}-g-${idx}`}
              editableCode={editableCode}
            />
          ))}
        </div>
      );
    }

    case 'checklist':
      return (
        <ChecklistPanel
          checklistId={`${docPrefix}-${blockKey}`}
          title="Verification & Completion Checklist"
          items={block.items.map((txt, idx) => ({
            id: `item-${idx}`,
            label: txt,
          }))}
        />
      );

    case 'glossary':
      return (
        <div className="my-3 grid gap-3 md:grid-cols-2">
          {block.items.map((g, i) => (
            <div
              key={i}
              className="research-surface rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5"
            >
              <div className="text-sm font-bold text-[var(--text-primary)]">{g.term}</div>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                {g.definition}
              </p>
            </div>
          ))}
        </div>
      );

    default:
      return null;
  }
};

export const BlockListRenderer: React.FC<{
  blocks: ContentBlock[];
  docPrefix?: string;
  editableCode?: boolean;
}> = ({ blocks, docPrefix = 'doc', editableCode = false }) => {
  return (
    <>
      {blocks.map((b, idx) => (
        <BlockRenderer
          key={idx}
          block={b}
          docPrefix={docPrefix}
          blockKey={`${b.type}-${idx}`}
          editableCode={editableCode}
        />
      ))}
    </>
  );
};

export const ExtractedSectionCard: React.FC<{
  section: SectionAst;
  docPrefix: string;
  editableCode?: boolean;
  anchorPrefix?: string;
}> = ({ section, docPrefix, editableCode = false, anchorPrefix = '' }) => {
  if (section.blocks.length === 0 && !section.lede) return null;
  return (
    <section
      id={anchorPrefix ? `${anchorPrefix}-${section.id}` : section.id}
      className="research-surface mb-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 md:p-6"
    >
      <div className="mb-4 border-b border-[var(--border-subtle)] pb-3">
        {section.kicker ? (
          <span className="font-mono-code mb-1 block text-[11px] font-bold uppercase tracking-wider text-[var(--accent-teal)]">
            {section.kicker}
          </span>
        ) : null}
        <h3 className="font-display text-xl font-bold text-[var(--text-primary)]">
          {section.title}
        </h3>
        {section.lede ? (
          <p className="prose-measure mt-1 text-sm leading-relaxed text-[var(--text-secondary)]">
            {section.lede}
          </p>
        ) : null}
      </div>
      <BlockListRenderer blocks={section.blocks} docPrefix={`${docPrefix}-${section.id}`} editableCode={editableCode} />
    </section>
  );
};

export const ExtractedDocViewer: React.FC<{
  doc: ExtractedDoc;
  docPrefix: string;
  editableCode?: boolean;
  skipSectionIds?: string[];
}> = ({ doc, docPrefix, editableCode = false, skipSectionIds = [] }) => {
  const sections = doc.sections.filter((s) => !skipSectionIds.includes(s.id));
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-subtle)]/50 px-3.5 py-2 text-xs text-[var(--text-secondary)]">
        <span>
          Source Archive: <code className="font-mono-code">{doc.sourceFile}</code>
        </span>
        <span className="tabular-nums">{sections.length} integrated sections</span>
      </div>
      {sections.map((sec) => (
        <ExtractedSectionCard
          key={sec.id}
          section={sec}
          docPrefix={docPrefix}
          editableCode={editableCode}
          anchorPrefix={docPrefix}
        />
      ))}
    </div>
  );
};
