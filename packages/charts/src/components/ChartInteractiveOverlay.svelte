<script lang="ts">
  import { chartMessages, formatChartNumberLocale } from './chart-i18n.js';

  export interface OverlaySeriesValue {
    name: string;
    value: number | string;
    color?: string | undefined;
  }

  interface Props {
    visible?: boolean | undefined;
    x?: number | undefined;
    y?: number | undefined;
    containerWidth?: number | undefined;
    title?: string | undefined;
    items?: OverlaySeriesValue[] | undefined;
    locale?: string | undefined;
    showZoomControls?: boolean | undefined;
    totalCount?: number | undefined;
    zoomRange?: [number, number] | undefined;
    onZoomChange?: ((next: [number, number]) => void) | undefined;
  }

  let {
    visible = false,
    x = 0,
    y = 0,
    containerWidth = 480,
    title = '',
    items = [],
    locale,
    showZoomControls = false,
    totalCount = 0,
    zoomRange = [0, 0],
    onZoomChange,
  }: Props = $props();

  const msg = $derived(chartMessages(locale));
  const alignRight = $derived(x > containerWidth * 0.65);

  function zoomBy(factor: number): void {
    if (!onZoomChange || totalCount <= 2) return;
    const [start, end] = zoomRange;
    const span = Math.max(2, end - start + 1);
    const center = (start + end) / 2;
    const nextSpan = Math.max(2, Math.min(totalCount, Math.round(span * factor)));
    const nextStart = Math.max(0, Math.min(totalCount - nextSpan, Math.round(center - nextSpan / 2)));
    const nextEnd = Math.min(totalCount - 1, nextStart + nextSpan - 1);
    onZoomChange([nextStart, nextEnd]);
  }

  function panBy(direction: -1 | 1): void {
    if (!onZoomChange || totalCount <= 2) return;
    const [start, end] = zoomRange;
    const span = end - start;
    const step = Math.max(1, Math.round(span * 0.25)) * direction;
    const nextStart = Math.max(0, Math.min(totalCount - 1 - span, start + step));
    onZoomChange([nextStart, Math.min(totalCount - 1, nextStart + span)]);
  }
</script>

{#if visible && items.length > 0}
  <div
    class="pointer-events-none absolute z-20 min-w-36 rounded-md border border-border bg-popover/95 px-2.5 py-2 text-xs text-popover-foreground shadow-sm"
    style:inset-block-start={`${Math.max(8, Math.round(y) + 8)}px`}
    style:inset-inline-start={alignRight ? undefined : `${Math.max(8, Math.round(x) + 10)}px`}
    style:inset-inline-end={alignRight ? `${Math.max(8, Math.round(containerWidth - x) + 10)}px` : undefined}
    data-chart-floating-tooltip
    role="status"
    aria-live="polite"
  >
    {#if title}
      <div class="mb-1 font-semibold text-foreground">{title}</div>
    {/if}
    <div class="space-y-1">
      {#each items as entry (entry.name)}
        <div class="flex items-center justify-between gap-3">
          <span class="inline-flex items-center gap-1.5 text-muted-foreground">
            {#if entry.color}
              <span class="h-2 w-2 rounded-full" style:background-color={entry.color}></span>
            {/if}
            <span>{entry.name}</span>
          </span>
          <span class="font-semibold tabular-nums text-foreground">
            {typeof entry.value === 'number' ? formatChartNumberLocale(entry.value, locale) : entry.value}
          </span>
        </div>
      {/each}
    </div>
  </div>
{/if}

{#if showZoomControls && totalCount > 2}
  <div class="flex flex-wrap items-center justify-end gap-1.5 pt-1 text-[11px]" data-chart-zoom-controls>
    <button type="button" class="rounded border border-border px-1.5 py-0.5 text-muted-foreground hover:bg-muted" onclick={() => panBy(-1)}>{msg.panLeft}</button>
    <button type="button" class="rounded border border-border px-1.5 py-0.5 text-muted-foreground hover:bg-muted" onclick={() => zoomBy(0.7)}>{msg.zoomIn}</button>
    <button type="button" class="rounded border border-border px-1.5 py-0.5 text-muted-foreground hover:bg-muted" onclick={() => zoomBy(1.4)}>{msg.zoomOut}</button>
    <button type="button" class="rounded border border-border px-1.5 py-0.5 text-muted-foreground hover:bg-muted" onclick={() => panBy(1)}>{msg.panRight}</button>
    <button type="button" class="rounded border border-border px-1.5 py-0.5 text-muted-foreground hover:bg-muted" onclick={() => onZoomChange?.([0, totalCount - 1])}>{msg.resetZoom}</button>
  </div>
{/if}
