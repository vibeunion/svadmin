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
