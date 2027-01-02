<script lang="ts">
  import type { DataProvider, Filter } from '@svadmin/core/kernel';
  import { readGpuiInputValue } from '../bridge.js';
  import {
    evaluateGpuiVisibility,
    resolveGpuiJsonPointer,
    type GpuiJsonObject,
    type GpuiSurfaceColumnSpec,
    type GpuiSurfaceDataSource,
    type GpuiSurfaceFieldSpec,
    type GpuiSurfaceLikeSpec,
    type GpuiSurfaceParamValue,
    type GpuiSurfaceWidget,
  } from '../surface-types.js';
  import { paletteToInlineStyle, type GpuiPalette } from '../theme.js';

  interface SourceState {
    readonly status: 'loading' | 'ready' | 'error';
    readonly payload?: unknown;
    readonly error?: string;
  }

  interface Props {
    spec: GpuiSurfaceLikeSpec;
    dataProvider: Pick<DataProvider, 'getList' | 'getOne'>;
    initialParams?: Readonly<Record<string, GpuiSurfaceParamValue>> | undefined;
    palette?: GpuiPalette | undefined;
  }

  const MAX_CONTAINER_DEPTH = 6;

  let { spec, dataProvider, initialParams, palette }: Props = $props();

  let params = $derived<Record<string, GpuiSurfaceParamValue>>(
    initialParams ? { ...initialParams } : {},
  );
  let sourceStates = $state<Record<string, SourceState>>({});
  let loadSeq = 0;

  function mapFilters(source: GpuiSurfaceDataSource): Filter[] {
    if (source.type !== 'resource-list' || !source.filters) return [];
    const mapped: Filter[] = [];
    for (const filter of source.filters) {
      switch (filter.operator) {
        case 'null':
        case 'nnull':
          mapped.push({ field: filter.field, operator: filter.operator, value: undefined });
          break;
        default:
          mapped.push({
            field: filter.field,
            operator: filter.operator,
            value: filter.value,
          });
          break;
      }
    }
    return mapped;
  }

  function loadAllSources(
    targetSpec: GpuiSurfaceLikeSpec,
    provider: Pick<DataProvider, 'getList' | 'getOne'>,
  ): void {
    const seq = ++loadSeq;
    const initial: Record<string, SourceState> = {};
    for (const source of targetSpec.dataSources) initial[source.id] = { status: 'loading' };
    sourceStates = initial;
    for (const source of targetSpec.dataSources) {
      const task = Promise.resolve().then<unknown>(() =>
        source.type === 'resource-list'
          ? provider.getList({
              resource: source.resource,
              pagination: { current: 1, pageSize: source.pageSize ?? 20 },
              ...(source.sorters ? { sorters: source.sorters.map((sort) => ({ field: sort.field, order: sort.order })) } : {}),
              filters: mapFilters(source),
            })
          : provider.getOne({ resource: source.resource, id: source.recordId }),
      );
      void task
        .then((result) => {
          if (seq !== loadSeq) return;
          sourceStates = { ...sourceStates, [source.id]: { status: 'ready', payload: result } };
        })
        .catch((err: unknown) => {
          if (seq !== loadSeq) return;
          sourceStates = { ...sourceStates, [source.id]: { status: 'error', error: err instanceof Error ? err.message : String(err) } };
        });
    }
  }

  $effect(() => {
    loadAllSources(spec, dataProvider);
  });

  const numericParamKeys = $derived.by(() => {
    const keys = new Set<string>();
    if (initialParams) {
      for (const [k, v] of Object.entries(initialParams)) {
        if (typeof v === 'number') keys.add(k);
      }
    }
    for (const w of spec.widgets) {
      const c = w.visibleWhen;
      if (c && (c.operator === 'gt' || c.operator === 'gte' || c.operator === 'lt' || c.operator === 'lte' || typeof c.value === 'number')) {
        keys.add(c.param);
      }
    }
    return keys;
  });

  function updateParam(key: string, value: GpuiSurfaceParamValue): void {
    let next: GpuiSurfaceParamValue = value;
    if (typeof value === 'string' && numericParamKeys.has(key)) {
      const trimmed = value.trim();
      if (trimmed !== '' && Number.isFinite(Number(trimmed))) next = Number(trimmed);
    }
    params = { ...params, [key]: next };
  }

  const paramKeys = $derived.by(() => {
    const keys = new Set<string>();
    if (initialParams) {
      for (const key of Object.keys(initialParams)) keys.add(key);
    }
    for (const widget of spec.widgets) {
      if (widget.visibleWhen?.param) keys.add(widget.visibleWhen.param);
    }
    return [...keys];
  });

  const widgetMap = $derived.by(() => {
    const map = new Map<string, GpuiSurfaceWidget>();
    for (const widget of spec.widgets) map.set(widget.id, widget);
    return map;
  });

  function extractChildIds(widget: GpuiSurfaceWidget): string[] {
    const raw = Array.isArray(widget.props['widgetIds']) ? widget.props['widgetIds'] : widget.props['children'];
    if (!Array.isArray(raw)) return [];
    return raw.filter((item): item is string => typeof item === 'string');
  }

  const rootWidgets = $derived.by(() => {
    const referenced = new Set<string>();
    for (const w of spec.widgets) {
      if (w.type === 'stack-container') {
        for (const id of extractChildIds(w)) referenced.add(id);
      }
    }
    const reachable = new Set<string>();
    const mark = (w: GpuiSurfaceWidget, depth: number, visited: readonly string[]): void => {
      if (depth > MAX_CONTAINER_DEPTH || visited.includes(w.id)) return;
      reachable.add(w.id);
      if (w.type === 'stack-container') {
        for (const cid of extractChildIds(w)) {
          const child = widgetMap.get(cid);
          if (child) mark(child, depth + 1, [...visited, w.id]);
        }
      }
    };
    const candidates = spec.widgets.filter((w) => !referenced.has(w.id));
    for (const c of candidates) mark(c, 0, []);
    return spec.widgets.filter((w) => !referenced.has(w.id) || !reachable.has(w.id));
  });

  function readPropString(props: GpuiJsonObject, key: string, fallback = ''): string {
    const value = props[key];
    return typeof value === 'string' ? value : fallback;
  }

  function extractColumns(props: GpuiJsonObject, rows: readonly Record<string, unknown>[]): GpuiSurfaceColumnSpec[] {
    const raw = props['columns'];
    if (Array.isArray(raw)) {
      const parsed: GpuiSurfaceColumnSpec[] = [];
      for (const item of raw) {
        if (typeof item === 'string') {
          parsed.push({ key: item, label: item });
        } else if (typeof item === 'object' && item !== null) {
          const rawKey = Reflect.get(item, 'key');
          const key = typeof rawKey === 'string' ? rawKey : Reflect.get(item, 'field');
          const label = Reflect.get(item, 'label');
          if (typeof key === 'string') {
            parsed.push({
              key,
              label: typeof label === 'string' ? label : key,
            });
          }
        }
      }
      if (parsed.length > 0) return parsed;
    }
    const first = rows[0];
    if (!first) return [];
    return Object.keys(first)
      .slice(0, 6)
      .map((key) => ({ key, label: key }));
  }

  function extractFields(props: GpuiJsonObject, record: Record<string, unknown> | null): GpuiSurfaceFieldSpec[] {
    const raw = props['fields'];
    if (Array.isArray(raw)) {
      const parsed: GpuiSurfaceFieldSpec[] = [];
      for (const item of raw) {
        if (typeof item === 'string') {
          parsed.push({ key: item, label: item });
        } else if (typeof item === 'object' && item !== null) {
          const key = Reflect.get(item, 'key');
          const label = Reflect.get(item, 'label');
          if (typeof key === 'string') {
            parsed.push({
              key,
              label: typeof label === 'string' ? label : key,
            });
          }
        }
      }
      if (parsed.length > 0) return parsed;
    }
    if (!record) return [];
    return Object.keys(record).map((key) => ({ key, label: key }));
  }

  function resolveWidgetValue(widget: GpuiSurfaceWidget): {
    readonly status: 'unbound' | 'loading' | 'error' | 'ready';
    readonly value?: unknown;
    readonly error?: string;
  } {
    const binding = widget.binding;
    if (!binding) return { status: 'unbound' };
    const state = sourceStates[binding.sourceId];
    if (!state || state.status === 'loading') return { status: 'loading' };
    if (state.status === 'error') {
      return { status: 'error', error: state.error ?? 'Failed to load data source' };
    }
    const source = spec.dataSources.find((s) => s.id === binding.sourceId);
    const ptr = binding.pointer?.trim() ?? '';
    if (
      source?.type === 'resource-list' &&
      typeof state.payload === 'object' &&
      state.payload !== null &&
      Object.hasOwn(state.payload, 'data')
    ) {
      const normalized = {
        ...(state.payload as Record<string, unknown>),
        items: Reflect.get(state.payload, 'data'),
      };
      const value = !ptr || ptr === '/' ? normalized : resolveGpuiJsonPointer(normalized, ptr);
      return { status: 'ready', value };
    }
    if (
      source?.type === 'resource-one' &&
      typeof state.payload === 'object' &&
      state.payload !== null &&
      Object.hasOwn(state.payload, 'data')
    ) {
      const inner = Reflect.get(state.payload, 'data');
      const value = !ptr || ptr === '/' || ptr === '/data'
        ? inner
        : resolveGpuiJsonPointer(inner, ptr);
      return { status: 'ready', value };
    }
    const value = ptr
      ? resolveGpuiJsonPointer(state.payload, ptr)
      : state.payload;
    return { status: 'ready', value };
  }

  function asRecordArray(value: unknown): Record<string, unknown>[] {
    if (Array.isArray(value)) {
      return value.filter(
        (item): item is Record<string, unknown> => typeof item === 'object' && item !== null,
      );
    }
    if (typeof value === 'object' && value !== null && Object.hasOwn(value, 'data')) {
      const inner = Reflect.get(value, 'data');
      if (Array.isArray(inner)) {
        return inner.filter(
          (item): item is Record<string, unknown> => typeof item === 'object' && item !== null,
        );
      }
    }
    return [];
  }

  function asRecord(value: unknown): Record<string, unknown> | null {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
    return value as Record<string, unknown>;
  }

  function formatScalar(value: unknown): string {
    if (value === null || value === undefined) return '—';
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
      return String(value);
    }
    try {
      return JSON.stringify(value);
    } catch {
      return '[Object]';
    }
  }

  function spanWidthPercent(widget: GpuiSurfaceWidget): string {
    const span = widget.placement?.columnSpan ?? 12;
    const clamped = Math.max(1, Math.min(12, span));
    if (clamped >= 12) return '100%';
    return `${Math.round((clamped / 12) * 1000) / 10}%`;
  }

  function gapPixels(): string {
    if (spec.layout.gap === 'sm') return '8px';
    if (spec.layout.gap === 'lg') return '20px';
    return '12px';
  }
