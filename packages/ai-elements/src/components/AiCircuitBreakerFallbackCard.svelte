<script module lang="ts">
  export type AiCircuitBreakerSemanticSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'upstreams'
    | 'actions';

  export type AiCircuitState =
    | 'closed'
    | 'half-open'
    | 'open';

  export type AiFailoverPolicyMode =
    | 'latency-hedged'
    | 'sequential-tier'
    | 'quota-spillover'
    | 'regional-residency';

  export type AiFleetAvailabilityPosture =
    | 'nominal'
    | 'failover-active'
    | 'half-open-probing'
    | 'all-tripped';

  export interface AiUpstreamEndpointHealth {
    readonly id: string;
    readonly endpointName: string;
    readonly regionCode: string;
    readonly priorityRank: number;
    readonly circuitState: AiCircuitState;
    readonly errorRate5xxPercent: number;
    readonly rateLimit429Percent: number;
    readonly ttftP95Ms: number;
    readonly cooldownRemainingSeconds: number;
    readonly activeTrafficPercent: number;
  }

  export interface AiCircuitBreakerSummaryInput {
    readonly posture: AiFleetAvailabilityPosture;
    readonly upstreams?: readonly AiUpstreamEndpointHealth[] | undefined;
  }

  export interface AiCircuitBreakerSummary {
    readonly posture: AiFleetAvailabilityPosture;
    readonly totalUpstreams: number;
    readonly closedCount: number;
    readonly halfOpenCount: number;
    readonly openTrippedCount: number;
    readonly activePrimaryEndpoint: string;
    readonly weightedTtftP95Ms: number;
    readonly maxErrorOrThrottlePercent: number;
    readonly healthyQuorum: boolean;
  }

  export function computeAiCircuitBreakerSummary(
    input: AiCircuitBreakerSummaryInput,
  ): AiCircuitBreakerSummary {
    const upstreams = input.upstreams ?? [];
    let closedCount = 0;
    let halfOpenCount = 0;
    let openTrippedCount = 0;
    let activePrimaryEndpoint = 'none';
    let highestTraffic = -1;
    let weightedTtftNumerator = 0;
    let totalTrafficWeight = 0;
    let maxErrorOrThrottlePercent = 0;

    for (const up of upstreams) {
      if (up.circuitState === 'closed') closedCount += 1;
      else if (up.circuitState === 'half-open') halfOpenCount += 1;
      else openTrippedCount += 1;

      const weight = Math.max(0, up.activeTrafficPercent);
      if (weight > highestTraffic && up.circuitState !== 'open') {
        highestTraffic = weight;
        activePrimaryEndpoint = up.endpointName;
      }
      weightedTtftNumerator += Math.max(0, up.ttftP95Ms) * weight;
      totalTrafficWeight += weight;

      const combinedErr = Math.min(
        100,
        Math.max(0, up.errorRate5xxPercent) + Math.max(0, up.rateLimit429Percent),
      );
      if (combinedErr > maxErrorOrThrottlePercent) {
        maxErrorOrThrottlePercent = combinedErr;
      }
    }

    const weightedTtftP95Ms =
      totalTrafficWeight > 0
        ? Math.round(weightedTtftNumerator / totalTrafficWeight)
        : upstreams.length > 0
          ? Math.round(
              upstreams.reduce((acc, u) => acc + Math.max(0, u.ttftP95Ms), 0) / upstreams.length,
            )
          : 0;

    return {
      posture: input.posture,
      totalUpstreams: upstreams.length,
      closedCount,
      halfOpenCount,
      openTrippedCount,
      activePrimaryEndpoint,
      weightedTtftP95Ms,
      maxErrorOrThrottlePercent: Number(maxErrorOrThrottlePercent.toFixed(1)),
      healthyQuorum: closedCount > 0 && input.posture !== 'all-tripped',
    };
  }

  export interface AiCircuitBreakerFallbackCardProps {
    gatewayId?: string | undefined;
    title: string;
    policyMode?: AiFailoverPolicyMode | undefined;
    modelAlias?: string | undefined;
    posture: AiFleetAvailabilityPosture;
    upstreams?: readonly AiUpstreamEndpointHealth[] | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onForceFailover?: ((gatewayId: string | undefined) => void) | undefined;
    onResetHalfOpen?: ((gatewayId: string | undefined) => void) | undefined;
    onExportHealthLog?: ((gatewayId: string | undefined) => void) | undefined;
    onInspectUpstream?: ((upstreamId: string, gatewayId: string | undefined) => void) | undefined;
    classNames?: Partial<Readonly<Record<AiCircuitBreakerSemanticSlot, string>>> | undefined;
    styles?: Partial<Readonly<Record<AiCircuitBreakerSemanticSlot, string>>> | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import { Activity, ArrowRightLeft, ChevronDown, Download, RotateCcw } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import { resolveAISemanticContext, useAIProviderContext } from '../ai-provider-context.js';
  import { cn } from '../utils.js';

  let {
    gatewayId,
    title,
    policyMode = 'latency-hedged',
    modelAlias = 'enterprise-reasoning-tier',
    posture,
    upstreams = [],
    collapsible = true,
    defaultExpanded = true,
    onForceFailover,
    onResetHalfOpen,
    onExportHealthLog,
    onInspectUpstream,
    classNames,
    styles,
    class: className = '',
    style,
  }: AiCircuitBreakerFallbackCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<AiCircuitBreakerSemanticSlot>(
      aiContext,
      'AiCircuitBreakerFallbackCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let upstreamFilter = $state<'all' | 'tripped' | 'degraded'>('all');

  const summary = $derived(
    computeAiCircuitBreakerSummary({
      posture,
      upstreams,
    }),
  );

  const visibleUpstreams = $derived(
    upstreamFilter === 'all'
      ? upstreams
      : upstreamFilter === 'tripped'
        ? upstreams.filter((u) => u.circuitState === 'open')
        : upstreams.filter(
            (u) =>
              u.circuitState !== 'closed' ||
              u.errorRate5xxPercent > 1 ||
              u.rateLimit429Percent > 5,
          ),
  );

  function postureBadgeClass(p: AiFleetAvailabilityPosture): string {
    if (p === 'nominal') return 'bg-success/15 text-success';
    if (p === 'failover-active' || p === 'half-open-probing') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: AiFleetAvailabilityPosture): string {
    if (!isZh) return p;
    if (p === 'nominal') return '主链路健康';
    if (p === 'failover-active') return '已切换灾备';
    if (p === 'half-open-probing') return '半开探测中';
    return '全节点熔断';
  }

  function circuitBadgeClass(state: AiCircuitState): string {
    if (state === 'closed') return 'bg-success/15 text-success';
    if (state === 'half-open') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function handleForceFailover(): void {
    onForceFailover?.(gatewayId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiCircuitBreakerFallbackCard',
      value: 'cb_force_failover',
      ...(gatewayId !== undefined ? { targetId: gatewayId } : {}),
    });
  }

  function handleResetHalfOpen(): void {
    onResetHalfOpen?.(gatewayId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiCircuitBreakerFallbackCard',
      value: 'cb_reset_half_open',
      ...(gatewayId !== undefined ? { targetId: gatewayId } : {}),
    });
  }

  function handleExport(): void {
    onExportHealthLog?.(gatewayId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiCircuitBreakerFallbackCard',
      value: 'cb_export_health_log',
      ...(gatewayId !== undefined ? { targetId: gatewayId } : {}),
    });
  }

  function handleInspectUpstream(upstreamId: string): void {
    onInspectUpstream?.(upstreamId, gatewayId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiCircuitBreakerFallbackCard',
      value: `cb_inspect_upstream:${upstreamId}`,
      ...(gatewayId !== undefined ? { targetId: gatewayId } : {}),
    });
  }
