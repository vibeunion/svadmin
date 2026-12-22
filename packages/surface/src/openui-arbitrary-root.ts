/**
 * Horizon-13 `h13-8`: Arbitrary Root OpenUI Normalization & AST-level `@Each` Widget Subtree Expansion.
 *
 * Accepts `root = Callout(...)` / `root = TabsContainer(...)` (any registered widget constructor)
 * and transparently synthesizes a canonical `root = Surface(...)` envelope while keeping existing
 * `root = Surface(...)` programs byte-for-byte compatible. Pure TypeScript, zero `eval`.
 */

import { createCompactOpenUISignatureManifest } from './openui-compact.js';
import { parseOpenUIStatement, splitBalancedOpenUIStatements } from './openui-streaming-node.js';
import { parseStreamingOpenUISurface, type StreamingOpenUIOptions, type StreamingOpenUISurfaceSnapshot } from './openui-streaming.js';
import { createRichSurfaceDefinitions } from './rich-definitions.js';
import type { SurfaceCatalog, SurfacePolicy, SurfaceWidget } from './types.js';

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
}

export interface ParseOpenUIArbitraryProgramOptions extends Partial<StreamingOpenUIOptions> {
  readonly final?: boolean;
  readonly surfaceId?: string;
  readonly title?: string;
  readonly gap?: 'sm' | 'md' | 'lg';
}

function slug(value: string): string {
  const out = value.trim().toLowerCase().replace(/[^a-z0-9]+/gu, '_').replace(/^_+|_+$/gu, '').slice(0, 48);
  return out || 'surface';
}

function isRefToken(value: unknown): value is { readonly __ref: string } {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value) && '__ref' in (value as Record<string, unknown>);
}

function replaceRootCallText(statementText: string, newLhs: string, prependArg: string | null): string {
  const m = /^(\s*)root\s*=\s*([A-Za-z_][A-Za-z0-9_]*)\s*\(([\s\S]*)\)\s*$/u.exec(statementText);
  if (!m?.[2]) return statementText;
  const rawArgs = (m[3] ?? '').trim();
  const argsText = prependArg === null ? rawArgs : rawArgs ? `${JSON.stringify(prependArg)}, ${rawArgs}` : JSON.stringify(prependArg);
  return `${newLhs} = ${m[2]}(${argsText})`;
}

function shouldTreatFirstArgAsId(callee: string, args: readonly unknown[], catalog: SurfaceCatalog): boolean {
  if (args.length === 0) return false;
  const first = args[0];
  if (isRefToken(first)) return true;
  if (typeof first !== 'string') return false;
  if (args[1] && typeof args[1] === 'object' && !Array.isArray(args[1]) && !isRefToken(args[1])) return true;
  if (!/^[A-Za-z_][A-Za-z0-9_-]{0,63}$/u.test(first)) return false;
  const sig = createCompactOpenUISignatureManifest(catalog).find((s) => s.openUiName === callee);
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

function parseValidLines(rawProgram: string): readonly ParsedLine[] {
  const split = splitBalancedOpenUIStatements(rawProgram);
  const candidates = [...split.completed];
  if (split.pendingBuffer.trim()) {
    candidates.push(...split.pendingBuffer.split(/\r?\n/u));
  }
  const out: ParsedLine[] = [];
  for (const candidate of candidates) {
    const text = candidate.trim();
    if (!text || text.startsWith('//') || text.startsWith('#')) continue;
    try {
      const parsed = parseOpenUIStatement(text);
      out.push({ text, lhs: parsed.lhs, callee: parsed.callee, args: parsed.args });
    } catch {
      // Broken-line isolation: retry per physical line so one corrupt line never poisons siblings.
      if (text.includes('\n')) {
        for (const line of text.split(/\r?\n/u)) {
          const trimmed = line.trim();
          if (!trimmed || trimmed.startsWith('//') || trimmed.startsWith('#')) continue;
          try {
            const parsed = parseOpenUIStatement(trimmed);
            out.push({ text: trimmed, lhs: parsed.lhs, callee: parsed.callee, args: parsed.args });
          } catch {
            // quarantine broken line
          }
        }
      }
    }
  }
  return out;
}

/**
 * Normalizes an OpenUI program whose `root` is any registered widget constructor into the
 * canonical `root = Surface(surfaceId, title, sources, widgets, gap?)` envelope.
 */
export function normalizeArbitraryRootOpenUIProgram(
  rawProgram: string,
  options: NormalizeArbitraryRootOptions = {},
): string {
  if (typeof rawProgram !== 'string' || !rawProgram.trim()) return rawProgram;
  const catalog = options.catalog ?? createRichSurfaceDefinitions();
  const lines = parseValidLines(rawProgram);
  if (lines.length === 0) return rawProgram;
  const existingRootSurface = lines.find((l) => l.lhs === 'root' && l.callee === 'Surface');
  if (existingRootSurface) return rawProgram;

  const rootWidget = lines.find((l) => l.lhs === 'root' && l.callee !== 'Surface');
  if (!rootWidget) return rawProgram;

  const usedVars = new Set(lines.map((l) => l.lhs));
  let rootVar = '__root_widget';
  while (usedVars.has(rootVar)) rootVar = `_${rootVar}`;

  const sourceVars = lines.filter((l) => l.callee === 'Source' || l.callee === 'Query').map((l) => l.lhs);
  const otherWidgetVars = lines
    .filter((l) => l !== rootWidget && l.lhs !== 'root' && !l.lhs.startsWith('$') && !NON_WIDGET_CALLEES.has(l.callee))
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

  const rewrittenRootWidget = replaceRootCallText(
    rootWidget.text,
    rootVar,
    firstArgIsId ? null : widgetId,
  );

  const rawFirstString = rootWidget.args.find((a, i) => typeof a === 'string' && (firstArgIsId ? i > 0 : i >= 0)) as string | undefined;
  const title = options.title?.trim() || rawFirstString?.trim() || 'Operational Surface';
  const surfaceId = options.surfaceId?.trim() || slug(title);

  const bodyStatements: string[] = [];
  for (const line of lines) {
    if (line === rootWidget || line.lhs === 'root') continue;
    bodyStatements.push(line.text);
  }
  bodyStatements.push(rewrittenRootWidget);

  const widgetsRefs = [rootVar, ...otherWidgetVars].map((v) => v);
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

/** Norm-leaning alias matching the Horizon-13 wave 3 contract name. */
export function parseOpenUIArbitraryProgram(
  rawProgram: string,
  parseOptions: ParseOpenUIArbitraryProgramOptions = {},
): StreamingOpenUISurfaceSnapshot {
  const catalog = parseOptions.catalog ?? createRichSurfaceDefinitions();
  const policy: SurfacePolicy = parseOptions.policy ?? { resources: {} };
  const normalized = normalizeArbitraryRootOpenUIProgram(rawProgram, {
    catalog,
    ...(parseOptions.surfaceId ? { surfaceId: parseOptions.surfaceId } : {}),
    ...(parseOptions.title ? { title: parseOptions.title } : {}),
    ...(parseOptions.gap ? { gap: parseOptions.gap } : {}),
  });
  const streamOptions: StreamingOpenUIOptions = {
    catalog,
    policy,
    ...(parseOptions.actionSlots ? { actionSlots: parseOptions.actionSlots } : {}),
    ...(parseOptions.emitTelemetry !== undefined ? { emitTelemetry: parseOptions.emitTelemetry } : {}),
  };
  return parseStreamingOpenUISurface(normalized, streamOptions, parseOptions.final ?? true);
}


export { expandOpenUIEachWidgetSubtrees } from './openui-each-expander.js';
