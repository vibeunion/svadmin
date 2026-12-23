/**
 * OpenUI 多端卡片投影编译器（Multi-Channel Generative Card Projection）。
 *
 * 将同一份受策略约束的 OpenUI Lang 程序或 `SurfaceSpec` 投影为：
 * 1. Google A2UI `v0.9` JSON Pointer 增量协议信封（`createSurface` / `updateComponents` / `updateDataModel`）；
 * 2. Matrix IM `com.xigu.app.card` v1 多系统协同卡片载荷（内置 `allowedEmbedOrigins` 严格源白名单校验）。
 */
import { createRichSurfaceDefinitions } from './rich-definitions.js';
import { parseStreamingOpenUISurface } from './openui-streaming.js';
import { sanitizeOpenUIProgramLines } from './openui-reliability.js';
import type { SurfaceMutationBinding } from './mutations.js';
import type { SurfaceParamBindingsSpec } from './reactive-params.js';
import type { JsonValue, SurfaceCatalog, SurfacePolicy, SurfaceSpec, SurfaceWidget } from './types.js';

export interface ProjectOpenUIChannelOptions {
  catalog?: SurfaceCatalog | undefined;
  policy?: SurfacePolicy | undefined;
  catalogId?: string | undefined;
}

export interface A2UIJsonPointerOperation {
  readonly op: 'add' | 'replace' | 'remove';
  readonly path: string;
  readonly value?: JsonValue | undefined;
}

export type A2UIv09Envelope =
  | {
      readonly version: '0.9';
      readonly type: 'createSurface';
      readonly surfaceId: string;
      readonly title: string;
      readonly catalogId: string;
      readonly columns: number;
    }
  | {
      readonly version: '0.9';
      readonly type: 'updateComponents';
      readonly surfaceId: string;
      readonly operations: readonly A2UIJsonPointerOperation[];
    }
  | {
      readonly version: '0.9';
      readonly type: 'updateDataModel';
      readonly surfaceId: string;
      readonly operations: readonly A2UIJsonPointerOperation[];
    };

export interface MatrixAppCardMetricItem {
  readonly id: string;
  readonly label: string;
  readonly value: string;
  readonly trend?: string | undefined;
}

export interface MatrixAppCardFieldItem {
  readonly id: string;
  readonly label: string;
  readonly widgetType: string;
  readonly sourceId?: string | undefined;
}

export interface MatrixAppCardActionItem {
  readonly id: string;
  readonly label: string;
  readonly kind: 'mutation' | 'open-embed';
  readonly resource?: string | undefined;
  readonly operation?: 'create' | 'update' | undefined;
}

export interface MatrixXiguAppCardV1 {
  readonly msgtype: 'com.xigu.app.card';
  readonly body: string;
  readonly version: '1.0';
  readonly surfaceId: string;
  readonly title: string;
  readonly summary: string;
  readonly statusTone: 'neutral' | 'info' | 'success' | 'warning' | 'danger';
  readonly metrics: readonly MatrixAppCardMetricItem[];
  readonly fields: readonly MatrixAppCardFieldItem[];
  readonly actions: readonly MatrixAppCardActionItem[];
  readonly embedUrl?: string | undefined;
}

export interface ProjectMatrixCardOptions extends ProjectOpenUIChannelOptions {
  summary?: string | undefined;
  statusTone?: MatrixXiguAppCardV1['statusTone'] | undefined;
  embedUrl?: string | undefined;
  /** 允许嵌入卡片 iframe 的源白名单（如 `['https://console.example.com']`）；未通过白名单的 URL 会被拒绝 */
  allowedEmbedOrigins?: readonly string[] | undefined;
}

const DEFAULT_OPENUI_CHANNEL_POLICY: SurfacePolicy = {
  resources: {},
};

