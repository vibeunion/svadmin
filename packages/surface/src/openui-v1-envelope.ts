/**
 * OpenUI 1.0 Streaming-Safe Message Persistence Envelope (`]]>openui:content` / `]]>openui:context` / `]]>openui:end`),
 * Immutable `extendSurfaceCatalog` with Container Slot Injection, and Static `spec.json` Prompt Compiler
 * (`@svadmin/surface` — Horizon-11 `h11-4`).
 */


import {
  DEFAULT_OPENUI_COMPONENT_GROUPS,
  type OpenUIComponentGroupSpec,
} from './openui-catalog-router.js';
import { createCompactOpenUISignatureManifest, type CompactWidgetSignature } from './openui-compact.js';
import { normalizeSurfaceStateForSerialization } from './openui-multiturn.js';
import { compileDeduplicatedOpenUISystemPrompt } from './openui-prompt-types.js';
import type { SurfaceParamValues } from './reactive-params.js';
import type {
  JsonObject,
  JsonPrimitive,
  SurfaceCatalog,
  SurfacePolicy,
  SurfaceWidgetDefinition,
} from './types.js';

export const OPENUI_MARKER_CONTENT = ']]>openui:content';
export const OPENUI_MARKER_CONTEXT = ']]>openui:context';
export const OPENUI_MARKER_LEGACY_STATE = ']]>openui:state';
export const OPENUI_MARKER_END = ']]>openui:end';

const MARKER_PREFIX_CANDIDATES = [
  OPENUI_MARKER_CONTENT,
  OPENUI_MARKER_CONTEXT,
  OPENUI_MARKER_LEGACY_STATE,
  OPENUI_MARKER_END,
] as const;

export interface OpenUIV1PersistedContext {
  readonly surfaceId?: string;
  readonly params?: Readonly<Record<string, JsonPrimitive>>;
  readonly formDrafts?: Readonly<Record<string, JsonObject>>;
  readonly dirtyBindings?: readonly string[];
  readonly revision?: number;
}

export interface BuildOpenUIV1MessageOptions {
  readonly content: string;
  readonly dsl?: string;
  readonly context?: OpenUIV1PersistedContext;
}

export interface ParseOpenUIV1MessageOptions {
  /** When true, holds back trailing incomplete `]]>` / `]]>openui:...` marker prefixes until newline. */
  readonly streaming?: boolean;
}

export interface ParsedOpenUIV1Message {
  /** Clean assistant text/Markdown stripped of all `]]>openui:*` metadata envelopes. */
  readonly content: string;
  /** Extracted OpenUI DSL program (from `]]>openui:content` block or embedded ```openui fence). */
  readonly dsl: string | null;
  /** Extracted interactive UI context (`params`, `formDrafts`, `dirtyBindings`, `revision`). */
  readonly context: OpenUIV1PersistedContext | null;
  /** Ready-to-pass `$var` initial state hydrated from `context.params`. */
  readonly initialState: SurfaceParamValues;
  /** True when a trailing partial marker prefix or unclosed envelope was held back mid-stream. */
  readonly heldBackPartialMarker: boolean;
}

function isTrailingPartialOpenUIMarker(line: string): boolean {
  const trimmed = line.trimStart();
  if (!trimmed.startsWith(']')) return false;
  return MARKER_PREFIX_CANDIDATES.some(
    (candidate) =>
      (trimmed.length < candidate.length && candidate.startsWith(trimmed)) ||
      trimmed.startsWith(']]>openui:'),
  );
}

