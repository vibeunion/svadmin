<script lang="ts">
  import type { Snippet } from 'svelte';
  import { metricBlockRecipe as metricBlock, type MetricBlockClassNames } from '../../recipes.js';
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
    classNames?: MetricBlockClassNames;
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
    classNames,
  }: Props = $props();
  const isInteractive = $derived(Boolean(href || onclick));
  const styles = $derived(metricBlock({ trendTone, classNames }));
  const interactiveRootClasses =
    'block w-full cursor-pointer text-start no-underline transition-colors hover:border-primary/40 hover:bg-accent/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';
  const rootClasses = $derived(
    [styles.root, isInteractive ? interactiveRootClasses : '', className].filter(Boolean).join(' '),
  );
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
      <div class={detailTitle ? `${styles.meta} min-w-0` : styles.meta}>
        {#if trend}<span class={styles.trend}>{trend}</span>{/if}
        {#if detail}<span class={detailTitle ? `${styles.detail} min-w-0 max-w-full overflow-hidden text-ellipsis whitespace-nowrap` : styles.detail} title={detailTitle}>{detail}</span>{/if}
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
    class={rootClasses}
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
    class={rootClasses}
  >
    {@render cardBody()}
  </button>
{:else}
  <div data-svadmin-metric-card role="region" aria-label={label} class={rootClasses}>
    {@render cardBody()}
  </div>
{/if}