</script>

{#snippet renderWidget(widget: GpuiSurfaceWidget, depth: number, visited: readonly string[])}
  {#if depth <= MAX_CONTAINER_DEPTH && !visited.includes(widget.id) && evaluateGpuiVisibility(widget.visibleWhen, params)}
    {@const resolved = resolveWidgetValue(widget)}
    {@const widthStyle = `width: ${spanWidthPercent(widget)};`}
    {#if widget.type === 'stack-container'}
      {@const direction = readPropString(widget.props, 'direction', 'column') === 'row' ? 'row' : 'column'}
      {@const title = readPropString(widget.props, 'title')}
      <div
        class={direction === 'row' ? 'widget-card stack-row' : 'widget-card stack-col'}
        style={widthStyle}
        data-svadmin-component="SurfaceStack"
        data-testid={`gpui-surface-widget-${widget.id}`}
      >
        {#if title}
          <div class="widget-title">{title}</div>
        {/if}
        {#each extractChildIds(widget) as childId (childId)}
          {@const child = widgetMap.get(childId)}
          {#if child}
            {@render renderWidget(child, depth + 1, [...visited, widget.id])}
          {/if}
        {/each}
      </div>
    {:else if widget.type === 'metric'}
      {@const label = readPropString(widget.props, 'label', readPropString(widget.props, 'title', widget.id))}
      {@const fallbackVal = widget.props['value']}
      <div
        class="widget-card metric-card"
        style={widthStyle}
        data-svadmin-component="SurfaceMetric"
        data-testid={`gpui-surface-widget-${widget.id}`}
      >
        <div class="metric-label">{label}</div>
        <div class="metric-value">
          {#if resolved.status === 'loading'}
            Loading…
          {:else if resolved.status === 'error'}
            {resolved.error}
          {:else if resolved.status === 'ready'}
            {formatScalar(resolved.value)}
          {:else}
            {formatScalar(fallbackVal)}
          {/if}
        </div>
      </div>
    {:else if widget.type === 'data-table' || widget.type === 'resource-table'}
      {@const title = readPropString(widget.props, 'title', widget.id)}
      {@const rows = resolved.status === 'ready' ? asRecordArray(resolved.value) : []}
      {@const columns = extractColumns(widget.props, rows)}
      <div
        class="widget-card table-card"
        style={widthStyle}
        data-svadmin-component="SurfaceTable"
        data-testid={`gpui-surface-widget-${widget.id}`}
      >
        <div class="widget-title">{title}</div>
        {#if resolved.status === 'loading'}
          <div class="state-text">Loading…</div>
        {:else if resolved.status === 'error'}
          <div class="error-text">{resolved.error}</div>
        {:else if rows.length === 0}
          <div class="state-text">No records</div>
        {:else}
          <div class="grid-header">
            {#each columns as column (column.key)}
              <div class="grid-cell grid-head-text">{column.label}</div>
            {/each}
          </div>
          <div class="grid-body">
            {#each rows as row, rowIndex (Object.hasOwn(row, 'id') ? `id:${String(row['id'])}` : `idx:${rowIndex}`)}
              <div class="grid-row" data-testid={`gpui-surface-row-${widget.id}-${rowIndex}`}>
                {#each columns as column (column.key)}
                  <div class="grid-cell grid-body-text">{formatScalar(row[column.key])}</div>
                {/each}
              </div>
            {/each}
          </div>
        {/if}
      </div>
    {:else if widget.type === 'key-value' || widget.type === 'resource-detail'}
      {@const title = readPropString(widget.props, 'title', widget.id)}
      {@const record = resolved.status === 'ready' ? asRecord(resolved.value) : null}
      {@const fields = extractFields(widget.props, record)}
      <div
        class="widget-card kv-card"
        style={widthStyle}
        data-svadmin-component="SurfaceDetail"
        data-testid={`gpui-surface-widget-${widget.id}`}
      >
        <div class="widget-title">{title}</div>
        {#if resolved.status === 'loading'}
          <div class="state-text">Loading…</div>
        {:else if resolved.status === 'error'}
          <div class="error-text">{resolved.error}</div>
        {:else if !record}
          <div class="state-text">No detail data</div>
        {:else}
          {#each fields as field (field.key)}
            <div class="kv-row">
              <div class="kv-label">{field.label}</div>
              <div class="kv-value">{formatScalar(record[field.key])}</div>
            </div>
          {/each}
        {/if}
      </div>
    {:else if widget.type === 'callout' || widget.type === 'text'}
      {@const title = readPropString(widget.props, 'title')}
      {@const content =
        readPropString(widget.props, 'content') || readPropString(widget.props, 'text')}
      <div
        class="widget-card callout-card"
        style={widthStyle}
        data-svadmin-component="SurfaceCallout"
        data-testid={`gpui-surface-widget-${widget.id}`}
      >
        {#if title}
          <div class="widget-title">{title}</div>
        {/if}
        <div class="callout-body">{content}</div>
      </div>
    {:else}
      <div
        class="widget-card"
        style={widthStyle}
        data-svadmin-component="SurfaceFallback"
        data-testid={`gpui-surface-widget-${widget.id}`}
      >
        <div class="widget-title">{readPropString(widget.props, 'title', widget.type)}</div>
        <div class="state-text">Unsupported GPUI widget type: {widget.type}</div>
      </div>
    {/if}
  {/if}
{/snippet}

<div
  class="surface-root"
  style={`${palette ? `${paletteToInlineStyle(palette)}; ` : ''}gap: ${gapPixels()};`}
  data-svadmin-component="GpuiSurfaceRenderer"
  data-svadmin-surface={spec.surfaceId}
  data-testid="gpui-surface-renderer"
>
  <div class="surface-header">
    <div class="surface-title" data-testid="gpui-surface-title">{spec.title}</div>
    <button
      type="button"
      class="refresh-btn"
      data-testid="gpui-surface-refresh"
      onclick={() => loadAllSources(spec, dataProvider)}
    >
      Refresh
    </button>
  </div>

  {#if paramKeys.length > 0}
    <div class="params-bar" data-testid="gpui-surface-params-bar">
      {#each paramKeys as key (key)}
        {@const value = params[key]}
        <div class="param-item">
          <div class="param-label">{key}</div>
          {#if typeof value === 'boolean'}
            <button
              type="button"
              class={value ? 'param-toggle param-toggle-on' : 'param-toggle'}
              data-testid={`gpui-surface-param-${key}`}
              onclick={() => updateParam(key, !value)}
            >
              {value ? 'true' : 'false'}
            </button>
          {:else}
            <input
              class="param-input"
              type="text"
              aria-label={`Parameter ${key}`}
              data-testid={`gpui-surface-param-${key}`}
              value={value === null || value === undefined ? '' : String(value)}
              oninput={(event) => updateParam(key, readGpuiInputValue(event))}
            />
          {/if}
        </div>
      {/each}
    </div>
  {/if}

  <div class="surface-grid" style={`gap: ${gapPixels()};`}>
    {#each rootWidgets as widget (widget.id)}
      {@render renderWidget(widget, 0, [])}
    {/each}
  </div>
</div>

<style>
  .surface-root {
    display: flex;
    flex-direction: column;
    width: 100%;
    padding: 16px;
    background-color: var(--sv-gpui-bg);
    color: var(--sv-gpui-ink);
  }

  .surface-header {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding-bottom: 10px;
    border-bottom-width: 1px;
    border-bottom-style: solid;
    border-bottom-color: var(--sv-gpui-border);
  }

  .surface-title {
    font-size: 18px;
    font-weight: 600;
    color: var(--sv-gpui-ink);
  }

  .refresh-btn {
    padding: 6px 12px;
    font-size: 12px;
    color: var(--sv-gpui-ink);
    background-color: var(--sv-gpui-raised);
    border-width: 1px;
    border-style: solid;
    border-color: var(--sv-gpui-border);
    border-radius: 4px;
  }

  .refresh-btn:hover {
    background-color: var(--sv-gpui-raised-hover);
  }

  .params-bar {
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
    gap: 10px;
    padding: 10px 12px;
    background-color: var(--sv-gpui-panel);
    border-width: 1px;
    border-style: solid;
    border-color: var(--sv-gpui-border);
    border-radius: 4px;
  }

  .param-item {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 6px;
  }

  .param-label {
    font-size: 12px;
    font-weight: 600;
    color: var(--sv-gpui-muted);
  }

  .param-input {
    width: 140px;
    padding: 4px 8px;
    font-size: 12px;
    color: var(--sv-gpui-ink);
    background-color: var(--sv-gpui-bg);
    border-width: 1px;
    border-style: solid;
    border-color: var(--sv-gpui-border);
    border-radius: 4px;
  }

  .param-toggle {
    padding: 4px 10px;
    font-size: 12px;
    color: var(--sv-gpui-muted);
    background-color: var(--sv-gpui-raised);
    border-width: 1px;
    border-style: solid;
    border-color: var(--sv-gpui-border);
    border-radius: 4px;
  }

  .param-toggle-on {
    color: var(--sv-gpui-success);
    background-color: var(--sv-gpui-success-wash);
    border-width: 1px;
    border-style: solid;
    border-color: var(--sv-gpui-success);
  }

  .surface-grid {
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
    align-items: stretch;
    width: 100%;
  }

  .widget-card {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px;
    background-color: var(--sv-gpui-panel);
    border-width: 1px;
    border-style: solid;
    border-color: var(--sv-gpui-border);
    border-radius: 6px;
  }

  .stack-row {
    flex-direction: row;
    flex-wrap: wrap;
  }

  .stack-col {
    flex-direction: column;
  }

  .widget-title {
    font-size: 14px;
    font-weight: 600;
    color: var(--sv-gpui-ink);
  }

  .metric-card {
    gap: 4px;
  }

  .metric-label {
    font-size: 12px;
    color: var(--sv-gpui-muted);
  }

  .metric-value {
    font-size: 24px;
    font-weight: 700;
    color: var(--sv-gpui-ink);
  }

  .table-card {
    overflow: hidden;
  }

  .grid-header {
    display: flex;
    flex-direction: row;
    padding: 6px 8px;
    background-color: var(--sv-gpui-bg);
    border-bottom-width: 1px;
    border-bottom-style: solid;
    border-bottom-color: var(--sv-gpui-border);
  }

  .grid-body {
    display: flex;
    flex-direction: column;
  }

  .grid-row {
    display: flex;
    flex-direction: row;
    padding: 6px 8px;
    border-bottom-width: 1px;
    border-bottom-style: solid;
    border-bottom-color: var(--sv-gpui-border);
  }

  .grid-cell {
    flex: 1;
    padding-left: 4px;
    padding-right: 4px;
    overflow: hidden;
  }

  .grid-head-text {
    font-size: 12px;
    font-weight: 600;
    color: var(--sv-gpui-muted);
  }

  .grid-body-text {
    font-size: 13px;
    color: var(--sv-gpui-ink);
  }

  .kv-row {
    display: flex;
    flex-direction: row;
    gap: 12px;
    padding: 6px 0px;
    border-bottom-width: 1px;
    border-bottom-style: solid;
    border-bottom-color: var(--sv-gpui-border);
  }

  .kv-label {
    width: 140px;
    font-size: 12px;
    font-weight: 600;
    color: var(--sv-gpui-muted);
  }

  .kv-value {
    flex: 1;
    font-size: 13px;
    color: var(--sv-gpui-ink);
  }

  .callout-card {
    background-color: var(--sv-gpui-accent-wash);
    border-width: 1px;
    border-style: solid;
    border-color: var(--sv-gpui-border-strong);
  }

  .callout-body {
    font-size: 13px;
    color: var(--sv-gpui-ink);
  }

  .state-text {
    font-size: 13px;
    color: var(--sv-gpui-muted);
  }

  .error-text {
    font-size: 13px;
    color: var(--sv-gpui-danger);
  }
</style>
