<script lang="ts">
  import { chartMessages } from './chart-i18n.js';
  import ChartTooltipContent, { type ChartTooltipPayloadItem } from './ChartTooltipContent.svelte';
  import type { ChartConfig } from './chart-config.js';
  import { observeChartRtl, type ChartDir } from './chart-core-helpers.js';

  export interface OverlaySeriesValue {
    name: string;
    dataKey?: string | undefined;
    value: number | string;
    color?: string | undefined;
  }

  interface Props {
    visible?: boolean | undefined;
    x?: number | undefined;
    y?: number | undefined;
    containerWidth?: number | undefined;
    containerHeight?: number | undefined;
    title?: string | undefined;
    items?: OverlaySeriesValue[] | undefined;
    config?: ChartConfig | undefined;
    indicator?: 'dot' | 'line' | 'dashed' | undefined;
    locale?: string | undefined;
    dir?: ChartDir | undefined;
    rtl?: boolean | undefined;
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
    containerHeight = 280,
    title = '',
    items = [],
    config,
    indicator = 'dot',
    locale,
    dir,
    rtl: rtlProp,
    showZoomControls = false,
    totalCount = 0,
    zoomRange = [0, 0],
    onZoomChange,
  }: Props = $props();

  let anchorEl = $state<HTMLSpanElement | null>(null);
  let detectedRtl = $state(false);

  $effect(() => {
    if (!anchorEl || rtlProp !== undefined) return;
    return observeChartRtl(anchorEl, () => dir, (next) => {
      detectedRtl = next;
    });
  });

  const isRtl = $derived(rtlProp ?? detectedRtl);
  const msg = $derived(chartMessages(locale));
  const safeWidth = $derived(Math.max(1, containerWidth));
  const safeHeight = $derived(Math.max(1, containerHeight));
  const inlineStartPx = $derived(isRtl ? safeWidth - x : x);
  const alignEnd = $derived(inlineStartPx > safeWidth * 0.65);
  const flipVertical = $derived(y > safeHeight * 0.65);

  const tooltipPayload = $derived<ChartTooltipPayloadItem[]>(
    items.map((entry) => ({
      name: entry.name,
      dataKey: entry.dataKey ?? entry.name,
      value: entry.value,
      color: entry.color,
    })),
  );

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

<span bind:this={anchorEl} class="sr-only" aria-hidden="true" {dir}></span>

{#if visible && items.length > 0}
  <div
    class="pointer-events-none absolute z-20"
    style:inset-block-start={flipVertical ? undefined : `${Math.max(8, Math.round(y) + 8)}px`}
    style:inset-block-end={flipVertical ? `${Math.max(8, Math.round(safeHeight - y) + 10)}px` : undefined}
    style:inset-inline-start={alignEnd ? undefined : `${Math.max(8, Math.round(inlineStartPx) + 10)}px`}
    style:inset-inline-end={alignEnd ? `${Math.max(8, Math.round(safeWidth - inlineStartPx) + 10)}px` : undefined}
    data-chart-floating-tooltip
    data-vertical-flip={flipVertical ? 'true' : undefined}
    data-rtl={isRtl ? 'true' : undefined}
  >
    <ChartTooltipContent
      active={true}
      label={title}
      payload={tooltipPayload}
      {config}
      {indicator}
      {locale}
      dir={isRtl ? 'rtl' : dir}
    />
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