function extractEmbeddedFenceDsl(markdown: string): string | null {
  const closedRe = /```(?:openui(?:-lang)?|surface(?:-dsl)?)\r?\n([\s\S]*?)```/gu;
  let last: string | null = null;
  let m: RegExpExecArray | null;
  while ((m = closedRe.exec(markdown)) !== null) {
    if (m[1]?.trim()) last = m[1].trim();
  }
  if (last) return last;
  const unclosed = /```(?:openui(?:-lang)?|surface(?:-dsl)?)\r?\n([\s\S]*)$/u.exec(markdown);
  return unclosed?.[1]?.trim() ? unclosed[1].trim() : null;
}

function sanitizePersistedParams(raw: unknown): Record<string, JsonPrimitive> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const normalized = normalizeSurfaceStateForSerialization(raw as Readonly<Record<string, unknown>>);
  const out: Record<string, JsonPrimitive> = {};
  for (const [k, v] of Object.entries(normalized)) {
    if (v === null || typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
      out[k] = v;
    }
  }
  return out;
}

/**
 * Wraps assistant text, optional OpenUI DSL, and interactive `$var` / form state into a single
 * OpenUI 1.0 storage string using `]]>openui:content`, `]]>openui:context`, and `]]>openui:end`.
 */
export function buildOpenUIV1Message(options: BuildOpenUIV1MessageOptions): string {
  const stripped = parseOpenUIV1Message(options.content).content;
  const blocks: string[] = [];
  if (stripped) blocks.push(stripped);

  if (options.dsl && options.dsl.trim()) {
    blocks.push(OPENUI_MARKER_CONTENT);
    blocks.push(options.dsl.trim());
  }

  if (options.context) {
    const cleanParams = options.context.params ? sanitizePersistedParams(options.context.params) : undefined;
    const cleanDrafts = options.context.formDrafts
      ? (JSON.parse(JSON.stringify(options.context.formDrafts)) as Record<string, JsonObject>)
      : undefined;
    const payload: Record<string, unknown> = {};
    if (options.context.surfaceId) payload['surfaceId'] = options.context.surfaceId;
    if (cleanParams && Object.keys(cleanParams).length > 0) payload['params'] = cleanParams;
    if (cleanDrafts && Object.keys(cleanDrafts).length > 0) payload['formDrafts'] = cleanDrafts;
    if (options.context.dirtyBindings && options.context.dirtyBindings.length > 0) {
      payload['dirtyBindings'] = [...options.context.dirtyBindings];
    }
    if (typeof options.context.revision === 'number') payload['revision'] = options.context.revision;

    blocks.push(OPENUI_MARKER_CONTEXT);
    blocks.push(JSON.stringify(payload));
  }

  if ((options.dsl && options.dsl.trim()) || options.context) {
    blocks.push(OPENUI_MARKER_END);
  }

  return blocks.join('\n');
}

/**
 * Streaming-safe OpenUI 1.0 message parser (`parseMessage(text, { streaming })` parity):
 * - Holds back incomplete trailing `]]>` / `]]>openui:...` marker lines while `streaming: true`;
 * - Extracts `dsl`, `context`, and `initialState` for reload hydration;
 * - Backward-compatible with legacy `]]>openui:state` blocks.
 */
export function parseOpenUIV1Message(
  rawText: string,
  options?: ParseOpenUIV1MessageOptions,
): ParsedOpenUIV1Message {
  const isStreaming = options?.streaming === true;
  if (!rawText) {
    return { content: '', dsl: null, context: null, initialState: {}, heldBackPartialMarker: false };
  }

  let working = rawText;
  let heldBackPartialMarker = false;

  if (isStreaming) {
    const lastNewline = working.lastIndexOf('\n');
    const tailLine = lastNewline >= 0 ? working.slice(lastNewline + 1) : working;
    if (isTrailingPartialOpenUIMarker(tailLine)) {
      heldBackPartialMarker = true;
      working = lastNewline >= 0 ? working.slice(0, lastNewline) : '';
    }
  }

  // Locate earliest OpenUI envelope marker
  const markerPositions = [
    working.indexOf(OPENUI_MARKER_CONTENT),
    working.indexOf(OPENUI_MARKER_CONTEXT),
    working.indexOf(OPENUI_MARKER_LEGACY_STATE),
  ].filter((idx) => idx >= 0);

  if (markerPositions.length === 0) {
    return {
      content: working,
      dsl: extractEmbeddedFenceDsl(working),
      context: null,
      initialState: {},
      heldBackPartialMarker,
    };
  }

  const firstMarkerIdx = Math.min(...markerPositions);
  const proseBefore = working.slice(0, firstMarkerIdx).replace(/\r?\n$/u, '');
  const endIdx = working.indexOf(OPENUI_MARKER_END, firstMarkerIdx);

  if (endIdx < 0) {
    // Envelope is still streaming; extract any partial `]]>openui:content` body if present, hold back incomplete context JSON
    const contentIdx = working.indexOf(OPENUI_MARKER_CONTENT, firstMarkerIdx);
    let partialDsl: string | null = null;
    if (contentIdx >= 0) {
      const afterContent = working.slice(contentIdx + OPENUI_MARKER_CONTENT.length).replace(/^[^\n]*\r?\n?/u, '');
      const ctxStop = afterContent.indexOf(OPENUI_MARKER_CONTEXT);
      partialDsl = (ctxStop >= 0 ? afterContent.slice(0, ctxStop) : afterContent).trim() || null;
    }
    return {
      content: proseBefore,
      dsl: partialDsl ?? extractEmbeddedFenceDsl(proseBefore),
      context: null,
      initialState: {},
      heldBackPartialMarker: true,
    };
  }

  const envelopeSlice = working.slice(firstMarkerIdx, endIdx);
  const proseAfter = working.slice(endIdx + OPENUI_MARKER_END.length).replace(/^\r?\n/u, '');
  const cleanContent = proseAfter ? `${proseBefore}\n${proseAfter}`.trim() : proseBefore;

  let extractedDsl: string | null = null;
  let extractedContext: OpenUIV1PersistedContext | null = null;

  const contentPos = envelopeSlice.indexOf(OPENUI_MARKER_CONTENT);
  const contextPos = envelopeSlice.indexOf(OPENUI_MARKER_CONTEXT);
  const legacyPos = envelopeSlice.indexOf(OPENUI_MARKER_LEGACY_STATE);

  if (contentPos >= 0) {
    const lineBreak = envelopeSlice.indexOf('\n', contentPos);
    if (lineBreak >= 0) {
      const stopAt = contextPos > lineBreak ? contextPos : legacyPos > lineBreak ? legacyPos : envelopeSlice.length;
      const body = envelopeSlice.slice(lineBreak + 1, stopAt).trim();
      if (body) extractedDsl = body;
    }
  }

  const activeCtxMarkerPos = contextPos >= 0 ? contextPos : legacyPos;
  if (activeCtxMarkerPos >= 0) {
    const lineBreak = envelopeSlice.indexOf('\n', activeCtxMarkerPos);
    if (lineBreak >= 0) {
      const jsonRaw = envelopeSlice.slice(lineBreak + 1).trim();
      try {
        const parsed = JSON.parse(jsonRaw) as Record<string, unknown>;
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          const paramsSource = parsed['params'] ?? parsed['paramValues'];
          const cleanParams = sanitizePersistedParams(paramsSource);
          if (!extractedDsl && typeof parsed['program'] === 'string' && parsed['program'].trim()) {
            extractedDsl = parsed['program'].trim();
          }
          extractedContext = {
            ...(typeof parsed['surfaceId'] === 'string' ? { surfaceId: parsed['surfaceId'] } : {}),
            ...(Object.keys(cleanParams).length > 0 ? { params: cleanParams } : {}),
            ...(parsed['formDrafts'] && typeof parsed['formDrafts'] === 'object' && !Array.isArray(parsed['formDrafts'])
              ? { formDrafts: parsed['formDrafts'] as Readonly<Record<string, JsonObject>> }
              : {}),
            ...(Array.isArray(parsed['dirtyBindings'])
              ? { dirtyBindings: parsed['dirtyBindings'].filter((v): v is string => typeof v === 'string') }
              : {}),
            ...(typeof parsed['revision'] === 'number' ? { revision: parsed['revision'] } : {}),
          };
        }
      } catch {
        // Malformed context JSON ignored fail-safe
      }
    }
  }

  return {
    content: cleanContent,
    dsl: extractedDsl ?? extractEmbeddedFenceDsl(cleanContent),
    context: extractedContext,
    initialState: extractedContext?.params ? { ...extractedContext.params } : {},
    heldBackPartialMarker,
  };
}

/**
 * Strips all `]]>openui:*` persistence markers before sending stored conversation history back to an LLM,
 * ensuring models never echo internal `]]>openui:` lines while preserving the latest active `$var` context.
 */
export function stripOpenUIV1MessagesForLLM<
  TMessage extends { readonly role: 'system' | 'user' | 'assistant'; readonly content: string },
>(
  messages: readonly TMessage[],
  options?: { readonly injectActiveStateNote?: boolean },
): Array<{ readonly role: TMessage['role']; readonly content: string }> {
  let latestCtx: OpenUIV1PersistedContext | null = null;
  const cleaned = messages.map((msg) => {
    if (msg.role !== 'assistant') return { role: msg.role, content: msg.content };
    const parsed = parseOpenUIV1Message(msg.content);
    if (parsed.context) latestCtx = parsed.context;
    const body =
      parsed.dsl && !parsed.content.includes('```')
        ? `${parsed.content}${parsed.content ? '\n' : ''}\`\`\`openui\n${parsed.dsl}\n\`\`\``
        : parsed.content;
    return { role: msg.role, content: body };
  });

  const resolvedCtx = latestCtx as OpenUIV1PersistedContext | null;
  if (options?.injectActiveStateNote !== false && resolvedCtx?.params && Object.keys(resolvedCtx.params).length > 0) {
    for (let i = cleaned.length - 1; i >= 0; i -= 1) {
      const turn = cleaned[i];
      if (turn?.role === 'user') {
        const kv = Object.entries(resolvedCtx.params)
          .map(([k, v]) => `$${k}=${JSON.stringify(v)}`)
          .join(', ');
        const tag = resolvedCtx.surfaceId ? ` (${resolvedCtx.surfaceId})` : '';
        cleaned[i] = {
          role: 'user',
          content: `[Active UI State${tag}: ${kv}]\n${turn.content}`,
        };
        break;
      }
    }
  }

  return cleaned;
}

