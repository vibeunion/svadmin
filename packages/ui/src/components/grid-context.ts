export type GridBreakpoint = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl';

export type ResponsiveGridNumber =
  | number
  | Partial<Record<GridBreakpoint, number | undefined>>;

export interface GridCellConfig {
  span: number;
  offset: number;
  suffix: boolean;
}

export interface GridCellLayout {
  visible: boolean;
  startCol: number;
  span: number;
  suffix: boolean;
}

export interface GridContextValue {
  registerCell: (id: string, getConfig: () => GridCellConfig) => void;
  unregisterCell: (id: string) => void;
  getLayout: (id: string) => GridCellLayout | undefined;
  resolveNumber: (value: ResponsiveGridNumber | undefined, fallback: number) => number;
}

export const GRID_CONTEXT_KEY = Symbol('svadmin-grid-context');

export function resolveGridBreakpoint(width: number): GridBreakpoint {
  if (width >= 1536) return 'xxl';
  if (width >= 1280) return 'xl';
  if (width >= 1024) return 'lg';
  if (width >= 768) return 'md';
  if (width >= 640) return 'sm';
  return 'xs';
}

export function pickResponsiveBreakpointValue<T>(
  value: T | Partial<Record<GridBreakpoint, T | undefined>> | undefined,
  breakpoint: GridBreakpoint,
  fallback: T,
): T {
  if (value === undefined) return fallback;
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return value as T;
  const order: GridBreakpoint[] = ['xs', 'sm', 'md', 'lg', 'xl', 'xxl'];
  const idx = order.indexOf(breakpoint);
  for (let i = idx; i >= 0; i -= 1) {
    const bp = order[i];
    if (bp !== undefined && (value as Partial<Record<GridBreakpoint, T | undefined>>)[bp] !== undefined) {
      return (value as Partial<Record<GridBreakpoint, T | undefined>>)[bp] as T;
    }
  }
  return (value as Partial<Record<GridBreakpoint, T | undefined>>).xs ?? fallback;
}

export function pickResponsiveGridNumber(
  value: ResponsiveGridNumber | undefined,
  breakpoint: GridBreakpoint,
  fallback: number,
): number {
  return pickResponsiveBreakpointValue<number>(value, breakpoint, fallback);
}

/** 计算响应式列数下的单元格起始列、跨度及折叠态可见性。 */
export function computeGridLayout(
  entries: Array<{ id: string; config: GridCellConfig }>,
  cols: number,
  collapsed: boolean,
  collapsedRows: number,
): Map<string, GridCellLayout> {
  const result = new Map<string, GridCellLayout>();
  const totalCols = Math.max(1, cols);
  const maxRows = Math.max(1, collapsedRows);

  const regular = entries.filter((entry) => !entry.config.suffix);
  const suffixes = entries.filter((entry) => entry.config.suffix);
  const reservedSuffixSpan = suffixes.reduce(
    (sum, item) => sum + Math.min(totalCols, Math.max(1, item.config.span)),
    0,
  );

  let row = 0;
  let colCursor = 0;

  for (const item of regular) {
    const span = Math.min(totalCols, Math.max(1, item.config.span));
    const offset = Math.max(0, Math.min(totalCols - span, item.config.offset));
    if (colCursor > 0 && colCursor + offset + span > totalCols) {
      row += 1;
      colCursor = 0;
    }
    const startCol = colCursor + offset + 1;
    let visible = true;
    if (collapsed) {
      if (row > maxRows - 1) {
        visible = false;
      } else if (row === maxRows - 1 && colCursor + offset + span + reservedSuffixSpan > totalCols) {
        visible = false;
      }
    }
    result.set(item.id, { visible, startCol, span, suffix: false });
    colCursor = colCursor + offset + span;
    if (colCursor >= totalCols) {
      row += 1;
      colCursor = 0;
    }
  }

  for (const item of suffixes) {
    const span = Math.min(totalCols, Math.max(1, item.config.span));
    result.set(item.id, {
      visible: true,
      startCol: Math.max(1, totalCols - span + 1),
      span,
      suffix: true,
    });
  }

  return result;
}