function resolveOpenUIChannelInput(
  input: string | SurfaceSpec,
  options?: ProjectOpenUIChannelOptions,
): {
  spec: SurfaceSpec;
  paramBindings: SurfaceParamBindingsSpec;
  mutationBindings: Readonly<Record<string, SurfaceMutationBinding>>;
} {
  if (typeof input !== 'string') {
    return {
      spec: input,
      paramBindings: { params: [] },
      mutationBindings: {},
    };
  }
  const catalog = options?.catalog ?? createRichSurfaceDefinitions();
  const policy = options?.policy ?? DEFAULT_OPENUI_CHANNEL_POLICY;
  let snap;
  try {
    snap = parseStreamingOpenUISurface(input, { catalog, policy }, false);
  } catch {
    const sanitized = sanitizeOpenUIProgramLines(input, { catalog });
    snap = parseStreamingOpenUISurface(sanitized.program, { catalog, policy }, false);
  }
  if (!snap.spec) {
    throw new Error('OpenUI program did not produce a valid SurfaceSpec for channel projection');
  }
  return {
    spec: snap.spec,
    paramBindings: snap.paramBindings,
    mutationBindings: snap.mutationBindings ?? {},
  };
}

function escapeJsonPointerToken(token: string): string {
  return token.replaceAll('~', '~0').replaceAll('/', '~1');
}

function widgetBindingPointer(widget: SurfaceWidget): string | null {
  if (!widget.binding) return null;
  const src = escapeJsonPointerToken(widget.binding.sourceId);
  const tail = widget.binding.pointer ? widget.binding.pointer.replace(/^\/+/u, '') : '';
  return tail ? `/sources/${src}/${tail}` : `/sources/${src}`;
}

/**
 * 将 OpenUI Lang 程序或 `SurfaceSpec` 编译为 Google A2UI `v0.9` JSON Pointer 协议消息序列。
 */
export function projectOpenUIToA2UIMessages(
  input: string | SurfaceSpec,
  options?: ProjectOpenUIChannelOptions,
): A2UIv09Envelope[] {
  const { spec, paramBindings } = resolveOpenUIChannelInput(input, options);
  const catalogId = options?.catalogId ?? spec.catalogVersion;

  const createEnvelope: A2UIv09Envelope = {
    version: '0.9',
    type: 'createSurface',
    surfaceId: spec.surfaceId,
    title: spec.title,
    catalogId,
    columns: spec.layout.columns,
  };

  const componentOps: A2UIJsonPointerOperation[] = spec.widgets.map((w) => ({
    op: 'replace',
    path: `/components/${escapeJsonPointerToken(w.id)}`,
    value: {
      id: w.id,
      component: w.type,
      props: w.props,
      dataPointer: widgetBindingPointer(w),
      span: w.placement?.columnSpan ?? 12,
    },
  }));

  const dataOps: A2UIJsonPointerOperation[] = [
    ...spec.dataSources.map(
      (ds): A2UIJsonPointerOperation => ({
        op: 'replace',
        path: `/sources/${escapeJsonPointerToken(ds.id)}`,
        value: {
          id: ds.id,
          type: ds.type,
          resource: ds.resource,
          ...(ds.type === 'resource-one'
            ? { recordId: ds.recordId }
            : ds.pageSize !== undefined
              ? { pageSize: ds.pageSize }
              : {}),
        },
      }),
    ),
    ...paramBindings.params.map(
      (param): A2UIJsonPointerOperation => ({
        op: 'replace',
        path: `/params/${escapeJsonPointerToken(param.name)}`,
        value: param.defaultValue,
      }),
    ),
  ];

  const envelopes: A2UIv09Envelope[] = [
    createEnvelope,
    {
      version: '0.9',
      type: 'updateComponents',
      surfaceId: spec.surfaceId,
      operations: componentOps,
    },
  ];

  if (dataOps.length > 0) {
    envelopes.push({
      version: '0.9',
      type: 'updateDataModel',
      surfaceId: spec.surfaceId,
      operations: dataOps,
    });
  }

  return envelopes;
}

