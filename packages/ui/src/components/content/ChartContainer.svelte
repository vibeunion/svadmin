<script lang="ts">
  import { setContext } from 'svelte';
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
  let hasChartSvg = $state(false);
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
    const attrs = ['fill', 'stroke', 'color', 'stop-color', 'font-family', 'font-size', 'font-weight', 'style'];
    const walk = (el: Element) => {
      for (const attr of attrs) {
        const raw = el.getAttribute(attr);
        if (raw && raw.includes('var(')) {
          el.setAttribute(attr, resolveVar(raw));
        }
      }
      if (typeof getComputedStyle === 'function' && (el.tagName === 'text' || el.tagName === 'path' || el.tagName === 'rect')) {
        const cs = getComputedStyle(el);
        if (!el.getAttribute('font-family') && el.tagName === 'text' && cs.fontFamily) {
          el.setAttribute('font-family', cs.fontFamily);
        }
      }
      for (const child of el.children) walk(child);
    };
    walk(clone);
    return clone;
  }

  function resolveOpaqueBg(): string {
    if (typeof getComputedStyle === 'undefined' || !bodyEl) return 'rgb(255, 255, 255)';
    const rootStyle = getComputedStyle(bodyEl);
    const bodyBg = rootStyle.backgroundColor;
    if (bodyBg && bodyBg !== 'rgba(0, 0, 0, 0)' && bodyBg !== 'transparent') return bodyBg;
    const cardVar = rootStyle.getPropertyValue('--card').trim() || getComputedStyle(document.documentElement).getPropertyValue('--background').trim();
    return cardVar || 'rgb(255, 255, 255)';
  }

  function parseSvgDimension(raw: string | null): number {
    if (!raw) return 0;
    const num = Number.parseFloat(raw);
    return Number.isFinite(num) ? num : 0;
  }

  function svgVisualSize(svg: SVGSVGElement): { width: number; height: number } {
    const rect = typeof svg.getBoundingClientRect === 'function' ? svg.getBoundingClientRect() : null;
    if (rect && rect.width > 0 && rect.height > 0) {
      return { width: rect.width, height: rect.height };
    }
    const attrW = parseSvgDimension(svg.getAttribute('width'));
    const attrH = parseSvgDimension(svg.getAttribute('height'));
    if (attrW > 0 && attrH > 0) return { width: attrW, height: attrH };
    const viewBox = svg.getAttribute('viewBox')?.trim().split(/[\s,]+/);
    if (viewBox && viewBox.length === 4) {
      const vbW = Number.parseFloat(viewBox[2] ?? '');
      const vbH = Number.parseFloat(viewBox[3] ?? '');
      if (Number.isFinite(vbW) && Number.isFinite(vbH) && vbW > 0 && vbH > 0) {
        return { width: vbW, height: vbH };
      }
    }
    return { width: attrW, height: attrH };
  }

  function isNonChartIconSvg(svg: SVGSVGElement): boolean {
    if (svg.hasAttribute('data-chart-svg')) return false;
    if (svg.getAttribute('aria-hidden') === 'true') return true;
    const cls = svg.getAttribute('class') ?? '';
    if (/\blucide\b/.test(cls)) return true;
    if (
      svg.closest(
        'button, [role="button"], [data-chart-export], [data-chart-zoom], [data-chart-data-table], [data-chart-loading], [data-chart-error], [data-chart-empty]',
      )
    ) {
      return true;
    }
    const { width, height } = svgVisualSize(svg);
    if (width > 0 && height > 0 && width <= 32 && height <= 32) {
      return true;
    }
    return false;
  }

  function findChartSvg(root: HTMLElement | null): SVGSVGElement | null {
    if (!root) return null;
    const candidates = Array.from(root.querySelectorAll('svg')).filter((svg) => !isNonChartIconSvg(svg));
    if (candidates.length === 0) return null;
    let best: SVGSVGElement | null = null;
    let bestScore = -1;
    for (const svg of candidates) {
      const { width, height } = svgVisualSize(svg);
      const area = width > 0 && height > 0 ? width * height : 1;
      const priorityBonus = svg.hasAttribute('data-chart-svg') ? 1e9 : svg.getAttribute('role') === 'img' ? 1e5 : 0;
      const score = priorityBonus + area;
      if (score > bestScore) {
        bestScore = score;
        best = svg;
      }
    }
    return best;
  }

  $effect(() => {
    const el = bodyEl;
    const ready = chartState === 'ready' && !tableOpen;
    if (!el || !ready) {
      hasChartSvg = false;
      return;
    }
    const syncSvg = () => {
      hasChartSvg = findChartSvg(el) !== null;
    };
    syncSvg();
    if (typeof MutationObserver === 'undefined') return;
    const observer = new MutationObserver(syncSvg);
    observer.observe(el, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['width', 'height', 'viewBox', 'class', 'aria-hidden', 'data-chart-svg', 'role'],
    });
    return () => observer.disconnect();
  });

  export function exportSvg(): boolean {
    const svg = findChartSvg(bodyEl);
    if (!svg || typeof XMLSerializer === 'undefined') return false;
    const resolved = resolveSvgCssVariables(svg);
    const xml = new XMLSerializer().serializeToString(resolved);
    triggerBlobDownload(new Blob([xml], { type: 'image/svg+xml;charset=utf-8' }), `${exportFilename}.svg`);
    return true;
  }

  export function exportPng(): boolean {
    if (typeof document === 'undefined') return false;
    const bg = resolveOpaqueBg();
    const childCanvas = bodyEl?.querySelector('canvas');
    const svg = findChartSvg(bodyEl);
    if (childCanvas && !svg) {
      const w = Math.max(childCanvas.width || 480, 1);
      const h = Math.max(childCanvas.height || 240, 1);
      const out = document.createElement('canvas');
      out.width = w;
      out.height = h;
      const ctx = out.getContext('2d');
      if (!ctx) return false;
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(childCanvas, 0, 0, w, h);
      out.toBlob?.((pngBlob) => {
        if (pngBlob) triggerBlobDownload(pngBlob, `${exportFilename}.png`);
      }, 'image/png');
      return true;
    }
    if (!bodyEl || typeof XMLSerializer === 'undefined' || typeof Image === 'undefined') {
      return false;
    }
    const rect = (svg ?? bodyEl).getBoundingClientRect();
    const w = Math.max(Math.round(rect.width) || Number(svg?.getAttribute('width')) || 480, 1);
    const h = Math.max(Math.round(rect.height) || Number(svg?.getAttribute('height')) || 240, 1);
    const xml = svg
      ? new XMLSerializer().serializeToString(resolveSvgCssVariables(svg))
      : `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><foreignObject width="100%" height="100%">${bodyEl.innerHTML}</foreignObject></svg>`;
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
          ctx.fillStyle = bg;
          ctx.fillRect(0, 0, w, h);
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

  setContext('svadmin-chart-brush', {
    get range() {
      return brushRange;
    },
    get visibleData() {
      return visibleData;
    },
  });

  const brushStart = $derived(brushRange ? Math.max(0, Math.min(brushRange[0], brushRange[1])) : 0);
  const brushEnd = $derived(
    brushRange ? Math.min(Math.max(0, data.length - 1), Math.max(brushRange[0], brushRange[1])) : Math.max(0, data.length - 1),
  );
</script>

{#snippet mergedActions()}
  <div class="flex flex-wrap items-center gap-1.5">
    {@render actions?.()}
    {#if showExportSvg && chartState === 'ready' && !tableOpen && hasChartSvg}
      <Button type="button" variant="outline" size="sm" data-chart-export="svg" onclick={exportSvg}>
        <Download class="me-1 size-3.5" aria-hidden="true" />
        {componentText(i18n, i18n.locale, 'chart.exportSvg')}
      </Button>
    {/if}
    {#if showExportPng && chartState === 'ready' && !tableOpen}
      <Button type="button" variant="outline" size="sm" data-chart-export="png" onclick={exportPng}>
        <Download class="me-1 size-3.5" aria-hidden="true" />
        PNG
      </Button>
    {/if}
    {#if showExportCsv && data.length > 0 && chartState === 'ready'}
      <Button type="button" variant="outline" size="sm" data-chart-export="csv" onclick={exportCsv}>
        <FileSpreadsheet class="me-1 size-3.5" aria-hidden="true" />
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
        <Table2 class="me-1 size-3.5" aria-hidden="true" />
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
        <table class="w-full text-start text-xs">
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
        <span class="shrink-0">{componentText(i18n, i18n.locale, 'datePicker.presets')}</span>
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
            {componentText(i18n, i18n.locale, 'queryFilter.reset')}
          </Button>
        {/if}
      </div>
    </div>
  {/if}
</AuditSection>
