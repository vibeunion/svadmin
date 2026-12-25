<script module lang="ts">
  export type BatchInferenceSemanticSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'shards'
    | 'actions';

  export type BatchInferenceProvider =
    | 'openai-batch'
    | 'anthropic-batches'
    | 'vertex-batch'
    | 'vllm-offline';

  export type BatchInferenceStatus =
    | 'validating'
    | 'in-progress'
    | 'finalizing'
    | 'completed'
    | 'expired'
    | 'failed';

  export type BatchInferenceSlaWindow =
    | '24h-50pct-off'
    | '1h-priority'
    | 'spot-preemptible';

  export type BatchShardState =
    | 'queued'
    | 'running'
    | 'succeeded'
    | 'failed';

  export interface BatchShardEntry {
    readonly id: string;
    readonly shardName: string;
    readonly state: BatchShardState;
    readonly completedRequests: number;
    readonly totalRequests: number;
    readonly failedRequests?: number | undefined;
    readonly inputTokens: number;
    readonly outputTokens: number;
    readonly errorReason?: string | undefined;
  }

  export interface BatchInferenceSummaryInput {
    readonly status: BatchInferenceStatus;
    readonly shards?: readonly BatchShardEntry[] | undefined;
    readonly estimatedCostUsd?: number | undefined;
    readonly discountSavedUsd?: number | undefined;
  }

  export interface BatchInferenceSummary {
    readonly status: BatchInferenceStatus;
    readonly totalShards: number;
    readonly succeededShardCount: number;
    readonly runningShardCount: number;
    readonly failedShardCount: number;
    readonly totalRequests: number;
    readonly completedRequests: number;
    readonly failedRequests: number;
    readonly completionPercent: number;
    readonly errorRatePercent: number;
    readonly totalInputTokens: number;
    readonly totalOutputTokens: number;
    readonly estimatedCostUsd: number;
    readonly discountSavedUsd: number;
  }

  export function computeBatchInferenceSummary(
    input: BatchInferenceSummaryInput,
  ): BatchInferenceSummary {
    const shards = input.shards ?? [];
    let succeededShardCount = 0;
    let runningShardCount = 0;
    let failedShardCount = 0;
    let totalRequests = 0;
    let completedRequests = 0;
    let failedRequests = 0;
    let totalInputTokens = 0;
    let totalOutputTokens = 0;

    for (const sh of shards) {
      if (sh.state === 'succeeded') succeededShardCount += 1;
      else if (sh.state === 'failed') failedShardCount += 1;
      else runningShardCount += 1;

      totalRequests += Math.max(0, Math.trunc(sh.totalRequests));
      completedRequests += Math.max(0, Math.trunc(sh.completedRequests));
      failedRequests += Math.max(0, Math.trunc(sh.failedRequests ?? 0));
      totalInputTokens += Math.max(0, Math.trunc(sh.inputTokens));
      totalOutputTokens += Math.max(0, Math.trunc(sh.outputTokens));
    }

    const completionPercent =
      totalRequests > 0
        ? Number((Math.min(100, (completedRequests / totalRequests) * 100)).toFixed(1))
        : 0;
    const errorRatePercent =
      totalRequests > 0
        ? Number((Math.min(100, (failedRequests / totalRequests) * 100)).toFixed(2))
        : 0;

    return {
      status: input.status,
      totalShards: shards.length,
      succeededShardCount,
      runningShardCount,
      failedShardCount,
      totalRequests,
      completedRequests,
      failedRequests,
      completionPercent,
      errorRatePercent,
      totalInputTokens,
      totalOutputTokens,
      estimatedCostUsd: Number(Math.max(0, input.estimatedCostUsd ?? 0).toFixed(2)),
      discountSavedUsd: Number(Math.max(0, input.discountSavedUsd ?? 0).toFixed(2)),
    };
  }

  export interface BatchInferenceJobCardProps {
    batchId?: string | undefined;
    title: string;
    modelId?: string | undefined;
    provider?: BatchInferenceProvider | undefined;
    slaWindow?: BatchInferenceSlaWindow | undefined;
    status: BatchInferenceStatus;
    estimatedCostUsd?: number | undefined;
    discountSavedUsd?: number | undefined;
    shards?: readonly BatchShardEntry[] | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onRetryFailedShards?: ((batchId: string | undefined) => void) | undefined;
    onDownloadOutput?: ((batchId: string | undefined) => void) | undefined;
    onCancelJob?: ((batchId: string | undefined) => void) | undefined;
    onInspectShard?: ((shardId: string, batchId: string | undefined) => void) | undefined;
    classNames?:
      | Partial<Readonly<Record<BatchInferenceSemanticSlot, string>>>
      | undefined;
    styles?:
      | Partial<Readonly<Record<BatchInferenceSemanticSlot, string>>>
      | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import { ChevronDown, Cpu, Download, RotateCcw, Square } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import { resolveAISemanticContext, useAIProviderContext } from '../ai-provider-context.js';
  import { cn } from '../utils.js';

  let {
    batchId,
    title,
    modelId = 'gpt-4.1-batch',
    provider = 'openai-batch',
    slaWindow = '24h-50pct-off',
    status,
    estimatedCostUsd = 0,
    discountSavedUsd = 0,
    shards = [],
    collapsible = true,
    defaultExpanded = true,
    onRetryFailedShards,
    onDownloadOutput,
    onCancelJob,
    onInspectShard,
    classNames,
    styles,
    class: className = '',
    style,
  }: BatchInferenceJobCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<BatchInferenceSemanticSlot>(
      aiContext,
      'BatchInferenceJobCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let shardFilter = $state<'all' | 'running' | 'failed'>('all');

  const summary = $derived(
    computeBatchInferenceSummary({
      status,
      shards,
      estimatedCostUsd,
      discountSavedUsd,
    }),
  );

  const visibleShards = $derived(
    shardFilter === 'all'
      ? shards
      : shardFilter === 'failed'
        ? shards.filter((s) => s.state === 'failed')
        : shards.filter((s) => s.state === 'queued' || s.state === 'running'),
  );

  function statusBadgeClass(st: BatchInferenceStatus): string {
    if (st === 'completed') return 'bg-success/15 text-success';
    if (st === 'in-progress' || st === 'validating' || st === 'finalizing') {
      return 'bg-info/15 text-info';
    }
    if (st === 'expired') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function shardBadgeClass(st: BatchShardState): string {
    if (st === 'succeeded') return 'bg-success/15 text-success';
    if (st === 'failed') return 'bg-destructive/15 text-destructive';
    if (st === 'queued') return 'bg-warning/15 text-warning';
    return 'bg-info/15 text-info';
  }

  function statusLabel(st: BatchInferenceStatus): string {
    if (!isZh) return st;
    if (st === 'validating') return '校验中';
    if (st === 'in-progress') return '离线推理中';
    if (st === 'finalizing') return '归档汇总中';
    if (st === 'completed') return '批处理完成';
    if (st === 'expired') return '窗口已过期';
    return '批处理失败';
  }

  function handleDownloadOutput(): void {
    onDownloadOutput?.(batchId);
    aiContext.telemetry.onFeedback?.({
      component: 'BatchInferenceJobCard',
      value: 'batch_inference_download_output',
      ...(batchId !== undefined ? { targetId: batchId } : {}),
    });
  }

  function handleRetryFailed(): void {
    onRetryFailedShards?.(batchId);
    aiContext.telemetry.onFeedback?.({
      component: 'BatchInferenceJobCard',
      value: 'batch_inference_retry_failed',
      ...(batchId !== undefined ? { targetId: batchId } : {}),
    });
  }

  function handleCancelJob(): void {
    onCancelJob?.(batchId);
    aiContext.telemetry.onFeedback?.({
      component: 'BatchInferenceJobCard',
      value: 'batch_inference_cancel_job',
      ...(batchId !== undefined ? { targetId: batchId } : {}),
    });
  }

  function handleInspectShard(shardId: string): void {
    onInspectShard?.(shardId, batchId);
    aiContext.telemetry.onFeedback?.({
      component: 'BatchInferenceJobCard',
      value: 'batch_inference_inspect_shard',
      targetId: shardId,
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
  data-svadmin-component="BatchInferenceJobCard"
  data-slot="batch-inference-root"
  data-batch-provider={provider}
  data-batch-status={status}
  data-testid="ai-batch-inference-job-card"
>
  <header
    class={cn('flex flex-wrap items-start justify-between gap-2', semantic.classes['header'])}
    style={semantic.styles['header']}
    data-slot="batch-inference-header"
  >
    <div class="flex min-w-0 flex-1 items-center gap-2">
      <Cpu
        class={cn(
          'size-4 shrink-0',
          summary.failedShardCount > 0 ? 'text-warning' : 'text-primary',
        )}
        aria-hidden="true"
      />
      <div class="flex flex-wrap items-center gap-1.5">
        <h4 class="m-0 truncate text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] bg-primary/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-primary">
          {provider}
        </span>
        {#if modelId}
          <code class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            {modelId} · {slaWindow}
          </code>
        {/if}
        <span
          data-testid="ai-batch-inference-status-badge"
          class={cn(
            'rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase',
            statusBadgeClass(status),
          )}
        >
          {statusLabel(status)}
        </span>
      </div>
    </div>

    {#if collapsible}
      <button
        type="button"
        aria-expanded={expanded}
        aria-label={expanded
          ? (isZh ? '收起批量推理任务卡' : 'Collapse batch inference job card')
          : (isZh ? '展开批量推理任务卡' : 'Expand batch inference job card')}
        data-testid="ai-batch-inference-toggle"
        class="inline-flex size-6 cursor-pointer items-center justify-center rounded-[2px] border-0 bg-transparent text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        onclick={() => {
          expanded = !expanded;
        }}
      >
        <ChevronDown
          class={cn(
            'size-3.5 transition-transform duration-150',
            !expanded && '-rotate-90',
          )}
          aria-hidden="true"
        />
      </button>
    {/if}
  </header>

  <div
    class={cn(
      'flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] tabular-nums',
      semantic.classes['summary'],
    )}
    style={semantic.styles['summary']}
    data-slot="batch-inference-summary"
  >
    <div class="flex min-w-0 flex-wrap items-center gap-2 text-muted-foreground">
      <span>
        {isZh ? '进度' : 'progress'} <strong class="text-foreground">{summary.completedRequests}/{summary.totalRequests} ({summary.completionPercent}%)</strong>
      </span>
      <span>
        in/out <strong class="text-foreground">{summary.totalInputTokens}/{summary.totalOutputTokens}</strong> tok
      </span>
      {#if summary.estimatedCostUsd > 0}
        <span>
          {isZh ? '费用' : 'cost'} <strong class="text-foreground">${summary.estimatedCostUsd}</strong>
        </span>
      {/if}
    </div>

    <div class="flex flex-wrap items-center gap-1.5 text-muted-foreground">
      {#if summary.discountSavedUsd > 0}
        <span class="rounded-[2px] bg-success/15 px-1.5 py-0.5 text-[10px] font-semibold text-success">
          saved ${summary.discountSavedUsd}
        </span>
      {/if}
      {#if summary.failedRequests > 0}
        <span
          data-testid="ai-batch-inference-failed-badge"
          class="rounded-[2px] bg-destructive/15 px-1.5 py-0.5 text-[10px] font-semibold text-destructive"
        >
          {summary.failedRequests} ERR ({summary.errorRatePercent}%)
        </span>
      {/if}
    </div>
  </div>

  {#if expanded}
    {#if shards.length > 0}
      <div
        class={cn('flex flex-col gap-2 rounded-[4px] border border-border bg-background p-2.5', semantic.classes['shards'])}
        style={semantic.styles['shards']}
        data-slot="batch-inference-shards"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-xs font-medium text-muted-foreground">
            {isZh ? 'JSONL 分片执行队列' : 'JSONL Batch Shards & Throughput'}
          </span>
          <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label={isZh ? '分片状态筛选' : 'Batch shard state filter'}>
            {#each ['all', 'running', 'failed'] as fKey (fKey)}
              <button
                type="button"
                role="tab"
                aria-selected={shardFilter === fKey}
                data-testid="ai-batch-inference-filter-{fKey}"
                class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {shardFilter === fKey ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
                onclick={() => {
                  shardFilter = fKey as 'all' | 'running' | 'failed';
                }}
              >
                {fKey}
              </button>
            {/each}
          </div>
        </div>

        <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
          {#each visibleShards as sh (sh.id)}
            <li
              data-testid="ai-batch-inference-shard-{sh.id}"
              class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] bg-muted px-2.5 py-1.5 text-xs"
            >
              <div class="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                {#if onInspectShard}
                  <button
                    type="button"
                    data-testid="ai-batch-inference-inspect-{sh.id}"
                    class="cursor-pointer truncate border-0 bg-transparent p-0 font-mono text-[11px] font-semibold text-foreground transition-opacity hover:opacity-90"
                    onclick={() => handleInspectShard(sh.id)}
                  >
                    {sh.shardName}
                  </button>
                {:else}
                  <span class="truncate font-mono text-[11px] font-semibold text-foreground">{sh.shardName}</span>
                {/if}
                <span class={cn('rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase', shardBadgeClass(sh.state))}>
                  {sh.state}
                </span>
                {#if sh.errorReason}
                  <span class="truncate text-destructive">({sh.errorReason})</span>
                {/if}
              </div>

              <div class="flex items-center gap-2 font-mono text-[10px] tabular-nums">
                <span class="text-muted-foreground">{sh.completedRequests}/{sh.totalRequests} req</span>
                <span class="font-semibold text-foreground">{sh.outputTokens} out tok</span>
              </div>
            </li>
          {/each}
        </ul>
      </div>
    {/if}

    {#if onDownloadOutput || onRetryFailedShards || onCancelJob}
      <footer
        class={cn('flex flex-wrap items-center justify-end gap-2 pt-0.5', semantic.classes['actions'])}
        style={semantic.styles['actions']}
        data-slot="batch-inference-actions"
      >
        {#if onCancelJob && (status === 'validating' || status === 'in-progress')}
          <button
            type="button"
            data-testid="ai-batch-inference-cancel-btn"
            class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border-0 bg-muted px-2.5 text-xs font-medium text-foreground transition-colors hover:text-destructive"
            onclick={handleCancelJob}
          >
            <Square class="size-3.5" aria-hidden="true" />
            <span>{isZh ? '终止批任务' : 'Cancel Batch'}</span>
          </button>
        {/if}
        {#if onRetryFailedShards && summary.failedRequests > 0}
          <button
            type="button"
            data-testid="ai-batch-inference-retry-btn"
            class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border-0 bg-muted px-2.5 text-xs font-medium text-foreground transition-colors hover:text-primary"
            onclick={handleRetryFailed}
          >
            <RotateCcw class="size-3.5" aria-hidden="true" />
            <span>{isZh ? '重跑失败分片' : 'Retry Failed Shards'}</span>
          </button>
        {/if}
        {#if onDownloadOutput && status === 'completed'}
          <button
            type="button"
            data-testid="ai-batch-inference-download-btn"
            class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border-0 bg-primary px-2.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
            onclick={handleDownloadOutput}
          >
            <Download class="size-3.5" aria-hidden="true" />
            <span>{isZh ? '下载结果 JSONL' : 'Download JSONL'}</span>
          </button>
        {/if}
      </footer>
    {/if}
  {/if}
</section>
