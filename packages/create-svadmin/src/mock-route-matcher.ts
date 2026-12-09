import type { IncomingMessage, ServerResponse } from 'node:http';

export type MockIncomingMessage = IncomingMessage & {
  params?: Record<string, string>;
};

export type CustomMockHandler = (
  req: MockIncomingMessage,
  res: ServerResponse,
  body: Record<string, unknown>,
  params?: Record<string, string>,
) => unknown | Promise<unknown>;

export interface LoadedCustomMockRoute {
  method: string;
  pathname: string;
  pattern?: RegExp;
  paramNames?: string[];
  handler: CustomMockHandler | unknown;
}

export interface CustomMockRouteInput {
  method?: string;
  pattern: string | RegExp;
  handler: CustomMockHandler | unknown;
}

export interface MockEnvelopeOptions {
  enabled?: boolean;
  dataKey?: string;
  successKey?: string;
  codeKey?: string;
  messageKey?: string;
  totalKey?: string;
  successCode?: number | string;
  transform?: (
    payload: unknown,
    context: { statusCode: number; method: string; pathname: string; total?: number },
  ) => unknown;
}

export type MockEnvelopeConfig = boolean | MockEnvelopeOptions;

function escapeRegExpSegment(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function tryParseRegexLiteral(patternText: string): RegExp | undefined {
  if (patternText.startsWith('regex:')) {
    const body = patternText.slice(6).trim();
    if (!body) return undefined;
    try {
      return new RegExp(body);
    } catch {
      return undefined;
    }
  }
  const literalMatch = /^\/(.+)\/([dgimsuvy]*)$/.exec(patternText);
  if (literalMatch?.[1] && (patternText.includes('^') || patternText.includes('\\') || patternText.includes('(') || patternText.includes('[') || patternText.endsWith('$') || Boolean(literalMatch[2]))) {
    try {
      return new RegExp(literalMatch[1], literalMatch[2]);
    } catch {
      return undefined;
    }
  }
  return undefined;
}

function compileExpressPathPattern(pathTemplate: string): { pattern?: RegExp; paramNames?: string[] } {
  const regexLiteral = tryParseRegexLiteral(pathTemplate);
  if (regexLiteral) {
    return { pattern: regexLiteral };
  }
  if (!pathTemplate.includes(':')) {
    return {};
  }
  const paramNames: string[] = [];
  const normalized = pathTemplate.startsWith('/') ? pathTemplate : `/${pathTemplate}`;
  const regexParts = normalized.split('/').map((segment) => {
    if (segment.startsWith(':') && segment.length > 1) {
      const paramName = segment.slice(1).replace(/\?$/, '');
      paramNames.push(paramName);
      return '([^/]+)';
    }
    return escapeRegExpSegment(segment);
  });
  return {
    pattern: new RegExp(`^${regexParts.join('/')}$`),
    paramNames,
  };
}

export function buildCompiledMockRoute(
  method: string,
  patternOrPath: string | RegExp,
  handler: CustomMockHandler | unknown,
): LoadedCustomMockRoute {
  const upperMethod = method.trim().toUpperCase() || 'GET';
  if (patternOrPath instanceof RegExp) {
    return {
      method: upperMethod,
      pathname: patternOrPath.source,
      pattern: patternOrPath,
      handler,
    };
  }
  const compiled = compileExpressPathPattern(patternOrPath);
  return {
    method: upperMethod,
    pathname: patternOrPath,
    ...(compiled.pattern ? { pattern: compiled.pattern } : {}),
    ...(compiled.paramNames ? { paramNames: compiled.paramNames } : {}),
    handler,
  };
}

export function parseRoutesFromExport(exported: unknown): LoadedCustomMockRoute[] {
  if (Array.isArray(exported)) {
    const routes: LoadedCustomMockRoute[] = [];
    for (const item of exported) {
      if (typeof item !== 'object' || item === null) continue;
      const entry = item as Partial<CustomMockRouteInput>;
      if (typeof entry.pattern !== 'string' && !(entry.pattern instanceof RegExp)) continue;
      routes.push(buildCompiledMockRoute(entry.method ?? 'GET', entry.pattern, entry.handler));
    }
    return routes;
  }

  if (typeof exported !== 'object' || exported === null) return [];
  const routes: LoadedCustomMockRoute[] = [];
  for (const [routeKey, handler] of Object.entries(exported as Record<string, unknown>)) {
    const trimmed = routeKey.trim();
    const methodMatch = /^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS|\*)\s+(.+)$/i.exec(trimmed);
    if (methodMatch?.[1] && methodMatch[2]) {
      routes.push(buildCompiledMockRoute(methodMatch[1], methodMatch[2].trim(), handler));
    } else if (trimmed.startsWith('/') || trimmed.startsWith('regex:')) {
      routes.push(buildCompiledMockRoute('GET', trimmed, handler));
    }
  }
  return routes;
}

