/**
 * Horizon-14 `h14-4`: Live bridge program normalization, `@Each` subtree expansion and
 * merged source data helpers for `<LiveOpenUISurfaceBridge>`.
 */

import { createCompactOpenUISignatureManifest } from './openui-compact.js';
import {
  expandOpenUIEachWidgetSubtrees,
  normalizeArbitraryRootOpenUIProgram,
} from './openui-arbitrary-root.js';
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
}

/**
 * Resolves the effective program: full arbitrary-root programs stay standalone, deltas merge
 * onto `baseProgram`, and any non-`Surface` root is normalized into a canonical Surface envelope.
 */
export function resolveLiveOpenUIProgram(options: ResolveLiveOpenUIProgramOptions): string {
  const resolvedDsl = options.dsl.trim();
  const base = options.baseProgram.trim();
  if (!resolvedDsl) {
    return base ? normalizeArbitraryRootOpenUIProgram(base, { catalog: options.catalog }) : '';
  }
  if (base && !hasExplicitOpenUIRootStatement(resolvedDsl)) {
    // Delta edit: merge statements onto base first, then normalize an arbitrary base root if present.
    const merged = mergeOpenUIStatements(base, resolvedDsl).mergedProgram;
    return normalizeArbitraryRootOpenUIProgram(merged, { catalog: options.catalog });
  }
  return normalizeArbitraryRootOpenUIProgram(resolvedDsl, { catalog: options.catalog });
}

function isObjectRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/** Merges host-supplied `dataBySource` with live query snapshot rows keyed by query/source id. */
export function buildEffectiveOpenUIDataBySource(
  hostDataBySource: Readonly<Record<string, unknown>> | undefined,
  snapshots: Readonly<Record<string, ReactiveQuerySnapshot>>,
): Record<string, unknown> {
  const merged: Record<string, unknown> = { ...(hostDataBySource ?? {}) };
  for (const [id, snap] of Object.entries(snapshots)) {
    if (snap.status === 'error' || snap.data === undefined) continue;
    merged[id] = snap.data;
    if (isObjectRecord(snap.data)) {
      if (typeof snap.data['id'] === 'string' && !Object.hasOwn(merged, snap.data['id'])) {
        merged[snap.data['id']] = snap.data;
      }
      const items = snap.data['items'];
      if (Array.isArray(items) && !Object.hasOwn(merged, `${id}.items`)) {
        merged[`${id}.items`] = items;
      }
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

function extractEachStatementVars(program: string): Set<string> {
  const vars = new Set<string>();
  const re = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*@Each\s*\(/gmu;
  let match: RegExpExecArray | null;
  while ((match = re.exec(program)) !== null) {
    if (match[1]) vars.add(match[1]);
  }
  return vars;
}

function mergeExpandedEachWidgets(
  snapshot: StreamingOpenUISurfaceSnapshot,
  expanded: readonly SurfaceWidget[],
  eachVars: ReadonlySet<string>,
): StreamingOpenUISurfaceSnapshot {
  if (expanded.length === 0 || !snapshot.spec) return snapshot;
  const expandedIds = new Set(expanded.map((w) => w.id));
  const existingIds = new Set(snapshot.spec.widgets.map((w) => w.id));
  const nextWidgets = [...snapshot.spec.widgets];
  for (const widget of expanded) {
    if (existingIds.has(widget.id)) continue;
    existingIds.add(widget.id);
    nextWidgets.push(widget);
  }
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

/** Re-expands `@Each` subtrees against live data and active params, splicing widgets into spec. */
export function applyOpenUIEachExpansion(
  snapshot: StreamingOpenUISurfaceSnapshot,
  options: ApplyOpenUIEachExpansionOptions,
): { readonly snapshot: StreamingOpenUISurfaceSnapshot; readonly expandedWidgetCount: number } {
  if (!snapshot.spec || !options.program.includes('@Each')) {
    return { snapshot, expandedWidgetCount: 0 };
  }
  let expanded: SurfaceWidget[];
  try {
    expanded = expandOpenUIEachWidgetSubtrees(
      options.program,
      options.dataBySource,
      options.params as Record<string, JsonValue>,
      { catalog: options.catalog },
    );
  } catch {
    expanded = [];
  }
  return {
    snapshot: mergeExpandedEachWidgets(snapshot, expanded, extractEachStatementVars(options.program)),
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
 * subtree expansion. Never throws: falls back to sanitized transfer then empty snapshot.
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
  let repairCount = 0;
  let snapshot: StreamingOpenUISurfaceSnapshot | null;
  let parseProgram = program;
  try {
    snapshot = parseStreamingOpenUISurface(program, streamOptions, false);
  } catch {
    try {
      const repaired = sanitizeOpenUIProgramLines(program, { catalog });
      repairCount = repaired.issues.length;
      parseProgram = repaired.program;
      snapshot = parseStreamingOpenUISurface(parseProgram, streamOptions, false);
    } catch {
      snapshot = null;
    }
  }
  if (!snapshot) {
    return {
      snapshot: emptyLiveSnapshot(options.streaming),
      expandedWidgetCount: 0,
      sanitizerRepairCount: repairCount || 1,
      unknownWidgetCount: countUnknownWidgetConstructors(program, catalog),
    };
  }
  if (options.expandEach === false) {
    return {
      snapshot,
      expandedWidgetCount: 0,
      sanitizerRepairCount: repairCount,
      unknownWidgetCount: countUnknownWidgetConstructors(program, catalog),
    };
  }
  const expandedResult = applyOpenUIEachExpansion(snapshot, {
    program: parseProgram,
    catalog,
    dataBySource: options.dataBySource,
    params: options.params,
  });
  return {
    snapshot: expandedResult.snapshot,
    expandedWidgetCount: expandedResult.expandedWidgetCount,
    sanitizerRepairCount: repairCount,
    unknownWidgetCount: countUnknownWidgetConstructors(program, catalog),
  };
}
