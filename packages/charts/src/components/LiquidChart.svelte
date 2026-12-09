<script lang="ts">
  import ChartTooltip from './ChartTooltip.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
  import { observeChartWidth } from './chart-utils.js';
  import { chartMessages, formatChartPercentLocale } from './chart-i18n.js';

  let {
    percent = 0.5,
    size = 160,
    label,
    locale,
    animate = true,
    showTooltip = true,
    loading = false,
    error = null,
    class: className = '',
  }: {
    percent?: number;
    size?: number;
    label?: string;
    locale?: string;
    animate?: boolean;
    showTooltip?: boolean;
    loading?: boolean;
    error?: string | boolean | Error | null;
    class?: string;
  } = $props();

  const msg = $derived(chartMessages(locale));
  let containerEl = $state<HTMLElement | null>(null);
  let measuredWidth = $state(0);
  let hovered = $state(false);

  $effect(() => {
    if (!containerEl) return;
    return observeChartWidth(containerEl, (nextWidth) => {
      measuredWidth = nextWidth;
    });
  });

  const renderSize = $derived(measuredWidth > 0 ? Math.max(100, Math.min(measuredWidth, size)) : size);
  const clipped = $derived(Math.max(0, Math.min(1, percent > 1 ? percent / 100 : percent)));
  const uid = $props.id();
  const r = $derived(renderSize / 2 - 8);
  const cx = $derived(renderSize / 2);
  const cy = $derived(renderSize / 2);
  const fillY = $derived(cy + r - clipped * (r * 2));
  const displayPercent = $derived(`${Math.round(clipped * 100)}%`);
  const wavePath = $derived.by(() => {
    const startX = cx - r * 2;
    const width = r * 4;
    const step = width / 4;
    const amp = Math.max(3, r * 0.08);
    return `M ${startX} ${fillY} Q ${startX + step * 0.5} ${fillY - amp}, ${startX + step} ${fillY} T ${startX + step * 2} ${fillY} T ${startX + step * 3} ${fillY} T ${startX + step * 4} ${fillY} V ${cy + r + 8} H ${startX} Z`;
  });
</script>

<div bind:this={containerEl} class="relative inline-flex max-w-full flex-col items-center {className}" data-svadmin-component="LiquidChart" data-animated={animate ? 'true' : 'false'}>
  {#if loading || error}
    <ChartStatusState {loading} {error} {locale} height={renderSize} />
  {:else}
    <svg
      width={renderSize}
      height={renderSize}
      viewBox={`0 0 ${renderSize} ${renderSize}`}
      class="h-auto max-w-full"
      role="img"
      aria-label={label ?? displayPercent}
      onmouseenter={() => (hovered = true)}
      onmouseleave={() => (hovered = false)}
    >
      <defs>
        <clipPath id={`liquid-clip-${uid}`}>
          <circle {cx} {cy} {r} />
        </clipPath>
      </defs>
      <circle {cx} {cy} {r} fill="var(--muted)" stroke="var(--primary)" stroke-width="3" />
      <g clip-path={`url(#liquid-clip-${uid})`}>
        <path d={wavePath} fill="var(--primary)" fill-opacity="0.4" class={animate ? 'svadmin-liquid-wave-back' : ''} />
        <path d={wavePath} fill="var(--primary)" fill-opacity="0.78" class={animate ? 'svadmin-liquid-wave-front' : ''} />
      </g>
      <rect
        x={cx - Math.min(r * 0.9, 46)}
        y={cy - 14}
        width={Math.min(r * 1.8, 92)}
        height={28}
        rx="6"
        fill="var(--card)"
        fill-opacity="0.88"
      />
      <text x={cx} y={cy} text-anchor="middle" dominant-baseline="middle" fill="var(--foreground)" font-size="16" font-weight="600">
        {label ?? displayPercent}
      </text>
    </svg>
    {#if showTooltip && hovered}
      <div class="pointer-events-none absolute top-1 right-1 z-10">
        <ChartTooltip
          title={label ?? msg.fill}
          seriesName={msg.ratio}
          value={formatChartPercentLocale(clipped, locale)}
          color="var(--primary)"
        />
      </div>
    {/if}
  {/if}
</div>

<style>
  @keyframes svadmin-liquid-shift {
    0% { transform: translateX(0); }
    50% { transform: translateX(12%); }
    100% { transform: translateX(0); }
  }
  .svadmin-liquid-wave-front {
    animation: svadmin-liquid-shift 4s ease-in-out infinite;
  }
  .svadmin-liquid-wave-back {
    animation: svadmin-liquid-shift 6s ease-in-out infinite reverse;
  }
</style>
