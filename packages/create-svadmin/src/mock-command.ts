import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import pc from 'picocolors';
import { synthesizeFieldValue } from './mock-faker';
import {
  buildCompiledMockRoute,
  matchCustomMockRoute,
  wrapMockResponse,
  type CustomMockHandler,
  type CustomMockRouteInput,
  type LoadedCustomMockRoute,
  type MockEnvelopeConfig,
  type MockIncomingMessage,
} from './mock-route-matcher';
import { loadCustomMockRoutes } from './vite-mock-plugin';

export interface MockResourceSeed {
  name: string;
  fields: Array<{ key: string; type?: string }>;
  rows: Array<Record<string, unknown>>;
}

export interface MockServerOptions {
  port?: number;
  host?: string;
  schemaPath?: string;
  prefix?: string;
  resources?: MockResourceSeed[];
  delay?: number;
  errorRate?: number;
  seed?: number;
  persistPath?: string;
  watch?: boolean;
  mockDir?: string;
  routes?: CustomMockRouteInput[];
  envelope?: MockEnvelopeConfig;
}

export interface MockServerHandle {
  url: string;
  port: number;
  resources: string[];
  close: () => Promise<void>;
}

function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DEFAULT_RESOURCES: MockResourceSeed[] = [
  {
    name: 'users',
    fields: [
      { key: 'name', type: 'text' },
      { key: 'email', type: 'email' },
      { key: 'role', type: 'select' },
      { key: 'active', type: 'boolean' },
    ],
    rows: [
      { id: '1', name: 'Alice Zhang', email: 'alice@example.com', role: 'admin', active: true },
      { id: '2', name: 'Bob Li', email: 'bob@example.com', role: 'editor', active: true },
      { id: '3', name: 'Cara Wang', email: 'cara@example.com', role: 'viewer', active: false },
    ],
  },
  {
    name: 'orders',
    fields: [
      { key: 'code', type: 'text' },
      { key: 'amount', type: 'currency' },
      { key: 'status', type: 'select' },
    ],
    rows: [
      { id: '101', code: 'ORD-1001', amount: 1280, status: 'paid' },
      { id: '102', code: 'ORD-1002', amount: 460, status: 'pending' },
    ],
  },
];

function sampleValueForField(field: { key: string; type?: string }, index: number): unknown {
  return synthesizeFieldValue(field, index);
}

export function loadMockResources(schemaPath?: string): MockResourceSeed[] {
  const candidate = schemaPath
    ? path.resolve(process.cwd(), schemaPath)
    : path.resolve(process.cwd(), 'svadmin.schema.json');
  if (!fs.existsSync(candidate)) {
    const srcResources = path.resolve(process.cwd(), 'src', 'resources.ts');
    if (fs.existsSync(srcResources)) {
      const sourceText = fs.readFileSync(srcResources, 'utf8');
      const discovered: MockResourceSeed[] = [];
      for (const match of sourceText.matchAll(/\bname:\s*['"]([a-zA-Z0-9_-]+)['"]/g)) {
        const resName = match[1];
        if (!resName || discovered.some((entry) => entry.name === resName)) continue;
        const fields = [{ key: 'name', type: 'text' }, { key: 'status', type: 'text' }];
        discovered.push({
          name: resName,
          fields,
          rows: Array.from({ length: 5 }, (_, idx) => ({
            id: String(idx + 1),
            name: `${resName}-${idx + 1}`,
            status: idx % 2 === 0 ? 'active' : 'pending',
          })),
        });
      }
      if (discovered.length > 0) return discovered;
    }
    return structuredClone(DEFAULT_RESOURCES);
  }

  try {
    const parsed = JSON.parse(fs.readFileSync(candidate, 'utf8')) as {
      resources?: Array<{
        name?: string;
        fields?: Array<{ key: string; type?: string }>;
      }>;
    };
    const entries = Array.isArray(parsed.resources) ? parsed.resources : [];
    const loaded = entries
      .filter((entry): entry is { name: string; fields?: Array<{ key: string; type?: string }> } =>
        typeof entry?.name === 'string' && entry.name.trim().length > 0,
      )
      .map((entry) => {
        const fields = Array.isArray(entry.fields) && entry.fields.length > 0
          ? entry.fields
          : [{ key: 'name', type: 'text' }, { key: 'status', type: 'text' }];
        const rows = Array.from({ length: 5 }, (_, idx) => {
          const record: Record<string, unknown> = { id: String(idx + 1) };
          for (const field of fields) {
            if (field.key === 'id') continue;
            record[field.key] = sampleValueForField(field, idx);
          }
          return record;
        });
        return { name: entry.name.trim(), fields, rows };
      });
    return loaded.length > 0 ? loaded : structuredClone(DEFAULT_RESOURCES);
  } catch {
    return structuredClone(DEFAULT_RESOURCES);
  }
}

function readJsonBody(req: http.IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', () => {
      const text = Buffer.concat(chunks).toString('utf8').trim();
      if (!text) {
        resolve({});
        return;
      }
      try {
        const parsed = JSON.parse(text) as unknown;
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          resolve(parsed as Record<string, unknown>);
        } else {
          reject(new Error('Expected JSON object body'));
        }
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res: http.ServerResponse, status: number, payload: unknown, headers: Record<string, string> = {}): void {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    'Access-Control-Expose-Headers': 'X-Total-Count',
    ...headers,
  });
  res.end(JSON.stringify(payload));
}