// ─── Immutable `extendSurfaceCatalog` with Slot Union Injection ─────────────

export interface ExtendSurfaceCatalogOptions<
  TWidget extends SurfaceWidgetDefinition = SurfaceWidgetDefinition,
> {
  readonly version?: string;
  readonly add?: readonly TWidget[];
  readonly override?: readonly TWidget[];
  readonly remove?: readonly string[];
  /**
   * Injects newly added widget types into parent container union slots
   * (e.g., `{ 'stack-container.widgetIds': ['custom-kpi'], 'tabs-container.tabs': ['custom-kpi'] }`).
   */
  readonly slots?: Readonly<Record<string, readonly string[]>>;
}

export type ExtendedSurfaceCatalog<TCatalog extends SurfaceCatalog> = Omit<TCatalog, 'widgets'> & {
  readonly widgets: readonly TCatalog['widgets'][number][];
  readonly slotAllowedWidgetTypes: Readonly<Record<string, readonly string[]>>;
};

/**
 * Derives a new immutable `SurfaceCatalog` / `SurfaceRenderCatalog` without mutating `baseCatalog`
 * (`library.extend({ components: { add, override, remove }, slots })` parity).
 */
export function extendSurfaceCatalog<
  TCatalog extends SurfaceCatalog,
  TWidget extends TCatalog['widgets'][number] = TCatalog['widgets'][number],
