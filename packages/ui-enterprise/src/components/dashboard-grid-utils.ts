export interface DashboardGridItem {
  id: string;
  title: string;
  x?: number | undefined;
  y?: number | undefined;
  w: number; // 1..12
  h: number; // rows
  minW?: number | undefined;
  minH?: number | undefined;
  static?: boolean | undefined;
  category?: string | undefined;
  widgetType?: 'kpi' | 'chart' | 'table' | 'log' | 'custom' | undefined;
  description?: string | undefined;
  metricValue?: string | number | undefined;
  metricTrend?: string | undefined;
  chartData?: Array<number | { label?: string; value: number }> | undefined;
  chartType?: 'line' | 'area' | 'column' | undefined;
  chartColor?: string | undefined;
}

export type DashboardWidgetItem = DashboardGridItem;

export interface ResolvedGridRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function createDefaultDashboardItems(zh: boolean): DashboardGridItem[] {
  if (zh) {
    return [
      { id: 'wgt-kpi-rev', title: '本季度核心营收 (GMV)', x: 0, y: 0, w: 4, h: 2, widgetType: 'kpi', category: '财务', metricValue: '¥48,290,000', metricTrend: '+18.4% 同比' },
      { id: 'wgt-kpi-users', title: '全局活跃企业租户数', x: 4, y: 0, w: 4, h: 2, widgetType: 'kpi', category: 'SaaS', metricValue: '1,420 家', metricTrend: '+12.1% 环比' },
      { id: 'wgt-kpi-sla', title: '核心网关可用率 (SLA)', x: 8, y: 0, w: 4, h: 2, widgetType: 'kpi', category: 'SRE', metricValue: '99.985%', metricTrend: '稳定运行 42天' },
      { id: 'wgt-chart-trend', title: '双大区实时业务吞吐量趋势', x: 0, y: 2, w: 8, h: 4, widgetType: 'chart', category: '监控', description: '华东大区与华北多活集群实时 QPS 波动曲线' },
      { id: 'wgt-table-orders', title: '最新待审批大额采购单', x: 8, y: 2, w: 4, h: 4, widgetType: 'table', category: '审批', description: '超 10 万元资金划转与双人复核队列' },
    ];
  }
  return [
    { id: 'wgt-kpi-rev', title: 'Quarterly Revenue (GMV)', x: 0, y: 0, w: 4, h: 2, widgetType: 'kpi', category: 'Finance', metricValue: '$6,840,000', metricTrend: '+18.4% YoY' },
    { id: 'wgt-kpi-users', title: 'Active Enterprise Tenants', x: 4, y: 0, w: 4, h: 2, widgetType: 'kpi', category: 'SaaS', metricValue: '1,420', metricTrend: '+12.1% MoM' },
    { id: 'wgt-kpi-sla', title: 'Core Gateway SLA', x: 8, y: 0, w: 4, h: 2, widgetType: 'kpi', category: 'SRE', metricValue: '99.985%', metricTrend: '42d uptime' },
    { id: 'wgt-chart-trend', title: 'Multi-Region Throughput Trend', x: 0, y: 2, w: 8, h: 4, widgetType: 'chart', category: 'Monitoring', description: 'Live QPS across active multi-region clusters' },
    { id: 'wgt-table-orders', title: 'Pending High-Value Approvals', x: 8, y: 2, w: 4, h: 4, widgetType: 'table', category: 'Approvals', description: 'Dual-review queue for enterprise disbursements' },
  ];
}

function rectsOverlap(a: ResolvedGridRect, b: ResolvedGridRect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/**
 * 解析 12 栅格二维坐标（`x`/`y`/`w`/`h`）并自动消解矩形碰撞，避免卡片重叠。
 */
export function resolveGridPositions(
  items: readonly DashboardGridItem[],
  cols = 12,
): Map<string, ResolvedGridRect> {
  const placed: ResolvedGridRect[] = [];
  const result = new Map<string, ResolvedGridRect>();

  const collides = (candidate: ResolvedGridRect): boolean =>
    placed.some((existing) => rectsOverlap(candidate, existing));

  for (const item of items) {
    const w = Math.max(1, Math.min(cols, Math.round(item.w || 4)));
    const h = Math.max(1, Math.min(12, Math.round(item.h || 2)));

    let chosenX = 0;
    let chosenY = 0;

    if (item.x !== undefined && Number.isFinite(item.x)) {
      chosenX = Math.max(0, Math.min(cols - w, Math.round(item.x)));
      chosenY = item.y !== undefined && Number.isFinite(item.y) ? Math.max(0, Math.round(item.y)) : 0;
      while (collides({ x: chosenX, y: chosenY, w, h })) {
        chosenY += 1;
      }
    } else {
      let row = item.y !== undefined && Number.isFinite(item.y) ? Math.max(0, Math.round(item.y)) : 0;
      let found = false;
      while (!found && row < 200) {
        for (let col = 0; col <= cols - w; col++) {
          if (!collides({ x: col, y: row, w, h })) {
            chosenX = col;
            chosenY = row;
            found = true;
            break;
          }
        }
        if (!found) row += 1;
      }
    }

    const rect: ResolvedGridRect = { x: chosenX, y: chosenY, w, h };
    placed.push(rect);
    result.set(item.id, rect);
  }

  return result;
}

/** 根据二维碰撞消解结果写回规范化的 `x`/`y` 坐标。 */
export function compactGridItems(
  items: readonly DashboardGridItem[],
  cols = 12,
): DashboardGridItem[] {
  const positions = resolveGridPositions(items, cols);
  return items.map((item) => {
    const rect = positions.get(item.id);
    if (!rect) return item;
    return { ...item, x: rect.x, y: rect.y, w: rect.w, h: rect.h };
  });
}

export function normalizeMiniChartValues(
  raw?: Array<number | { label?: string; value: number }> | undefined,
): number[] {
  if (!raw || raw.length === 0) return [];
  return raw
    .map((entry) => (typeof entry === 'number' ? entry : entry.value))
    .filter((v) => Number.isFinite(v));
}
