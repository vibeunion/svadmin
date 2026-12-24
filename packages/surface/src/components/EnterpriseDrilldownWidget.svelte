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
  <section class="svadmin-ent-widget rounded-[4px] border border-border bg-card px-4 py-3.5 text-foreground" data-surface-widget="steps-progress" data-widget-id={widgetId}>
    {#if sp.title}<h3 class="svadmin-ent-widget__title mt-0 mb-2 text-sm font-semibold">{sp.title}</h3>{/if}
    <ol class="svadmin-ent-steps m-0 flex list-none flex-wrap gap-3 p-0">
      {#each sp.steps as step, idx (step.key)}
        {@const status = step.status ?? (idx < sp.currentStep ? 'finish' : idx === sp.currentStep ? 'process' : 'wait')}
        {@const badgeClass = status === 'error'
          ? 'border-destructive bg-destructive text-destructive-foreground'
          : status === 'process' || status === 'finish'
            ? 'border-primary bg-primary text-primary-foreground'
            : 'border-border bg-transparent text-foreground'}
        <li class="svadmin-ent-steps__item flex flex-[1_1_8rem] items-start gap-2" data-step-status={status}>
          <span class="svadmin-ent-steps__badge inline-grid size-[22px] shrink-0 place-items-center rounded-full border text-xs font-semibold {badgeClass}">{idx + 1}</span>
          <div class="svadmin-ent-steps__body flex flex-col gap-0.5 text-xs">
            <strong class="svadmin-ent-steps__label font-medium text-foreground">{step.label}</strong>
            {#if step.description}<span class="svadmin-ent-steps__desc text-muted-foreground">{step.description}</span>{/if}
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
  <section class="svadmin-ent-widget rounded-[4px] border border-border bg-card px-4 py-3.5 text-foreground" data-surface-widget="audit-timeline" data-widget-id={widgetId}>
    {#if tl.title}<h3 class="svadmin-ent-widget__title mt-0 mb-2 text-sm font-semibold">{tl.title}</h3>{/if}
    <ul class="svadmin-ent-timeline m-0 flex list-none flex-col gap-2 p-0">
      {#each items as ev (ev.id)}
        <li class="svadmin-ent-timeline__item flex items-start gap-2 text-[13px]" data-tone={ev.tone ?? 'neutral'}>
          <span class="svadmin-ent-timeline__dot mt-1.5 size-2 shrink-0 rounded-full bg-primary" aria-hidden="true"></span>
          <div class="svadmin-ent-timeline__content min-w-0 flex-1">
            <div class="svadmin-ent-timeline__row flex justify-between gap-2">
              <strong>{ev.title}</strong>
              <time class="svadmin-ent-timeline__time mt-0.5 text-xs text-muted-foreground">{ev.timestamp}</time>
            </div>
            {#if ev.detail}<p class="svadmin-ent-timeline__detail mt-0.5 mb-0 text-xs text-muted-foreground">{ev.detail}</p>{/if}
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
  <section class="svadmin-ent-widget rounded-[4px] border border-border bg-card px-4 py-3.5 text-foreground" data-surface-widget="scatter-chart" data-widget-id={widgetId} data-domain-padding={padRatio}>
    <h3 class="svadmin-ent-widget__title mt-0 mb-2 text-sm font-semibold">{sc.title}</h3>
    <svg viewBox="0 0 360 180" class="svadmin-ent-svg block h-auto w-full" role="img" aria-label={sc.title}>
      <rect x="24" y="12" width="320" height="144" fill="none" stroke="var(--border)" stroke-width="1" />
      {#each pts as pt (pt.idx)}
        {@const cx = 24 + ((pt.x - xDom.min) / xDom.span) * 320}
        {@const cy = 156 - ((pt.y - yDom.min) / yDom.span) * 144}
        <circle
          {cx}
          {cy}
          r="5"
          class="svadmin-ent-scatter-pt cursor-pointer fill-primary opacity-85 transition-opacity hover:opacity-100"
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
  <section class="svadmin-ent-widget rounded-[4px] border border-border bg-card px-4 py-3.5 text-foreground" data-surface-widget="area-chart" data-widget-id={widgetId}>
    <h3 class="svadmin-ent-widget__title mt-0 mb-2 text-sm font-semibold">{ac.title}</h3>
    <svg viewBox="0 0 360 170" class="svadmin-ent-svg block h-auto w-full" role="img" aria-label={ac.title}>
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
  <section class="svadmin-ent-widget rounded-[4px] border border-border bg-card px-4 py-3.5 text-foreground" data-surface-widget="stacked-bar-chart" data-widget-id={widgetId}>
    <h3 class="svadmin-ent-widget__title mt-0 mb-2 text-sm font-semibold">{sb.title}</h3>
    <div class="svadmin-ent-stacked flex flex-col gap-1.5">
      {#each rows as row, rIdx (rIdx)}
        <button type="button" class="svadmin-ent-stacked__row flex cursor-pointer items-center gap-2 border-0 bg-transparent py-0.5 text-start text-inherit" onclick={() => onSelectRecord?.(row)}>
          <span class="svadmin-ent-stacked__cat w-22 truncate text-xs">{String(row[sb.categoryField] ?? rIdx)}</span>
          <span class="svadmin-ent-stacked__bar flex h-3.5 flex-1 overflow-hidden rounded-[2px] bg-muted">
            {#each sb.seriesFields as sf, sIdx (sf)}
              {@const pct = (Math.max(0, Number(row[sf] ?? 0)) / maxTotal) * 100}
              <span
                class="svadmin-ent-stacked__seg h-full bg-primary"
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
  <section class="svadmin-ent-widget rounded-[4px] border border-border bg-card px-4 py-3.5 text-foreground" data-surface-widget="inline-editable-table" data-widget-id={widgetId}>
    <div class="svadmin-ent-edit__head flex items-center justify-between gap-2">
      <h3 class="svadmin-ent-widget__title m-0 text-sm font-semibold">{et.title}</h3>
      <button type="button" class="svadmin-ent-btn cursor-pointer rounded-[2px] border border-border bg-muted px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted/80" data-testid="surface-editable-submit-{widgetId}" onclick={() => submitInlineEdits(et)}>
        {et.submitLabel ?? 'Save Changes'}
      </button>
    </div>
    <div class="svadmin-ent-edit__wrap mt-1.5 overflow-x-auto">
      <table class="svadmin-ent-edit__table w-full border-collapse text-xs">
        <thead>
          <tr>{#each et.columns as col (col.field)}<th class="border-b border-border px-2 py-1.5 text-start font-medium text-muted-foreground">{col.label}</th>{/each}</tr>
        </thead>
        <tbody>
          {#each rows as row, rIdx (rIdx)}
            <tr>
              {#each et.columns as col (col.field)}
                {@const cellKey = `${rIdx}:${col.field}`}
                {@const val = cellDrafts[cellKey] ?? String(row[col.field] ?? '')}
                <td class="border-b border-border px-2 py-1.5 text-start">
                  {#if col.editable !== false}
                    <input
                      type={col.kind === 'number' ? 'number' : 'text'}
                      class="svadmin-ent-edit__input w-full min-w-18 rounded-[2px] border border-border bg-background px-1.5 py-0.5 text-xs text-foreground focus:border-primary focus:outline-none"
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
  <div class="svadmin-ent-drilldown rounded-[4px] border border-border bg-card px-4 py-3.5 text-foreground" data-surface-widget={widgetType} data-widget-id={widgetId} data-open={overlayOpen ? 'true' : 'false'}>
    <div class="svadmin-ent-drilldown__bar flex items-center justify-between gap-2">
      <div>
        <strong class="svadmin-ent-widget__title text-sm font-semibold">{ov.title}</strong>
        {#if ov.subtitle || ov.description}
          <p class="svadmin-ent-drilldown__sub mt-0.5 mb-0 text-xs text-muted-foreground">{ov.subtitle ?? ov.description}</p>
        {/if}
      </div>
      <button
        type="button"
        class="svadmin-ent-btn cursor-pointer rounded-[2px] border border-border bg-muted px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted/80"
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
        class="svadmin-ent-drilldown__panel mt-3 flex flex-col gap-2.5 border-t border-dashed border-border pt-3"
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