function validateAllowedEmbedUrl(
  embedUrl: string | undefined,
  allowedOrigins: readonly string[] | undefined,
): string | undefined {
  if (!embedUrl) return undefined;
  let parsed: URL;
  try {
    parsed = new URL(embedUrl);
  } catch {
    throw new Error(`Invalid Matrix card embedUrl: ${embedUrl}`);
  }
  const isLocalhost = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
  if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && isLocalhost)) {
    throw new Error(`Matrix card embedUrl must use https (or localhost http): ${embedUrl}`);
  }
  if (allowedOrigins && allowedOrigins.length > 0) {
    const normalizedAllowed = new Set(allowedOrigins.map((o) => o.replace(/\/+$/u, '').toLowerCase()));
    if (!normalizedAllowed.has(parsed.origin.toLowerCase())) {
      throw new Error(`Matrix card embedUrl origin "${parsed.origin}" is not in allowedEmbedOrigins`);
    }
  }
  return parsed.toString();
}

/**
 * 将 OpenUI Lang 程序或 `SurfaceSpec` 投影为 Matrix IM `com.xigu.app.card` v1 协同卡片事件内容。
 */
export function projectOpenUIToMatrixAppCard(
  input: string | SurfaceSpec,
  options?: ProjectMatrixCardOptions,
): MatrixXiguAppCardV1 {
  const { spec, mutationBindings } = resolveOpenUIChannelInput(input, options);
  const safeEmbedUrl = validateAllowedEmbedUrl(options?.embedUrl, options?.allowedEmbedOrigins);

  const metrics: MatrixAppCardMetricItem[] = [];
  const fields: MatrixAppCardFieldItem[] = [];
  const actions: MatrixAppCardActionItem[] = [];

  for (const widget of spec.widgets) {
    const props = widget.props;
    const label = String(props['label'] ?? props['title'] ?? widget.id);
    if (widget.type === 'metric' || widget.type === 'statistic' || widget.type === 'kpi-card') {
      const val = props['value'] ?? (widget.binding?.pointer ? `@(${widget.binding.sourceId}${widget.binding.pointer})` : '—');
      const trend = typeof props['trend'] === 'string' ? props['trend'] : undefined;
      metrics.push({
        id: widget.id,
        label,
        value: String(val),
        ...(trend ? { trend } : {}),
      });
    } else {
      fields.push({
        id: widget.id,
        label,
        widgetType: widget.type,
        ...(widget.binding?.sourceId ? { sourceId: widget.binding.sourceId } : {}),
      });
    }
  }

  for (const [widgetId, mut] of Object.entries(mutationBindings)) {
    actions.push({
      id: `mut:${widgetId}`,
      label: mut.operation === 'create' ? `Create ${mut.resource}` : `Update ${mut.resource}`,
      kind: 'mutation',
      resource: mut.resource,
      operation: mut.operation,
    });
  }

  if (safeEmbedUrl) {
    actions.push({
      id: 'open-embed',
      label: `Open ${spec.title}`,
      kind: 'open-embed',
    });
  }

  const summary =
    options?.summary ??
    `${spec.title} (${metrics.length} metrics, ${fields.length} views${actions.length > 0 ? `, ${actions.length} actions` : ''})`;

  return {
    msgtype: 'com.xigu.app.card',
    body: `[Card] ${spec.title} — ${summary}`,
    version: '1.0',
    surfaceId: spec.surfaceId,
    title: spec.title,
    summary,
    statusTone: options?.statusTone ?? 'info',
    metrics,
    fields,
    actions,
    ...(safeEmbedUrl ? { embedUrl: safeEmbedUrl } : {}),
  };
}

export type A2UICallerPermission = 'rendererOnly' | 'agentOnly' | 'rendererOrAgent';

export interface A2UIClientActionEnvelope {
  readonly version: '0.9';
  readonly type: 'userAction';
  readonly surfaceId: string;
  readonly widgetId: string;
  readonly actionName: string;
  readonly context: Readonly<Record<string, JsonValue>>;
  readonly dataModel?: Readonly<Record<string, JsonValue>>;
}

export interface RegisteredA2UIRendererFunction {
  readonly name: string;
  readonly allowedCallers: A2UICallerPermission;
  readonly handler: (args: Readonly<Record<string, JsonValue>>) => JsonValue;
}

