/**
 * Horizon-13 `h13-8` & Horizon-16 `h16-6`: Arbitrary Root OpenUI Normalization & AST-level
 * `@Each` Widget Subtree + Nested Container Splicing.
 */

import { createCompactOpenUISignatureManifest, OPENUI_CONSTRUCTOR_ALIASES } from './openui-compact.js';
import { spliceExpandedEachContainerWidgetIds } from './openui-container-refs.js';
import { expandOpenUIEachStatementMap, hoistOpenUIEachStatements } from './openui-each-expander.js';
import { parseOpenUIStatement, splitBalancedOpenUIStatements } from './openui-streaming-node.js';
import { parseStreamingOpenUISurface, type StreamingOpenUIOptions, type StreamingOpenUISurfaceSnapshot } from './openui-streaming.js';
import { createRichSurfaceDefinitions } from './rich-definitions.js';
import type { JsonValue, SurfaceCatalog, SurfacePolicy, SurfaceSpec, SurfaceWidget } from './types.js';
import { validateSurfaceSpec } from './validation.js';
import { SurfaceOpenUIError } from './workflows/openui-guard.js';

export type SurfaceWidgetSpec = SurfaceWidget;

const NON_WIDGET_CALLEES = new Set([
  'Surface', 'Source', 'Query', 'Mutation', 'Computed', 'Param', 'BindFilter', 'VisibleWhen',
  'OnSelect', 'BindAction', 'TriggerSlot', 'Delete', 'Literal',
]);

export interface NormalizeArbitraryRootOptions {
  readonly catalog?: SurfaceCatalog;
  readonly surfaceId?: string;
  readonly title?: string;
  readonly gap?: 'sm' | 'md' | 'lg';
  /** Explicit root variable name when the program omits `root = ...` (e.g. `rootName: "dashboard"`). */
  readonly rootName?: string;
}

export interface ParseOpenUIArbitraryProgramOptions extends Partial<StreamingOpenUIOptions> {
  readonly final?: boolean;
  readonly surfaceId?: string;
  readonly title?: string;
  readonly gap?: 'sm' | 'md' | 'lg';
  readonly rootName?: string;
  readonly dataBySource?: Readonly<Record<string, unknown>>;
  readonly params?: Readonly<Record<string, JsonValue>>;
}

function slug(value: string): string {
  const out = value.trim().toLowerCase().replace(/[^a-z0-9]+/gu, '_').replace(/^_+|_+$/gu, '').slice(0, 48);
  return out || 'surface';
}

function isRefToken(value: unknown): value is { readonly __ref: string } {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value) && '__ref' in (value as Record<string, unknown>);
}

function replaceAssignedCallText(statementText: string, expectedLhs: string, newLhs: string, prependArg: string | null): string {
  const escaped = expectedLhs.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
  const re = new RegExp(`^(\\s*)${escaped}\\s*=\\s*([A-Za-z_][A-Za-z0-9_]*)\\s*\\(([\\s\\S]*)\\)\\s*$`, 'u');
  const m = re.exec(statementText);
  if (!m?.[2]) return statementText;
  const rawArgs = (m[3] ?? '').trim();
  const argsText = prependArg === null ? rawArgs : rawArgs ? `${JSON.stringify(prependArg)}, ${rawArgs}` : JSON.stringify(prependArg);
  return `${newLhs} = ${m[2]}(${argsText})`;
}

function collectReferencedVarNames(args: readonly unknown[], out: Set<string>): void {
  for (const arg of args) {
    if (isRefToken(arg)) {
      out.add(String(arg.__ref));
    } else if (Array.isArray(arg)) {
      collectReferencedVarNames(arg, out);
    } else if (arg && typeof arg === 'object') {
      collectReferencedVarNames(Object.values(arg as Record<string, unknown>), out);
    }
  }
}

function shouldTreatFirstArgAsId(callee: string, args: readonly unknown[], catalog: SurfaceCatalog): boolean {
  if (args.length === 0) return false;
  const first = args[0];
  if (isRefToken(first)) return true;
  if (typeof first !== 'string') return false;
  if (args[1] && typeof args[1] === 'object' && !Array.isArray(args[1]) && !isRefToken(args[1])) return true;
  if (!/^[A-Za-z_][A-Za-z0-9_-]{0,63}$/u.test(first)) return false;
  const canonicalCallee = OPENUI_CONSTRUCTOR_ALIASES[callee] ?? callee;
  const sig = createCompactOpenUISignatureManifest(catalog).find((s) => s.openUiName === canonicalCallee);
  const propCount = sig?.positionalProps.length ?? 0;
  if (/^[A-Z]/u.test(first)) return false;
  if (args.length >= propCount + 1) return true;
  return /_|^-|[0-9]$/u.test(first) || first.length <= 12;
}

