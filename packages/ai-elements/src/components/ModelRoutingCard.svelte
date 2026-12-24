<script module lang="ts">
  export type ModelRoutingSemanticSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'routes'
    | 'candidate'
    | 'actions';

  export type ModelRoutingStrategy =
    | 'latency-first'
    | 'cost-first'
    | 'quality-tier'
    | 'fallback-chain'
    | 'canary-hedge';

  export type ModelCandidateStatus =
    | 'selected'
    | 'standby'
    | 'rate-limited'
    | 'circuit-open'
    | 'skipped';

  export interface ModelRouteCandidate {
    readonly id: string;
    readonly modelId: string;
    readonly provider?: string | undefined;
    readonly status: ModelCandidateStatus;
    readonly ttftMs?: number | undefined;
    readonly estimatedCostUsd?: number | undefined;
    readonly score?: number | undefined;
    readonly reason?: string | undefined;
  }

  export interface ModelRoutingSummary {
    readonly totalCandidates: number;
    readonly healthyCandidates: number;
    readonly degradedCandidates: number;
    readonly selectedModelId: string | null;
    readonly fallbackTriggered: boolean;
  }

  export function computeModelRoutingSummary(
    candidates: readonly ModelRouteCandidate[],
  ): ModelRoutingSummary {
    let healthyCandidates = 0;
    let degradedCandidates = 0;
    let selectedModelId: string | null = null;

    for (const c of candidates) {
      if (c.status === 'selected') {
        selectedModelId = c.modelId;
        healthyCandidates += 1;
      } else if (c.status === 'standby') {
        healthyCandidates += 1;
      } else if (c.status === 'rate-limited' || c.status === 'circuit-open') {
        degradedCandidates += 1;
      }
    }

    const firstCandidate = candidates[0];
    const fallbackTriggered =
      degradedCandidates > 0 ||
      Boolean(
        firstCandidate &&
          selectedModelId !== null &&
          firstCandidate.modelId !== selectedModelId,
      );

    return {
      totalCandidates: candidates.length,
      healthyCandidates,
      degradedCandidates,
      selectedModelId,
      fallbackTriggered,
    };
  }

  export interface ModelRoutingCardProps {
    requestId?: string | undefined;
    title: string;
    subtitle?: string | undefined;
    strategy?: ModelRoutingStrategy | undefined;
    intentLabel?: string | undefined;
    candidates: readonly ModelRouteCandidate[];
    allowManualPin?: boolean | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onPinModel?: ((candidate: ModelRouteCandidate) => void) | undefined;
    onRetryFallback?: ((requestId: string | undefined) => void) | undefined;
    classNames?:
      | Partial<Readonly<Record<ModelRoutingSemanticSlot, string>>>
      | undefined;
    styles?:
      | Partial<Readonly<Record<ModelRoutingSemanticSlot, string>>>
      | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import {
    AlertTriangle,
    CheckCircle2,
    ChevronDown,
    GitBranch,
    Pin,
    RefreshCw,
  } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import { resolveAISemanticContext, useAIProviderContext } from '../ai-provider-context.js';
  import { cn } from '../utils.js';

  let {
    requestId,
    title,
    subtitle,
    strategy = 'fallback-chain',
    intentLabel,
    candidates,
    allowManualPin = true,
    collapsible = true,
    defaultExpanded = true,
    onPinModel,
    onRetryFallback,
    classNames,
    styles,
    class: className = '',
    style,
  }: ModelRoutingCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<ModelRoutingSemanticSlot>(
      aiContext,
      'ModelRoutingCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let pinnedCandidateId = $state<string | null>(null);

  const effectiveCandidates = $derived(
    pinnedCandidateId === null
      ? candidates
      : candidates.map((c) =>
          c.id === pinnedCandidateId
            ? { ...c, status: 'selected' as const }
            : c.status === 'selected'
              ? { ...c, status: 'standby' as const }
              : c,
        ),
  );

  const summary = $derived(computeModelRoutingSummary(effectiveCandidates));

  function statusBadgeClass(status: ModelCandidateStatus): string {
    if (status === 'selected') return 'bg-success/15 text-success';
    if (status === 'standby') return 'bg-info/15 text-info';
    if (status === 'rate-limited') return 'bg-warning/15 text-warning';
    if (status === 'circuit-open') return 'bg-destructive/15 text-destructive';
    return 'bg-muted text-muted-foreground';
  }

  function statusLabel(status: ModelCandidateStatus): string {
    if (status === 'selected') return isZh ? '已命中路由' : 'Selected';
    if (status === 'standby') return isZh ? '热备待命' : 'Standby';
    if (status === 'rate-limited') return isZh ? '429 限流降级' : 'Rate Limited';
    if (status === 'circuit-open') return isZh ? '熔断跳闸' : 'Circuit Open';
    return isZh ? '策略跳过' : 'Skipped';
  }

  function handlePinCandidate(candidate: ModelRouteCandidate): void {
    pinnedCandidateId = candidate.id;
    onPinModel?.(candidate);
    aiContext.telemetry.onFeedback?.({
      component: 'ModelRoutingCard',
      value: `pin:${candidate.modelId}`,
      ...(requestId !== undefined ? { targetId: requestId } : {}),
    });
  }

  function handleRetry(): void {
    onRetryFallback?.(requestId);
    aiContext.telemetry.onFeedback?.({
      component: 'ModelRoutingCard',
      value: 'retry_fallback',
      ...(requestId !== undefined ? { targetId: requestId } : {}),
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
  data-svadmin-component="ModelRoutingCard"
  data-slot="model-routing-root"
  data-strategy={strategy}
  data-testid="ai-model-routing-card"
>
  <header
    class={cn('flex flex-wrap items-start justify-between gap-2', semantic.classes['header'])}
    style={semantic.styles['header']}
    data-slot="model-routing-header"
  >
    <div class="flex min-w-0 flex-1 items-start gap-2">
      <GitBranch class="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
      <div class="flex min-w-0 flex-col gap-0.5">
        <div class="flex flex-wrap items-center gap-1.5">
          <h4 class="m-0 truncate text-sm font-semibold text-foreground">{title}</h4>
          <span class="rounded-[2px] bg-primary/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary">
            {strategy}
          </span>
          {#if summary.selectedModelId}
            <code
              data-testid="ai-model-routing-selected-badge"
              class="rounded-[2px] bg-success/15 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-success"
            >
              {summary.selectedModelId}
            </code>
          {/if}
        </div>
        {#if subtitle}
          <p class="m-0 text-xs text-muted-foreground">{subtitle}</p>
        {/if}
      </div>
    </div>

    {#if collapsible}
      <button
        type="button"
        aria-expanded={expanded}
        aria-label={expanded
          ? (isZh ? '收起模型路由卡' : 'Collapse model routing card')
          : (isZh ? '展开模型路由卡' : 'Expand model routing card')}
        data-testid="ai-model-routing-toggle"
        class="inline-flex size-6 cursor-pointer items-center justify-center rounded-[2px] border-0 bg-transparent text-muted-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground"
        onclick={() => {
          expanded = !expanded;
        }}
      >
        <ChevronDown
          class={cn(
            'size-3.5 transition-transform duration-150 motion-reduce:transition-none',
            !expanded && '-rotate-90',
          )}
          aria-hidden="true"
        />
      </button>
    {/if}
  </header>

  {#if expanded}
    <div
      class={cn('flex flex-wrap items-center justify-between gap-2 text-xs', semantic.classes['summary'])}
      style={semantic.styles['summary']}
      data-slot="model-routing-summary"
    >
      <div class="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
        {#if intentLabel}
          <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-foreground">{intentLabel}</span>
        {/if}
        {#if summary.fallbackTriggered}
          <span
            data-testid="ai-model-routing-fallback-flag"
            class="inline-flex items-center gap-1 font-medium text-warning"
          >
            <AlertTriangle class="size-3.5" aria-hidden="true" />
            {isZh
              ? `触发自动故障转移（${summary.degradedCandidates} 个上游降级）`
              : `Fallback engaged (${summary.degradedCandidates} degraded upstream)`}
          </span>
        {:else}
          <span class="inline-flex items-center gap-1 text-success">
            <CheckCircle2 class="size-3.5" aria-hidden="true" />
            {isZh ? '首选模型直连健康' : 'Primary route healthy'}
          </span>
        {/if}
      </div>
      <span class="font-mono text-[11px] tabular-nums text-muted-foreground">
        {summary.healthyCandidates}/{summary.totalCandidates} {isZh ? '可用节点' : 'healthy'}
      </span>
    </div>

    <ol
      class={cn('m-0 flex list-none flex-col gap-2 p-0', semantic.classes['routes'])}
      style={semantic.styles['routes']}
      data-slot="model-routing-routes"
    >
      {#each effectiveCandidates as cand (cand.id)}
        {@const isActive = cand.status === 'selected'}
        <li
          data-testid="ai-model-routing-candidate-{cand.id}"
          class={cn(
            'flex flex-col gap-1.5 rounded-[4px] border p-2.5 text-xs transition-colors',
            isActive
              ? 'border-primary/50 bg-primary/6'
              : cand.status === 'circuit-open'
                ? 'border-destructive/40 bg-destructive/5'
                : 'border-border/80 bg-[var(--svadmin-fill-1,var(--muted))]/35',
            semantic.classes['candidate'],
          )}
          style={semantic.styles['candidate']}
        >
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex flex-wrap items-center gap-1.5">
              <code class="font-mono text-xs font-semibold text-foreground">{cand.modelId}</code>
              {#if cand.provider}
                <span class="rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                  {cand.provider}
                </span>
              {/if}
              <span class={cn('rounded-[2px] px-1.5 py-0.5 text-[10px] font-medium', statusBadgeClass(cand.status))}>
                {statusLabel(cand.status)}
              </span>
            </div>

            <div class="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums text-muted-foreground">
              {#if typeof cand.ttftMs === 'number'}
                <span>TTFT <strong class="text-foreground">{cand.ttftMs}ms</strong></span>
              {/if}
              {#if typeof cand.estimatedCostUsd === 'number'}
                <span>${cand.estimatedCostUsd.toFixed(4)}</span>
              {/if}
              {#if typeof cand.score === 'number'}
                <span>score {cand.score.toFixed(2)}</span>
              {/if}
              {#if allowManualPin && cand.status !== 'circuit-open' && !isActive}
                <button
                  type="button"
                  data-testid="ai-model-routing-pin-{cand.id}"
                  class="inline-flex cursor-pointer items-center gap-1 rounded-[2px] border border-border bg-card px-2 py-0.5 font-sans text-[11px] text-foreground transition-colors hover:border-primary hover:text-primary"
                  onclick={() => handlePinCandidate(cand)}
                >
                  <Pin class="size-3" aria-hidden="true" />
                  <span>{isZh ? '锁定此模型' : 'Pin'}</span>
                </button>
              {/if}
            </div>
          </div>

          {#if cand.reason}
            <p class="m-0 text-[11px] text-muted-foreground">{cand.reason}</p>
          {/if}
        </li>
      {/each}
    </ol>

    {#if onRetryFallback}
      <footer
        class={cn('flex items-center justify-end pt-0.5', semantic.classes['actions'])}
        style={semantic.styles['actions']}
        data-slot="model-routing-actions"
      >
        <button
          type="button"
          data-testid="ai-model-routing-retry"
          class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-card px-2.5 text-xs text-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))]"
          onclick={handleRetry}
        >
          <RefreshCw class="size-3.5" aria-hidden="true" />
          <span>{isZh ? '重新探测路由链路' : 'Re-probe Route Chain'}</span>
        </button>
      </footer>
    {/if}
  {/if}
</section>
