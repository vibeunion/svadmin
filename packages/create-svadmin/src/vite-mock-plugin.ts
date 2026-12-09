import type { IncomingMessage, ServerResponse } from 'node:http';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { synthesizeFieldValue, type MockFakerField } from './mock-faker';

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

interface SchemaResourceSpec {
  name: string;
  fields: MockFakerField[];
}

interface CachedMockModule {
  mtimeMs: number;
  routes: LoadedCustomMockRoute[];
}

const mockModuleCache = new Map<string, CachedMockModule>();

/** Recursively collect mock handler modules under `<mockDir>`. */
function collectMockFiles(dir: string, acc: string[] = []): string[] {
  if (!fs.existsSync(dir)) return acc;
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return acc;
  }
  for (const entry of entries) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectMockFiles(fullPath, acc);
    } else if (entry.isFile() && /\.(ts|js|mjs|cjs)$/i.test(entry.name)) {
      acc.push(fullPath);
    }
  }
  return acc;
}

/**
 * Invalidate cached custom mock modules for a changed/deleted file or directory (`unlink` / `unlinkDir`).
 * When called without arguments, clears the entire mock module cache.
 */
export function invalidateMockCache(targetPath?: string): void {
  const requireFromHere = createRequire(import.meta.url);
  if (!targetPath) {
    for (const cachedPath of mockModuleCache.keys()) {
      Reflect.deleteProperty(requireFromHere.cache, cachedPath);
    }
    mockModuleCache.clear();
    return;
  }

  const resolved = path.resolve(targetPath);
  const dirPrefix = resolved.endsWith(path.sep) ? resolved : `${resolved}${path.sep}`;
  for (const cachedPath of [...mockModuleCache.keys()]) {
    if (cachedPath === resolved || cachedPath.startsWith(dirPrefix)) {
      mockModuleCache.delete(cachedPath);
      Reflect.deleteProperty(requireFromHere.cache, cachedPath);
    }
  }
}

/** 创建确定性 Mulberry32 伪随机数生成器，用于模拟延迟抖动、错误率与种子化数据集。 */
function createSeededPrng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function parseRoutesFromExport(table: Record<string, unknown>): LoadedCustomMockRoute[] {
  const routes: LoadedCustomMockRoute[] = [];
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
  return routes;
}

/**
 * Load optional user mock modules recursively from `<cwd>/mock` (`.ts`, `.js`, `.mjs`, `.cjs`).
 * Uses file mtimeMs caching + pathToFileURL to avoid per-request ESM module cache leaks,
 * prunes deleted files (`unlink` / `unlinkDir`), and falls back cleanly for CJS modules.
 */
export async function loadCustomMockRoutes(
  mockDir = path.resolve(process.cwd(), 'mock'),
): Promise<LoadedCustomMockRoute[]> {
  const resolvedMockDir = path.resolve(mockDir);
  const dirPrefix = resolvedMockDir.endsWith(path.sep) ? resolvedMockDir : `${resolvedMockDir}${path.sep}`;
  const requireFromHere = createRequire(import.meta.url);

  if (!fs.existsSync(resolvedMockDir)) {
    invalidateMockCache(resolvedMockDir);
    return [];
  }

  const files = collectMockFiles(resolvedMockDir);
  const discoveredSet = new Set(files.map((f) => path.resolve(f)));
  for (const cachedPath of [...mockModuleCache.keys()]) {
    if (cachedPath.startsWith(dirPrefix) && !discoveredSet.has(cachedPath)) {
      mockModuleCache.delete(cachedPath);
      Reflect.deleteProperty(requireFromHere.cache, cachedPath);
    }
  }

  const routes: LoadedCustomMockRoute[] = [];
  for (const filePath of files) {
    const fullPath = path.resolve(filePath);
    let mtimeMs: number;
    try {
      mtimeMs = fs.statSync(fullPath).mtimeMs;
    } catch {
      mockModuleCache.delete(fullPath);
      continue;
    }

    const cached = mockModuleCache.get(fullPath);
    if (cached && cached.mtimeMs === mtimeMs) {
      routes.push(...cached.routes);
      continue;
    }

    try {
      let table: Record<string, unknown> | undefined;
      if (/\.cjs$/i.test(fullPath)) {
        Reflect.deleteProperty(requireFromHere.cache, fullPath);
        const loadedCjs = requireFromHere(fullPath) as { default?: Record<string, unknown> } & Record<string, unknown>;
        table = loadedCjs.default && typeof loadedCjs.default === 'object' ? loadedCjs.default : loadedCjs;
      } else {
        const fileUrl = `${pathToFileURL(fullPath).href}?v=${Math.trunc(mtimeMs)}`;
        const mod = (await import(fileUrl)) as { default?: Record<string, unknown> } & Record<string, unknown>;
        table = mod.default && typeof mod.default === 'object' ? mod.default : mod;
      }
      const parsed = table ? parseRoutesFromExport(table) : [];
      mockModuleCache.set(fullPath, { mtimeMs, routes: parsed });
      routes.push(...parsed);
    } catch {
      // skip invalid mock file cleanly
    }
  }
  return routes;
}