>(
  baseCatalog: TCatalog,
  options: ExtendSurfaceCatalogOptions<TWidget>,
): ExtendedSurfaceCatalog<TCatalog> {
  const removeSet = new Set(options.remove ?? []);
  const overrideMap = new Map<string, TWidget>((options.override ?? []).map((w) => [w.type, w]));
  const baseTypes = new Set(baseCatalog.widgets.map((w) => w.type));

  for (const ovType of overrideMap.keys()) {
    if (!baseTypes.has(ovType)) {
      throw new Error(`Cannot override unknown widget type "${ovType}" not present in base catalog`);
    }
  }

  const kept: TWidget[] = [];
  for (const w of baseCatalog.widgets as readonly TWidget[]) {
    if (removeSet.has(w.type)) continue;
    const overridden = overrideMap.get(w.type);
    kept.push(overridden ?? w);
  }

  const activeTypes = new Set(kept.map((w) => w.type));
  for (const added of options.add ?? []) {
    if (activeTypes.has(added.type)) {
      throw new Error(`Widget type "${added.type}" already exists in catalog; use override instead of add`);
    }
    activeTypes.add(added.type);
    kept.push(added);
  }

  const priorSlots =
    'slotAllowedWidgetTypes' in baseCatalog &&
    baseCatalog.slotAllowedWidgetTypes &&
    typeof baseCatalog.slotAllowedWidgetTypes === 'object'
      ? (baseCatalog.slotAllowedWidgetTypes as Readonly<Record<string, readonly string[]>>)
      : {};
  const nextSlots: Record<string, readonly string[]> = {};

  for (const [slotKey, list] of Object.entries(priorSlots)) {
    nextSlots[slotKey] = list.filter((t) => activeTypes.has(t));
  }
  for (const [slotKey, injected] of Object.entries(options.slots ?? {})) {
    const [containerType] = slotKey.split('.');
    if (!containerType || !activeTypes.has(containerType)) {
      throw new Error(`Slot target "${slotKey}" references unknown container widget "${containerType ?? ''}"`);
    }
    for (const childType of injected) {
      if (!activeTypes.has(childType)) {
        throw new Error(`Slot "${slotKey}" injects unregistered widget type "${childType}"`);
      }
    }
    const merged = new Set([...(nextSlots[slotKey] ?? []), ...injected]);
    nextSlots[slotKey] = [...merged];
  }

  return Object.freeze({
    ...baseCatalog,
    version: options.version ?? baseCatalog.version,
    widgets: Object.freeze(kept),
    slotAllowedWidgetTypes: Object.freeze(nextSlots),
  }) as ExtendedSurfaceCatalog<TCatalog>;
}

