<script lang="ts">
  import { untrack } from 'svelte';
  import type { SurfaceWidgetRendererProps } from '../catalog.js';
  import {
    normalizeScoreGaugePercent,
    summarizeLogStreamCounts,
    type LogStreamWidgetProps,
    type PropertyCardWidgetProps,
    type ScoreGaugeWidgetProps,
    type SelectFilterWidgetProps,
  } from '../telemetry-control-definitions.js';

  let { widgetId, widgetType, props, onSelectRecord, onSubmitValues }: SurfaceWidgetRendererProps =
    $props();

  type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';

  function toneBadgeClasses(tone: Tone | undefined): string {
    switch (tone) {
      case 'success':
        return 'bg-success/15 text-success';
      case 'warning':
        return 'bg-warning/15 text-warning';
      case 'danger':
        return 'bg-destructive/15 text-destructive';
      case 'info':
        return 'bg-info/15 text-info';
      default:
        return 'bg-muted text-muted-foreground';
    }
  }

  function toneBarClass(tone: Tone): string {
    switch (tone) {
      case 'success':
        return 'bg-success';
      case 'warning':
        return 'bg-warning';
      case 'danger':
        return 'bg-destructive';
      case 'info':
        return 'bg-info';
      default:
        return 'bg-primary';
    }
  }

  function toneStrokeColor(tone: Tone): string {
    switch (tone) {
      case 'success':
        return 'var(--success)';
      case 'warning':
        return 'var(--warning)';
      case 'danger':
        return 'var(--destructive)';
      case 'info':
        return 'var(--info)';
      default:
        return 'var(--primary)';
    }
  }

  function levelBadgeClasses(level: 'debug' | 'info' | 'warn' | 'error'): string {
    switch (level) {
      case 'error':
        return 'bg-destructive/15 text-destructive';
      case 'warn':
        return 'bg-warning/15 text-warning';
      case 'info':
        return 'bg-info/15 text-info';
      default:
        return 'bg-muted text-muted-foreground';
    }
  }

  let selectedOptionValue = $state<string>(
    untrack(() => {
      const p = props as unknown as Partial<SelectFilterWidgetProps>;
      if (p.defaultValue !== undefined) return String(p.defaultValue);
      const first = Array.isArray(p.options) ? p.options[0] : undefined;
      return first !== undefined ? String(first.value) : '';
    }),
  );

  let activeLogLevel = $state<'all' | 'debug' | 'info' | 'warn' | 'error'>('all');

  function handleSelectChange(sf: SelectFilterWidgetProps, rawValue: string): void {
    selectedOptionValue = rawValue;
    const cleanParam = sf.param.trim().replace(/^\$/u, '');
    const matched = sf.options.find((opt) => String(opt.value) === rawValue);
    const resolved = matched ? matched.value : rawValue;
    if (cleanParam) {
      onSubmitValues?.({ [cleanParam]: resolved });
    }
    onSelectRecord?.({ param: cleanParam, value: resolved });
  }

  function selectLogEntry(
    ls: LogStreamWidgetProps,
    entry: LogStreamWidgetProps['entries'][number],
    index: number,
  ): void {
    const cleanParam = ls.param?.trim().replace(/^\$/u, '');
    if (cleanParam) {
      onSubmitValues?.({ [cleanParam]: entry.level });
    }
    onSelectRecord?.({
      index,
      timestamp: entry.timestamp,
      level: entry.level,
      message: entry.message,
      ...(entry.source ? { source: entry.source } : {}),
    });
  }

  function triggerPropertyCardAction(pc: PropertyCardWidgetProps): void {
    const cleanParam = pc.actionParam?.trim().replace(/^\$/u, '');
    const nextVal = pc.actionValue ?? pc.title;
    if (cleanParam) {
      onSubmitValues?.({ [cleanParam]: nextVal });
    }
    onSelectRecord?.({ title: pc.title, action: pc.actionLabel ?? 'inspect', value: nextVal });
  }

  const RING_RADIUS = 24;
  const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
</script>