function populateSchemaMockStore(
  store: Map<string, Array<Record<string, unknown>>>,
  schemaPath: string,
  locale: string,
  seed: number | undefined,
  injectedResources?: ViteMockPluginOptions['resources'],
): void {
  store.clear();
  if (fs.existsSync(schemaPath)) {
    const prng = seed !== undefined ? createSeededPrng(seed) : undefined;
    const seedOffset = prng ? Math.floor(prng() * 100) : 0;
    try {
      const raw = JSON.parse(fs.readFileSync(schemaPath, 'utf8')) as { resources?: SchemaResourceSpec[] };
      for (const resource of raw.resources ?? []) {
        const rows = Array.from({ length: 6 }, (_, index) => {
          const record: Record<string, unknown> = { id: index + 1 };
          for (const field of resource.fields ?? []) {
            if (field.key === 'id') continue;
            record[field.key] = synthesizeFieldValue(field, index + seedOffset, { locale });
          }
          return record;
        });
        store.set(resource.name, rows);
      }
    } catch {
      // ignore malformed schema manifest
    }
  }
  if (injectedResources) {
    for (const res of injectedResources) {
      store.set(res.name, res.rows.map((r) => ({ ...r })));
    }
  }
}

/** Seed deterministic CRUD records from `svadmin.schema.json`. */
export function buildSchemaMockStore(
  schemaPath = path.resolve(process.cwd(), 'svadmin.schema.json'),
  locale = 'en',
  seed?: number,
): Map<string, Array<Record<string, unknown>>> {
  const store = new Map<string, Array<Record<string, unknown>>>();
  populateSchemaMockStore(store, schemaPath, locale, seed);
  return store;
}

/** Resolve a lightweight GraphQL mock payload against an in-memory resource store. */
export function executeMockGraphql(
  store: Map<string, Array<Record<string, unknown>>>,
  payload: { query?: string; variables?: Record<string, unknown> },
): { data?: Record<string, unknown>; errors?: Array<{ message: string }> } {
  const query = payload.query ?? '';
  const opMatch = /(create|update|delete|list)?([A-Za-z0-9_]+)/i.exec(
    query.replace(/^(query|mutation)\s*[A-Za-z0-9_]*\s*(?:\([^)]*\))?\s*\{/i, '').trim(),
  );
  if (!opMatch) {
    return { errors: [{ message: 'Unable to resolve mock GraphQL field' }] };
  }
  const verb = (opMatch[1] ?? '').toLowerCase();
  const rawName = (opMatch[2] ?? '').toLowerCase();
  const resourceName = store.has(rawName)
    ? rawName
    : store.has(`${rawName}s`)
      ? `${rawName}s`
      : rawName;
  const rows = store.get(resourceName);
  if (!rows) {
    return { errors: [{ message: `Unknown mock GraphQL resource: ${rawName}` }] };
  }

  const vars = payload.variables ?? {};
  const fieldKey = opMatch[0];
  if (!fieldKey) {
    return { errors: [{ message: 'Unable to resolve mock GraphQL field' }] };
  }
  if (verb === 'create') {
    const created = { id: rows.length + 1, ...vars };
    rows.unshift(created);
    return { data: { [fieldKey]: created } };
  }
  if (verb === 'update') {
    const idx = rows.findIndex((r) => String(r['id']) === String(vars['id']));
    if (idx === -1) return { data: { [fieldKey]: null } };
    rows[idx] = { ...rows[idx], ...vars };
    return { data: { [fieldKey]: rows[idx] } };
  }
  if (verb === 'delete') {
    const idx = rows.findIndex((r) => String(r['id']) === String(vars['id']));
    const [removed] = idx >= 0 ? rows.splice(idx, 1) : [null];
    return { data: { [fieldKey]: removed } };
  }
  if (vars['id'] !== undefined) {
    return { data: { [fieldKey]: rows.find((r) => String(r['id']) === String(vars['id'])) ?? null } };
  }

  let filtered = [...rows];
  const searchTerm = typeof vars['q'] === 'string'
    ? vars['q'].trim().toLowerCase()
    : typeof vars['search'] === 'string'
      ? vars['search'].trim().toLowerCase()
      : '';
  if (searchTerm) {
    filtered = filtered.filter((row) =>
      Object.values(row).some((val) => String(val ?? '').toLowerCase().includes(searchTerm)),
    );
  }
  const page = Number(vars['page'] ?? 1);
  const pageSize = Number(vars['pageSize'] ?? vars['limit'] ?? 0);
  if (Number.isFinite(page) && Number.isFinite(pageSize) && page >= 1 && pageSize > 0) {
    const start = (page - 1) * pageSize;
    filtered = filtered.slice(start, start + pageSize);
  }
  return { data: { [fieldKey]: filtered } };
}

