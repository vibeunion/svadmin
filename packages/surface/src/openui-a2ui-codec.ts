/** Horizon-13 & Horizon-16: A2UI v1.0 compile/parse codec helpers with rich-media mapping. */
import { parseOpenUIArbitraryProgram } from './openui-arbitrary-root.js';
import { createRichSurfaceDefinitions } from './rich-definitions.js';
import type { JsonObject, JsonValue, SurfacePolicy, SurfaceSpec } from './types.js';
import type { SurfaceParamDefinition } from './reactive-params.js';
import type {
  A2UIV1Component,
  A2UIV1Message,
  CompileOpenUIA2UIOptions,
  ParseA2UIOpenUIOptions,
} from './openui-a2ui-bridge.js';

const FORBIDDEN_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

const SURFACE_TO_A2UI_V1_NAME: Readonly<Record<string, string>> = {
  'carousel-deck': 'Carousel',
  'code-block': 'CodeBlock',
  'markdown-block': 'Markdown',
  'image-gallery': 'ImageGallery',
};

const A2UI_INBOUND_TO_OPENUI_CTOR: Readonly<Record<string, string>> = {
  'carousel-deck': 'Carousel',
  Carousel: 'Carousel',
  CarouselDeck: 'Carousel',
  'code-block': 'CodeBlock',
  CodeBlock: 'CodeBlock',
  'markdown-block': 'MarkdownBlock',
  Markdown: 'MarkdownBlock',
  MarkdownBlock: 'MarkdownBlock',
  'image-gallery': 'ImageGallery',
  ImageList: 'ImageGallery',
  ImageGallery: 'ImageGallery',
};

function resolveSpec(
  input: string | SurfaceSpec,
  options: CompileOpenUIA2UIOptions,
): { spec: SurfaceSpec; params: readonly SurfaceParamDefinition[] } {
  if (typeof input !== 'string') return { spec: input, params: [] };
  const catalog = options.catalog ?? createRichSurfaceDefinitions();
  const policy: SurfacePolicy = options.policy ?? { resources: {} };
  const snap = parseOpenUIArbitraryProgram(input, { catalog, policy, final: true });
  if (!snap.spec) throw new Error('OpenUI program did not produce a valid SurfaceSpec for A2UI compilation');
  return { spec: snap.spec, params: snap.paramBindings.params };
}

function pointer(id: string): string {
  return id.replaceAll('~', '~0').replaceAll('/', '~1');
}

function toOpenUIName(widgetType: string): string {
  const direct = A2UI_INBOUND_TO_OPENUI_CTOR[widgetType];
  if (direct) return direct;
  const name = widgetType
    .split(/[^A-Za-z0-9]+/u)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
  return A2UI_INBOUND_TO_OPENUI_CTOR[name] ?? (/^[A-Z][A-Za-z0-9]*$/u.test(name) ? name : 'Callout');
}

function toA2UIComponentType(widgetType: string, naming: 'surface' | 'a2ui' | undefined): string {
  if (naming !== 'a2ui') return widgetType;
  return SURFACE_TO_A2UI_V1_NAME[widgetType] ?? toOpenUIName(widgetType);
}

function normalizeRichMediaInboundProps(openUiCtor: string, props: JsonObject): JsonObject {
  if (openUiCtor === 'MarkdownBlock' && typeof props['content'] !== 'string') {
    const fallback =
      typeof props['markdown'] === 'string'
        ? props['markdown']
        : typeof props['text'] === 'string'
          ? props['text']
          : undefined;
    if (fallback !== undefined) {
      const next: Record<string, JsonValue> = {};
      for (const [k, v] of Object.entries(props)) {
        if (k !== 'markdown' && k !== 'text') next[k] = v;
      }
      next['content'] = fallback;
      return next;
    }
  }
  if (openUiCtor === 'ImageGallery' && !Array.isArray(props['images']) && Array.isArray(props['items'])) {
    const next: Record<string, JsonValue> = {};
    for (const [k, v] of Object.entries(props)) {
      if (k !== 'items') next[k] = v;
    }
    next['images'] = props['items'];
    return next;
  }
  if (openUiCtor === 'Carousel' && !Array.isArray(props['items']) && Array.isArray(props['slides'])) {
    const next: Record<string, JsonValue> = {};
    for (const [k, v] of Object.entries(props)) {
      if (k !== 'slides') next[k] = v;
    }
    next['items'] = props['slides'];
    return next;
  }
  return props;
}

