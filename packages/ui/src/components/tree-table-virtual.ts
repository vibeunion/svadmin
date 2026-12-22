/**
 * Multi-Level Grouped Sticky Headers (`colSpan`/`rowSpan`), Virtual-Window Boundary-Clamped Cell Merging,
 * and O(N) `checkedStrategy` (`'all' | 'parent' | 'child'`) Tree Projection
 * (`@svadmin/ui` — Horizon-10 `h10-6`).
 */

export interface HierarchicalTreeTableColumn {
  readonly key: string;
  readonly label: string;
  readonly width?: string | undefined;
  readonly sortable?: boolean | undefined;
  readonly fixed?: 'left' | 'right' | undefined;
  readonly children?: readonly HierarchicalTreeTableColumn[] | undefined;
  readonly onCell?:
    | ((
        record: Record<string, unknown>,
        rowIndex: number,
      ) => { readonly rowSpan?: number | undefined; readonly colSpan?: number | undefined } | undefined)
    | undefined;
}

export interface CompiledHeaderCell<TCol extends HierarchicalTreeTableColumn = HierarchicalTreeTableColumn> {
  readonly key: string;
  readonly label: string;
  readonly column: TCol;
  readonly colSpan: number;
  readonly rowSpan: number;
  readonly isLeaf: boolean;
}

export interface CompiledMultiLevelHeaders<TCol extends HierarchicalTreeTableColumn = HierarchicalTreeTableColumn> {
  readonly headerRows: ReadonlyArray<ReadonlyArray<CompiledHeaderCell<TCol>>>;
  readonly leafColumns: readonly TCol[];
  readonly maxDepth: number;
}

function measureMaxHeaderDepth(cols: readonly HierarchicalTreeTableColumn[]): number {
  let max = 1;
  for (const col of cols) {
    if (col.children && col.children.length > 0) {
      const childDepth = 1 + measureMaxHeaderDepth(col.children);
      if (childDepth > max) max = childDepth;
    }
  }
  return max;
}

function countLeafColumns<TCol extends HierarchicalTreeTableColumn>(
  col: TCol,
  leavesOut: TCol[],
): number {
  if (!col.children || col.children.length === 0) {
    leavesOut.push(col);
    return 1;
  }
  let sum = 0;
  for (const child of col.children) {
    sum += countLeafColumns(child as TCol, leavesOut);
  }
  return Math.max(1, sum);
}

/**
 * Compiles nested `columns` (`children: [...]`) into exact `<thead>` rows with `colSpan` and `rowSpan`
 * plus the ordered flat `leafColumns` used for body cell rendering.
 */
export function compileMultiLevelTreeTableHeaders<
  TCol extends HierarchicalTreeTableColumn = HierarchicalTreeTableColumn,
>(columns: readonly TCol[]): CompiledMultiLevelHeaders<TCol> {
  if (columns.length === 0) {
    return { headerRows: [], leafColumns: [], maxDepth: 0 };
  }
  const maxDepth = measureMaxHeaderDepth(columns);
  const rows: Array<Array<CompiledHeaderCell<TCol>>> = Array.from({ length: maxDepth }, () => []);
  const leafColumns: TCol[] = [];

  function walk(items: readonly TCol[], depth: number): void {
    for (const col of items) {
      const hasChildren = Boolean(col.children && col.children.length > 0);
      if (!hasChildren) {
        leafColumns.push(col);
        rows[depth]?.push({
          key: col.key,
          label: col.label,
          column: col,
          colSpan: 1,
          rowSpan: maxDepth - depth,
          isLeaf: true,
        });
      } else {
        const subLeaves: TCol[] = [];
        const span = countLeafColumns(col, subLeaves);
        rows[depth]?.push({
          key: col.key,
          label: col.label,
          column: col,
          colSpan: span,
          rowSpan: 1,
          isLeaf: false,
        });
        walk((col.children ?? []) as readonly TCol[], depth + 1);
      }
    }
  }

  walk(columns, 0);
  return {
    headerRows: rows,
    leafColumns,
    maxDepth,
  };
}

export interface VirtualCellMergeMatrixCell {
  readonly skip: boolean;
  readonly rowSpan: number;
  readonly colSpan: number;
}

/**
 * Computes a collision-free `(visibleRowCount x leafColCount)` cell merge matrix for the current
 * virtualized viewport slice, clamping `rowSpan` and `colSpan` to `[1, remainingVisibleWindow]`
 * so merged cells never corrupt bottom virtual spacer rows!
 */
export function computeVirtualClampedCellMergeMatrix<
  TCol extends HierarchicalTreeTableColumn = HierarchicalTreeTableColumn,
