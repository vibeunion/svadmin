import type { EChartsCoreOption, EChartsType } from 'echarts/core';

export interface ReinitPreservedState {
  legendSelected?: Record<string, boolean> | undefined;
  dataZoom?: Array<Record<string, unknown>> | undefined;
  brush?: Array<Record<string, unknown>> | undefined;
  brushAreas?: unknown[] | undefined;
  visualMap?: Array<Record<string, unknown>> | undefined;
  geo?: Array<Record<string, unknown>> | undefined;
}

function mirrorXAxisEntry(axis: unknown): unknown {
  if (!axis || typeof axis !== 'object') return axis;
  const rec = axis as Record<string, unknown>;
  return { ...rec, inverse: !(rec['inverse'] === true) };
}

function mirrorYAxisEntry(axis: unknown): unknown {
  if (!axis || typeof axis !== 'object') return axis;
  const rec = axis as Record<string, unknown>;
  const pos = rec['position'];
  const nextPos = pos === 'right' ? 'left' : 'right';
  return { ...rec, position: nextPos };
}

/** RTL 模式下镜像 ECharts 坐标轴方向（`xAxis.inverse` 与 `yAxis.position`）。 */
export function applyRtlToEChartsOption(
  option: EChartsCoreOption,
  isRtl: boolean,
): EChartsCoreOption {
  if (!isRtl || !option || typeof option !== 'object') return option;
  const rec = option as Record<string, unknown>;
  const next: Record<string, unknown> = { ...rec };
  if (rec['xAxis'] !== undefined) {
    next['xAxis'] = Array.isArray(rec['xAxis'])
      ? rec['xAxis'].map(mirrorXAxisEntry)
      : mirrorXAxisEntry(rec['xAxis']);
  }
  if (rec['yAxis'] !== undefined) {
    next['yAxis'] = Array.isArray(rec['yAxis'])
      ? rec['yAxis'].map(mirrorYAxisEntry)
      : mirrorYAxisEntry(rec['yAxis']);
  }
  return next as EChartsCoreOption;
}

function asArrayOfRecords(raw: unknown): Array<Record<string, unknown>> {
  if (Array.isArray(raw)) {
    return raw.filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'));
  }
  if (raw && typeof raw === 'object') {
    return [raw as Record<string, unknown>];
  }
  return [];
}

function mergeArrayOrObject(
  baseVal: unknown,
  preservedItems: Array<Record<string, unknown>>,
): unknown {
  if (Array.isArray(baseVal)) {
    return baseVal.map((item, idx) =>
      item && typeof item === 'object'
        ? { ...(item as Record<string, unknown>), ...(preservedItems[idx] ?? {}) }
        : item,
    );
  }
  if (baseVal && typeof baseVal === 'object') {
    return {
      ...(baseVal as Record<string, unknown>),
      ...(preservedItems[0] ?? {}),
    };
  }
  return baseVal;
}

/** 在 ECharts 实例重建前捕获交互状态（legend、dataZoom、brush、visualMap、geo）。 */
export function captureReinitState(
  chart: EChartsType,
  trackedLegendSelected: Record<string, boolean> | null,
  trackedDataZoom: Array<Record<string, unknown>> | null,
  trackedBrushAreas: unknown[] | null,
): ReinitPreservedState | null {
  const maybeGetOption = (chart as unknown as { getOption?: () => Record<string, unknown> }).getOption;
  let legendSelected = trackedLegendSelected ?? undefined;
  let dataZoom = trackedDataZoom ?? undefined;
  let brush: Array<Record<string, unknown>> | undefined;
  const brushAreas = trackedBrushAreas && trackedBrushAreas.length > 0 ? [...trackedBrushAreas] : undefined;
  let visualMap: Array<Record<string, unknown>> | undefined;
  let geo: Array<Record<string, unknown>> | undefined;

  if (typeof maybeGetOption === 'function') {
    const current = maybeGetOption.call(chart);
    const rawLegend = Array.isArray(current?.['legend']) ? current['legend'][0] : current?.['legend'];
    if (rawLegend && typeof rawLegend === 'object' && 'selected' in rawLegend) {
      const sel = (rawLegend as { selected?: Record<string, boolean> }).selected;
      if (sel && typeof sel === 'object') legendSelected = { ...sel };
    }
    const rawZoom = asArrayOfRecords(current?.['dataZoom']);
    if (rawZoom.length > 0) {
      dataZoom = rawZoom.map((rec) => ({
        ...(rec['start'] !== undefined ? { start: rec['start'] } : {}),
        ...(rec['end'] !== undefined ? { end: rec['end'] } : {}),
        ...(rec['startValue'] !== undefined ? { startValue: rec['startValue'] } : {}),
        ...(rec['endValue'] !== undefined ? { endValue: rec['endValue'] } : {}),
      }));
    }
    const rawBrush = asArrayOfRecords(current?.['brush']);
    if (rawBrush.length > 0) {
      brush = rawBrush.map((rec) => ({
        ...(rec['brushType'] !== undefined ? { brushType: rec['brushType'] } : {}),
        ...(rec['brushMode'] !== undefined ? { brushMode: rec['brushMode'] } : {}),
        ...(rec['areas'] !== undefined ? { areas: rec['areas'] } : {}),
      }));
    }
    const rawVisualMap = asArrayOfRecords(current?.['visualMap']);
    if (rawVisualMap.length > 0) {
      visualMap = rawVisualMap.map((rec) => ({
        ...(rec['range'] !== undefined ? { range: rec['range'] } : {}),
        ...(rec['selected'] !== undefined ? { selected: rec['selected'] } : {}),
      }));
    }
    const rawGeo = asArrayOfRecords(current?.['geo']);
    if (rawGeo.length > 0) {
      geo = rawGeo.map((rec) => ({
        ...(rec['center'] !== undefined ? { center: rec['center'] } : {}),
        ...(rec['zoom'] !== undefined ? { zoom: rec['zoom'] } : {}),
      }));
    }
  }

  if (legendSelected || dataZoom || brush || brushAreas || visualMap || geo) {
    return { legendSelected, dataZoom, brush, brushAreas, visualMap, geo };
  }
  return null;
}