function safeVar(prefix: string, id: string, used: Set<string>): string {
  const base = `${prefix}_${id.replace(/[^A-Za-z0-9_]/gu, '_').replace(/^_+|_+$/gu, '') || 'x'}`;
  let name = base.slice(0, 60);
  let n = 1;
  while (used.has(name)) { name = `${base.slice(0, 56)}_${n}`; n += 1; }
  used.add(name);
  return name;
}

/** Compiles an OpenUI program or `SurfaceSpec` into ordered A2UI v1.0 protocol messages. */
export function compileOpenUIToA2UIMessages(
  programOrSpec: string | SurfaceSpec,
  options: CompileOpenUIA2UIOptions = {},
): A2UIV1Message[] {
  const { spec, params } = resolveSpec(programOrSpec, options);
  const catalogId = options.catalogId ?? spec.catalogVersion;
  const createMessage: A2UIV1Message = {
    version: '1.0',
    type: 'createSurface',
    surfaceId: spec.surfaceId,
    title: spec.title,
    catalogId,
    columns: spec.layout.columns,
  };
  const components: A2UIV1Component[] = spec.widgets.map((w) => ({
    id: w.id,
    component: toA2UIComponentType(w.type, options.componentNaming),
    props: w.props,
    dataPointer: w.binding
      ? `/sources/${pointer(w.binding.sourceId)}${w.binding.pointer ? (w.binding.pointer.startsWith('/') ? w.binding.pointer : `/${w.binding.pointer}`) : ''}`
      : null,
    span: w.placement?.columnSpan ?? 12,
    ...(w.binding ? { binding: { sourceId: w.binding.sourceId, ...(w.binding.pointer ? { pointer: w.binding.pointer } : {}) } } : {}),
  }));
  const updateComponents: A2UIV1Message = {
    version: '1.0',
    type: 'updateComponents',
    surfaceId: spec.surfaceId,
    components,
    operations: components.map((c) => ({
      op: 'replace',
      path: `/components/${pointer(c.id)}`,
      value: c as unknown as JsonValue,
    })),
  };
  const messages: A2UIV1Message[] = [createMessage, updateComponents];
  const sourcesModel: Record<string, JsonValue> = {};
  const operations: Array<Record<string, unknown>> = [];
  for (const ds of spec.dataSources) {
    const value: JsonObject = {
      id: ds.id,
      type: ds.type,
      resource: ds.resource,
      ...(ds.type === 'resource-one'
        ? { recordId: ds.recordId }
        : ds.pageSize !== undefined ? { pageSize: ds.pageSize } : {}),
    };
    sourcesModel[ds.id] = value;
    operations.push({ op: 'replace', path: `/sources/${pointer(ds.id)}`, value });
  }
  const paramsModel: Record<string, JsonValue> = {};
  for (const p of params) {
    paramsModel[p.name] = p.defaultValue;
    operations.push({ op: 'replace', path: `/params/${pointer(p.name)}`, value: p.defaultValue });
  }
  if (Object.keys(sourcesModel).length > 0 || Object.keys(paramsModel).length > 0) {
    messages.push({
      version: '1.0',
      type: 'updateDataModel',
      surfaceId: spec.surfaceId,
      dataModel: {
        ...(Object.keys(sourcesModel).length > 0 ? { sources: sourcesModel } : {}),
        ...(Object.keys(paramsModel).length > 0 ? { params: paramsModel } : {}),
      },
      operations,
    });
  }
  if (options.includeDeleteSurface) {
    messages.push({ version: '1.0', type: 'deleteSurface', surfaceId: spec.surfaceId });
  }
  return messages;
}

