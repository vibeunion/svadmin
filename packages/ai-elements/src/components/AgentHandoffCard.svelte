<script module lang="ts">
  export type AgentHandoffSemanticSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'hops'
    | 'actions';

  export type AgentHandoffProtocol =
    | 'a2a-jsonrpc'
    | 'mcp-sampling'
    | 'swarm-router'
    | 'supervisor-delegate';

  export type AgentHandoffState =
    | 'pending-approval'
    | 'transferring'
    | 'active'
    | 'completed'
    | 'rejected';

  export interface AgentHandoffHop {
    readonly id: string;
    readonly fromAgent: string;
    readonly toAgent: string;
    readonly transferredTokens: number;
    readonly latencyMs: number;
    readonly redactedKeys?: number | undefined;
    readonly gated?: boolean | undefined;
    readonly summary?: string | undefined;
  }

  export interface AgentHandoffSummaryInput {
    readonly status: AgentHandoffState;
    readonly sourceContextTokens?: number | undefined;
    readonly transferredTokens?: number | undefined;
    readonly hops?: readonly AgentHandoffHop[] | undefined;
  }

  export interface AgentHandoffSummary {
    readonly status: AgentHandoffState;
    readonly totalHops: number;
    readonly gatedCount: number;
    readonly totalRedactedKeys: number;
    readonly totalDurationMs: number;
    readonly compressionRatioPercent: number;
    readonly requiresApproval: boolean;
  }

  export function computeAgentHandoffCardSummary(
    input: AgentHandoffSummaryInput,
  ): AgentHandoffSummary {
    const hops = input.hops ?? [];
    let gatedCount = 0;
    let totalRedactedKeys = 0;
    let totalDurationMs = 0;
    let hopTokens = 0;

    for (const hop of hops) {
      if (hop.gated === true) gatedCount += 1;
      totalRedactedKeys += Math.max(0, Math.round(hop.redactedKeys ?? 0));
      totalDurationMs += Math.max(0, Math.round(hop.latencyMs));
      hopTokens += Math.max(0, Math.round(hop.transferredTokens));
    }

    const sourceTokens = Math.max(0, Math.round(input.sourceContextTokens ?? 0));
    const effectiveTransferred =
      input.transferredTokens !== undefined
        ? Math.max(0, Math.round(input.transferredTokens))
        : hopTokens;
    const compressionRatioPercent =
      sourceTokens > 0
        ? Number(Math.max(0, Math.min(100, (1 - effectiveTransferred / sourceTokens) * 100)).toFixed(1))
        : 0;

    const requiresApproval =
      input.status === 'pending-approval' || gatedCount > 0;

    return {
      status: input.status,
      totalHops: hops.length,
      gatedCount,
      totalRedactedKeys,
      totalDurationMs,
      compressionRatioPercent,
      requiresApproval,
    };
  }

  export interface AgentHandoffCardProps {
    handoffId?: string | undefined;
    title: string;
    protocol?: AgentHandoffProtocol | undefined;
    status: AgentHandoffState;
    sourceAgent: string;
    targetAgent: string;
    sourceContextTokens?: number | undefined;
    transferredTokens?: number | undefined;
    hops?: readonly AgentHandoffHop[] | undefined;
    onApproveHandoff?: ((handoffId?: string) => void) | undefined;
    onInterceptHandoff?: ((handoffId?: string) => void) | undefined;
    onInspectHop?: ((hopId: string, handoffId?: string) => void) | undefined;
    classNames?: Partial<Readonly<Record<AgentHandoffSemanticSlot, string>>> | undefined;
    styles?: Partial<Readonly<Record<AgentHandoffSemanticSlot, string>>> | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import { ArrowRightLeft, CheckCircle2, ShieldAlert, ShieldCheck } from '@lucide/svelte';
  import { resolveAISemanticContext, useAIProviderContext } from '../ai-provider-context.js';
  import { cn } from '../utils.js';

  let {
    handoffId,
    title,
    protocol = 'a2a-jsonrpc',
    status,
    sourceAgent,
    targetAgent,
    sourceContextTokens = 0,
    transferredTokens,
    hops = [],
    onApproveHandoff,
    onInterceptHandoff,
    onInspectHop,
    classNames,
    styles,
    class: className = '',
    style,
  }: AgentHandoffCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<AgentHandoffSemanticSlot>(
      aiContext,
      'AgentHandoffCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let hopFilter = $state<'all' | 'gated' | 'redacted'>('all');

  const summary = $derived(
    computeAgentHandoffCardSummary({
      status,
      sourceContextTokens,
      transferredTokens,
      hops,
    }),
  );

  const visibleHops = $derived(
    hopFilter === 'all'
      ? hops
      : hopFilter === 'gated'
        ? hops.filter((h) => h.gated === true)
        : hops.filter((h) => (h.redactedKeys ?? 0) > 0),
  );

  const effectiveTransferredTokens = $derived(
    transferredTokens !== undefined
      ? Math.max(0, Math.round(transferredTokens))
      : hops.reduce((acc, h) => acc + Math.max(0, Math.round(h.transferredTokens)), 0),
  );

  const retainedPercent = $derived(
    sourceContextTokens > 0
      ? Math.min(100, Math.max(0, Math.round((effectiveTransferredTokens / sourceContextTokens) * 100)))
      : 100,
  );

  function statusBadgeClass(st: AgentHandoffState): string {
    if (st === 'completed') return 'bg-success/15 text-success';
    if (st === 'active' || st === 'transferring') return 'bg-info/15 text-info';
    if (st === 'pending-approval') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function handleApprove(): void {
    onApproveHandoff?.(handoffId);
    aiContext.telemetry.onFeedback?.({
      component: 'AgentHandoffCard',
      value: 'agent_handoff_approve',
      ...(handoffId !== undefined ? { targetId: handoffId } : {}),
    });
  }

  function handleIntercept(): void {
    onInterceptHandoff?.(handoffId);
    aiContext.telemetry.onFeedback?.({
      component: 'AgentHandoffCard',
      value: 'agent_handoff_intercept',
      ...(handoffId !== undefined ? { targetId: handoffId } : {}),
    });
  }

  function handleInspectHop(hopId: string): void {
    onInspectHop?.(hopId, handoffId);
    aiContext.telemetry.onFeedback?.({
      component: 'AgentHandoffCard',
      value: 'agent_handoff_inspect_hop',
      targetId: hopId,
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
  data-svadmin-component="AgentHandoffCard"
  data-slot="agent-handoff-root"
  data-handoff-protocol={protocol}
  data-handoff-status={status}
  data-testid="ai-agent-handoff-card"
>
  <header
    class={cn('flex flex-wrap items-start justify-between gap-2', semantic.classes['header'])}
    style={semantic.styles['header']}
    data-slot="agent-handoff-header"
  >
    <div class="flex min-w-0 flex-1 items-center gap-2">
      <ArrowRightLeft
        class={cn('size-4 shrink-0', summary.requiresApproval ? 'text-warning' : 'text-primary')}
        aria-hidden="true"
      />
      <div class="flex flex-wrap items-center gap-1.5">
        <h4 class="m-0 truncate text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] bg-primary/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-primary">
          {protocol}
        </span>
        <span class={cn('rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase', statusBadgeClass(status))}>
          {status}
        </span>
        {#if summary.requiresApproval}
          <span
            data-testid="ai-handoff-gate-badge"
            class="inline-flex items-center gap-1 rounded-[2px] bg-warning/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-warning"
          >
            <ShieldAlert class="size-3" aria-hidden="true" />
            HITL GATE
          </span>
        {/if}
      </div>
    </div>
    <div class="font-mono text-[11px] text-muted-foreground">
      {sourceAgent} → {targetAgent}
    </div>
  </header>

  <div
    class={cn('flex flex-col gap-2 rounded-md border border-border/70 bg-muted/30 p-2.5 text-xs', semantic.classes['summary'])}
    style={semantic.styles['summary']}
    data-slot="agent-handoff-summary"
  >
    <div class="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-muted-foreground tabular-nums">
      <span>{effectiveTransferredTokens} / {sourceContextTokens || effectiveTransferredTokens} tokens ({summary.compressionRatioPercent}% saved)</span>
      <span class="inline-flex items-center gap-1">
        <ShieldCheck class="size-3 text-success" aria-hidden="true" />
        {summary.totalRedactedKeys} redacted · {summary.totalDurationMs}ms
      </span>
    </div>
    <div class="h-1.5 w-full overflow-hidden rounded-full bg-muted">
      <div class="h-full rounded-full bg-primary transition-[width] duration-200" style={`width:${retainedPercent}%`}></div>
    </div>
  </div>

  <div class="flex items-center gap-1.5 text-[11px]" role="tablist" aria-label={isZh ? '筛选交接步骤' : 'Filter handoff hops'}>
    <button
      type="button"
      role="tab"
      aria-selected={hopFilter === 'all'}
      data-testid="ai-handoff-filter-all"
      class={cn(
        'cursor-pointer rounded-[2px] border px-2 py-0.5 font-mono transition-colors',
        hopFilter === 'all' ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-background text-muted-foreground hover:text-foreground',
      )}
      onclick={() => { hopFilter = 'all'; }}
    >
      all ({hops.length})
    </button>
    <button
      type="button"
      role="tab"
      aria-selected={hopFilter === 'gated'}
      data-testid="ai-handoff-filter-gated"
      class={cn(
        'cursor-pointer rounded-[2px] border px-2 py-0.5 font-mono transition-colors',
        hopFilter === 'gated' ? 'border-warning bg-warning/10 text-warning' : 'border-border bg-background text-muted-foreground hover:text-foreground',
      )}
      onclick={() => { hopFilter = 'gated'; }}
    >
      gated ({summary.gatedCount})
    </button>
    <button
      type="button"
      role="tab"
      aria-selected={hopFilter === 'redacted'}
      data-testid="ai-handoff-filter-redacted"
      class={cn(
        'cursor-pointer rounded-[2px] border px-2 py-0.5 font-mono transition-colors',
        hopFilter === 'redacted' ? 'border-info bg-info/10 text-info' : 'border-border bg-background text-muted-foreground hover:text-foreground',
      )}
      onclick={() => { hopFilter = 'redacted'; }}
    >
      redacted ({hops.filter((h) => (h.redactedKeys ?? 0) > 0).length})
    </button>
  </div>

  <ul
    class={cn('m-0 flex list-none flex-col gap-1.5 p-0 text-xs', semantic.classes['hops'])}
    style={semantic.styles['hops']}
    data-slot="agent-handoff-hops"
  >
    {#each visibleHops as hop (hop.id)}
      <li data-testid={`ai-handoff-hop-${hop.id}`}>
        <button
          type="button"
          class="flex w-full cursor-pointer items-center justify-between gap-2 rounded-[var(--radius-sm)] border border-border bg-background px-2.5 py-1.5 text-start transition-colors hover:bg-muted/60 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
          onclick={() => handleInspectHop(hop.id)}
        >
          <div class="min-w-0">
            <div class="truncate font-mono font-medium text-foreground">
              {hop.fromAgent} → {hop.toAgent}
            </div>
            {#if hop.summary}
              <div class="truncate text-[11px] text-muted-foreground">{hop.summary}</div>
            {/if}
          </div>
          <div class="flex shrink-0 items-center gap-1.5 font-mono text-[10px] text-muted-foreground tabular-nums">
            {#if hop.gated}
              <span class="rounded-[2px] bg-warning/15 px-1 py-0.5 text-warning">GATED</span>
            {/if}
            {#if (hop.redactedKeys ?? 0) > 0}
              <span class="rounded-[2px] bg-info/15 px-1 py-0.5 text-info">{hop.redactedKeys} red</span>
            {/if}
            <span>{hop.transferredTokens} tok</span>
            <span>{hop.latencyMs}ms</span>
          </div>
        </button>
      </li>
    {:else}
      <li class="rounded-[var(--radius-sm)] border border-dashed border-border px-3 py-2 text-center text-[11px] text-muted-foreground">
        {isZh ? '暂无匹配交接跳数' : 'No matching handoff hops'}
      </li>
    {/each}
  </ul>

  {#if onApproveHandoff || onInterceptHandoff}
    <footer
      class={cn('flex flex-wrap items-center justify-end gap-2 border-t border-border/60 pt-2.5', semantic.classes['actions'])}
      style={semantic.styles['actions']}
      data-slot="agent-handoff-actions"
    >
      {#if onInterceptHandoff}
        <button
          type="button"
          data-testid="ai-handoff-intercept-btn"
          class="cursor-pointer rounded-[var(--radius-sm)] border border-destructive/40 bg-background px-2.5 py-1 text-xs font-medium text-destructive hover:bg-destructive/10 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
          onclick={handleIntercept}
        >
          {isZh ? '拦截交接' : 'Intercept'}
        </button>
      {/if}
      {#if onApproveHandoff}
        <button
          type="button"
          data-testid="ai-handoff-approve-btn"
          class="inline-flex cursor-pointer items-center gap-1 rounded-[var(--radius-sm)] border border-primary bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
          onclick={handleApprove}
        >
          <CheckCircle2 class="size-3.5" aria-hidden="true" />
          {isZh ? '批准交接' : 'Approve Handoff'}
        </button>
      {/if}
    </footer>
  {/if}
</section>
