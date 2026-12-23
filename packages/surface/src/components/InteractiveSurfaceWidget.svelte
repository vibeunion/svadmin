<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import { computeRankedListMetrics } from '../interactive-filter-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedVal = $state<string | number | null | undefined>(undefined);

  function normalizeParamKey(raw: unknown): string {
    if (typeof raw !== 'string') return '';
    return raw.trim().replace(/^\$/u, '');
  }

  function emitParamSelection(paramRaw: unknown, nextVal: string | number | null): void {
    selectedVal = nextVal;
    const key = normalizeParamKey(paramRaw);
    if (!key) return;
    onSubmitValues?.({ [key]: nextVal });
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

  function timelineDotClass(tone: unknown, active: boolean, dotType: unknown): string {
    const hollow = dotType !== 'solid' && !active;
    if (hollow) {
      if (tone === 'success') return 'border-emerald-500 bg-card';
      if (tone === 'warning') return 'border-amber-500 bg-card';
      if (tone === 'danger') return 'border-destructive bg-card';
      return 'border-primary bg-card';
    }
    if (tone === 'success') return 'border-emerald-500 bg-emerald-500';
    if (tone === 'warning') return 'border-amber-500 bg-amber-500';
    if (tone === 'danger') return 'border-destructive bg-destructive';
    return 'border-primary bg-primary';
  }

  const title = $derived(typeof props['title'] === 'string' ? props['title'] : '');
</script>

{#if widgetType === 'segmented-filter'}
  {@const rawOpts = Array.isArray(props['options']) ? props['options'] : []}
  {@const fallbackVal = props['defaultValue'] ?? (rawOpts[0] && typeof rawOpts[0] === 'object' ? (rawOpts[0] as Record<string, unknown>)['value'] : '')}
  {@const activeVal = selectedVal !== undefined ? selectedVal : fallbackVal}
  <section
    class="flex w-full min-w-0 flex-wrap items-center justify-between gap-2.5 rounded-lg border border-border bg-card px-3.5 py-2.5 text-foreground"
    data-surface-widget="segmented-filter"
    data-widget-id={widgetId}
    data-testid="surface-segmented-filter"
  >
    {#if title}
      <span class="text-xs font-medium text-muted-foreground">{title}</span>
    {/if}
    <div
      role="radiogroup"
      aria-label={title || 'Segmented filter'}
      class="inline-flex flex-wrap items-center gap-0.5 rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] p-0.5"
    >
      {#each rawOpts as rawOpt, idx (idx)}
        {#if rawOpt && typeof rawOpt === 'object'}
          {@const opt = rawOpt as Record<string, unknown>}
          {@const val = typeof opt['value'] === 'number' ? opt['value'] : String(opt['value'] ?? '')}
          {@const isSelected = activeVal === val}
          <button
            type="button"
            role="radio"
            aria-checked={isSelected}
            data-testid="surface-segmented-option-{String(val)}"
            class="inline-flex min-h-7 items-center gap-1.5 rounded-[2px] border-0 px-2.5 text-xs transition-colors cursor-pointer {isSelected
              ? 'bg-card font-medium text-foreground shadow-xs'
              : 'bg-transparent text-muted-foreground hover:text-foreground'}"
            onclick={() => emitParamSelection(props['param'], val)}
          >
            <span>{String(opt['label'] ?? val)}</span>
            {#if typeof opt['badge'] === 'string' && opt['badge']}
              <span class="rounded-[2px] bg-primary/12 px-1 py-0.5 text-[10px] font-medium text-primary">
                {opt['badge']}
              </span>
            {/if}
          </button>
        {/if}
      {/each}
    </div>
  </section>
{:else if widgetType === 'filter-pills'}
  {@const rawOpts = Array.isArray(props['options']) ? props['options'] : []}
  {@const fallbackVal = props['defaultValue'] ?? null}
  {@const activeVal = selectedVal !== undefined ? selectedVal : fallbackVal}
  {@const allowClear = props['allowClear'] !== false}
  <section
    class="flex w-full min-w-0 flex-wrap items-center gap-2 rounded-lg border border-border bg-card px-3.5 py-2.5 text-foreground"
    data-surface-widget="filter-pills"
    data-widget-id={widgetId}
    data-testid="surface-filter-pills"
  >
    {#if title}
      <span class="me-1 text-xs font-medium text-muted-foreground">{title}</span>
    {/if}
    {#if allowClear}
      <button
        type="button"
        data-testid="surface-filter-pill-all"
        aria-pressed={activeVal === null || activeVal === ''}
        class="inline-flex h-6 items-center rounded-[2px] border-0 px-2 text-xs transition-colors cursor-pointer {activeVal === null || activeVal === ''
          ? 'bg-primary/12 font-medium text-primary'
          : 'bg-[var(--svadmin-fill-2,var(--muted))] text-muted-foreground hover:text-foreground'}"
        onclick={() => emitParamSelection(props['param'], '')}
      >
        All
      </button>
    {/if}
    {#each rawOpts as rawOpt, idx (idx)}
      {#if rawOpt && typeof rawOpt === 'object'}
        {@const opt = rawOpt as Record<string, unknown>}
        {@const val = typeof opt['value'] === 'number' ? opt['value'] : String(opt['value'] ?? '')}
        {@const isSelected = activeVal === val}
        <button
          type="button"
          aria-pressed={isSelected}
          data-testid="surface-filter-pill-{String(val)}"
          class="inline-flex h-6 items-center gap-1 rounded-[2px] border-0 px-2 text-xs transition-colors cursor-pointer {isSelected
            ? 'bg-primary/12 font-medium text-primary'
            : 'bg-[var(--svadmin-fill-2,var(--muted))] text-muted-foreground hover:text-foreground'}"
          onclick={() => emitParamSelection(props['param'], isSelected && allowClear ? '' : val)}
        >
          <span>{String(opt['label'] ?? val)}</span>
          {#if typeof opt['count'] === 'number'}
            <span class="tabular-nums opacity-75">({opt['count']})</span>
          {/if}
        </button>
      {/if}
    {/each}
  </section>
{:else if widgetType === 'ranked-list'}
  {@const rawItems = Array.isArray(props['items'])
    ? props['items'].filter(
        (it): it is {
          key?: string;
          label: string;
          value: number;
          formattedValue?: string;
          delta?: string;
          subtitle?: string;
          tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'info';
        } => Boolean(it && typeof it === 'object'),
      )
    : []}
  {@const ranked = computeRankedListMetrics(rawItems)}
  {@const unit = typeof props['unit'] === 'string' ? props['unit'] : ''}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="ranked-list"
    data-widget-id={widgetId}
    data-testid="surface-ranked-list"
  >
    {#if title}
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
    {/if}
    <ol class="m-0 flex list-none flex-col gap-2.5 p-0">
      {#each ranked as row (row.key)}
        {@const rankBadgeCls =
          row.rank === 1
            ? 'bg-amber-500/18 text-amber-700 dark:text-amber-300'
            : row.rank === 2
              ? 'bg-slate-500/15 text-slate-700 dark:text-slate-300'
              : row.rank === 3
                ? 'bg-orange-500/15 text-orange-700 dark:text-orange-300'
                : 'bg-[var(--svadmin-fill-2,var(--muted))] text-muted-foreground'}
        <li data-testid="surface-ranked-item">
          {#if hasParam}
            <button
              type="button"
              data-testid="surface-ranked-select-{row.key}"
              class="flex w-full flex-col gap-1.5 rounded-[2px] border-0 bg-transparent p-1.5 text-start transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] cursor-pointer"
              onclick={() => emitParamSelection(props['param'], row.key)}
            >
              <div class="flex w-full items-center justify-between gap-2 text-xs">
                <span class="flex min-w-0 items-center gap-2">
                  <span class="inline-flex size-5 shrink-0 items-center justify-center rounded-[2px] text-[11px] font-semibold tabular-nums {rankBadgeCls}">
                    {row.rank}
                  </span>
                  <span class="truncate font-medium text-foreground">{row.label}</span>
                  {#if row.subtitle}
                    <span class="truncate text-[11px] text-muted-foreground">{row.subtitle}</span>
                  {/if}
                </span>
                <span class="flex shrink-0 items-center gap-1.5 tabular-nums">
                  <strong class="text-foreground">{row.formattedValue ?? `${row.value.toLocaleString()}${unit}`}</strong>
                  {#if row.delta}
                    <span class="rounded-[2px] px-1.5 py-0.5 text-[11px] font-medium {toneBadgeClass(row.tone)}">
                      {row.delta}
                    </span>
                  {/if}
                </span>
              </div>
              <div class="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div class="h-full rounded-full {toneBarClass(row.tone)}" style="width: {row.widthPercent}%"></div>
              </div>
            </button>
          {:else}
            <div class="flex flex-col gap-1.5">
              <div class="flex items-center justify-between gap-2 text-xs">
                <span class="flex min-w-0 items-center gap-2">
                  <span class="inline-flex size-5 shrink-0 items-center justify-center rounded-[2px] text-[11px] font-semibold tabular-nums {rankBadgeCls}">
                    {row.rank}
                  </span>
                  <span class="truncate font-medium text-foreground">{row.label}</span>
                  {#if row.subtitle}
                    <span class="truncate text-[11px] text-muted-foreground">{row.subtitle}</span>
                  {/if}
                </span>
                <span class="flex shrink-0 items-center gap-1.5 tabular-nums">
                  <strong class="text-foreground">{row.formattedValue ?? `${row.value.toLocaleString()}${unit}`}</strong>
                  {#if row.delta}
                    <span class="rounded-[2px] px-1.5 py-0.5 text-[11px] font-medium {toneBadgeClass(row.tone)}">
                      {row.delta}
                    </span>
                  {/if}
                </span>
              </div>
              <div class="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                <div class="h-full rounded-full {toneBarClass(row.tone)}" style="width: {row.widthPercent}%"></div>
              </div>
            </div>
          {/if}
        </li>
      {/each}
    </ol>
  </section>
{:else if widgetType === 'status-timeline'}
  {@const rawItems = Array.isArray(props['items']) ? props['items'] : []}
  {@const dotType = props['dotType'] === 'solid' ? 'solid' : 'hollow'}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="status-timeline"
    data-widget-id={widgetId}
    data-testid="surface-status-timeline"
  >
    {#if title}
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
    {/if}
    <ol class="m-0 flex list-none flex-col p-0">
      {#each rawItems as rawItem, idx (idx)}
        {#if rawItem && typeof rawItem === 'object'}
          {@const item = rawItem as Record<string, unknown>}
          {@const isLast = idx === rawItems.length - 1}
          {@const isActive = item['active'] === true}
          <li
            class="relative grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 {isLast ? 'pb-0' : 'pb-4'}"
            data-testid="surface-timeline-node"
          >
            {#if !isLast}
              <span
                class="pointer-events-none absolute top-4 bottom-0 start-[4px] border-s border-border"
                aria-hidden="true"
              ></span>
            {/if}
            <span
              class="relative z-10 mt-1.5 inline-block size-2.5 shrink-0 rounded-full border-2 {timelineDotClass(item['tone'], isActive, dotType)} {isActive ? 'ring-3 ring-primary/20' : ''}"
              aria-hidden="true"
            ></span>
            <div class="flex min-w-0 flex-col gap-0.5">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="text-sm font-medium text-foreground">{String(item['title'] ?? '')}</span>
                <span class="flex items-center gap-1.5">
                  {#if typeof item['badge'] === 'string' && item['badge']}
                    <span class="rounded-[2px] px-1.5 py-0.5 text-[11px] font-medium {toneBadgeClass(item['tone'])}">
                      {item['badge']}
                    </span>
                  {/if}
                  {#if typeof item['time'] === 'string' && item['time']}
                    <time class="text-xs tabular-nums text-muted-foreground">{item['time']}</time>
                  {/if}
                </span>
              </div>
              {#if typeof item['description'] === 'string' && item['description']}
                <p class="m-0 text-xs leading-relaxed text-muted-foreground">{item['description']}</p>
              {/if}
            </div>
          </li>
        {/if}
      {/each}
    </ol>
  </section>
{/if}
