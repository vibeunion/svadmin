<script lang="ts">
  import { observeChartWidth } from './chart-utils.js';
  import { chartMessages, formatChartPercentLocale } from './chart-i18n.js';
  import ChartStatusState from './ChartStatusState.svelte';

  interface Props {
    percent?: number;
    width?: number;
    height?: number;
    color?: string;
    trackColor?: string;
    showLabel?: boolean;
    label?: string;
    locale?: string;
    loading?: boolean;
    error?: string | boolean | Error | null;
    empty?: boolean;
    emptyText?: string;
    onretry?: (() => void) | undefined;
    class?: string;
  }

  let {
    percent = 0.65,
    width = 140,
    height = 14,
    color = 'var(--primary)',
    trackColor = 'var(--muted)',
    showLabel = false,
    label,
    locale,
    loading = false,
    error = null,
    empty = false,
    emptyText,
    onretry,
    class: className = '',
  }: Props = $props();

  const msg = $derived(chartMessages(locale));
  let host = $state<HTMLDivElement | null>(null);
  let measuredWidth = $state(0);

  $effect(() => {
    if (!host) return;
    return observeChartWidth(host, (nextWidth) => {
      measuredWidth = nextWidth;
    });
  });

  const clipped = $derived(Math.max(0, Math.min(1, percent > 1 ? percent / 100 : percent)));
  const renderWidth = $derived(measuredWidth > 0 ? Math.max(60, Math.min(measuredWidth, width * 2)) : width);
  const barH = $derived(Math.max(4, height - 4));
  const radius = $derived(barH / 2);
  const fillW = $derived(Math.max(clipped > 0 ? barH : 0, (renderWidth - 2) * clipped));
</script>

{#if error || empty}
  <div
    bind:this={host}
    class="inline-flex max-w-full items-center {className}"
    style:width={`${width}px`}
    data-svadmin-component="TinyProgress"
  >
    <ChartStatusState {error} {empty} {emptyText} {onretry} {locale} height={Math.max(24, height)} />
  </div>
{:else}
  <div
    bind:this={host}
    class="inline-flex max-w-full items-center gap-2 {className}"
    data-svadmin-component="TinyProgress"
    role="progressbar"
    aria-valuenow={Math.round(clipped * 100)}
    aria-valuemin={0}
    aria-valuemax={100}
    aria-busy={loading || undefined}
    aria-label={label ?? formatChartPercentLocale(clipped, locale)}
  >
    <svg
      width={renderWidth}
      {height}
      viewBox={`0 0 ${renderWidth} ${height}`}
      class="max-w-full shrink-0"
      aria-hidden="true"
    >
      <rect x="1" y="2" width={Math.max(2, renderWidth - 2)} height={barH} rx={radius} fill={trackColor} />
      {#if !loading}
        <rect x="1" y="2" width={fillW} height={barH} rx={radius} fill={color} />
      {/if}
    </svg>
    {#if showLabel}
      <span class="text-xs font-medium tabular-nums text-foreground">
        {loading ? msg.loading : (label ?? formatChartPercentLocale(clipped, locale))}
      </span>
    {/if}
  </div>
{/if}