interface SurfaceBuildState {
  surfaceId: string;
  title: string;
  columns: number;
  gap?: 'sm' | 'md' | 'lg';
  catalogId?: string;
  sources: Map<string, Record<string, unknown>>;
  params: Map<string, JsonValue>;
  components: Map<string, A2UIV1Component>;
}

function getSurfaceState(
  states: Map<string, SurfaceBuildState>,
  surfaceId: string,
  msg?: Record<string, unknown>,
): SurfaceBuildState {
  let state = states.get(surfaceId);
  if (!state) {
    state = {
      surfaceId,
      title: typeof msg?.['title'] === 'string' && msg['title'].trim() ? msg['title'] : surfaceId,
      columns: typeof msg?.['columns'] === 'number' ? msg['columns'] : 12,
      sources: new Map(),
      params: new Map(),
      components: new Map(),
      ...(typeof msg?.['catalogId'] === 'string' ? { catalogId: msg['catalogId'] } : {}),
      ...(msg?.['gap'] === 'sm' || msg?.['gap'] === 'md' || msg?.['gap'] === 'lg' ? { gap: msg['gap'] } : {}),
    };
    states.set(surfaceId, state);
  }
  if (msg) {
    if (typeof msg['title'] === 'string' && msg['title'].trim()) state.title = msg['title'];
    if (typeof msg['columns'] === 'number') state.columns = msg['columns'];
    if (msg['gap'] === 'sm' || msg['gap'] === 'md' || msg['gap'] === 'lg') state.gap = msg['gap'];
    if (typeof msg['catalogId'] === 'string') state.catalogId = msg['catalogId'];
  }
  return state;
}

function normalizeComponent(raw: unknown, fallbackId?: string): A2UIV1Component | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const rec = raw as Record<string, unknown>;
  const id = typeof rec['id'] === 'string' && rec['id'].trim() ? rec['id'].trim() : fallbackId ?? '';
  if (!id) return null;
  const rawComponent = rec['component'];
  const component = typeof rawComponent === 'string'
    ? rawComponent
    : rawComponent && typeof rawComponent === 'object' && !Array.isArray(rawComponent)
      ? String((rawComponent as Record<string, unknown>)['type'] ?? (rawComponent as Record<string, unknown>)['component'] ?? 'callout')
      : typeof rec['type'] === 'string' ? String(rec['type']) : 'callout';
  const rawProps = rec['props'] ?? (rawComponent && typeof rawComponent === 'object' && !Array.isArray(rawComponent)
    ? (rawComponent as Record<string, unknown>)['props']
    : undefined);
  const props = rawProps && typeof rawProps === 'object' && !Array.isArray(rawProps) ? rawProps as JsonObject : {};
  const dataPointer = typeof rec['dataPointer'] === 'string'
    ? rec['dataPointer']
    : typeof rec['data_pointer'] === 'string' ? rec['data_pointer'] : null;
  const binding = rec['binding'] && typeof rec['binding'] === 'object' && !Array.isArray(rec['binding'])
    ? rec['binding'] as JsonObject
    : undefined;
  const span = typeof rec['span'] === 'number' ? rec['span'] : undefined;
  return { id, component, props, ...(dataPointer !== null ? { dataPointer } : {}), ...(span !== undefined ? { span } : {}), ...(binding ? { binding } : {}) };
}