export function matchCustomMockRoute(
  routes: readonly LoadedCustomMockRoute[],
  method: string,
  pathname: string,
  prefix: string,
): { route: LoadedCustomMockRoute; params: Record<string, string> } | null {
  const upperMethod = method.toUpperCase();
  const normalizedPrefix = prefix.replace(/\/$/, '');
  const relativePath = normalizedPrefix && pathname.startsWith(normalizedPrefix)
    ? (pathname.slice(normalizedPrefix.length) || '/')
    : pathname;

  for (const route of routes) {
    if (route.method !== '*' && route.method !== upperMethod) continue;

    if (route.pattern) {
      const candidates = [pathname, relativePath];
      for (const candidate of candidates) {
        const execMatch = route.pattern.exec(candidate);
        if (!execMatch) continue;
        const params: Record<string, string> = {};
        if (route.paramNames) {
          route.paramNames.forEach((name, idx) => {
            const rawVal = execMatch[idx + 1];
            if (rawVal !== undefined) {
              try {
                params[name] = decodeURIComponent(rawVal);
              } catch {
                params[name] = rawVal;
              }
            }
          });
        } else if (execMatch.groups) {
          for (const [k, v] of Object.entries(execMatch.groups)) {
            if (v !== undefined) params[k] = v;
          }
        }
        return { route, params };
      }
      continue;
    }

    if (route.pathname === pathname || route.pathname === relativePath || `${normalizedPrefix}${route.pathname}` === pathname) {
      return { route, params: {} };
    }
  }

  return null;
}

function extractErrorMessage(payload: unknown, statusCode: number): string {
  if (typeof payload === 'object' && payload !== null) {
    const rec = payload as Record<string, unknown>;
    if (typeof rec['message'] === 'string') return rec['message'];
    if (typeof rec['error'] === 'string') return rec['error'];
  }
  return `HTTP ${statusCode}`;
}

/** Wrap mock JSON payloads in a unified configurable envelope when `envelope` is enabled. */
export function wrapMockResponse(
  payload: unknown,
  statusCode: number,
  method: string,
  pathname: string,
  envelopeConfig: MockEnvelopeConfig | undefined,
  total?: number,
): unknown {
  if (!envelopeConfig) return payload;
  if (typeof envelopeConfig === 'object' && envelopeConfig.enabled === false) return payload;

  const opts: MockEnvelopeOptions = typeof envelopeConfig === 'object' ? envelopeConfig : {};
  if (opts.transform) {
    return opts.transform(payload, {
      statusCode,
      method,
      pathname,
      ...(total !== undefined ? { total } : {}),
    });
  }

  const dataKey = opts.dataKey ?? 'data';
  const successKey = opts.successKey ?? 'success';
  const codeKey = opts.codeKey ?? 'code';
  const messageKey = opts.messageKey ?? 'message';
  const totalKey = opts.totalKey ?? 'total';
  const successCode = opts.successCode ?? 0;

  if (statusCode >= 400) {
    return {
      [successKey]: false,
      [codeKey]: statusCode,
      [dataKey]: null,
      [messageKey]: extractErrorMessage(payload, statusCode),
    };
  }

  if (
    typeof payload === 'object'
    && payload !== null
    && !Array.isArray(payload)
    && 'data' in payload
    && typeof (payload as Record<string, unknown>)['total'] === 'number'
  ) {
    const paged = payload as Record<string, unknown>;
    const effectiveTotal = total ?? (paged['total'] as number);
    return {
      ...paged,
      [successKey]: true,
      [codeKey]: successCode,
      [dataKey]: paged['data'],
      [totalKey]: effectiveTotal,
      [messageKey]: 'ok',
    };
  }

  return {
    [successKey]: true,
    [codeKey]: successCode,
    [dataKey]: payload,
    ...(total !== undefined ? { [totalKey]: total } : {}),
    [messageKey]: 'ok',
  };
}

/** Generate collision-free monotonic numeric IDs matching `@svadmin/core` `mockDataProvider`. */
export function nextMockRecordId(rows: ReadonlyArray<Record<string, unknown>>, idKey = 'id'): number {
  const numericIds = rows
    .map((r) => Number(r[idKey]))
    .filter((id) => Number.isFinite(id));
  return numericIds.length > 0 ? Math.max(...numericIds) + 1 : rows.length + 1;
}

export interface NestedMockRouteMatch {
  parentName: string;
  parentId: string;
  childName: string;
  childId?: string;
  fkKey: string;
  parentRows?: Array<Record<string, unknown>>;
  childRows: Array<Record<string, unknown>>;
}

function singularizeResourceName(name: string): string {
  if (name.endsWith('ies') && name.length > 3) return `${name.slice(0, -3)}y`;
  if (name.endsWith('s') && name.length > 1) return name.slice(0, -1);
  return name;
}

