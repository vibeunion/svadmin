/**
 * Live `Query()` Pushdown & Polling Bridge for `<LiveOpenUISurfaceBridge>` (`@svadmin/surface` — Horizon-11 `h11-1`).
 *
 * Extracts `Query(resourceOrTool, args?, { refreshSeconds?, waitFor?, searchArgKeys? })` declarations
 * from OpenUI DSL programs (merged with optional host `queryConfigs`), wires them to
 * `createReactiveQueryPushdownManager`, and exposes reactive snapshots plus one-click `retryQuery(id)`
 * recovery for failed queries.
 */

import { extractOpenUIToolResult, isOpenUIMcpClient } from './openui-mcp-tools.js';
import type { OpenUIToolProvider } from './openui-multiturn.js';
import {
  createReactiveQueryPushdownManager,
  type ReactiveQueryDescriptor,
  type ReactiveQueryPushdownOptions,
  type ReactiveQuerySnapshot,
} from './openui-query-pushdown.js';
import type { SurfaceParamValues } from './reactive-params.js';
import type { JsonValue, SurfaceDataProvider, SurfaceSpec } from './types.js';

export interface HostSurfaceQueryConfig {
  readonly refreshSeconds?: number;
  readonly waitFor?: readonly string[];
  readonly searchArgKeys?: readonly string[];
}

export interface ParsedOpenUIQueryOptions {
  readonly id: string;
  readonly resourceOrTool: string;
  readonly rawArgs: Readonly<Record<string, unknown>>;
  readonly refreshSeconds?: number;
  readonly waitFor?: readonly string[];
  readonly searchArgKeys?: readonly string[];
}

const QUERY_DECL_RE =
  /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*Query\s*\(\s*"([^"]+)"(?:\s*,\s*(\{[^)]*?\}|null))?(?:\s*,\s*(\{[^)]*?\}))?\s*\)\s*$/gmu;

function tryParseRelaxedJsonObject(raw: string | undefined): Record<string, unknown> {
  if (!raw) return {};
  const trimmed = raw.trim();
  if (!trimmed || trimmed === 'null') return {};
  try {
    const parsed = JSON.parse(trimmed) as unknown;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

/**
 * Extracts declarative `Query(...)` statements and their 3rd-argument options
 * (`{ refreshSeconds, waitFor, searchArgKeys }`) from an OpenUI Lang program.
 */
export function extractOpenUIQueryDeclarations(program: string): readonly ParsedOpenUIQueryOptions[] {
  if (!program || !program.includes('Query')) return [];
  const results: ParsedOpenUIQueryOptions[] = [];
  QUERY_DECL_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = QUERY_DECL_RE.exec(program)) !== null) {
    const id = match[1];
    const resourceOrTool = match[2];
    if (!id || !resourceOrTool) continue;
    const rawArgs = tryParseRelaxedJsonObject(match[3]);
    const opts = tryParseRelaxedJsonObject(match[4]);
    const refreshSeconds =
      typeof opts['refreshSeconds'] === 'number' && Number.isFinite(opts['refreshSeconds']) && opts['refreshSeconds'] > 0
        ? opts['refreshSeconds']
        : undefined;
    const waitFor = Array.isArray(opts['waitFor'])
      ? (opts['waitFor'].filter((v): v is string => typeof v === 'string' && v.length > 0))
      : undefined;
    const searchArgKeys = Array.isArray(opts['searchArgKeys'])
      ? (opts['searchArgKeys'].filter((v): v is string => typeof v === 'string' && v.length > 0))
      : undefined;
    results.push({
      id,
      resourceOrTool,
      rawArgs,
      ...(refreshSeconds !== undefined ? { refreshSeconds } : {}),
      ...(waitFor && waitFor.length > 0 ? { waitFor } : {}),
      ...(searchArgKeys && searchArgKeys.length > 0 ? { searchArgKeys } : {}),
    });
  }
  return results;
}

export function resolveQueryArgsWithParams(
  rawArgs: Readonly<Record<string, unknown>>,
  paramValues: SurfaceParamValues,
): Record<string, unknown> {
  const resolved: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rawArgs)) {
    if (typeof v === 'string' && v.startsWith('$') && v.length > 1) {
      const paramKey = v.slice(1);
      resolved[k] = Object.hasOwn(paramValues, paramKey) ? paramValues[paramKey] : null;
    } else {
      resolved[k] = v;
    }
  }
  return resolved;
}

