import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Code2,
  Play,
  RotateCcw,
  Terminal,
  XCircle,
} from 'lucide-react';
import {
  executeInSandbox,
  resetSandboxWorker,
  type SandboxExecutionResult,
} from '../../utils/executionEngine';
import type { UnitAssertionSpec } from '../../types/hllr';

export const CodeSandboxWorkbench: React.FC<{
  title: string;
  initialLanguage: 'sql' | 'python';
  sqlCode?: string;
  pythonCode?: string;
  allowLanguageSwitch?: boolean;
  tableName: string;
  columns: string[];
  rows: Record<string, string | number | boolean | null>[];
  assertions: UnitAssertionSpec[];
  onPassedAll?: () => void;
  extraToolbarAction?: React.ReactNode;
}> = ({
  title,
  initialLanguage,
  sqlCode = '',
  pythonCode = '',
  allowLanguageSwitch = true,
  tableName,
  columns,
  rows,
  assertions,
  onPassedAll,
  extraToolbarAction,
}) => {
  const [language, setLanguage] = useState<'sql' | 'python'>(initialLanguage);
  const [codeByLang, setCodeByLang] = useState<{ sql: string; python: string }>({
    sql: sqlCode,
    python: pythonCode,
  });
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<SandboxExecutionResult | null>(null);
  const [showSampleTable, setShowSampleTable] = useState(false);

  useEffect(() => {
    setLanguage(initialLanguage);
    setCodeByLang({ sql: sqlCode, python: pythonCode });
    setResult(null);
  }, [initialLanguage, sqlCode, pythonCode, tableName]);

  const activeCode = language === 'sql' ? codeByLang.sql : codeByLang.python;

  const handleRun = async () => {
    setRunning(true);
    try {
      const res = await executeInSandbox({
        language,
        code: activeCode,
        tableName,
        columns,
        rows,
        assertions,
      });
      setResult(res);
      if (res.allAssertionsPassed && onPassedAll) {
        onPassedAll();
      }
    } finally {
      setRunning(false);
    }
  };

  const handleReset = () => {
    resetSandboxWorker();
    setCodeByLang({ sql: sqlCode, python: pythonCode });
    setResult(null);
  };

  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <Terminal className="h-4 w-4 text-[var(--accent-teal)]" />
          <span className="text-xs font-bold text-[var(--text-primary)]">{title}</span>
          <span className="font-mono-code text-[11px] text-[var(--text-muted)]">
            · {tableName} ({rows.length} rows)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {allowLanguageSwitch && sqlCode && pythonCode ? (
            <div className="inline-flex rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setLanguage('sql')}
                className={`rounded px-2.5 py-1 font-semibold whitespace-nowrap ${
                  language === 'sql'
                    ? 'bg-[var(--accent-teal)] text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                SQL (SQLite WASM)
              </button>
              <button
                type="button"
                onClick={() => setLanguage('python')}
                className={`rounded px-2.5 py-1 font-semibold whitespace-nowrap ${
                  language === 'python'
                    ? 'bg-[var(--accent-teal)] text-white'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Python (Pyodide)
              </button>
            </div>
          ) : (
            <span className="font-mono-code text-[11px] font-semibold uppercase text-[var(--text-secondary)]">
              {language === 'sql' ? 'SQL · SQLite WASM' : 'Python · Pyodide Worker'}
            </span>
          )}

          <button
            type="button"
            onClick={() => setShowSampleTable((v) => !v)}
            className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
          >
            {showSampleTable ? 'Hide Input Data' : 'Inspect Input Data'}
          </button>

          <button
            type="button"
            onClick={handleReset}
            title="Reset script and restart isolated worker"
            className="inline-flex items-center gap-1 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset</span>
          </button>

          {extraToolbarAction}

          <button
            type="button"
            onClick={() => void handleRun()}
            disabled={running}
            className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent-teal)] px-3 py-1 text-xs font-semibold whitespace-nowrap text-white hover:bg-[var(--accent-teal-hover)] disabled:opacity-60"
          >
            <Play className="h-3.5 w-3.5" />
            <span>{running ? 'Running Worker...' : `Execute ${language.toUpperCase()}`}</span>
          </button>
        </div>
      </div>

      {showSampleTable ? (
        <div className="max-h-48 overflow-auto border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
          <table className="font-mono-code w-full border-collapse text-left text-[11px] tabular-nums">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[var(--text-secondary)]">
                {columns.map((c) => (
                  <th key={c} className="px-2 py-1 font-semibold">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, 12).map((r, idx) => (
                <tr key={idx} className="border-b border-[var(--border-subtle)]/50">
                  {columns.map((c) => (
                    <td key={c} className="px-2 py-1 text-[var(--text-primary)]">
                      {r[c] === null ? 'NULL' : String(r[c])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      <div className="grid grid-cols-1 divide-y divide-[var(--border-subtle)] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
        {/* Editor Pane (7 cols ~58%) */}
        <div className="lg:col-span-7">
          <div className="flex items-center justify-between bg-[var(--bg-code)] px-3.5 py-1.5 text-[11px] text-[#9EB2C8]">
            <span className="inline-flex items-center gap-1.5 font-mono-code">
              <Code2 className="h-3.5 w-3.5 text-[#58BFB7]" />
              <span>{language === 'sql' ? `${tableName}.sql` : `${tableName}.py`}</span>
            </span>
            <span className="font-mono-code">Worker Isolated · DATA / Table Preloaded</span>
          </div>
          <textarea
            aria-label={`${title} ${language.toUpperCase()} editor`}
            value={activeCode}
            onChange={(e) =>
              setCodeByLang((prev) => ({
                ...prev,
                [language]: e.target.value,
              }))
            }
            spellCheck={false}
            rows={11}
            className="font-mono-code block w-full resize-y bg-[var(--bg-code)] p-3.5 text-xs leading-relaxed text-[#E6EFF8] focus:outline-none"
          />
        </div>

        {/* Output & Assertions Pane (5 cols ~42%) */}
        <div className="flex flex-col justify-between bg-[var(--bg-canvas)] p-3.5 lg:col-span-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                Execution Output &amp; Assertions
              </span>
              {result ? (
                <span className="font-mono-code text-[var(--text-muted)] tabular-nums">
                  {result.runtimeLabel} · {result.durationMs}ms
                </span>
              ) : (
                <span className="text-[var(--text-muted)]">Click Execute to run</span>
              )}
            </div>

            {result?.error ? (
              <div className="rounded-md border border-[var(--status-error)]/40 bg-[var(--status-error-soft)] p-2.5 text-xs text-[var(--status-error)]">
                <strong>Execution Error:</strong> {result.error}
              </div>
            ) : null}

            {result ? (
              <pre className="font-mono-code max-h-36 overflow-auto rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2.5 text-[11px] whitespace-pre-wrap text-[var(--text-primary)]">
                {result.stdout}
              </pre>
            ) : (
              <div className="rounded-md border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] p-3 text-xs text-[var(--text-muted)]">
                Execution runs inside a sandboxed Web Worker. Unit assertions verify row counts, column contracts, and diagnostic outputs on every run.
              </div>
            )}

            {result && result.resultRows.length > 0 && language === 'sql' ? (
              <div className="max-h-36 overflow-auto rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
                <table className="font-mono-code w-full border-collapse text-left text-[11px] tabular-nums">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-subtle)]/50 text-[var(--text-secondary)]">
                      {result.resultColumns.map((col) => (
                        <th key={col} className="px-2 py-1 font-semibold">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {result.resultRows.slice(0, 10).map((row, idx) => (
                      <tr key={idx} className="border-b border-[var(--border-subtle)]/50">
                        {result.resultColumns.map((col) => (
                          <td key={col} className="px-2 py-1 text-[var(--text-primary)]">
                            {row[col] === null ? 'NULL' : String(row[col])}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}

            {/* Unit Assertions */}
            <div className="space-y-1.5 pt-1">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                Unit Assertions ({assertions.length})
              </div>
              {assertions.map((a) => {
                const evalItem = result?.assertions.find((x) => x.id === a.id);
                return (
                  <div
                    key={a.id}
                    className="flex items-start gap-2 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-[11px]"
                  >
                    {evalItem ? (
                      evalItem.passed ? (
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--status-success)]" />
                      ) : (
                        <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--status-error)]" />
                      )
                    ) : (
                      <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[var(--border-strong)]" />
                    )}
                    <div>
                      <div className="font-semibold text-[var(--text-primary)]">{a.label}</div>
                      {evalItem ? (
                        <div className="text-[var(--text-secondary)]">{evalItem.detail}</div>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