export interface BidirectionalA2UIBridge {
  processEnvelope(envelope: A2UIv09Envelope): {
    readonly surfaceId: string;
    readonly revision: number;
    readonly paramPatch: Readonly<Record<string, string | number | boolean | null>>;
    readonly dataModel: Readonly<Record<string, JsonValue>>;
  };
  getDataModel(): Readonly<Record<string, JsonValue>>;
  getParamValues(): Readonly<Record<string, string | number | boolean | null>>;
  dispatchUserAction(input: {
    readonly widgetId: string;
    readonly actionName: string;
    readonly contextPaths?: Readonly<Record<string, string>>;
    readonly literalContext?: Readonly<Record<string, JsonValue>>;
    readonly sendDataModel?: boolean;
  }): A2UIClientActionEnvelope;
  invokeFunction(
    name: string,
    caller: 'renderer' | 'agent',
    args: Readonly<Record<string, JsonValue>>,
  ): { readonly ok: true; readonly value: JsonValue } | { readonly ok: false; readonly code: 'ACCESS_DENIED' | 'NOT_FOUND' | 'EXECUTION_FAILED'; readonly message: string };
}

function unescapeJsonPointerToken(token: string): string {
  return token.replaceAll('~1', '/').replaceAll('~0', '~');
}

function readJsonPointer(root: Readonly<Record<string, JsonValue>>, pointer: string): JsonValue | undefined {
  const clean = pointer.replace(/^\/+/u, '');
  if (!clean) return root;
  const parts = clean.split('/').map(unescapeJsonPointerToken);
  let cur: unknown = root;
  for (const part of parts) {
    if (cur && typeof cur === 'object' && !Array.isArray(cur) && Object.hasOwn(cur, part)) {
      cur = (cur as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return cur as JsonValue | undefined;
}

/**
 * Bidirectional Google A2UI `v0.9` / `@openuidev/a2ui` state & action bridge:
 * - Applies `updateDataModel` RFC 6901 JSON Pointer ops atomically and mirrors `/params/<key>` (or top-level primitives) into OpenUI `$key` reactive params;
 * - Resolves action `{ path: "/params/region" }` context bindings into concrete values and emits `userAction` envelopes;
 * - Enforces `allowedCallers` (`rendererOnly` | `agentOnly` | `rendererOrAgent`) ACLs on registered client functions.
 */
export function createBidirectionalA2UIBridge(options?: {
  readonly surfaceId?: string;
  readonly functions?: readonly RegisteredA2UIRendererFunction[];
  readonly onAction?: (envelope: A2UIClientActionEnvelope) => void;
}): BidirectionalA2UIBridge {
  let activeSurfaceId = options?.surfaceId ?? 'a2ui_surface';
  let revision = 0;
  const dataModel: Record<string, JsonValue> = {};
  const paramValues: Record<string, string | number | boolean | null> = {};
  const fnMap = new Map((options?.functions ?? []).map((f) => [f.name, f]));

  const setByPointer = (pointer: string, op: 'add' | 'replace' | 'remove', val?: JsonValue): Record<string, string | number | boolean | null> => {
    const patch: Record<string, string | number | boolean | null> = {};
    const parts = pointer.replace(/^\/+/u, '').split('/').filter(Boolean).map(unescapeJsonPointerToken);
    if (parts.length === 0 || parts.some((p) => p === '__proto__' || p === 'prototype' || p === 'constructor')) {
      return patch;
    }
    let cursor: Record<string, JsonValue> = dataModel;
    for (let i = 0; i < parts.length - 1; i += 1) {
      const seg = parts[i];
      if (!seg) continue;
      const existing = cursor[seg];
      if (!existing || typeof existing !== 'object' || Array.isArray(existing)) {
        cursor[seg] = {};
      }
      cursor = cursor[seg] as Record<string, JsonValue>;
    }
    const leaf = parts[parts.length - 1];
    if (!leaf) return patch;
    if (op === 'remove' || val === undefined) {
      Reflect.deleteProperty(cursor, leaf);
      if (parts[0] === 'params' && parts[1]) {
        paramValues[parts[1]] = null;
        patch[parts[1]] = null;
      }
    } else {
      cursor[leaf] = val;
      const isPrimitive = val === null || typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean';
      if (parts[0] === 'params' && parts[1] && isPrimitive) {
        paramValues[parts[1]] = val;
        patch[parts[1]] = val;
      } else if (parts.length === 1 && isPrimitive) {
        paramValues[leaf] = val;
        patch[leaf] = val;
      }
    }
    return patch;
  };

  return {
    getDataModel: () => ({ ...dataModel }),
    getParamValues: () => ({ ...paramValues }),
    processEnvelope(envelope) {
      activeSurfaceId = envelope.surfaceId;
      revision += 1;
      const paramPatch: Record<string, string | number | boolean | null> = {};
      if (envelope.type === 'updateDataModel') {
        for (const op of envelope.operations) {
          Object.assign(paramPatch, setByPointer(op.path, op.op, op.value));
        }
      }
      return {
        surfaceId: activeSurfaceId,
        revision,
        paramPatch,
        dataModel: { ...dataModel },
      };
    },
    dispatchUserAction(input) {
      const resolvedContext: Record<string, JsonValue> = { ...(input.literalContext ?? {}) };
      for (const [ctxKey, pointer] of Object.entries(input.contextPaths ?? {})) {
        const val = readJsonPointer(dataModel, pointer);
        if (val !== undefined) resolvedContext[ctxKey] = val;
      }
      const env: A2UIClientActionEnvelope = {
        version: '0.9',
        type: 'userAction',
        surfaceId: activeSurfaceId,
        widgetId: input.widgetId,
        actionName: input.actionName,
        context: resolvedContext,
        ...(input.sendDataModel ? { dataModel: { ...dataModel } } : {}),
      };
      options?.onAction?.(env);
      return env;
    },
    invokeFunction(name, caller, args) {
      const fn = fnMap.get(name);
      if (!fn) {
        return { ok: false, code: 'NOT_FOUND', message: `Function "${name}" is not registered` };
      }
      const permitted =
        fn.allowedCallers === 'rendererOrAgent' ||
        (fn.allowedCallers === 'rendererOnly' && caller === 'renderer') ||
        (fn.allowedCallers === 'agentOnly' && caller === 'agent');
      if (!permitted) {
        return {
          ok: false,
          code: 'ACCESS_DENIED',
          message: `Caller "${caller}" is not permitted to invoke "${name}" (${fn.allowedCallers})`,
        };
      }
      try {
        return { ok: true, value: fn.handler(args) };
      } catch (err) {
        return {
          ok: false,
          code: 'EXECUTION_FAILED',
          message: err instanceof Error ? err.message : 'Renderer function failed',
        };
      }
    },
  };
}

export interface McpAppsSplitToolResult<TStructured extends JsonValue = JsonValue> {
  /** Compact plain-text summary sent back to the LLM context (preventing token bloat on 500+ row queries). */
  readonly content: readonly { readonly type: 'text'; readonly text: string }[];
  /** Rich structured payload delivered directly to the UI surface without entering LLM prompt history. */
  readonly structuredContent: TStructured;
  readonly _meta?: {
    readonly ui?: {
      readonly resourceUri: `ui://${string}`;
      readonly csp?: {
        readonly connectDomains?: readonly string[];
        readonly resourceDomains?: readonly string[];
        readonly frameDomains?: readonly string[];
      };
    };
  };
}

export interface McpAppSandboxFrameDescriptor {
  readonly resourceUri: `ui://${string}`;
  readonly sandboxAttr: 'allow-scripts';
  readonly cspHeader: string;
}

/**
 * Splits a large tool/query payload into MCP Apps (`SEP-1865`) `content` (compact model digest)
 * vs `structuredContent` (full rows for UI tables/charts), plus builds a strict CSP-locked
 * double-iframe sandbox descriptor for external `ui://` views.
 */
export function splitMcpAppsToolPayload<TRow extends Readonly<Record<string, JsonValue>>>(
  resourceName: string,
  rows: readonly TRow[],
  options?: {
    readonly summaryFields?: readonly string[];
    readonly previewRowCount?: number;
    readonly uiResourceUri?: `ui://${string}`;
    readonly connectDomains?: readonly string[];
  },
): McpAppsSplitToolResult<{ readonly resource: string; readonly total: number; readonly items: readonly TRow[] }> {
  const previewCount = Math.max(0, Math.min(5, options?.previewRowCount ?? 2));
  const sample = rows.slice(0, previewCount).map((row) => {
    if (!options?.summaryFields?.length) return row;
    const picked: Record<string, JsonValue> = {};
    for (const f of options.summaryFields) {
      if (Object.hasOwn(row, f) && row[f] !== undefined) picked[f] = row[f];
    }
    return picked;
  });
  const compactDigest = `${resourceName}: ${rows.length} rows returned (UI structuredContent hydrated; sample=${JSON.stringify(sample)})`;

  return {
    content: [{ type: 'text', text: compactDigest }],
    structuredContent: {
      resource: resourceName,
      total: rows.length,
      items: rows,
    },
    ...(options?.uiResourceUri
      ? {
          _meta: {
            ui: {
              resourceUri: options.uiResourceUri,
              csp: {
                ...(options.connectDomains ? { connectDomains: options.connectDomains } : {}),
              },
            },
          },
        }
      : {}),
  };
}

export function buildMcpAppSandboxDescriptor(
  resourceUri: `ui://${string}`,
  csp?: {
    readonly connectDomains?: readonly string[];
    readonly resourceDomains?: readonly string[];
    readonly frameDomains?: readonly string[];
  },
): McpAppSandboxFrameDescriptor {
  if (!/^ui:\/\/[a-z0-9._-]+\/[a-z0-9._/-]+$/iu.test(resourceUri)) {
    throw new Error(`Invalid MCP App resourceUri: ${resourceUri}`);
  }
  const sanitizeDomainList = (domains?: readonly string[]): string =>
    (domains ?? [])
      .filter((d) => /^https:\/\/[a-z0-9.*-]+(?::\d+)?$/iu.test(d))
      .join(' ');
  const connectSrc = sanitizeDomainList(csp?.connectDomains) || "'none'";
  const resourceSrc = sanitizeDomainList(csp?.resourceDomains);
  const frameSrc = sanitizeDomainList(csp?.frameDomains) || "'none'";
  const imgSrc = resourceSrc ? `'self' data: ${resourceSrc}` : "'self' data:";

  const directives = [
    "default-src 'none'",
    "script-src 'unsafe-inline'",
    "style-src 'unsafe-inline'",
    `img-src ${imgSrc}`,
    `connect-src ${connectSrc}`,
    `frame-src ${frameSrc}`,
    "object-src 'none'",
    "base-uri 'none'",
  ];

  return {
    resourceUri,
    sandboxAttr: 'allow-scripts',
    cspHeader: directives.join('; '),
  };
}

export {
  escapeNotificationHtml,
  projectOpenUIToDingTalkCard,
  projectOpenUIToEmailHtml,
  projectOpenUIToFeishuCardV2,
  projectOpenUIToSlackBlockKit,
  projectOpenUIToTeamsAdaptiveCard,
  projectOpenUIToWeComCard,
  type DingTalkInteractiveCardPayload,
  type EnterpriseChannelCompileOptions,
  type FeishuInteractiveCardV2,
  type SlackBlockKitPayload,
  type TeamsAdaptiveCardV15,
  type WeComMarkdownCardPayload,
} from './openui-enterprise-channels.js';

export {
  compileSurfaceToDiscordComponentsV2,
  compileSurfaceToTelegramMessage,
  compileSurfaceToWhatsAppInteractive,
  type ConsumerChannelActionSpec,
  type ConsumerChannelCompileOptions,
  type DiscordComponentV2Node,
  type DiscordComponentsV2Payload,
  type TelegramInlineKeyboardButton,
  type TelegramInteractiveMessagePayload,
  type WhatsAppInteractivePayload,
} from './openui-consumer-channels.js';

export {
  handleOpenUIChannelActionCallback,
  type HandleOpenUIChannelActionCallbackOptions,
  type OpenUIChannelActionCallbackEvent,
  type OpenUIChannelActionCallbackResult,
  type OpenUIChannelPlatform,
  type OpenUIChannelSessionState,
} from './openui-channel-callbacks.js';
