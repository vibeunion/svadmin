<script lang="ts">
  import { chartMessages } from './chart-i18n.js';
  import { exportChartAsCSV, exportChartAsPNG, exportChartAsSVG } from './chart-export.js';

  interface Props {
    container?: HTMLElement | null | undefined;
    columns?: readonly string[] | undefined;
    rows?: readonly (readonly (string | number | null | undefined)[])[] | undefined;
    filename?: string | undefined;
    locale?: string | undefined;
  }

  let {
    container = null,
    columns = [],
    rows = [],
    filename = 'chart',
    locale,
  }: Props = $props();

  const msg = $derived(chartMessages(locale));

  function handleSvg(): void {
    const svg = container?.querySelector('svg') as SVGSVGElement | null;
    exportChartAsSVG(svg, `${filename}.svg`);
  }

  function handlePng(): void {
    void exportChartAsPNG(container ?? null, `${filename}.png`);
  }

  function handleCsv(): void {
    exportChartAsCSV(columns, rows, `${filename}.csv`);
  }
</script>

<div class="inline-flex items-center gap-1 text-[11px]" data-chart-export-toolbar>
  <button
    type="button"
    class="rounded border border-border bg-card px-1.5 py-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
    onclick={handlePng}
  >
    {msg.exportPng}
  </button>
  <button
    type="button"
    class="rounded border border-border bg-card px-1.5 py-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
    onclick={handleSvg}
  >
    {msg.exportSvg}
  </button>
  {#if rows.length > 0}
    <button
      type="button"
      class="rounded border border-border bg-card px-1.5 py-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      onclick={handleCsv}
    >
      {msg.exportCsv}
    </button>
  {/if}
</div>
