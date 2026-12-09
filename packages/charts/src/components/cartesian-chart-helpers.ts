import {
  configureDprCanvas,
  getDevicePixelRatio,
  resolveCanvasColor,
} from './chart-decimation.js';

export type LabelRotationOption = 'auto' | number;

/** 计算 X 轴标签旋转角度（`'auto'` 在数据较多或单槽过窄时自动倾斜 `-32deg`）。 */
export function resolveLabelRotationAngle(
  labelRotation: LabelRotationOption | undefined,
  labelCount: number,
  plotWidth: number,
): number {
  if (typeof labelRotation === 'number' && Number.isFinite(labelRotation)) {
    return labelRotation;
  }
  if (labelRotation === 'auto' && labelCount > 0) {
    const slotW = plotWidth / labelCount;
    if (labelCount > 10 || slotW < 44) {
      return -32;
    }
  }
  return 0;
}

/** 从多个系列中提取均值/首系列数组，供缩放滑块迷你预览折线渲染。 */
export function buildZoomPreviewValues(
  seriesList: readonly { data: readonly number[] }[],
): number[] {
  const first = seriesList[0]?.data;
  if (!first || first.length === 0) return [];
  if (seriesList.length === 1) return [...first];
  return first.map((_, idx) => {
    let sum = 0;
    for (const s of seriesList) sum += s.data[idx] ?? 0;
    return sum;
  });
}

export interface StackedAreaLayer {
  name: string;
  displayLabel: string;
  resolvedColor: string;
  rawValues: number[];
  y0Values: number[];
  y1Values: number[];
}

/** 计算普通或百分比堆叠面积图的上下包络序列。 */
export function buildStackedAreaLayers(
  seriesList: ReadonlyArray<{
    name: string;
    displayLabel: string;
    resolvedColor: string;
    data: readonly number[];
  }>,
  pointCount: number,
  percent: boolean,
): StackedAreaLayer[] {
  const totals = Array.from({ length: pointCount }, (_, idx) =>
    Math.max(1e-6, seriesList.reduce((sum, s) => sum + Math.max(0, s.data[idx] ?? 0), 0)),
  );
  const posAcc = Array.from({ length: pointCount }, () => 0);
  const negAcc = Array.from({ length: pointCount }, () => 0);

  return seriesList.map((s) => {
    const y0Values: number[] = [];
    const y1Values: number[] = [];
    const rawValues: number[] = [];
    for (let i = 0; i < pointCount; i += 1) {
      const raw = s.data[i] ?? 0;
      const val = percent ? (Math.max(0, raw) / (totals[i] ?? 1)) * 100 : raw;
      rawValues.push(raw);
      if (val >= 0) {
        const start = posAcc[i] ?? 0;
        const end = start + val;
        posAcc[i] = end;
        y0Values.push(start);
        y1Values.push(end);
      } else {
        const start = negAcc[i] ?? 0;
        const end = start + val;
        negAcc[i] = end;
        y0Values.push(start);
        y1Values.push(end);
      }
    }
    return {
      name: s.name,
      displayLabel: s.displayLabel,
      resolvedColor: s.resolvedColor,
      rawValues,
      y0Values,
      y1Values,
    };
  });
}

export interface CanvasScatterCircle {
  x: number;
  y: number;
  r: number;
  color: string;
  opacity?: number;
}

