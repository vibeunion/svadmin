// eslint-disable-next-line @typescript-eslint/triple-slash-reference -- ambient module declaration for pluralize
/// <reference path="./pluralize.d.ts" />
import type { IncomingMessage, ServerResponse } from 'node:http';
import pluralize from 'pluralize';
import { addRoute, createRouter, findRoute, type RouterContext } from 'rou3';

// 补充管理后台高频不可数资源词，避免 `analytics` 被错误单数化为 `analytic`
pluralize.addUncountableRule('analytics');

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
  isExplicitRegex?: boolean;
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

const MAX_ROUTE_REGEX_LENGTH = 512;
const MAX_REGEX_CANDIDATE_PATH_LENGTH = 2048;

interface RegexGroupFrame {
  hasRepetition: boolean;
  branches: string[];
}

function readRepeatingQuantifier(source: string, index: number): { repeats: boolean; advance: number } {
  const ch = source.charAt(index);
  if (ch === '+' || ch === '*') {
    const lazy = source.charAt(index + 1) === '?' ? 1 : 0;
    return { repeats: true, advance: 1 + lazy };
  }
  if (ch === '?') {
    const lazy = source.charAt(index + 1) === '?' ? 1 : 0;
    return { repeats: false, advance: 1 + lazy };
  }
  if (ch === '{') {
    const match = /^\{(\d+)(?:,(\d*))?\}\??/u.exec(source.slice(index));
    if (match) {
      const min = Number(match[1]);
      const maxPart = match[2];
      const repeats = maxPart === undefined ? min >= 2 : maxPart === '' || Number(maxPart) >= 2;
      return { repeats, advance: match[0].length };
    }
  }
  return { repeats: false, advance: 0 };
}

function hasOverlappingAlternationBranches(branches: readonly string[]): boolean {
  if (branches.length < 2) return false;
  const normalized = branches.map((b) => b.trim());
  for (let i = 0; i < normalized.length; i += 1) {
    const left = normalized[i] ?? '';
    if (!left) return true;
    for (let j = i + 1; j < normalized.length; j += 1) {
      const right = normalized[j] ?? '';
      if (!right) return true;
      if (left.startsWith(right) || right.startsWith(left)) return true;
      // 同一通配类别在重复交替分支中极易触发指数回溯（如 `(\w|\d)+`、`(a|.)+`）
      if (left === '.' || right === '.' || (left.startsWith('\\') && right.startsWith('\\'))) {
        return true;
      }
    }
  }
  return false;
}

/**
 * 校验用户自定义路由正则安全性，拒绝嵌套量词（如 `(a+)+`、`(.*)*`）、反向引用与重叠交替分支引发的 ReDoS。
 */
