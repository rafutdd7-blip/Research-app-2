import React, { useState } from 'react';
import { BookOpen, Check, Copy, Eye, PencilLine, RotateCcw, Terminal } from 'lucide-react';
import type { ContentBlock } from '../../types/content';
import { BlockListRenderer } from './AstRenderer';

export const CodeBlock: React.FC<{
  code: string;
  lang?: string;
  tag?: string;
  label?: string;
  isPrompt?: boolean;
  editable?: boolean;
  explanation?: ContentBlock[];
  simOutput?: string;
}> = ({
  code,
  lang = 'TEXT',
  tag,
  label,
  isPrompt = false,
  editable = false,
  explanation,
  simOutput,
}) => {
  const [text, setText] = useState(code);
  const [isEditing, setIsEditing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showExplain, setShowExplain] = useState(false);
  const [showSim, setShowSim] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors cleanly
    }
  };

  return (
    <div
      className={`research-surface my-4 overflow-hidden rounded-lg border ${
        isPrompt
          ? 'border-[var(--accent-teal)]/35 bg-[var(--accent-teal-soft)]/50'
          : 'border-[#1E2E42] bg-[var(--bg-code)]'
      }`}
    >
      <div
        className={`flex flex-wrap items-center justify-between gap-2 border-b px-3.5 py-2 text-xs ${
          isPrompt
            ? 'border-[var(--accent-teal)]/20 bg-[var(--accent-teal-soft)] text-[var(--accent-teal)]'
            : 'border-[#1E2E42] bg-[#132236] text-[#9FB3C8]'
        }`}
      >
        <div className="flex min-w-0 items-center gap-2">
          <Terminal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="font-mono-code font-bold uppercase tracking-wider">
            {tag || (isPrompt ? 'AI Prompt Template' : lang)}
          </span>
          {label ? (
            <span className="truncate font-medium opacity-90">· {label}</span>
          ) : null}
        </div>
        <div className="flex items-center gap-1.5">
          {explanation && explanation.length > 0 ? (
            <button
              type="button"
              onClick={() => setShowExplain((v) => !v)}
              className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-semibold transition-colors ${
                isPrompt
                  ? 'border-[var(--accent-teal)]/30 bg-[var(--bg-surface)] text-[var(--accent-teal)] hover:bg-[var(--accent-teal-soft)]'
                  : 'border-[#2B415E] bg-[#1B2D45] text-[#D7E3EC] hover:bg-[#243B59]'
              }`}
            >
              <BookOpen className="h-3 w-3" />
              <span>{showExplain ? 'Hide Explanation' : 'Explain Code'}</span>
            </button>
          ) : null}
          {simOutput ? (
            <button
              type="button"
              onClick={() => setShowSim((v) => !v)}
              className="inline-flex items-center gap-1 rounded border border-[#2B415E] bg-[#1B2D45] px-2 py-1 text-[11px] font-semibold text-[#E2B35B] hover:bg-[#243B59]"
            >
              <Eye className="h-3 w-3" />
              <span>{showSim ? 'Hide Sim Preview' : 'Simulated Preview'}</span>
            </button>
          ) : null}
          {editable ? (
            <button
              type="button"
              onClick={() => setIsEditing((v) => !v)}
              className="inline-flex items-center gap-1 rounded border border-[#2B415E] bg-[#1B2D45] px-2 py-1 text-[11px] font-semibold text-[#D7E3EC] hover:bg-[#243B59]"
            >
              <PencilLine className="h-3 w-3" />
              <span>{isEditing ? 'Done' : 'Edit'}</span>
            </button>
          ) : null}
          {text !== code ? (
            <button
              type="button"
              onClick={() => setText(code)}
              title="Reset to original"
              className="inline-flex items-center gap-1 rounded border border-[#2B415E] bg-[#1B2D45] px-2 py-1 text-[11px] font-semibold text-[#D7E3EC] hover:bg-[#243B59]"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          ) : null}
          <button
            type="button"
            data-copy-btn="true"
            onClick={handleCopy}
            className={`inline-flex items-center gap-1 rounded border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
              copied
                ? 'border-[var(--status-success)] bg-[var(--status-success)] text-white'
                : isPrompt
                  ? 'border-[var(--accent-teal)]/35 bg-[var(--bg-surface)] text-[var(--accent-teal)] hover:bg-[var(--accent-teal)] hover:text-white'
                  : 'border-[#2B415E] bg-[#1B2D45] text-[#D7E3EC] hover:bg-[var(--accent-teal)] hover:text-white'
            }`}
          >
            {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>

      {isEditing ? (
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={Math.min(18, Math.max(5, text.split('\n').length + 1))}
          className={`font-mono-code w-full resize-y p-4 text-[13px] leading-relaxed focus:outline-none ${
            isPrompt
              ? 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
              : 'bg-[var(--bg-code)] text-[#D7E3EC]'
          }`}
        />
      ) : (
        <pre
          className={`font-mono-code overflow-x-auto p-4 text-[13px] leading-relaxed ${
            isPrompt
              ? 'whitespace-pre-wrap break-words text-[var(--text-primary)]'
              : 'text-[#DCE7F2]'
          }`}
        >
          <code>{text}</code>
        </pre>
      )}

      {showSim && simOutput ? (
        <div className="border-t border-[#1E2E42] bg-[#09121E] px-4 py-3 text-xs text-[#C7D5E5]">
          <div className="mb-1 flex items-center gap-2 font-semibold text-[#E2B35B]">
            <span>SIMULATED PREVIEW (Illustrative structure only — browser does not run live R)</span>
          </div>
          <pre className="font-mono-code whitespace-pre-wrap text-[12px] leading-relaxed text-[#9FC4C0]">
            {simOutput}
          </pre>
        </div>
      ) : null}

      {showExplain && explanation && explanation.length > 0 ? (
        <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3.5 text-sm text-[var(--text-primary)]">
          <div className="mb-1.5 text-xs font-bold uppercase tracking-wider text-[var(--accent-teal)]">
            Line-by-Line Explanation
          </div>
          <BlockListRenderer blocks={explanation} />
        </div>
      ) : null}
    </div>
  );
};
