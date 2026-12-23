<script lang="ts">
  import { useAIProviderContext, type AIProviderDirection } from '../ai-provider-context.js';
  import type { InferencePricingConfig, TurnInferenceTelemetry } from '../chat-vendor-adapters.js';
  import { estimateInferenceCostUsd } from '../inference-telemetry.js';
  import { cn } from '../utils.js';
  import {
    applyAIProviderClassPrefix,
    pickAIProviderCopy,
    resolveAIProviderDefaults,
  } from './copilot-provider-defaults.js';

  type Props = {
    telemetry: TurnInferenceTelemetry;
    compact?: boolean | undefined;
    minimal?: boolean | undefined;
    pricing?: InferencePricingConfig | undefined;
    locale?: string | undefined;
    direction?: AIProviderDirection | undefined;
    class?: string | undefined;
  };

  let {
    telemetry,
    compact = false,
    minimal = false,
    pricing,
    locale,
    direction,
    class: className = '',
  }: Props = $props();

  const aiContext = useAIProviderContext();
  const defaults = $derived(
    resolveAIProviderDefaults(aiContext, {
      ...(locale === undefined ? {} : { locale }),
      ...(direction === undefined ? {} : { direction }),
      ...(pricing === undefined ? {} : { pricingConfig: pricing }),
    }),
  );

  function formatDuration(ms: number | null): string {
    if (ms === null || !Number.isFinite(ms)) return '—';
    if (ms < 1000) return `${Math.round(ms)}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
  }

  function formatTokens(count: number): string {
    if (!Number.isFinite(count)) return '0';
    if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1).replace(/\.0$/u, '')}m`;
    if (count >= 1_000) return `${(count / 1_000).toFixed(1).replace(/\.0$/u, '')}k`;
    return String(Math.round(count));
  }

  function formatCost(cost: number | null): string {
    if (cost === null || !Number.isFinite(cost)) return '';
    if (cost === 0) return '$0.0000';
    if (cost < 0.0001) return `$${cost.toFixed(6)}`;
    return `$${cost.toFixed(4)}`;
  }

  const ttftLabel = $derived(formatDuration(telemetry.ttftMs));
  const tpsLabel = $derived(`${telemetry.tokensPerSecond.toFixed(1)} tok/s`);
  const tokensLabel = $derived(
    `${formatTokens(telemetry.inputTokens)} in / ${formatTokens(telemetry.outputTokens)} out`,
  );
  const cachePercent = $derived(Math.round(telemetry.cacheHitRate * 100));
  const showCache = $derived(telemetry.cachedInputTokens > 0);
  const effectiveCostUsd = $derived.by<number | null>(() => {
    if (telemetry.estimatedCostUsd !== null) return telemetry.estimatedCostUsd;
    return estimateInferenceCostUsd(telemetry, defaults.pricingConfig);
  });
  const costLabel = $derived(formatCost(effectiveCostUsd));
  const showCost = $derived(costLabel.length > 0);
  const ariaPrefix = $derived(
    pickAIProviderCopy(defaults.localeTag, { zh: '推理指标', en: 'Inference metrics' }),
  );
  const ariaLabel = $derived(
    [
      ariaPrefix,
      `TTFT ${ttftLabel}`,
      `TPS ${tpsLabel}`,
      `Tokens ${tokensLabel}`,
      showCache ? `Cache ${cachePercent}% hit` : '',
      showCost ? `Cost ${costLabel}` : '',
    ]
      .filter(Boolean)
      .join(', '),
  );
</script>

<div
  class={cn(
    applyAIProviderClassPrefix(defaults.classPrefix, 'svadmin-inference-metrics'),
    'inline-flex flex-wrap items-center rounded-md border border-border bg-muted/60 leading-tight whitespace-nowrap tabular-nums text-muted-foreground',
    compact ? 'is-compact gap-1 px-1.5 py-0.5 text-[10px]' : 'gap-1.5 px-2 py-1 text-[11px]',
    minimal && 'is-minimal',
    className,
  )}
  dir={defaults.direction}
  data-testid="inference-metrics-bar"
  data-locale={defaults.localeTag}
  data-pricing-configured={defaults.pricingConfig ? 'true' : 'false'}
  role="status"
  aria-label={ariaLabel}
>
  <span class="svadmin-inference-metrics__item inline-flex items-baseline gap-1 tabular-nums" data-testid="inference-metric-ttft">
    <span class="svadmin-inference-metrics__label text-[9px] tracking-wide text-muted-foreground uppercase opacity-75">TTFT</span>
    <span class="svadmin-inference-metrics__value font-mono tabular-nums text-foreground">{ttftLabel}</span>
  </span>
  <span class="svadmin-inference-metrics__sep opacity-45" aria-hidden="true">·</span>
  <span class="svadmin-inference-metrics__item inline-flex items-baseline gap-1 tabular-nums" data-testid="inference-metric-tps">
    <span class="svadmin-inference-metrics__label text-[9px] tracking-wide text-muted-foreground uppercase opacity-75">TPS</span>
    <span class="svadmin-inference-metrics__value font-mono tabular-nums text-foreground">{tpsLabel}</span>
  </span>
  {#if !minimal}
    <span class="svadmin-inference-metrics__sep opacity-45" aria-hidden="true">·</span>
    <span class="svadmin-inference-metrics__item inline-flex items-baseline gap-1 tabular-nums" data-testid="inference-metric-tokens">
      <span class="svadmin-inference-metrics__label text-[9px] tracking-wide text-muted-foreground uppercase opacity-75">Tokens</span>
      <span class="svadmin-inference-metrics__value font-mono tabular-nums text-foreground">{tokensLabel}</span>
    </span>
  {/if}
  {#if showCache && !minimal}
    <span
      class="svadmin-inference-metrics__pill inline-flex items-center rounded-full bg-primary/14 px-1.5 py-px font-mono text-[10px] tabular-nums text-primary"
      data-testid="inference-metric-cache"
    >
      {cachePercent}% hit
    </span>
  {/if}
  {#if showCost}
    <span class="svadmin-inference-metrics__item inline-flex items-baseline gap-1 tabular-nums" data-testid="inference-metric-cost">
      <span class="svadmin-inference-metrics__label text-[9px] tracking-wide text-muted-foreground uppercase opacity-75">Cost</span>
      <span class="svadmin-inference-metrics__value font-mono tabular-nums text-foreground">{costLabel}</span>
    </span>
  {/if}
</div>
