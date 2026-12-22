import { flushSync, mount, unmount } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import DateRangePanel from './DateRangePanel.svelte';
import TreeTable from './TreeTable.svelte';
import TreeTransfer from './TreeTransfer.svelte';
import {
  compileMultiLevelTreeTableHeaders,
  computeVirtualClampedCellMergeMatrix,
  convertCivilToZonedInstant,
  isDateOutsideAnchorRollingWindow,
  projectTreeCheckedStrategyKeys,
  resolveRangeTimezoneLock,
  type CanonicalZonedInstant,
} from '../horizon9-exports.js';

describe('Horizon-10 P1: DateRange timezone lock & TreeTable/TreeTransfer engines (h10-5 & h10-6)', () => {
  it('h10-5: locks timezone / utcOffset with precedence, renders badge, enforces rolling anchor window, and emits canonical UTC instants', () => {
    // utcOffset takes precedence over timezone
    const lock = resolveRangeTimezoneLock({ timezone: 'America/New_York', utcOffset: 9 });
    expect(lock.active).toBe(true);
    expect(lock.offsetMinutes).toBe(540);
    expect(lock.formattedOffset).toBe('+09:00');
    expect(lock.badgeLabel).toBe('UTC+09:00');

    const instant = convertCivilToZonedInstant('2026-12-22T09:00:00', { utcOffset: 9 });
    expect(instant?.isoWithOffset).toBe('2026-12-22T09:00:00+09:00');
    expect(instant?.utcIso).toBe('2026-12-22T00:00:00.000Z');

    expect(isDateOutsideAnchorRollingWindow('2026-12-30', '2026-12-22', { maxSpanDays: 7 })).toBe(true);
    expect(isDateOutsideAnchorRollingWindow('2026-12-25', '2026-12-22', { maxSpanDays: 7 })).toBe(false);

    const host = document.createElement('div');
    document.body.appendChild(host);
    const canonicalSpy = vi.fn<(r: { start: CanonicalZonedInstant | null; end: CanonicalZonedInstant | null }) => void>();
    const applySpy = vi.fn();

    const instance = mount(DateRangePanel, {
      target: host,
      props: {
        value: { start: '2026-12-10', end: '2026-12-12' },
        mode: 'date',
        valueMode: 'civil',
        timezone: 'Asia/Tokyo',
        maxSpanDays: 3,
        presetAllowed: () => true,
        locale: 'zh-CN',
        onCanonicalUtcChange: canonicalSpy,
        onapply: applySpy,
        onclear: () => undefined,
      },
    });
    flushSync();

    const badge = host.querySelector('[data-range-timezone-badge]');
    expect(badge?.textContent).toContain('Asia/Tokyo');

    // Click first date anchor 2026-12-10
    const anchorBtn = host.querySelector<HTMLButtonElement>('button[data-day-iso="2026-12-10"]:not([data-outside])');
    anchorBtn?.click();
    flushSync();

    // 2026-12-15 exceeds maxSpanDays=3 relative to 2026-12-10 and must be dynamically disabled
    const outsideWindowBtn = host.querySelector<HTMLButtonElement>('button[data-day-iso="2026-12-15"]:not([data-outside])');
    expect(outsideWindowBtn?.disabled).toBe(true);

    // 2026-12-12 is within 3 days and commits canonical UTC instants
    const insideWindowBtn = host.querySelector<HTMLButtonElement>('button[data-day-iso="2026-12-12"]:not([data-outside])');
    expect(insideWindowBtn?.disabled).toBe(false);
    insideWindowBtn?.click();
    flushSync();

    expect(applySpy).toHaveBeenCalledWith({ start: '2026-12-10', end: '2026-12-12' });
    expect(canonicalSpy).toHaveBeenCalledTimes(1);
    const emitted = canonicalSpy.mock.calls[0]?.[0];
    expect(emitted?.start?.isoWithOffset).toBe('2026-12-10T00:00:00+09:00');
    expect(emitted?.end?.isoWithOffset).toBe('2026-12-12T23:59:59+09:00');

    void unmount(instance);
    host.remove();
  });

  it('h10-6: compiles multi-level grouped sticky headers, clamps virtual cell merges safely, and projects checkedStrategy in O(N)', () => {
    const columns = [
      { key: 'dept', label: 'Department' },
      {
        key: 'metrics',
        label: 'Quarterly Metrics',
        children: [
          {
            key: 'hc',
            label: 'Headcount',
            onCell: (_rec: Record<string, unknown>, idx: number) => (idx === 0 ? { rowSpan: 10 } : undefined),
          },
          { key: 'budget', label: 'Budget' },
        ],
      },
    ];

    const compiled = compileMultiLevelTreeTableHeaders(columns);
    expect(compiled.maxDepth).toBe(2);
    expect(compiled.leafColumns.map((c) => c.key)).toEqual(['dept', 'hc', 'budget']);
    expect(compiled.headerRows[0]?.[0]?.rowSpan).toBe(2);
    expect(compiled.headerRows[0]?.[1]?.colSpan).toBe(2);

    // Virtual window with 2 visible rows must clamp rowSpan=10 down to 2 so spacer rows are untouched
    const matrix = computeVirtualClampedCellMergeMatrix(
      [
        { record: { id: 1, dept: 'Platform', hc: 42, budget: '1.2M' }, globalIndex: 0 },
        { record: { id: 2, dept: 'Runtime', hc: 42, budget: '0.8M' }, globalIndex: 1 },
      ],
      compiled.leafColumns,
    );
    expect(matrix[0]?.[1]).toEqual({ skip: false, rowSpan: 2, colSpan: 1 });
    expect(matrix[1]?.[1]).toEqual({ skip: true, rowSpan: 0, colSpan: 0 });

    // Mount TreeTable with multi-level headers and virtualized cell merge
    const tableHost = document.createElement('div');
    document.body.appendChild(tableHost);
    const tableInst = mount(TreeTable, {
      target: tableHost,
      props: {
        virtualized: true,
        height: 200,
        rowHeight: 40,
        columns,
        data: [
          { id: 'r1', dept: 'Engineering', hc: 120, budget: '5M' },
          { id: 'r2', dept: 'Design', hc: 30, budget: '1M' },
        ],
      },
    });
    flushSync();

    const thead = tableHost.querySelector('thead');
    expect(thead?.getAttribute('data-header-depth')).toBe('2');
    expect(thead?.querySelectorAll('tr').length).toBe(2);
    const mergedCell = tableHost.querySelector('td[data-merged-rowspan]');
    expect(mergedCell?.getAttribute('data-merged-rowspan')).toBe('2');

    void unmount(tableInst);
    tableHost.remove();

    // TreeTransfer checkedStrategy: 'all' | 'parent' | 'child'
    interface OrgNode {
      id: string;
      title: string;
      children?: OrgNode[] | undefined;
      [key: string]: unknown;
    }
    const orgTree: OrgNode[] = [
      {
        id: 'org-1',
        title: 'R&D',
        children: [
          { id: 'team-1', title: 'Core', children: [{ id: 'u-1', title: 'Alice' }, { id: 'u-2', title: 'Bob' }] },
          { id: 'team-2', title: 'Infra', children: [{ id: 'u-3', title: 'Carol' }] },
        ],
      },
    ];
    const checkedFullTeam1 = ['team-1', 'u-1', 'u-2'];
    expect(
      projectTreeCheckedStrategyKeys(checkedFullTeam1, orgTree, {
        strategy: 'parent',
        getKey: (n) => n.id,
        getChildren: (n) => n.children,
      }),
    ).toEqual(['team-1']);
    expect(
      projectTreeCheckedStrategyKeys(checkedFullTeam1, orgTree, {
        strategy: 'child',
        getKey: (n) => n.id,
        getChildren: (n) => n.children,
      }),
    ).toEqual(['u-1', 'u-2']);
    expect(
      projectTreeCheckedStrategyKeys(checkedFullTeam1, orgTree, {
        strategy: 'all',
        getKey: (n) => n.id,
        getChildren: (n) => n.children,
      }),
    ).toEqual(['team-1', 'u-1', 'u-2']);

    // Verify TreeTransfer component honors checkedStrategy="parent"
    const transferHost = document.createElement('div');
    document.body.appendChild(transferHost);
    const changeSpy = vi.fn();
    const transferInst = mount(TreeTransfer, {
      target: transferHost,
      props: {
        treeData: orgTree,
        checkedStrategy: 'parent',
        onChange: changeSpy,
      },
    }) as { moveToRight: () => void };
    flushSync();

    // Click team-1 checkbox in left pane
    const checkboxes = transferHost.querySelectorAll<HTMLButtonElement>('[data-transfer-pane="left"] [role="checkbox"]');
    checkboxes[1]?.click();
    flushSync();
    transferInst.moveToRight();
    flushSync();

    expect(changeSpy).toHaveBeenCalledWith(['team-1'], 'right', ['team-1']);

    void unmount(transferInst);
    transferHost.remove();
  });
});
