<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeComplianceControlSummary,
    computeQueueBacklogSummary,
    computeSecretRotationSummary,
    computeWebhookDeliverySummary,
  } from '../webhook-secret-queue-compliance-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedDeliveryId = $state('');
  let deliveryFilter = $state<'all' | '2xx' | 'error'>('all');
  let selectedQueueId = $state('');
  let selectedControlId = $state('');
  let controlFilter = $state<'all' | 'passing' | 'drifting' | 'failing'>('all');

  function normalizeParamKey(raw: unknown): string {
    if (typeof raw !== 'string') return '';
    return raw.trim().replace(/^\$/u, '');
  }

  function emitParam(paramRaw: unknown, nextVal: string | number | boolean | null): void {
    const key = normalizeParamKey(paramRaw);
    if (!key) return;
    onSubmitValues?.({ [key]: nextVal });
  }

  function statusCodeBadgeClass(code: number): string {
    if (code >= 200 && code < 300) return 'bg-success/15 text-success';
    if (code >= 500 || code === 0) return 'bg-destructive/15 text-destructive';
    if (code >= 400) return 'bg-warning/15 text-warning';
    return 'bg-info/15 text-info';
  }

  function signatureBadgeClass(sig: string | undefined): string {
    if (sig === 'verified') return 'bg-success/15 text-success';
    if (sig === 'failed') return 'bg-destructive/15 text-destructive';
    return 'bg-muted text-muted-foreground';
  }

  function secretStatusBadgeClass(status: string): string {
    if (status === 'healthy') return 'bg-success/15 text-success';
    if (status === 'expiring-soon') return 'bg-warning/15 text-warning';
    if (status === 'overdue' || status === 'revoked') return 'bg-destructive/15 text-destructive';
    return 'bg-muted text-muted-foreground';
  }

  function controlStatusBadgeClass(status: string): string {
    if (status === 'passing') return 'bg-success/15 text-success';
    if (status === 'drifting') return 'bg-warning/15 text-warning';
    if (status === 'failing') return 'bg-destructive/15 text-destructive';
    return 'bg-muted text-muted-foreground';
  }

  const title = $derived(typeof props['title'] === 'string' ? props['title'] : '');
</script>