export function buildLiveSurfaceQueryDescriptors(options: {
  readonly program: string;
  readonly spec: SurfaceSpec | null;
  readonly paramValues: SurfaceParamValues;
  readonly queryConfigs?: Readonly<Record<string, HostSurfaceQueryConfig>>;
}): readonly ReactiveQueryDescriptor[] {
  const dslDecls = extractOpenUIQueryDeclarations(options.program);
  const byId = new Map<string, ReactiveQueryDescriptor>();

  for (const decl of dslDecls) {
    const hostCfg = options.queryConfigs?.[decl.id];
    const refreshSeconds = hostCfg?.refreshSeconds ?? decl.refreshSeconds;
    const waitFor = hostCfg?.waitFor ?? decl.waitFor;
    const searchArgKeys = hostCfg?.searchArgKeys ?? decl.searchArgKeys;
    byId.set(decl.id, {
      id: decl.id,
      resourceOrTool: decl.resourceOrTool,
      args: resolveQueryArgsWithParams(decl.rawArgs, options.paramValues),
      ...(refreshSeconds !== undefined ? { refreshSeconds } : {}),
      ...(waitFor ? { waitFor } : {}),
      ...(searchArgKeys ? { searchArgKeys } : {}),
    });
  }

  if (options.spec && options.queryConfigs) {
    for (const source of options.spec.dataSources) {
      if (byId.has(source.id)) continue;
      const hostCfg = options.queryConfigs[source.id];
      if (!hostCfg) continue;
      byId.set(source.id, {
        id: source.id,
        resourceOrTool: source.resource,
        args: { ...options.paramValues },
        ...(hostCfg.refreshSeconds !== undefined ? { refreshSeconds: hostCfg.refreshSeconds } : {}),
        ...(hostCfg.waitFor ? { waitFor: hostCfg.waitFor } : {}),
        ...(hostCfg.searchArgKeys ? { searchArgKeys: hostCfg.searchArgKeys } : {}),
      });
    }
  }

  return [...byId.values()];
}

export interface CreateLiveSurfaceQueryBridgeOptions {
  readonly getToolProvider: () => OpenUIToolProvider | undefined;
  readonly getDataProvider: () => SurfaceDataProvider | undefined;
  readonly onSourceRefreshed?: (queryId: string, data: JsonValue) => void;
  readonly onSnapshotChange?: (snapshots: Readonly<Record<string, ReactiveQuerySnapshot>>) => void;
  readonly searchDebounceMs?: number;
  readonly isDocumentHidden?: ReactiveQueryPushdownOptions['isDocumentHidden'];
  readonly subscribeVisibilityChange?: ReactiveQueryPushdownOptions['subscribeVisibilityChange'];
}

export function createLiveSurfaceQueryBridge(options: CreateLiveSurfaceQueryBridgeOptions) {
  const manager = createReactiveQueryPushdownManager({
    ...(options.searchDebounceMs !== undefined ? { searchDebounceMs: options.searchDebounceMs } : {}),
    ...(options.isDocumentHidden ? { isDocumentHidden: options.isDocumentHidden } : {}),
    ...(options.subscribeVisibilityChange
      ? { subscribeVisibilityChange: options.subscribeVisibilityChange }
      : {}),
    ...(options.onSnapshotChange ? { onSnapshotChange: options.onSnapshotChange } : {}),
    executeQuery: async (resourceOrTool, args, ctx) => {
      const tools = options.getToolProvider();
      if (tools && isOpenUIMcpClient(tools)) {
        const mcpRaw = await tools.callTool({ name: resourceOrTool, arguments: args });
        const unwrapped = extractOpenUIToolResult(mcpRaw);
        options.onSourceRefreshed?.(ctx.queryId, unwrapped);
        return unwrapped;
      }
      if (tools && !isOpenUIMcpClient(tools) && Object.hasOwn(tools, resourceOrTool)) {
        const handler = tools[resourceOrTool];
        if (handler) {
          const out = await handler({
            targetId: ctx.queryId,
            args: args as Readonly<Record<string, JsonValue>>,
            currentParams: {},
          });
          const unwrapped =
            out && typeof out === 'object' && !Array.isArray(out) && 'data' in out
              ? ((out as { readonly data?: JsonValue }).data ?? null)
              : extractOpenUIToolResult(out);
          options.onSourceRefreshed?.(ctx.queryId, unwrapped);
          return unwrapped;
        }
      }
      const dp = options.getDataProvider();
      if (dp?.getList) {
        const pageSize = typeof args['pageSize'] === 'number' ? args['pageSize'] : 20;
        const filters = Object.entries(args)
          .filter(([k, v]) => k !== 'pageSize' && v !== null && v !== undefined && v !== '')
          .map(([field, value]) => ({ field, operator: 'eq' as const, value: value as string | number | boolean }));
        const listRes = await dp.getList({
          resource: resourceOrTool,
          pagination: { current: 1, pageSize },
          ...(filters.length > 0 ? { filters } : {}),
        });
        const items = Array.isArray(listRes.data) ? (listRes.data as unknown as JsonValue[]) : [];
        const payload: JsonValue = {
          items,
          total: typeof listRes.total === 'number' ? listRes.total : items.length,
        };
        options.onSourceRefreshed?.(ctx.queryId, payload);
        return payload;
      }
      throw new Error(`No query executor configured for "${resourceOrTool}"`);
    },
  });

  return {
    syncQueries: manager.syncQueries,
    retryQuery: (queryId: string) => manager.invalidate(queryId),
    refreshAll: manager.refreshAll,
    getSnapshots: manager.getSnapshots,
    getData: manager.getData,
    dispose: manager.dispose,
  };
}
