import {
  DEFAULT_OPENUI_COMPONENT_GROUPS,
  type OpenUIComponentGroupSpec,
} from './openui-catalog-router.js';
import { createCompactOpenUISignatureManifest, type CompactWidgetSignature } from './openui-compact.js';
import type { CustomOpenUIFunctionSpec } from './openui-lang-v1.js';
import { normalizeSurfaceStateForSerialization } from './openui-multiturn.js';
import { compileDeduplicatedOpenUISystemPrompt } from './openui-prompt-types.js';
import type { SurfaceParamValues } from './reactive-params.js';
import type {
  JsonObject,
  JsonPrimitive,
  JsonValue,
  SurfaceCatalog,
  SurfacePolicy,
  SurfaceWidgetDefinition,
} from './types.js';
export const OPENUI_MARKER_CONTENT = ']]>openui:content';
export const OPENUI_MARKER_CONTEXT = ']]>openui:context';
export const OPENUI_MARKER_LEGACY_STATE = ']]>openui:state';
export const OPENUI_MARKER_END = ']]>openui:end';
const ENVELOPE_SECTION_HEADER_RE = /\]\]>openui:([a-z0-9_-]+)(?:\?([^\r\n\s]*))?/giu;
export interface OpenUIV1LibraryHeader {
  readonly raw: string;
  readonly id: string;
  readonly version: string | null;
}
export interface OpenUIV1PersistedDiagnostic {
  readonly code: string;
  readonly message: string;
  readonly statementId?: string;
  readonly hint?: string;
}
export interface OpenUIV1PersistedContext {
  readonly surfaceId?: string;
  readonly params?: Readonly<Record<string, JsonPrimitive>>;
  readonly formDrafts?: Readonly<Record<string, JsonObject>>;
  readonly dirtyBindings?: readonly string[];
  readonly revision?: number;
  readonly diagnostics?: readonly OpenUIV1PersistedDiagnostic[];
  /** Horizon-13 live context fields (serialized/restored by openui-context-hydration). */
  readonly formValues?: Readonly<Record<string, import('./types.js').JsonValue>>;
  readonly stateParams?: Readonly<Record<string, JsonPrimitive>>;
  readonly dirtyFields?: readonly string[];
}
export interface BuildOpenUIV1MessageOptions {
  readonly content: string;
  readonly dsl?: string;
  readonly context?: OpenUIV1PersistedContext;
  readonly library?: string | { readonly id: string; readonly version?: string };
}
export interface ParseOpenUIV1MessageOptions {
  readonly streaming?: boolean;
}
export interface ParsedOpenUIV1Message {
  readonly content: string;
  readonly dsl: string | null;
  readonly library: OpenUIV1LibraryHeader | null;
  readonly context: OpenUIV1PersistedContext | null;
  readonly initialState: SurfaceParamValues;
  readonly heldBackPartialMarker: boolean;
}
const GENERIC_MARKER_PREFIX = ']]>openui:';
function hasTrailingPartialOpenUIMarker(tailLine: string): { partial: boolean; cutOffsetInLine: number } {
  for (let i = Math.max(0, tailLine.length - 64); i < tailLine.length; i += 1) {
    if (tailLine[i] !== ']') continue;
    const suffix = tailLine.slice(i);
    if (
      (suffix.length < GENERIC_MARKER_PREFIX.length && GENERIC_MARKER_PREFIX.startsWith(suffix)) ||
      (suffix.startsWith(GENERIC_MARKER_PREFIX) && !/\s/u.test(suffix))
    ) {
      return { partial: true, cutOffsetInLine: i };
    }
  }
  return { partial: false, cutOffsetInLine: -1 };
}
function parseLibraryQueryParam(queryString: string | undefined): OpenUIV1LibraryHeader | null {
  if (!queryString) return null;
  try {
    const params = new URLSearchParams(queryString);
    const raw = params.get('library')?.trim();
    if (!raw) return null;
    const atIdx = raw.lastIndexOf('@');
    if (atIdx > 0) {
      return {
        raw,
        id: raw.slice(0, atIdx),
        version: raw.slice(atIdx + 1) || null,
      };
    }
    return { raw, id: raw, version: null };
  } catch {
    return null;
  }
}
function formatContentHeader(library: BuildOpenUIV1MessageOptions['library']): string {
  if (!library) return OPENUI_MARKER_CONTENT;
  const spec =
    typeof library === 'string'
      ? library.trim()
      : `${library.id.trim()}${library.version ? `@${library.version.trim()}` : ''}`;
  if (!spec) return OPENUI_MARKER_CONTENT;
  return `${OPENUI_MARKER_CONTENT}?library=${encodeURIComponent(spec)}`;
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
function sanitizePersistedDiagnostics(raw: unknown): OpenUIV1PersistedDiagnostic[] {
  if (!Array.isArray(raw)) return [];
  const out: OpenUIV1PersistedDiagnostic[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const rec = item as Record<string, unknown>;
    if (typeof rec['code'] !== 'string' || typeof rec['message'] !== 'string') continue;
    out.push({
      code: rec['code'],
      message: rec['message'],
      ...(typeof rec['statementId'] === 'string' ? { statementId: rec['statementId'] } : {}),
      ...(typeof rec['hint'] === 'string' ? { hint: rec['hint'] } : {}),
    });
  }
  return out;
}
export function buildOpenUIV1Message(options: BuildOpenUIV1MessageOptions): string {
  const stripped = parseOpenUIV1Message(options.content).content;
  const blocks: string[] = [];
  if (stripped) blocks.push(stripped);
  if (options.dsl && options.dsl.trim()) {
    blocks.push(formatContentHeader(options.library));
    blocks.push(options.dsl.trim());
  }
  if (options.context) {
    const cleanParams = options.context.params ? sanitizePersistedParams(options.context.params) : undefined;
    const cleanDrafts = options.context.formDrafts
      ? (JSON.parse(JSON.stringify(options.context.formDrafts)) as Record<string, JsonObject>)
      : undefined;
    const cleanDiags = options.context.diagnostics
      ? sanitizePersistedDiagnostics(options.context.diagnostics)
      : undefined;
    const payload: Record<string, unknown> = {};
    if (options.context.surfaceId) payload['surfaceId'] = options.context.surfaceId;
    if (cleanParams && Object.keys(cleanParams).length > 0) payload['params'] = cleanParams;
    if (cleanDrafts && Object.keys(cleanDrafts).length > 0) payload['formDrafts'] = cleanDrafts;
    if (options.context.dirtyBindings && options.context.dirtyBindings.length > 0) {
      payload['dirtyBindings'] = [...options.context.dirtyBindings];
    }
    if (typeof options.context.revision === 'number') payload['revision'] = options.context.revision;
    if (cleanDiags && cleanDiags.length > 0) payload['diagnostics'] = cleanDiags;
    if (options.context.formValues && typeof options.context.formValues === 'object') {
      payload['formValues'] = JSON.parse(JSON.stringify(options.context.formValues)) as unknown;
    }
    if (options.context.stateParams) {
      const cleanState = sanitizePersistedParams(options.context.stateParams);
      if (Object.keys(cleanState).length > 0) payload['stateParams'] = cleanState;
    }
    if (options.context.dirtyFields && options.context.dirtyFields.length > 0) {
      payload['dirtyFields'] = options.context.dirtyFields.filter((v): v is string => typeof v === 'string');
    }
    blocks.push(OPENUI_MARKER_CONTEXT);
    blocks.push(JSON.stringify(payload));
  }
  if ((options.dsl && options.dsl.trim()) || options.context) {
    blocks.push(OPENUI_MARKER_END);
  }
  return blocks.join('\n');
}
interface EnvelopeSectionSlice {
  readonly kind: string;
  readonly query: string | undefined;
  readonly body: string;
}
function splitEnvelopeSections(envelopeSlice: string): readonly EnvelopeSectionSlice[] {
  ENVELOPE_SECTION_HEADER_RE.lastIndex = 0;
  const headers: Array<{ kind: string; query: string | undefined; start: number; headerEnd: number }> = [];
  let match: RegExpExecArray | null;
  while ((match = ENVELOPE_SECTION_HEADER_RE.exec(envelopeSlice)) !== null) {
    const kind = (match[1] ?? '').toLowerCase();
    if (kind === 'end') break;
    headers.push({
      kind,
      query: match[2],
      start: match.index,
      headerEnd: match.index + match[0].length,
    });
  }
  const sections: EnvelopeSectionSlice[] = [];
  for (let i = 0; i < headers.length; i += 1) {
    const cur = headers[i];
    if (!cur) continue;
    const nextHeader = headers[i + 1];
    const nextStart = nextHeader ? nextHeader.start : envelopeSlice.length;
    const rawBody = envelopeSlice.slice(cur.headerEnd, nextStart).replace(/^[ \t]*\r?\n?/u, '').trim();
    sections.push({ kind: cur.kind, query: cur.query, body: rawBody });
  }
  return sections;
}
export function parseOpenUIV1Message(
  rawText: string,
  options?: ParseOpenUIV1MessageOptions,
): ParsedOpenUIV1Message {
  const isStreaming = options?.streaming === true;
  if (!rawText) {
    return {
      content: '',
      dsl: null,
      library: null,
      context: null,
      initialState: {},
      heldBackPartialMarker: false,
    };
  }
  let working = rawText;
  let heldBackPartialMarker = false;
  if (isStreaming) {
    const lastNewline = working.lastIndexOf('\n');
    const lineStart = lastNewline >= 0 ? lastNewline + 1 : 0;
    const tailLine = working.slice(lineStart);
    const partialCheck = hasTrailingPartialOpenUIMarker(tailLine);
    if (partialCheck.partial) {
      heldBackPartialMarker = true;
      const cutAt = lineStart + partialCheck.cutOffsetInLine;
      working = working.slice(0, cutAt).replace(/\r?\n$/u, '');
    }
  }
  ENVELOPE_SECTION_HEADER_RE.lastIndex = 0;
  const firstHeader = ENVELOPE_SECTION_HEADER_RE.exec(working);
  if (!firstHeader || (firstHeader[1] ?? '').toLowerCase() === 'end') {
    return {
      content: working,
      dsl: extractEmbeddedFenceDsl(working),
      library: null,
      context: null,
      initialState: {},
      heldBackPartialMarker,
    };
  }
  const firstMarkerIdx = firstHeader.index;
  const proseBefore = working.slice(0, firstMarkerIdx).replace(/\r?\n$/u, '');
  const endIdx = working.indexOf(OPENUI_MARKER_END, firstMarkerIdx);
  if (endIdx < 0) {
    const streamingSections = splitEnvelopeSections(working.slice(firstMarkerIdx));
    let partialDsl: string | null = null;
    let partialLibrary: OpenUIV1LibraryHeader | null = null;
    for (const sec of streamingSections) {
      if (sec.kind === 'content') {
        if (sec.query) partialLibrary = parseLibraryQueryParam(sec.query) ?? partialLibrary;
        if (sec.body) partialDsl = sec.body;
      }
    }
    return {
      content: proseBefore,
      dsl: partialDsl ?? extractEmbeddedFenceDsl(proseBefore),
      library: partialLibrary,
      context: null,
      initialState: {},
      heldBackPartialMarker: true,
    };
  }
  const envelopeSlice = working.slice(firstMarkerIdx, endIdx);
  const proseAfter = working.slice(endIdx + OPENUI_MARKER_END.length).replace(/^\r?\n/u, '');
  const cleanContent = proseAfter ? `${proseBefore}${proseBefore ? '\n' : ''}${proseAfter}`.trim() : proseBefore;
  let extractedDsl: string | null = null;
  let extractedLibrary: OpenUIV1LibraryHeader | null = null;
  let extractedContext: OpenUIV1PersistedContext | null = null;
  const sections = splitEnvelopeSections(envelopeSlice);
  for (const sec of sections) {
    if (sec.kind === 'content') {
      const lib = parseLibraryQueryParam(sec.query);
      if (lib) extractedLibrary = lib;
      if (sec.body) extractedDsl = sec.body;
    } else if (sec.kind === 'context' || sec.kind === 'state') {
      if (!sec.body) continue;
      try {
        const parsed = JSON.parse(sec.body) as Record<string, unknown>;
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          const paramsSource = parsed['params'] ?? parsed['stateParams'] ?? parsed['paramValues'];
          const cleanParams = sanitizePersistedParams(paramsSource);
          const cleanDiags = sanitizePersistedDiagnostics(parsed['diagnostics'] ?? parsed['errors']);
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
            ...(cleanDiags.length > 0 ? { diagnostics: cleanDiags } : {}),
            ...(parsed['formValues'] && typeof parsed['formValues'] === 'object' && !Array.isArray(parsed['formValues'])
              ? { formValues: parsed['formValues'] as Readonly<Record<string, JsonValue>> }
              : {}),
            ...(parsed['stateParams'] && typeof parsed['stateParams'] === 'object' && !Array.isArray(parsed['stateParams'])
              ? { stateParams: sanitizePersistedParams(parsed['stateParams']) }
              : {}),
            ...(Array.isArray(parsed['dirtyFields'])
              ? { dirtyFields: parsed['dirtyFields'].filter((v): v is string => typeof v === 'string') }
              : {}),
          };
        }
      } catch {
        // ignore malformed persisted context payload
      }
    }
  }
  return {
    content: cleanContent,
    dsl: extractedDsl ?? extractEmbeddedFenceDsl(cleanContent),
    library: extractedLibrary,
    context: extractedContext,
    initialState: extractedContext?.params ? { ...extractedContext.params } : {},
    heldBackPartialMarker,
  };
}
export interface StripOpenUIV1MessagesOptions {
  readonly injectActiveStateNote?: boolean;
  readonly injectDiagnosticHints?: boolean;
  readonly latestDiagnostics?: readonly OpenUIV1PersistedDiagnostic[];
}
export function stripOpenUIV1MessagesForLLM<
  TMessage extends { readonly role: 'system' | 'user' | 'assistant'; readonly content: string },
