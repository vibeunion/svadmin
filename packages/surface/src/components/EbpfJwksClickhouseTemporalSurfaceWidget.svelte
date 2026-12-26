<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeClickhouseMergePartSummary,
    computeEbpfProbeOverheadSummary,
    computeOidcJwkKeysetRotationSummary,
    computeTemporalWorkflowDlqSummary,
    type ClickhouseMergePartCardWidgetProps,
    type EbpfProbeOverheadCardWidgetProps,
    type OidcJwkKeysetRotationCardWidgetProps,
    type TemporalWorkflowDlqCardWidgetProps,
  } from '../ebpf-jwks-clickhouse-temporal-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedProbeId = $state('');
  let probeFilter = $state<'all' | 'breach' | 'nominal'>('all');
  let selectedKeyId = $state('');
  let keyFilter = $state<'all' | 'due' | 'healthy'>('all');
  let selectedTableId = $state('');
  let tableFilter = $state<'all' | 'hot' | 'optimal'>('all');
  let selectedQueueId = $state('');
  let queueFilter = $state<'all' | 'poison' | 'clean'>('all');

  function normalizeParamKey(raw: unknown): string {
    if (typeof raw !== 'string') return '';
    return raw.trim().replace(/^\$/u, '');
  }

  function emitParam(
    paramRaw: unknown,
    nextVal: string | number | boolean | null,
  ): void {
    const key = normalizeParamKey(paramRaw);
    if (!key) return;
    onSubmitValues?.({ [key]: nextVal });
  }

  function toneBadge(posture: string, ok: string, warn: string): string {
    if (posture === ok) return 'bg-success/15 text-success';
    if (posture === warn) return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  const title = $derived(
    typeof props['title'] === 'string' ? props['title'] : '',
  );
</script>

{#if widgetType === 'ebpf-probe-overhead-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const probes = (Array.isArray(props['probes'])
    ? props['probes']
    : []) as EbpfProbeOverheadCardWidgetProps['probes']}
  {@const summary = computeEbpfProbeOverheadSummary(probes)}
  {@const visibleProbes = probes.filter((p) =>
    probeFilter === 'all'
      ? true
      : probeFilter === 'nominal'
        ? p.posture === 'jit-nominal'
        : p.posture !== 'jit-nominal',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="ebpf-probe-overhead-card"
    data-widget-id={widgetId}
    data-testid="surface-ebpf-probe-overhead-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          {summary.nominalCount}/{summary.probeCount} nominal · total CPU {summary.totalCpuPct}% · max drop {summary.maxRingDropPct}%
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'breach', 'nominal'] as const as mode (mode)}
          <button
            type="button"
            data-testid="ebpf-filter-{mode}"
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase transition-colors {probeFilter === mode
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
            onclick={() => (probeFilter = mode)}
          >
            {mode}
          </button>
        {/each}
        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="ebpf-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(props['actionParam'], selectedProbeId || 'throttle-ebpf')}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleProbes as pr (pr.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="ebpf-item-{pr.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedProbeId === pr.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedProbeId = pr.id;
              emitParam(props['param'], pr.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                {pr.probeName} ({pr.hookPoint})
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                CPU {pr.cpuOverheadPct}% · drop {pr.ringbufDropPct}% · insns {pr.verifiedInstructions}
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {toneBadge(pr.posture, 'jit-nominal', 'ringbuf-dropping')}"
            >
              {pr.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'oidc-jwk-keyset-rotation-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const keys = (Array.isArray(props['keys'])
    ? props['keys']
    : []) as OidcJwkKeysetRotationCardWidgetProps['keys']}
  {@const summary = computeOidcJwkKeysetRotationSummary(keys)}
  {@const visibleKeys = keys.filter((k) =>
    keyFilter === 'all'
      ? true
      : keyFilter === 'healthy'
        ? k.posture === 'dual-key-healthy'
        : k.posture !== 'dual-key-healthy',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="oidc-jwk-keyset-rotation-card"
    data-widget-id={widgetId}
    data-testid="surface-oidc-jwk-keyset-rotation-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          keys {summary.keyCount} · standby={summary.hasStandbyKey ? 'ready' : 'missing'} · overdue {summary.overdueCount} · active age {summary.maxActiveAgeDays}d
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'due', 'healthy'] as const as mode (mode)}
          <button
            type="button"
            data-testid="jwk-filter-{mode}"
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase transition-colors {keyFilter === mode
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
            onclick={() => (keyFilter = mode)}
          >
            {mode}
          </button>
        {/each}
        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="jwk-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(props['actionParam'], selectedKeyId || 'promote-standby')}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleKeys as k (k.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="jwk-item-{k.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedKeyId === k.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedKeyId = k.id;
              emitParam(props['param'], k.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                {k.kid} [{k.alg} · {k.stage}]
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                age {k.ageDays}d / max {k.maxAgeDays}d
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {toneBadge(k.posture, 'dual-key-healthy', 'rotation-due-soon')}"
            >
              {k.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'clickhouse-merge-part-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const tables = (Array.isArray(props['tables'])
    ? props['tables']
    : []) as ClickhouseMergePartCardWidgetProps['tables']}
  {@const summary = computeClickhouseMergePartSummary(tables)}
  {@const visibleTables = tables.filter((t) =>
    tableFilter === 'all'
      ? true
      : tableFilter === 'optimal'
        ? t.posture === 'compaction-optimal'
        : t.posture !== 'compaction-optimal',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="clickhouse-merge-part-card"
    data-widget-id={widgetId}
    data-testid="surface-clickhouse-merge-part-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          throttled {summary.throttledCount}/{summary.tableCount} · peak parts {summary.maxActiveParts} · backlog {summary.totalBacklogMb} MB
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'hot', 'optimal'] as const as mode (mode)}
          <button
            type="button"
            data-testid="mergetree-filter-{mode}"
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase transition-colors {tableFilter === mode
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
            onclick={() => (tableFilter = mode)}
          >
            {mode}
          </button>
        {/each}
        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="mergetree-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(props['actionParam'], selectedTableId || 'coalesce-parts')}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleTables as tb (tb.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="mergetree-item-{tb.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedTableId === tb.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedTableId = tb.id;
              emitParam(props['param'], tb.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                {tb.tableName}
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                parts {tb.activeParts}/{tb.throttleThresholdParts} · backlog {tb.mergeBacklogMb} MB
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {toneBadge(tb.posture, 'compaction-optimal', 'merge-backlog')}"
            >
              {tb.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'temporal-workflow-dlq-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const queues = (Array.isArray(props['queues'])
    ? props['queues']
    : []) as TemporalWorkflowDlqCardWidgetProps['queues']}
  {@const summary = computeTemporalWorkflowDlqSummary(queues)}
  {@const visibleQueues = queues.filter((q) =>
    queueFilter === 'all'
      ? true
      : queueFilter === 'clean'
        ? q.posture === 'deterministic-clean'
        : q.posture !== 'deterministic-clean',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="temporal-workflow-dlq-card"
    data-widget-id={widgetId}
    data-testid="surface-temporal-workflow-dlq-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          poison queues {summary.poisonQueueCount}/{summary.queueCount} · stuck {summary.totalStuckWorkflows} · non-det {summary.totalNonDetErrors}
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'poison', 'clean'] as const as mode (mode)}
          <button
            type="button"
            data-testid="workflow-filter-{mode}"
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase transition-colors {queueFilter === mode
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
            onclick={() => (queueFilter = mode)}
          >
            {mode}
          </button>
        {/each}
        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="workflow-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(props['actionParam'], selectedQueueId || 'reset-nondet')}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleQueues as q (q.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="workflow-item-{q.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedQueueId === q.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedQueueId = q.id;
              emitParam(props['param'], q.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                {q.taskQueue}
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                stuck {q.stuckWorkflows} · non-det {q.nonDetErrors} · DLQ {q.dlqTasks}
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {toneBadge(q.posture, 'deterministic-clean', 'retry-exhausting')}"
            >
              {q.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