/** 将重建前捕获的交互状态合并回新的 ECharts option。 */
export function mergePreservedReinitState(
  baseOption: EChartsCoreOption,
  preserved: ReinitPreservedState | null,
): EChartsCoreOption {
  if (!preserved) return baseOption;
  const next: Record<string, unknown> = { ...(baseOption as Record<string, unknown>) };

  if (preserved.legendSelected) {
    const baseLegend = next['legend'];
    if (Array.isArray(baseLegend)) {
      next['legend'] = baseLegend.map((item, idx) =>
        idx === 0 && item && typeof item === 'object'
          ? { ...(item as Record<string, unknown>), selected: preserved.legendSelected }
          : item,
      );
    } else if (baseLegend && typeof baseLegend === 'object') {
      next['legend'] = { ...(baseLegend as Record<string, unknown>), selected: preserved.legendSelected };
    } else {
      next['legend'] = { selected: preserved.legendSelected };
    }
  }
  if (preserved.dataZoom && preserved.dataZoom.length > 0 && next['dataZoom'] !== undefined) {
    next['dataZoom'] = mergeArrayOrObject(next['dataZoom'], preserved.dataZoom);
  }
  if (preserved.brush && preserved.brush.length > 0 && next['brush'] !== undefined) {
    next['brush'] = mergeArrayOrObject(next['brush'], preserved.brush);
  }
  if (preserved.visualMap && preserved.visualMap.length > 0 && next['visualMap'] !== undefined) {
    next['visualMap'] = mergeArrayOrObject(next['visualMap'], preserved.visualMap);
  }
  if (preserved.geo && preserved.geo.length > 0 && next['geo'] !== undefined) {
    next['geo'] = mergeArrayOrObject(next['geo'], preserved.geo);
  }
  return next as EChartsCoreOption;
}

export interface SsrSvgNode {
  tag: string;
  attrs: Record<string, string>;
  text: string;
  children: SsrSvgNode[];
}

const SAFE_SVG_TAGS = new Set([
  'svg', 'g', 'rect', 'path', 'circle', 'ellipse', 'line', 'polyline',
  'polygon', 'text', 'tspan', 'defs', 'clipPath', 'linearGradient',
  'radialGradient', 'stop', 'use', 'title',
]);

function decodeXmlEntities(raw: string): string {
  return raw
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

function parseSvgAttrs(raw: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrRe = /([a-zA-Z_:][\w:.-]*)\s*=\s*"([^"]*)"/g;
  let match: RegExpExecArray | null;
  while ((match = attrRe.exec(raw)) !== null) {
    const name = match[1];
    const value = match[2] ?? '';
    if (!name || name.toLowerCase().startsWith('on')) continue;
    if (/javascript:/i.test(value)) continue;
    attrs[name] = decodeXmlEntities(value);
  }
  return attrs;
}

/** 将服务端 ECharts 生成的 SVG 字符串解析为安全的声明式节点树（避免 {@html}）。 */
export function parseSsrSvgTree(svgMarkup: string): SsrSvgNode | null {
  if (!svgMarkup || !svgMarkup.includes('<svg')) return null;
  const tokenRe = /<(\/?)([a-zA-Z][\w:-]*)([^>]*?)(\/?)>|([^<]+)/g;
  const stack: SsrSvgNode[] = [];
  let root: SsrSvgNode | null = null;
  let m: RegExpExecArray | null;

  while ((m = tokenRe.exec(svgMarkup)) !== null) {
    const isClosing = m[1] === '/';
    const tag = m[2];
    const rawAttrs = m[3] ?? '';
    const selfClosing = m[4] === '/';
    const textChunk = m[5];

    if (textChunk !== undefined) {
      const parent = stack[stack.length - 1];
      if (parent && textChunk.trim()) {
        parent.text += decodeXmlEntities(textChunk);
      }
      continue;
    }

    if (!tag || !SAFE_SVG_TAGS.has(tag)) continue;

    if (isClosing) {
      for (let i = stack.length - 1; i >= 0; i--) {
        if (stack[i]?.tag === tag) {
          stack.length = i;
          break;
        }
      }
      continue;
    }

    const node: SsrSvgNode = { tag, attrs: parseSvgAttrs(rawAttrs), text: '', children: [] };
    const parent = stack[stack.length - 1];
    if (parent) {
      parent.children.push(node);
    } else if (tag === 'svg' && !root) {
      root = node;
    }
    if (!selfClosing && (root === node || parent)) {
      stack.push(node);
    }
  }
  return root;
}
