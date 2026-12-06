<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Download, FileSpreadsheet, Table2 } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { cn } from '../../utils.js';
  import { Button } from '../ui/button/index.js';
  import { componentText } from '../component-messages.js';
  import AuditSection from './AuditSection.svelte';
  import type { AuditDataState } from './audit-state.js';

  interface ChartColumn {
    key: string;
    label?: string;
  }

  interface Props {
    title: string;
    description?: string;
    actions?: Snippet;
    children?: Snippet;
    class?: string;
    state?: AuditDataState;
    message?: string | undefined;
    retry?: (() => void) | undefined;
    data?: Record<string, unknown>[];
    columns?: ChartColumn[];
    exportFilename?: string;
    showExportSvg?: boolean;
    showExportPng?: boolean;
    showExportCsv?: boolean;
    showDataTable?: boolean;
    showBrush?: boolean;
    brushRange?: [number, number] | null;
    onBrushChange?: ((range: [number, number] | null) => void) | undefined;
  }

  let {
    title,
    description,
    actions,
    children,
    class: className = '',
    state: chartState = 'ready',
    message,
    retry,
    data = [],
    columns,
    exportFilename = 'chart-export',
    showExportSvg = true,
    showExportPng = false,
    showExportCsv = true,
    showDataTable = true,
    showBrush = true,
    brushRange = $bindable<[number, number] | null>(null),
    onBrushChange,
  }: Props = $props();

  const i18n = useTranslation();
  let bodyEl = $state<HTMLElement | null>(null);
  let tableOpen = $state(false);
  let size = $state<{ width: number; height: number }>({ width: 0, height: 0 });

  const resolvedColumns = $derived.by<ChartColumn[]>(() => {
    if (columns && columns.length > 0) return columns;
    const first = data[0];
    if (!first) return [];
    return Object.keys(first).map((key) => ({ key, label: key }));
  });

  const visibleData = $derived.by(() => {
    if (!brushRange) return data;
    const [start, end] = brushRange;
    const lo = Math.max(0, Math.min(start, end));
    const hi = Math.max(lo, Math.max(start, end));
    return data.slice(lo, hi + 1);
  });

  $effect(() => {
    if (!bodyEl || typeof ResizeObserver === 'undefined') return;
    const sync = () => {
      if (!bodyEl) return;
      const rect = bodyEl.getBoundingClientRect();
      size = { width: Math.round(rect.width), height: Math.round(rect.height) };
    };
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(bodyEl);
    return () => observer.disconnect();
  });

  function triggerBlobDownload(blob: Blob, filename: string): void {
    if (typeof document === 'undefined' || typeof URL.createObjectURL !== 'function') return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  function resolveSvgCssVariables(svg: SVGSVGElement): SVGSVGElement {
    const clone = svg.cloneNode(true) as SVGSVGElement;
    if (!clone.getAttribute('xmlns')) {
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    }
    if (typeof getComputedStyle === 'undefined') return clone;
    const computed = getComputedStyle(svg);
    const resolveVar = (val: string): string =>
      val.replace(/var\(\s*(--[a-zA-Z0-9_-]+)\s*(?:,\s*([^)]+))?\)/g, (_m, varName: string, fallback?: string) => {
        const resolved = computed.getPropertyValue(varName).trim();
        return resolved || fallback?.trim() || 'currentColor';
      });
    const attrs = ['fill', 'stroke', 'color', 'stop-color', 'style'];
    const walk = (el: Element) => {
      for (const attr of attrs) {
        const raw = el.getAttribute(attr);
        if (raw && raw.includes('var(')) {
          el.setAttribute(attr, resolveVar(raw));
        }
      }
      for (const child of el.children) walk(child);
    };
    walk(clone);
    return clone;
  }

  export function exportSvg(): boolean {
    const svg = bodyEl?.querySelector('svg');
    if (!svg || typeof XMLSerializer === 'undefined') return false;
    const resolved = resolveSvgCssVariables(svg);
    const xml = new XMLSerializer().serializeToString(resolved);
    triggerBlobDownload(new Blob([xml], { type: 'image/svg+xml;charset=utf-8' }), `${exportFilename}.svg`);
    return true;
  }

  export function exportPng(): boolean {
    const svg = bodyEl?.querySelector('svg');
    if (!svg || typeof XMLSerializer === 'undefined' || typeof document === 'undefined' || typeof Image === 'undefined') {
      return false;
    }
    const resolved = resolveSvgCssVariables(svg);
    const rect = svg.getBoundingClientRect();
    const w = Math.max(Math.round(rect.width) || Number(svg.getAttribute('width')) || 480, 1);
    const h = Math.max(Math.round(rect.height) || Number(svg.getAttribute('height')) || 240, 1);
    const xml = new XMLSerializer().serializeToString(resolved);
    const svgBlob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = w * 2;
        canvas.height = h * 2;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.scale(2, 2);
          ctx.drawImage(img, 0, 0, w, h);
          canvas.toBlob((pngBlob) => {
            if (pngBlob) triggerBlobDownload(pngBlob, `${exportFilename}.png`);
          }, 'image/png');
        }
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => URL.revokeObjectURL(url);
    img.src = url;
    return true;
  }

  export function exportCsv(): boolean {
    if (resolvedColumns.length === 0 || visibleData.length === 0) return false;
    const escapeCell = (val: unknown) => {
      const text = val == null ? '' : String(val);
      return `"${text.replace(/"/g, '""')}"`;
    };
    const header = resolvedColumns.map((col) => escapeCell(col.label ?? col.key)).join(',');
    const rows = visibleData.map((row) => resolvedColumns.map((col) => escapeCell(row[col.key])).join(','));
    triggerBlobDownload(new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8' }), `${exportFilename}.csv`);
    return true;
  }

  export function updateBrushRange(next: [number, number] | null): void {
    brushRange = next;
    onBrushChange?.(next);
  }

  const brushStart = $derived(brushRange ? Math.max(0, Math.min(brushRange[0], brushRange[1])) : 0);
  const brushEnd = $derived(
    brushRange ? Math.min(Math.max(0, data.length - 1), Math.max(brushRange[0], brushRange[1])) : Math.max(0, data.length - 1),
  );
</script>

{#snippet mergedActions()}
  <div class="flex flex-wrap items-center gap-1.5">
    {@render actions?.()}
    {#if showExportSvg && chartState === 'ready'}
      <Button type="button" variant="outline" size="sm" data-chart-export="svg" onclick={exportSvg}>
        <Download class="mr-1 size-3.5" aria-hidden="true" />
        {componentText(i18n, i18n.locale, 'chart.exportSvg')}
      </Button>
    {/if}
    {#if showExportPng && chartState === 'ready'}
      <Button type="button" variant="outline" size="sm" data-chart-export="png" onclick={exportPng}>
        <Download class="mr-1 size-3.5" aria-hidden="true" />
        PNG
      </Button>
    {/if}
    {#if showExportCsv && data.length > 0 && chartState === 'ready'}
      <Button type="button" variant="outline" size="sm" data-chart-export="csv" onclick={exportCsv}>
        <FileSpreadsheet class="mr-1 size-3.5" aria-hidden="true" />
        {componentText(i18n, i18n.locale, 'chart.exportCsv')}
      </Button>
    {/if}
    {#if showDataTable && data.length > 0 && chartState === 'ready'}
      <Button
        type="button"
        variant={tableOpen ? 'secondary' : 'outline'}
        size="sm"
        data-chart-view-table
        aria-pressed={tableOpen}
        onclick={() => { tableOpen = !tableOpen; }}
      >
        <Table2 class="mr-1 size-3.5" aria-hidden="true" />
        {componentText(i18n, i18n.locale, 'chart.viewData')}
      </Button>
    {/if}
  </div>
{/snippet}

<AuditSection
  {title}
  {description}
  actions={mergedActions}
  state={chartState}
  {message}
  {retry}
  accent="info"
  class={cn('svadmin-chart-container', className)}
>
  <div
    bind:this={bodyEl}
    class="svadmin-chart-container__body"
    data-chart-width={size.width}
    data-chart-height={size.height}
    style={`--svadmin-chart-width:${size.width}px;--svadmin-chart-height:${size.height}px`}
  >
    {#if tableOpen && resolvedColumns.length > 0}
      <div class="overflow-x-auto rounded-md border border-border" data-chart-data-table>
        <table class="w-full text-left text-xs">
          <thead class="bg-muted/40 text-muted-foreground">
            <tr>
              {#each resolvedColumns as col (col.key)}
                <th class="px-3 py-2 font-medium">{col.label ?? col.key}</th>
              {/each}
            </tr>
          </thead>
          <tbody>
            {#each visibleData as row, idx (idx)}
              <tr class="border-t border-border/60">
                {#each resolvedColumns as col (col.key)}
                  <td class="px-3 py-1.5 tabular-nums">{row[col.key] ?? ''}</td>
                {/each}
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {:else}
      {@render children?.()}
    {/if}
  </div>
  {#if showBrush && data.length > 1 && chartState === 'ready' && !tableOpen}
    <div
      class="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2 text-xs text-muted-foreground"
      data-chart-brush
    >
      <div class="flex flex-1 items-center gap-2 min-w-44">
        <span class="shrink-0">{i18n.locale.startsWith('zh') ? '区间' : 'Range'}</span>
        <input
          type="range"
          min="0"
          max={data.length - 1}
          value={brushStart}
          aria-label="Brush start"
          class="h-1.5 w-full accent-primary"
          oninput={(e) => {
            const nextStart = Number((e.currentTarget as HTMLInputElement).value);
            updateBrushRange([Math.min(nextStart, brushEnd), brushEnd]);
          }}
        />
        <input
          type="range"
          min="0"
          max={data.length - 1}
          value={brushEnd}
          aria-label="Brush end"
          class="h-1.5 w-full accent-primary"
          oninput={(e) => {
            const nextEnd = Number((e.currentTarget as HTMLInputElement).value);
            updateBrushRange([brushStart, Math.max(brushStart, nextEnd)]);
          }}
        />
      </div>
      <div class="flex items-center gap-2">
        <span class="tabular-nums">{brushStart + 1}–{brushEnd + 1} / {data.length}</span>
        {#if brushRange}
          <Button type="button" variant="ghost" size="sm" onclick={() => updateBrushRange(null)}>
            {i18n.locale.startsWith('zh') ? '重置' : 'Reset'}
          </Button>
        {/if}
      </div>
    </div>
  {/if}
</AuditSection>
