<script lang="ts">
  import type { Snippet } from 'svelte';
  import { metricBlockRecipe as metricBlock } from '../../recipes.js';
  import { Skeleton } from '../ui/skeleton/index.js';

  export type MetricTrendTone = 'positive' | 'negative' | 'warning' | 'neutral';
  interface Props {
    label: string;
    value: string | number;
    detail?: string;
    trend?: string;
    trendTone?: MetricTrendTone;
    icon?: Snippet;
    loading?: boolean;
    href?: string;
    onclick?: (event: MouseEvent) => void;
    valueTitle?: string;
    detailTitle?: string;
    class?: string;
  }
  let {
    label,
    value,
    detail,
    trend,
    trendTone = 'neutral',
    icon,
    loading = false,
    href,
    onclick,
    valueTitle,
    detailTitle,
    class: className = '',
  }: Props = $props();
  const isInteractive = $derived(Boolean(href || onclick));
  const styles = $derived(metricBlock({ trendTone, interactive: isInteractive }));
</script>

{#snippet cardBody()}
  <div class={styles.header}>
    <p class={styles.label}>{label}</p>
    {#if icon}<span class={styles.icon} aria-hidden="true">{@render icon()}</span>{/if}
  </div>
  {#if loading}
    <Skeleton class={styles.skeleton} />
  {:else}
    <p data-svadmin-metric-value class={styles.value} title={valueTitle}>{value}</p>
    {#if detail || trend}
      <div class={styles.meta}>
        {#if trend}<span class={styles.trend}>{trend}</span>{/if}
        {#if detail}<span class={styles.detail} title={detailTitle}>{detail}</span>{/if}
      </div>
    {/if}
  {/if}
{/snippet}

{#if href}
  <a
    {href}
    {onclick}
    data-svadmin-metric-card
    data-interactive="true"
    aria-label={label}
    class={styles.root + ' ' + className}
  >
    {@render cardBody()}
  </a>
{:else if onclick}
  <button
    type="button"
    {onclick}
    data-svadmin-metric-card
    data-interactive="true"
    aria-label={label}
    class={styles.root + ' ' + className}
  >
    {@render cardBody()}
  </button>
{:else}
  <div data-svadmin-metric-card role="region" aria-label={label} class={styles.root + ' ' + className}>
    {@render cardBody()}
  </div>
{/if}
