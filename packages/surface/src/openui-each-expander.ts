/**
 * Horizon-13 `h13-8`: AST-level `@Each(collection, "item", WidgetCtor(...))` widget subtree expansion.
 * Pure TypeScript, zero `eval`.
 */

import { createCompactOpenUISignatureManifest, type CompactWidgetSignature } from './openui-compact.js';
import { instantiateCompactWidgetNode } from './openui-streaming-node.js';
import { evaluateOpenUIComputed } from './openui-expressions.js';
import {
  evaluateOpenUIExpressionAst,
  parseOpenUIExpressionAst,
  setOpenUIExpressionComputedDelegate,
  type OpenUIExpressionEvalContext,
} from './openui-bool-ast.js';
import { createRichSurfaceDefinitions } from './rich-definitions.js';
import type { JsonObject, JsonValue, SurfaceCatalog, SurfaceSpec, SurfaceWidget } from './types.js';

let delegateBound = false;
function ensureComputedDelegate(): void {
  if (delegateBound) return;
  delegateBound = true;
  setOpenUIExpressionComputedDelegate((fn, args, ctx) =>
    evaluateOpenUIComputed(fn, args, ctx as unknown as Parameters<typeof evaluateOpenUIComputed>[2]),
  );
}

function splitTopLevel(text: string, delimiter: ',' | ':'): string[] {
  const out: string[] = [];
  let start = 0;
  let quote: '"' | "'" | null = null;
  let escape = false;
  let round = 0;
  let square = 0;
  let curly = 0;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text.charAt(i);
    if (quote) {
      if (escape) escape = false;
      else if (ch === '\\') escape = true;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") { quote = ch; continue; }
    if (ch === '(') round += 1;
    else if (ch === ')') round -= 1;
    else if (ch === '[') square += 1;
    else if (ch === ']') square -= 1;
    else if (ch === '{') curly += 1;
    else if (ch === '}') curly -= 1;
    else if (ch === delimiter && round === 0 && square === 0 && curly === 0) {
      out.push(text.slice(start, i).trim());
      start = i + 1;
    }
  }
  out.push(text.slice(start).trim());
  return out.filter((part, idx) => idx < out.length && part.length > 0);
}

function findCallEnd(text: string, openParenIdx: number): number {
  let depth = 0;
  let quote: '"' | "'" | null = null;
  let escape = false;
  for (let i = openParenIdx; i < text.length; i += 1) {
    const ch = text.charAt(i);
    if (quote) {
      if (escape) escape = false;
      else if (ch === '\\') escape = true;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '(') depth += 1;
    else if (ch === ')') { depth -= 1; if (depth === 0) return i; }
  }
  return -1;
}

interface EvalScope {
  readonly dataBySource: Readonly<Record<string, unknown>>;
  readonly params: Readonly<Record<string, JsonValue>>;
  readonly bindings: Readonly<Record<string, unknown>>;
}

