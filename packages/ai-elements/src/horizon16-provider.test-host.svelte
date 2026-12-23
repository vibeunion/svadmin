<script lang="ts">
  import AIProvider from './components/AIProvider.svelte';
  import Bubble from './components/Bubble.svelte';
  import FileCard from './components/FileCard.svelte';
  import InferenceMetricsBar from './components/InferenceMetricsBar.svelte';
  import Response from './components/Response.svelte';
  import ThoughtChain from './components/ThoughtChain.svelte';
  import type { AIProviderDirection, AIProviderLocale, AIProviderTelemetry } from './ai-provider-context.js';
  import type { InferencePricingConfig, TurnInferenceTelemetry } from './chat-vendor-adapters.js';

  interface Props {
    readonly locale?: AIProviderLocale | undefined;
    readonly dir?: AIProviderDirection | undefined;
    readonly classPrefix?: string | undefined;
    readonly pricingConfig?: InferencePricingConfig | undefined;
    readonly telemetryHooks?: AIProviderTelemetry | undefined;
    readonly responseContent?: string | undefined;
    readonly streaming?: boolean | undefined;
  }

  let {
    locale = 'zh-CN',
    dir = 'rtl',
    classPrefix = 'customai',
    pricingConfig = { 'gpt-4o': { inputPerMillion: 2.5, outputPerMillion: 10 } },
    telemetryHooks,
    responseContent = '<think>Analyzing schema constraints</think>Final verified answer.',
    streaming = false,
  }: Props = $props();

  const metrics: TurnInferenceTelemetry = {
    vendor: 'openai-compatible',
    model: 'gpt-4o',
    ttftMs: 120,
    totalDurationMs: 600,
    tokensPerSecond: 45,
    inputTokens: 1000,
    outputTokens: 500,
    cachedInputTokens: 200,
    cacheHitRate: 0.2,
    reasoningTokens: 100,
    estimatedCostUsd: null,
  };
</script>

<AIProvider
  {locale}
  {dir}
  {classPrefix}
  {pricingConfig}
  {...(telemetryHooks !== undefined ? { telemetry: telemetryHooks } : {})}
>
  <Response content={responseContent} {streaming} />
  <InferenceMetricsBar telemetry={metrics} />
  <Bubble from="assistant" text="Contextual reply" currentSibling={0} siblingCount={2} />
  <ThoughtChain items={[{ key: 's1', title: 'Inspect schema', status: 'success' }]} />
  <FileCard name="report.pdf" bytes={2048} />
</AIProvider>
