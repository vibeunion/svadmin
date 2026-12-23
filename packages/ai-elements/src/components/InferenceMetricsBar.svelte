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
    /** 显式定价覆盖；未传时继承 `AIProvider` 的 `pricingConfig`。 */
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
    compact && 'is-compact',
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
  <span class="svadmin-inference-metrics__item" data-testid="inference-metric-ttft">
    <span class="svadmin-inference-metrics__label">TTFT</span>
    <span class="svadmin-inference-metrics__value">{ttftLabel}</span>
  </span>
  <span class="svadmin-inference-metrics__sep" aria-hidden="true">·</span>
  <span class="svadmin-inference-metrics__item" data-testid="inference-metric-tps">
    <span class="svadmin-inference-metrics__label">TPS</span>
    <span class="svadmin-inference-metrics__value">{tpsLabel}</span>
  </span>
  {#if !minimal}
    <span class="svadmin-inference-metrics__sep" aria-hidden="true">·</span>
    <span class="svadmin-inference-metrics__item" data-testid="inference-metric-tokens">
      <span class="svadmin-inference-metrics__label">Tokens</span>
      <span class="svadmin-inference-metrics__value">{tokensLabel}</span>
    </span>
  {/if}
  {#if showCache && !minimal}
    <span class="svadmin-inference-metrics__pill" data-testid="inference-metric-cache">
      {cachePercent}% hit
    </span>
  {/if}
  {#if showCost}
    <span class="svadmin-inference-metrics__item" data-testid="inference-metric-cost">
      <span class="svadmin-inference-metrics__label">Cost</span>
      <span class="svadmin-inference-metrics__value">{costLabel}</span>
    </span>
  {/if}
</div>

<style>
  .svadmin-inference-metrics {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.375rem;
    padding: 0.1875rem 0.5rem;
    border: 1px solid var(--border, currentColor);
    border-radius: 0.375rem;
    background: var(--muted, rgba(127, 127, 127, 0.08));
    color: var(--muted-foreground, inherit);
    font-size: 0.6875rem;
    line-height: 1.25;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .svadmin-inference-metrics.is-compact {
    gap: 0.25rem;
    padding: 0.125rem 0.375rem;
    font-size: 0.625rem;
  }
  .svadmin-inference-metrics__item {
    display: inline-flex;
    align-items: baseline;
    gap: 0.25rem;
    font-variant-numeric: tabular-nums;
  }
  .svadmin-inference-metrics__label {
    color: var(--muted-foreground, inherit);
    opacity: 0.75;
    text-transform: uppercase;
    font-size: 0.5625rem;
    letter-spacing: 0.03em;
  }
  .svadmin-inference-metrics__value {
    color: var(--foreground, inherit);
    font-family: ui-monospace, monospace;
    font-variant-numeric: tabular-nums;
  }
  .svadmin-inference-metrics__sep {
    opacity: 0.45;
  }
  .svadmin-inference-metrics__pill {
    display: inline-flex;
    align-items: center;
    padding: 0.0625rem 0.375rem;
    border-radius: 999px;
    background: color-mix(in srgb, var(--primary, currentColor) 14%, transparent);
    color: var(--primary, inherit);
    font-family: ui-monospace, monospace;
    font-size: 0.625rem;
    font-variant-numeric: tabular-nums;
  }
</style>
