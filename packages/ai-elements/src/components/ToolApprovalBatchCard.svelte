<script module lang="ts">
  export type ToolApprovalBatchSemanticSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'list'
    | 'item'
    | 'actions';

  export type ToolApprovalRiskLevel = 'low' | 'medium' | 'high';

  export interface ToolApprovalBatchItem {
    readonly id: string;
    readonly toolName: string;
    readonly serverName?: string | undefined;
    readonly description?: string | undefined;
    readonly riskLevel?: ToolApprovalRiskLevel | undefined;
    readonly arguments?: Readonly<Record<string, unknown>> | undefined;
    readonly defaultApproved?: boolean | undefined;
    readonly locked?: boolean | undefined;
  }

  export interface ToolApprovalBatchSummary {
    readonly totalCount: number;
    readonly selectedCount: number;
    readonly rejectedCount: number;
    readonly highRiskCount: number;
    readonly highRiskSelectedCount: number;
  }

  export interface ToolApprovalBatchDecision {
    readonly approvedIds: readonly string[];
    readonly rejectedIds: readonly string[];
    readonly note?: string | undefined;
  }

  export function computeToolApprovalBatchSummary(
    items: readonly ToolApprovalBatchItem[],
    selectedIds: ReadonlySet<string>,
  ): ToolApprovalBatchSummary {
    let selectedCount = 0;
    let highRiskCount = 0;
    let highRiskSelectedCount = 0;

    for (const item of items) {
      const isHigh = item.riskLevel === 'high';
      if (isHigh) highRiskCount += 1;
      if (selectedIds.has(item.id)) {
        selectedCount += 1;
        if (isHigh) highRiskSelectedCount += 1;
      }
    }

    return {
      totalCount: items.length,
      selectedCount,
      rejectedCount: items.length - selectedCount,
      highRiskCount,
      highRiskSelectedCount,
    };
  }

  export interface ToolApprovalBatchCardProps {
    batchId?: string | undefined;
    title: string;
    subtitle?: string | undefined;
    items: readonly ToolApprovalBatchItem[];
    allowNote?: boolean | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onConfirmBatch?: ((decision: ToolApprovalBatchDecision) => void) | undefined;
    onRejectAll?: ((decision: ToolApprovalBatchDecision) => void) | undefined;
    classNames?:
      | Partial<Readonly<Record<ToolApprovalBatchSemanticSlot, string>>>
      | undefined;
    styles?:
      | Partial<Readonly<Record<ToolApprovalBatchSemanticSlot, string>>>
      | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import {
    AlertTriangle,
    CheckSquare,
    ChevronDown,
    ShieldAlert,
    Wrench,
    XCircle,
  } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import { resolveAISemanticContext, useAIProviderContext } from '../ai-provider-context.js';
  import { cn } from '../utils.js';

  let {
    batchId,
    title,
    subtitle,
    items,
    allowNote = true,
    collapsible = true,
    defaultExpanded = true,
    onConfirmBatch,
    onRejectAll,
    classNames,
    styles,
    class: className = '',
    style,
  }: ToolApprovalBatchCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<ToolApprovalBatchSemanticSlot>(
      aiContext,
      'ToolApprovalBatchCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  function buildInitialSelected(): Record<string, boolean> {
    const map: Record<string, boolean> = {};
    for (const item of items) {
      map[item.id] = item.defaultApproved ?? item.riskLevel !== 'high';
    }
    return map;
  }

  let expanded = $state(untrack(() => defaultExpanded));
  let selectedMap = $state<Record<string, boolean>>(untrack(() => buildInitialSelected()));
  let openArgsMap = $state<Record<string, boolean>>({});
  let operatorNote = $state('');
  let submittedState = $state<'pending' | 'submitted' | 'rejected'>('pending');

  const selectedSet = $derived(
    new Set(items.filter((it) => Boolean(selectedMap[it.id])).map((it) => it.id)),
  );
  const summary = $derived(computeToolApprovalBatchSummary(items, selectedSet));

  function riskBadgeClass(risk: ToolApprovalRiskLevel = 'low'): string {
    if (risk === 'high') return 'bg-destructive/15 text-destructive';
    if (risk === 'medium') return 'bg-warning/15 text-warning';
    return 'bg-success/15 text-success';
  }

  function riskLabel(risk: ToolApprovalRiskLevel = 'low'): string {
    if (risk === 'high') return isZh ? '高风险' : 'High Risk';
    if (risk === 'medium') return isZh ? '变更操作' : 'Medium';
    return isZh ? '只读安全' : 'Low';
  }

  function toggleItem(item: ToolApprovalBatchItem): void {
    if (item.locked || submittedState !== 'pending') return;
    selectedMap = { ...selectedMap, [item.id]: !selectedMap[item.id] };
  }

  function selectSafeOnly(): void {
    if (submittedState !== 'pending') return;
    const next = { ...selectedMap };
    for (const item of items) {
      if (item.locked) continue;
      next[item.id] = item.riskLevel !== 'high';
    }
    selectedMap = next;
    aiContext.telemetry.onFeedback?.({
      component: 'ToolApprovalBatchCard',
      value: 'select_safe_only',
      ...(batchId !== undefined ? { targetId: batchId } : {}),
    });
  }

  function selectAll(): void {
    if (submittedState !== 'pending') return;
    const next = { ...selectedMap };
    for (const item of items) {
      if (item.locked) continue;
      next[item.id] = true;
    }
    selectedMap = next;
  }

  function toggleArgs(id: string): void {
    openArgsMap = { ...openArgsMap, [id]: !openArgsMap[id] };
  }

  function buildDecision(forceRejectAll = false): ToolApprovalBatchDecision {
    const approvedIds: string[] = [];
    const rejectedIds: string[] = [];
    for (const item of items) {
      if (!forceRejectAll && selectedMap[item.id]) {
        approvedIds.push(item.id);
      } else {
        rejectedIds.push(item.id);
      }
    }
    const trimmed = operatorNote.trim();
    return {
      approvedIds,
      rejectedIds,
      ...(trimmed ? { note: trimmed } : {}),
    };
  }

  function handleConfirmBatch(): void {
    if (submittedState !== 'pending') return;
    const decision = buildDecision(false);
    submittedState = 'submitted';
    onConfirmBatch?.(decision);
    aiContext.telemetry.onFeedback?.({
      component: 'ToolApprovalBatchCard',
      value: `confirm:${decision.approvedIds.length}/${items.length}`,
      ...(batchId !== undefined ? { targetId: batchId } : {}),
    });
  }

  function handleRejectAll(): void {
    if (submittedState !== 'pending') return;
    const decision = buildDecision(true);
    submittedState = 'rejected';
    onRejectAll?.(decision);
    aiContext.telemetry.onFeedback?.({
      component: 'ToolApprovalBatchCard',
      value: 'reject_all',
      ...(batchId !== undefined ? { targetId: batchId } : {}),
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
  data-svadmin-component="ToolApprovalBatchCard"
  data-slot="tool-approval-batch-root"
  data-state={submittedState}
  data-testid="ai-tool-approval-batch-card"
>
  <header
    class={cn('flex flex-wrap items-start justify-between gap-2', semantic.classes['header'])}
    style={semantic.styles['header']}
    data-slot="tool-approval-batch-header"
  >
    <div class="flex min-w-0 flex-1 items-start gap-2">
      <ShieldAlert class="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
      <div class="flex min-w-0 flex-col gap-0.5">
        <div class="flex flex-wrap items-center gap-1.5">
          <h4 class="m-0 truncate text-sm font-semibold text-foreground">{title}</h4>
          <span
            data-testid="ai-tool-batch-count-badge"
            class={cn(
              'rounded-[2px] px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums',
              summary.highRiskSelectedCount > 0
                ? 'bg-destructive/15 text-destructive'
                : 'bg-primary/12 text-primary',
            )}
          >
            {summary.selectedCount}/{summary.totalCount} {isZh ? '已勾选' : 'selected'}
          </span>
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
          ? (isZh ? '收起批量工具审批卡' : 'Collapse tool approval batch')
          : (isZh ? '展开批量工具审批卡' : 'Expand tool approval batch')}
        data-testid="ai-tool-batch-toggle"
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
      data-slot="tool-approval-batch-summary"
    >
      <div class="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
        {#if summary.highRiskCount > 0}
          <span class="inline-flex items-center gap-1 font-medium text-destructive">
            <AlertTriangle class="size-3.5" aria-hidden="true" />
            {isZh
              ? `含 ${summary.highRiskCount} 项高风险调用（已选 ${summary.highRiskSelectedCount} 项）`
              : `${summary.highRiskCount} high-risk calls (${summary.highRiskSelectedCount} selected)`}
          </span>
        {:else}
          <span>{isZh ? '当前批次无高风险破坏性操作' : 'No high-risk destructive calls in batch'}</span>
        {/if}
      </div>

      {#if submittedState === 'pending'}
        <div class="flex items-center gap-1.5">
          <button
            type="button"
            data-testid="ai-tool-batch-select-safe"
            class="cursor-pointer rounded-[2px] border border-border bg-card px-2 py-0.5 text-[11px] text-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))]"
            onclick={selectSafeOnly}
          >
            {isZh ? '仅选安全项' : 'Select Safe Only'}
          </button>
          <button
            type="button"
            data-testid="ai-tool-batch-select-all"
            class="cursor-pointer rounded-[2px] border border-border bg-card px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:text-foreground"
            onclick={selectAll}
          >
            {isZh ? '全选' : 'Select All'}
          </button>
        </div>
      {/if}
    </div>

    <ul
      class={cn('m-0 flex list-none flex-col gap-2 p-0', semantic.classes['list'])}
      style={semantic.styles['list']}
      data-slot="tool-approval-batch-list"
    >
      {#each items as item (item.id)}
        {@const checked = Boolean(selectedMap[item.id])}
        {@const risk = item.riskLevel ?? 'low'}
        {@const argsOpen = Boolean(openArgsMap[item.id])}
        <li
          data-testid="ai-tool-batch-item-{item.id}"
          class={cn(
            'flex flex-col gap-1.5 rounded-[4px] border p-2.5 text-xs transition-colors',
            checked ? 'border-primary/40 bg-primary/5' : 'border-border/80 bg-[var(--svadmin-fill-1,var(--muted))]/35',
            semantic.classes['item'],
          )}
          style={semantic.styles['item']}
        >
          <div class="flex flex-wrap items-start justify-between gap-2">
            <label class="flex min-w-0 flex-1 cursor-pointer items-start gap-2">
              <input
                type="checkbox"
                data-testid="ai-tool-batch-checkbox-{item.id}"
                {checked}
                disabled={item.locked || submittedState !== 'pending'}
                class="mt-0.5 size-4 shrink-0 accent-primary"
                onchange={() => toggleItem(item)}
              />
              <span class="flex min-w-0 flex-1 flex-col gap-0.5">
                <span class="flex flex-wrap items-center gap-1.5">
                  <Wrench class="size-3 text-muted-foreground" aria-hidden="true" />
                  <code class="font-mono text-xs font-semibold text-foreground">{item.toolName}</code>
                  {#if item.serverName}
                    <span class="rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                      {item.serverName}
                    </span>
                  {/if}
                  <span class={cn('rounded-[2px] px-1.5 py-0.5 text-[10px] font-medium', riskBadgeClass(risk))}>
                    {riskLabel(risk)}
                  </span>
                </span>
                {#if item.description}
                  <span class="text-muted-foreground">{item.description}</span>
                {/if}
              </span>
            </label>

            {#if item.arguments && Object.keys(item.arguments).length > 0}
              <button
                type="button"
                data-testid="ai-tool-batch-args-btn-{item.id}"
                class="cursor-pointer rounded-[2px] border border-border bg-card px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:text-foreground"
                onclick={() => toggleArgs(item.id)}
              >
                {argsOpen ? (isZh ? '隐藏参数' : 'Hide args') : (isZh ? '查看参数' : 'Args')}
              </button>
            {/if}
          </div>

          {#if argsOpen && item.arguments}
            <pre
              data-testid="ai-tool-batch-args-{item.id}"
              class="m-0 overflow-x-auto rounded-[2px] border border-border/70 bg-card p-2 font-mono text-[11px] text-foreground"
            >{JSON.stringify(item.arguments, null, 2)}</pre>
          {/if}
        </li>
      {/each}
    </ul>

    {#if allowNote && submittedState === 'pending'}
      <input
        type="text"
        data-testid="ai-tool-batch-note"
        bind:value={operatorNote}
        placeholder={isZh ? '可选审批备注（记录至审计日志）…' : 'Optional approval note for audit trail…'}
        class="h-8 rounded-[2px] border border-border bg-[var(--svadmin-fill-2,var(--muted))] px-2.5 text-xs text-foreground outline-none focus:border-primary focus:bg-card"
      />
    {/if}

    <footer
      class={cn('flex flex-wrap items-center justify-between gap-2 pt-0.5', semantic.classes['actions'])}
      style={semantic.styles['actions']}
      data-slot="tool-approval-batch-actions"
    >
      <span class="text-[11px] text-muted-foreground" data-testid="ai-tool-batch-status-text">
        {#if submittedState === 'submitted'}
          {isZh ? `已提交放行 ${summary.selectedCount} 项调用` : `Submitted ${summary.selectedCount} approved calls`}
        {:else if submittedState === 'rejected'}
          {isZh ? '已全部拦截拒绝' : 'Rejected entire batch'}
        {:else}
          {isZh
            ? `将放行 ${summary.selectedCount} 项，拦截 ${summary.rejectedCount} 项`
            : `Approving ${summary.selectedCount}, rejecting ${summary.rejectedCount}`}
        {/if}
      </span>

      {#if submittedState === 'pending'}
        <div class="flex items-center gap-1.5">
          <button
            type="button"
            data-testid="ai-tool-batch-reject-all"
            class="inline-flex h-7 cursor-pointer items-center gap-1 rounded-[2px] border border-border bg-card px-2.5 text-xs text-destructive transition-colors hover:bg-destructive/10"
            onclick={handleRejectAll}
          >
            <XCircle class="size-3.5" aria-hidden="true" />
            <span>{isZh ? '全部拒绝' : 'Reject All'}</span>
          </button>
          <button
            type="button"
            data-testid="ai-tool-batch-confirm"
            class="inline-flex h-7 cursor-pointer items-center gap-1 rounded-[2px] border-0 bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
            onclick={handleConfirmBatch}
          >
            <CheckSquare class="size-3.5" aria-hidden="true" />
            <span>
              {isZh
                ? `放行已选 (${summary.selectedCount}/${summary.totalCount})`
                : `Approve (${summary.selectedCount}/${summary.totalCount})`}
            </span>
          </button>
        </div>
      {/if}
    </footer>
  {/if}
</section>
