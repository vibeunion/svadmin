import { fireEvent, render, screen } from '@testing-library/svelte';
import { flushSync } from 'svelte';
import { describe, expect, it } from 'vitest';
import VirtualTable, { type VirtualTableColumn } from './components/VirtualTable.svelte';
import {
  collectExpandableVirtualRowKeys,
  flattenVirtualTreeRows,
} from './components/virtual-table-helpers.js';

interface SyntheticTreeNode extends Record<string, unknown> {
  readonly id: string;
  readonly name: string;
  readonly budget: number;
  readonly level: number;
  readonly children?: readonly SyntheticTreeNode[];
}

/**
 * 构造超过 10,000 个节点的确定性多层业务树：
 * - 20 个一级事业部
 * - 每个一级包含 10 个二级部门（200）
 * - 每个二级包含 5 个三级团队（1,000）
 * - 每个三级包含 3 个四级小组（3,000）
 * - 每个四级包含 3 个五级工单节点（9,000）
 * 总节点数 = 20 + 200 + 1,000 + 3,000 + 9,000 = 13,220 个节点。
 */
function buildLargeEnterpriseTree(): {
  readonly roots: SyntheticTreeNode[];
  readonly totalNodes: number;
} {
  let totalNodes = 0;
  const roots: SyntheticTreeNode[] = [];
  for (let d0 = 0; d0 < 20; d0 += 1) {
    const l1: SyntheticTreeNode[] = [];
    for (let d1 = 0; d1 < 10; d1 += 1) {
      const l2: SyntheticTreeNode[] = [];
      for (let d2 = 0; d2 < 5; d2 += 1) {
        const l3: SyntheticTreeNode[] = [];
        for (let d3 = 0; d3 < 3; d3 += 1) {
          const l4: SyntheticTreeNode[] = [];
          for (let d4 = 0; d4 < 3; d4 += 1) {
            totalNodes += 1;
            l4.push({
              id: `n-${d0}-${d1}-${d2}-${d3}-${d4}`,
              name: `Leaf ${d0}.${d1}.${d2}.${d3}.${d4}`,
              budget: (d4 + 1) * 10,
              level: 4,
            });
          }
          totalNodes += 1;
          l3.push({
            id: `n-${d0}-${d1}-${d2}-${d3}`,
            name: `Pod ${d0}.${d1}.${d2}.${d3}`,
            budget: (d3 + 1) * 100,
            level: 3,
            children: l4,
          });
        }
        totalNodes += 1;
        l2.push({
          id: `n-${d0}-${d1}-${d2}`,
          name: `Squad ${d0}.${d1}.${d2}`,
          budget: (d2 + 1) * 500,
          level: 2,
          children: l3,
        });
      }
      totalNodes += 1;
      l1.push({
        id: `n-${d0}-${d1}`,
        name: `Dept ${d0}.${d1}`,
        budget: (d1 + 1) * 2_000,
        level: 1,
        children: l2,
      });
    }
    totalNodes += 1;
    roots.push({
      id: `n-${d0}`,
      name: `Division ${d0}`,
      budget: (20 - d0) * 10_000,
      level: 0,
      children: l1,
    });
  }
  return { roots, totalNodes };
}

function buildDeepChain(levels: number): Record<string, unknown> {
  let current: Record<string, unknown> = {
    id: `depth-${levels}`,
    name: `Depth ${levels}`,
    budget: levels,
  };
  for (let d = levels - 1; d >= 0; d -= 1) {
    current = {
      id: `depth-${d}`,
      name: `Depth ${d}`,
      budget: d,
      children: [current],
    };
  }
  return current;
}