>(
  messages: readonly TMessage[],
  options?: StripOpenUIV1MessagesOptions,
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
  const activeDiagnostics =
    options?.latestDiagnostics ?? resolvedCtx?.diagnostics ?? [];
  const shouldInjectState =
    options?.injectActiveStateNote !== false &&
    Boolean(resolvedCtx?.params && Object.keys(resolvedCtx.params).length > 0);
  const shouldInjectDiags =
    options?.injectDiagnosticHints !== false && activeDiagnostics.length > 0;
  if (shouldInjectState || shouldInjectDiags) {
    for (let i = cleaned.length - 1; i >= 0; i -= 1) {
      const turn = cleaned[i];
      if (turn?.role === 'user') {
        const notes: string[] = [];
        if (shouldInjectState && resolvedCtx?.params) {
          const kv = Object.entries(resolvedCtx.params)
            .map(([k, v]) => `$${k}=${JSON.stringify(v)}`)
            .join(', ');
          const tag = resolvedCtx.surfaceId ? ` (${resolvedCtx.surfaceId})` : '';
          notes.push(`[Active UI State${tag}: ${kv}]`);
        }
        if (shouldInjectDiags) {
          const formatted = activeDiagnostics
            .map((d) => {
              const loc = d.statementId ? ` on ${d.statementId}` : '';
              const hint = d.hint ? ` -> Hint: ${d.hint}` : '';
              return `- [${d.code}]${loc}: ${d.message}${hint}`;
            })
            .join('\n');
          notes.push(`[Prior OpenUI Diagnostics — Repair in Next Delta]\n${formatted}`);
        }
        cleaned[i] = {
          role: 'user',
          content: `${notes.join('\n')}\n${turn.content}`,
        };
        break;
      }
    }
  }
  return cleaned;
}
export interface OpenUIExtendedFunctionDescriptor {
  readonly name: `@${string}`;
  readonly description: string;
  readonly signature?: string;
}
export interface OpenUIExtendedActionSpec {
  readonly name: string;
  readonly description?: string;
  readonly args?: readonly string[];
}
export interface ExtendSurfaceCatalogOptions<
  TWidget extends SurfaceWidgetDefinition = SurfaceWidgetDefinition,