interface ParsedLine {
  readonly text: string;
  readonly lhs: string;
  readonly callee: string;
  readonly args: readonly unknown[];
}

const BARE_TOP_LEVEL_CALL_RE = /^([A-Za-z_][A-Za-z0-9_]*)\s*\(([\s\S]*)\)\s*$/u;

function parseValidLines(rawProgram: string): readonly ParsedLine[] {
  const split = splitBalancedOpenUIStatements(rawProgram);
  const candidates = [...split.completed];
  if (split.pendingBuffer.trim()) {
    candidates.push(...split.pendingBuffer.split(/\r?\n/u));
  }
  const out: ParsedLine[] = [];
  let syntheticIdx = 0;
  const tryParseLine = (trimmed: string): ParsedLine | null => {
    try {
      const parsed = parseOpenUIStatement(trimmed);
      return { text: trimmed, lhs: parsed.lhs, callee: parsed.callee, args: parsed.args };
    } catch {
      if (!trimmed.includes('=') && BARE_TOP_LEVEL_CALL_RE.test(trimmed)) {
        syntheticIdx += 1;
        const syntheticLhs = `__implicit_root_${syntheticIdx}`;
        const syntheticText = `${syntheticLhs} = ${trimmed}`;
        try {
          const parsed = parseOpenUIStatement(syntheticText);
          return { text: syntheticText, lhs: parsed.lhs, callee: parsed.callee, args: parsed.args };
        } catch {
          return null;
        }
      }
      return null;
    }
  };
  for (const candidate of candidates) {
    const text = candidate.trim();
    if (!text || text.startsWith('//') || text.startsWith('#')) continue;
    const direct = tryParseLine(text);
    if (direct) {
      out.push(direct);
    } else if (text.includes('\n')) {
      for (const line of text.split(/\r?\n/u)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('//') || trimmed.startsWith('#')) continue;
        const sub = tryParseLine(trimmed);
        if (sub) out.push(sub);
      }
    }
  }
  return out;
}

/**
 * Normalizes an OpenUI program whose `root` is any registered widget constructor (or whose
 * `root =` assignment was omitted / named via `options.rootName`) into the canonical
 * `root = Surface(surfaceId, title, sources, widgets, gap?)` envelope.
 */
