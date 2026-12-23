<script lang="ts">
  import type { AIProviderTelemetry } from './ai-provider-context.js';
  import type { TurnInferenceTelemetry } from './chat-vendor-adapters.js';
  import AIProvider from './components/AIProvider.svelte';
  import ExecutionPlanCard, {
    type ExecutionPlanStep,
  } from './components/ExecutionPlanCard.svelte';
  import FileCard from './components/FileCard.svelte';
  import InferenceMetricsBar from './components/InferenceMetricsBar.svelte';
  import MessageBranch from './components/MessageBranch.svelte';
  import Sources from './components/Sources.svelte';
  import ThinkBlock from './components/ThinkBlock.svelte';

  interface Props {
    thinkStreaming?: boolean;
    thinkAutoCollapse?: boolean;
    steps: readonly ExecutionPlanStep[];
    onRetryStep?: (stepId: string, step: ExecutionPlanStep) => void;
    onCancelPlan?: (planId?: string) => void;
    onBranchChange?: (idx: number) => void;
    telemetry?: AIProviderTelemetry;
  }

  let {
    thinkStreaming = false,
    thinkAutoCollapse = true,
    steps,
    onRetryStep,
    onCancelPlan,
    onBranchChange,
    telemetry,
  }: Props = $props();

  const sampleMetrics: TurnInferenceTelemetry = {
    vendor: 'openai-compatible',
    model: 'qwen-max',
    ttftMs: 185,
    totalDurationMs: 1420,
    tokensPerSecond: 64.2,
    inputTokens: 1500,
    outputTokens: 320,
    reasoningTokens: 120,
    cachedInputTokens: 900,
    cacheHitRate: 0.6,
    estimatedCostUsd: 0.0042,
  };
</script>

<AIProvider
  locale="zh-CN"
  dir="ltr"
  {...(telemetry ? { telemetry } : {})}
  classNames={{
    ExecutionPlanCard: { root: 'provider-execution-plan' },
  }}
>
  <FileCard
    name="migration-plan.sql"
    bytes={4096}
    status="uploading"
    progressPercent={72}
    previewContent="ALTER TABLE orders ADD COLUMN region text;"
  />

  <ThinkBlock
    content="正在校验分区索引选择性与锁粒度"
    streaming={thinkStreaming}
    autoCollapse={thinkAutoCollapse}
    durationMs={1800}
  />

  <Sources
    open={true}
    sources={[
      { id: 'doc-1', title: '架构规范 v4', description: '零副作用查询门禁', quote: '所有动态表达式必须通过 AST 白名单执行。' },
      { id: 'doc-2', title: '容量规划报告' },
    ]}
  />

  <MessageBranch
    total={3}
    defaultBranch={0}
    {...(onBranchChange ? { onBranchChange } : {})}
  />

  <InferenceMetricsBar telemetry={sampleMetrics} />

  <ExecutionPlanCard
    planId="plan-reindex-01"
    title="分阶段在线索引迁移计划"
    subtitle="共 4 个受控执行阶段"
    {steps}
    {...(onRetryStep ? { onRetryStep } : {})}
    {...(onCancelPlan ? { onCancelPlan } : {})}
  />
</AIProvider>
