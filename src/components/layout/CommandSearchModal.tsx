import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, BookOpen, FileText, Layers, Search } from 'lucide-react';
import { getSearchIndex } from '../../data/searchIndex';
import { useWorkspace } from '../../state/WorkspaceContext';
import { Modal } from '../common/Modal';

export const CommandSearchModal: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  const { navigateTo } = useWorkspace();
  const [query, setQuery] = useState('');
  const [filterKind, setFilterKind] = useState<'all' | 'module' | 'section' | 'glossary'>('all');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 40);
    } else {
      setQuery('');
    }
  }, [open]);

  const index = useMemo(() => getSearchIndex(), []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pool =
      filterKind === 'all' ? index : index.filter((h) => h.kind === filterKind);
    if (!q) {
      return pool.slice(0, 18);
    }
    const terms = q.split(/\s+/).filter(Boolean);
    return pool
      .filter((h) => terms.every((t) => h.searchText.includes(t)))
      .slice(0, 32);
  }, [index, query, filterKind]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Search Curriculum, R Scripts & Glossary"
      subtitle="Full-text client-side search across all integrated modules, sections, tables, and glossary terms."
      maxWidthClass="max-w-3xl"
    >
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search terms (e.g., PRISMA, Kappa, OpenAlex, renv, Puzzle, Arm E, ডুপ্লিকেট)..."
            className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-2 pr-3 pl-9 text-sm text-[var(--text-primary)] focus:border-[var(--accent-teal)] focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-1">
          {(['all', 'module', 'section', 'glossary'] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setFilterKind(k)}
              className={`rounded-md border px-2.5 py-1.5 text-xs font-semibold capitalize ${
                filterKind === k
                  ? 'border-[var(--accent-teal)] bg-[var(--accent-teal)] text-white'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
              }`}
            >
              {k}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-2 text-xs text-[var(--text-muted)] tabular-nums">
        Showing {results.length} {query.trim() ? 'matching' : 'featured'} entries
      </div>

      {results.length === 0 ? (
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-6 text-center text-sm text-[var(--text-secondary)]">
          No entries match "{query}". Try broader English or Bengali keywords.
        </div>
      ) : (
        <ul className="divide-y divide-[var(--border-subtle)] rounded-lg border border-[var(--border-subtle)]">
          {results.map((hit) => {
            const Icon =
              hit.kind === 'module'
                ? Layers
                : hit.kind === 'glossary'
                  ? BookOpen
                  : FileText;
            return (
              <li key={hit.id}>
                <button
                  type="button"
                  onClick={() => {
                    navigateTo(hit.moduleId, hit.sectionId || null, hit.title);
                    onClose();
                  }}
                  className="flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-[var(--bg-subtle)]/55"
                >
                  <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-teal)]" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-[var(--text-primary)]">
                        {hit.title}
                      </span>
                      <span className="font-mono-code rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-[var(--text-secondary)]">
                        {hit.kind}
                      </span>
                    </div>
                    <div className="text-xs font-medium text-[var(--accent-teal)]">
                      {hit.subtitle}
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-xs text-[var(--text-secondary)]">
                      {hit.snippet}
                    </p>
                  </div>
                  <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Modal>
  );
};