export function normalizeArbitraryRootOpenUIProgram(
  rawProgram: string,
  options: NormalizeArbitraryRootOptions = {},
): string {
  if (typeof rawProgram !== 'string' || !rawProgram.trim()) return rawProgram;
  const catalog = options.catalog ?? createRichSurfaceDefinitions();
  const hasEach = rawProgram.includes('@Each');
  const hoisted = hasEach ? hoistOpenUIEachStatements(rawProgram, { catalog }) : null;
  const eachVarSet = new Set(hoisted?.eachCallsByVar.keys() ?? []);
  const workingProgram = hoisted ? hoisted.sanitizedProgram : rawProgram;
  const lines = parseValidLines(workingProgram);
  if (lines.length === 0) return rawProgram;

  const requestedRootName = options.rootName?.trim();
  const explicitNamedSurface = requestedRootName
    ? lines.find((l) => l.lhs === requestedRootName && l.callee === 'Surface')
    : undefined;
  if (explicitNamedSurface && requestedRootName && requestedRootName !== 'root') {
    const rewrittenSurface = explicitNamedSurface.text.replace(
      new RegExp(`^(\\s*)${requestedRootName.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')}\\s*=`, 'u'),
      '$1root =',
    );
    return lines.map((l) => (l === explicitNamedSurface ? rewrittenSurface : l.text)).join('\n');
  }

  const existingRootSurface = lines.find((l) => l.lhs === 'root' && l.callee === 'Surface');
  if (existingRootSurface) return rawProgram;

  const anySurfaceLine = lines.find((l) => l.callee === 'Surface');
  if (anySurfaceLine && anySurfaceLine.lhs !== 'root') {
    const rewrittenSurface = anySurfaceLine.text.replace(
      new RegExp(`^(\\s*)${anySurfaceLine.lhs.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')}\\s*=`, 'u'),
      '$1root =',
    );
    return lines.map((l) => (l === anySurfaceLine ? rewrittenSurface : l.text)).join('\n');
  }

  let rootWidget =
    (requestedRootName ? lines.find((l) => l.lhs === requestedRootName && l.callee !== 'Surface') : undefined) ??
    lines.find((l) => l.lhs === 'root' && l.callee !== 'Surface');

  if (!rootWidget) {
    const widgetLines = lines.filter(
      (l) => !l.lhs.startsWith('$') && !NON_WIDGET_CALLEES.has(l.callee) && !eachVarSet.has(l.lhs),
    );
    if (widgetLines.length > 0) {
      const referencedChildren = new Set<string>();
      for (const wl of widgetLines) {
        collectReferencedVarNames(wl.args, referencedChildren);
      }
      const unreferencedRoots = widgetLines.filter((wl) => !referencedChildren.has(wl.lhs));
      rootWidget = unreferencedRoots[0] ?? widgetLines[0];
    }
  }
  if (!rootWidget) return rawProgram;

  const usedVars = new Set(lines.map((l) => l.lhs));
  let rootVar = rootWidget.lhs === 'root' ? '__root_widget' : rootWidget.lhs;
  if (rootWidget.lhs === 'root') {
    while (usedVars.has(rootVar)) rootVar = `_${rootVar}`;
  }

  const sourceVars = lines.filter((l) => l.callee === 'Source' || l.callee === 'Query').map((l) => l.lhs);
  let reachableVars: Set<string> | null = null;
  if (requestedRootName) {
    reachableVars = new Set<string>([rootWidget.lhs]);
    const byLhs = new Map(lines.map((l) => [l.lhs, l]));
    const queue = [rootWidget];
    while (queue.length > 0) {
      const cur = queue.shift();
      if (!cur) continue;
      const refs = new Set<string>();
      collectReferencedVarNames(cur.args, refs);
      for (const r of refs) {
        if (!reachableVars.has(r)) {
          reachableVars.add(r);
          const targetLine = byLhs.get(r);
          if (targetLine) queue.push(targetLine);
        }
      }
    }
  }
  const otherWidgetVars = lines
    .filter(
      (l) =>
        l !== rootWidget &&
        l.lhs !== 'root' &&
        !l.lhs.startsWith('$') &&
        !NON_WIDGET_CALLEES.has(l.callee) &&
        !eachVarSet.has(l.lhs) &&
        (!reachableVars || reachableVars.has(l.lhs)),
    )
    .map((l) => l.lhs);

  const firstArgIsId = shouldTreatFirstArgAsId(rootWidget.callee, rootWidget.args, catalog);
  const existingIds = new Set<string>();
  for (const w of lines) {
    if (typeof w.args[0] === 'string' && w.callee !== 'Surface' && w.callee !== 'Source') existingIds.add(w.args[0]);
  }
  let widgetId = firstArgIsId && typeof rootWidget.args[0] === 'string' && rootWidget.args[0].trim()
    ? rootWidget.args[0].trim()
    : `root_${rootWidget.callee.toLowerCase()}`;
  while (existingIds.has(widgetId) && !firstArgIsId) widgetId = `${widgetId}_1`;

  const rewrittenRootWidget = replaceAssignedCallText(
    rootWidget.text,
    rootWidget.lhs,
    rootVar,
    firstArgIsId ? null : widgetId,
  );

  const rawFirstString = rootWidget.args.find((a, i) => typeof a === 'string' && (firstArgIsId ? i > 0 : i >= 0)) as string | undefined;
  const title = options.title?.trim() || rawFirstString?.trim() || 'Operational Surface';
  const surfaceId = options.surfaceId?.trim() || slug(title);

  const bodyStatements: string[] = [];
  if (hoisted) {
    for (const [v, expr] of hoisted.eachCallsByVar) {
      if (!reachableVars || reachableVars.has(v)) bodyStatements.push(`${v} = ${expr}`);
    }
  }
  for (const line of lines) {
    if (line === rootWidget || line.lhs === 'root' || eachVarSet.has(line.lhs)) continue;
    if (reachableVars && !line.lhs.startsWith('$') && !NON_WIDGET_CALLEES.has(line.callee) && !reachableVars.has(line.lhs)) continue;
    bodyStatements.push(line.text);
  }
  bodyStatements.push(rewrittenRootWidget);

  const filteredEachVars = reachableVars ? [...eachVarSet].filter((v) => reachableVars.has(v)) : [...eachVarSet];
  const widgetsRefs = [rootVar, ...otherWidgetVars, ...filteredEachVars];
  const surfaceArgs = [
    JSON.stringify(surfaceId),
    JSON.stringify(title),
    `[${sourceVars.join(', ')}]`,
    `[${widgetsRefs.join(', ')}]`,
    ...(options.gap ? [JSON.stringify(options.gap)] : []),
  ];
  const rootSurface = `root = Surface(${surfaceArgs.join(', ')})`;
  return [...bodyStatements, rootSurface].join('\n');
}

