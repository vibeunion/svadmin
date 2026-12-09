<script lang="ts">
  import { onMount, setContext, type Snippet } from 'svelte';
  import { cn } from '../utils.js';
  import {
    GRID_CONTEXT_KEY,
    computeGridLayout,
    pickResponsiveGridNumber,
    resolveGridBreakpoint,
    type GridBreakpoint,
    type GridCellConfig,
    type GridContextValue,
    type ResponsiveGridNumber,
  } from './grid-context.js';

  type Gap = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | number;
  type ResponsiveCols = Partial<Record<GridBreakpoint, number | undefined>>;

  interface Props {
    columns?: number | 'auto';
    cols?: number | ResponsiveCols;
    collapsed?: boolean;
    collapsedRows?: number;
    minItemWidth?: string;
    smColumns?: number | 'auto';
    mdColumns?: number | 'auto';
    lgColumns?: number | 'auto';
    xlColumns?: number | 'auto';
    gap?: Gap;
    rowGap?: Gap;
    colGap?: Gap;
    align?: 'start' | 'center' | 'end' | 'stretch';
    class?: string;
    children?: Snippet;
  }

  let {
    columns = 'auto',
    cols,
    collapsed = false,
    collapsedRows = 1,
    minItemWidth = '12rem',
    smColumns,
    mdColumns,
    lgColumns,
    xlColumns,
    gap = 'md',
    rowGap,
    colGap,
    align = 'stretch',
    class: className = '',
    children,
  }: Props = $props();

  const gapValue = (g: Gap): string =>
    typeof g === 'number'
      ? `${g}px`
      : `var(--svadmin-space-${g === 'xs' ? '1' : g === 'sm' ? '2' : g === 'md' ? '3' : g === 'lg' ? '4' : '5'})`;
  const templateFor = (value: number | 'auto'): string =>
    value === 'auto' ? `repeat(auto-fit, minmax(min(100%, ${minItemWidth}), 1fr))` : `repeat(${value}, minmax(0, 1fr))`;

  const resolvedBaseCols = $derived(typeof cols === 'number' ? cols : (cols?.xs ?? columns));
  const resolvedSmCols = $derived(typeof cols === 'object' ? (cols.sm ?? smColumns ?? resolvedBaseCols) : (smColumns ?? resolvedBaseCols));
  const resolvedMdCols = $derived(typeof cols === 'object' ? (cols.md ?? mdColumns ?? resolvedSmCols) : (mdColumns ?? resolvedSmCols));
  const resolvedLgCols = $derived(typeof cols === 'object' ? (cols.lg ?? lgColumns ?? resolvedMdCols) : (lgColumns ?? resolvedMdCols));
  const resolvedXlCols = $derived(typeof cols === 'object' ? (cols.xl ?? xlColumns ?? resolvedLgCols) : (xlColumns ?? resolvedLgCols));
  const resolvedXxlCols = $derived(typeof cols === 'object' ? (cols.xxl ?? resolvedXlCols) : resolvedXlCols);

  let breakpoint = $state<GridBreakpoint>(
    typeof window !== 'undefined' ? resolveGridBreakpoint(window.innerWidth) : 'lg',
  );

  onMount(() => {
    const sync = () => {
      breakpoint = resolveGridBreakpoint(window.innerWidth);
    };
    sync();
    window.addEventListener('resize', sync);
    return () => window.removeEventListener('resize', sync);
  });

  const activeNumericCols = $derived.by(() => {
    const map: Record<GridBreakpoint, number | 'auto'> = {
      xs: resolvedBaseCols,
      sm: resolvedSmCols,
      md: resolvedMdCols,
      lg: resolvedLgCols,
      xl: resolvedXlCols,
      xxl: resolvedXxlCols,
    };
    const picked = map[breakpoint];
    if (typeof picked === 'number') return Math.max(1, picked);
    return 3;
  });

  interface RegisteredCell {
    id: string;
    getConfig: () => GridCellConfig;
  }

  let registeredCells = $state<RegisteredCell[]>([]);

  const layoutMap = $derived(
    computeGridLayout(
      registeredCells.map((entry) => ({ id: entry.id, config: entry.getConfig() })),
      activeNumericCols,
      collapsed,
      collapsedRows,
    ),
  );

  const gridContext: GridContextValue = {
    registerCell(id, getConfig) {
      const idx = registeredCells.findIndex((entry) => entry.id === id);
      if (idx >= 0) {
        registeredCells = registeredCells.map((entry) => (entry.id === id ? { id, getConfig } : entry));
      } else {
        registeredCells = [...registeredCells, { id, getConfig }];
      }
    },
    unregisterCell(id) {
      registeredCells = registeredCells.filter((entry) => entry.id !== id);
    },
    getLayout(id) {
      return layoutMap.get(id);
    },
    resolveNumber(value: ResponsiveGridNumber | undefined, fallback: number) {
      return pickResponsiveGridNumber(value, breakpoint, fallback);
    },
  };

  setContext(GRID_CONTEXT_KEY, gridContext);

  const style = $derived([
    `--svadmin-grid-columns:${templateFor(resolvedBaseCols)}`,
    `--svadmin-grid-sm-columns:${templateFor(resolvedSmCols)}`,
    `--svadmin-grid-md-columns:${templateFor(resolvedMdCols)}`,
    `--svadmin-grid-lg-columns:${templateFor(resolvedLgCols)}`,
    `--svadmin-grid-xl-columns:${templateFor(resolvedXlCols)}`,
    `--svadmin-grid-xxl-columns:${templateFor(resolvedXxlCols)}`,
    `--svadmin-grid-collapsed-rows:${Math.max(1, collapsedRows)}`,
    `--svadmin-grid-active-cols:${activeNumericCols}`,
  ].filter(Boolean).join(';'));
  const alignMap = { start: 'start', center: 'center', end: 'end', stretch: 'stretch' } as const;
