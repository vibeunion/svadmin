<script lang="ts">
  import { observeChartWidth, CHART_PALETTE } from './chart-utils.js';
  import { observeChartRtl, type ChartDir } from './chart-core-helpers.js';
  import { chartMessages, formatChartNumberLocale } from './chart-i18n.js';
  import ChartInteractiveOverlay from './ChartInteractiveOverlay.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';
  import ChartDataTable from './ChartDataTable.svelte';

  export interface WordCloudDatum {
    text: string;
    weight: number;
    color?: string;
  }

  let {
    words = [],
    height = 240,
    rotations = [0],
    locale,
    dir,
    showTooltip = true,
    showExport = false,
    showDataTable = false,
    exportFilename = 'word-cloud-chart',
    loading = false,
    error = null,
    emptyText,
    onretry,
    onSelect,
    class: className = '',
  }: {
    words?: WordCloudDatum[];
    height?: number;
    rotations?: readonly number[];
    locale?: string;
    dir?: ChartDir;
    showTooltip?: boolean;
    showExport?: boolean;
    showDataTable?: boolean;
    exportFilename?: string;
    loading?: boolean;
    error?: string | boolean | Error | null;
    emptyText?: string;
    onretry?: () => void;
    onSelect?: (word: WordCloudDatum) => void;
    class?: string;
  } = $props();

  let containerEl = $state<HTMLElement | null>(null);
  let measuredWidth = $state(480);
  let isRtl = $state(false);
  let tableOpen = $state(false);
  let hoveredWord = $state<{ word: WordCloudDatum; x: number; y: number; color: string } | null>(null);

  $effect(() => {
    if (!containerEl) return;
    const stopWidth = observeChartWidth(containerEl, (w) => {
      measuredWidth = Math.max(260, w);
    });
    const stopRtl = observeChartRtl(containerEl, () => dir, (nextRtl) => {
      isRtl = nextRtl;
    });
    return () => {
      stopWidth();
      stopRtl();
    };
  });

  const msg = $derived(chartMessages(locale));
  const maxWeight = $derived(Math.max(1, ...words.map((w) => w.weight)));

  interface PlacedWord {
    word: WordCloudDatum;
    x: number;
    y: number;
    fontSize: number;
    angle: number;
    color: string;
    width: number;
    height: number;
  }

  function isWideCjkCodePoint(cp: number): boolean {
    return (
      (cp >= 0x2e80 && cp <= 0x9fff)
      || (cp >= 0xac00 && cp <= 0xd7af)
      || (cp >= 0xf900 && cp <= 0xfaff)
      || (cp >= 0xff00 && cp <= 0xffef)
      || cp >= 0x20000
    );
  }

  function estimateWordWidth(text: string, fontSize: number): number {
    let heuristic = 0;
    for (const ch of text) {
      const cp = ch.codePointAt(0) ?? 0;
      if (isWideCjkCodePoint(cp)) {
        heuristic += fontSize * 1.04;
      } else if ('WMQG@#%&'.includes(ch)) {
        heuristic += fontSize * 0.82;
      } else if ('ijl1I.,:;!\'"|` '.includes(ch)) {
        heuristic += fontSize * 0.36;
      } else if (ch >= 'A' && ch <= 'Z') {
        heuristic += fontSize * 0.7;
      } else {
        heuristic += fontSize * 0.56;
      }
    }
    if (typeof document !== 'undefined') {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext?.('2d');
      if (ctx && typeof ctx.measureText === 'function') {
        ctx.font = `${fontSize >= 22 ? 700 : 500} ${fontSize}px sans-serif`;
        const measured = ctx.measureText(text).width;
        if (Number.isFinite(measured) && measured > 0) {
          return Math.max(heuristic, measured);
        }
      }
    }
    return heuristic;
  }

  // Deterministic Archimedean spiral packing with CJK+Latin bounding-box collision avoidance
  const placed = $derived.by<PlacedWord[]>(() => {
    const sorted = [...words].sort((a, b) => b.weight - a.weight);
    const boxes: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
    const results: PlacedWord[] = [];
    const cx = measuredWidth / 2;
    const cy = height / 2;
    const gap = 3;

    for (let i = 0; i < sorted.length; i += 1) {
      const w = sorted[i];
      if (!w) continue;
      const baseFontSize = Math.round(12 + (w.weight / maxWeight) * 20);
      const color = w.color ?? CHART_PALETTE[i % CHART_PALETTE.length] ?? 'var(--primary)';
      const wordAngle = rotations.length > 0 ? (rotations[i % rotations.length] ?? 0) : 0;
      const rad = (wordAngle * Math.PI) / 180;
      const cosA = Math.abs(Math.cos(rad));
      const sinA = Math.abs(Math.sin(rad));

      let chosen: { x: number; y: number; fontSize: number; boxW: number; boxH: number; rect: { x1: number; y1: number; x2: number; y2: number } } | null = null;
      for (let scaleFactor = 1; scaleFactor >= 0.55 && !chosen; scaleFactor -= 0.15) {
        const fontSize = Math.max(10, Math.round(baseFontSize * scaleFactor));
        const rawW = Math.max(20, estimateWordWidth(w.text, fontSize) + 8);
        const rawH = fontSize * 1.15 + 4;
        const boxW = rawW * cosA + rawH * sinA;
        const boxH = rawW * sinA + rawH * cosA;
        for (let step = 0; step < 900; step += 1) {
          const angle = step * 0.22;
          const radius = 2.4 * angle;
          const candX = cx + Math.cos(angle) * radius * (measuredWidth / Math.max(1, height)) * 0.72;
          const candY = cy + Math.sin(angle) * radius * 0.65;
          const rect = {
            x1: candX - boxW / 2 - gap,
            y1: candY - boxH / 2 - gap,
            x2: candX + boxW / 2 + gap,
            y2: candY + boxH / 2 + gap,
          };
          if (rect.x1 < 4 || rect.x2 > measuredWidth - 4 || rect.y1 < 4 || rect.y2 > height - 4) continue;
          const overlaps = boxes.some((b) => !(rect.x2 <= b.x1 || rect.x1 >= b.x2 || rect.y2 <= b.y1 || rect.y1 >= b.y2));
          if (!overlaps) {
            chosen = { x: candX, y: candY, fontSize, boxW, boxH, rect };
            break;
          }
        }
      }
      if (chosen) {
        boxes.push(chosen.rect);
        results.push({
          word: w,
          x: chosen.x,
          y: chosen.y,
          fontSize: chosen.fontSize,
          angle: wordAngle,
          color,
          width: chosen.boxW,
          height: chosen.boxH,
        });
      }
    }
    return results;
  });

  const exportColumns = $derived([msg.category, msg.value]);
  const exportRows = $derived(words.map((w) => [w.text, w.weight]));
