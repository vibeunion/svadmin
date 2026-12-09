<script lang="ts">
  import { chartMessages } from './chart-i18n.js';

  interface Props {
    totalCount: number;
    range: [number, number];
    labels?: readonly string[] | undefined;
    locale?: string | undefined;
    onChange: (next: [number, number]) => void;
  }

  let {
    totalCount,
    range,
    labels = [],
    locale,
    onChange,
  }: Props = $props();

  const msg = $derived(chartMessages(locale));
  const maxIdx = $derived(Math.max(0, totalCount - 1));
  const startIdx = $derived(Math.max(0, Math.min(range[0], range[1], maxIdx)));
  const endIdx = $derived(Math.max(startIdx, Math.min(Math.max(range[0], range[1]), maxIdx)));
  const isFiltered = $derived(startIdx > 0 || endIdx < maxIdx);

  function updateStart(val: number): void {
    const nextStart = Math.max(0, Math.min(val, Math.max(0, endIdx - 1)));
    onChange([nextStart, endIdx]);
  }

  function updateEnd(val: number): void {
    const nextEnd = Math.min(maxIdx, Math.max(val, Math.min(maxIdx, startIdx + 1)));
    onChange([startIdx, nextEnd]);
  }
</script>

{#if totalCount > 2}
  <div class="flex flex-wrap items-center gap-2 rounded border border-border/60 bg-muted/20 px-2.5 py-1.5 text-[11px]" data-chart-slider>
    <span class="shrink-0 font-medium text-muted-foreground">{msg.range}:</span>
    <span class="shrink-0 tabular-nums text-foreground">
      {labels[startIdx] ?? startIdx + 1} – {labels[endIdx] ?? endIdx + 1}
    </span>
    <div class="flex min-w-32 flex-1 items-center gap-2">
      <input
        type="range"
        min={0}
        max={Math.max(0, maxIdx - 1)}
        value={startIdx}
        aria-label={`${msg.range} start`}
        class="h-1.5 w-full accent-primary"
        oninput={(e) => updateStart(Number((e.currentTarget as HTMLInputElement).value))}
      />
      <input
        type="range"
        min={Math.min(1, maxIdx)}
        max={maxIdx}
        value={endIdx}
        aria-label={`${msg.range} end`}
        class="h-1.5 w-full accent-primary"
        oninput={(e) => updateEnd(Number((e.currentTarget as HTMLInputElement).value))}
      />
    </div>
    {#if isFiltered}
      <button
        type="button"
        class="shrink-0 rounded border border-border px-1.5 py-0.5 text-muted-foreground hover:bg-muted"
        onclick={() => onChange([0, maxIdx])}
      >
        {msg.resetZoom}
      </button>
    {/if}
  </div>
{/if}