async function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
  }
  if (chunks.length === 0) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8')) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export interface ViteMockAuthOptions {
  /** 开启后，除 `allowPaths` 与 `/auth/*` 外均校验 Bearer JWT 或 Cookie。 */
  required?: boolean;
  /** 允许通过的固定 token（不传时任意非空 Bearer JWT / Cookie 均放行）。 */
  token?: string;
  /** Cookie 鉴权键名，默认 `svadmin_token`。 */
  cookieName?: string;
  /** 跳过鉴权的路径前缀列表。 */
  allowPaths?: string[];
  /** 自定义 token 校验回调。 */
  validateToken?: (token: string) => boolean;
}

export interface ViteMockPluginOptions {
  prefix?: string;
  schemaPath?: string;
  mockDir?: string;
  locale?: string;
  graphqlPath?: string;
  /** 固定延迟（ms）或 `[min, max]` 抖动范围。 */
  delay?: number | [number, number];
  /** 0..1 模拟错误概率。 */
  errorRate?: number;
  /** 触发模拟错误时的 HTTP 状态码（默认 500）。 */
  errorStatus?: number;
  /** 确定性伪随机种子，控制模拟数据、延迟抖动与错误概率复现。 */
  seed?: number;
  /** 可选 JWT / Cookie 鉴权模拟配置。 */
  auth?: ViteMockAuthOptions;
  /** 可选初始内存资源数据，供程序化测试直接注入。 */
  resources?: Array<{ name: string; rows: Array<Record<string, unknown>> }>;
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  if (!cookieHeader) return {};
  const result: Record<string, string> = {};
  for (const part of cookieHeader.split(';')) {
    const eqIdx = part.indexOf('=');
    if (eqIdx <= 0) continue;
    const k = part.slice(0, eqIdx).trim();
    const v = part.slice(eqIdx + 1).trim();
    if (k) result[k] = decodeURIComponent(v);
  }
  return result;
}

function checkMockAuth(req: IncomingMessage, pathname: string, prefix: string, auth?: ViteMockAuthOptions): boolean {
  if (!auth?.required) return true;
  if (pathname === `${prefix}/auth/login` || pathname === `${prefix}/auth/logout`) return true;
  if (auth.allowPaths?.some((allowed) => pathname.startsWith(allowed))) return true;

  const authHeader = req.headers['authorization'];
  const bearerMatch = typeof authHeader === 'string' ? /^Bearer\s+(.+)$/i.exec(authHeader.trim()) : null;
  const cookies = parseCookies(typeof req.headers['cookie'] === 'string' ? req.headers['cookie'] : undefined);
  const cookieToken = cookies[auth.cookieName ?? 'svadmin_token'] ?? cookies['token'];
  const token = bearerMatch?.[1]?.trim() ?? cookieToken;
  if (!token) return false;
  if (auth.validateToken) return auth.validateToken(token);
  if (auth.token) return token === auth.token;
  return token.length > 0;
}

function resolveDelayMs(delay: ViteMockPluginOptions['delay'], prng: () => number): number {
  if (delay === undefined) return 0;
  if (typeof delay === 'number') return Math.max(0, delay);
  const [min, max] = delay;
  const lo = Math.max(0, Math.min(min, max));
  const hi = Math.max(lo, max);
  return Math.round(lo + (hi - lo) * prng());
}