function applyDataModelState(state: SurfaceBuildState, msg: Record<string, unknown>): void {
  const dataModel = msg['dataModel'];
  if (dataModel && typeof dataModel === 'object' && !Array.isArray(dataModel)) {
    const dm = dataModel as Record<string, unknown>;
    const sources = dm['sources'] && typeof dm['sources'] === 'object' && !Array.isArray(dm['sources']) ? dm['sources'] as Record<string, unknown> : {};
    for (const [id, value] of Object.entries(sources)) {
      if (value && typeof value === 'object' && !Array.isArray(value)) state.sources.set(id, value as Record<string, unknown>);
    }
    const paramsObj = dm['params'] && typeof dm['params'] === 'object' && !Array.isArray(dm['params']) ? dm['params'] as Record<string, unknown> : {};
    for (const [k, v] of Object.entries(paramsObj)) {
      if (v === null || typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') state.params.set(k, v);
    }
    for (const [k, v] of Object.entries(dm)) {
      if (k === 'sources' || k === 'params') continue;
      if (v === null || typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') state.params.set(k, v);
    }
  }
  const operations = Array.isArray(msg['operations']) ? msg['operations'] : [];
  for (const rawOp of operations) {
    if (!rawOp || typeof rawOp !== 'object') continue;
    const op = rawOp as Record<string, unknown>;
    const path = typeof op['path'] === 'string' ? op['path'].replace(/^\/+/u, '') : '';
    const parts = path.split('/').filter(Boolean).map((p) => p.replaceAll('~1', '/').replaceAll('~0', '~'));
    if (parts.length === 0 || parts.some((p) => FORBIDDEN_KEYS.has(p))) continue;
    const firstPart = parts[0];
    if (!firstPart) continue;
    const opName = typeof op['op'] === 'string' ? op['op'] : 'replace';
    if (parts[0] === 'sources' && parts[1]) {
      if (opName === 'remove') state.sources.delete(parts[1]);
      else if (op['value'] && typeof op['value'] === 'object' && !Array.isArray(op['value'])) state.sources.set(parts[1], op['value'] as Record<string, unknown>);
    } else if (parts[0] === 'params' && parts[1]) {
      if (opName === 'remove') state.params.delete(parts[1]);
      else {
        const v = op['value'];
        if (v === null || typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') state.params.set(parts[1], v);
      }
    } else if (parts.length === 1) {
      const v = op['value'];
      if (opName === 'remove') state.params.delete(firstPart);
      else if (v === null || typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') state.params.set(firstPart, v);
    }
  }
}

function applyComponentsState(state: SurfaceBuildState, msg: Record<string, unknown>): void {
  const rawComponents = msg['components'];
  if (Array.isArray(rawComponents)) {
    for (const item of rawComponents) {
      const normalized = normalizeComponent(item);
      if (normalized) state.components.set(normalized.id, normalized);
    }
  } else if (rawComponents && typeof rawComponents === 'object') {
    for (const [id, item] of Object.entries(rawComponents as Record<string, unknown>)) {
      const normalized = normalizeComponent(item, id);
      if (normalized) state.components.set(normalized.id, normalized);
    }
  }
  const operations = Array.isArray(msg['operations']) ? msg['operations'] : [];
  for (const rawOp of operations) {
    if (!rawOp || typeof rawOp !== 'object') continue;
    const op = rawOp as Record<string, unknown>;
    const path = typeof op['path'] === 'string' ? op['path'].replace(/^\/+/u, '') : '';
    const parts = path.split('/').filter(Boolean).map((p) => p.replaceAll('~1', '/').replaceAll('~0', '~'));
    if (parts[0] !== 'components' || !parts[1] || FORBIDDEN_KEYS.has(parts[1])) continue;
    if (op['op'] === 'remove') state.components.delete(parts[1]);
    else {
      const normalized = normalizeComponent(op['value'], parts[1]);
      if (normalized) state.components.set(normalized.id, normalized);
    }
  }
}

function formatBindingArg(c: A2UIV1Component): string | null {
  if (c.binding && typeof c.binding['sourceId'] === 'string') {
    const src = c.binding['sourceId'];
    const ptr = typeof c.binding['pointer'] === 'string' ? c.binding['pointer'].replace(/^\/+/u, '') : '';
    return JSON.stringify(ptr ? `${src}:/${ptr}` : src);
  }
  if (c.dataPointer) {
    const m = /^\/sources\/([^/]+)(?:\/(.*))?$/u.exec(c.dataPointer);
    if (m?.[1]) {
      const src = m[1].replaceAll('~1', '/').replaceAll('~0', '~');
      const tail = m[2] ? `/${m[2]}` : '';
      return JSON.stringify(`${src}:${tail}`);
    }
  }
  return null;
}

function buildOpenUIProgram(state: SurfaceBuildState): string {
  const used = new Set<string>();
  const lines: string[] = [];
  const sourceVars: string[] = [];
  for (const [id, src] of state.sources) {
    const varName = safeVar('src', id, used);
    sourceVars.push(varName);
    lines.push(`${varName} = Source(${JSON.stringify({ ...src, id })})`);
  }
  for (const [key, value] of state.params) {
    const cleanKey = key.replace(/[^A-Za-z0-9_]/gu, '_');
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/u.test(cleanKey)) continue;
    lines.push(`$${cleanKey} = ${JSON.stringify(value)}`);
  }
  const widgetVars: string[] = [];
  for (const [id, c] of state.components) {
    const varName = safeVar('w', id, used);
    widgetVars.push(varName);
    const compName = toOpenUIName(c.component);
    const props = normalizeRichMediaInboundProps(compName, c.props ?? {});
    const bindingArg = formatBindingArg(c);
    const hasSpan = typeof c.span === 'number' && Number.isInteger(c.span) && c.span >= 1 && c.span <= 12;
    const args = [JSON.stringify(id), JSON.stringify(props)];
    if (bindingArg !== null) args.push(bindingArg);
    else if (hasSpan) args.push('null');
    if (hasSpan) args.push(String(c.span));
    lines.push(`${varName} = ${compName}(${args.join(', ')})`);
  }
  const gapArg = state.gap ? `, ${JSON.stringify(state.gap)}` : '';
  lines.unshift(`root = Surface(${JSON.stringify(state.surfaceId)}, ${JSON.stringify(state.title)}, [${sourceVars.join(', ')}], [${widgetVars.join(', ')}]${gapArg})`);
  return lines.join('\n');
}

export function parseA2UIMessagesToOpenUI(
  messages: A2UIV1Message | readonly A2UIV1Message[],
  options: ParseA2UIOpenUIOptions = {},
): string {
  const list = Array.isArray(messages) ? messages : [messages];
  const states = new Map<string, SurfaceBuildState>();
  let lastSurfaceId: string | null = null;
  for (const rawMsg of list) {
    if (!rawMsg || typeof rawMsg !== 'object') continue;
    const msg = rawMsg as unknown as Record<string, unknown>;
    const type = typeof msg['type'] === 'string' ? msg['type'] : '';
    const surfaceId: string = typeof msg['surfaceId'] === 'string' && msg['surfaceId'].trim()
      ? msg['surfaceId'].trim()
      : options.surfaceId ?? lastSurfaceId ?? 'a2ui_surface';
    if (type === 'deleteSurface') {
      states.delete(surfaceId);
      if (lastSurfaceId === surfaceId) lastSurfaceId = null;
      continue;
    }
    if (type === 'userAction') continue;
    const state = getSurfaceState(states, surfaceId, msg);
    lastSurfaceId = surfaceId;
    if (type === 'updateComponents') applyComponentsState(state, msg);
    else if (type === 'updateDataModel') applyDataModelState(state, msg);
    else if (type === 'createSurface') {
      if (msg['dataModel'] && typeof msg['dataModel'] === 'object') applyDataModelState(state, msg);
      if (msg['components']) applyComponentsState(state, msg);
    }
  }
  const chosen = (options.surfaceId && states.get(options.surfaceId))
    ?? (lastSurfaceId ? states.get(lastSurfaceId) : undefined)
    ?? [...states.values()].at(-1);
  if (!chosen) return '';
  return buildOpenUIProgram(chosen);
}
