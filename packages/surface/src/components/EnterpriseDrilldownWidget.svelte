<script lang="ts">
  import { untrack } from 'svelte';
  import type { SurfaceWidgetRendererProps } from '../catalog.js';
  import type {
    AreaChartWidgetProps,
    AuditTimelineWidgetProps,
    DrawerBlockWidgetProps,
    InlineEditableTableWidgetProps,
    ModalBlockWidgetProps,
    ScatterChartWidgetProps,
    StackedBarChartWidgetProps,
    StepsProgressWidgetProps,
  } from '../enterprise-drilldown-definitions.js';
  import type { JsonObject, JsonPrimitive } from '../types.js';

  let {
    widgetId,
    widgetType,
    props,
    data,
    onSelectRecord,
    onSubmitValues,
    renderChildWidgets,
  }: SurfaceWidgetRendererProps = $props();

  const rows = $derived<readonly JsonObject[]>(
    Array.isArray(data) ? (data as readonly JsonObject[]) : [],
  );

  // Overlay open state for drawer-block & modal-block
  let overlayOpen = $state<boolean>(
    untrack(() => Boolean((props as { defaultOpen?: boolean }).defaultOpen)),
  );

  // Inline editable cell overrides keyed by `${rowIndex}:${field}`
  let cellDrafts = $state<Record<string, string>>({});

  function computePaddedDomain(values: readonly number[], padRatio = 0.08): { min: number; max: number; span: number } {
    if (values.length === 0) return { min: 0, max: 1, span: 1 };
    const rawMin = Math.min(...values);
    const rawMax = Math.max(...values);
    const baseSpan = rawMax - rawMin || Math.max(1, Math.abs(rawMax) * 0.2);
    const pad = baseSpan * Math.max(0.02, Math.min(0.25, padRatio));
    const min = rawMin - pad;
    const max = rawMax + pad;
    return { min, max, span: max - min || 1 };
  }

  function submitInlineEdits(tableProps: InlineEditableTableWidgetProps): void {
    const keyField = tableProps.rowKeyField ?? tableProps.columns[0]?.field ?? 'id';
    const patchPayload: Record<string, JsonPrimitive> = {};
    for (const [compositeKey, val] of Object.entries(cellDrafts)) {
      const [rStr, field] = compositeKey.split(':');
      const rIdx = Number(rStr);
      const row = rows[rIdx];
      if (!row || !field) continue;
      const col = tableProps.columns.find((c) => c.field === field);
      const rowId = String(row[keyField] ?? rIdx);
      patchPayload[`${rowId}.${field}`] = col?.kind === 'number' ? Number(val) || 0 : val;
    }
    onSubmitValues?.(patchPayload);
  }
</script>