export async function createMockServer(options: MockServerOptions = {}): Promise<MockServerHandle> {
  const host = options.host ?? '127.0.0.1';
  const port = options.port ?? 0;
  const prefix = (options.prefix ?? '/api').replace(/\/$/, '');
  const delayMs = Math.max(0, Number(options.delay ?? 0));
  const errorRate = Math.max(0, Math.min(1, Number(options.errorRate ?? 0)));
  const rng = options.seed !== undefined ? createSeededRng(options.seed) : Math.random;
  const persistFile = options.persistPath ? path.resolve(process.cwd(), options.persistPath) : undefined;
  const seeds = options.resources ? structuredClone(options.resources) : loadMockResources(options.schemaPath);
  const store = new Map<string, Array<Record<string, unknown>>>(
    seeds.map((seed) => [seed.name, seed.rows.map((row) => ({ ...row }))]),
  );
  let customRoutes: LoadedCustomMockRoute[] = [
    ...(options.routes ?? []).map((r) => buildCompiledMockRoute(r.method ?? 'GET', r.pattern, r.handler)),
    ...(await loadCustomMockRoutes(options.mockDir)),
  ];
  const watchers: fs.FSWatcher[] = [];
  if (options.watch) {
    const schemaTarget = options.schemaPath
      ? path.resolve(process.cwd(), options.schemaPath)
      : path.resolve(process.cwd(), 'svadmin.schema.json');
    if (fs.existsSync(schemaTarget)) {
      watchers.push(fs.watch(schemaTarget, () => {
        for (const seed of loadMockResources(options.schemaPath)) {
          if (!store.has(seed.name)) store.set(seed.name, seed.rows.map((row) => ({ ...row })));
        }
      }));
    }
    const mockDirPath = options.mockDir ?? path.resolve(process.cwd(), 'mock');
    if (fs.existsSync(mockDirPath)) {
      watchers.push(fs.watch(mockDirPath, () => {
        void loadCustomMockRoutes(mockDirPath).then((routes) => {
          customRoutes = [
            ...(options.routes ?? []).map((r) => buildCompiledMockRoute(r.method ?? 'GET', r.pattern, r.handler)),
            ...routes,
          ];
        });
      }));
    }
  }
  if (persistFile && fs.existsSync(persistFile)) {
    try {
      const persisted = JSON.parse(fs.readFileSync(persistFile, 'utf8')) as Record<string, Array<Record<string, unknown>>>;
      if (persisted && typeof persisted === 'object') {
        for (const [k, rows] of Object.entries(persisted)) {
          if (Array.isArray(rows)) store.set(k, rows);
        }
      }
    } catch {
      // ignore corrupt persisted snapshot
    }
  }
  const flushStore = () => {
    if (!persistFile) return;
    fs.mkdirSync(path.dirname(persistFile), { recursive: true });
    fs.writeFileSync(persistFile, JSON.stringify(Object.fromEntries(store.entries()), null, 2));
  };
  let nextIdSeq = 1000;

  const server = http.createServer(async (req, res) => {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type,Authorization',
      });
      res.end();
      return;
    }

    if (delayMs > 0) {
      await new Promise((r) => setTimeout(r, delayMs));
    }

    const reqUrl = new URL(req.url ?? '/', `http://${host}`);
    const pathname = reqUrl.pathname;
    const reqMethod = (req.method ?? 'GET').toUpperCase();
    const sendEnvelopedJson = (
      status: number,
      payload: unknown,
      headers: Record<string, string> = {},
      total?: number,
    ): void => {
      sendJson(res, status, wrapMockResponse(payload, status, reqMethod, pathname, options.envelope, total), headers);
    };

    if (pathname === '/health' || pathname === `${prefix}/health`) {
      sendEnvelopedJson(200, { ok: true, resources: [...store.keys()] });
      return;
    }

    const relative = prefix && pathname.startsWith(prefix) ? pathname.slice(prefix.length) : pathname;
    const customMatch = matchCustomMockRoute(customRoutes, reqMethod, pathname, prefix);
    if (customMatch) {
      try {
        const matchedReq = req as MockIncomingMessage;
        matchedReq.params = customMatch.params;
        const body = reqMethod === 'GET' || reqMethod === 'DELETE' ? {} : await readJsonBody(req);
        const result = typeof customMatch.route.handler === 'function'
          ? await (customMatch.route.handler as CustomMockHandler)(matchedReq, res, body, customMatch.params)
          : customMatch.route.handler;
        if (!res.writableEnded) sendEnvelopedJson(200, result ?? {});
      } catch (err) {
        sendEnvelopedJson(500, { error: err instanceof Error ? err.message : 'Mock handler error' });
      }
      return;
    }

    // Built-in mock auth endpoints (/auth/login, /auth/me, /auth/refresh, /auth/logout)
    if (relative === '/auth/login' && req.method === 'POST') {
      const body: Record<string, unknown> = await readJsonBody(req).catch(() => ({}));
      const identifier = String(body['email'] ?? body['username'] ?? 'demo@example.com');
      sendJson(res, 200, {
        token: 'mock-access-token',
        refreshToken: 'mock-refresh-token',
        user: { id: '1', name: identifier.split('@')[0] || 'Demo User', email: identifier, roles: ['admin'] },
      });
      return;
    }
    if (relative === '/auth/me' && req.method === 'GET') {
      sendJson(res, 200, { id: '1', name: 'Demo User', email: 'demo@example.com', roles: ['admin'] });
      return;
    }
    if (relative === '/auth/refresh' && req.method === 'POST') {
      sendJson(res, 200, { token: 'mock-access-token-refreshed', refreshToken: 'mock-refresh-token' });
      return;
    }
    if (relative === '/auth/logout' && req.method === 'POST') {
      sendJson(res, 200, { ok: true });
      return;
    }

    if (errorRate > 0 && rng() < errorRate) {
      sendJson(res, 500, { error: 'Simulated mock server error', rate: errorRate });
      return;
    }

    const segments = relative.split('/').filter(Boolean);
    const resourceName = segments[0];
    const recordId = segments[1];

    const list = resourceName ? store.get(resourceName) : undefined;
    if (!resourceName || !list) {
      sendJson(res, 404, { error: 'Resource not found', resource: resourceName ?? null });
      return;
    }

    if (req.method === 'GET' && recordId === undefined) {
      let filtered = [...list];
      const reserved = new Set(['_start', '_end', '_sort', '_order', 'page', 'pageSize', 'q']);
      const queryQ = reqUrl.searchParams.get('q')?.trim().toLowerCase();
      if (queryQ) {
        filtered = filtered.filter((row) =>
          Object.values(row).some((val) => String(val ?? '').toLowerCase().includes(queryQ)),
        );
      }
      for (const [key, value] of reqUrl.searchParams.entries()) {
        if (reserved.has(key) || value === '') continue;
        const lower = value.toLowerCase();
        filtered = filtered.filter((row) => String(row[key] ?? '').toLowerCase().includes(lower));
      }

      const sortField = reqUrl.searchParams.get('_sort');
      const sortOrder = reqUrl.searchParams.get('_order')?.toUpperCase() === 'DESC' ? -1 : 1;
      if (sortField) {
        filtered.sort((a, b) => {
          const av = String(a[sortField] ?? '');
          const bv = String(b[sortField] ?? '');
          return av.localeCompare(bv) * sortOrder;
        });
      }

      const total = filtered.length;
      const startParam = reqUrl.searchParams.get('_start');
      const endParam = reqUrl.searchParams.get('_end');
      let sliced = filtered;
      if (startParam !== null || endParam !== null) {
        const start = Math.max(0, Number(startParam ?? 0));
        const end = Math.max(start, Number(endParam ?? total));
        sliced = filtered.slice(start, end);
      } else {
        const page = Number(reqUrl.searchParams.get('page') ?? 1);
        const pageSize = Number(reqUrl.searchParams.get('pageSize') ?? total);
        if (Number.isFinite(page) && Number.isFinite(pageSize) && page >= 1 && pageSize > 0) {
          const start = (page - 1) * pageSize;
          sliced = filtered.slice(start, start + pageSize);
        }
      }

      sendEnvelopedJson(200, sliced, { 'X-Total-Count': String(total) }, total);
      return;
    }

    if (req.method === 'GET' && recordId !== undefined) {
      const found = list.find((item) => String(item['id']) === recordId);
      if (!found) {
        sendEnvelopedJson(404, { error: 'Not found' });
        return;
      }
      sendEnvelopedJson(200, found);
      return;
    }

    if (req.method === 'POST' && recordId === undefined) {
      try {
        const body = await readJsonBody(req);
        const id = body['id'] !== undefined ? String(body['id']) : String(++nextIdSeq);
        const created = { ...body, id };
        list.push(created);
        flushStore();
        sendEnvelopedJson(201, created);
      } catch (err) {
        sendEnvelopedJson(400, { error: err instanceof Error ? err.message : 'Invalid JSON' });
      }
      return;
    }

    if ((req.method === 'PATCH' || req.method === 'PUT') && recordId !== undefined) {
      const idx = list.findIndex((item) => String(item['id']) === recordId);
      if (idx === -1) {
        sendEnvelopedJson(404, { error: 'Not found' });
        return;
      }
      const existing = list[idx];
      if (!existing) {
        sendEnvelopedJson(404, { error: 'Not found' });
        return;
      }
      try {
        const body = await readJsonBody(req);
        const updated = req.method === 'PUT' ? { ...body, id: existing['id'] } : { ...existing, ...body, id: existing['id'] };
        list[idx] = updated;
        flushStore();
        sendEnvelopedJson(200, updated);
      } catch (err) {
        sendEnvelopedJson(400, { error: err instanceof Error ? err.message : 'Invalid JSON' });
      }
      return;
    }

    if (req.method === 'DELETE' && recordId !== undefined) {
      const idx = list.findIndex((item) => String(item['id']) === recordId);
      if (idx === -1) {
        sendEnvelopedJson(404, { error: 'Not found' });
        return;
      }
      const [removed] = list.splice(idx, 1);
      flushStore();
      sendEnvelopedJson(200, removed);
      return;
    }

    sendEnvelopedJson(405, { error: 'Method not allowed' });
  });

  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => resolve());
  });

  const address = server.address();
  const actualPort = typeof address === 'object' && address ? address.port : port;
  return {
    url: `http://${host}:${actualPort}${prefix}`,
    port: actualPort,
    resources: [...store.keys()],
    close: () =>
      new Promise<void>((resolve, reject) => {
        for (const w of watchers) w.close();
        server.close((err) => (err ? reject(err) : resolve()));
      }),
  };
}