/** 高密度散点/气泡图 `<canvas>` 快速渲染通道（>2000 点自动启用）。 */
export function renderCanvasScatterCircles(
  canvas: HTMLCanvasElement,
  circles: readonly CanvasScatterCircle[],
  logicalWidth: number,
  logicalHeight: number,
): void {
  const dpr = getDevicePixelRatio();
  const ctx = configureDprCanvas(canvas, logicalWidth, logicalHeight, dpr);
  if (!ctx || circles.length === 0) return;
  for (let i = 0; i < circles.length; i += 1) {
    const c = circles[i];
    if (!c) continue;
    const fill = resolveCanvasColor(c.color, canvas);
    ctx.save();
    ctx.globalAlpha = c.opacity ?? 0.82;
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(c.x, c.y, Math.max(1, c.r), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

/** 计算柱状/折线图键盘导航后的目标索引。 */
export function resolveChartKeyboardNav(
  eventKey: string,
  currentIdx: number | null,
  count: number,
  isRtl: boolean,
  orientation: 'vertical' | 'horizontal' = 'vertical',
): { nextIdx?: number; activate?: boolean } | null {
  if (count <= 0) return null;
  const nextKey = orientation === 'horizontal' ? 'ArrowDown' : (isRtl ? 'ArrowLeft' : 'ArrowRight');
  const prevKey = orientation === 'horizontal' ? 'ArrowUp' : (isRtl ? 'ArrowRight' : 'ArrowLeft');
  if (eventKey === nextKey || (orientation === 'horizontal' && eventKey === 'ArrowRight')) {
    return { nextIdx: currentIdx === null ? 0 : Math.min(count - 1, currentIdx + 1) };
  }
  if (eventKey === prevKey || (orientation === 'horizontal' && eventKey === 'ArrowLeft')) {
    return { nextIdx: currentIdx === null ? count - 1 : Math.max(0, currentIdx - 1) };
  }
  if (eventKey === 'Home') return { nextIdx: 0 };
  if (eventKey === 'End') return { nextIdx: count - 1 };
  if (eventKey === 'Enter' || eventKey === ' ') return { activate: true };
  return null;
}

/** 计算堆叠柱状图某个系列在指定分类下的起止累积值。 */
export function computeStackedBarBounds(
  visibleSeries: ReadonlyArray<{ data: readonly number[] }>,
  catIdx: number,
  sIdx: number,
  percent: boolean,
  categoryTotals: readonly number[],
): { start: number; end: number; raw: number; scaled: number } {
  const raw = visibleSeries[sIdx]?.data[catIdx] ?? 0;
  const scaleVal = (v: number): number => {
    if (!percent) return v;
    const tot = categoryTotals[catIdx] ?? 1;
    return (Math.max(0, v) / tot) * 100;
  };
  const val = scaleVal(raw);
  let offset = 0;
  for (let k = 0; k < sIdx; k += 1) {
    const prev = scaleVal(visibleSeries[k]?.data[catIdx] ?? 0);
    if ((val >= 0 && prev >= 0) || (val < 0 && prev < 0)) offset += prev;
  }
  return { start: offset, end: offset + val, raw, scaled: val };
}

/** 提取柱状图轴域数值集合（兼容堆叠正负分离、标记线及标记区域）。 */
export function collectBarAxisValues(options: {
  percent: boolean;
  isStacked: boolean;
  categoryCount: number;
  visibleSeries: ReadonlyArray<{ data: readonly number[] }>;
  fallbackDataValues: readonly number[];
  markLine: ReadonlyArray<{ axis?: string | undefined; value: number | string }>;
  markArea: ReadonlyArray<{ axis?: string | undefined; start: number | string; end: number | string }>;
}): number[] {
  const { percent, isStacked, categoryCount, visibleSeries, fallbackDataValues, markLine, markArea } = options;
  if (percent) return [0, 100];
  const lineNums = markLine.filter((m) => m.axis !== 'x').map((m) => Number(m.value)).filter(Number.isFinite);
  const areaNums = markArea.filter((m) => m.axis !== 'x').flatMap((m) => [Number(m.start), Number(m.end)]).filter(Number.isFinite);
  if (isStacked && categoryCount > 0) {
    const posTotals = Array.from({ length: categoryCount }, (_, i) =>
      visibleSeries.reduce((sum, s) => sum + Math.max(0, s.data[i] ?? 0), 0),
    );
    const negTotals = Array.from({ length: categoryCount }, (_, i) =>
      visibleSeries.reduce((sum, s) => sum + Math.min(0, s.data[i] ?? 0), 0),
    );
    return [...posTotals, ...negTotals, ...lineNums, ...areaNums];
  }
  return [...visibleSeries.flatMap((s) => s.data), ...fallbackDataValues, ...lineNums, ...areaNums];
}

/** 计算指针位置在横向/纵向柱状图中对应的类目索引。 */
export function pointerToBarCategoryIndex(params: {
  svgEl: SVGSVGElement | null;
  clientX: number;
  clientY: number;
  count: number;
  orientation: 'vertical' | 'horizontal';
  totalWidth: number;
  totalSvgHeight: number;
  padLeft: number;
  slotW: number;
  seriesCount: number;
  hRowHeight: number;
  isRtl: boolean;
}): { idx: number; pointerY: number } | null {
  const { svgEl, clientX, clientY, count, orientation, totalWidth, totalSvgHeight, padLeft, slotW, seriesCount, hRowHeight, isRtl } = params;
  if (!svgEl || count === 0) return null;
  const rect = svgEl.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;
  const pointerY = ((clientY - rect.top) / rect.height) * totalSvgHeight;
  if (orientation === 'horizontal') {
    const slotH = seriesCount * hRowHeight + 12;
    const idx = Math.floor((pointerY - 12) / slotH);
    return { idx: Math.max(0, Math.min(count - 1, idx)), pointerY };
  }
  const svgX = ((clientX - rect.left) / rect.width) * totalWidth;
  const rawIdx = Math.floor((svgX - padLeft) / Math.max(1, slotW));
  const idx = isRtl ? count - 1 - rawIdx : rawIdx;
  return { idx: Math.max(0, Math.min(count - 1, idx)), pointerY };
}
