<script lang="ts">
  import { setContext, untrack } from 'svelte';
  import type { Snippet } from 'svelte';
  import { Download, FileSpreadsheet, Table2 } from '@lucide/svelte';
  import { downloadData } from '@svadmin/core';
  import { translateForLocale, useTranslation } from '@svadmin/core/i18n';
  import { cn } from '../../utils.js';
  import { Button } from '../ui/button/index.js';
  import { hasComponentConfig, useComponentConfig } from '../component-config.js';
  import { componentText, resolveComponentLocale } from '../component-messages.js';
  import AuditSection from './AuditSection.svelte';
  import type { AuditDataState } from './audit-state.js';

  interface ChartColumn {
    key: string;
    label?: string;
  }

  interface ChartConfigEntry {
    label?: string | undefined;
    color?: string | undefined;
    theme?: { light: string; dark: string } | undefined;
  }

  type ChartConfigMap = Record<string, ChartConfigEntry>;

  interface Props {
    id?: string | undefined;
    title: string;
    description?: string;
    config?: ChartConfigMap | undefined;
    actions?: Snippet;
    children?: Snippet;
    class?: string;
    state?: AuditDataState;
    message?: string | undefined;
    retry?: (() => void) | undefined;
    data?: Record<string, unknown>[];
    columns?: ChartColumn[];
    exportFilename?: string;
    showExport?: boolean | undefined;
    showExportSvg?: boolean | undefined;
    showExportPng?: boolean | undefined;
    showExportCsv?: boolean | undefined;
    showExportXlsx?: boolean | undefined;
    showExportPdf?: boolean | undefined;
    showDataTable?: boolean;
    showBrush?: boolean;
    brushRange?: [number, number] | null;
    onBrushChange?: ((range: [number, number] | null) => void) | undefined;
    dir?: 'ltr' | 'rtl' | 'auto' | undefined;
    theme?: 'light' | 'dark' | undefined;
  }

  let {
    id,
    title,
    description,
    config,
    actions,
    children,
    class: className = '',
    state: chartState = 'ready',
    message,
    retry,
    data = [],
    columns,
    exportFilename = 'chart-export',
    showExport,
    showExportSvg,
    showExportPng,
    showExportCsv,
    showExportXlsx,
    showExportPdf,
    showDataTable = true,
    showBrush = true,
    brushRange = $bindable<[number, number] | null>(null),
    onBrushChange,
    dir,
    theme,
  }: Props = $props();

  const uid = $props.id();
  const i18n = useTranslation();
  const componentConfig = useComponentConfig();
  const configProvided = hasComponentConfig();
  const activeLocale = $derived(resolveComponentLocale({
    configLocale: configProvided ? componentConfig.locale : undefined,
    i18nLocale: i18n.locale,
  }));
  const resolvedShowExportSvg = $derived(
    showExportSvg !== undefined ? showExportSvg : (showExport !== undefined ? showExport : true),
  );
  const resolvedShowExportPng = $derived(
    showExportPng !== undefined ? showExportPng : (showExport === true),
  );
  const resolvedShowExportCsv = $derived(
    showExportCsv !== undefined ? showExportCsv : (showExport !== undefined ? showExport : true),
  );
  const resolvedShowExportXlsx = $derived(
    showExportXlsx !== undefined ? showExportXlsx : (showExport === true),
  );
  const resolvedShowExportPdf = $derived(
    showExportPdf !== undefined ? showExportPdf : (showExport === true),
  );
  let bodyEl = $state<HTMLElement | null>(null);
  let tableOpen = $state(false);
  let hasChartSvg = $state(false);
  let exportFeedback = $state<string | null>(null);
  let size = $state<{ width: number; height: number }>({ width: 0, height: 0 });
  let innerSliderCount = $state(0);

  function sanitizeChartCssKey(key: string): string {
    const sanitized = key.replace(/[^a-zA-Z0-9_-]/g, '-').replace(/^-+|-+$/g, '');
    return sanitized || 'series';
  }

  function sanitizeCssValue(value: string): string {
    return value.replace(/[<>;"'\\{}]/g, '').trim();
  }

  const chartId = $derived(sanitizeChartCssKey(id ?? `svadmin-chart-${uid}`));

  const chartInlineVars = $derived.by(() => {
    if (!config) return '';
    const declarations: string[] = [];
    for (const [key, entry] of Object.entries(config)) {
      if (!entry) continue;
      const color = theme === 'dark' ? (entry.theme?.dark ?? entry.color) : (entry.theme?.light ?? entry.color);
      if (!color) continue;
      declarations.push(`--color-${sanitizeChartCssKey(key)}:${sanitizeCssValue(color)}`);
    }
    return declarations.join(';');
  });

  const chartThemeCss = $derived.by(() => {
    if (!config || theme) return '';
    const darkVars: string[] = [];
    for (const [key, entry] of Object.entries(config)) {
      if (!entry?.theme?.dark) continue;
      darkVars.push(`--color-${sanitizeChartCssKey(key)}: ${sanitizeCssValue(entry.theme.dark)};`);
    }
    if (darkVars.length === 0) return '';
    return `.dark [data-chart="${chartId}"], [data-theme="dark"] [data-chart="${chartId}"], [data-chart="${chartId}"][data-chart-theme="dark"] { ${darkVars.join(' ')} }`;
  });

  const resolvedColumns = $derived.by<ChartColumn[]>(() => {
    if (columns && columns.length > 0) return columns;
    const first = data[0];
    if (!first) return [];
    return Object.keys(first).map((key) => ({ key, label: config?.[key]?.label ?? key }));
  });

  function clampRange(range: readonly [number, number]): [number, number] {
    if (data.length === 0) return [Math.trunc(range[0]) || 0, Math.trunc(range[1]) || 0];
    const maxIdx = data.length - 1;
    const a = Number.isFinite(range[0]) ? Math.trunc(range[0]) : 0;
    const b = Number.isFinite(range[1]) ? Math.trunc(range[1]) : maxIdx;
    const lo = Math.max(0, Math.min(maxIdx, Math.min(a, b)));
    const hi = Math.max(lo, Math.min(maxIdx, Math.max(a, b)));
    return [lo, hi];
  }

  const visibleData = $derived.by(() => {
    if (!brushRange || data.length === 0) return data;
    const [lo, hi] = clampRange(brushRange);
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

  function replaceCssVars(
    value: string,
    getVarValue: (name: string) => string,
    depth = 0,
  ): string {
    if (depth > 5 || !value.includes('var(')) return value;
    let out = '';
    let idx = 0;
    while (idx < value.length) {
      const start = value.indexOf('var(', idx);
      if (start === -1) {
        out += value.slice(idx);
        break;
      }
      out += value.slice(idx, start);
      let parenDepth = 1;
      let cursor = start + 4;
      let commaPos = -1;
      while (cursor < value.length && parenDepth > 0) {
        const ch = value[cursor];
        if (ch === '(') parenDepth += 1;
        else if (ch === ')') parenDepth -= 1;
        else if (ch === ',' && parenDepth === 1 && commaPos === -1) commaPos = cursor;
        cursor += 1;
      }
      if (parenDepth !== 0) {
        out += value.slice(start);
        break;
      }
      const varName = (commaPos === -1 ? value.slice(start + 4, cursor - 1) : value.slice(start + 4, commaPos)).trim();
      const fallback = commaPos === -1 ? '' : value.slice(commaPos + 1, cursor - 1).trim();
      const resolved = varName.startsWith('--') ? getVarValue(varName) : '';
      if (resolved) {
        out += replaceCssVars(resolved, getVarValue, depth + 1);
      } else if (fallback) {
        out += replaceCssVars(fallback, getVarValue, depth + 1);
      } else {
        out += 'currentColor';
      }
      idx = cursor;
    }
    return out;
  }

  function resolveSvgCssVariables(svg: SVGSVGElement): SVGSVGElement {
    const clone = svg.cloneNode(true) as SVGSVGElement;
    if (!clone.getAttribute('xmlns')) {
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    }
    const { width: visW, height: visH } = svgVisualSize(svg);
    if (!clone.getAttribute('width') && visW > 0) clone.setAttribute('width', String(Math.round(visW)));
    if (!clone.getAttribute('height') && visH > 0) clone.setAttribute('height', String(Math.round(visH)));

    if (typeof getComputedStyle === 'undefined') return clone;
    const rootComputed = getComputedStyle(svg);
    const docComputed = typeof document !== 'undefined' ? getComputedStyle(document.documentElement) : null;
    if (!clone.getAttribute('color') && rootComputed.color) {
      clone.setAttribute('color', rootComputed.color);
    }

    const attrs = ['fill', 'stroke', 'color', 'stop-color', 'font-family', 'font-size', 'font-weight', 'style'];
    const walkPair = (srcEl: Element, dstEl: Element) => {
      const elStyle = getComputedStyle(srcEl);
      const getVarValue = (name: string) =>
        elStyle.getPropertyValue(name).trim()
        || rootComputed.getPropertyValue(name).trim()
        || docComputed?.getPropertyValue(name).trim()
        || '';

      for (const attr of attrs) {
        const raw = dstEl.getAttribute(attr);
        if (raw && raw.includes('var(')) {
          dstEl.setAttribute(attr, replaceCssVars(raw, getVarValue));
        }
      }
      if (srcEl.tagName === 'text' && !dstEl.getAttribute('font-family') && elStyle.fontFamily) {
        dstEl.setAttribute('font-family', elStyle.fontFamily);
      }
      const count = Math.min(srcEl.children.length, dstEl.children.length);
      for (let i = 0; i < count; i += 1) {
        const sChild = srcEl.children[i];
        const dChild = dstEl.children[i];
        if (sChild && dChild) walkPair(sChild, dChild);
      }
    };
    walkPair(svg, clone);
    return clone;
  }

  function resolveOpaqueBg(): string {
    if (typeof getComputedStyle === 'undefined' || !bodyEl) return 'Canvas';
    const rootStyle = getComputedStyle(bodyEl);
    const bodyBg = rootStyle.backgroundColor;
    if (bodyBg && !/^transparent$/i.test(bodyBg) && !/,\s*0\s*\)$/i.test(bodyBg)) return bodyBg;
    const cardVar = rootStyle.getPropertyValue('--card').trim() || getComputedStyle(document.documentElement).getPropertyValue('--background').trim();
    return cardVar || 'Canvas';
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
        'button, [role="button"], [data-chart-export], [data-chart-export-toolbar], [data-chart-zoom], [data-chart-data-table], [data-chart-loading], [data-chart-error], [data-chart-empty]',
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
    if (chartState !== 'ready' || tableOpen) return false;
    const svg = findChartSvg(bodyEl);
    if (!svg || typeof XMLSerializer === 'undefined') return false;
    const resolved = resolveSvgCssVariables(svg);
    const xml = new XMLSerializer().serializeToString(resolved);
    triggerBlobDownload(new Blob([xml], { type: 'image/svg+xml;charset=utf-8' }), `${exportFilename}.svg`);
    return true;
  }

  function serializeBodyAsXhtml(root: HTMLElement): string {
    const xhtml = document.createElementNS('http://www.w3.org/1999/xhtml', 'div');
    xhtml.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
    for (const child of root.childNodes) {
      xhtml.appendChild(child.cloneNode(true));
    }
    return new XMLSerializer().serializeToString(xhtml);
  }

  export function exportPng(): boolean {
    if (typeof document === 'undefined' || chartState !== 'ready' || tableOpen || !bodyEl) return false;
    exportFeedback = null;
    const taintFallbackText = activeLocale.toLowerCase().startsWith('zh')
      ? 'PNG 导出失败：画布包含受限内容或浏览器安全限制'
      : 'PNG export failed due to canvas security restrictions';
    const bg = resolveOpaqueBg();
    const childCanvas = bodyEl.querySelector('canvas');
    const svg = findChartSvg(bodyEl);
    if (childCanvas && !svg) {
      const w = Math.max(childCanvas.width || 480, 1);
      const h = Math.max(childCanvas.height || 240, 1);
      const out = document.createElement('canvas');
      out.width = w;
      out.height = h;
      const ctx = out.getContext('2d');
      if (!ctx) return false;
      try {
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(childCanvas, 0, 0, w, h);
        out.toBlob?.((pngBlob) => {
          if (pngBlob) {
            triggerBlobDownload(pngBlob, `${exportFilename}.png`);
          } else {
            exportFeedback = taintFallbackText;
          }
        }, 'image/png');
        return true;
      } catch {
        exportFeedback = taintFallbackText;
        return false;
      }
    }
    if (typeof XMLSerializer === 'undefined' || typeof Image === 'undefined') {
      return false;
    }
    const vis = svg ? svgVisualSize(svg) : { width: 0, height: 0 };
    const rect = (svg ?? bodyEl).getBoundingClientRect();
    const w = Math.max(Math.round(rect.width || vis.width) || 480, 1);
    const h = Math.max(Math.round(rect.height || vis.height) || 240, 1);
    const xml = svg
      ? new XMLSerializer().serializeToString(resolveSvgCssVariables(svg))
      : `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><foreignObject width="100%" height="100%">${serializeBodyAsXhtml(bodyEl)}</foreignObject></svg>`;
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
          if (childCanvas) {
            ctx.drawImage(childCanvas, 0, 0, w, h);
          }
          ctx.drawImage(img, 0, 0, w, h);
          canvas.toBlob((pngBlob) => {
            if (pngBlob) {
              triggerBlobDownload(pngBlob, `${exportFilename}.png`);
            } else {
              exportFeedback = taintFallbackText;
            }
          }, 'image/png');
        } else {
          exportFeedback = taintFallbackText;
        }
      } catch {
        exportFeedback = taintFallbackText;
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      exportFeedback = taintFallbackText;
      URL.revokeObjectURL(url);
    };
    img.src = url;
    return true;
  }

  export function exportCsv(): boolean {
    if (chartState !== 'ready' || resolvedColumns.length === 0 || visibleData.length === 0) return false;
    const escapeCell = (val: unknown) => {
      const text = val == null ? '' : String(val);
      return `"${text.replace(/"/g, '""')}"`;
    };
    const header = resolvedColumns.map((col) => escapeCell(col.label ?? col.key)).join(',');
    const rows = visibleData.map((row) => resolvedColumns.map((col) => escapeCell(row[col.key])).join(','));
    triggerBlobDownload(new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8' }), `${exportFilename}.csv`);
    return true;
  }

  function buildExportRecords(): Record<string, unknown>[] {
    return visibleData.map((row) => {
      const record: Record<string, unknown> = {};
      for (const col of resolvedColumns) {
        record[col.label ?? col.key] = row[col.key];
      }
      return record;
    });
  }

  export function exportXlsx(): boolean {
    if (chartState !== 'ready' || resolvedColumns.length === 0 || visibleData.length === 0) return false;
    downloadData(buildExportRecords(), exportFilename, 'xlsx');
    return true;
  }

  export function exportPdf(): boolean {
    if (chartState !== 'ready' || resolvedColumns.length === 0 || visibleData.length === 0) return false;
    downloadData(buildExportRecords(), exportFilename, 'pdf');
    return true;
  }

  export function updateBrushRange(next: [number, number] | null): void {
    const normalized = next ? clampRange(next) : null;
    brushRange = normalized;
    onBrushChange?.(normalized);
  }

  function registerInnerSlider(): () => void {
    untrack(() => {
      innerSliderCount += 1;
    });
    let active = true;
    return () => {
      if (!active) return;
      active = false;
      unregisterInnerSlider();
    };
  }

  function unregisterInnerSlider(): void {
    untrack(() => {
      innerSliderCount = Math.max(0, innerSliderCount - 1);
    });
  }

  setContext(Symbol.for('svadmin-chart-config'), {
    get current() {
      return config ?? {};
    },
  });

  setContext('svadmin-chart-brush', {
    get range() {
      return brushRange;
    },
    get visibleData() {
      return visibleData;
    },
    onBrushChange: updateBrushRange,
    registerInnerSlider,
    unregisterInnerSlider,
  });

  const brushStart = $derived(brushRange ? clampRange(brushRange)[0] : 0);
  const brushEnd = $derived(
    brushRange ? clampRange(brushRange)[1] : Math.max(0, data.length - 1),
  );
  const brushRangeLabel = $derived.by(() => {
    const overridden = componentConfig.localeMessages?.['chart.rangeBrush'];
    if (overridden !== undefined) return overridden;
    const normalizedTarget = activeLocale.trim().toLowerCase();
    const normalizedCurrent = i18n.locale?.trim().toLowerCase();
    const useDirect = !normalizedTarget || !normalizedCurrent || normalizedTarget === normalizedCurrent;
    const translated = useDirect ? i18n.t('chart.rangeBrush') : translateForLocale(activeLocale, 'chart.rangeBrush');
    if (translated && translated !== 'chart.rangeBrush') return translated;
    return normalizedTarget.startsWith('zh') ? '区间刷选' : 'Range';
  });
</script>

{#snippet mergedActions()}
  <div class="flex flex-wrap items-center gap-1.5">
    {@render actions?.()}
    {#if resolvedShowExportSvg && chartState === 'ready' && !tableOpen && hasChartSvg}
      <Button type="button" variant="outline" size="sm" data-chart-export="svg" onclick={exportSvg}>
        <Download class="me-1 size-3.5" aria-hidden="true" />
        {componentText(i18n, activeLocale, 'chart.exportSvg', componentConfig.localeMessages)}
      </Button>
    {/if}
    {#if resolvedShowExportPng && chartState === 'ready' && !tableOpen}
      <Button type="button" variant="outline" size="sm" data-chart-export="png" onclick={exportPng}>
        <Download class="me-1 size-3.5" aria-hidden="true" />
        PNG
      </Button>
    {/if}
    {#if resolvedShowExportCsv && data.length > 0 && chartState === 'ready'}
      <Button type="button" variant="outline" size="sm" data-chart-export="csv" onclick={exportCsv}>
        <FileSpreadsheet class="me-1 size-3.5" aria-hidden="true" />
        {componentText(i18n, activeLocale, 'chart.exportCsv', componentConfig.localeMessages)}
      </Button>
    {/if}
    {#if resolvedShowExportXlsx && data.length > 0 && chartState === 'ready'}
      <Button type="button" variant="outline" size="sm" data-chart-export="xlsx" onclick={exportXlsx}>
        <FileSpreadsheet class="me-1 size-3.5" aria-hidden="true" />
        {componentText(i18n, activeLocale, 'chart.exportXlsx', componentConfig.localeMessages)}
      </Button>
    {/if}
    {#if resolvedShowExportPdf && data.length > 0 && chartState === 'ready'}
      <Button type="button" variant="outline" size="sm" data-chart-export="pdf" onclick={exportPdf}>
        <Download class="me-1 size-3.5" aria-hidden="true" />
        {componentText(i18n, activeLocale, 'chart.exportPdf', componentConfig.localeMessages)}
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
        {componentText(i18n, activeLocale, 'chart.viewData', componentConfig.localeMessages)}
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
    class="svadmin-chart-container__body min-w-0 p-4"
    {dir}
    data-chart={chartId}
    data-chart-theme={theme}
    data-chart-dir={dir}
    data-chart-width={size.width}
    data-chart-height={size.height}
    data-inner-slider-count={innerSliderCount}
    aria-busy={chartState === 'loading' ? 'true' : undefined}
    style={`--svadmin-chart-width:${size.width}px;--svadmin-chart-height:${size.height}px${chartInlineVars ? `;${chartInlineVars}` : ''}`}
  >
    {#if chartThemeCss}
      <svelte:element this={'style'}>{chartThemeCss}</svelte:element>
    {/if}
    {#if tableOpen && resolvedColumns.length > 0}
      <div class="overflow-x-auto rounded-md border border-border" data-chart-data-table>
        <table class="w-full text-start text-xs" aria-label={title}>
          <caption class="sr-only">{title}</caption>
          <thead class="bg-muted/40 text-muted-foreground">
            <tr>
              {#each resolvedColumns as col (col.key)}
                <th scope="col" class="px-3 py-2 font-medium">{col.label ?? col.key}</th>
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
    {#if exportFeedback}
      <div role="status" aria-live="polite" data-chart-export-status class="mt-2 rounded-sm border border-warning/40 bg-warning/10 px-2.5 py-1.5 text-xs text-warning-foreground">
        {exportFeedback}
      </div>
    {/if}
  </div>
  {#if showBrush && innerSliderCount === 0 && data.length > 1 && chartState === 'ready' && !tableOpen}
    <div
      class="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2 text-xs text-muted-foreground"
      {dir}
      data-chart-brush
    >
      <div class="flex flex-1 items-center gap-2 min-w-44">
        <span class="shrink-0">{brushRangeLabel}</span>
        <input
          type="range"
          min="0"
          max={data.length - 1}
          value={brushStart}
          aria-label={componentText(i18n, i18n.locale, 'datePicker.startDate')}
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
          aria-label={componentText(i18n, i18n.locale, 'datePicker.endDate')}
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