export function isSafeRouteRegExp(regexOrSource: RegExp | string): boolean {
  const source = typeof regexOrSource === 'string' ? regexOrSource : regexOrSource.source;
  if (source.length > MAX_ROUTE_REGEX_LENGTH) return false;

  const stack: RegexGroupFrame[] = [];
  let inCharClass = false;

  for (let i = 0; i < source.length; i += 1) {
    const ch = source.charAt(i);
    const currentGroup = stack[stack.length - 1];

    if (ch === '\\') {
      const next = source.charAt(i + 1);
      // 拒绝反向引用 `\1`..`\9`
      if (!inCharClass && next >= '1' && next <= '9') {
        return false;
      }
      if (currentGroup && !inCharClass) {
        const lastIdx = currentGroup.branches.length - 1;
        currentGroup.branches[lastIdx] = `${currentGroup.branches[lastIdx] ?? ''}\\${next}`;
      }
      i += 1;
      if (!inCharClass) {
        const quant = readRepeatingQuantifier(source, i + 1);
        if (quant.repeats && currentGroup) currentGroup.hasRepetition = true;
        i += quant.advance;
      }
      continue;
    }

    if (inCharClass) {
      if (ch === ']') {
        inCharClass = false;
        const quant = readRepeatingQuantifier(source, i + 1);
        if (quant.repeats && currentGroup) currentGroup.hasRepetition = true;
        i += quant.advance;
      }
      continue;
    }

    if (ch === '[') {
      inCharClass = true;
      if (currentGroup) {
        const lastIdx = currentGroup.branches.length - 1;
        currentGroup.branches[lastIdx] = `${currentGroup.branches[lastIdx] ?? ''}[]`;
      }
      continue;
    }

    if (ch === '(') {
      stack.push({ hasRepetition: false, branches: [''] });
      // 跳过 `(?:`、`(?<name>` 等分组前缀，避免把 `?` 误判为独立量词
      if (source.charAt(i + 1) === '?') {
        const namedMatch = /^\(\?<[A-Za-z_$][A-Za-z0-9_$]*>/u.exec(source.slice(i));
        if (namedMatch) {
          i += namedMatch[0].length - 1;
        } else if (':=!'.includes(source.charAt(i + 2))) {
          i += 2;
        }
      }
      continue;
    }

    if (ch === ')') {
      const closed = stack.pop();
      const parent = stack[stack.length - 1];
      const quant = readRepeatingQuantifier(source, i + 1);
      if (closed && quant.repeats) {
        if (closed.hasRepetition || hasOverlappingAlternationBranches(closed.branches)) {
          return false;
        }
      }
      if (parent && (closed?.hasRepetition || quant.repeats)) {
        parent.hasRepetition = true;
      }
      i += quant.advance;
      continue;
    }

    if (ch === '|' && currentGroup) {
      currentGroup.branches.push('');
      continue;
    }

    if (currentGroup) {
      const lastIdx = currentGroup.branches.length - 1;
      currentGroup.branches[lastIdx] = `${currentGroup.branches[lastIdx] ?? ''}${ch}`;
    }

    const quant = readRepeatingQuantifier(source, i + 1);
    if (quant.repeats && currentGroup) {
      currentGroup.hasRepetition = true;
    }
    i += quant.advance;
  }

  return true;
}

export function assertSafeRouteRegExp(regex: RegExp): RegExp {
  if (!isSafeRouteRegExp(regex)) {
    throw new Error(
      `Unsafe custom mock route regular expression rejected (potential catastrophic backtracking): /${regex.source}/${regex.flags}`,
    );
  }
  return regex;
}

function escapeRegExpSegment(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
}

function tryParseRegexLiteral(patternText: string): RegExp | undefined {
  if (patternText.startsWith('regex:')) {
    const body = patternText.slice(6).trim();
    if (!body) return undefined;
    return assertSafeRouteRegExp(new RegExp(body));
  }
  const literalMatch = /^\/(.+)\/([dgimsuvy]*)$/u.exec(patternText);
  if (
    literalMatch?.[1] &&
    (patternText.includes('^') ||
      patternText.includes('\\') ||
      patternText.includes('(') ||
      patternText.includes('[') ||
      patternText.endsWith('$') ||
      Boolean(literalMatch[2]))
  ) {
    return assertSafeRouteRegExp(new RegExp(literalMatch[1], literalMatch[2]));
  }
  return undefined;
}

function extractExpressParamMeta(pathTemplate: string): { pattern?: RegExp; paramNames?: string[] } {
  if (!pathTemplate.includes(':')) return {};
  const paramNames: string[] = [];
  const normalized = pathTemplate.startsWith('/') ? pathTemplate : `/${pathTemplate}`;
  const regexParts = normalized.split('/').map((segment) => {
    if (segment.startsWith(':') && segment.length > 1) {
      const paramName = segment.slice(1).replace(/[?*+]$/u, '');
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
    assertSafeRouteRegExp(patternOrPath);
    return {
      method: upperMethod,
      pathname: patternOrPath.source,
      pattern: patternOrPath,
      isExplicitRegex: true,
      handler,
    };
  }
  const regexLiteral = tryParseRegexLiteral(patternOrPath);
  if (regexLiteral) {
    return {
      method: upperMethod,
      pathname: patternOrPath,
      pattern: regexLiteral,
      isExplicitRegex: true,
      handler,
    };
  }
  const compiled = extractExpressParamMeta(patternOrPath);
  return {
    method: upperMethod,
    pathname: patternOrPath,
    ...(compiled.pattern ? { pattern: compiled.pattern } : {}),
    ...(compiled.paramNames ? { paramNames: compiled.paramNames } : {}),
    isExplicitRegex: false,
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
    const methodMatch = /^(GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS|\*)\s+(.+)$/iu.exec(trimmed);
    if (methodMatch?.[1] && methodMatch[2]) {
      routes.push(buildCompiledMockRoute(methodMatch[1], methodMatch[2].trim(), handler));
    } else if (trimmed.startsWith('/') || trimmed.startsWith('regex:')) {
      routes.push(buildCompiledMockRoute('GET', trimmed, handler));
    }
  }
  return routes;
}

interface IndexedRouteEntry {
  route: LoadedCustomMockRoute;
  order: number;
}

interface CompiledCustomRouterCacheEntry {
  router: RouterContext<IndexedRouteEntry>;
  regexRoutes: IndexedRouteEntry[];
}

const customRouterCache = new WeakMap<
  readonly LoadedCustomMockRoute[],
  CompiledCustomRouterCacheEntry
>();

function getOrCreateCustomRouter(
  routes: readonly LoadedCustomMockRoute[],
): CompiledCustomRouterCacheEntry {
  const cached = customRouterCache.get(routes);
  if (cached) return cached;

  const router = createRouter<IndexedRouteEntry>();
  const regexRoutes: IndexedRouteEntry[] = [];

  routes.forEach((route, order) => {
    const isRegex =
      route.isExplicitRegex === true ||
      (route.pattern instanceof RegExp && (!route.paramNames || route.paramNames.length === 0));
    if (isRegex && route.pattern instanceof RegExp) {
      assertSafeRouteRegExp(route.pattern);
      regexRoutes.push({ route, order });
      return;
    }
    const routeMethod = route.method === '*' ? '' : route.method.toUpperCase();
    const normalizedPath = route.pathname.startsWith('/') ? route.pathname : `/${route.pathname}`;
    try {
      addRoute(router, routeMethod, normalizedPath, { route, order });
    } catch {
      if (route.pattern instanceof RegExp) {
        assertSafeRouteRegExp(route.pattern);
        regexRoutes.push({ route, order });
      }
    }
  });

  const entry: CompiledCustomRouterCacheEntry = { router, regexRoutes };
  customRouterCache.set(routes, entry);
  return entry;
}

function decodeParamsRecord(rawParams: Record<string, string> | undefined): Record<string, string> {
  if (!rawParams) return {};
  const decoded: Record<string, string> = {};
  for (const [key, val] of Object.entries(rawParams)) {
    if (val === undefined) continue;
    try {
      decoded[key] = decodeURIComponent(val);
    } catch {
      decoded[key] = val;
    }
  }
  return decoded;
}

export function matchCustomMockRoute(
  routes: readonly LoadedCustomMockRoute[],
  method: string,
  pathname: string,
  prefix: string,
): { route: LoadedCustomMockRoute; params: Record<string, string> } | null {
  if (routes.length === 0) return null;
  const upperMethod = method.toUpperCase();
  const normalizedPrefix = prefix.replace(/\/$/u, '');
  const relativePath =
    normalizedPrefix && pathname.startsWith(normalizedPrefix)
      ? pathname.slice(normalizedPrefix.length) || '/'
      : pathname;
  const candidates = pathname === relativePath ? [pathname] : [pathname, relativePath];

  const { router, regexRoutes } = getOrCreateCustomRouter(routes);

  let bestMatch: {
    route: LoadedCustomMockRoute;
    params: Record<string, string>;
    order: number;
  } | null = null;

  for (const candidate of candidates) {
    const normalizedCandidate = candidate.startsWith('/') ? candidate : `/${candidate}`;
    const hit = findRoute(router, upperMethod, normalizedCandidate);
    if (hit?.data && (bestMatch === null || hit.data.order < bestMatch.order)) {
      bestMatch = {
        route: hit.data.route,
        params: decodeParamsRecord(hit.params),
        order: hit.data.order,
      };
    }
  }

  if (pathname.length <= MAX_REGEX_CANDIDATE_PATH_LENGTH) {
    for (const { route, order } of regexRoutes) {
      if (bestMatch !== null && order >= bestMatch.order) continue;
      if (route.method !== '*' && route.method !== upperMethod) continue;
      if (!route.pattern) continue;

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
        bestMatch = { route, params, order };
        break;
      }
    }
  }

  return bestMatch ? { route: bestMatch.route, params: bestMatch.params } : null;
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
    typeof payload === 'object' &&
    payload !== null &&
    !Array.isArray(payload) &&
    'data' in payload &&
    typeof (payload as Record<string, unknown>)['total'] === 'number'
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

/**
 * 基于 `pluralize.singular` 精确单数化资源名（正确处理 `status`、`address`、`analytics`、`news`、`people`、`categories` 等词形）。
 */
export function singularizeResourceName(name: string): string {
  if (!name) return name;
  return pluralize.singular(name);
}

const nestedRestRouter = createRouter<'collection' | 'item'>();
addRoute(nestedRestRouter, '', '/:parentName/:parentId/:childName', 'collection');
addRoute(nestedRestRouter, '', '/:parentName/:parentId/:childName/:childId', 'item');

export function resolveNestedRestRoute(
  schemaStore: Map<string, Array<Record<string, unknown>>>,
  subPath: string,
): NestedMockRouteMatch | null {
  const normalizedSubPath = subPath.startsWith('/') ? subPath : `/${subPath}`;
  if (normalizedSubPath.split('/').filter(Boolean).length > 4) return null;

  const matched = findRoute(nestedRestRouter, 'GET', normalizedSubPath);
  if (!matched?.params) return null;

  const decoded = decodeParamsRecord(matched.params);
  const parentName = decoded['parentName'];
  const parentId = decoded['parentId'];
  const childName = decoded['childName'];
  const childId = decoded['childId'];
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
  if (typeof sample === 'number' && /^\d+$/u.test(parentId)) {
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
      childRows[idx] =
        ctx.method === 'PUT'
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
