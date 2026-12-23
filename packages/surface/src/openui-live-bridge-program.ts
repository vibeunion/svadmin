/**
 * Horizon-14 `h14-4` & Horizon-16 `h16-6`: Live bridge program normalization, nested `@Each`
 * container child-ID splicing, and merged source data helpers for `<LiveOpenUISurfaceBridge>`.
 */

import { createCompactOpenUISignatureManifest } from './openui-compact.js';
import {
  expandOpenUIEachStatementMap,
  hoistOpenUIEachStatements,
  normalizeArbitraryRootOpenUIProgram,
} from './openui-arbitrary-root.js';
import { spliceExpandedEachContainerWidgetIds } from './openui-container-refs.js';
import { mergeOpenUIStatements } from './openui-multiturn.js';
import type { ReactiveQuerySnapshot } from './openui-query-pushdown.js';
import { sanitizeOpenUIProgramLines } from './openui-reliability.js';
import {
  parseStreamingOpenUISurface,
  type StreamingOpenUIOptions,
  type StreamingOpenUISurfaceSnapshot,
} from './openui-streaming.js';
import type { JsonValue, SurfaceCatalog, SurfacePolicy, SurfaceSpec, SurfaceWidget } from './types.js';

/** Matches any explicit `root = ...` statement, not only `root = Surface(...)`. */
export function hasExplicitOpenUIRootStatement(program: string): boolean {
  return /^\s*root\s*=/mu.test(program);
}

export interface ResolveLiveOpenUIProgramOptions {
  readonly dsl: string;
  readonly baseProgram: string;
  readonly catalog: SurfaceCatalog;
  readonly rootName?: string;
}

/**
 * Resolves the effective program: full arbitrary-root programs stay standalone, deltas merge
 * onto `baseProgram`, and any non-`Surface` root is normalized into a canonical Surface envelope.
 */
export function resolveLiveOpenUIProgram(options: ResolveLiveOpenUIProgramOptions): string {
  const resolvedDsl = options.dsl.trim();
  const base = options.baseProgram.trim();
  const normOpts = {
    catalog: options.catalog,
    ...(options.rootName ? { rootName: options.rootName } : {}),
  };
  if (!resolvedDsl) {
    return base ? normalizeArbitraryRootOpenUIProgram(base, normOpts) : '';
  }
  if (base && !hasExplicitOpenUIRootStatement(resolvedDsl)) {
    const merged = mergeOpenUIStatements(base, resolvedDsl).mergedProgram;
    return normalizeArbitraryRootOpenUIProgram(merged, normOpts);
  }
  return normalizeArbitraryRootOpenUIProgram(resolvedDsl, normOpts);
}

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function attachSourceRecord(merged: Record<string, unknown>, id: string, data: unknown): void {
  merged[id] = data;
  if (isObjectRecord(data)) {
    if (typeof data['id'] === 'string' && !Object.hasOwn(merged, data['id'])) {
      merged[data['id']] = data;
    }
    const items = data['items'];
    if (Array.isArray(items) && !Object.hasOwn(merged, `${id}.items`)) {
      merged[`${id}.items`] = items;
    }
  }
}

/**
 * Merges host-supplied `dataBySource` with live query snapshot rows keyed by query/source id,
 * retaining optional `staleDataByQuery` during background revalidation or manual retry (SWR).
 */
export function buildEffectiveOpenUIDataBySource(
  hostDataBySource: Readonly<Record<string, unknown>> | undefined,
  snapshots: Readonly<Record<string, ReactiveQuerySnapshot>>,
  staleDataByQuery?: Readonly<Record<string, unknown>>,
): Record<string, unknown> {
  const merged: Record<string, unknown> = { ...(hostDataBySource ?? {}) };
  if (staleDataByQuery) {
    for (const [id, staleData] of Object.entries(staleDataByQuery)) {
      if (staleData !== undefined && !Object.hasOwn(merged, id)) {
        attachSourceRecord(merged, id, staleData);
      }
    }
  }
  for (const [id, snap] of Object.entries(snapshots)) {
    if (snap.status !== 'error' && snap.data !== undefined) {
      attachSourceRecord(merged, id, snap.data);
    }
  }
  return merged;
}