{#if widgetType === 'steps-progress'}
  {@const sp = props as unknown as StepsProgressWidgetProps}
  <section class="svadmin-ent-widget" data-surface-widget="steps-progress" data-widget-id={widgetId}>
    {#if sp.title}<h3 class="svadmin-ent-widget__title">{sp.title}</h3>{/if}
    <ol class="svadmin-ent-steps">
      {#each sp.steps as step, idx (step.key)}
        {@const status = step.status ?? (idx < sp.currentStep ? 'finish' : idx === sp.currentStep ? 'process' : 'wait')}
        <li class="svadmin-ent-steps__item" data-step-status={status}>
          <span class="svadmin-ent-steps__badge">{idx + 1}</span>
          <div class="svadmin-ent-steps__body">
            <strong class="svadmin-ent-steps__label">{step.label}</strong>
            {#if step.description}<span class="svadmin-ent-steps__desc">{step.description}</span>{/if}
          </div>
        </li>
      {/each}
    </ol>
  </section>

{:else if widgetType === 'audit-timeline'}
  {@const tl = props as unknown as AuditTimelineWidgetProps}
  {@const items = tl.items ?? rows.map((r, i) => ({
    id: String(r['id'] ?? i),
    timestamp: String(r[tl.timeField ?? 'timestamp'] ?? ''),
    title: String(r[tl.titleField ?? 'title'] ?? ''),
    detail: tl.actorField && r[tl.actorField] ? String(r[tl.actorField]) : undefined,
    tone: 'neutral' as const,
  }))}
  <section class="svadmin-ent-widget" data-surface-widget="audit-timeline" data-widget-id={widgetId}>
    {#if tl.title}<h3 class="svadmin-ent-widget__title">{tl.title}</h3>{/if}
    <ul class="svadmin-ent-timeline">
      {#each items as ev (ev.id)}
        <li class="svadmin-ent-timeline__item" data-tone={ev.tone ?? 'neutral'}>
          <span class="svadmin-ent-timeline__dot" aria-hidden="true"></span>
          <div class="svadmin-ent-timeline__content">
            <div class="svadmin-ent-timeline__row">
              <strong>{ev.title}</strong>
              <time class="svadmin-ent-timeline__time">{ev.timestamp}</time>
            </div>
            {#if ev.detail}<p class="svadmin-ent-timeline__detail">{ev.detail}</p>{/if}
          </div>
        </li>
      {/each}
    </ul>
  </section>

{:else if widgetType === 'scatter-chart'}
  {@const sc = props as unknown as ScatterChartWidgetProps}
  {@const padRatio = sc.domainPaddingRatio ?? 0.08}
  {@const pts = rows.map((r, idx) => ({
    idx,
    raw: r,
    x: Number(r[sc.xField] ?? 0),
    y: Number(r[sc.yField] ?? 0),
    label: sc.labelField ? String(r[sc.labelField] ?? '') : `${r[sc.xField]}, ${r[sc.yField]}`,
  })).filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y))}
  {@const xDom = computePaddedDomain(pts.map((p) => p.x), padRatio)}
  {@const yDom = computePaddedDomain(pts.map((p) => p.y), padRatio)}
  <section class="svadmin-ent-widget" data-surface-widget="scatter-chart" data-widget-id={widgetId} data-domain-padding={padRatio}>
    <h3 class="svadmin-ent-widget__title">{sc.title}</h3>
    <svg viewBox="0 0 360 180" class="svadmin-ent-svg" role="img" aria-label={sc.title}>
      <rect x="24" y="12" width="320" height="144" fill="none" stroke="var(--border)" stroke-width="1" />
      {#each pts as pt (pt.idx)}
        {@const cx = 24 + ((pt.x - xDom.min) / xDom.span) * 320}
        {@const cy = 156 - ((pt.y - yDom.min) / yDom.span) * 144}
        <circle
          {cx}
          {cy}
          r="5"
          class="svadmin-ent-scatter-pt"
          data-scatter-point={pt.idx}
          role="button"
          tabindex="0"
          aria-label={pt.label}
          onclick={() => onSelectRecord?.(pt.raw)}
          onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelectRecord?.(pt.raw); } }}
        >
          <title>{pt.label}</title>
        </circle>
      {/each}
    </svg>
  </section>

{:else if widgetType === 'area-chart'}
  {@const ac = props as unknown as AreaChartWidgetProps}
  {@const vals = rows.map((r) => Number(r[ac.yField] ?? 0)).filter(Number.isFinite)}
  {@const yDom = computePaddedDomain(vals, 0.06)}
  {@const coords = rows.map((r, i) => {
    const x = 20 + (rows.length <= 1 ? 160 : (i / (rows.length - 1)) * 320);
    const y = 154 - ((Number(r[ac.yField] ?? 0) - yDom.min) / yDom.span) * 136;
    return { x, y, raw: r };
  })}
  {@const linePts = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ')}
  {@const polyPts = coords.length > 0 ? `20,154 ${linePts} ${coords.at(-1)?.x.toFixed(1) ?? '340'},154` : ''}
  <section class="svadmin-ent-widget" data-surface-widget="area-chart" data-widget-id={widgetId}>
    <h3 class="svadmin-ent-widget__title">{ac.title}</h3>
    <svg viewBox="0 0 360 170" class="svadmin-ent-svg" role="img" aria-label={ac.title}>
      {#if polyPts}
        <polygon points={polyPts} fill="var(--primary)" fill-opacity={ac.fillOpacity ?? 0.2} />
        <polyline points={linePts} fill="none" stroke="var(--primary)" stroke-width="2" />
      {/if}
      {#each coords as c, idx (idx)}
        <circle
          cx={c.x}
          cy={c.y}
          r="3.5"
          fill="var(--primary)"
          role="button"
          tabindex="0"
          aria-label="{ac.title} point {idx + 1}"
          onclick={() => onSelectRecord?.(c.raw)}
          onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelectRecord?.(c.raw); } }}
        />
      {/each}
    </svg>
  </section>

{:else if widgetType === 'stacked-bar-chart'}
  {@const sb = props as unknown as StackedBarChartWidgetProps}
  {@const totals = rows.map((r) => sb.seriesFields.reduce((acc, f) => acc + Math.max(0, Number(r[f] ?? 0)), 0))}
  {@const maxTotal = Math.max(1, ...totals)}
  <section class="svadmin-ent-widget" data-surface-widget="stacked-bar-chart" data-widget-id={widgetId}>
    <h3 class="svadmin-ent-widget__title">{sb.title}</h3>
    <div class="svadmin-ent-stacked">
      {#each rows as row, rIdx (rIdx)}
        <button type="button" class="svadmin-ent-stacked__row" onclick={() => onSelectRecord?.(row)}>
          <span class="svadmin-ent-stacked__cat">{String(row[sb.categoryField] ?? rIdx)}</span>
          <span class="svadmin-ent-stacked__bar">
            {#each sb.seriesFields as sf, sIdx (sf)}
              {@const pct = (Math.max(0, Number(row[sf] ?? 0)) / maxTotal) * 100}
              <span
                class="svadmin-ent-stacked__seg"
                data-series={sf}
                style="width:{pct.toFixed(2)}%;opacity:{Math.max(0.35, 1 - sIdx * 0.18)};"
              ></span>
            {/each}
          </span>
        </button>
      {/each}
    </div>
  </section>

{:else if widgetType === 'inline-editable-table'}
  {@const et = props as unknown as InlineEditableTableWidgetProps}
  <section class="svadmin-ent-widget" data-surface-widget="inline-editable-table" data-widget-id={widgetId}>
    <div class="svadmin-ent-edit__head">
      <h3 class="svadmin-ent-widget__title">{et.title}</h3>
      <button type="button" class="svadmin-ent-btn" data-testid="surface-editable-submit-{widgetId}" onclick={() => submitInlineEdits(et)}>
        {et.submitLabel ?? 'Save Changes'}
      </button>
    </div>
    <div class="svadmin-ent-edit__wrap">
      <table class="svadmin-ent-edit__table">
        <thead>
          <tr>{#each et.columns as col (col.field)}<th>{col.label}</th>{/each}</tr>
        </thead>
        <tbody>
          {#each rows as row, rIdx (rIdx)}
            <tr>
              {#each et.columns as col (col.field)}
                {@const cellKey = `${rIdx}:${col.field}`}
                {@const val = cellDrafts[cellKey] ?? String(row[col.field] ?? '')}
                <td>
                  {#if col.editable !== false}
                    <input
                      type={col.kind === 'number' ? 'number' : 'text'}
                      class="svadmin-ent-edit__input"
                      aria-label="{col.label} row {rIdx + 1}"
                      value={val}
                      oninput={(e) => { cellDrafts = { ...cellDrafts, [cellKey]: (e.currentTarget as HTMLInputElement).value }; }}
                    />
                  {:else}
                    <span>{val}</span>
                  {/if}
                </td>
              {/each}
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </section>

{:else if widgetType === 'drawer-block' || widgetType === 'modal-block'}
  {@const isDrawer = widgetType === 'drawer-block'}
  {@const ov = props as unknown as DrawerBlockWidgetProps & ModalBlockWidgetProps}
  <div class="svadmin-ent-drilldown" data-surface-widget={widgetType} data-widget-id={widgetId} data-open={overlayOpen ? 'true' : 'false'}>
    <div class="svadmin-ent-drilldown__bar">
      <div>
        <strong class="svadmin-ent-widget__title">{ov.title}</strong>
        {#if ov.subtitle || ov.description}
          <p class="svadmin-ent-drilldown__sub">{ov.subtitle ?? ov.description}</p>
        {/if}
      </div>
      <button
        type="button"
        class="svadmin-ent-btn"
        aria-expanded={overlayOpen}
        data-testid="surface-drilldown-toggle-{widgetId}"
        onclick={() => { overlayOpen = !overlayOpen; }}
      >
        {overlayOpen ? 'Close' : (ov.triggerLabel ?? 'Inspect')}
      </button>
    </div>

    {#if overlayOpen}
      <div
        role="dialog"
        aria-label={ov.title}
        class="svadmin-ent-drilldown__panel"
        class:is-drawer={isDrawer}
        data-testid="surface-drilldown-panel-{widgetId}"
      >
        {#if renderChildWidgets && ov.widgetIds.length > 0}
          {@render renderChildWidgets(ov.widgetIds)}
        {/if}
      </div>
    {/if}
  </div>
{/if}

<style>
  .svadmin-ent-widget, .svadmin-ent-drilldown { padding: 0.875rem 1rem; border: 1px solid var(--border); border-radius: 0.625rem; background: var(--card); color: var(--foreground); }
  .svadmin-ent-widget__title { margin: 0 0 0.5rem; font-size: 0.875rem; font-weight: 600; }
  .svadmin-ent-steps { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 0.75rem; }
  .svadmin-ent-steps__item { display: flex; align-items: flex-start; gap: 0.5rem; flex: 1 1 8rem; }
  .svadmin-ent-steps__badge { display: inline-grid; place-items: center; width: 1.375rem; height: 1.375rem; border-radius: 999px; border: 1px solid var(--border); font-size: 0.75rem; font-weight: 600; }
  .svadmin-ent-steps__item[data-step-status='process'] .svadmin-ent-steps__badge,
  .svadmin-ent-steps__item[data-step-status='finish'] .svadmin-ent-steps__badge { background: var(--primary); border-color: var(--primary); color: var(--primary-foreground, #fff); }
  .svadmin-ent-steps__item[data-step-status='error'] .svadmin-ent-steps__badge { background: var(--destructive); border-color: var(--destructive); color: #fff; }
  .svadmin-ent-steps__body { display: flex; flex-direction: column; gap: 0.125rem; font-size: 0.75rem; }
  .svadmin-ent-steps__desc { color: var(--muted-foreground); }
  .svadmin-ent-timeline { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 0.5rem; }
  .svadmin-ent-timeline__item { display: flex; gap: 0.5rem; align-items: flex-start; font-size: 0.8125rem; }
  .svadmin-ent-timeline__dot { width: 0.5rem; height: 0.5rem; margin-top: 0.35rem; border-radius: 999px; background: var(--primary); flex-shrink: 0; }
  .svadmin-ent-timeline__content { flex: 1; min-width: 0; }
  .svadmin-ent-timeline__row { display: flex; justify-content: space-between; gap: 0.5rem; }
  .svadmin-ent-timeline__time, .svadmin-ent-timeline__detail { margin: 0.125rem 0 0; font-size: 0.75rem; color: var(--muted-foreground); }
  .svadmin-ent-svg { width: 100%; height: auto; display: block; }
  .svadmin-ent-scatter-pt { fill: var(--primary); fill-opacity: 0.82; cursor: pointer; }
  .svadmin-ent-scatter-pt:hover { r: 6.5; fill-opacity: 1; }
  .svadmin-ent-stacked { display: flex; flex-direction: column; gap: 0.375rem; }
  .svadmin-ent-stacked__row { display: flex; align-items: center; gap: 0.5rem; border: 0; padding: 0.125rem 0; background: transparent; color: inherit; cursor: pointer; text-align: start; }
  .svadmin-ent-stacked__cat { width: 5.5rem; font-size: 0.75rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .svadmin-ent-stacked__bar { flex: 1; height: 0.875rem; display: flex; border-radius: 0.25rem; overflow: hidden; background: var(--muted); }
  .svadmin-ent-stacked__seg { height: 100%; background: var(--primary); }
  .svadmin-ent-edit__head, .svadmin-ent-drilldown__bar { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; }
  .svadmin-ent-edit__wrap { overflow-x: auto; margin-top: 0.375rem; }
  .svadmin-ent-edit__table { width: 100%; border-collapse: collapse; font-size: 0.75rem; }
  .svadmin-ent-edit__table th, .svadmin-ent-edit__table td { padding: 0.375rem 0.5rem; border-bottom: 1px solid var(--border); text-align: start; }
  .svadmin-ent-edit__input { width: 100%; min-width: 4.5rem; padding: 0.1875rem 0.375rem; border: 1px solid var(--border); border-radius: 0.25rem; background: var(--background, transparent); color: var(--foreground); font-size: 0.75rem; }
  .svadmin-ent-btn { padding: 0.25rem 0.625rem; border: 1px solid var(--border); border-radius: 0.25rem; background: var(--muted); color: var(--foreground); font-size: 0.75rem; font-weight: 500; cursor: pointer; }
  .svadmin-ent-drilldown__sub { margin: 0.125rem 0 0; font-size: 0.75rem; color: var(--muted-foreground); }
  .svadmin-ent-drilldown__panel { margin-top: 0.75rem; padding-top: 0.75rem; border-top: 1px dashed var(--border); display: flex; flex-direction: column; gap: 0.625rem; }
</style>
