<script lang="ts">
  import { Badge } from './ui/badge/index.js';
  import { TrendingUp, TrendingDown } from '@lucide/svelte';
  import TooltipButton from './TooltipButton.svelte';
  import { cn } from '../utils.js';

  interface Props {
    /** The actual current value */
    value: number;
    /** The baseline/expected value to compare against */
    baseline: number;
    /** Threshold percentage to trigger an anomaly (e.g. 0.2 means 20% diff) */
    threshold?: number;
    /** Optional label formatting */
    formatter?: (val: number) => string;
    /** If true, lower is better (e.g. latency). Default false (higher is better e.g. revenue). */
    lowerIsBetter?: boolean;
    class?: string;
  }

  let {
    value,
    baseline,
    threshold = 0.2,
    formatter = (v) => v.toString(),
    lowerIsBetter = false,
    class: className = '',
  }: Props = $props();

  const diff = $derived(
    baseline === 0
      ? (value === 0 ? 0 : (value > 0 ? Infinity : -Infinity))
      : (value - baseline) / Math.abs(baseline),
  );
  const isAnomaly = $derived(Math.abs(diff) >= threshold);
  const isGood = $derived(!isAnomaly ? null : (lowerIsBetter ? diff < 0 : diff > 0));
  const percentLabel = $derived(`${Math.abs(diff * 100).toFixed(1)}%`);
  const anomalyAriaLabel = $derived(
    `Anomaly: current ${formatter(value)}, baseline ${formatter(baseline)} (${diff > 0 ? '+' : '-'}${percentLabel})`,
  );
</script>

{#if !isAnomaly}
  <span class={cn('svadmin-anomaly-badge__value text-sm font-medium text-muted-foreground tabular-nums', className)}>
    {formatter(value)}
  </span>
{:else}
  <TooltipButton
    tooltip={`Baseline: ${formatter(baseline)} (${diff > 0 ? '+' : '-'}${percentLabel})`}
    variant="ghost"
    size="sm"
    class="svadmin-anomaly-badge__trigger h-auto min-h-0 p-0 hover:bg-transparent"
    aria-label={anomalyAriaLabel}
  >
    <Badge
      variant={isGood ? 'default' : 'destructive'}
      class={cn(
        'svadmin-anomaly-badge inline-flex items-center gap-1 px-1.5 py-0 font-mono text-xs tabular-nums',
        isGood && 'bg-success text-success-foreground hover:bg-success/90',
        className,
      )}
      data-good={isGood === true ? 'true' : 'false'}
    >
      {#if diff > 0}
        <TrendingUp class="svadmin-anomaly-badge__icon size-3.5 shrink-0" aria-hidden="true" />
      {:else}
        <TrendingDown class="svadmin-anomaly-badge__icon size-3.5 shrink-0" aria-hidden="true" />
      {/if}
      {formatter(value)}
    </Badge>
  </TooltipButton>
{/if}