import { parseArgs } from 'node:util';

export function parseMockArguments(args: string[]): MockServerOptions {
  let values: Record<string, string | boolean | undefined>;
  try {
    const parsed = parseArgs({
      args: [...args],
      strict: true,
      allowPositionals: true,
      options: {
        port: { type: 'string', short: 'p' },
        schema: { type: 'string', short: 's' },
        prefix: { type: 'string' },
        delay: { type: 'string' },
        'error-rate': { type: 'string' },
        seed: { type: 'string' },
        persist: { type: 'string' },
        watch: { type: 'boolean', short: 'w' },
        envelope: { type: 'boolean' },
        help: { type: 'boolean', short: 'h' },
      },
    });
    values = parsed.values as Record<string, string | boolean | undefined>;
  } catch (error: unknown) {
    throw new Error(error instanceof Error ? error.message : String(error), { cause: error });
  }

  if (values['help']) {
    console.log(`
${pc.bold('svadmin mock')} — Start a local Simple-REST mock API server from svadmin.schema.json.

${pc.bold('OPTIONS:')}
  -p, --port <number>       Port to listen on (default: 3100)
  -s, --schema <path>       Path to svadmin.schema.json
      --prefix <path>       API route prefix (default: /api)
      --delay <ms>          Simulated latency in milliseconds
      --error-rate <0..1>   Simulated failure rate (default: 0)
      --seed <number>       Deterministic PRNG seed for error-rate
      --persist <path>      Persist mock mutations to JSON file
  -w, --watch               Watch svadmin.schema.json and mock/*.ts for changes
`);
    process.exit(0);
  }

  const options: MockServerOptions = {};
  if (typeof values['port'] === 'string') {
    const next = Number(values['port']);
    if (!Number.isInteger(next) || next < 0) throw new Error('Invalid --port value');
    options.port = next;
  }
  if (typeof values['schema'] === 'string') {
    if (!values['schema']) throw new Error('--schema requires a file path');
    options.schemaPath = values['schema'];
  }
  if (typeof values['prefix'] === 'string') {
    if (!values['prefix']) throw new Error('--prefix requires a path prefix');
    options.prefix = values['prefix'];
  }
  if (typeof values['delay'] === 'string') {
    const next = Number(values['delay']);
    if (!Number.isFinite(next) || next < 0) throw new Error('Invalid --delay value');
    options.delay = next;
  }
  if (typeof values['error-rate'] === 'string') {
    const next = Number(values['error-rate']);
    if (!Number.isFinite(next) || next < 0 || next > 1) {
      throw new Error('Invalid --error-rate value (0..1)');
    }
    options.errorRate = next;
  }
  if (typeof values['seed'] === 'string') {
    const next = Number(values['seed']);
    if (!Number.isFinite(next)) throw new Error('Invalid --seed value');
    options.seed = next;
  }
  if (typeof values['persist'] === 'string') {
    if (!values['persist']) throw new Error('--persist requires a file path');
    options.persistPath = values['persist'];
  }
  if (values['watch'] === true) options.watch = true;
  if (values['envelope'] === true) options.envelope = true;
  return options;
}

export async function mockCommand(args: string[]): Promise<MockServerHandle> {
  const parsed = parseMockArguments(args);
  const handle = await createMockServer({
    port: parsed.port ?? 3100,
    ...(parsed.schemaPath === undefined ? {} : { schemaPath: parsed.schemaPath }),
    ...(parsed.prefix === undefined ? {} : { prefix: parsed.prefix }),
    ...(parsed.delay === undefined ? {} : { delay: parsed.delay }),
    ...(parsed.errorRate === undefined ? {} : { errorRate: parsed.errorRate }),
    ...(parsed.seed === undefined ? {} : { seed: parsed.seed }),
    ...(parsed.persistPath === undefined ? {} : { persistPath: parsed.persistPath }),
    ...(parsed.watch === undefined ? {} : { watch: parsed.watch }),
    ...(parsed.envelope === undefined ? {} : { envelope: parsed.envelope }),
  });
  console.log();
  console.log(pc.green('  ✔ Mock REST API running at ') + pc.bold(handle.url));
  console.log(pc.dim(`    Resources: ${handle.resources.join(', ')}`));
  console.log();
  return handle;
}
