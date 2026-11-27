import 'dotenv/config';
import http from 'node:http';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { createRilApp } from './src/server/app';

const PORT = 3000;
const ROOT_DIR = import.meta.dirname;

const DISABLED_HMR_VITE_CLIENT_SHIM = `
const sheetsMap = new Map();
const linkSheetsMap = new Map();
if ("document" in globalThis) {
  document.querySelectorAll("style[data-vite-dev-id]").forEach((el) => {
    sheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
  document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id]').forEach((el) => {
    linkSheetsMap.set(el.getAttribute("data-vite-dev-id"), el);
  });
}
export function updateStyle(id, content) {
  if (linkSheetsMap.has(id)) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement("style");
    style.setAttribute("type", "text/css");
    style.setAttribute("data-vite-dev-id", id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  if (linkSheetsMap.has(id)) {
    document.querySelectorAll(\`link[rel="stylesheet"][data-vite-dev-id="\${CSS.escape(id)}"]\`).forEach((el) => el.remove());
    linkSheetsMap.delete(id);
  }
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  const noop = () => {};
  return {
    data: {},
    accept: noop,
    acceptExports: noop,
    dispose: noop,
    prune: noop,
    decline: noop,
    invalidate: noop,
    on: noop,
    off: noop,
    send: noop,
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== "." && url[0] !== "/") return url;
  const pathname = url.replace(/[?#].*$/, "");
  const { search, hash } = new URL(url, "http://vite.dev");
  return \`\${pathname}?\${queryToInject}\${search ? "&" + search.slice(1) : ""}\${hash || ""}\`;
}
export class ErrorOverlay extends HTMLElement {
  constructor(err) {
    super();
    this.textContent = err?.message || "Build error";
  }
}
if ("customElements" in globalThis && !customElements.get("vite-error-overlay")) {
  customElements.define("vite-error-overlay", ErrorOverlay);
}
`;

async function startServer() {
  const { app, dbPath, walEnabled, schemaVersion, close } = createRilApp();
  const httpServer = http.createServer(app);
  const hmrDisabled = process.env.DISABLE_HMR === 'true';
  let closeVite: (() => Promise<void>) | undefined;

  // Serve Pyodide WASM & Python stdlib assets locally so browser Python execution never relies on remote CDNs
  app.use('/pyodide', express.static(path.resolve(ROOT_DIR, 'node_modules/pyodide')));

  // Vite dev middleware OR static dist serving
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    if (hmrDisabled) {
      app.get('/@vite/client', (_req: Request, res: Response) => {
        res.type('application/javascript').send(DISABLED_HMR_VITE_CLIENT_SHIM);
      });
    }
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: hmrDisabled ? false : { server: httpServer },
        hmr: !hmrDisabled,
      },
      appType: 'spa',
    });
    closeVite = () => vite.close();
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(
      `[RIL Server] Running on http://0.0.0.0:${PORT} (mode=${isProd ? 'production' : 'development'}, db=${dbPath}, wal=${walEnabled}, schema=v${schemaVersion})`,
    );
  });

  const shutdown = () => {
    httpServer.close(() => {
      Promise.resolve(closeVite?.())
        .catch(() => undefined)
        .finally(() => {
          close();
          process.exit(0);
        });
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('[RIL Server] Fatal startup error:', err);
  process.exit(1);
});
