export const CHART_TOKENS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
  'var(--chart-6)',
  'var(--chart-7)',
  'var(--chart-8)',
  'var(--chart-9)',
  'var(--chart-10)',
] as const;

export const DASHBOARD_SVG_H = 220;
export const DASHBOARD_PAD = { top: 16, right: 16, bottom: 30, left: 42 } as const;

export interface SvgGeometry {
  svgW: number;
  svgH: number;
  plotW: number;
  plotH: number;
  maxLabels: number;
}

export function computeSvgGeometry(containerWidth: number): SvgGeometry {
  const safeW = Number.isFinite(containerWidth) && containerWidth > 0 ? containerWidth : 480;
  const svgW = Math.max(360, Math.min(760, Math.round(safeW)));
  const svgH = DASHBOARD_SVG_H;
  const plotW = Math.max(120, svgW - DASHBOARD_PAD.left - DASHBOARD_PAD.right);
  const plotH = svgH - DASHBOARD_PAD.top - DASHBOARD_PAD.bottom;
  const maxLabels = svgW < 400 ? 4 : svgW > 600 ? 8 : 6;
  return { svgW, svgH, plotW, plotH, maxLabels };
}

export interface BuiltinChartSeries {
  key: string;
  label: string;
  color: string;
}

export interface BuiltinChartModel {
  labelKey: string;
  labels: string[];
  series: BuiltinChartSeries[];
  matrix: number[][];
}

export interface DashboardChartInput {
  id: string;
  title: string;
  kind: 'chart';
  chartType?: string | undefined;
  chartProps?: Record<string, unknown> | undefined;
}

