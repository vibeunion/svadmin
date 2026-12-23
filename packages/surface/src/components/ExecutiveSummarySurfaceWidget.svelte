<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import { computeFunnelStageMetrics } from '../executive-summary-definitions.js';

  let { widgetId = '', widgetType = '', props }: SurfaceWidgetRendererProps = $props();

  let copiedIndex = $state<number | null>(null);

  function copyField(val: string, idx: number): void {
    copiedIndex = idx;
    try {
      void globalThis.navigator?.clipboard?.writeText(val);
    } catch {
      // ignore in SSR / restricted contexts
    }
    setTimeout(() => {
      if (copiedIndex === idx) copiedIndex = null;
    }, 1500);
  }

  function toneBadgeClass(tone: unknown): string {
    if (tone === 'success') return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300';
    if (tone === 'warning') return 'bg-amber-500/15 text-amber-700 dark:text-amber-300';
    if (tone === 'danger') return 'bg-destructive/15 text-destructive';
    if (tone === 'info') return 'bg-primary/12 text-primary';
    return 'bg-muted text-muted-foreground';
  }

  function toneBarClass(tone: unknown): string {
    if (tone === 'success') return 'bg-emerald-500';
    if (tone === 'warning') return 'bg-amber-500';
    if (tone === 'danger') return 'bg-destructive';
    if (tone === 'info') return 'bg-primary';
    return 'bg-primary/80';
  }

  const title = $derived(typeof props['title'] === 'string' ? props['title'] : '');
</script>

