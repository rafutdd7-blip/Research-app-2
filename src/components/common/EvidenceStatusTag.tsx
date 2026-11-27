import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileCheck2,
  HelpCircle,
  Lightbulb,
  SearchX,
  Sparkles,
} from 'lucide-react';
import type { EvidenceStatusType } from '../../types/workspace';

interface StatusConfig {
  label: string;
  bg: string;
  fg: string;
  border: string;
  Icon: React.ComponentType<{ className?: string }>;
}

const STATUS_MAP: Record<EvidenceStatusType, StatusConfig> = {
  'ai-generated': {
    label: 'AI-Generated Proposal',
    bg: 'bg-[var(--status-warning-soft)]',
    fg: 'text-[var(--status-warning)]',
    border: 'border-[var(--status-warning)]/30',
    Icon: Sparkles,
  },
  'researcher-proposed': {
    label: 'Researcher-Proposed Idea',
    bg: 'bg-[var(--status-info-soft)]',
    fg: 'text-[var(--status-info)]',
    border: 'border-[var(--status-info)]/30',
    Icon: Lightbulb,
  },
  'source-supported': {
    label: 'Source-Supported',
    bg: 'bg-[var(--status-success-soft)]',
    fg: 'text-[var(--status-success)]',
    border: 'border-[var(--status-success)]/30',
    Icon: FileCheck2,
  },
  unverified: {
    label: 'Needs Verification',
    bg: 'bg-[var(--status-neutral-soft)]',
    fg: 'text-[var(--status-neutral)]',
    border: 'border-[var(--status-neutral)]/30',
    Icon: HelpCircle,
  },
  'human-approved': {
    label: 'Human-Approved Decision',
    bg: 'bg-[var(--accent-teal-soft)]',
    fg: 'text-[var(--accent-teal)]',
    border: 'border-[var(--accent-teal)]/35',
    Icon: CheckCircle2,
  },
  'evidence-gap': {
    label: 'Potential Evidence Gap',
    bg: 'bg-[var(--status-warning-soft)]',
    fg: 'text-[var(--status-warning)]',
    border: 'border-[var(--status-warning)]/30',
    Icon: SearchX,
  },
  'research-gap': {
    label: 'Potential Research Gap',
    bg: 'bg-[var(--status-error-soft)]',
    fg: 'text-[var(--status-error)]',
    border: 'border-[var(--status-error)]/30',
    Icon: AlertTriangle,
  },
};

export const EvidenceStatusTag: React.FC<{
  status: EvidenceStatusType;
  customLabel?: string;
  className?: string;
}> = ({ status, customLabel, className = '' }) => {
  const cfg = STATUS_MAP[status];
  const Icon = cfg.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-semibold leading-5 ${cfg.bg} ${cfg.fg} ${cfg.border} ${className}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{customLabel || cfg.label}</span>
    </span>
  );
};