>(
  visibleRecords: ReadonlyArray<{ readonly record: Record<string, unknown>; readonly globalIndex: number }>,
  leafColumns: readonly TCol[],
): ReadonlyArray<ReadonlyArray<VirtualCellMergeMatrixCell>> {
  const rowCount = visibleRecords.length;
  const colCount = leafColumns.length;
  const covered: boolean[][] = Array.from({ length: rowCount }, () =>
    Array.from({ length: colCount }, () => false),
  );
  const matrix: VirtualCellMergeMatrixCell[][] = Array.from({ length: rowCount }, () =>
    Array.from({ length: colCount }, () => ({ skip: false, rowSpan: 1, colSpan: 1 })),
  );

  for (let r = 0; r < rowCount; r += 1) {
    const rowEntry = visibleRecords[r];
    if (!rowEntry) continue;
    for (let c = 0; c < colCount; c += 1) {
      if (covered[r]?.[c]) {
        const rowCells = matrix[r];
        if (rowCells) rowCells[c] = { skip: true, rowSpan: 0, colSpan: 0 };
        continue;
      }
      const col = leafColumns[c];
      const spec = col?.onCell?.(rowEntry.record, rowEntry.globalIndex);
      if (!spec) continue;

      if (spec.rowSpan === 0 || spec.colSpan === 0) {
        const rowCells = matrix[r];
        if (rowCells) rowCells[c] = { skip: true, rowSpan: 0, colSpan: 0 };
        continue;
      }

      const rawRowSpan = typeof spec.rowSpan === 'number' && Number.isFinite(spec.rowSpan) ? Math.trunc(spec.rowSpan) : 1;
      const rawColSpan = typeof spec.colSpan === 'number' && Number.isFinite(spec.colSpan) ? Math.trunc(spec.colSpan) : 1;
      const clampedRowSpan = Math.max(1, Math.min(rowCount - r, rawRowSpan));
      const clampedColSpan = Math.max(1, Math.min(colCount - c, rawColSpan));

      const rowCells = matrix[r];
      if (rowCells) {
        rowCells[c] = { skip: false, rowSpan: clampedRowSpan, colSpan: clampedColSpan };
      }

      for (let dr = 0; dr < clampedRowSpan; dr += 1) {
        for (let dc = 0; dc < clampedColSpan; dc += 1) {
          if (dr === 0 && dc === 0) continue;
          const covRow = covered[r + dr];
          if (covRow) covRow[c + dc] = true;
        }
      }
    }
  }

  return matrix;
}

export type TreeCheckedProjectionStrategy = 'all' | 'parent' | 'child';

/**
 * Projects a set of checked tree keys into `'all'` (every checked parent & leaf), `'parent'`
 * (collapses fully checked subtrees into their highest checked ancestor), or `'child'` (emits leaf keys only)
 * in O(N) time for 10,000+ node RBAC & org-unit trees.
 */
export function projectTreeCheckedStrategyKeys<TNode, TKey extends string | number = string | number>(
  checkedKeys: readonly TKey[],
  roots: readonly TNode[],
  options: {
    readonly strategy: TreeCheckedProjectionStrategy;
    readonly getKey: (node: TNode) => TKey;
    readonly getChildren: (node: TNode) => readonly TNode[] | undefined;
    readonly isDisabled?: ((node: TNode) => boolean) | undefined;
  },
): TKey[] {
  const { strategy, getKey, getChildren, isDisabled } = options;
  const checkedSet = new Set<TKey>(checkedKeys);
  if (checkedSet.size === 0 || roots.length === 0) return [];
  if (strategy === 'all') {
    const orderedAll: TKey[] = [];
    const walkAll = (nodes: readonly TNode[]) => {
      for (const n of nodes) {
        const k = getKey(n);
        if (checkedSet.has(k)) orderedAll.push(k);
        const ch = getChildren(n);
        if (ch && ch.length > 0) walkAll(ch);
      }
    };
    walkAll(roots);
    return orderedAll;
  }

  if (strategy === 'child') {
    const leaves: TKey[] = [];
    const walkLeaves = (nodes: readonly TNode[]) => {
      for (const n of nodes) {
        const ch = getChildren(n);
        if (!ch || ch.length === 0) {
          const k = getKey(n);
          if (checkedSet.has(k)) leaves.push(k);
        } else {
          walkLeaves(ch);
        }
      }
    };
    walkLeaves(roots);
    return leaves;
  }

  // strategy === 'parent': collapse any subtree whose enabled descendants are 100% checked into its top checked node
  const fullSubtreeMap = new Map<TKey, boolean>();
  const evalFull = (node: TNode): boolean => {
    const k = getKey(node);
    const ch = getChildren(node);
    const disabled = Boolean(isDisabled?.(node));
    if (!ch || ch.length === 0) {
      const ok = disabled ? checkedSet.has(k) : checkedSet.has(k);
      fullSubtreeMap.set(k, ok);
      return ok;
    }
    let allEnabledChildrenFull = true;
    let hasEnabledChild = false;
    for (const c of ch) {
      const cFull = evalFull(c);
      if (!isDisabled?.(c)) {
        hasEnabledChild = true;
        if (!cFull) allEnabledChildrenFull = false;
      }
    }
    const isFull = checkedSet.has(k) && (!hasEnabledChild || allEnabledChildrenFull);
    fullSubtreeMap.set(k, isFull);
    return isFull;
  };

  for (const r of roots) evalFull(r);

  const projectedParents: TKey[] = [];
  const collectParents = (nodes: readonly TNode[]) => {
    for (const n of nodes) {
      const k = getKey(n);
      if (fullSubtreeMap.get(k)) {
        projectedParents.push(k);
      } else {
        const ch = getChildren(n);
        if (ch && ch.length > 0) collectParents(ch);
      }
    }
  };
  collectParents(roots);
  return projectedParents;
}