{#if widgetType === 'select-filter'}
  {@const sf = props as unknown as SelectFilterWidgetProps}
  <section
    class="flex flex-col gap-2 rounded-[4px] border border-border bg-card px-3.5 py-3 text-foreground"
    data-surface-widget="select-filter"
    data-widget-id={widgetId}
  >
    <div class="flex items-center justify-between gap-2">
      <label for="surface-select-filter-{widgetId}" class="text-xs font-semibold text-foreground">
        {sf.label}
      </label>
      {#if sf.badge}
        <span class="rounded-[2px] bg-primary/15 px-1.5 py-0.5 text-[11px] font-medium text-primary">
          {sf.badge}
        </span>
      {/if}
    </div>
    <select
      id="surface-select-filter-{widgetId}"
      class="h-8 w-full cursor-pointer rounded-[2px] border border-transparent bg-[var(--svadmin-fill-2,var(--muted))] px-2.5 text-xs text-foreground transition-colors hover:bg-[var(--svadmin-fill-3,var(--muted))] focus:border-primary focus:bg-card focus:outline-none"
      data-testid="surface-select-filter-control-{widgetId}"
      value={selectedOptionValue}
      onchange={(ev) => handleSelectChange(sf, (ev.currentTarget as HTMLSelectElement).value)}
    >
      {#each sf.options as opt, idx (`${opt.value}:${idx}`)}
        <option value={String(opt.value)}>
          {opt.label}{opt.count !== undefined ? ` (${opt.count})` : ''}
        </option>
      {/each}
    </select>
    {#if sf.description}
      <p class="m-0 text-[11px] text-muted-foreground">{sf.description}</p>
    {/if}
  </section>

{:else if widgetType === 'log-stream'}
  {@const ls = props as unknown as LogStreamWidgetProps}
  {@const counts = summarizeLogStreamCounts(ls.entries)}
  {@const visibleEntries = activeLogLevel === 'all'
    ? ls.entries
    : ls.entries.filter((e) => e.level === activeLogLevel)}
  <section
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-foreground"
    data-surface-widget="log-stream"
    data-widget-id={widgetId}
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <h3 class="m-0 text-sm font-semibold">{ls.title}</h3>
        <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-muted-foreground">
          {visibleEntries.length}/{counts.total}
        </span>
      </div>
      {#if ls.filterable !== false}
        <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="{ls.title} severity filter">
          {#each [
            { key: 'all', label: `All (${counts.total})` },
            { key: 'error', label: `Error (${counts.error})` },
            { key: 'warn', label: `Warn (${counts.warn})` },
            { key: 'info', label: `Info (${counts.info})` },
          ] as const as tab (tab.key)}
            {@const active = activeLogLevel === tab.key}
            <button
              type="button"
              role="tab"
              aria-selected={active}
              data-testid="surface-log-filter-{widgetId}-{tab.key}"
              class="cursor-pointer rounded-[2px] border px-2 py-0.5 text-[11px] font-medium transition-colors {active
                ? 'border-primary bg-primary/12 text-primary'
                : 'border-transparent bg-[var(--svadmin-fill-2,var(--muted))] text-muted-foreground hover:text-foreground'}"
              onclick={() => { activeLogLevel = tab.key; }}
            >
              {tab.label}
            </button>
          {/each}
        </div>
      {/if}
    </header>

    <div class="max-h-64 overflow-y-auto rounded-[2px] border border-border bg-[var(--svadmin-fill-1,var(--muted))]/40 divide-y divide-border/70">
      {#each visibleEntries as entry, idx (`${entry.timestamp}:${idx}`)}
        <button
          type="button"
          class="flex w-full cursor-pointer items-start gap-2 border-0 bg-transparent px-2.5 py-1.5 text-start font-mono text-xs text-foreground transition-colors hover:bg-muted/60"
          data-log-level={entry.level}
          onclick={() => selectLogEntry(ls, entry, idx)}
        >
          <time class="shrink-0 text-[11px] tabular-nums text-muted-foreground">{entry.timestamp}</time>
          <span class="shrink-0 rounded-[2px] px-1.5 py-0.2 text-[10px] font-semibold uppercase {levelBadgeClasses(entry.level)}">
            {entry.level}
          </span>
          {#if entry.source}
            <span class="shrink-0 rounded-[2px] border border-border bg-card px-1.5 text-[10px] text-muted-foreground">
              {entry.source}
            </span>
          {/if}
          <span class="min-w-0 flex-1 break-words">{entry.message}</span>
        </button>
      {/each}
    </div>
  </section>

{:else if widgetType === 'score-gauge'}
  {@const sg = props as unknown as ScoreGaugeWidgetProps}
  {@const metrics = normalizeScoreGaugePercent(sg)}
  {@const arcLen = (metrics.percent / 100) * RING_CIRCUMFERENCE}
  <section
    class="flex flex-col gap-3 rounded-[4px] border border-border bg-card p-4 text-foreground"
    data-surface-widget="score-gauge"
    data-widget-id={widgetId}
    data-score-tone={metrics.resolvedTone}
  >
    <div class="flex items-center gap-3.5">
      <div class="relative inline-grid size-16 shrink-0 place-items-center">
        <svg viewBox="0 0 60 60" class="size-16 -rotate-90" role="img" aria-label={sg.title}>
          <circle cx="30" cy="30" r={RING_RADIUS} fill="none" stroke="var(--muted)" stroke-width="6" />
          <circle
            cx="30"
            cy="30"
            r={RING_RADIUS}
            fill="none"
            stroke={toneStrokeColor(metrics.resolvedTone)}
            stroke-width="6"
            stroke-linecap="round"
            stroke-dasharray={`${arcLen} ${Math.max(0, RING_CIRCUMFERENCE - arcLen)}`}
          />
        </svg>
        <span class="absolute text-xs font-bold tabular-nums text-foreground" data-testid="surface-score-gauge-value-{widgetId}">
          {sg.value}{sg.unit ?? ''}
        </span>
      </div>
      <div class="min-w-0 flex-1 space-y-1">
        <div class="flex items-center justify-between gap-2">
          <h3 class="m-0 truncate text-sm font-semibold">{sg.title}</h3>
          <span class="rounded-[2px] px-1.5 py-0.5 text-[11px] font-medium tabular-nums {toneBadgeClasses(metrics.resolvedTone)}">
            {metrics.percent}%
          </span>
        </div>
        {#if sg.subtitle}
          <p class="m-0 text-xs text-muted-foreground">{sg.subtitle}</p>
        {/if}
        <div class="relative h-2 w-full overflow-hidden rounded-full bg-muted">
          <div
            class="h-full rounded-full transition-[width] duration-150 {toneBarClass(metrics.resolvedTone)}"
            style="width:{metrics.percent}%;"
          ></div>
          {#if metrics.targetPercent !== null}
            <span
              class="absolute top-0 bottom-0 w-0.5 bg-foreground"
              style="left:{metrics.targetPercent}%;"
              title="Target {sg.target}{sg.unit ?? ''}"
              data-testid="surface-score-gauge-target-{widgetId}"
            ></span>
          {/if}
        </div>
      </div>
    </div>

    {#if sg.breakdown && sg.breakdown.length > 0}
      <div class="flex flex-wrap gap-1.5 border-t border-border pt-2.5">
        {#each sg.breakdown as item (item.label)}
          <span class="inline-flex items-center gap-1.5 rounded-[2px] px-2 py-0.5 text-[11px] {toneBadgeClasses(item.tone)}">
            <span>{item.label}:</span>
            <strong class="font-semibold tabular-nums">{item.value}</strong>
          </span>
        {/each}
      </div>
    {/if}
  </section>

{:else if widgetType === 'property-card'}
  {@const pc = props as unknown as PropertyCardWidgetProps}
  <section
    class="flex flex-col gap-3 rounded-[4px] border border-border bg-card p-4 text-foreground"
    data-surface-widget="property-card"
    data-widget-id={widgetId}
  >
    <header class="flex items-start justify-between gap-2">
      <div class="min-w-0 space-y-0.5">
        {#if pc.eyebrow}
          <span class="block text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{pc.eyebrow}</span>
        {/if}
        <h3 class="m-0 truncate text-sm font-semibold text-foreground">{pc.title}</h3>
        {#if pc.subtitle}
          <p class="m-0 text-xs text-muted-foreground">{pc.subtitle}</p>
        {/if}
      </div>
      {#if pc.badge}
        <span class="shrink-0 rounded-[2px] px-2 py-0.5 text-[11px] font-medium {toneBadgeClasses(pc.tone)}">
          {pc.badge}
        </span>
      {/if}
    </header>

    {#if pc.primaryLabel || pc.primaryValue}
      <div class="flex items-baseline justify-between gap-2 rounded-[2px] bg-[var(--svadmin-fill-1,var(--muted))] px-3 py-2">
        {#if pc.primaryLabel}<span class="text-xs text-muted-foreground">{pc.primaryLabel}</span>{/if}
        {#if pc.primaryValue}<strong class="text-base font-bold tabular-nums text-foreground">{pc.primaryValue}</strong>{/if}
      </div>
    {/if}

    <dl class="m-0 grid grid-cols-1 gap-2 sm:grid-cols-2">
      {#each pc.fields as fld (fld.label)}
        <div class="rounded-[2px] border border-border/80 px-2.5 py-1.5">
          <dt class="text-[11px] text-muted-foreground">{fld.label}</dt>
          <dd class="m-0 mt-0.5 truncate text-xs font-medium text-foreground {fld.mono ? 'font-mono tabular-nums' : ''}">
            {fld.value}
          </dd>
        </div>
      {/each}
    </dl>

    {#if pc.actionLabel}
      <div class="flex justify-end border-t border-border pt-2.5">
        <button
          type="button"
          class="cursor-pointer rounded-[2px] border border-primary bg-primary px-3 py-1 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
          data-testid="surface-property-card-action-{widgetId}"
          onclick={() => triggerPropertyCardAction(pc)}
        >
          {pc.actionLabel}
        </button>
      </div>
    {/if}
  </section>
{/if}