</script>

<div bind:this={containerEl} class="relative w-full {className}" data-svadmin-component="WordCloudChart" data-rtl={isRtl ? 'true' : undefined} {dir} role="img" aria-label="Word cloud chart">
  {#if loading || error || words.length === 0}
    <ChartStatusState {loading} {error} empty={words.length === 0} {emptyText} {onretry} {locale} {height} />
  {:else}
    {#if showExport || showDataTable}
      <div class="mb-1 flex w-full justify-end">
        <ChartExportToolbar container={containerEl} columns={exportColumns} rows={exportRows} filename={exportFilename} {locale} showExportButtons={showExport} showDataTableToggle={showDataTable} dataTableOpen={tableOpen} onToggleDataTable={(next) => { tableOpen = next; }} />
      </div>
    {/if}
    {#if tableOpen}
      <ChartDataTable columns={exportColumns} rows={exportRows} {locale} visible={true} />
    {:else}
    <svg viewBox={`0 0 ${measuredWidth} ${height}`} class="h-auto w-full">
      {#each placed as item (item.word.text + item.fontSize)}
        <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
        <text
          x={item.x}
          y={item.y}
          transform={item.angle !== 0 ? `rotate(${item.angle} ${item.x} ${item.y})` : undefined}
          text-anchor="middle"
          dominant-baseline="middle"
          fill={item.color}
          font-size={item.fontSize}
          font-weight={item.fontSize >= 22 ? 700 : 500}
          data-word-box={`${Math.round(item.width)}x${Math.round(item.height)}`}
          data-word-angle={item.angle}
          role={onSelect ? 'button' : undefined}
          tabindex={onSelect ? 0 : undefined}
          class="{onSelect ? 'cursor-pointer' : 'cursor-default'} transition-opacity hover:opacity-80"
          onmouseenter={() => { hoveredWord = { word: item.word, x: item.x, y: item.y, color: item.color }; }}
          onmouseleave={() => { hoveredWord = null; }}
          onclick={() => onSelect?.(item.word)}
          onkeydown={(e) => {
            if (onSelect && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              onSelect(item.word);
            }
          }}
        >
          {item.word.text}
          <title>{item.word.text}: {formatChartNumberLocale(item.word.weight, locale)}</title>
        </text>
      {/each}
    </svg>
    {#if showTooltip && hoveredWord}
      <ChartInteractiveOverlay
        visible
        x={hoveredWord.x}
        y={hoveredWord.y}
        containerWidth={measuredWidth}
        title={hoveredWord.word.text}
        items={[{ name: msg.actual, value: formatChartNumberLocale(hoveredWord.word.weight, locale), color: hoveredWord.color }]}
        {locale}
      />
    {/if}
    {#if showDataTable || showExport}
      <ChartDataTable columns={exportColumns} rows={exportRows} {locale} />
    {/if}
    {/if}
  {/if}
</div>
