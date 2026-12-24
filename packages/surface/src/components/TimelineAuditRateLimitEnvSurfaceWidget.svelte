<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeAuditDiffSummary,
    computeEnvironmentMatrixSummary,
    computeRateLimitSummary,
    computeTimelineFeedSummary,
  } from '../timeline-audit-ratelimit-env-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let timelineToneOverride = $state<string | null>(null);
  let selectedEventId = $state('');
  let selectedAuditField = $state('');
  let selectedEnvCell = $state('');

  function normalizeParamKey(raw: unknown): string {
    if (typeof raw !== 'string') return '';
    return raw.trim().replace(/^\$/u, '');
  }

  function emitParam(paramRaw: unknown, nextVal: string | number | boolean | null): void {
    const key = normalizeParamKey(paramRaw);
    if (!key) return;
    onSubmitValues?.({ [key]: nextVal });
  }

  function toneDotClass(tone: string): string {
    if (tone === 'success') return 'border-success bg-success/20';
    if (tone === 'warning') return 'border-warning bg-warning/20';
    if (tone === 'danger') return 'border-destructive bg-destructive/20';
    return 'border-primary bg-primary/20';
  }

  function toneBadgeClass(tone: string): string {
    if (tone === 'success') return 'bg-success/15 text-success';
    if (tone === 'warning') return 'bg-warning/15 text-warning';
    if (tone === 'danger') return 'bg-destructive/15 text-destructive';
    return 'bg-info/15 text-info';
  }

  function diffKindBadgeClass(kind: string): string {
    if (kind === 'added') return 'bg-success/15 text-success';
    if (kind === 'removed') return 'bg-destructive/15 text-destructive';
    if (kind === 'modified') return 'bg-warning/15 text-warning';
    return 'bg-muted text-muted-foreground';
  }

  function envCellClass(status: string, drifted: boolean): string {
    if (status === 'degraded') return 'border-destructive/40 bg-destructive/12 text-destructive';
    if (status === 'drifted' || drifted) return 'border-warning/40 bg-warning/12 text-warning';
    if (status === 'syncing') return 'border-info/40 bg-info/12 text-info';
    return 'border-success/30 bg-success/10 text-success';
  }

  const title = $derived(typeof props['title'] === 'string' ? props['title'] : '');
</script>

