<script lang="ts">
  import ChartTooltip from './ChartTooltip.svelte';

  export interface WordCloudDatum {
    text: string;
    weight: number;
    color?: string;
  }

  let {
    words = [],
    showTooltip = true,
    class: className = '',
  }: {
    words?: WordCloudDatum[];
    showTooltip?: boolean;
    class?: string;
  } = $props();

  let hoveredWord = $state<WordCloudDatum | null>(null);
  const maxWeight = $derived(Math.max(1, ...words.map((w) => w.weight)));
  const TONES = ['text-primary', 'text-foreground', 'text-muted-foreground', 'text-info', 'text-success'];
</script>

<div class="relative flex flex-wrap items-center justify-center gap-x-4 gap-y-2 p-4 {className}" data-svadmin-component="WordCloudChart" role="img" aria-label="Word cloud chart">
  {#each words as word, idx (word.text + idx)}
    {@const px = Math.round(12 + (word.weight / maxWeight) * 18)}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <span
      class="cursor-default transition-opacity hover:opacity-80 {TONES[idx % TONES.length]}"
      style:font-size={`${px}px`}
      style:color={word.color}
      style:font-weight={px >= 20 ? 600 : 500}
      onmouseenter={() => (hoveredWord = word)}
      onmouseleave={() => (hoveredWord = null)}
    >
      {word.text}
    </span>
  {/each}
  {#if showTooltip && hoveredWord}
    <div class="pointer-events-none absolute top-1 right-1 z-10">
      <ChartTooltip title={hoveredWord.text} seriesName="Weight" value={hoveredWord.weight} color={hoveredWord.color ?? 'var(--primary)'} />
    </div>
  {/if}
</div>
