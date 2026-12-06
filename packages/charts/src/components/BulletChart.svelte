<script lang="ts">
  import ChartTooltip from './ChartTooltip.svelte';

  export interface BulletDatum {
    label: string;
    value: number;
    target: number;
    max: number;
  }

  let {
    data = [],
    showTooltip = true,
    showLegend = true,
    class: className = '',
  }: {
    data?: BulletDatum[];
    showTooltip?: boolean;
    showLegend?: boolean;
    class?: string;
  } = $props();

  let hoveredItem = $state<BulletDatum | null>(null);
</script>

<div class="relative w-full space-y-3 {className}" data-svadmin-component="BulletChart">
  {#each data as item (item.label)}
    {@const safeMax = Math.max(1, item.max)}
    {@const valPct = Math.min(100, (item.value / safeMax) * 100)}
    {@const tgtPct = Math.min(100, (item.target / safeMax) * 100)}
    <div
      class="space-y-1"
      role="group"
      aria-label={item.label}
      onmouseenter={() => (hoveredItem = item)}
      onmouseleave={() => (hoveredItem = null)}
    >
      <div class="flex justify-between text-xs">
        <span class="font-medium text-foreground">{item.label}</span>
        <span class="tabular-nums text-muted-foreground">{item.value} / {item.target}</span>
      </div>
      <div class="relative h-5 w-full overflow-hidden rounded bg-muted">
        <div class="h-full bg-primary/20" style:width="80%"></div>
        <div class="absolute inset-y-1 start-0 rounded-e bg-primary transition-all" style:width={`${valPct}%`}></div>
        <div class="absolute inset-y-0.5 w-0.5 bg-foreground" style:inset-inline-start={`${tgtPct}%`} title={`Target ${item.target}`}></div>
      </div>
    </div>
  {/each}
  {#if showTooltip && hoveredItem}
    <div class="pointer-events-none absolute top-0 right-0 z-10">
      <ChartTooltip
        title={hoveredItem.label}
        seriesName={`Target ${hoveredItem.target}`}
        value={`${hoveredItem.value} / ${hoveredItem.max}`}
        color="var(--primary)"
      />
    </div>
  {/if}
  {#if showLegend && data.length > 0}
    <div class="flex flex-wrap gap-4 pt-1 text-xs text-muted-foreground">
      <span class="inline-flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-sm bg-primary"></span>Actual</span>
      <span class="inline-flex items-center gap-1.5"><span class="h-2.5 w-0.5 bg-foreground"></span>Target</span>
    </div>
  {/if}
</div>