> {
  readonly version?: string;
  readonly add?: readonly TWidget[];
  readonly override?: readonly TWidget[];
  readonly remove?: readonly string[];
  readonly slots?: Readonly<Record<string, readonly string[]>>;
  readonly functions?: {
    readonly add?: ReadonlyArray<CustomOpenUIFunctionSpec | OpenUIExtendedFunctionDescriptor>;
  };
  readonly actions?: {
    readonly add?: readonly OpenUIExtendedActionSpec[];
  };
}
export type ExtendedSurfaceCatalog<TCatalog extends SurfaceCatalog> = Omit<TCatalog, 'widgets'> & {
  readonly widgets: readonly TCatalog['widgets'][number][];
  readonly slotAllowedWidgetTypes: Readonly<Record<string, readonly string[]>>;
  readonly customFunctions: readonly OpenUIExtendedFunctionDescriptor[];
  readonly customActions: readonly OpenUIExtendedActionSpec[];
};
const KNOWN_SINGLE_SLOT_CONTAINERS: Readonly<Record<string, string>> = Object.freeze({
  'stack-container': 'widgetIds',
  'grid-container': 'widgetIds',
  'card-container': 'widgetIds',
  'accordion-container': 'items',
  'tabs-container': 'tabs',
});
function resolveContainerSlotKey(
  rawKey: string,
  widgetByType: ReadonlyMap<string, SurfaceWidgetDefinition>,
  priorSlots: Readonly<Record<string, readonly string[]>>,
): string {
  if (rawKey.includes('.')) return rawKey;
  const container = widgetByType.get(rawKey);
  if (!container) {
    throw new Error(`Slot target "${rawKey}" references unknown container widget "${rawKey}"`);
  }
  const matchingPrior = Object.keys(priorSlots).filter((k) => k.startsWith(`${rawKey}.`));
  const singlePrior = matchingPrior[0];
  if (matchingPrior.length === 1 && singlePrior !== undefined) return singlePrior;
  if (matchingPrior.length > 1) {
    throw new Error(
      `Shorthand slot target "${rawKey}" is ambiguous across multiple slots (${matchingPrior.join(', ')}); specify "${rawKey}.<slotProp>" explicitly`,
    );
  }
  const propsObj = (container.propsSchema as unknown as Record<string, unknown>)['properties'];
  if (propsObj && typeof propsObj === 'object' && !Array.isArray(propsObj)) {
    const arrayProps = Object.entries(propsObj as Record<string, unknown>)
      .filter(([, schema]) => Boolean(schema && typeof schema === 'object' && (schema as Record<string, unknown>)['type'] === 'array'))
      .map(([propName]) => propName);
    const singleArrayProp = arrayProps[0];
    if (arrayProps.length === 1 && singleArrayProp !== undefined) {
      return `${rawKey}.${singleArrayProp}`;
    }
    if (arrayProps.length > 1) {
      throw new Error(
        `Shorthand slot target "${rawKey}" has multiple array slots (${arrayProps.join(', ')}); specify "${rawKey}.<slotProp>" explicitly`,
      );
    }
  }
  const knownProp = KNOWN_SINGLE_SLOT_CONTAINERS[rawKey];
  if (knownProp) return `${rawKey}.${knownProp}`;
  throw new Error(`Container widget "${rawKey}" exposes no array slot property for shorthand slot injection`);
}
export function extendSurfaceCatalog<
  TCatalog extends SurfaceCatalog,
  TWidget extends TCatalog['widgets'][number] = TCatalog['widgets'][number],