const RESERVED_QUERY_KEYS = new Set([
  'page', 'pageSize', 'perPage', 'limit', 'cursor', 'after',
  'q', 'search', 'sort', 'order', '_sort', '_order', '_start', '_end',
  '__status', 'status', '__delay',
]);

function queryListRows(
  rows: Array<Record<string, unknown>>,
  searchParams: URLSearchParams,
): {
  data: Array<Record<string, unknown>>;
  total: number;
  page?: number;
  pageSize?: number;
  nextCursor?: string | null;
  hasMore?: boolean;
} {
  let filtered = [...rows];
  const search = (searchParams.get('q') ?? searchParams.get('search') ?? '').trim().toLowerCase();
  if (search) {
    filtered = filtered.filter((row) =>
      Object.values(row).some((val) => String(val ?? '').toLowerCase().includes(search)),
    );
  }

  for (const [key, value] of searchParams.entries()) {
    if (RESERVED_QUERY_KEYS.has(key) || value === '') continue;
    const needle = value.toLowerCase();
    filtered = filtered.filter((row) => String(row[key] ?? '').toLowerCase().includes(needle));
  }

  const sortField = searchParams.get('_sort') ?? searchParams.get('sort');
  const sortOrder = (searchParams.get('_order') ?? searchParams.get('order'))?.toUpperCase() === 'DESC' ? -1 : 1;
  if (sortField) {
    filtered.sort((a, b) => String(a[sortField] ?? '').localeCompare(String(b[sortField] ?? '')) * sortOrder);
  }

  const total = filtered.length;
  const cursor = searchParams.get('cursor') ?? searchParams.get('after');
  if (cursor !== null) {
    const limit = Math.max(1, Number(searchParams.get('limit') ?? searchParams.get('pageSize') ?? 10));
    const startIdx = cursor === '' ? 0 : Math.max(0, filtered.findIndex((r) => String(r['id']) === cursor) + 1);
    const sliced = filtered.slice(startIdx, startIdx + limit);
    const lastItem = sliced[sliced.length - 1];
    const hasMore = startIdx + sliced.length < total;
    return {
      data: sliced,
      total,
      nextCursor: hasMore && lastItem ? String(lastItem['id']) : null,
      hasMore,
    };
  }

  const startParam = searchParams.get('_start');
  const endParam = searchParams.get('_end');
  if (startParam !== null || endParam !== null) {
    const start = Math.max(0, Number(startParam ?? 0));
    const end = Math.max(start, Number(endParam ?? total));
    return { data: filtered.slice(start, end), total };
  }

  const rawPage = searchParams.get('page');
  const rawPageSize = searchParams.get('pageSize') ?? searchParams.get('perPage') ?? searchParams.get('limit');
  if (rawPage !== null || rawPageSize !== null) {
    const page = Math.max(1, Number(rawPage ?? 1));
    const pageSize = Math.max(1, Number(rawPageSize ?? (total || 10)));
    const start = (page - 1) * pageSize;
    return {
      data: filtered.slice(start, start + pageSize),
      total,
      page,
      pageSize,
    };
  }

  return { data: filtered, total };
}

