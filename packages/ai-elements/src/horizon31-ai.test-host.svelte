<script lang="ts">
  import AIProvider from './components/AIProvider.svelte';
  import ToolApprovalBatchCard, {
    type ToolApprovalBatchDecision,
    type ToolApprovalBatchItem,
  } from './components/ToolApprovalBatchCard.svelte';
  import type { AIProviderFeedbackEvent } from './ai-provider-context.js';

  interface Props {
    items: readonly ToolApprovalBatchItem[];
    onConfirmBatch?: ((decision: ToolApprovalBatchDecision) => void) | undefined;
    onRejectAll?: ((decision: ToolApprovalBatchDecision) => void) | undefined;
    onTelemetry?: ((ev: AIProviderFeedbackEvent) => void) | undefined;
  }

  let { items, onConfirmBatch, onRejectAll, onTelemetry }: Props = $props();
</script>

<AIProvider
  locale="zh-CN"
  telemetry={{
    onFeedback: (ev) => onTelemetry?.(ev),
  }}
>
  <ToolApprovalBatchCard
    batchId="batch-h31-01"
    title="并行 MCP 工具调用审批队列"
    subtitle="Agent 请求在本轮执行 3 项外部工具操作"
    {items}
    {onConfirmBatch}
    {onRejectAll}
  />
</AIProvider>
