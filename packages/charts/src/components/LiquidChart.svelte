<script lang="ts">
  import ChartTooltip from './ChartTooltip.svelte';

  let {
    percent = 0.5,
    size = 160,
    label,
    showTooltip = true,
    class: className = '',
  }: {
    percent?: number;
    size?: number;
    label?: string;
    showTooltip?: boolean;
    class?: string;
  } = $props();

  let hovered = $state(false);
  const clipped = $derived(Math.max(0, Math.min(1, percent > 1 ? percent / 100 : percent)));
  const uid = $props.id();
  const r = $derived(size / 2 - 8);
  const cx = $derived(size / 2);
  const cy = $derived(size / 2);
  const fillY = $derived(cy + r - clipped * (r * 2));
</script>

<div class="relative inline-flex max-w-full flex-col items-center {className}" data-svadmin-component="LiquidChart">
  <svg
    width={size}
    height={size}
    viewBox={`0 0 ${size} ${size}`}
    class="h-auto max-w-full"
    role="img"
    aria-label={label ?? `${Math.round(clipped * 100)}%`}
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
      <rect x={cx - r} y={fillY} width={r * 2} height={r * 2} fill="var(--primary)" fill-opacity="0.72" />
    </g>
    <text x={cx} y={cy} text-anchor="middle" dominant-baseline="middle" fill="var(--foreground)" font-size="18" font-weight="600">
      {label ?? `${Math.round(clipped * 100)}%`}
    </text>
  </svg>
  {#if showTooltip && hovered}
    <div class="pointer-events-none absolute top-1 right-1 z-10">
      <ChartTooltip title={label ?? 'Fill'} value={`${Math.round(clipped * 100)}%`} color="var(--primary)" />
    </div>
  {/if}
</div>
