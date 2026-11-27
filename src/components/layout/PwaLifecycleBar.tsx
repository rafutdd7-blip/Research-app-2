import React from 'react';
import { Download, RefreshCw, WifiOff, X } from 'lucide-react';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { useRegisterPWAUpdate } from '../../hooks/useRegisterPWAUpdate';

export const PwaLifecycleBar: React.FC = () => {
  const isOnline = useOnlineStatus();
  const { canInstall, promptInstall } = usePWAInstall();
  const {
    needRefresh,
    offlineReady,
    dismissRefresh,
    dismissOfflineReady,
    applySafeRestartUpdate,
  } = useRegisterPWAUpdate();

  if (isOnline && !canInstall && !needRefresh && !offlineReady) {
    return null;
  }

  return (
    <div className="no-print border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-2 text-xs md:px-6">
      <div className="mx-auto flex max-w-[1260px] flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3">
          {!isOnline ? (
            <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--accent-amber-ink)]">
              <WifiOff className="h-3.5 w-3.5" />
              <span>Offline Mode — Local IndexedDB &amp; Cached Living Manuals active</span>
            </span>
          ) : null}

          {offlineReady && !needRefresh ? (
            <span className="inline-flex items-center gap-2 text-[var(--status-success)]">
              <span className="font-semibold">App cached for offline academic work.</span>
              <button
                type="button"
                onClick={dismissOfflineReady}
                aria-label="Dismiss offline ready notification"
                className="rounded p-0.5 hover:bg-black/10"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ) : null}

          {needRefresh ? (
            <div className="flex flex-wrap items-center gap-2 text-[var(--text-primary)]">
              <RefreshCw className="h-3.5 w-3.5 text-[var(--accent-teal)]" />
              <span className="font-semibold">
                Verified application update staged in isolated cache. Restart when ready (IndexedDB preserved).
              </span>
              <button
                type="button"
                onClick={() => void applySafeRestartUpdate()}
                className="rounded bg-[var(--accent-teal)] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[var(--accent-teal-hover)]"
              >
                Apply &amp; Restart Safely
              </button>
              <button
                type="button"
                onClick={dismissRefresh}
                className="rounded border border-[var(--border-subtle)] px-2 py-1 text-[11px] font-semibold"
              >
                Later
              </button>
            </div>
          ) : null}
        </div>

        {canInstall ? (
          <button
            type="button"
            onClick={() => void promptInstall()}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--accent-teal)]/50 bg-[var(--bg-surface)] px-3 py-1 text-[11px] font-bold text-[var(--accent-teal)] hover:bg-[var(--accent-teal-soft)]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Install Desktop/Mobile App</span>
          </button>
        ) : null}
      </div>
    </div>
  );
};