export function toFiniteNumber(val: unknown): number {
  if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
  if (typeof val === 'string' && val.trim() !== '') {
    const parsed = Number(val);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

export function isNumericLike(val: unknown): boolean {
  if (typeof val === 'number') return Number.isFinite(val);
  if (typeof val === 'string' && val.trim() !== '') return Number.isFinite(Number(val));
  return false;
}

export function formatCompactNumber(num: number): string {
  if (Math.abs(num) >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (Math.abs(num) >= 1_000) return `${(num / 1_000).toFixed(1)}k`;
  return Number.isInteger(num) ? String(num) : num.toFixed(1);
}

export function extractChartRows(widget: DashboardChartInput): Record<string, unknown>[] {
  const rawData = widget.chartProps?.['data'];
  if (Array.isArray(rawData)) {
    return rawData.filter((row): row is Record<string, unknown> => Boolean(row && typeof row === 'object' && !Array.isArray(row)));
  }
  const rawSeries = widget.chartProps?.['series'];
  if (Array.isArray(rawSeries) && rawSeries.some((s) => s && typeof s === 'object' && Array.isArray((s as Record<string, unknown>)['data']))) {
    const cats = Array.isArray(widget.chartProps?.['categories']) ? (widget.chartProps['categories'] as unknown[]) : [];
    const maxLen = Math.max(cats.length, ...rawSeries.map((s) => (Array.isArray((s as Record<string, unknown>)['data']) ? ((s as Record<string, unknown>)['data'] as unknown[]).length : 0)));
    return Array.from({ length: maxLen }, (_, idx) => {
      const row: Record<string, unknown> = { label: cats[idx] ?? String(idx + 1) };
      rawSeries.forEach((entry, sIdx) => {
        if (!entry || typeof entry !== 'object') return;
        const rec = entry as Record<string, unknown>;
        const key = String(rec['key'] ?? rec['field'] ?? rec['name'] ?? rec['label'] ?? `series${sIdx + 1}`);
        const arr = Array.isArray(rec['data']) ? rec['data'] : [];
        row[key] = arr[idx] ?? 0;
      });
      return row;
    });
  }
  return [];
}

export function resolveChartLabelKey(widget: DashboardChartInput, rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return 'label';
  const cp = widget.chartProps ?? {};
  const first = rows[0] ?? {};
  const keys = Object.keys(first);
  const explicitLabelKey = [cp['xField'], cp['labelField'], cp['categoryField'], cp['nameField']].find(
    (k): k is string => typeof k === 'string' && keys.includes(k),
  );
  return explicitLabelKey ?? keys.find((k) => !isNumericLike(first[k])) ?? keys[0] ?? 'label';
}

export function buildBuiltinChartModel(widget: DashboardChartInput, rows: Record<string, unknown>[]): BuiltinChartModel {
  if (rows.length === 0) return { labelKey: 'label', labels: [], series: [], matrix: [] };
  const cp = widget.chartProps ?? {};
  const chartCfg = (cp['config'] && typeof cp['config'] === 'object' && !Array.isArray(cp['config']))
    ? (cp['config'] as Record<string, { label?: string; color?: string }>)
    : undefined;
  const first = rows[0] ?? {};
  const keys = Object.keys(first);
  const labelKey = resolveChartLabelKey(widget, rows);

  const seriesList: BuiltinChartSeries[] = [];
  const rawSeries = cp['series'];
  if (Array.isArray(rawSeries) && rawSeries.length > 0) {
    rawSeries.forEach((entry, idx) => {
      const fallbackColor = CHART_TOKENS[idx % CHART_TOKENS.length] ?? 'var(--chart-1)';
      if (typeof entry === 'string') {
        seriesList.push({
          key: entry,
          label: chartCfg?.[entry]?.label ?? entry,
          color: chartCfg?.[entry]?.color ?? fallbackColor,
        });
      } else if (entry && typeof entry === 'object') {
        const rec = entry as Record<string, unknown>;
        const key = String(rec['key'] ?? rec['field'] ?? rec['dataKey'] ?? rec['name'] ?? rec['label'] ?? `series${idx + 1}`);
        const label = String(rec['label'] ?? rec['name'] ?? chartCfg?.[key]?.label ?? key);
        const color = typeof rec['color'] === 'string'
          ? rec['color']
          : (chartCfg?.[key]?.color ?? fallbackColor);
        seriesList.push({ key, label, color });
      }
    });
  } else {
    const explicitY = [cp['yField'], cp['valueField']].find(
      (k): k is string => typeof k === 'string' && keys.includes(k),
    );
    const numericKeys = explicitY
      ? [explicitY]
      : keys.filter((k) => k !== labelKey && rows.some((r) => isNumericLike(r[k])));
    numericKeys.forEach((key, idx) => {
      const fallbackColor = CHART_TOKENS[idx % CHART_TOKENS.length] ?? 'var(--chart-1)';
      seriesList.push({
        key,
        label: chartCfg?.[key]?.label ?? key,
        color: chartCfg?.[key]?.color ?? fallbackColor,
      });
    });
  }

  const labels = rows.map((row, idx) => String(row[labelKey] ?? idx + 1));
  const matrix = seriesList.map((s) => rows.map((row) => toFiniteNumber(row[s.key])));
  return { labelKey, labels, series: seriesList, matrix };
}

export function chartExtent(matrix: number[][]): { min: number; max: number } {
  const flat = matrix.flat();
  if (flat.length === 0) return { min: 0, max: 1 };
  const min = Math.min(0, ...flat);
  const max = Math.max(0, ...flat);
  return { min, max: max <= min ? min + 1 : max };
}

export function buildLinePoints(values: number[], min: number, max: number, plotW: number, plotH: number): Array<{ x: number; y: number; value: number }> {
  const span = max - min || 1;
  const count = values.length;
  const step = count > 1 ? plotW / (count - 1) : 0;
  return values.map((value, idx) => ({
    x: Math.round((DASHBOARD_PAD.left + (count === 1 ? plotW / 2 : step * idx)) * 100) / 100,
    y: Math.round((DASHBOARD_PAD.top + plotH - ((value - min) / span) * plotH) * 100) / 100,
    value,
  }));
}

export function buildLinePath(pts: ReadonlyArray<{ x: number; y: number }>): string {
  return pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x} ${p.y}`).join(' ');
}

export function buildAreaPath(pts: ReadonlyArray<{ x: number; y: number }>, baselineY: number): string {
  const first = pts[0];
  const last = pts[pts.length - 1];
  if (!first || !last) return '';
  return `${buildLinePath(pts)} L${last.x} ${baselineY} L${first.x} ${baselineY} Z`;
}

export function buildPieSlices(
  entries: Array<{ label: string; value: number; color: string }>,
  innerRatio: number,
  svgW: number,
  svgH: number,
): Array<{ label: string; value: number; color: string; path: string; midX: number; midY: number; pct: number }> {
  const positive = entries.map((e) => ({ ...e, value: Math.max(0, e.value) }));
  const total = positive.reduce((sum, e) => sum + e.value, 0);
  if (total <= 0) return [];
  const cx = svgW / 2;
  const cy = svgH / 2;
  const outer = Math.min(cx, cy) - 18;
  const inner = outer * innerRatio;
  const pt = (r: number, angle: number) => ({
    x: Math.round((cx + r * Math.cos(angle)) * 100) / 100,
    y: Math.round((cy + r * Math.sin(angle)) * 100) / 100,
  });
  let angle = -Math.PI / 2;
  return positive.map((item) => {
    const ratio = item.value / total;
    const sweep = ratio * Math.PI * 2;
    const midAngle = angle + sweep / 2;
    const midR = (outer + inner) / 2;
    const mid = pt(midR, midAngle);
    let path: string;
    if (sweep >= Math.PI * 2 - 0.0001) {
      const halfAngle = angle + Math.PI;
      const o1 = pt(outer, angle);
      const o2 = pt(outer, halfAngle);
      const i1 = pt(inner, angle);
      const i2 = pt(inner, halfAngle);
      path = inner > 0
        ? `M${o1.x} ${o1.y} A${outer} ${outer} 0 1 1 ${o2.x} ${o2.y} A${outer} ${outer} 0 1 1 ${o1.x} ${o1.y} M${i1.x} ${i1.y} A${inner} ${inner} 0 1 0 ${i2.x} ${i2.y} A${inner} ${inner} 0 1 0 ${i1.x} ${i1.y} Z`
        : `M${o1.x} ${o1.y} A${outer} ${outer} 0 1 1 ${o2.x} ${o2.y} A${outer} ${outer} 0 1 1 ${o1.x} ${o1.y} Z`;
    } else if (sweep <= 0.0001) {
      path = '';
    } else {
      const end = angle + sweep;
      const largeArc = sweep > Math.PI ? 1 : 0;
      const os = pt(outer, angle);
      const oe = pt(outer, end);
      if (inner > 0) {
        const ie = pt(inner, end);
        const is = pt(inner, angle);
        path = `M${os.x} ${os.y} A${outer} ${outer} 0 ${largeArc} 1 ${oe.x} ${oe.y} L${ie.x} ${ie.y} A${inner} ${inner} 0 ${largeArc} 0 ${is.x} ${is.y} Z`;
      } else {
        path = `M${cx} ${cy} L${os.x} ${os.y} A${outer} ${outer} 0 ${largeArc} 1 ${oe.x} ${oe.y} Z`;
      }
    }
    angle += sweep;
    return { ...item, path, midX: mid.x, midY: mid.y, pct: Math.round(ratio * 100) };
  });
}
