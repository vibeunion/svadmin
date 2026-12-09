<script lang="ts">
  import { chartMessages } from './chart-i18n.js';
  import { observeChartRtl, type ChartDir } from './chart-core-helpers.js';

  interface Props {
    totalCount: number;
    range: [number, number];
    labels?: readonly string[] | undefined;
    previewValues?: readonly number[] | undefined;
    locale?: string | undefined;
    dir?: ChartDir | undefined;
    onChange: (next: [number, number]) => void;
  }

  let {
    totalCount,
    range,
    labels = [],
    previewValues,
    locale,
    dir,
    onChange,
  }: Props = $props();

  const msg = $derived(chartMessages(locale));
  const maxIdx = $derived(Math.max(0, totalCount - 1));
  const startIdx = $derived(Math.max(0, Math.min(range[0], range[1], maxIdx)));
  const endIdx = $derived(Math.max(startIdx, Math.min(Math.max(range[0], range[1]), maxIdx)));
  const isFiltered = $derived(startIdx > 0 || endIdx < maxIdx);

  let sliderEl = $state<HTMLDivElement | null>(null);
  let trackEl = $state<HTMLDivElement | null>(null);
  let observedRtl = $state(false);
  const isRtl = $derived(dir === 'rtl' ? true : dir === 'ltr' ? false : observedRtl);
  let dragState = $state<{ startClientX: number; origStart: number; origEnd: number; pointerId?: number } | null>(null);

  $effect(() => {
    if (!sliderEl) return;
    return observeChartRtl(sliderEl, () => dir, (next) => {
      observedRtl = next;
    });
  });

  const startPct = $derived(maxIdx > 0 ? (startIdx / maxIdx) * 100 : 0);
  const endPct = $derived(maxIdx > 0 ? (endIdx / maxIdx) * 100 : 100);

  const sparklinePath = $derived.by(() => {
    if (!previewValues || previewValues.length < 2) return '';
    const vals = previewValues.map((v) => (Number.isFinite(v) ? v : 0));
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const span = Math.max(1e-6, max - min);
    return vals
      .map((v, idx) => {
        const x = (idx / (vals.length - 1)) * 100;
        const y = 18 - ((v - min) / span) * 16;
        return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  });

  function updateStart(val: number): void {
    const nextStart = Math.max(0, Math.min(val, Math.max(0, endIdx - 1)));
    onChange([nextStart, endIdx]);
  }

  function updateEnd(val: number): void {
    const nextEnd = Math.min(maxIdx, Math.max(val, Math.min(maxIdx, startIdx + 1)));
    onChange([startIdx, nextEnd]);
  }

  function startWindowDrag(event: PointerEvent): void {
    if (maxIdx <= 1) return;
    (event.currentTarget as HTMLElement | null)?.setPointerCapture?.(event.pointerId);
    dragState = { startClientX: event.clientX, origStart: startIdx, origEnd: endIdx, pointerId: event.pointerId };
  }

  function moveWindowDrag(event: PointerEvent): void {
    if (!dragState || !trackEl || maxIdx <= 0) return;
    const width = Math.max(1, trackEl.getBoundingClientRect().width);
    const dx = isRtl ? dragState.startClientX - event.clientX : event.clientX - dragState.startClientX;
    const deltaIdx = Math.round((dx / width) * maxIdx);
    const span = dragState.origEnd - dragState.origStart;
    const nextStart = Math.max(0, Math.min(maxIdx - span, dragState.origStart + deltaIdx));
    const nextEnd = Math.min(maxIdx, nextStart + span);
    if (nextStart !== startIdx || nextEnd !== endIdx) {
      onChange([nextStart, nextEnd]);
    }
  }

  function endWindowDrag(event?: PointerEvent): void {
    if (event && dragState?.pointerId !== undefined) {
      try {
        (event.currentTarget as HTMLElement | null)?.releasePointerCapture?.(dragState.pointerId);
      } catch {
        // Ignore release errors when capture was not active
      }
    }
    dragState = null;
  }
</script>

{#if totalCount > 2}
  <div bind:this={sliderEl} {dir} data-rtl={isRtl ? 'true' : undefined} class="flex flex-col gap-1.5 rounded border border-border/60 bg-muted/20 px-2.5 py-1.5 text-[11px]" data-chart-slider>
    {#if sparklinePath || isFiltered}
      <div
        bind:this={trackEl}
        role="presentation"
        class="relative h-5 w-full overflow-hidden rounded bg-background/70 border border-border/50 select-none"
        data-zoom-track
        onpointermove={moveWindowDrag}
        onpointerup={endWindowDrag}
        onpointercancel={endWindowDrag}
        onpointerleave={endWindowDrag}
      >
        {#if sparklinePath}
          <svg viewBox="0 0 100 20" preserveAspectRatio="none" class="h-full w-full pointer-events-none opacity-65" data-zoom-sparkline>
            <path d={sparklinePath} fill="none" stroke="var(--primary)" stroke-width="1.2" vector-effect="non-scaling-stroke" />
          </svg>
        {/if}
        <div
          role="slider"
          tabindex="0"
          aria-label={msg.range}
          aria-valuemin={0}
          aria-valuemax={maxIdx}
          aria-valuenow={startIdx}
          data-zoom-window
          class="absolute inset-y-0 cursor-grab active:cursor-grabbing bg-primary/15 border-x-2 border-primary/70"
          style:inset-inline-start={`${startPct}%`}
          style:width={`${Math.max(4, endPct - startPct)}%`}
          onpointerdown={startWindowDrag}
          onkeydown={(e) => {
            const span = endIdx - startIdx;
            const stepEarlierKey = isRtl ? 'ArrowRight' : 'ArrowLeft';
            const stepLaterKey = isRtl ? 'ArrowLeft' : 'ArrowRight';
            if (e.key === stepEarlierKey && startIdx > 0) {
              e.preventDefault();
              onChange([startIdx - 1, startIdx - 1 + span]);
            } else if (e.key === stepLaterKey && endIdx < maxIdx) {
              e.preventDefault();
              onChange([startIdx + 1, startIdx + 1 + span]);
            }
          }}
        ></div>
      </div>
    {/if}
    <div class="flex flex-wrap items-center gap-2">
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
  </div>
{/if}