const ACTION_TAG_RE = /^@(Set|Reset|Run|ToAssistant|OpenUrl)\s*\(/u;

function unwrapCollection(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;
  if (value && typeof value === 'object') {
    const rec = value as Record<string, unknown>;
    for (const key of ['items', 'rows', 'data', 'records', 'list', 'results']) {
      if (Array.isArray(rec[key])) return rec[key] as unknown[];
    }
  }
  return [value];
}

function evalScopedValue(rawText: string, scope: EvalScope): unknown {
  const text = rawText.trim();
  if (!text) return null;
  if (text === 'true') return true;
  if (text === 'false') return false;
  if (text === 'null') return null;
  if (text === 'undefined') return null;
  if ((text.startsWith('"') && text.endsWith('"')) || (text.startsWith("'") && text.endsWith("'"))) {
    try { return JSON.parse(text.startsWith("'") ? `"${text.slice(1, -1).replace(/"/gu, '\\"')}"` : text); } catch { return text.slice(1, -1); }
  }
  const actionMatch = ACTION_TAG_RE.exec(text);
  if (actionMatch?.[1]) {
    const openIdx = text.indexOf('(');
    const closeIdx = findCallEnd(text, openIdx);
    if (closeIdx === text.length - 1) {
      const inner = text.slice(openIdx + 1, closeIdx);
      const args = inner.trim() ? splitTopLevel(inner, ',').map((a) => evalScopedValue(a, scope)) : [];
      return { __openuiAction: true as const, action: `@${actionMatch[1]}`, args };
    }
  }
  if (text.startsWith('{') && text.endsWith('}')) {
    const inner = text.slice(1, -1).trim();
    if (!inner) return {};
    const obj: Record<string, unknown> = {};
    for (const entry of splitTopLevel(inner, ',')) {
      const colon = splitTopLevel(entry, ':');
      if (colon.length < 2) continue;
      const keyPart = colon[0] ?? '';
      const rawKey = keyPart.startsWith('"') || keyPart.startsWith("'") ? keyPart.slice(1, -1) : keyPart;
      if (rawKey === '__proto__' || rawKey === 'prototype' || rawKey === 'constructor') continue;
      const valueText = entry.slice(entry.indexOf(':') + 1).trim();
      obj[rawKey] = evalScopedValue(valueText, scope);
    }
    return obj;
  }
  if (text.startsWith('[') && text.endsWith(']')) {
    const inner = text.slice(1, -1).trim();
    if (!inner) return [];
    return splitTopLevel(inner, ',').map((item) => evalScopedValue(item, scope));
  }
  const data: Record<string, unknown> = {
    ...scope.dataBySource,
    ...scope.params,
    ...scope.bindings,
  };
  const evalContext: OpenUIExpressionEvalContext = {
    data,
    params: scope.params as NonNullable<OpenUIExpressionEvalContext['params']>,
  };
  try {
    const ast = parseOpenUIExpressionAst(text);
    const evaluated = evaluateOpenUIExpressionAst(ast, evalContext);
    if (typeof evaluated === 'string' && Object.hasOwn(data, evaluated)) return data[evaluated];
    return evaluated;
  } catch {
    if (/^[A-Za-z_][A-Za-z0-9_]*(?:\.[A-Za-z_][A-Za-z0-9_]*)*$/u.test(text)) {
      const parts = text.split('.');
      let cur: unknown = data;
      for (const part of parts) {
        if (cur && typeof cur === 'object' && Object.hasOwn(cur, part)) cur = (cur as Record<string, unknown>)[part];
        else return null;
      }
      return cur;
    }
    return null;
  }
}

function resolveCollection(argText: string, scope: EvalScope): unknown[] {
  const evaluated = evalScopedValue(argText, scope);
  if (Array.isArray(evaluated)) return evaluated;
  if (typeof evaluated === 'string') {
    if (Object.hasOwn(scope.dataBySource, evaluated)) return unwrapCollection(scope.dataBySource[evaluated]);
    if (Object.hasOwn(scope.params, evaluated)) return unwrapCollection(scope.params[evaluated]);
  }
  if (evaluated && typeof evaluated === 'object') return unwrapCollection(evaluated);
  const trimmed = argText.trim().replace(/^\$/, '');
  if (Object.hasOwn(scope.dataBySource, trimmed)) return unwrapCollection(scope.dataBySource[trimmed]);
  if (Object.hasOwn(scope.params, trimmed)) return unwrapCollection(scope.params[trimmed]);
  // Support dotted source path e.g. `orders.items`
  const parts = trimmed.split('.');
  if (parts.length > 1) {
    const rootVal = Object.hasOwn(scope.dataBySource, parts[0] ?? '') ? scope.dataBySource[parts[0] as string] : undefined;
    if (rootVal && typeof rootVal === 'object') {
      let cur: unknown = rootVal;
      for (const p of parts.slice(1)) {
        if (cur && typeof cur === 'object' && Object.hasOwn(cur, p)) cur = (cur as Record<string, unknown>)[p];
        else { cur = undefined; break; }
      }
      if (cur !== undefined) return unwrapCollection(cur);
    }
  }
  return [];
}

function instantiateExpandedWidget(
  callee: string,
  rawArgs: readonly string[],
  scope: EvalScope,
  index: number,
  catalog: SurfaceCatalog,
  knownSourceIds: ReadonlySet<string>,
): SurfaceWidget | null {
  const sig: CompactWidgetSignature | undefined = createCompactOpenUISignatureManifest(catalog).find((s) => s.openUiName === callee);
  const def = catalog.widgets.find((w) => w.type === (sig?.widgetType ?? ''));
  if (!sig || !def) return null;
  const evaluated = rawArgs.map((a) => evalScopedValue(a, scope));
  if (evaluated.length === 0) return null;
  const baseId = evaluated[0] !== null && evaluated[0] !== undefined && String(evaluated[0]).trim()
    ? String(evaluated[0]).trim().slice(0, 48)
    : callee.toLowerCase();
  const id = `${baseId}__each_${index}`;
  const rest = evaluated.slice(1);
  try {
    return instantiateCompactWidgetNode(sig, def, [id, ...rest], knownSourceIds);
  } catch {
    const props: Record<string, unknown> = {};
    sig.positionalProps.forEach((p, idx) => {
      if (idx < rest.length && rest[idx] !== undefined) props[p.name] = rest[idx];
    });
    return { id, type: def.type, props: props as JsonObject };
  }
}

function extractEachCallAt(source: string, startIdx: number): { readonly inner: string; readonly endIdx: number } | null {
  const openIdx = source.indexOf('(', startIdx);
  if (openIdx < 0) return null;
  const closeIdx = findCallEnd(source, openIdx);
  if (closeIdx < 0) return null;
  return { inner: source.slice(openIdx + 1, closeIdx), endIdx: closeIdx + 1 };
}

function expandEachText(
  sourceText: string,
  dataBySource: Readonly<Record<string, unknown>>,
  params: Readonly<Record<string, JsonValue>>,
  catalog: SurfaceCatalog,
  knownSourceIds: ReadonlySet<string>,
  inheritedBindings: Readonly<Record<string, unknown>> = {},
): SurfaceWidget[] {
  const expanded: SurfaceWidget[] = [];
  const eachRe = /@Each\s*\(/gu;
  let match: RegExpExecArray | null;
  while ((match = eachRe.exec(sourceText)) !== null) {
    const call = extractEachCallAt(sourceText, match.index);
    if (!call) continue;
    const parts = splitTopLevel(call.inner, ',');
    if (parts.length < 3) continue;
    const collectionArg = parts[0] ?? '';
    const itemVarRaw = parts[1] ?? '"item"';
    const itemVar = itemVarRaw.replace(/^["']|["']$/gu, '').trim() || 'item';
    const template = parts.slice(2).join(', ').trim();
    const scope: EvalScope = { dataBySource, params, bindings: inheritedBindings };
    const rows = resolveCollection(collectionArg, scope);
    const templateMatch = /^([A-Z][A-Za-z0-9]*)\s*\(([\s\S]*)\)$/u.exec(template);
    let expandedFromTemplate = false;
    if (templateMatch?.[1]) {
      const callee = templateMatch[1];
      const rawArgs = (templateMatch[2] ?? '').trim() ? splitTopLevel(templateMatch[2] ?? '', ',') : [];
      rows.forEach((row, idx) => {
        const rowRecord = row && typeof row === 'object' && !Array.isArray(row) ? row as Record<string, unknown> : { value: row };
        const scopedBindings = {
          ...inheritedBindings,
          [itemVar]: rowRecord,
          [`${itemVar}Index`]: idx,
          item: rowRecord,
          itemIndex: idx,
        };
        const widget = instantiateExpandedWidget(
          callee,
          rawArgs,
          { dataBySource, params, bindings: scopedBindings },
          idx,
          catalog,
          knownSourceIds,
        );
        if (widget) { expanded.push(widget); expandedFromTemplate = true; }
      });
    }
    if (!expandedFromTemplate) {
      // Nested @Each inside template or template without constructor still scans inner source.
      expanded.push(...expandEachText(template, dataBySource, params, catalog, knownSourceIds, inheritedBindings));
    }
    eachRe.lastIndex = call.endIdx;
  }
  return expanded;
}

function collectEachStrings(value: unknown, out: string[]): void {
  if (typeof value === 'string') {
    if (value.includes('@Each')) out.push(value);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectEachStrings(item, out);
    return;
  }
  if (value && typeof value === 'object') {
    for (const inner of Object.values(value as Record<string, unknown>)) collectEachStrings(inner, out);
  }
}

/**
 * Expands AST-level `@Each(collection, "item", WidgetCtor(...))` subtrees from either an OpenUI
 * program string or a `SurfaceSpec` into concrete scoped `SurfaceWidget[]` instances whose ids
 * follow `${id}__each_${idx}`. Supports scoped `item.*` / `itemIndex` refs inside props and
 * `@Run` / `@Set` / `@ToAssistant` action arguments.
 */
export function expandOpenUIEachWidgetSubtrees(
  programOrSpec: string | SurfaceSpec,
  dataBySource: Readonly<Record<string, unknown>> = {},
  params: Readonly<Record<string, JsonValue>> = {},
  options: { readonly catalog?: SurfaceCatalog } = {},
): SurfaceWidget[] {
  ensureComputedDelegate();
  const catalog = options.catalog ?? createRichSurfaceDefinitions();
  const knownSourceIds = new Set<string>([
    ...Object.keys(dataBySource),
    ...(typeof programOrSpec === 'string' ? [] : programOrSpec.dataSources.map((s) => s.id)),
  ]);
  const sources: string[] = [];
  if (typeof programOrSpec === 'string') {
    sources.push(programOrSpec);
  } else {
    for (const widget of programOrSpec.widgets) {
      collectEachStrings(widget.props, sources);
      if (Object.hasOwn(dataBySource, widget.binding?.sourceId ?? '')) {
        knownSourceIds.add(widget.binding?.sourceId ?? '');
      }
    }
  }
  const expanded: SurfaceWidget[] = [];
  for (const source of sources) {
    expanded.push(...expandEachText(source, dataBySource, params, catalog, knownSourceIds));
  }
  return expanded;
}
