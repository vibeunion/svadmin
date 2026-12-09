import { resolveCanvasColor } from './chart-decimation.js';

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

/**
 * 替换 SVG 字符串内的 CSS 变量（var(--...)）以确保独立导出的 SVG/PNG 颜色准确。
 */
export function resolveSvgCssVariables(svgMarkup: string, referenceEl?: Element | null): string {
  return svgMarkup.replace(/var\([^)]+\)/g, (expr) => resolveCanvasColor(expr, referenceEl));
}

/**
 * 将 SVG 元素序列化为独立 SVG 文档并在浏览器环境中触发下载。
 */
export function exportChartAsSVG(
  svgElement: SVGSVGElement | null,
  filename = 'chart.svg',
): string {
  if (!svgElement) return '';
  let markup = typeof XMLSerializer !== 'undefined'
    ? new XMLSerializer().serializeToString(svgElement)
    : (svgElement.outerHTML ?? '');
  if (!markup) return '';
  if (!markup.includes('xmlns="http://www.w3.org/2000/svg"')) {
    markup = markup.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  }
  const resolved = resolveSvgCssVariables(markup, svgElement);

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
 * 将图表容器中的 Canvas 与 SVG 合成渲染为 PNG 并在浏览器环境中触发下载。
 */
export async function exportChartAsPNG(
  target: HTMLElement | SVGSVGElement | null,
  filename = 'chart.png',
  backgroundColor = 'var(--card)',
): Promise<string | null> {
  if (!target || typeof document === 'undefined') return null;
  const svgEl =
    typeof SVGSVGElement !== 'undefined' && target instanceof SVGSVGElement
      ? target
      : (target.querySelector('svg') as SVGSVGElement | null);
  const canvasSource =
    typeof SVGSVGElement !== 'undefined' && target instanceof SVGSVGElement
      ? null
      : (target.querySelector('canvas') as HTMLCanvasElement | null);

  const rect = target.getBoundingClientRect?.();
  const width = Math.max(
    1,
    Math.round(rect?.width || Number(svgEl?.getAttribute('width')) || canvasSource?.width || 480),
  );
  const height = Math.max(
    1,
    Math.round(rect?.height || Number(svgEl?.getAttribute('height')) || canvasSource?.height || 260),
  );

  const offscreen = document.createElement('canvas');
  offscreen.width = width;
  offscreen.height = height;
  const ctx = offscreen.getContext?.('2d');
  if (!ctx) return null;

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
    const svgText = resolveSvgCssVariables(
      svgEl.outerHTML.includes('xmlns=')
        ? svgEl.outerHTML
        : svgEl.outerHTML.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"'),
      svgEl,
    );
    const svgDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgText)}`;
    await new Promise<void>((resolve) => {
      const img = new Image();
      img.onload = () => {
        try {
          ctx.drawImage(img, 0, 0, width, height);
        } catch {
          // 忽略画布绘制错误
        }
        resolve();
      };
      img.onerror = () => resolve();
      img.src = svgDataUrl;
      // happy-dom 中 data URL 图像可能不会触发 onload，设置极短兜底避免挂起
      setTimeout(resolve, 60);
    });
  }

  const pngUrl = typeof offscreen.toDataURL === 'function' ? offscreen.toDataURL('image/png') : '';
  if (pngUrl) {
    triggerDownload(pngUrl, filename, false);
    return pngUrl;
  }
  return null;
}