{#if widgetType === 'description-list'}
  {@const rawItems = Array.isArray(props['items']) ? props['items'] : []}
  {@const cols = typeof props['columns'] === 'number' ? Math.min(3, Math.max(1, Math.trunc(props['columns']))) : 2}
  {@const bordered = props['bordered'] !== false}
  <section
    class="flex w-full min-w-0 flex-col gap-2.5 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="description-list"
    data-widget-id={widgetId}
    data-testid="surface-description-list"
  >
    {#if title}
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
    {/if}
    <dl
      class="m-0 grid gap-px overflow-hidden rounded-[2px] {bordered ? 'border border-border bg-border' : 'gap-3 bg-transparent'} {cols === 1 ? 'grid-cols-1' : cols === 3 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2'}"
    >
      {#each rawItems as rawItem, idx (idx)}
        {#if rawItem && typeof rawItem === 'object'}
          {@const item = rawItem as Record<string, unknown>}
          {@const label = String(item['label'] ?? '')}
          {@const valStr = String(item['value'] ?? '—')}
          {@const badge = typeof item['badge'] === 'string' ? item['badge'] : ''}
          {@const copyable = item['copyable'] === true}
          {@const span = typeof item['span'] === 'number' ? Math.min(cols, Math.max(1, Math.trunc(item['span']))) : 1}
          <div
            class="flex flex-col gap-1 bg-card {bordered ? 'px-3 py-2' : 'p-0'} {span === 3 ? 'sm:col-span-3' : span === 2 ? 'sm:col-span-2' : ''}"
            data-testid="surface-description-item"
          >
            <dt class="text-xs text-muted-foreground">{label}</dt>
            <dd class="m-0 flex flex-wrap items-center gap-1.5 text-sm font-medium text-foreground">
              <span class="break-all">{valStr}</span>
              {#if badge}
                <span class="inline-flex items-center rounded-[2px] px-1.5 py-0.5 text-[11px] font-medium {toneBadgeClass(item['tone'])}">
                  {badge}
                </span>
              {/if}
              {#if copyable}
                <button
                  type="button"
                  data-testid="surface-description-copy-{idx}"
                  class="ms-1 rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 text-[10px] font-normal text-muted-foreground transition-colors hover:text-foreground cursor-pointer"
                  onclick={() => copyField(valStr, idx)}
                >
                  {copiedIndex === idx ? 'Copied' : 'Copy'}
                </button>
              {/if}
            </dd>
          </div>
        {/if}
      {/each}
    </dl>
  </section>
{:else if widgetType === 'stat-group'}
  {@const rawItems = Array.isArray(props['items']) ? props['items'] : []}
  {@const cols = typeof props['columns'] === 'number' ? Math.min(4, Math.max(1, Math.trunc(props['columns']))) : Math.min(4, Math.max(1, rawItems.length))}
  <section
    class="flex w-full min-w-0 flex-col gap-2.5 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="stat-group"
    data-widget-id={widgetId}
    data-testid="surface-stat-group"
  >
    {#if title}
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
    {/if}
    <div
      class="grid divide-y divide-border sm:divide-y-0 sm:divide-x {cols === 1 ? 'grid-cols-1' : cols === 2 ? 'grid-cols-1 sm:grid-cols-2' : cols === 4 ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4' : 'grid-cols-1 sm:grid-cols-3'}"
    >
      {#each rawItems as rawItem, idx (idx)}
        {#if rawItem && typeof rawItem === 'object'}
          {@const item = rawItem as Record<string, unknown>}
          {@const delta = typeof item['delta'] === 'string' ? item['delta'] : ''}
          {@const trend = item['trend']}
          {@const hint = typeof item['hint'] === 'string' ? item['hint'] : ''}
          <div
            class="flex flex-col gap-1 py-2 first:pt-0 last:pb-0 sm:px-3 sm:py-0 sm:first:ps-0 sm:last:pe-0"
            data-testid="surface-stat-group-item"
          >
            <span class="text-xs text-muted-foreground">{String(item['label'] ?? '')}</span>
            <div class="flex flex-wrap items-baseline gap-2">
              <span class="text-xl font-semibold tabular-nums text-foreground">{String(item['value'] ?? '—')}</span>
              {#if delta}
                <span class="inline-flex items-center rounded-[2px] px-1.5 py-0.5 text-[11px] font-medium tabular-nums {toneBadgeClass(item['tone'] ?? (trend === 'up' ? 'success' : trend === 'down' ? 'danger' : 'neutral'))}">
                  {#if trend === 'up'}↑{:else if trend === 'down'}↓{/if}
                  {delta}
                </span>
              {/if}
            </div>
            {#if hint}
              <span class="text-[11px] text-muted-foreground">{hint}</span>
            {/if}
          </div>
        {/if}
      {/each}
    </div>
  </section>
{:else if widgetType === 'conversion-funnel'}
  {@const rawStages = Array.isArray(props['stages'])
    ? (props['stages'].filter((s): s is { stage: string; value: number; tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'info'; note?: string } => Boolean(s && typeof s === 'object')))
    : []}
  {@const metrics = computeFunnelStageMetrics(rawStages)}
  {@const showRates = props['showConversionRate'] !== false}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="conversion-funnel"
    data-widget-id={widgetId}
    data-testid="surface-conversion-funnel"
  >
    {#if title}
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
    {/if}
    <div class="flex flex-col gap-2">
      {#each metrics as m, idx (idx)}
        <div class="flex flex-col gap-1" data-testid="surface-funnel-stage">
          <div class="flex items-center justify-between gap-2 text-xs">
            <span class="font-medium text-foreground">{m.stage}</span>
            <div class="flex items-center gap-2 tabular-nums">
              <span class="font-semibold text-foreground">{m.value.toLocaleString()}</span>
              {#if showRates}
                <span class="rounded-[2px] px-1.5 py-0.5 text-[11px] {toneBadgeClass(m.tone)}">
                  {m.overallRatePercent}%{m.stepRatePercent !== null ? ` (step ${m.stepRatePercent}%)` : ''}
                </span>
              {/if}
            </div>
          </div>
          <div class="flex h-5 w-full items-center rounded-[2px] bg-muted/60 p-0.5">
            <div
              class="h-full rounded-[2px] transition-all duration-200 {toneBarClass(m.tone)}"
              style="width: {m.widthPercent}%"
            ></div>
          </div>
          {#if m.note}
            <span class="text-[11px] text-muted-foreground">{m.note}</span>
          {/if}
        </div>
      {/each}
    </div>
  </section>
{:else if widgetType === 'progress-list'}
  {@const rawItems = Array.isArray(props['items']) ? props['items'] : []}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="progress-list"
    data-widget-id={widgetId}
    data-testid="surface-progress-list"
  >
    {#if title}
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
    {/if}
    <div class="flex flex-col gap-2.5">
      {#each rawItems as rawItem, idx (idx)}
        {#if rawItem && typeof rawItem === 'object'}
          {@const item = rawItem as Record<string, unknown>}
          {@const val = typeof item['value'] === 'number' && Number.isFinite(item['value']) ? item['value'] : 0}
          {@const max = typeof item['max'] === 'number' && Number.isFinite(item['max']) && item['max'] > 0 ? item['max'] : 100}
          {@const pct = Math.max(0, Math.min(100, Number(((val / max) * 100).toFixed(1))))}
          {@const unit = typeof item['unit'] === 'string' ? item['unit'] : ''}
          {@const statusText = typeof item['statusText'] === 'string' ? item['statusText'] : ''}
          <div class="flex flex-col gap-1" data-testid="surface-progress-item">
            <div class="flex items-center justify-between gap-2 text-xs">
              <span class="font-medium text-foreground">{String(item['label'] ?? '')}</span>
              <div class="flex items-center gap-1.5 tabular-nums">
                {#if statusText}
                  <span class="rounded-[2px] px-1.5 py-0.5 text-[11px] {toneBadgeClass(item['tone'])}">{statusText}</span>
                {/if}
                <span class="text-muted-foreground">
                  {unit === '%' ? `${pct}%` : `${val}${unit} / ${max}${unit}`}
                </span>
              </div>
            </div>
            <div class="h-2 w-full overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
              <div class="h-full rounded-full transition-all duration-200 {toneBarClass(item['tone'])}" style="width: {pct}%"></div>
            </div>
          </div>
        {/if}
      {/each}
    </div>
  </section>
{/if}