/** Parses an arbitrary-root or canonical `Surface(...)` program, expanding nested `@Each` containers when present. */
export function parseOpenUIArbitraryProgram(
  rawProgram: string,
  parseOptions: ParseOpenUIArbitraryProgramOptions = {},
): StreamingOpenUISurfaceSnapshot {
  const catalog = parseOptions.catalog ?? createRichSurfaceDefinitions();
  const policy: SurfacePolicy = parseOptions.policy ?? { resources: {} };
  const isFinal = parseOptions.final ?? true;
  const normalized = normalizeArbitraryRootOpenUIProgram(rawProgram, {
    catalog,
    ...(parseOptions.surfaceId ? { surfaceId: parseOptions.surfaceId } : {}),
    ...(parseOptions.title ? { title: parseOptions.title } : {}),
    ...(parseOptions.gap ? { gap: parseOptions.gap } : {}),
    ...(parseOptions.rootName ? { rootName: parseOptions.rootName } : {}),
  });
  const streamOptions: StreamingOpenUIOptions = {
    catalog,
    policy,
    ...(parseOptions.actionSlots ? { actionSlots: parseOptions.actionSlots } : {}),
    ...(parseOptions.emitTelemetry !== undefined ? { emitTelemetry: parseOptions.emitTelemetry } : {}),
  };

  if (!normalized.includes('@Each')) {
    return parseStreamingOpenUISurface(normalized, streamOptions, isFinal);
  }

  const expandedMap = expandOpenUIEachStatementMap(
    normalized,
    parseOptions.dataBySource ?? {},
    parseOptions.params ?? {},
    { catalog },
  );
  const eachVars = new Set(expandedMap.varToExpandedIds.keys());
  const baseSnapshot = parseStreamingOpenUISurface(expandedMap.sanitizedProgram, streamOptions, isFinal);
  if (!baseSnapshot.spec) return baseSnapshot;

  const existingIds = new Set(baseSnapshot.spec.widgets.map((w) => w.id));
  const mergedWidgets = [...baseSnapshot.spec.widgets];
  for (const w of expandedMap.widgets) {
    if (!existingIds.has(w.id)) {
      existingIds.add(w.id);
      mergedWidgets.push(w);
    }
  }
  const splicedWidgets = spliceExpandedEachContainerWidgetIds(mergedWidgets, expandedMap.varToExpandedIds);
  const candidateSpec: SurfaceSpec = { ...baseSnapshot.spec, widgets: splicedWidgets };
  const finalCheck = validateSurfaceSpec(candidateSpec, catalog, policy);
  if (!finalCheck.ok) {
    if (isFinal) {
      throw new SurfaceOpenUIError(
        'invalid_surface',
        finalCheck.issues.map((i) => `${i.code}:${i.path}`).join(', '),
      );
    }
    return { ...baseSnapshot, complete: false, spec: null };
  }
  return {
    ...baseSnapshot,
    complete: isFinal,
    spec: finalCheck.value,
    pendingWidgets: baseSnapshot.pendingWidgets.filter((p) => !eachVars.has(p.id)),
    unresolvedRefs: baseSnapshot.unresolvedRefs.filter((r) => !eachVars.has(r)),
  };
}

export {
  expandOpenUIEachStatementMap,
  expandOpenUIEachWidgetSubtrees,
  hoistOpenUIEachStatements,
  type ExpandedOpenUIEachStatementMapResult,
  type HoistedOpenUIEachProgram,
} from './openui-each-expander.js';