function createMockMiddlewareWithStore(
  options: ViteMockPluginOptions,
  schemaStore: Map<string, Array<Record<string, unknown>>>,
) {
  const prefix = (options.prefix ?? '/api').replace(/\/$/, '');
  const graphqlPath = options.graphqlPath ?? '/graphql';
  const prng = options.seed !== undefined ? createSeededPrng(options.seed) : Math.random;
  const errorRate = Math.max(0, Math.min(1, Number(options.errorRate ?? 0)));
  const defaultErrorStatus = options.errorStatus ?? 500;

  return async (req: IncomingMessage, res: ServerResponse, next: () => void): Promise<void> => {
    const url = new URL(req.url ?? '/', 'http://127.0.0.1');
    const method = (req.method ?? 'GET').toUpperCase();

    const isGraphql = url.pathname === graphqlPath && method === 'POST';
    const isApiPrefix = url.pathname.startsWith(prefix);
    if (!isGraphql && !isApiPrefix) {
      next();
      return;
    }

    const reqDelay = url.searchParams.get('__delay');
    const effectiveDelay = reqDelay !== null && Number.isFinite(Number(reqDelay))
      ? Math.max(0, Number(reqDelay))
      : resolveDelayMs(options.delay, prng);
    if (effectiveDelay > 0) {
      await new Promise((r) => setTimeout(r, effectiveDelay));
    }

    if (!checkMockAuth(req, url.pathname, prefix, options.auth)) {
      res.statusCode = 401;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ error: 'Unauthorized', message: 'Missing or invalid authentication token' }));
      return;
    }

    // Per-request forced error status simulation via query or header, or global errorRate
    const forcedStatusRaw = url.searchParams.get('__status')
      ?? (typeof req.headers['x-mock-status'] === 'string' ? req.headers['x-mock-status'] : null);
    if (forcedStatusRaw !== null) {
      const forcedStatus = Number(forcedStatusRaw);
      if (Number.isInteger(forcedStatus) && forcedStatus >= 400 && forcedStatus <= 599) {
        res.statusCode = forcedStatus;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ error: `Simulated HTTP ${forcedStatus}`, status: forcedStatus }));
        return;
      }
    }

    if (errorRate > 0 && prng() < errorRate) {
      res.statusCode = defaultErrorStatus;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ error: `Simulated mock error (${defaultErrorStatus})`, status: defaultErrorStatus }));
      return;
    }

    if (isGraphql) {
      const body = await readJsonBody(req);
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify(executeMockGraphql(schemaStore, body)));
      return;
    }

    // Built-in mock auth endpoints
    const subPath = url.pathname.slice(prefix.length).replace(/^\/+/, '');
    if (subPath === 'auth/login' && method === 'POST') {
      const body = await readJsonBody(req);
      const token = options.auth?.token ?? 'mock-jwt-token';
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Set-Cookie', `${options.auth?.cookieName ?? 'svadmin_token'}=${encodeURIComponent(token)}; Path=/; HttpOnly`);
      res.end(JSON.stringify({
        token,
        user: { id: '1', email: String(body['email'] ?? 'demo@example.com'), roles: ['admin'] },
      }));
      return;
    }
    if (subPath === 'auth/me' && method === 'GET') {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ id: '1', name: 'Demo User', email: 'demo@example.com', roles: ['admin'] }));
      return;
    }
    if (subPath === 'auth/logout' && method === 'POST') {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ ok: true }));
      return;
    }

    const routes = await loadCustomMockRoutes(options.mockDir);
    const match = routes.find((r) => r.method === method && (r.pathname === url.pathname || `${prefix}${r.pathname}` === url.pathname));
    if (match) {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      if (typeof match.handler === 'function') {
        const body = method === 'GET' ? {} : await readJsonBody(req);
        const out = await (match.handler as CustomMockHandler)(req, res, body);
        if (!res.writableEnded && out !== undefined) res.end(JSON.stringify(out));
        return;
      }
      res.end(JSON.stringify(match.handler));
      return;
    }

    // Schema-driven REST CRUD fallback from svadmin.schema.json
    const [resourceName, idSegment] = subPath.split('/');
    const rows = resourceName ? schemaStore.get(resourceName) : undefined;
    if (!rows) {
      next();
      return;
    }

    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    if (method === 'GET' && !idSegment) {
      const result = queryListRows(rows, url.searchParams);
      res.setHeader('X-Total-Count', String(result.total));
      res.end(JSON.stringify(result));
      return;
    }
    if (method === 'GET' && idSegment) {
      const found = rows.find((r) => String(r['id']) === idSegment);
      if (!found) {
        res.statusCode = 404;
        res.end(JSON.stringify({ error: 'Not found' }));
        return;
      }
      res.end(JSON.stringify(found));
      return;
    }
    if (method === 'POST') {
      const body = await readJsonBody(req);
      const created = { id: rows.length + 1, ...body };
      rows.unshift(created);
      res.statusCode = 201;
      res.end(JSON.stringify(created));
      return;
    }
    if ((method === 'PUT' || method === 'PATCH') && idSegment) {
      const body = await readJsonBody(req);
      const idx = rows.findIndex((r) => String(r['id']) === idSegment);
      const existingRow = idx >= 0 ? rows[idx] : undefined;
      if (existingRow) {
        rows[idx] = method === 'PUT' ? { ...body, id: existingRow['id'] } : { ...existingRow, ...body };
        res.end(JSON.stringify(rows[idx]));
      } else {
        res.statusCode = 404;
        res.end(JSON.stringify({ error: 'Not found' }));
      }
      return;
    }
    if (method === 'DELETE' && idSegment) {
      const idx = rows.findIndex((r) => String(r['id']) === idSegment);
      const [removed] = idx >= 0 ? rows.splice(idx, 1) : [null];
      if (!removed) {
        res.statusCode = 404;
        res.end(JSON.stringify({ error: 'Not found' }));
        return;
      }
      res.end(JSON.stringify({ deleted: true, data: removed }));
      return;
    }

    next();
  };
}