export function resolveNestedRestRoute(
  schemaStore: Map<string, Array<Record<string, unknown>>>,
  subPath: string,
): NestedMockRouteMatch | null {
  const segments = subPath.split('/').filter(Boolean);
  if (segments.length < 3 || segments.length > 4) return null;

  const [parentName, parentId, childName, childId] = segments;
  if (!parentName || !parentId || !childName) return null;

  const childRows = schemaStore.get(childName);
  if (!childRows) return null;

  const singular = singularizeResourceName(parentName);
  const candidates = [
    `${singular}Id`,
    `${singular}_id`,
    `${parentName}Id`,
    `${parentName}_id`,
    'parentId',
    'parent_id',
  ];
  const detectedFk = candidates.find((candidate) =>
    childRows.some((row) => Object.prototype.hasOwnProperty.call(row, candidate)),
  );
  const fkKey = detectedFk ?? `${singular}Id`;
  const parentRows = schemaStore.get(parentName);

  return {
    parentName,
    parentId,
    childName,
    ...(childId !== undefined ? { childId } : {}),
    fkKey,
    ...(parentRows !== undefined ? { parentRows } : {}),
    childRows,
  };
}

export function coerceForeignKeyValue(
  parentId: string,
  existingRows: ReadonlyArray<Record<string, unknown>>,
  fkKey: string,
): string | number {
  const sample = existingRows.find((r) => r[fkKey] !== undefined)?.[fkKey];
  if (typeof sample === 'number' && /^\d+$/.test(parentId)) {
    return Number(parentId);
  }
  return parentId;
}

export interface NestedRestDispatchContext {
  schemaStore: Map<string, Array<Record<string, unknown>>>;
  subPath: string;
  method: string;
  pathname: string;
  searchParams: URLSearchParams;
  req: IncomingMessage;
  res: ServerResponse;
  readJsonBody: (req: IncomingMessage) => Promise<Record<string, unknown>>;
  queryListRows: (
    rows: Array<Record<string, unknown>>,
    searchParams: URLSearchParams,
  ) => { data: Array<Record<string, unknown>>; total: number };
  sendPayload: (
    res: ServerResponse,
    statusCode: number,
    method: string,
    pathname: string,
    payload: unknown,
    total?: number,
  ) => void;
}

export async function dispatchNestedRestRoute(ctx: NestedRestDispatchContext): Promise<boolean> {
  const nestedMatch = resolveNestedRestRoute(ctx.schemaStore, ctx.subPath);
  if (!nestedMatch) return false;

  const { parentRows, parentId, childRows, childId, fkKey } = nestedMatch;
  if (parentRows && !parentRows.some((r) => String(r['id']) === parentId)) {
    ctx.sendPayload(ctx.res, 404, ctx.method, ctx.pathname, { error: 'Parent not found' });
    return true;
  }

  const matchesParent = (row: Record<string, unknown>): boolean => String(row[fkKey]) === parentId;

  if (ctx.method === 'GET' && !childId) {
    const result = ctx.queryListRows(childRows.filter(matchesParent), ctx.searchParams);
    ctx.res.setHeader('X-Total-Count', String(result.total));
    ctx.sendPayload(ctx.res, 200, ctx.method, ctx.pathname, result, result.total);
    return true;
  }
  if (ctx.method === 'GET' && childId) {
    const found = childRows.find((r) => matchesParent(r) && String(r['id']) === childId);
    ctx.sendPayload(ctx.res, found ? 200 : 404, ctx.method, ctx.pathname, found ?? { error: 'Not found' });
    return true;
  }
  if (ctx.method === 'POST' && !childId) {
    const body = await ctx.readJsonBody(ctx.req);
    const fkValue = coerceForeignKeyValue(parentId, childRows, fkKey);
    const created = { id: nextMockRecordId(childRows), [fkKey]: fkValue, ...body };
    childRows.unshift(created);
    ctx.sendPayload(ctx.res, 201, ctx.method, ctx.pathname, created);
    return true;
  }
  if ((ctx.method === 'PUT' || ctx.method === 'PATCH') && childId) {
    const body = await ctx.readJsonBody(ctx.req);
    const idx = childRows.findIndex((r) => matchesParent(r) && String(r['id']) === childId);
    const existingRow = idx >= 0 ? childRows[idx] : undefined;
    if (existingRow) {
      childRows[idx] = ctx.method === 'PUT'
        ? { ...body, id: existingRow['id'], [fkKey]: existingRow[fkKey] }
        : { ...existingRow, ...body };
      ctx.sendPayload(ctx.res, 200, ctx.method, ctx.pathname, childRows[idx]);
    } else {
      ctx.sendPayload(ctx.res, 404, ctx.method, ctx.pathname, { error: 'Not found' });
    }
    return true;
  }
  if (ctx.method === 'DELETE' && childId) {
    const idx = childRows.findIndex((r) => matchesParent(r) && String(r['id']) === childId);
    const [removed] = idx >= 0 ? childRows.splice(idx, 1) : [null];
    ctx.sendPayload(
      ctx.res,
      removed ? 200 : 404,
      ctx.method,
      ctx.pathname,
      removed ? { deleted: true, data: removed } : { error: 'Not found' },
    );
    return true;
  }
  return false;
}