// ─── Static `spec.json` Export & Backend Prompt Hydrator ────────────────────

export interface OpenUIStaticSpecDocument {
  readonly specVersion: 'openui-spec/v1';
  readonly catalogVersion: string;
  readonly root: 'Surface';
  readonly signatures: readonly CompactWidgetSignature[];
  readonly componentGroups: readonly OpenUIComponentGroupSpec[];
  readonly slotAllowedWidgetTypes: Readonly<Record<string, readonly string[]>>;
  readonly jsonSchemaDefs: Readonly<Record<string, JsonObject>>;
  readonly staticSystemPromptPrefix: string;
}

export function exportOpenUISpecJson(
  catalog: SurfaceCatalog,
  options?: {
    readonly componentGroups?: readonly OpenUIComponentGroupSpec[];
    readonly policy?: SurfacePolicy;
  },
): OpenUIStaticSpecDocument {
  const signatures = createCompactOpenUISignatureManifest(catalog);
  const deduplicated = compileDeduplicatedOpenUISystemPrompt({
    catalog,
    ...(options?.policy ? { policy: options.policy } : {}),
  });
  const defs: Record<string, JsonObject> = {};
  for (const w of catalog.widgets) {
    defs[w.type] = JSON.parse(JSON.stringify(w.propsSchema)) as JsonObject;
  }
  const slotMap =
    'slotAllowedWidgetTypes' in catalog &&
    catalog.slotAllowedWidgetTypes &&
    typeof catalog.slotAllowedWidgetTypes === 'object'
      ? (catalog.slotAllowedWidgetTypes as Readonly<Record<string, readonly string[]>>)
      : {};

  return {
    specVersion: 'openui-spec/v1',
    catalogVersion: catalog.version,
    root: 'Surface',
    signatures,
    componentGroups: options?.componentGroups ?? DEFAULT_OPENUI_COMPONENT_GROUPS,
    slotAllowedWidgetTypes: slotMap,
    jsonSchemaDefs: defs,
    staticSystemPromptPrefix: deduplicated.systemPrompt,
  };
}

export interface CompilePromptFromStaticSpecOptions {
  readonly tools?: ReadonlyArray<{ readonly name: string; readonly description?: string }>;
  readonly editMode?: boolean;
  readonly inlineMode?: boolean;
  readonly additionalRules?: readonly string[];
}

/**
 * Compiles a dynamic backend system prompt purely from a pre-exported `spec.json` document
 * without requiring Svelte or widget definitions at runtime (`generateSystemPrompt(spec, opts)` parity).
 */
export function compileSystemPromptFromSpecJson(
  spec: OpenUIStaticSpecDocument,
  options?: CompilePromptFromStaticSpecOptions,
): string {
  const sections: string[] = [spec.staticSystemPromptPrefix];

  const slotEntries = Object.entries(spec.slotAllowedWidgetTypes);
  if (slotEntries.length > 0) {
    sections.push(
      '### Container Slot Union Extensions',
      ...slotEntries.map(([slot, types]) => `- ${slot}: ${types.join(' | ')}`),
    );
  }

  if (options?.tools && options.tools.length > 0) {
    sections.push(
      '### Tools (`Query` / `Mutation`)',
      ...options.tools.map((t) => `- \`${t.name}\`${t.description ? `: ${t.description}` : ''}`),
    );
  }
  if (options?.editMode) {
    sections.push(
      '### Incremental Edit Mode',
      '- Output ONLY modified or newly added `lhs = Callee(...)` statements (or `#delete lhs`). Unchanged statements in the active surface are preserved automatically.',
    );
  }
  if (options?.inlineMode) {
    sections.push(
      '### Inline Fence Mode',
      '- Wrap OpenUI Lang statements inside a ```openui fenced block inline within your response.',
    );
  }
  if (options?.additionalRules && options.additionalRules.length > 0) {
    sections.push('### Additional Rules', ...options.additionalRules.map((r) => `- ${r}`));
  }

  return sections.join('\n\n');
}