/** Create the core Node/Connect-compatible mock middleware handler (useful in Vite and tests). */
export function createMockMiddleware(options: ViteMockPluginOptions = {}) {
  const schemaPath = path.resolve(process.cwd(), options.schemaPath ?? 'svadmin.schema.json');
  const schemaStore = new Map<string, Array<Record<string, unknown>>>();
  populateSchemaMockStore(
    schemaStore,
    schemaPath,
    options.locale ?? 'en',
    options.seed,
    options.resources,
  );
  return createMockMiddlewareWithStore(options, schemaStore);
}

export interface ViteMockDevServerLike {
  middlewares: {
    use: (fn: (req: IncomingMessage, res: ServerResponse, next: () => void) => void) => void;
  };
  watcher?: {
    add?: (paths: string | readonly string[]) => void;
    on?: (event: 'add' | 'change' | 'unlink' | 'unlinkDir', listener: (filePath: string) => void) => void;
  };
  ws?: {
    send?: (payload: { type: string; path?: string }) => void;
  };
}

/**
 * Vite dev-server middleware plugin that serves `/api/*` mock routes, `mock/` overrides,
 * schema-driven CRUD fallback from `svadmin.schema.json`, and `/graphql` operations,
 * with live hot reload on `svadmin.schema.json` and recursive `mock/` file changes/deletions.
 */
export function createMockPlugin(options: ViteMockPluginOptions = {}) {
  const resolvedSchemaPath = path.resolve(process.cwd(), options.schemaPath ?? 'svadmin.schema.json');
  const resolvedMockDir = path.resolve(process.cwd(), options.mockDir ?? 'mock');
  const mockDirPrefix = resolvedMockDir.endsWith(path.sep) ? resolvedMockDir : `${resolvedMockDir}${path.sep}`;
  const schemaStore = new Map<string, Array<Record<string, unknown>>>();
  const reloadSchema = (): void => {
    populateSchemaMockStore(
      schemaStore,
      resolvedSchemaPath,
      options.locale ?? 'en',
      options.seed,
      options.resources,
    );
  };
  reloadSchema();

  const middleware = createMockMiddlewareWithStore(options, schemaStore);

  const handleMockWatchEvent = (
    event: 'add' | 'change' | 'unlink' | 'unlinkDir',
    changedPath: string,
    server?: ViteMockDevServerLike,
  ): boolean => {
    const resolved = path.resolve(changedPath);
    if (resolved === resolvedSchemaPath) {
      reloadSchema();
      server?.ws?.send?.({ type: 'full-reload' });
      return true;
    }
    if (resolved === resolvedMockDir || resolved.startsWith(mockDirPrefix)) {
      invalidateMockCache(resolved);
      if (event === 'add' || event === 'change') {
        void loadCustomMockRoutes(resolvedMockDir);
      }
      server?.ws?.send?.({ type: 'full-reload' });
      return true;
    }
    return false;
  };

  return {
    name: 'svadmin-mock-plugin',
    configureServer(server: ViteMockDevServerLike) {
      server.middlewares.use((req, res, next) => {
        void middleware(req, res, next);
      });
      server.watcher?.add?.([resolvedSchemaPath, resolvedMockDir]);
      for (const event of ['add', 'change', 'unlink', 'unlinkDir'] as const) {
        server.watcher?.on?.(event, (filePath: string) => {
          handleMockWatchEvent(event, filePath, server);
        });
      }
    },
    handleHotUpdate(ctx: { file: string; server?: ViteMockDevServerLike }) {
      const handled = handleMockWatchEvent('change', ctx.file, ctx.server);
      return handled ? [] : undefined;
    },
  };
}

export const viteMockPlugin = createMockPlugin;
export const svadminMockVitePlugin = createMockPlugin;
