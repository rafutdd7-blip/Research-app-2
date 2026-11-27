import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, ShieldCheck } from 'lucide-react';
import type { CalloutVariant } from '../../types/content';

const VARIANT_STYLES: Record<
  CalloutVariant,
  { container: string; iconColor: string; label: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  info: {
    container: 'bg-[var(--status-info-soft)] border-[var(--status-info)]/25',
    iconColor: 'text-[var(--status-info)]',
    label: 'Methodological Guidance',
    Icon: Info,
  },
  teal: {
    container: 'bg-[var(--accent-teal-soft)] border-[var(--accent-teal)]/25',
    iconColor: 'text-[var(--accent-teal)]',
    label: 'Core Protocol Rule',
    Icon: ShieldCheck,
  },
  amber: {
    container: 'bg-[var(--accent-amber-soft)] border-[var(--accent-amber)]/35',
    iconColor: 'text-[var(--accent-amber-ink)]',
    label: 'Verification Checkpoint',
    Icon: AlertTriangle,
  },
  warn: {
    container: 'bg-[var(--status-warning-soft)] border-[var(--status-warning)]/30',
    iconColor: 'text-[var(--status-warning)]',
    label: 'Caution',
    Icon: AlertTriangle,
  },
  red: {
    container: 'bg-[var(--status-error-soft)] border-[var(--status-error)]/30',
    iconColor: 'text-[var(--status-error)]',
    label: 'Critical Boundary',
    Icon: AlertCircle,
  },
  green: {
    container: 'bg-[var(--status-success-soft)] border-[var(--status-success)]/30',
    iconColor: 'text-[var(--status-success)]',
    label: 'Verified Standard',
    Icon: CheckCircle2,
  },
};

export const MethodologyCallout: React.FC<{
  variant?: CalloutVariant;
  title?: string;
  children: React.ReactNode;
  className?: string;
}> = ({ variant = 'info', title, children, className = '' }) => {
  const style = VARIANT_STYLES[variant] || VARIANT_STYLES.info;
  const Icon = style.Icon;
  return (
    <div
      className={`research-surface my-4 rounded-lg border px-4 py-3.5 text-sm leading-relaxed ${style.container} ${className}`}
    >
      <div className={`mb-1.5 flex items-center gap-2 text-xs font-bold uppercase tracking-wider ${style.iconColor}`}>
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{title || style.label}</span>
      </div>
      <div className="text-[var(--text-primary)] [&>p:last-child]:mb-0 [&>ul:last-child]:mb-0">
        {children}
      </div>
    </div>
  );
};