const BUILTIN_CALLEES = new Set([
  'Surface', 'Source', 'Query', 'Mutation', 'Computed', 'Param', 'BindFilter', 'VisibleWhen',
  'OnSelect', 'BindAction', 'TriggerSlot', 'Delete', 'Literal',
]);

function countUnknownWidgetConstructors(program: string, catalog: SurfaceCatalog): number {
  let known: Set<string>;
  try {
    known = new Set(createCompactOpenUISignatureManifest(catalog).map((s) => s.openUiName));
  } catch {
    return 0;
  }
  const seen = new Set<string>();
  const re = /^\s*[A-Za-z_][A-Za-z0-9_]*\s*=\s*([A-Z][A-Za-z0-9]*)\s*\(/gmu;
  let match: RegExpExecArray | null;
  while ((match = re.exec(program)) !== null) {
    const callee = match[1];
    if (!callee || BUILTIN_CALLEES.has(callee) || known.has(callee)) continue;
    seen.add(callee);
  }
  return seen.size;
}

function mergeExpandedEachWidgets(
  snapshot: StreamingOpenUISurfaceSnapshot,
  expanded: readonly SurfaceWidget[],
  varToExpandedIds: ReadonlyMap<string, readonly string[]>,
): StreamingOpenUISurfaceSnapshot {
  if (!snapshot.spec || (expanded.length === 0 && varToExpandedIds.size === 0)) return snapshot;
  const eachVars = new Set(varToExpandedIds.keys());
  const expandedIds = new Set(expanded.map((w) => w.id));
  const existingIds = new Set(snapshot.spec.widgets.map((w) => w.id));
  const combinedWidgets = [...snapshot.spec.widgets];
  for (const widget of expanded) {
    if (existingIds.has(widget.id)) continue;
    existingIds.add(widget.id);
    combinedWidgets.push(widget);
  }
  const nextWidgets = spliceExpandedEachContainerWidgetIds(combinedWidgets, varToExpandedIds);
  const nextSpec: SurfaceSpec = { ...snapshot.spec, widgets: nextWidgets };
  const pendingWidgets = snapshot.pendingWidgets.filter(
    (p) => !eachVars.has(p.id) && !expandedIds.has(p.id),
  );
  const unresolvedRefs = snapshot.unresolvedRefs.filter(
    (ref) => !eachVars.has(ref) && !expandedIds.has(ref),
  );
  return { ...snapshot, spec: nextSpec, pendingWidgets, unresolvedRefs };
}

export interface ParseLiveOpenUIProgramOptions {
  readonly program: string;
  readonly catalog: SurfaceCatalog;
  readonly policy: SurfacePolicy;
  readonly streaming: boolean;
  readonly dataBySource: Readonly<Record<string, unknown>>;
  readonly params: Readonly<Record<string, unknown>>;
  readonly actionSlots?: StreamingOpenUIOptions['actionSlots'];
  /** Set `false` to defer `@Each` expansion until reactive params are resolved. */
  readonly expandEach?: boolean;
}

export interface ApplyOpenUIEachExpansionOptions {
  readonly program: string;
  readonly catalog: SurfaceCatalog;
  readonly dataBySource: Readonly<Record<string, unknown>>;
  readonly params: Readonly<Record<string, unknown>>;
}

/** Re-expands `@Each` subtrees against live data and active params, splicing child IDs into containers. */
export function applyOpenUIEachExpansion(
  snapshot: StreamingOpenUISurfaceSnapshot,
  options: ApplyOpenUIEachExpansionOptions,
): { readonly snapshot: StreamingOpenUISurfaceSnapshot; readonly expandedWidgetCount: number } {
  if (!snapshot.spec || !options.program.includes('@Each')) {
    return { snapshot, expandedWidgetCount: 0 };
  }
  let expanded: readonly SurfaceWidget[];
  let varToExpandedIds: ReadonlyMap<string, readonly string[]> = new Map();
  try {
    const mapped = expandOpenUIEachStatementMap(
      options.program,
      options.dataBySource,
      options.params as Record<string, JsonValue>,
      { catalog: options.catalog },
    );
    expanded = mapped.widgets;
    varToExpandedIds = mapped.varToExpandedIds;
  } catch {
    expanded = [];
  }
  return {
    snapshot: mergeExpandedEachWidgets(snapshot, expanded, varToExpandedIds),
    expandedWidgetCount: expanded.length,
  };
}

export interface ParsedLiveOpenUIProgramResult {
  readonly snapshot: StreamingOpenUISurfaceSnapshot;
  readonly expandedWidgetCount: number;
  readonly sanitizerRepairCount: number;
  readonly unknownWidgetCount: number;
}

function emptyLiveSnapshot(streaming: boolean): StreamingOpenUISurfaceSnapshot {
  return {
    complete: !streaming,
    spec: null,
    paramBindings: { params: [] },
    pendingWidgets: [],
    partialWidget: null,
    unresolvedRefs: [],
    validatedActions: [],
    chartDataRefsResolved: false,
  };
}

/**
 * Parses a live OpenUI program with arbitrary-root normalization and live-data `@Each`
 * subtree + container expansion. Never throws: falls back to sanitized transfer then empty snapshot.
 */
export function parseLiveOpenUIProgram(
  options: ParseLiveOpenUIProgramOptions,
): ParsedLiveOpenUIProgramResult {
  const { program, catalog } = options;
  if (!program.trim()) {
    return {
      snapshot: emptyLiveSnapshot(options.streaming),
      expandedWidgetCount: 0,
      sanitizerRepairCount: 0,
      unknownWidgetCount: 0,
    };
  }
  const streamOptions: StreamingOpenUIOptions = {
    catalog,
    policy: options.policy,
    ...(options.actionSlots ? { actionSlots: options.actionSlots } : {}),
  };
  const hoisted = program.includes('@Each') ? hoistOpenUIEachStatements(program, { catalog }) : null;
  const parserInput = hoisted ? hoisted.sanitizedProgram : program;
  let repairCount = 0;
  let snapshot: StreamingOpenUISurfaceSnapshot | null;
  try {
    snapshot = parseStreamingOpenUISurface(parserInput, streamOptions, false);
  } catch {
    try {
      const repaired = sanitizeOpenUIProgramLines(parserInput, { catalog });
      repairCount = repaired.issues.length;
      snapshot = parseStreamingOpenUISurface(repaired.program, streamOptions, false);
    } catch {
      snapshot = null;
    }
  }
  if (!snapshot) {
    return {
      snapshot: emptyLiveSnapshot(options.streaming),
      expandedWidgetCount: 0,
      sanitizerRepairCount: repairCount || 1,
      unknownWidgetCount: countUnknownWidgetConstructors(parserInput, catalog),
    };
  }
  if (options.expandEach === false) {
    return {
      snapshot,
      expandedWidgetCount: 0,
      sanitizerRepairCount: repairCount,
      unknownWidgetCount: countUnknownWidgetConstructors(parserInput, catalog),
    };
  }
  const expandedResult = applyOpenUIEachExpansion(snapshot, {
    program,
    catalog,
    dataBySource: options.dataBySource,
    params: options.params,
  });
  return {
    snapshot: expandedResult.snapshot,
    expandedWidgetCount: expandedResult.expandedWidgetCount,
    sanitizerRepairCount: repairCount,
    unknownWidgetCount: countUnknownWidgetConstructors(parserInput, catalog),
  };
}