{#if widgetType === 'webhook-delivery-table'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const rawDeliveries = Array.isArray(props['deliveries'])
    ? props['deliveries'].filter(
        (
          d,
        ): d is {
          id: string;
          eventType: string;
          endpoint: string;
          statusCode: number;
          attempts: number;
          signatureState?: 'verified' | 'failed' | 'unsigned';
          latencyMs?: number;
          timestamp?: string;
        } =>
          Boolean(
            d &&
              typeof d === 'object' &&
              typeof (d as Record<string, unknown>)['id'] === 'string',
          ),
      )
    : []}
  {@const summary = computeWebhookDeliverySummary(rawDeliveries)}
  {@const visibleDeliveries =
    deliveryFilter === 'all'
      ? rawDeliveries
      : deliveryFilter === '2xx'
        ? rawDeliveries.filter((d) => d.statusCode >= 200 && d.statusCode < 300)
        : rawDeliveries.filter((d) => d.statusCode < 200 || d.statusCode >= 300)}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="webhook-delivery-table"
    data-widget-id={widgetId}
    data-testid="surface-webhook-delivery-table"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="Webhook delivery filter">
        {#each [['all', 'ALL'], ['2xx', '2XX'], ['error', 'ERR']] as [fKey, fLabel] (fKey)}
          <button
            type="button"
            role="tab"
            aria-selected={deliveryFilter === fKey}
            data-testid="surface-webhook-filter-{widgetId}-{fKey}"
            class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium transition-colors {deliveryFilter === fKey ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
            onclick={() => {
              deliveryFilter = fKey as 'all' | '2xx' | 'error';
            }}
          >
            {fLabel}
          </button>
        {/each}
      </div>
    </div>

    <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
      <span class="rounded-[2px] bg-success/15 px-1.5 py-0.5 text-success">{summary.successCount}/{summary.totalDeliveries} delivered</span>
      {#if summary.failedCount > 0}
        <span class="rounded-[2px] bg-destructive/15 px-1.5 py-0.5 text-destructive">{summary.failedCount} failed</span>
      {/if}
      {#if summary.retryingCount > 0}
        <span class="rounded-[2px] bg-warning/15 px-1.5 py-0.5 text-warning">{summary.retryingCount} retried</span>
      {/if}
      {#if summary.signatureFailureCount > 0}
        <span class="rounded-[2px] bg-destructive/15 px-1.5 py-0.5 text-destructive">{summary.signatureFailureCount} bad HMAC</span>
      {/if}
    </div>

    <div class="w-full overflow-x-auto rounded-[4px] border border-border">
      <table class="w-full border-collapse text-xs">
        <thead>
          <tr class="border-b border-border bg-muted/50 text-muted-foreground">
            <th class="px-2.5 py-2 text-start font-medium">Event / Endpoint</th>
            <th class="px-2.5 py-2 text-start font-medium">HTTP</th>
            <th class="px-2.5 py-2 text-start font-medium">HMAC</th>
            <th class="px-2.5 py-2 text-end font-medium">Attempts / Latency</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-border">
          {#each visibleDeliveries as item (item.id)}
            {@const isSelected = selectedDeliveryId === item.id}
            <tr class={isSelected ? 'bg-primary/6' : 'bg-background'}>
              <td class="px-2.5 py-2">
                <button
                  type="button"
                  disabled={!hasParam}
                  data-testid="surface-webhook-row-{widgetId}-{item.id}"
                  class="flex flex-col items-start gap-0.5 border-0 bg-transparent p-0 text-start {hasParam ? 'cursor-pointer hover:text-primary' : 'cursor-default'}"
                  onclick={() => {
                    if (!hasParam) return;
                    selectedDeliveryId = item.id;
                    emitParam(props['param'], item.id);
                  }}
                >
                  <span class="font-mono text-xs font-semibold text-foreground">{item.eventType}</span>
                  <span class="font-mono text-[10px] text-muted-foreground">{item.endpoint}</span>
                </button>
              </td>
              <td class="px-2.5 py-2">
                <span class="rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums {statusCodeBadgeClass(item.statusCode)}">
                  {item.statusCode}
                </span>
              </td>
              <td class="px-2.5 py-2">
                <span class="rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] uppercase {signatureBadgeClass(item.signatureState)}">
                  {item.signatureState ?? 'unsigned'}
                </span>
              </td>
              <td class="px-2.5 py-2 text-end font-mono text-[11px] tabular-nums text-muted-foreground">
                <span>#{item.attempts}</span>
                {#if typeof item.latencyMs === 'number'}
                  <span class="ms-1.5 text-foreground">{item.latencyMs}ms</span>
                {/if}
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </section>
{:else if widgetType === 'secret-rotation-card'}
  {@const actionLabel = typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasAction = typeof props['actionParam'] === 'string' && props['actionParam'].length > 0 && actionLabel.length > 0}
  {@const rawSecrets = Array.isArray(props['secrets'])
    ? props['secrets'].filter(
        (
          s,
        ): s is {
          id: string;
          name: string;
          vault?: string;
          ageDays: number;
          maxAgeDays: number;
          status: 'healthy' | 'expiring-soon' | 'overdue' | 'revoked';
          maskedFingerprint?: string;
        } =>
          Boolean(
            s &&
              typeof s === 'object' &&
              typeof (s as Record<string, unknown>)['id'] === 'string',
          ),
      )
    : []}
  {@const summary = computeSecretRotationSummary(rawSecrets)}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="secret-rotation-card"
    data-widget-id={widgetId}
    data-testid="surface-secret-rotation-card"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <span class="rounded-[2px] bg-success/15 px-1.5 py-0.5 text-success">{summary.healthyCount}/{summary.totalSecrets} healthy</span>
        {#if summary.expiringSoonCount > 0}
          <span class="rounded-[2px] bg-warning/15 px-1.5 py-0.5 text-warning">{summary.expiringSoonCount} expiring</span>
        {/if}
        {#if summary.overdueCount > 0}
          <span class="rounded-[2px] bg-destructive/15 px-1.5 py-0.5 text-destructive">{summary.overdueCount} overdue</span>
        {/if}
        {#if hasAction}
          <button
            type="button"
            data-testid="surface-secret-rotate-action-{widgetId}"
            class="inline-flex h-6 cursor-pointer items-center rounded-[2px] border-0 bg-primary px-2.5 font-sans text-[11px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
            onclick={() => emitParam(props['actionParam'], 'rotate_overdue')}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-2 p-0">
      {#each rawSecrets as sec (sec.id)}
        {@const pct = Math.min(100, Math.max(0, Math.round((sec.ageDays / Math.max(1, sec.maxAgeDays)) * 100)))}
        <li
          data-testid="surface-secret-item-{widgetId}-{sec.id}"
          class="flex flex-col gap-1.5 rounded-[4px] border border-border bg-background p-2.5 text-xs"
        >
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="font-medium text-foreground">{sec.name}</span>
              {#if sec.vault}
                <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">{sec.vault}</span>
              {/if}
              {#if sec.maskedFingerprint}
                <code class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-foreground">{sec.maskedFingerprint}</code>
              {/if}
            </div>
            <div class="flex items-center gap-2 font-mono text-[11px] tabular-nums">
              <span class="text-muted-foreground">{sec.ageDays}d / {sec.maxAgeDays}d</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {secretStatusBadgeClass(sec.status)}">
                {sec.status}
              </span>
            </div>
          </div>
          <div class="h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              class="h-full rounded-full {sec.status === 'overdue' || sec.status === 'revoked' ? 'bg-destructive' : sec.status === 'expiring-soon' ? 'bg-warning' : 'bg-success'}"
              style:width={`${pct}%`}
            ></div>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'queue-backlog-card'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const rawQueues = Array.isArray(props['queues'])
    ? props['queues'].filter(
        (
          q,
        ): q is {
          id: string;
          queueName: string;
          consumerGroup?: string;
          lagCount: number;
          dlqCount?: number;
          publishRatePerSec: number;
          consumeRatePerSec: number;
        } =>
          Boolean(
            q &&
              typeof q === 'object' &&
              typeof (q as Record<string, unknown>)['id'] === 'string',
          ),
      )
    : []}
  {@const summary = computeQueueBacklogSummary(rawQueues)}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="queue-backlog-card"
    data-widget-id={widgetId}
    data-testid="surface-queue-backlog-card"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <span class="rounded-[2px] bg-muted px-1.5 py-0.5 text-foreground">{summary.totalLag} total lag</span>
        {#if summary.totalDlq > 0}
          <span class="rounded-[2px] bg-destructive/15 px-1.5 py-0.5 text-destructive">{summary.totalDlq} DLQ</span>
        {/if}
        {#if summary.growingQueueIds.length > 0}
          <span class="rounded-[2px] bg-warning/15 px-1.5 py-0.5 text-warning">{summary.growingQueueIds.length} growing</span>
        {/if}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-2 p-0">
      {#each rawQueues as q (q.id)}
        {@const netRate = q.consumeRatePerSec - q.publishRatePerSec}
        {@const isGrowing = q.lagCount > 0 && netRate <= 0}
        {@const etaMins = q.lagCount <= 0 ? 0 : netRate > 0 ? Number((q.lagCount / (netRate * 60)).toFixed(1)) : -1}
        {@const isSelected = selectedQueueId === q.id}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-queue-row-{widgetId}-{q.id}"
            class="flex w-full flex-wrap items-center justify-between gap-2 rounded-[4px] border p-2.5 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : isGrowing ? 'border-warning/60 bg-warning/5' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedQueueId = q.id;
              emitParam(props['param'], q.id);
            }}
          >
            <div class="flex flex-col gap-0.5">
              <div class="flex flex-wrap items-center gap-1.5">
                <code class="font-mono text-xs font-semibold text-foreground">{q.queueName}</code>
                {#if q.consumerGroup}
                  <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">{q.consumerGroup}</span>
                {/if}
              </div>
              <span class="font-mono text-[10px] tabular-nums text-muted-foreground">
                in {q.publishRatePerSec}/s · out {q.consumeRatePerSec}/s
              </span>
            </div>

            <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
              <span class="rounded-[2px] bg-muted px-1.5 py-0.5 text-foreground">lag {q.lagCount}</span>
              {#if typeof q.dlqCount === 'number' && q.dlqCount > 0}
                <span class="rounded-[2px] bg-destructive/15 px-1.5 py-0.5 text-destructive">DLQ {q.dlqCount}</span>
              {/if}
              {#if isGrowing}
                <span class="rounded-[2px] bg-warning/15 px-1.5 py-0.5 font-semibold text-warning">GROWING</span>
              {:else if etaMins > 0}
                <span class="rounded-[2px] bg-info/15 px-1.5 py-0.5 text-info">ETA {etaMins}m</span>
              {:else}
                <span class="rounded-[2px] bg-success/15 px-1.5 py-0.5 text-success">DRAINED</span>
              {/if}
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'compliance-control-table'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const rawControls = Array.isArray(props['controls'])
    ? props['controls'].filter(
        (
          c,
        ): c is {
          controlId: string;
          title: string;
          framework: string;
          status: 'passing' | 'drifting' | 'failing' | 'waived';
          automatedChecks?: number;
          owner?: string;
        } =>
          Boolean(
            c &&
              typeof c === 'object' &&
              typeof (c as Record<string, unknown>)['controlId'] === 'string',
          ),
      )
    : []}
  {@const summary = computeComplianceControlSummary(rawControls)}
  {@const visibleControls =
    controlFilter === 'all' ? rawControls : rawControls.filter((c) => c.status === controlFilter)}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="compliance-control-table"
    data-widget-id={widgetId}
    data-testid="surface-compliance-control-table"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-2">
        <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] bg-success/15 px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-success">
          {summary.compliancePercent}% compliant
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="Compliance status filter">
        {#each ['all', 'passing', 'drifting', 'failing'] as st (st)}
          <button
            type="button"
            role="tab"
            aria-selected={controlFilter === st}
            data-testid="surface-compliance-filter-{widgetId}-{st}"
            class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {controlFilter === st ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
            onclick={() => {
              controlFilter = st as 'all' | 'passing' | 'drifting' | 'failing';
            }}
          >
            {st}
          </button>
        {/each}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleControls as ctrl (ctrl.controlId)}
        {@const isSelected = selectedControlId === ctrl.controlId}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-compliance-row-{widgetId}-{ctrl.controlId}"
            class="flex w-full flex-wrap items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedControlId = ctrl.controlId;
              emitParam(props['param'], ctrl.controlId);
            }}
          >
            <div class="flex flex-wrap items-center gap-2">
              <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold text-foreground">{ctrl.framework}</span>
              <code class="font-mono text-xs font-semibold text-foreground">{ctrl.controlId}</code>
              <span class="text-foreground">{ctrl.title}</span>
            </div>
            <div class="flex items-center gap-2 font-mono text-[11px] tabular-nums">
              {#if typeof ctrl.automatedChecks === 'number'}
                <span class="text-muted-foreground">{ctrl.automatedChecks} checks</span>
              {/if}
              {#if ctrl.owner}
                <span class="text-muted-foreground">@{ctrl.owner}</span>
              {/if}
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {controlStatusBadgeClass(ctrl.status)}">
                {ctrl.status}
              </span>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
