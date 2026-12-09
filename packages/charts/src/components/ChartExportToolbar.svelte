<script lang="ts">
  import { chartMessages } from './chart-i18n.js';
  import {
    exportChartAsCSV,
    exportChartAsPDF,
    exportChartAsPNG,
    exportChartAsSVG,
    exportChartAsXLSX,
    findChartSvg,
  } from './chart-export.js';

  interface Props {
    container?: HTMLElement | null | undefined;
    columns?: readonly string[] | undefined;
    rows?: readonly (readonly (string | number | null | undefined)[])[] | undefined;
    filename?: string | undefined;
    locale?: string | undefined;
    showExportButtons?: boolean | undefined;
    showDataTableToggle?: boolean | undefined;
    dataTableOpen?: boolean | undefined;
    onToggleDataTable?: ((next: boolean) => void) | undefined;
    onExportSvg?: ((() => string | undefined) | (() => void)) | undefined;
  }

  let {
    container = null,
    columns = [],
    rows = [],
    filename = 'chart',
    locale,
    showExportButtons = true,
    showDataTableToggle = false,
    dataTableOpen = false,
    onToggleDataTable,
    onExportSvg,
  }: Props = $props();

  const msg = $derived(chartMessages(locale));

  function handleSvg(): void {
    const svg = findChartSvg(container);
    if (svg) {
      exportChartAsSVG(svg, `${filename}.svg`);
      return;
    }
    const fallbackMarkup = onExportSvg?.();
    if (typeof fallbackMarkup === 'string' && fallbackMarkup) {
      exportChartAsSVG(fallbackMarkup, `${filename}.svg`);
      return;
    }
    exportChartAsSVG(null, `${filename}.svg`);
  }

  function handlePng(): void {
    void exportChartAsPNG(container ?? null, `${filename}.png`);
  }

  function handleCsv(): void {
    exportChartAsCSV(columns, rows, `${filename}.csv`);
  }

  function handleXlsx(): void {
    exportChartAsXLSX(columns, rows, `${filename}.xlsx`);
  }

  function handlePdf(): void {
    exportChartAsPDF(columns, rows, `${filename}.pdf`, filename);
  }
</script>

<div class="inline-flex flex-wrap items-center gap-1 text-[11px]" data-chart-export-toolbar>
  {#if showExportButtons}
    <button
      type="button"
      data-chart-export="png"
      class="rounded border border-border bg-card px-1.5 py-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      onclick={handlePng}
    >
      {msg.exportPng}
    </button>
    <button
      type="button"
      data-chart-export="svg"
      class="rounded border border-border bg-card px-1.5 py-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      onclick={handleSvg}
    >
      {msg.exportSvg}
    </button>
    {#if rows.length > 0}
      <button
        type="button"
        data-chart-export="csv"
        class="rounded border border-border bg-card px-1.5 py-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        onclick={handleCsv}
      >
        {msg.exportCsv}
      </button>
      <button
        type="button"
        data-chart-export="xlsx"
        class="rounded border border-border bg-card px-1.5 py-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        onclick={handleXlsx}
      >
        XLSX
      </button>
      <button
        type="button"
        data-chart-export="pdf"
        class="rounded border border-border bg-card px-1.5 py-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        onclick={handlePdf}
      >
        PDF
      </button>
    {/if}
  {/if}
  {#if showDataTableToggle && onToggleDataTable && rows.length > 0}
    <button
      type="button"
      data-chart-view-table
      aria-pressed={dataTableOpen}
      class="rounded border border-border bg-card px-1.5 py-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      onclick={() => onToggleDataTable(!dataTableOpen)}
    >
      {msg.dataTable}
    </button>
  {/if}
</div>