describe('VirtualTable 10,000+ Deep-Tree & 64-Column Sticky Summary Benchmark + Edge Cases', () => {
  const treeColumns: VirtualTableColumn[] = [
    { key: 'name', label: 'Organization Unit', width: '280px', sortable: true },
    { key: 'budget', label: 'Budget', width: '140px', align: 'right', sortable: true },
    { key: 'level', label: 'Depth', width: '100px', align: 'right' },
  ];

  it('flattens 13,220 hierarchical nodes within strict latency budget and caps mounted DOM rows to O(viewport)', async () => {
    const { roots, totalNodes } = buildLargeEnterpriseTree();
    expect(totalNodes).toBe(13_220);

    const t0 = performance.now();
    const expandableKeys = collectExpandableVirtualRowKeys(roots, 'id', 'children');
    const flattened = flattenVirtualTreeRows({
      items: roots,
      rowKey: 'id',
      childrenColumnName: 'children',
      expandedKeySet: new Set(expandableKeys),
      sort: undefined,
      sortableKeys: new Set(['name', 'budget']),
    });
    const elapsedMs = performance.now() - t0;

    // 4,220 个可展开父节点 + 9,000 个叶子节点 = 13,220 行全展开
    expect(expandableKeys.length).toBe(4_220);
    expect(flattened.hasInvalidKeys).toBe(false);
    expect(flattened.entries.length).toBe(13_220);
    expect(elapsedMs).toBeLessThan(350);

    const { container } = render(VirtualTable, {
      items: roots,
      columns: treeColumns,
      defaultExpandAllRows: true,
      height: 360,
      itemHeight: 40,
      overscan: 3,
      ariaLabel: 'Large Enterprise Tree',
      summary: (topItems) => ({
        name: `Root Divisions: ${topItems.length}`,
        budget: topItems.reduce((acc, r) => acc + Number(r['budget'] ?? 0), 0),
      }),
    });

    const table = screen.getByRole('table', { name: 'Large Enterprise Tree' });
    expect(table.getAttribute('aria-rowcount')).toBe(String(13_220 + 1));

    // 360px 视口 / 40px 行高 = 9 可见行 + 上下 overscan(3*2) => 挂载的真实 DOM 行严格 <= 20 行
    const initialDomRows = container.querySelectorAll('[data-virtual-row-index]');
    expect(initialDomRows.length).toBeGreaterThan(0);
    expect(initialDomRows.length).toBeLessThanOrEqual(20);

    // 垂直滚动到第 6,000 行附近（6000 * 40 = 240,000px），DOM 行数依然恒定封顶
    const viewport = screen.getByTestId('virtual-table-viewport');
    Object.defineProperty(viewport, 'scrollTop', { value: 240_000, writable: true });
    await fireEvent.scroll(viewport);
    flushSync();

    const midScrollDomRows = container.querySelectorAll('[data-virtual-row-index]');
    expect(midScrollDomRows.length).toBeLessThanOrEqual(20);
    const renderedIndices = [...midScrollDomRows].map((el) =>
      Number(el.getAttribute('data-virtual-row-index')),
    );
    expect(renderedIndices.some((idx) => idx >= 5_995 && idx <= 6_010)).toBe(true);

    // 滚回顶部并折叠第一个一级事业部（减去 660 个后代节点 -> 13,220 - 660 = 12,560 行）
    viewport.scrollTop = 0;
    await fireEvent.scroll(viewport);
    flushSync();

    const firstToggle = container.querySelector<HTMLButtonElement>('button[data-virtual-tree-toggle="n-0"]');
    expect(firstToggle).not.toBeNull();
    if (firstToggle) {
      await fireEvent.click(firstToggle);
      flushSync();
    }
    expect(table.getAttribute('aria-rowcount')).toBe(String(12_560 + 1));
  });

  it('clamps pathological >12-level nesting at maxDepth=12, sorts siblings at every tree level, and flags invalid/duplicate keys', () => {
    const eighteenLevelRoot = [buildDeepChain(18)];
    const allKeys = collectExpandableVirtualRowKeys(eighteenLevelRoot, 'id', 'children', 12);
    expect(allKeys.length).toBe(12);

    const clamped = flattenVirtualTreeRows({
      items: eighteenLevelRoot,
      rowKey: 'id',
      childrenColumnName: 'children',
      expandedKeySet: new Set(allKeys),
      sort: undefined,
      sortableKeys: new Set(),
      maxDepth: 12,
    });
    expect(clamped.hasInvalidKeys).toBe(false);
    // depth 0..12 共 13 层节点，第 12 层节点的 children 被安全截断不继续递归
    expect(clamped.entries.length).toBe(13);
    expect(clamped.entries.at(-1)?.depth).toBe(12);
    expect(clamped.entries.at(-1)?.hasChildren).toBe(false);

    // 多层级同级排序验证：父级与子级各自独立按 budget 降序排列且父子从属关系保持不变
    const unsortedTree = [
      {
        id: 'p-small',
        name: 'Parent Small',
        budget: 100,
        children: [
          { id: 'c-1', name: 'Child 10', budget: 10 },
          { id: 'c-2', name: 'Child 90', budget: 90 },
        ],
      },
      {
        id: 'p-large',
        name: 'Parent Large',
        budget: 500,
        children: [
          { id: 'c-3', name: 'Child 20', budget: 20 },
          { id: 'c-4', name: 'Child 80', budget: 80 },
        ],
      },
    ];
    const sorted = flattenVirtualTreeRows({
      items: unsortedTree,
      rowKey: 'id',
      childrenColumnName: 'children',
      expandedKeySet: new Set(['p-small', 'p-large']),
      sort: { key: 'budget', direction: 'desc' },
      sortableKeys: new Set(['budget']),
    });
    expect(sorted.entries.map((e) => e.rawId)).toEqual(['p-large', 'c-4', 'c-3', 'p-small', 'c-2', 'c-1']);

    // 顶层重复键与嵌套非法对象键均触发 hasInvalidKeys 保护
    const duplicateTop = flattenVirtualTreeRows({
      items: [{ id: 'dup', name: 'A' }, { id: 'dup', name: 'B' }],
      rowKey: 'id',
      childrenColumnName: 'children',
      expandedKeySet: new Set(),
      sort: undefined,
      sortableKeys: new Set(),
    });
    expect(duplicateTop.hasInvalidKeys).toBe(true);
    expect(duplicateTop.entries).toHaveLength(0);

    const invalidNestedKey = flattenVirtualTreeRows({
      items: [{ id: 'root-ok', children: [{ id: { corrupted: true }, name: 'Bad Child' }] }],
      rowKey: 'id',
      childrenColumnName: 'children',
      expandedKeySet: new Set(['root-ok']),
      sort: undefined,
      sortableKeys: new Set(),
    });
    expect(invalidNestedKey.hasInvalidKeys).toBe(true);
    expect(invalidNestedKey.entries).toHaveLength(0);
  });

  it('synchronizes 64-column horizontal virtualization, pinned left/right columns, and sticky summary footer scrollLeft', async () => {
    const wideColumns: VirtualTableColumn[] = [
      { key: 'pinned_id', label: 'ID', width: '100px', fixed: 'left' },
      { key: 'pinned_name', label: 'Account', width: '140px', fixed: 'left' },
      ...Array.from({ length: 60 }, (_, idx): VirtualTableColumn => ({
        key: `m_${idx}`,
        label: `Metric ${idx}`,
        width: '120px',
        align: 'right',
      })),
      { key: 'pinned_total', label: 'Row Total', width: '130px', fixed: 'right', align: 'right' },
      { key: 'pinned_status', label: 'Status', width: '110px', fixed: 'right' },
    ];
    expect(wideColumns.length).toBe(64);

    const rows = Array.from({ length: 200 }, (_, rIdx) => {
      const rec: Record<string, unknown> = {
        id: `acct-${rIdx}`,
        pinned_id: `ACCT-${rIdx}`,
        pinned_name: `Enterprise ${rIdx}`,
        pinned_total: rIdx * 100,
        pinned_status: 'ACTIVE',
      };
      for (let c = 0; c < 60; c += 1) {
        rec[`m_${c}`] = rIdx + c;
      }
      return rec;
    });

    const summaryRecord: Record<string, string | number> = {
      pinned_id: 'SUM',
      pinned_name: '200 Accounts',
      pinned_total: '1,990,000',
      pinned_status: 'OK',
    };
    for (let c = 0; c < 60; c += 1) {
      summaryRecord[`m_${c}`] = `Σ${c}`;
    }

    const { container } = render(VirtualTable, {
      items: rows,
      columns: wideColumns,
      columnVirtualization: true,
      columnOverscan: 2,
      height: 320,
      itemHeight: 40,
      ariaLabel: 'Wide 64-Col Summary Grid',
      summary: () => summaryRecord,
    });

    const summaryWrapper = screen.getByTestId('virtual-table-summary');
    const summaryRow = screen.getByTestId('virtual-table-summary-row');

    // 64 列总宽中，吸底汇总行只挂载左冻结(2) + 右冻结(2) + 当前视口中心虚拟窗口列（总单元格数严格 <= 18）
    const initialSummaryCells = summaryRow.querySelectorAll('[data-virtual-summary-cell]');
    expect(initialSummaryCells.length).toBeLessThanOrEqual(18);
    expect(summaryRow.querySelector('[data-virtual-summary-cell="pinned_id"]')?.textContent).toBe('SUM');
    expect(summaryRow.querySelector('[data-virtual-summary-cell="pinned_total"]')?.textContent).toBe('1,990,000');
    expect(summaryRow.querySelector('[data-virtual-summary-cell="m_0"]')?.textContent).toBe('Σ0');
    expect(summaryRow.querySelector('[data-virtual-summary-cell="m_45"]')).toBeNull();

    // 横向滚动 2,880px（约第 24 个中心指标列 m_24 处），验证表头、虚拟表体与吸底汇总行同步滚动对齐
    const viewport = screen.getByTestId('virtual-table-viewport');
    Object.defineProperty(viewport, 'clientWidth', { value: 960, configurable: true });
    Object.defineProperty(viewport, 'scrollLeft', { value: 2_880, writable: true });
    await fireEvent.scroll(viewport);
    flushSync();

    expect(summaryWrapper.scrollLeft).toBe(2_880);
    const scrolledSummaryCells = summaryRow.querySelectorAll('[data-virtual-summary-cell]');
    expect(scrolledSummaryCells.length).toBeLessThanOrEqual(18);

    // 左右冻结汇总列始终常驻，且中心窗口已切换到 m_24 附近并卸载首部 m_0
    expect(summaryRow.querySelector('[data-virtual-summary-cell="pinned_id"]')?.textContent).toBe('SUM');
    expect(summaryRow.querySelector('[data-virtual-summary-cell="pinned_status"]')?.textContent).toBe('OK');
    expect(summaryRow.querySelector('[data-virtual-summary-cell="m_0"]')).toBeNull();
    expect(summaryRow.querySelector('[data-virtual-summary-cell="m_24"]')?.textContent).toBe('Σ24');

    // 验证表体可见行的中心虚拟列集合与吸底汇总行完全一一对齐
    const firstVisibleBodyRow = container.querySelector('[data-virtual-row-index="0"]');
    const bodyColKeys = [...(firstVisibleBodyRow?.querySelectorAll('[data-virtual-cell]') ?? [])].map((el) =>
      el.getAttribute('data-virtual-cell'),
    );
    const summaryColKeys = [...scrolledSummaryCells].map((el) =>
      el.getAttribute('data-virtual-summary-cell'),
    );
    expect(summaryColKeys).toEqual(bodyColKeys);
  });
});