</script>

<div
  class={cn('svadmin-grid', collapsed && 'svadmin-grid--collapsed', className)}
  data-svadmin-component="Grid"
  data-collapsed={collapsed ? 'true' : undefined}
  data-collapsed-rows={collapsed ? collapsedRows : undefined}
  data-cols={activeNumericCols}
  {style}
  style:gap={rowGap === undefined && colGap === undefined ? gapValue(gap) : undefined}
  style:row-gap={rowGap !== undefined ? gapValue(rowGap) : undefined}
  style:column-gap={colGap !== undefined ? gapValue(colGap) : undefined}
  style:align-items={alignMap[align]}
>
  {@render children?.()}
</div>

<style>
  .svadmin-grid { display: grid; min-width: 0; grid-template-columns: var(--svadmin-grid-columns, repeat(auto-fit, minmax(min(100%, 12rem), 1fr))); }
  .svadmin-grid > :global([data-grid-suffix="true"]) { grid-column-end: -1; justify-self: end; }
  .svadmin-grid--collapsed > :global([data-grid-hidden="true"]) { display: none; }
  @media (min-width: 40rem) { .svadmin-grid { grid-template-columns: var(--svadmin-grid-sm-columns, var(--svadmin-grid-columns)); } }
  @media (min-width: 48rem) { .svadmin-grid { grid-template-columns: var(--svadmin-grid-md-columns, var(--svadmin-grid-sm-columns, var(--svadmin-grid-columns))); } }
  @media (min-width: 64rem) { .svadmin-grid { grid-template-columns: var(--svadmin-grid-lg-columns, var(--svadmin-grid-md-columns, var(--svadmin-grid-sm-columns, var(--svadmin-grid-columns)))); } }
  @media (min-width: 80rem) { .svadmin-grid { grid-template-columns: var(--svadmin-grid-xl-columns, var(--svadmin-grid-lg-columns, var(--svadmin-grid-md-columns, var(--svadmin-grid-sm-columns, var(--svadmin-grid-columns))))); } }
  @media (min-width: 96rem) { .svadmin-grid { grid-template-columns: var(--svadmin-grid-xxl-columns, var(--svadmin-grid-xl-columns)); } }
</style>
