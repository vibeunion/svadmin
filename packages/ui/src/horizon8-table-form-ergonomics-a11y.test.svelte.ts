import { describe, expect, it, vi } from 'vitest';
import {
  autoMeasureColumnWidths,
  buildGroupedSubtotalRows,
  computeDigitPreservingCaretOffset,
  createAsyncValidationCoordinator,
  createCursorPaginationController,
  createStableFormListKeyTracker,
  decodeCompressedTableViewPermalink,
  detectFormDependencyCycles,
  encodeCompressedTableViewPermalink,
  evaluateNumericWheelGuard,
  isCrossMidnightRangeTimeAllowed,
  isIntermediateNumericDraft,
  parsePastedDateOrRangeText,
  remapIndexedFieldErrorsOnMove,
  remapIndexedFieldErrorsOnRemove,
  serializeStreamingCsvChunks,
  stepDateTimeSpinbuttonSegment,
  streamParseCsvChunks,
} from './v6-exports.js';

describe('Horizon-8 P1 (@svadmin/ui): h8-5..h8-7', () => {
  it('h8-5: createCursorPaginationController maintains history stack and resets cleanly on query signature mutation', () => {
    const ctrl = createCursorPaginationController('status=open&sort=id:desc');
    expect(ctrl.getSnapshot().canGoPrevious).toBe(false);
    expect(ctrl.getSnapshot().canGoNext).toBe(false);

    ctrl.setNextCursor('cur_page_2');
    expect(ctrl.getSnapshot().canGoNext).toBe(true);

    const p2 = ctrl.goNext();
    expect(p2.currentCursor).toBe('cur_page_2');
    expect(p2.pageIndex).toBe(2);
    expect(p2.canGoPrevious).toBe(true);

    ctrl.setNextCursor('cur_page_3');
    const p3 = ctrl.goNext();
    expect(p3.currentCursor).toBe('cur_page_3');
    expect(p3.pageIndex).toBe(3);

    const backToP2 = ctrl.goPrevious();
    expect(backToP2.currentCursor).toBe('cur_page_2');
    expect(backToP2.nextCursor).toBe('cur_page_3');

    // Changing filter/sort must wipe stale cursor stack
    expect(ctrl.syncQuerySignature('status=closed&sort=id:desc')).toBe(true);
    expect(ctrl.getSnapshot()).toEqual({
      currentCursor: null,
      nextCursor: null,
      historyStack: [],
      pageIndex: 1,
      canGoPrevious: false,
      canGoNext: false,
    });
  });

  it('h8-5: autoMeasureColumnWidths, buildGroupedSubtotalRows (Kahan), and compressed view permalinks round-trip cleanly', async () => {
    const rows = [
      { id: 1, region: 'APAC', team: 'Core', amount: 0.1 },
      { id: 2, region: 'APAC', team: 'Core', amount: 0.2 },
      { id: 3, region: 'EMEA', team: 'Enterprise Transformation Group', amount: 100.4 },
    ];
    const widths = autoMeasureColumnWidths(
      [
        { key: 'id', label: 'ID', minWidth: 56 },
        { key: 'team', label: 'Team', hasSortOrFilterIcon: true },
      ],
      rows,
    );
    expect(widths['id']).toBeGreaterThanOrEqual(56);
    expect(widths['team']).toBeGreaterThan(widths['id'] ?? 0);

    const grouped = buildGroupedSubtotalRows(rows, {
      groupBy: ['region'],
      numericFields: ['amount'],
    });
    const apacSubtotal = grouped.find(
      (r) => r.kind === 'group-subtotal' && r.groupValue === 'APAC',
    );
    expect(apacSubtotal?.kind === 'group-subtotal' && apacSubtotal.totals['amount']).toBe(0.3);
    const grandTotal = grouped.at(-1);
    expect(grandTotal?.kind === 'grand-total' && grandTotal.totals['amount']).toBe(100.7);

    const token = await encodeCompressedTableViewPermalink({
      filters: { region: 'APAC', deprecatedCol: 'x' },
      sorters: [{ field: 'amount', order: 'desc' }],
      columnOrder: ['id', 'region', 'amount', 'deprecatedCol'],
      columnWidths: { region: 140, deprecatedCol: 99 },
      density: 'compact',
    });
    expect(token.length).toBeLessThan(350);

    const decoded = await decodeCompressedTableViewPermalink(token, {
      allowedColumnKeys: ['id', 'region', 'amount'],
    });
    expect(decoded).toEqual({
      filters: { region: 'APAC' },
      sorters: [{ field: 'amount', order: 'desc' }],
      columnOrder: ['id', 'region', 'amount'],
      columnWidths: { region: 140 },
      density: 'compact',
    });
  });

  it('h8-5: streamParseCsvChunks & serializeStreamingCsvChunks preserve stringMode precision without IEEE-754 truncation', async () => {
    const columns = [
      { key: 'orderId', label: 'Order ID', kind: 'string' as const },
      { key: 'amount', label: 'Amount', kind: 'decimal-string' as const },
      { key: 'active', label: 'Active', kind: 'boolean' as const },
    ];
    const sourceRows = [
      { orderId: '9007199254740999123', amount: '123456789012345678.987654', active: true },
      { orderId: '9007199254740999124', amount: '0.00000042', active: false },
    ];

    let csvOut = '';
    for await (const chunk of serializeStreamingCsvChunks(sourceRows, columns, { chunkSize: 1 })) {
      csvOut += chunk;
    }

    const parsed = await streamParseCsvChunks(csvOut, { columns, chunkSize: 1 });
    expect(parsed).toEqual(sourceRows);
  });

  it('h8-6: remaps FormList error paths on drag-reorder/remove, detects cross-field dependency cycles, and cancels stale async validations', async () => {
    const tracker = createStableFormListKeyTracker<{ name: string }>('item');
    const rowA = { name: 'Alpha' };
    const rowB = { name: 'Beta' };
    const keysBefore = tracker.getKeys([rowA, rowB]);
    const keysAfterSwap = tracker.getKeys([rowB, rowA]);
    expect(keysAfterSwap[0]).toBe(keysBefore[1]);
    expect(keysAfterSwap[1]).toBe(keysBefore[0]);

    const errors = {
      'lines.0.price': 'Price must be positive',
      'lines[2].qty': 'Exceeds stock',
      'header.title': 'Required',
    };
    const moved = remapIndexedFieldErrorsOnMove(errors, 'lines', 0, 2);
    expect(moved).toEqual({
      'lines.2.price': 'Price must be positive',
      'lines[1].qty': 'Exceeds stock',
      'header.title': 'Required',
    });

    const removed = remapIndexedFieldErrorsOnRemove(moved, 'lines', 1);
    expect(removed).toEqual({
      'lines.1.price': 'Price must be positive',
      'header.title': 'Required',
    });

    const cycleReport = detectFormDependencyCycles({
      netAmount: ['taxAmount'],
      taxAmount: ['grossAmount'],
      grossAmount: ['netAmount'],
    });
    expect(cycleReport.hasCycle).toBe(true);
    expect(cycleReport.cyclePaths.length).toBeGreaterThan(0);

    const acyclicReport = detectFormDependencyCycles({
      total: ['subtotal', 'tax'],
      tax: ['subtotal'],
    });
    expect(acyclicReport.hasCycle).toBe(false);

    vi.useFakeTimers();
    try {
      const coord = createAsyncValidationCoordinator();
      let firstSignalAborted = false;
      const pFirst = coord.runFieldValidation('sku', async (signal) => {
        signal.addEventListener('abort', () => {
          firstSignalAborted = true;
        });
        await new Promise((r) => setTimeout(r, 100));
        return 'SKU taken (old)';
      });
      const pSecond = coord.runFieldValidation('sku', async () => {
        await new Promise((r) => setTimeout(r, 20));
        return null;
      });
      expect(firstSignalAborted).toBe(true);
      await vi.advanceTimersByTimeAsync(120);
      expect((await pFirst).stale).toBe(true);
      expect(await pSecond).toEqual({ stale: false, result: null });
    } finally {
      vi.useRealTimers();
    }
  });

  it('h8-7: guards NumericInput wheel mutations, restores digit caret across thousands formatting, steps date segments, and validates cross-midnight ranges', () => {
    // Default B2B safety: changeOnWheel=false blocks mutation even when focused
    expect(
      evaluateNumericWheelGuard({
        changeOnWheel: false,
        isFocused: true,
        disabled: false,
        readonly: false,
        deltaY: -120,
      }),
    ).toEqual({ blockMutation: true, stepDelta: 0 });

    // Opt-in changeOnWheel=true steps cleanly
    expect(
      evaluateNumericWheelGuard({
        changeOnWheel: true,
        isFocused: true,
        disabled: false,
        readonly: false,
        deltaY: -120,
      }),
    ).toEqual({ blockMutation: false, stepDelta: 1 });

    expect(isIntermediateNumericDraft('-')).toBe(true);
    expect(isIntermediateNumericDraft('12.')).toBe(true);

    // Mid-number edit: user typed '5' after '1,23' -> raw '1,235456' with caret at index 5 (after '5', 4 digits before caret)
    // Formatted becomes '$ 1,235,456' -> caret must sit right after '5' (index 7), never jump to index 11!
    const nextCaret = computeDigitPreservingCaretOffset('1,235456', 5, '$ 1,235,456');
    expect('$ 1,235,456'.slice(0, nextCaret)).toBe('$ 1,235');

    // Month-end day clamping on spinbutton step
    expect(stepDateTimeSpinbuttonSegment('2026-01-31T22:30', 'month', 1)).toBe('2026-02-28T22:30');
    expect(parsePastedDateOrRangeText('2026/12/22 22:00 ~ 2026/12/23 06:00')).toEqual({
      kind: 'range',
      start: '2026-12-22T22:00',
      end: '2026-12-23T06:00',
    });

    // Cross-midnight shift (22:00 -> next-day 06:00) is valid, whereas same-day 22:00 -> 06:00 is rejected!
    expect(
      isCrossMidnightRangeTimeAllowed({
        startDate: '2026-12-22',
        startTime: '22:00',
        endDate: '2026-12-23',
        endTime: '06:00',
      }),
    ).toBe(true);
    expect(
      isCrossMidnightRangeTimeAllowed({
        startDate: '2026-12-22',
        startTime: '22:00',
        endDate: '2026-12-22',
        endTime: '06:00',
      }),
    ).toBe(false);
  });
});
