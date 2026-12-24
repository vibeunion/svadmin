<script lang="ts">
  import AIProvider from './components/AIProvider.svelte';
  import ModelRoutingCard, {
    type ModelRouteCandidate,
  } from './components/ModelRoutingCard.svelte';
  import type { AIProviderFeedbackEvent } from './ai-provider-context.js';

  interface Props {
    candidates: readonly ModelRouteCandidate[];
    onPinModel?: ((candidate: ModelRouteCandidate) => void) | undefined;
    onRetryFallback?: ((requestId: string | undefined) => void) | undefined;
    onTelemetry?: ((ev: AIProviderFeedbackEvent) => void) | undefined;
  }

  let { candidates, onPinModel, onRetryFallback, onTelemetry }: Props = $props();
</script>

<AIProvider
  locale="zh-CN"
  telemetry={{
    onFeedback: (ev) => onTelemetry?.(ev),
  }}
>
  <ModelRoutingCard
    requestId="req-h32-router-01"
    title="多模型智能路由与故障转移链路"
    subtitle="基于实时 TTFT、TPM 限流状态与成本预算自动降级"
    strategy="fallback-chain"
    intentLabel="intent:complex-sql-audit"
    {candidates}
    {onPinModel}
    {onRetryFallback}
  />
</AIProvider>
