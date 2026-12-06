import type { IncomingMessage, ServerResponse } from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

export type CustomMockHandler = (
  req: IncomingMessage,
  res: ServerResponse,
  body: Record<string, unknown>,
) => unknown | Promise<unknown>;

export interface LoadedCustomMockRoute {
  method: string;
  pathname: string;
  handler: CustomMockHandler | unknown;
}

/** Load optional user mock modules from `<cwd>/mock/*.ts|*.js|*.mjs`. */
export async function loadCustomMockRoutes(mockDir = path.resolve(process.cwd(), 'mock')): Promise<LoadedCustomMockRoute[]> {
  if (!fs.existsSync(mockDir)) return [];
  const entries = fs.readdirSync(mockDir, { withFileTypes: true });
  const routes: LoadedCustomMockRoute[] = [];

  for (const entry of entries) {
    if (!entry.isFile() || !/\.(ts|js|mjs)$/i.test(entry.name)) continue;
    const fullPath = path.join(mockDir, entry.name);
    const cacheBustUrl = `${fullPath}?t=${Date.now()}`;
    try {
      const mod = (await import(cacheBustUrl)) as { default?: Record<string, unknown> } & Record<string, unknown>;
      const table = mod.default && typeof mod.default === 'object' ? mod.default : mod;
      for (const [routeKey, handler] of Object.entries(table)) {
        const parts = routeKey.trim().split(/\s+/);
        if (parts.length === 2) {
          routes.push({
            method: (parts[0] ?? 'GET').toUpperCase(),
            pathname: parts[1] ?? '/',
            handler,
          });
        } else if (routeKey.startsWith('/')) {
          routes.push({ method: 'GET', pathname: routeKey, handler });
        }
      }
    } catch {
      // skip invalid mock file cleanly
    }
  }
  return routes;
}

export interface ViteMockPluginOptions {
  prefix?: string;
  schemaPath?: string;
  mockDir?: string;
}

/**
 * Vite dev-server middleware plugin that serves `/api/*` mock routes and `mock/*` overrides in-process.
 */
export function svadminMockVitePlugin(options: ViteMockPluginOptions = {}) {
  const prefix = (options.prefix ?? '/api').replace(/\/$/, '');
  return {
    name: 'svadmin-mock-plugin',
    configureServer(server: { middlewares: { use: (fn: (req: IncomingMessage, res: ServerResponse, next: () => void) => void) => void } }) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url ?? '/', 'http://127.0.0.1');
        if (!url.pathname.startsWith(prefix)) {
          next();
          return;
        }
        const routes = await loadCustomMockRoutes(options.mockDir);
        const method = (req.method ?? 'GET').toUpperCase();
        const match = routes.find((r) => r.method === method && (r.pathname === url.pathname || `${prefix}${r.pathname}` === url.pathname));
        if (!match) {
          next();
          return;
        }
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        if (typeof match.handler === 'function') {
          const out = await (match.handler as CustomMockHandler)(req, res, {});
          if (!res.writableEnded && out !== undefined) res.end(JSON.stringify(out));
          return;
        }
        res.end(JSON.stringify(match.handler));
      });
    },
  };
}
