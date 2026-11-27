import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export const Accordion: React.FC<{
  num?: string;
  title: string;
  subtitle?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
  className?: string;
}> = ({ num, title, subtitle, defaultOpen = false, children, className = '' }) => {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div
      className={`research-surface mb-3 overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] ${className}`}
    >
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center gap-3.5 px-4 py-3.5 text-left transition-colors hover:bg-[var(--bg-subtle)]/60"
      >
        {num ? (
          <span className="font-mono-code flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[var(--bg-nav)] text-xs font-bold text-white">
            {num}
          </span>
        ) : null}
        <span className="min-w-0 flex-1">
          <span className="font-display block text-[15.5px] font-semibold text-[var(--text-primary)]">
            {title}
          </span>
          {subtitle ? (
            <span className="mt-0.5 block text-xs text-[var(--text-secondary)]">{subtitle}</span>
          ) : null}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[var(--accent-teal)] transition-transform duration-200 ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>
      {open ? (
        <div className="border-t border-[var(--border-subtle)] px-5 py-4">{children}</div>
      ) : null}
    </div>
  );
};