</script>

<section
  aria-label={title}
  dir={aiContext.dir}
  class={cn(
    'flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-3.5 text-foreground shadow-xs',
    semantic.classes['root'],
    className,
  )}
  style={[semantic.styles['root'], style].filter(Boolean).join('; ') || undefined}
  data-svadmin-component="AiCircuitBreakerFallbackCard"
  data-slot="circuit-breaker-root"
  data-cb-policy={policyMode}
  data-cb-posture={posture}
  data-testid="ai-circuit-breaker-fallback-card"
>
  <header
    class={cn('flex flex-wrap items-start justify-between gap-2', semantic.classes['header'])}
    style={semantic.styles['header']}
    data-slot="circuit-breaker-header"
  >
    <div class="flex min-w-0 flex-1 items-center gap-2">
      <Activity
        class={cn(
          'size-4 shrink-0',
          !summary.healthyQuorum ? 'text-destructive' : 'text-primary',
        )}
        aria-hidden="true"
      />
      <div class="flex flex-wrap items-center gap-1.5">
        <h4 class="m-0 truncate text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] bg-primary/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-primary">
          {policyMode}
        </span>
        {#if modelAlias}
          <code class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            {modelAlias}
          </code>
        {/if}
        <span
          data-testid="ai-cb-posture-badge"
          class={cn(
            'rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase',
            postureBadgeClass(posture),
          )}
        >
          {postureLabel(posture)}
        </span>
      </div>
    </div>

    {#if collapsible}
      <button
        type="button"
        aria-expanded={expanded}
        aria-label={expanded
          ? (isZh ? '收起推理网关熔断灾备卡片' : 'Collapse AI circuit breaker card')
          : (isZh ? '展开推理网关熔断灾备卡片' : 'Expand AI circuit breaker card')}
        data-testid="ai-cb-toggle"
        class="inline-flex size-6 cursor-pointer items-center justify-center rounded-[2px] border-0 bg-transparent text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        onclick={() => {
          expanded = !expanded;
        }}
      >
        <ChevronDown
          class={cn('size-4 transition-transform', !expanded && '-rotate-90')}
          aria-hidden="true"
        />
      </button>
    {/if}
  </header>

  {#if expanded}
    <div
      class={cn(
        'grid grid-cols-2 gap-2 rounded-md border border-border bg-muted/35 p-2.5 sm:grid-cols-4',
        semantic.classes['summary'],
      )}
      style={semantic.styles['summary']}
      data-slot="circuit-breaker-summary"
      data-testid="ai-cb-summary"
    >
      <div class="flex flex-col gap-0.5">
        <span class="text-[11px] text-muted-foreground">{isZh ? '健康闭合节点' : 'Closed Healthy'}</span>
        <span data-testid="ai-cb-closed-count" class="font-mono text-sm font-semibold tabular-nums text-success">
          {summary.closedCount}/{summary.totalUpstreams}
        </span>
      </div>
      <div class="flex flex-col gap-0.5">
        <span class="text-[11px] text-muted-foreground">{isZh ? '已熔断隔离' : 'Tripped Open'}</span>
        <span
          data-testid="ai-cb-tripped-count"
          class={cn(
            'font-mono text-sm font-semibold tabular-nums',
            summary.openTrippedCount === 0 ? 'text-success' : 'text-destructive',
          )}
        >
          {summary.openTrippedCount}
        </span>
      </div>
      <div class="flex flex-col gap-0.5">
        <span class="text-[11px] text-muted-foreground">{isZh ? '加权首字延迟 P95' : 'Weighted TTFT P95'}</span>
        <span class="font-mono text-sm font-semibold tabular-nums text-foreground">
          {summary.weightedTtftP95Ms}ms
        </span>
      </div>
      <div class="flex flex-col gap-0.5">
        <span class="text-[11px] text-muted-foreground">{isZh ? '当前承载主节点' : 'Active Primary'}</span>
        <span data-testid="ai-cb-active-primary" class="truncate font-mono text-xs font-semibold text-foreground">
          {summary.activePrimaryEndpoint}
        </span>
      </div>
    </div>

    <div
      class={cn('flex flex-col gap-2', semantic.classes['upstreams'])}
      style={semantic.styles['upstreams']}
      data-slot="circuit-breaker-upstreams"
    >
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-xs font-medium text-muted-foreground">
          {isZh ? `上游推理端点状态 (${visibleUpstreams.length}/${upstreams.length})` : `Upstream Inference Endpoints (${visibleUpstreams.length}/${upstreams.length})`}
        </span>
        <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label={isZh ? '熔断状态筛选' : 'Circuit state filter'}>
          {#each [
            { key: 'all', label: isZh ? '全部' : 'All' },
            { key: 'tripped', label: isZh ? '已熔断' : 'Tripped' },
            { key: 'degraded', label: isZh ? '异常 / 限流' : 'Degraded' },
          ] as tab (tab.key)}
            <button
              type="button"
              role="tab"
              aria-selected={upstreamFilter === tab.key}
              data-testid="ai-cb-filter-{tab.key}"
              class={cn(
                'cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium transition-colors',
                upstreamFilter === tab.key
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:text-foreground',
              )}
              onclick={() => {
                upstreamFilter = tab.key as 'all' | 'tripped' | 'degraded';
              }}
            >
              {tab.label}
            </button>
          {/each}
        </div>
      </div>

      <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
        {#each visibleUpstreams as up (up.id)}
          <li>
            <button
              type="button"
              disabled={!onInspectUpstream}
              data-testid="ai-cb-upstream-{up.id}"
              class={cn(
                'flex w-full flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-background px-2.5 py-2 text-start text-xs transition-colors',
                onInspectUpstream ? 'cursor-pointer hover:border-primary/60' : 'cursor-default',
              )}
              onclick={() => handleInspectUpstream(up.id)}
            >
              <div class="flex min-w-0 flex-wrap items-center gap-1.5">
                <code class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold text-foreground">
                  P{up.priorityRank}
                </code>
                <span class="font-mono text-xs font-semibold text-foreground">{up.endpointName}</span>
                <span class="rounded-[2px] bg-muted/70 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                  {up.regionCode} · {up.activeTrafficPercent}% traffic
                </span>
              </div>
              <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
                <span class="text-muted-foreground">
                  5xx {up.errorRate5xxPercent}% · 429 {up.rateLimit429Percent}% · {up.ttftP95Ms}ms
                  {#if up.cooldownRemainingSeconds > 0}
                    · cooldown {up.cooldownRemainingSeconds}s
                  {/if}
                </span>
                <span class={cn('rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase', circuitBadgeClass(up.circuitState))}>
                  {up.circuitState}
                </span>
              </div>
            </button>
          </li>
        {/each}
      </ul>
    </div>

    {#if onForceFailover || onResetHalfOpen || onExportHealthLog}
      <footer
        class={cn('flex flex-wrap items-center justify-end gap-2 border-t border-border pt-2.5', semantic.classes['actions'])}
        style={semantic.styles['actions']}
        data-slot="circuit-breaker-actions"
      >
        {#if onExportHealthLog}
          <button
            type="button"
            data-testid="ai-cb-export-btn"
            class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border-0 bg-muted px-2.5 text-xs font-medium text-foreground transition-colors hover:text-primary"
            onclick={handleExport}
          >
            <Download class="size-3.5" aria-hidden="true" />
            <span>{isZh ? '导出熔断日志' : 'Export Health Log'}</span>
          </button>
        {/if}
        {#if onResetHalfOpen && (summary.openTrippedCount > 0 || summary.halfOpenCount > 0)}
          <button
            type="button"
            data-testid="ai-cb-reset-btn"
            class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border-0 bg-muted px-2.5 text-xs font-medium text-foreground transition-colors hover:text-primary"
            onclick={handleResetHalfOpen}
          >
            <RotateCcw class="size-3.5" aria-hidden="true" />
            <span>{isZh ? '触发半开探测恢复' : 'Probe Half-Open'}</span>
          </button>
        {/if}
        {#if onForceFailover}
          <button
            type="button"
            data-testid="ai-cb-failover-btn"
            class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border-0 bg-primary px-2.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
            onclick={handleForceFailover}
          >
            <ArrowRightLeft class="size-3.5" aria-hidden="true" />
            <span>{isZh ? '强制切换备用链路' : 'Force Failover'}</span>
          </button>
        {/if}
      </footer>
    {/if}
  {/if}
</section>
