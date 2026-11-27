import React from 'react';

export interface TabItem {
  id: string;
  label: string;
  badge?: string | number;
}

export const Tabs: React.FC<{
  tabs: TabItem[];
  activeTab: string;
  onChange: (id: string) => void;
  className?: string;
}> = ({ tabs, activeTab, onChange, className = '' }) => {
  return (
    <div
      role="tablist"
      className={`mb-5 flex flex-wrap gap-1.5 border-b border-[var(--border-subtle)] pb-2 ${className}`}
    >
      {tabs.map((tab) => {
        const active = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={`inline-flex items-center gap-2 rounded-md border px-3.5 py-2 text-sm font-semibold whitespace-nowrap transition-colors ${
              active
                ? 'border-[var(--accent-teal)] bg-[var(--accent-teal)] text-white'
                : 'border-transparent bg-transparent text-[var(--text-secondary)] hover:border-[var(--border-subtle)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
            }`}
          >
            <span>{tab.label}</span>
            {tab.badge !== undefined ? (
              <span
                className={`font-mono-code rounded px-1.5 py-0.5 text-[11px] font-bold ${
                  active
                    ? 'bg-white/20 text-white'
                    : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                {tab.badge}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
};
