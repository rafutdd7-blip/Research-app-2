/// <reference lib="webworker" />
import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js';
import sqlWasmUrl from 'sql.js/dist/sql-wasm.wasm?url';

interface WorkerExecuteRequest {
  requestId: string;
  language: 'sql' | 'python';
  code: string;
  tableName: string;
  columns: string[];
  rows: Record<string, string | number | boolean | null>[];
  resetRuntime?: boolean;
}

interface PyodideInstance {
  runPythonAsync: (code: string) => Promise<unknown>;
  globals: {
    set: (name: string, value: unknown) => void;
  };
}

let sqlPromise: Promise<SqlJsStatic> | null = null;
let pyodidePromise: Promise<PyodideInstance> | null = null;

async function getSqlEngine(): Promise<SqlJsStatic> {
  if (!sqlPromise) {
    sqlPromise = initSqlJs({
      locateFile: () => sqlWasmUrl,
    });
  }
  return sqlPromise;
}

async function getPyodideEngine(): Promise<PyodideInstance> {
  if (!pyodidePromise) {
    pyodidePromise = (async () => {
      const pyodideModuleUrl: string = '/pyodide/pyodide.mjs';
      const mod = (await import(/* @vite-ignore */ pyodideModuleUrl)) as {
        loadPyodide: (opts: { indexURL: string }) => Promise<PyodideInstance>;
      };
      return mod.loadPyodide({ indexURL: '/pyodide/' });
    })();
  }
  return pyodidePromise;
}

function createSqliteTableAndInsert(
  db: Database,
  tableName: string,
  columns: string[],
  rows: Record<string, string | number | boolean | null>[],
) {
  const safeTable = tableName.replace(/[^A-Za-z0-9_]/g, '_');
  const colDefs = columns.map((c) => `"${c.replace(/"/g, '')}"`).join(', ');
  db.run(`DROP TABLE IF EXISTS "${safeTable}";`);
  db.run(`CREATE TABLE "${safeTable}" (${colDefs});`);

  if (rows.length === 0) return;
  const placeholders = columns.map(() => '?').join(', ');
  const stmt = db.prepare(`INSERT INTO "${safeTable}" VALUES (${placeholders});`);
  try {
    for (const row of rows) {
      const vals = columns.map((c) => {
        const v = row[c];
        if (typeof v === 'boolean') return v ? 1 : 0;
        return v ?? null;
      });
      stmt.run(vals);
    }
  } finally {
    stmt.free();
  }
}

self.onmessage = async (event: MessageEvent<WorkerExecuteRequest>) => {
  const req = event.data;
  const started = performance.now();

  if (req.resetRuntime) {
    sqlPromise = null;
    pyodidePromise = null;
  }

  try {
    if (req.language === 'sql') {
      const SQL = await getSqlEngine();
      const db = new SQL.Database();
      try {
        createSqliteTableAndInsert(db, req.tableName, req.columns, req.rows);
        const results = db.exec(req.code);
        const durationMs = Math.round(performance.now() - started);
        if (results.length === 0) {
          self.postMessage({
            requestId: req.requestId,
            ok: true,
            runtimeLabel: 'SQLite WASM (sql.js Worker)',
            stdout: 'Query executed cleanly (0 result rows returned).',
            resultColumns: [],
            resultRows: [],
            durationMs,
          });
          return;
        }
        const last = results[results.length - 1];
        const resultRows = last.values.map((vals) => {
          const rec: Record<string, string | number | boolean | null> = {};
          last.columns.forEach((col, i) => {
            const cell = vals[i];
            rec[col] = cell instanceof Uint8Array ? `<BLOB ${cell.byteLength}B>` : (cell as string | number | null);
          });
          return rec;
        });
        self.postMessage({
          requestId: req.requestId,
          ok: true,
          runtimeLabel: 'SQLite WASM (sql.js Worker)',
          stdout: `Returned ${resultRows.length} row(s) across ${last.columns.length} column(s).`,
          resultColumns: last.columns,
          resultRows,
          durationMs,
        });
      } finally {
        db.close();
      }
      return;
    }

    // Python execution via local Pyodide WASM worker
    const pyodide = await getPyodideEngine();
    pyodide.globals.set('__RIL_DATA_JSON__', JSON.stringify(req.rows));
    const wrappedScript = `
import io, json, contextlib
DATA = json.loads(__RIL_DATA_JSON__)
_ril_stdout = io.StringIO()
with contextlib.redirect_stdout(_ril_stdout):
${req.code
  .split('\n')
  .map((line) => `    ${line}`)
  .join('\n')}
_ril_stdout.getvalue()
`;
    const stdoutRaw = await pyodide.runPythonAsync(wrappedScript);
    const durationMs = Math.round(performance.now() - started);
    self.postMessage({
      requestId: req.requestId,
      ok: true,
      runtimeLabel: 'Python 3 WASM (Pyodide Worker)',
      stdout: String(stdoutRaw ?? '').trim() || '(Executed cleanly with empty stdout)',
      resultColumns: req.columns,
      resultRows: req.rows,
      durationMs,
    });
  } catch (err) {
    const durationMs = Math.round(performance.now() - started);
    self.postMessage({
      requestId: req.requestId,
      ok: false,
      runtimeLabel: req.language === 'sql' ? 'SQLite WASM (sql.js Worker)' : 'Python 3 WASM (Pyodide Worker)',
      stdout: '',
      resultColumns: [],
      resultRows: [],
      durationMs,
      error: err instanceof Error ? err.message : String(err),
    });
  }
};
