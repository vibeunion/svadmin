import { resolveCanvasColor } from './chart-decimation.js';
import { buildPdfBytes, buildXlsxBytes } from './chart-binary-export.js';

function triggerDownload(url: string, filename: string, revokeAfter = false): void {
  if (typeof document === 'undefined') return;
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body?.appendChild(anchor);
  anchor.click();
  anchor.remove();
  if (revokeAfter && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number' && !Number.isFinite(value)) return '';
  const text = String(value);
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

/**
 * 将二维图表数据导出为 RFC 4180 CSV 并在浏览器环境中触发下载。
 */
export function exportChartAsCSV(
  columns: readonly string[],
  rows: readonly (readonly (string | number | null | undefined)[])[],
  filename = 'chart-data.csv',
): string {
  const lines: string[] = [];
  if (columns.length > 0) {
    lines.push(columns.map(escapeCsvCell).join(','));
  }
  for (const row of rows) {
    lines.push(row.map(escapeCsvCell).join(','));
  }
  const csv = lines.join('\n');
  if (!csv) return '';

  if (
    typeof document !== 'undefined'
    && typeof Blob !== 'undefined'
    && typeof URL !== 'undefined'
    && typeof URL.createObjectURL === 'function'
  ) {
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    triggerDownload(url, filename, true);
  }
  return csv;
}

function triggerBinaryDownload(bytes: Uint8Array, mime: string, filename: string): void {
  if (
    typeof document !== 'undefined'
    && typeof Blob !== 'undefined'
    && typeof URL !== 'undefined'
    && typeof URL.createObjectURL === 'function'
  ) {
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const blob = new Blob([copy.buffer], { type: mime });
    const url = URL.createObjectURL(blob);
    triggerDownload(url, filename, true);
  }
}

/**
 * 将二维图表数据导出为真实 OOXML `.xlsx` 工作簿并在浏览器环境中触发下载。
 */
export function exportChartAsXLSX(
  columns: readonly string[],
  rows: readonly (readonly (string | number | null | undefined)[])[],
  filename = 'chart-data.xlsx',
  sheetName = 'ChartData',
): Uint8Array {
  const bytes = buildXlsxBytes(columns, rows, sheetName);
  triggerBinaryDownload(
    bytes,
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    filename,
  );
  return bytes;
}

/**
 * 将二维图表数据导出为标准 PDF 1.4 文档并在浏览器环境中触发下载。
 */
export function exportChartAsPDF(
  columns: readonly string[],
  rows: readonly (readonly (string | number | null | undefined)[])[],
  filename = 'chart-data.pdf',
  title = filename,
): Uint8Array {
  const bytes = buildPdfBytes(title, columns, rows);
  triggerBinaryDownload(bytes, 'application/pdf', filename);
  return bytes;
}

/**
 * 替换 SVG 字符串内的 CSS 变量（支持嵌套 `var(--a, var(--b))`）以确保独立导出的 SVG/PNG 颜色准确。
 */
export function resolveSvgCssVariables(svgMarkup: string, referenceEl?: Element | null): string {
  if (!svgMarkup.includes('var(')) return svgMarkup;
  let out = '';
  let idx = 0;
  while (idx < svgMarkup.length) {
    const start = svgMarkup.indexOf('var(', idx);
    if (start === -1) {
      out += svgMarkup.slice(idx);
      break;
    }
    out += svgMarkup.slice(idx, start);
    let depth = 1;
    let cursor = start + 4;
    while (cursor < svgMarkup.length && depth > 0) {
      const ch = svgMarkup[cursor];
      if (ch === '(') depth += 1;
      else if (ch === ')') depth -= 1;
      cursor += 1;
    }
    if (depth !== 0) {
      out += svgMarkup.slice(start);
      break;
    }
    const expr = svgMarkup.slice(start, cursor);
    out += resolveCanvasColor(expr, referenceEl);
    idx = cursor;
  }
  return out;
}

function parseViewBoxSize(svg: SVGSVGElement): { width: number; height: number } {
  const vb = svg.getAttribute('viewBox')?.trim().split(/[\s,]+/);
  if (vb && vb.length === 4) {
    const w = Number.parseFloat(vb[2] ?? '');
    const h = Number.parseFloat(vb[3] ?? '');
    if (Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0) {
      return { width: w, height: h };
    }
  }
  return { width: 0, height: 0 };
}

function measureSvgSize(svg: SVGSVGElement): { width: number; height: number } {
  const rect = typeof svg.getBoundingClientRect === 'function' ? svg.getBoundingClientRect() : null;
  if (rect && rect.width > 0 && rect.height > 0) {
    return { width: rect.width, height: rect.height };
  }
  const attrW = Number.parseFloat(svg.getAttribute('width') ?? '');
  const attrH = Number.parseFloat(svg.getAttribute('height') ?? '');
  if (Number.isFinite(attrW) && Number.isFinite(attrH) && attrW > 0 && attrH > 0) {
    return { width: attrW, height: attrH };
  }
  return parseViewBoxSize(svg);
}

/**
 * 在容器内定位真正的图表 `<svg>` 元素，自动跳过工具栏图标等小尺寸装饰 SVG。
 */
export function findChartSvg(target: HTMLElement | SVGSVGElement | null): SVGSVGElement | null {
  if (!target) return null;
  if (typeof SVGSVGElement !== 'undefined' && target instanceof SVGSVGElement) {
    return target;
  }
  const svgs = Array.from(target.querySelectorAll('svg'));
  let best: SVGSVGElement | null = null;
  let bestScore = -1;
  for (const svg of svgs) {
    if (!svg.hasAttribute('data-chart-svg')) {
      if (svg.getAttribute('aria-hidden') === 'true') continue;
      if (/\blucide\b/.test(svg.getAttribute('class') ?? '')) continue;
      if (svg.closest('[data-chart-export-toolbar], [data-chart-legend] button, [data-chart-zoom-controls]')) continue;
      const { width, height } = measureSvgSize(svg);
      if (width > 0 && height > 0 && width <= 32 && height <= 32) continue;
    }
    const { width, height } = measureSvgSize(svg);
    const area = width > 0 && height > 0 ? width * height : 1;
    const bonus = svg.hasAttribute('data-chart-svg') ? 1e9 : svg.getAttribute('role') === 'img' ? 1e5 : 0;
    const score = bonus + area;
    if (score > bestScore) {
      bestScore = score;
      best = svg;
    }
  }
  return best;
}

/**
 * 将 SVG 元素或 SVG 字符串序列化为独立 SVG 文档并在浏览器环境中触发下载。
 */
export function exportChartAsSVG(
  svgElement: SVGSVGElement | string | null,
  filename = 'chart.svg',
): string {
  if (!svgElement) return '';
  let markup = typeof svgElement === 'string'
    ? svgElement
    : typeof XMLSerializer !== 'undefined'
      ? new XMLSerializer().serializeToString(svgElement)
      : (svgElement.outerHTML ?? '');
  if (!markup) return '';
  if (!markup.includes('xmlns="http://www.w3.org/2000/svg"')) {
    markup = markup.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  const refEl = typeof svgElement === 'string' ? null : svgElement;
  const resolved = resolveSvgCssVariables(markup, refEl);

  if (
    typeof document !== 'undefined'
    && typeof Blob !== 'undefined'
    && typeof URL !== 'undefined'
    && typeof URL.createObjectURL === 'function'
  ) {
    const blob = new Blob([resolved], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    triggerDownload(url, filename, true);
  }
  return resolved;
}

/**
 * 将图表容器中的 Canvas 与 SVG 合成渲染为高分屏 PNG 并在浏览器环境中触发下载。
 */
export async function exportChartAsPNG(
  target: HTMLElement | SVGSVGElement | null,
  filename = 'chart.png',
  backgroundColor = 'var(--card)',
): Promise<string | null> {
  if (!target || typeof document === 'undefined') return null;
  const svgEl = findChartSvg(target);
  const canvasSource =
    typeof SVGSVGElement !== 'undefined' && target instanceof SVGSVGElement
      ? null
      : (target.querySelector('canvas') as HTMLCanvasElement | null);

  if (!svgEl && !canvasSource) return null;

  const rect = target.getBoundingClientRect?.();
  const svgSize = svgEl ? measureSvgSize(svgEl) : { width: 0, height: 0 };
  const width = Math.max(
    1,
    Math.round(rect?.width || svgSize.width || canvasSource?.width || 480),
  );
  const height = Math.max(
    1,
    Math.round(rect?.height || svgSize.height || canvasSource?.height || 260),
  );

  const dpr = 2;
  const offscreen = document.createElement('canvas');
  offscreen.width = width * dpr;
  offscreen.height = height * dpr;
  const ctx = offscreen.getContext?.('2d');
  if (!ctx) return null;

  if (typeof ctx.scale === 'function') {
    ctx.scale(dpr, dpr);
  }
  ctx.fillStyle = resolveCanvasColor(backgroundColor, target, 'rgb(255, 255, 255)');
  ctx.fillRect(0, 0, width, height);

  if (canvasSource) {
    try {
      ctx.drawImage(canvasSource, 0, 0, width, height);
    } catch {
      // 忽略测试桩环境未实现的 drawImage
    }
  }

  if (svgEl && typeof Image !== 'undefined') {
    let rawSvg = typeof XMLSerializer !== 'undefined'
      ? new XMLSerializer().serializeToString(svgEl)
      : (svgEl.outerHTML ?? '');
    if (!rawSvg.includes('xmlns="http://www.w3.org/2000/svg"')) {
      rawSvg = rawSvg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
    }
    const svgText = resolveSvgCssVariables(rawSvg, svgEl);
    const svgDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgText)}`;
    const isHappyDom = typeof navigator !== 'undefined' && /HappyDOM/i.test(navigator.userAgent ?? '');
    const timeoutMs = isHappyDom ? 60 : 2000;
    await new Promise<void>((resolve) => {
      let settled = false;
      const img = new Image();
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        resolve();
      }, timeoutMs);
      const done = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve();
      };
      img.onload = () => {
        try {
          ctx.drawImage(img, 0, 0, width, height);
        } catch {
          // 忽略画布绘制错误
        }
        done();
      };
      img.onerror = done;
      img.src = svgDataUrl;
    });
  }

  const pngUrl = typeof offscreen.toDataURL === 'function' ? offscreen.toDataURL('image/png') : '';
  if (pngUrl) {
    triggerDownload(pngUrl, filename, false);
    return pngUrl;
  }
  return null;
}