>(
  baseCatalog: TCatalog,
  options: ExtendSurfaceCatalogOptions<TWidget>,
): ExtendedSurfaceCatalog<TCatalog> {
  const removeSet = new Set(options.remove ?? []);
  if (removeSet.has('Surface') || removeSet.has('root')) {
    throw new Error('Cannot remove reserved root "Surface" from catalog');
  }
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
  if (kept.length === 0) {
    throw new Error('Cannot remove all widget definitions from catalog');
  }
  const widgetByType = new Map<string, SurfaceWidgetDefinition>(kept.map((w) => [w.type, w]));
  const priorSlots =
    'slotAllowedWidgetTypes' in baseCatalog &&
    baseCatalog.slotAllowedWidgetTypes &&
    typeof baseCatalog.slotAllowedWidgetTypes === 'object'
      ? (baseCatalog.slotAllowedWidgetTypes as Readonly<Record<string, readonly string[]>>)
      : {};
  const nextSlots: Record<string, readonly string[]> = {};
  const previouslyPopulatedSlots = new Set<string>();
  for (const [slotKey, list] of Object.entries(priorSlots)) {
    const [containerType] = slotKey.split('.');
    if (!containerType || !activeTypes.has(containerType)) continue;
    if (list.length > 0) previouslyPopulatedSlots.add(slotKey);
    nextSlots[slotKey] = list.filter((t) => activeTypes.has(t));
  }
  for (const [rawSlotKey, injected] of Object.entries(options.slots ?? {})) {
    const slotKey = resolveContainerSlotKey(rawSlotKey, widgetByType, priorSlots);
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
  for (const slotKey of previouslyPopulatedSlots) {
    if ((nextSlots[slotKey]?.length ?? 0) === 0) {
      throw new Error(
        `Removing [${[...removeSet].join(', ')}] empties sole allowed widget types for container slot "${slotKey}"`,
      );
    }
  }
  const priorFunctions =
    'customFunctions' in baseCatalog && Array.isArray((baseCatalog as Record<string, unknown>)['customFunctions'])
      ? ((baseCatalog as unknown as { customFunctions: readonly OpenUIExtendedFunctionDescriptor[] }).customFunctions)
      : [];
  const nextFunctionMap = new Map<string, OpenUIExtendedFunctionDescriptor>(
    priorFunctions.map((f) => [f.name, f]),
  );
  for (const fnSpec of options.functions?.add ?? []) {
    if (!fnSpec.name.startsWith('@')) {
      throw new Error(`Custom OpenUI function "${fnSpec.name}" must start with "@"`);
    }
    nextFunctionMap.set(fnSpec.name, {
      name: fnSpec.name,
      description: fnSpec.description ?? fnSpec.name,
      ...('signature' in fnSpec && typeof fnSpec.signature === 'string' ? { signature: fnSpec.signature } : {}),
    });
  }
  const priorActions =
    'customActions' in baseCatalog && Array.isArray((baseCatalog as Record<string, unknown>)['customActions'])
      ? ((baseCatalog as unknown as { customActions: readonly OpenUIExtendedActionSpec[] }).customActions)
      : [];
  const nextActionMap = new Map<string, OpenUIExtendedActionSpec>(
    priorActions.map((a) => [a.name, a]),
  );
  for (const act of options.actions?.add ?? []) {
    const normalizedName = act.name.trim();
    if (!normalizedName) {
      throw new Error('Custom OpenUI action name must be non-empty');
    }
    nextActionMap.set(normalizedName, {
      name: normalizedName,
      ...(act.description ? { description: act.description } : {}),
      ...(act.args ? { args: Object.freeze([...act.args]) } : {}),
    });
  }
  return Object.freeze({
    ...baseCatalog,
    version: options.version ?? baseCatalog.version,
    widgets: Object.freeze(kept),
    slotAllowedWidgetTypes: Object.freeze(nextSlots),
    customFunctions: Object.freeze([...nextFunctionMap.values()]),
    customActions: Object.freeze([...nextActionMap.values()]),
  }) as ExtendedSurfaceCatalog<TCatalog>;
}
export interface OpenUIStaticSpecDocument {
  readonly specVersion: 'openui-spec/v1';
  readonly catalogVersion: string;
  readonly root: 'Surface';
  readonly signatures: readonly CompactWidgetSignature[];
  readonly componentGroups: readonly OpenUIComponentGroupSpec[];
  readonly slotAllowedWidgetTypes: Readonly<Record<string, readonly string[]>>;
  readonly customFunctions: readonly OpenUIExtendedFunctionDescriptor[];
  readonly customActions: readonly OpenUIExtendedActionSpec[];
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
  const customFunctions =
    'customFunctions' in catalog && Array.isArray((catalog as Record<string, unknown>)['customFunctions'])
      ? ((catalog as unknown as { customFunctions: readonly OpenUIExtendedFunctionDescriptor[] }).customFunctions)
      : [];
  const customActions =
    'customActions' in catalog && Array.isArray((catalog as Record<string, unknown>)['customActions'])
      ? ((catalog as unknown as { customActions: readonly OpenUIExtendedActionSpec[] }).customActions)
      : [];
  return {
    specVersion: 'openui-spec/v1',
    catalogVersion: catalog.version,
    root: 'Surface',
    signatures,
    componentGroups: options?.componentGroups ?? DEFAULT_OPENUI_COMPONENT_GROUPS,
    slotAllowedWidgetTypes: slotMap,
    customFunctions,
    customActions,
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
  if (spec.customFunctions && spec.customFunctions.length > 0) {
    sections.push(
      '### Custom Computed Functions',
      ...spec.customFunctions.map(
        (fn) => `- \`${fn.signature ?? `${fn.name}(...)`}\`: ${fn.description}`,
      ),
    );
  }
  if (spec.customActions && spec.customActions.length > 0) {
    sections.push(
      '### Custom Actions',
      ...spec.customActions.map((act) => {
        const argList = act.args && act.args.length > 0 ? act.args.join(', ') : '';
        return `- \`${act.name}(${argList})\`${act.description ? `: ${act.description}` : ''}`;
      }),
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
      '- Output ONLY modified or newly added `lhs = Callee(...)` statements (or `lhs = null` / `#delete lhs`). Unchanged statements in the active surface are preserved automatically.',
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