{#if widgetType === 'timeline-feed'}
  {@const rawEvents = Array.isArray(props['events'])
    ? props['events'].filter(
        (
          ev,
        ): ev is {
          id: string;
          title: string;
          timestamp: string;
          actor?: string;
          tone?: 'info' | 'success' | 'warning' | 'danger';
          tag?: string;
          detail?: string;
        } =>
          Boolean(
            ev &&
              typeof ev === 'object' &&
              typeof (ev as Record<string, unknown>)['id'] === 'string',
          ),
      )
    : []}
  {@const summary = computeTimelineFeedSummary(rawEvents)}
  {@const defaultTone = typeof props['defaultToneFilter'] === 'string' ? props['defaultToneFilter'] : 'all'}
  {@const activeTone = timelineToneOverride ?? defaultTone}
  {@const visibleEvents = activeTone === 'all' ? rawEvents : rawEvents.filter((ev) => (ev.tone ?? 'info') === activeTone)}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="timeline-feed"
    data-widget-id={widgetId}
    data-testid="surface-timeline-feed"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="Timeline tone filter">
        {#each [
          { key: 'all', label: `All (${summary.totalEvents})` },
          { key: 'info', label: `Info (${summary.infoCount})` },
          { key: 'success', label: `OK (${summary.successCount})` },
          { key: 'warning', label: `Warn (${summary.warningCount})` },
          { key: 'danger', label: `Alert (${summary.dangerCount})` },
        ] as tab (tab.key)}
          <button
            type="button"
            role="tab"
            aria-selected={activeTone === tab.key}
            data-testid="surface-timeline-filter-{widgetId}-{tab.key}"
            class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium tabular-nums transition-colors {activeTone === tab.key ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
            onclick={() => {
              timelineToneOverride = tab.key;
            }}
          >
            {tab.label}
          </button>
        {/each}
      </div>
    </div>

    <ol class="m-0 flex list-none flex-col gap-2 border-s border-border ps-3">
      {#each visibleEvents as ev (ev.id)}
        {@const tone = ev.tone ?? 'info'}
        {@const isSelected = selectedEventId === ev.id}
        <li class="relative">
          <span
            aria-hidden="true"
            class="absolute -start-[17px] top-1.5 size-2.5 rounded-full border-2 {toneDotClass(tone)}"
          ></span>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-timeline-event-{widgetId}-{ev.id}"
            class="flex w-full flex-col gap-1 rounded-[4px] border p-2.5 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border/70 bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedEventId = ev.id;
              emitParam(props['param'], ev.id);
            }}
          >
            <div class="flex flex-wrap items-center justify-between gap-1.5">
              <span class="font-medium text-foreground">{ev.title}</span>
              <span class="font-mono text-[11px] tabular-nums text-muted-foreground">{ev.timestamp}</span>
            </div>
            <div class="flex flex-wrap items-center gap-1.5 text-[11px]">
              {#if ev.actor}
                <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-muted-foreground">@{ev.actor}</span>
              {/if}
              {#if ev.tag}
                <span class="rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] font-medium {toneBadgeClass(tone)}">{ev.tag}</span>
              {/if}
              {#if ev.detail}
                <span class="text-muted-foreground">{ev.detail}</span>
              {/if}
            </div>
          </button>
        </li>
      {/each}
    </ol>
  </section>
{:else if widgetType === 'audit-diff-card'}
  {@const rawChanges = Array.isArray(props['changes'])
    ? props['changes'].filter(
        (
          c,
        ): c is {
          field: string;
          kind: 'added' | 'modified' | 'removed' | 'unchanged';
          before?: string;
          after?: string;
          sensitive?: boolean;
        } =>
          Boolean(
            c &&
              typeof c === 'object' &&
              typeof (c as Record<string, unknown>)['field'] === 'string',
          ),
      )
    : []}
  {@const summary = computeAuditDiffSummary(rawChanges)}
  {@const actor = typeof props['actor'] === 'string' ? props['actor'] : ''}
  {@const revision = typeof props['revision'] === 'string' ? props['revision'] : ''}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="audit-diff-card"
    data-widget-id={widgetId}
    data-testid="surface-audit-diff-card"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-2">
        <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
        {#if revision}
          <code class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[11px] text-foreground">{revision}</code>
        {/if}
        {#if actor}
          <span class="text-xs text-muted-foreground">by @{actor}</span>
        {/if}
      </div>
      <div class="flex items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <span class="rounded-[2px] bg-success/15 px-1.5 py-0.5 text-success">+{summary.addedCount}</span>
        <span class="rounded-[2px] bg-warning/15 px-1.5 py-0.5 text-warning">~{summary.modifiedCount}</span>
        <span class="rounded-[2px] bg-destructive/15 px-1.5 py-0.5 text-destructive">-{summary.removedCount}</span>
      </div>
    </div>

    <div class="w-full overflow-x-auto rounded-[4px] border border-border">
      <table class="w-full border-collapse text-xs">
        <thead>
          <tr class="border-b border-border bg-muted/50 text-muted-foreground">
            <th class="px-2.5 py-2 text-start font-medium">Field</th>
            <th class="px-2.5 py-2 text-start font-medium">Op</th>
            <th class="px-2.5 py-2 text-start font-medium">Before</th>
            <th class="px-2.5 py-2 text-start font-medium">After</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-border">
          {#each rawChanges as chg (chg.field)}
            {@const isSelected = selectedAuditField === chg.field}
            <tr class={isSelected ? 'bg-primary/6' : 'bg-background'}>
              <td class="px-2.5 py-2">
                <button
                  type="button"
                  disabled={!hasParam}
                  data-testid="surface-audit-field-{widgetId}-{chg.field}"
                  class="inline-flex items-center gap-1.5 border-0 bg-transparent p-0 font-mono text-xs font-medium text-foreground {hasParam ? 'cursor-pointer hover:text-primary' : 'cursor-default'}"
                  onclick={() => {
                    if (!hasParam) return;
                    selectedAuditField = chg.field;
                    emitParam(props['param'], chg.field);
                  }}
                >
                  <span>{chg.field}</span>
                  {#if chg.sensitive}
                    <span class="rounded-[2px] bg-destructive/15 px-1 py-px text-[10px] font-semibold text-destructive">SENSITIVE</span>
                  {/if}
                </button>
              </td>
              <td class="px-2.5 py-2">
                <span class="rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase {diffKindBadgeClass(chg.kind)}">{chg.kind}</span>
              </td>
              <td class="px-2.5 py-2 font-mono text-muted-foreground">{chg.before ?? '—'}</td>
              <td class="px-2.5 py-2 font-mono text-foreground">{chg.after ?? '—'}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </section>
{:else if widgetType === 'rate-limit-gauge'}
  {@const used = typeof props['used'] === 'number' ? props['used'] : 0}
  {@const limit = typeof props['limit'] === 'number' ? props['limit'] : 100}
  {@const burstLimit = typeof props['burstLimit'] === 'number' ? props['burstLimit'] : undefined}
  {@const throttledCount = typeof props['throttledCount'] === 'number' ? props['throttledCount'] : undefined}
  {@const summary = computeRateLimitSummary({
    used,
    limit,
    ...(burstLimit !== undefined ? { burstLimit } : {}),
    ...(throttledCount !== undefined ? { throttledCount } : {}),
  })}
  {@const unit = typeof props['unit'] === 'string' && props['unit'] ? ` ${props['unit']}` : ''}
  {@const windowLabel = typeof props['windowLabel'] === 'string' ? props['windowLabel'] : ''}
  {@const resetSeconds = typeof props['resetSeconds'] === 'number' ? props['resetSeconds'] : undefined}
  {@const actionLabel = typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasAction = typeof props['actionParam'] === 'string' && props['actionParam'].length > 0 && actionLabel.length > 0}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="rate-limit-gauge"
    data-widget-id={widgetId}
    data-testid="surface-rate-limit-gauge"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-2">
        <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
        {#if windowLabel}
          <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">{windowLabel}</span>
        {/if}
      </div>
      <div class="flex items-center gap-2">
        <span
          data-testid="surface-rate-limit-state-{widgetId}"
          class="rounded-[2px] px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums {summary.state === 'throttled' ? 'bg-destructive/15 text-destructive' : summary.state === 'near-limit' ? 'bg-warning/15 text-warning' : 'bg-success/15 text-success'}"
        >
          {summary.utilizationPercent}% · {summary.state}
        </span>
        {#if hasAction}
          <button
            type="button"
            data-testid="surface-rate-limit-action-{widgetId}"
            class="inline-flex h-6 cursor-pointer items-center rounded-[2px] border-0 bg-primary px-2.5 text-[11px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
            onclick={() => emitParam(props['actionParam'], actionLabel)}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </div>

    <div class="h-2.5 w-full overflow-hidden rounded-full bg-muted">
      <div
        class="h-full rounded-full {summary.state === 'throttled' ? 'bg-destructive' : summary.state === 'near-limit' ? 'bg-warning' : 'bg-primary'}"
        style:width={`${summary.utilizationPercent}%`}
      ></div>
    </div>

    <div class="flex flex-wrap items-center justify-between gap-2 font-mono text-xs tabular-nums text-muted-foreground">
      <span>Used <strong class="text-foreground">{used.toLocaleString('en-US')}</strong> / {limit.toLocaleString('en-US')}{unit}</span>
      <div class="flex flex-wrap items-center gap-3">
        <span>Remaining: <strong class="text-foreground">{summary.remaining.toLocaleString('en-US')}{unit}</strong></span>
        {#if burstLimit !== undefined}
          <span>Burst headroom: {summary.burstHeadroom.toLocaleString('en-US')}{unit}</span>
        {/if}
        {#if resetSeconds !== undefined}
          <span>Reset in {resetSeconds}s</span>
        {/if}
        {#if throttledCount !== undefined && throttledCount > 0}
          <span class="text-destructive">{throttledCount} throttled</span>
        {/if}
      </div>
    </div>
  </section>
{:else if widgetType === 'environment-matrix'}
  {@const envs = Array.isArray(props['environments'])
    ? props['environments'].filter((e): e is string => typeof e === 'string')
    : []}
  {@const rawRows = Array.isArray(props['rows'])
    ? props['rows'].filter(
        (
          r,
        ): r is {
          serviceId: string;
          serviceLabel: string;
          goldenVersion?: string;
          cells: readonly { env: string; version: string; status: 'healthy' | 'syncing' | 'drifted' | 'degraded' }[];
        } =>
          Boolean(
            r &&
              typeof r === 'object' &&
              typeof (r as Record<string, unknown>)['serviceId'] === 'string',
          ),
      )
    : []}
  {@const summary = computeEnvironmentMatrixSummary(
    rawRows as Parameters<typeof computeEnvironmentMatrixSummary>[0],
  )}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="environment-matrix"
    data-widget-id={widgetId}
    data-testid="surface-environment-matrix"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <div class="flex items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <span class="rounded-[2px] bg-success/15 px-1.5 py-0.5 text-success">{summary.healthyCells} healthy</span>
        {#if summary.driftedCells > 0}
          <span class="rounded-[2px] bg-warning/15 px-1.5 py-0.5 text-warning">{summary.driftedCells} drifted</span>
        {/if}
        {#if summary.degradedCells > 0}
          <span class="rounded-[2px] bg-destructive/15 px-1.5 py-0.5 text-destructive">{summary.degradedCells} degraded</span>
        {/if}
      </div>
    </div>

    <div class="w-full overflow-x-auto rounded-[4px] border border-border">
      <table class="w-full border-collapse text-xs">
        <thead>
          <tr class="border-b border-border bg-muted/50 text-muted-foreground">
            <th class="px-2.5 py-2 text-start font-medium">Service</th>
            {#each envs as envName (envName)}
              <th class="px-2.5 py-2 text-start font-mono font-medium">{envName}</th>
            {/each}
          </tr>
        </thead>
        <tbody class="divide-y divide-border">
          {#each rawRows as row (row.serviceId)}
            <tr class="bg-background">
              <td class="px-2.5 py-2 font-medium text-foreground">
                <div class="flex flex-col gap-0.5">
                  <span>{row.serviceLabel}</span>
                  {#if row.goldenVersion}
                    <span class="font-mono text-[10px] text-muted-foreground">golden {row.goldenVersion}</span>
                  {/if}
                </div>
              </td>
              {#each envs as envName (envName)}
                {@const cell = row.cells.find((c) => c.env === envName)}
                {@const cellKey = `${row.serviceId}:${envName}`}
                <td class="px-2.5 py-2">
                  {#if cell}
                    {@const drifted = Boolean(row.goldenVersion && cell.version !== row.goldenVersion)}
                    <button
                      type="button"
                      disabled={!hasParam}
                      data-testid="surface-env-cell-{widgetId}-{row.serviceId}-{envName}"
                      class="inline-flex items-center gap-1.5 rounded-[2px] border px-2 py-1 font-mono text-[11px] font-medium transition-opacity {envCellClass(cell.status, drifted)} {selectedEnvCell === cellKey ? 'ring-2 ring-primary' : ''} {hasParam ? 'cursor-pointer hover:opacity-90' : 'cursor-default'}"
                      onclick={() => {
                        if (!hasParam) return;
                        selectedEnvCell = cellKey;
                        emitParam(props['param'], cellKey);
                      }}
                    >
                      <span>{cell.version}</span>
                      <span class="text-[10px] opacity-80">({cell.status})</span>
                    </button>
                  {:else}
                    <span class="text-muted-foreground">—</span>
                  {/if}
                </td>
              {/each}
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </section>
{/if}
