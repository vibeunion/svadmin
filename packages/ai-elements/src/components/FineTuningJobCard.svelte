<script module lang="ts">
  export type FineTuningSemanticSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'checkpoints'
    | 'actions';

  export type FineTuningMethod =
    | 'lora-sft'
    | 'qlora-4bit'
    | 'dpo-alignment'
    | 'grpo-rl'
    | 'full-distill';

  export type FineTuningStatus =
    | 'preparing'
    | 'training'
    | 'evaluating'
    | 'checkpointed'
    | 'completed'
    | 'diverged'
    | 'failed';

  export interface FineTuningCheckpointEntry {
    readonly id: string;
    readonly stepLabel: string;
    readonly epoch: number;
    readonly trainLoss: number;
    readonly valLoss: number;
    readonly evalAccuracyPercent?: number | undefined;
    readonly isBest?: boolean | undefined;
    readonly flaggedOverfit?: boolean | undefined;
  }

  export interface FineTuningSummaryInput {
    readonly status: FineTuningStatus;
    readonly currentEpoch: number;
    readonly totalEpochs: number;
    readonly trainLoss: number;
    readonly valLoss: number;
    readonly gradNorm?: number | undefined;
    readonly checkpoints?: readonly FineTuningCheckpointEntry[] | undefined;
  }

  export interface FineTuningJobSummary {
    readonly status: FineTuningStatus;
    readonly epochProgressPercent: number;
    readonly generalizationGap: number;
    readonly overfitWarning: boolean;
    readonly gradSpikeWarning: boolean;
    readonly totalCheckpoints: number;
    readonly bestCheckpointId: string | null;
    readonly minValLoss: number;
    readonly flaggedCheckpointCount: number;
  }

  export function computeFineTuningJobSummary(
    input: FineTuningSummaryInput,
  ): FineTuningJobSummary {
    const checkpoints = input.checkpoints ?? [];
    const safeTotalEpochs = Math.max(1, input.totalEpochs);
    const clampedEpoch = Math.min(safeTotalEpochs, Math.max(0, input.currentEpoch));
    const epochProgressPercent = Number(((clampedEpoch / safeTotalEpochs) * 100).toFixed(1));

    const trainLoss = Number.isFinite(input.trainLoss) ? Math.max(0, input.trainLoss) : 0;
    const valLoss = Number.isFinite(input.valLoss) ? Math.max(0, input.valLoss) : 0;
    const generalizationGap = Number((valLoss - trainLoss).toFixed(4));
    const gradNorm = Number.isFinite(input.gradNorm) ? Math.max(0, input.gradNorm ?? 0) : 0;
    const overfitWarning = trainLoss > 0 && valLoss > trainLoss * 1.35;
    const gradSpikeWarning = gradNorm >= 5.0 || input.status === 'diverged';

    let explicitBestId: string | null = null;
    let lowestValId: string | null = null;
    let minValLoss = checkpoints.length > 0 ? Number.POSITIVE_INFINITY : valLoss;
    let flaggedCheckpointCount = 0;

    for (const ckpt of checkpoints) {
      if (ckpt.flaggedOverfit) flaggedCheckpointCount += 1;
      if (ckpt.isBest && explicitBestId === null) {
        explicitBestId = ckpt.id;
      }
      if (ckpt.valLoss < minValLoss) {
        minValLoss = ckpt.valLoss;
        lowestValId = ckpt.id;
      }
    }
    const bestCheckpointId = explicitBestId ?? lowestValId;

    return {
      status: input.status,
      epochProgressPercent,
      generalizationGap,
      overfitWarning,
      gradSpikeWarning,
      totalCheckpoints: checkpoints.length,
      bestCheckpointId,
      minValLoss: Number((Number.isFinite(minValLoss) ? minValLoss : 0).toFixed(4)),
      flaggedCheckpointCount,
    };
  }

  export interface FineTuningJobCardProps {
    jobId?: string | undefined;
    title: string;
    baseModel?: string | undefined;
    method?: FineTuningMethod | undefined;
    adapterRank?: number | undefined;
    status: FineTuningStatus;
    currentEpoch: number;
    totalEpochs: number;
    trainLoss: number;
    valLoss: number;
    gradNorm?: number | undefined;
    checkpoints?: readonly FineTuningCheckpointEntry[] | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onDeployAdapter?: ((jobId: string | undefined, bestCheckpointId: string | null) => void) | undefined;
    onExportCheckpoint?: ((checkpointId: string, jobId: string | undefined) => void) | undefined;
    onStopTraining?: ((jobId: string | undefined) => void) | undefined;
    onInspectCheckpoint?: ((checkpointId: string, jobId: string | undefined) => void) | undefined;
    classNames?:
      | Partial<Readonly<Record<FineTuningSemanticSlot, string>>>
      | undefined;
    styles?:
      | Partial<Readonly<Record<FineTuningSemanticSlot, string>>>
      | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import { ChevronDown, Download, Rocket, Sliders, Square } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import { resolveAISemanticContext, useAIProviderContext } from '../ai-provider-context.js';
  import { cn } from '../utils.js';

  let {
    jobId,
    title,
    baseModel = 'qwen3-32b-instruct',
    method = 'lora-sft',
    adapterRank = 32,
    status,
    currentEpoch,
    totalEpochs,
    trainLoss,
    valLoss,
    gradNorm = 0.85,
    checkpoints = [],
    collapsible = true,
    defaultExpanded = true,
    onDeployAdapter,
    onExportCheckpoint,
    onStopTraining,
    onInspectCheckpoint,
    classNames,
    styles,
    class: className = '',
    style,
  }: FineTuningJobCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<FineTuningSemanticSlot>(
      aiContext,
      'FineTuningJobCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let ckptFilter = $state<'all' | 'best' | 'flagged'>('all');

  const summary = $derived(
    computeFineTuningJobSummary({
      status,
      currentEpoch,
      totalEpochs,
      trainLoss,
      valLoss,
      gradNorm,
      checkpoints,
    }),
  );

  const visibleCheckpoints = $derived(
    ckptFilter === 'all'
      ? checkpoints
      : ckptFilter === 'best'
        ? checkpoints.filter((c) => c.isBest || c.id === summary.bestCheckpointId)
        : checkpoints.filter((c) => c.flaggedOverfit),
  );

  function statusBadgeClass(st: FineTuningStatus): string {
    if (st === 'completed' || st === 'checkpointed') return 'bg-success/15 text-success';
    if (st === 'training' || st === 'preparing' || st === 'evaluating') return 'bg-info/15 text-info';
    if (st === 'diverged') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function statusLabel(st: FineTuningStatus): string {
    if (!isZh) return st;
    if (st === 'preparing') return '数据准备中';
    if (st === 'training') return '训练迭代中';
    if (st === 'evaluating') return '验证评估中';
    if (st === 'checkpointed') return '检查点已保存';
    if (st === 'completed') return '微调完成';
    if (st === 'diverged') return '梯度发散预警';
    return '训练失败';
  }

  function handleDeploy(): void {
    onDeployAdapter?.(jobId, summary.bestCheckpointId);
    aiContext.telemetry.onFeedback?.({
      component: 'FineTuningJobCard',
      value: 'fine_tuning_deploy_adapter',
      ...(jobId !== undefined ? { targetId: jobId } : {}),
    });
  }

  function handleStop(): void {
    onStopTraining?.(jobId);
    aiContext.telemetry.onFeedback?.({
      component: 'FineTuningJobCard',
      value: 'fine_tuning_stop_training',
      ...(jobId !== undefined ? { targetId: jobId } : {}),
    });
  }

  function handleInspectCkpt(ckptId: string): void {
    onInspectCheckpoint?.(ckptId, jobId);
    aiContext.telemetry.onFeedback?.({
      component: 'FineTuningJobCard',
      value: 'fine_tuning_inspect_checkpoint',
      targetId: ckptId,
    });
  }

  function handleExportCkpt(ckptId: string): void {
    onExportCheckpoint?.(ckptId, jobId);
    aiContext.telemetry.onFeedback?.({
      component: 'FineTuningJobCard',
      value: 'fine_tuning_export_checkpoint',
      targetId: ckptId,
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
  data-svadmin-component="FineTuningJobCard"
  data-slot="fine-tuning-root"
  data-finetune-method={method}
  data-finetune-status={status}
  data-testid="ai-fine-tuning-job-card"
>
  <header
    class={cn('flex flex-wrap items-start justify-between gap-2', semantic.classes['header'])}
    style={semantic.styles['header']}
    data-slot="fine-tuning-header"
  >
    <div class="flex min-w-0 flex-1 items-center gap-2">
      <Sliders
        class={cn(
          'size-4 shrink-0',
          summary.overfitWarning || summary.gradSpikeWarning ? 'text-warning' : 'text-primary',
        )}
        aria-hidden="true"
      />
      <div class="flex flex-wrap items-center gap-1.5">
        <h4 class="m-0 truncate text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] bg-primary/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-primary">
          {method} · r={adapterRank}
        </span>
        {#if baseModel}
          <code class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            {baseModel}
          </code>
        {/if}
        <span
          data-testid="ai-fine-tuning-status-badge"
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
          ? (isZh ? '收起微调任务卡片' : 'Collapse fine-tuning job card')
          : (isZh ? '展开微调任务卡片' : 'Expand fine-tuning job card')}
        data-testid="ai-fine-tuning-toggle"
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
    data-slot="fine-tuning-summary"
  >
    <div class="flex min-w-0 flex-wrap items-center gap-2 text-muted-foreground">
      <span>
        epoch <strong class="text-foreground">{currentEpoch}/{totalEpochs} ({summary.epochProgressPercent}%)</strong>
      </span>
      <span>
        loss <strong class="text-foreground">train {trainLoss} / val {valLoss}</strong>
      </span>
      <span>
        grad <strong class={summary.gradSpikeWarning ? 'text-destructive' : 'text-foreground'}>{gradNorm}</strong>
      </span>
    </div>

    <div class="flex flex-wrap items-center gap-1.5 text-muted-foreground">
      {#if summary.overfitWarning}
        <span
          data-testid="ai-fine-tuning-overfit-badge"
          class="rounded-[2px] bg-warning/15 px-1.5 py-0.5 text-[10px] font-semibold text-warning"
        >
          {isZh ? '过拟合风险' : 'OVERFIT GAP'} +{summary.generalizationGap}
        </span>
      {/if}
      {#if summary.gradSpikeWarning}
        <span
          data-testid="ai-fine-tuning-grad-badge"
          class="rounded-[2px] bg-destructive/15 px-1.5 py-0.5 text-[10px] font-semibold text-destructive"
        >
          {isZh ? '梯度异常' : 'GRAD SPIKE'}
        </span>
      {/if}
    </div>
  </div>

  {#if expanded}
    {#if checkpoints.length > 0}
      <div
        class={cn('flex flex-col gap-2 rounded-[4px] border border-border bg-background p-2.5', semantic.classes['checkpoints'])}
        style={semantic.styles['checkpoints']}
        data-slot="fine-tuning-checkpoints"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-xs font-medium text-muted-foreground">
            {isZh ? '适配器检查点与验证损失' : 'Adapter Checkpoints & Validation Loss'}
          </span>
          <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label={isZh ? '检查点筛选' : 'Checkpoint filter'}>
            {#each ['all', 'best', 'flagged'] as fKey (fKey)}
              <button
                type="button"
                role="tab"
                aria-selected={ckptFilter === fKey}
                data-testid="ai-fine-tuning-filter-{fKey}"
                class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {ckptFilter === fKey ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
                onclick={() => {
                  ckptFilter = fKey as 'all' | 'best' | 'flagged';
                }}
              >
                {fKey}
              </button>
            {/each}
          </div>
        </div>

        <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
          {#each visibleCheckpoints as ckpt (ckpt.id)}
            <li
              data-testid="ai-fine-tuning-ckpt-{ckpt.id}"
              class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] bg-muted px-2.5 py-1.5 text-xs"
            >
              <div class="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                {#if onInspectCheckpoint}
                  <button
                    type="button"
                    data-testid="ai-fine-tuning-inspect-{ckpt.id}"
                    class="cursor-pointer truncate border-0 bg-transparent p-0 font-mono text-[11px] font-semibold text-foreground transition-opacity hover:opacity-90"
                    onclick={() => handleInspectCkpt(ckpt.id)}
                  >
                    {ckpt.stepLabel}
                  </button>
                {:else}
                  <span class="truncate font-mono text-[11px] font-semibold text-foreground">{ckpt.stepLabel}</span>
                {/if}
                <span class="font-mono text-[10px] text-muted-foreground">ep {ckpt.epoch}</span>
                {#if ckpt.isBest || ckpt.id === summary.bestCheckpointId}
                  <span class="rounded-[2px] bg-success/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-success">BEST</span>
                {/if}
                {#if ckpt.flaggedOverfit}
                  <span class="rounded-[2px] bg-warning/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-warning">OVERFIT</span>
                {/if}
              </div>

              <div class="flex items-center gap-2 font-mono text-[10px] tabular-nums">
                <span class="text-muted-foreground">val {ckpt.valLoss}</span>
                {#if ckpt.evalAccuracyPercent !== undefined}
                  <span class="font-semibold text-foreground">{ckpt.evalAccuracyPercent}% acc</span>
                {/if}
                {#if onExportCheckpoint}
                  <button
                    type="button"
                    data-testid="ai-fine-tuning-export-{ckpt.id}"
                    aria-label={`Export ${ckpt.stepLabel}`}
                    class="inline-flex size-5 cursor-pointer items-center justify-center rounded-[2px] border-0 bg-background text-muted-foreground transition-colors hover:text-primary"
                    onclick={() => handleExportCkpt(ckpt.id)}
                  >
                    <Download class="size-3" aria-hidden="true" />
                  </button>
                {/if}
              </div>
            </li>
          {/each}
        </ul>
      </div>
    {/if}

    {#if onDeployAdapter || onStopTraining}
      <footer
        class={cn('flex flex-wrap items-center justify-end gap-2 pt-0.5', semantic.classes['actions'])}
        style={semantic.styles['actions']}
        data-slot="fine-tuning-actions"
      >
        {#if onStopTraining && (status === 'preparing' || status === 'training' || status === 'evaluating')}
          <button
            type="button"
            data-testid="ai-fine-tuning-stop-btn"
            class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border-0 bg-muted px-2.5 text-xs font-medium text-foreground transition-colors hover:text-destructive"
            onclick={handleStop}
          >
            <Square class="size-3.5" aria-hidden="true" />
            <span>{isZh ? '早停保存' : 'Early Stop'}</span>
          </button>
        {/if}
        {#if onDeployAdapter && (status === 'completed' || status === 'checkpointed' || summary.bestCheckpointId !== null)}
          <button
            type="button"
            data-testid="ai-fine-tuning-deploy-btn"
            class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border-0 bg-primary px-2.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
            onclick={handleDeploy}
          >
            <Rocket class="size-3.5" aria-hidden="true" />
            <span>{isZh ? '挂载最优 LoRA' : 'Mount Best Adapter'}</span>
          </button>
        {/if}
      </footer>
    {/if}
  {/if}
</section>
