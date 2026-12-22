import { describe, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import EditableTable from './components/EditableTable.svelte';
import ThemeDesignLabPanel from './components/ThemeDesignLabPanel.svelte';
import { runFieldValidationDetailed } from './components/form-context.svelte.js';
import {
  addDecimalStrings,
  clampDecimalString,
  compareDecimalStrings,
  computeEditableVirtualWindow,
  computeTableRangeAggregations,
  createChunkedUploadTask,
  extractClipboardUploadFiles,
  extractDroppedDirectoryFiles,
  formatDecimalFixed,
  getBatchedResizeObserverStats,
  multiplyDecimalStrings,
  observeBatchedResize,
  serializeTableRangeClipboard,
  subtractDecimalStrings,
  validateAllEditableTableRows,
} from './v6-exports.js';

describe('Horizon-7 P1-P2 — Virtualized EditableTable, Rectangular Cell Range Aggregations, High-Precision Decimal & Upload Tasks, rAF Resize Batcher & Live Multi-Template DesignLab', () => {
  it('h7-5: windows 1,500+ editable rows virtually, validates off-screen rows in memory, and scrolls to first invalid row', async () => {
    const dataset = Array.from({ length: 1500 }, (_, i) => ({
      id: `ROW-${i}`,
      sku: i === 1120 ? '' : `SKU-${i}`,
      qty: i === 1120 ? -5 : 10 + (i % 50),
    }));

    const columns = [
      { key: 'sku', label: 'SKU', required: true },
      { key: 'qty', label: 'Quantity', type: 'number' as const, min: 0 },
    ];

    const win = computeEditableVirtualWindow({
      totalRows: dataset.length,
      scrollTop: 0,
      viewportHeight: 360,
      rowHeight: 40,
      overscan: 3,
      enabled: true,
    });
    expect(win.enabled).toBe(true);
    expect(win.endIndex - win.startIndex).toBeLessThan(20);
    expect(win.bottomSpacerPx).toBeGreaterThan(50_000);

    // Full-dataset off-screen validation catches invalid row 1120 even when unmounted
    const report = await validateAllEditableTableRows({
      rows: dataset,
      columns,
      rowKey: 'id',
    });
    expect(report.valid).toBe(false);
    expect(report.firstInvalidRowIndex).toBe(1120);
    expect(report.firstInvalidRowKey).toBe('ROW-1120');
    expect(report.firstInvalidColKey).toBe('sku');

    const host = document.createElement('div');
    document.body.appendChild(host);
    const tableInstance = mount(EditableTable, {
      target: host,
      props: {
        columns,
        data: dataset,
        rowKey: 'id',
        virtual: true,
        virtualRowHeight: 40,
        virtualViewportHeight: 320,
      },
    }) as { validateAllRows: () => Promise<boolean>; scrollToRow: (idx: number) => void };
    flushSync();

    // Only virtual window rows are mounted in DOM (< 25 tr elements vs 1500 rows)
    const mountedDataRows = host.querySelectorAll('tr[data-editable-row-id]');
    expect(mountedDataRows.length).toBeLessThan(25);

    const isValid = await tableInstance.validateAllRows();
    flushSync();
    expect(isValid).toBe(false);
    // After validateAllRows(), table automatically scrolled virtual window to center row 1120!
    expect(host.querySelector('tr[data-editable-row-id="ROW-1120"]')).not.toBeNull();

    void unmount(tableInstance);
    host.remove();
  });

  it('h7-6: computes Kahan-accurate rectangular cell range aggregations and serializes header-aware TSV & Markdown', () => {
    const records = [
      { id: '1', region: 'APAC', q1: 0.1, q2: 0.2, note: 'On track' },
      { id: '2', region: 'EMEA', q1: '$1,200.50', q2: '799.50', note: 'Expanded' },
      { id: '3', region: 'AMER', q1: 300, q2: 700, note: 'Steady' },
    ];
    const cols = [
      { id: 'region', label: 'Region' },
      { id: 'q1', label: 'Q1 Revenue' },
      { id: 'q2', label: 'Q2 Revenue' },
    ];
    const range = {
      anchor: { rowIndex: 2, colIndex: 2 },
      focus: { rowIndex: 0, colIndex: 1 },
    };

    const agg = computeTableRangeAggregations(
      records,
      cols.map((c) => c.id),
      range,
    );
    expect(agg).not.toBeNull();
    expect(agg?.cellCount).toBe(6);
    expect(agg?.numericCount).toBe(6);
    expect(agg?.sum).toBe(3000.3);
    expect(agg?.min).toBe(0.1);
    expect(agg?.max).toBe(1200.5);

    const md = serializeTableRangeClipboard(records, cols, range, { format: 'markdown' });
    expect(md).toContain('| Q1 Revenue | Q2 Revenue |');
    expect(md).toContain('| 0.1 | 0.2 |');

    const tsvWithHeaders = serializeTableRangeClipboard(records, cols, range, {
      format: 'tsv',
      includeHeaders: true,
    });
    expect(tsvWithHeaders.split('\n')[0]).toBe('Q1 Revenue\tQ2 Revenue');
  });

  it('h7-7: preserves >53-bit high-precision decimal arithmetic & Form validation and runs resumable chunked uploads', async () => {
    // IEEE-754 float fails both 0.1 + 0.2 and 9007199254740993.01 > 9007199254740992.99
    expect(addDecimalStrings('0.1', '0.2')).toBe('0.3');
    expect(addDecimalStrings('9007199254740993.000001', '0.000002')).toBe('9007199254740993.000003');
    expect(subtractDecimalStrings('1000000000000000000.50', '0.75')).toBe('999999999999999999.75');
    expect(multiplyDecimalStrings('1234567890123456789.12', '2')).toBe('2469135780246913578.24');
    expect(compareDecimalStrings('9007199254740993.01', '9007199254740993.00')).toBe(1);
    expect(clampDecimalString('9007199254740999.99', { max: '9007199254740995.00' })).toBe('9007199254740995.00');
    expect(formatDecimalFixed('18.456', 2)).toBe('18.46');

    // Form rule validation with stringMode / decimal type preserves 64-bit+ precision
    const validHighPrecision = await runFieldValidationDetailed(
      '9007199254740993.05',
      { amount: '9007199254740993.05' },
      [{ type: 'decimal', minDecimal: '9007199254740993.01', maxDecimal: '9007199254740993.10' }],
      true,
      'Ledger Amount',
    );
    expect(validHighPrecision.error).toBeUndefined();

    const outOfRangeHighPrecision = await runFieldValidationDetailed(
      '9007199254740993.00',
      { amount: '9007199254740993.00' },
      [{ type: 'number', stringMode: true, minDecimal: '9007199254740993.01' }],
      true,
      'Ledger Amount',
    );
    expect(outOfRangeHighPrecision.error).toContain('9007199254740993.01');

    // Clipboard screenshot filename normalization & directory drop traversal
    const unnamedPng = new File([new Uint8Array([1, 2, 3])], 'image.png', { type: 'image/png' });
    const pasted = extractClipboardUploadFiles(
      { items: [{ kind: 'file', getAsFile: () => unnamedPng }], files: [unnamedPng] } as unknown as DataTransfer,
      { fallbackFilenamePrefix: 'clip', nowMs: 1700000000000 },
    );
    expect(pasted[0]?.name).toBe('clip-1700000000000-0.png');

    let readBatchCount = 0;
    const fakeDirTransfer = {
      items: [
        {
          webkitGetAsEntry: () => ({
            isDirectory: true,
            name: 'invoices',
            createReader: () => ({
              readEntries: (cb: (entries: unknown[]) => void) => {
                readBatchCount += 1;
                if (readBatchCount === 1) {
                  cb([
                    {
                      isFile: true,
                      name: 'q4.pdf',
                      file: (ok: (f: File) => void) => ok(new File(['pdf'], 'q4.pdf', { type: 'application/pdf' })),
                    },
                  ]);
                } else {
                  cb([]);
                }
              },
            }),
          }),
        },
      ],
    } as unknown as DataTransfer;
    const dirFiles = await extractDroppedDirectoryFiles(fakeDirTransfer);
    expect(dirFiles).toHaveLength(1);
    expect(dirFiles[0]?.relativePath).toBe('invoices/q4.pdf');

    // Pausable & resumable chunked upload task with server-probed instant skip
    const payload = new Blob([new Uint8Array(5 * 1024)]);
    const uploadedIndices: number[] = [];
    const task = createChunkedUploadTask({
      file: payload,
      fileId: 'ledger-dump',
      chunkSizeBytes: 1024,
      probeUploadedChunks: async () => [0, 1],
      uploadChunk: async ({ chunkIndex }) => {
        uploadedIndices.push(chunkIndex);
        if (chunkIndex === 2) {
          task.pause();
        }
      },
    });

    const pausedState = await task.start();
    expect(pausedState.status).toBe('paused');
    expect(uploadedIndices).toEqual([2]);

    const doneState = await task.resume();
    expect(doneState.status).toBe('completed');
    expect(doneState.percent).toBe(100);
    expect(uploadedIndices).toEqual([2, 3, 4]);
  });

  it('h7-10: shares a single rAF ResizeObserver across subscribers and renders Light/Dark/Compact Multi-Template Split Sandbox', () => {
    const elA = document.createElement('div');
    const elB = document.createElement('div');
    const cbA = vi.fn();
    const cbB = vi.fn();

    const unsubA = observeBatchedResize(elA, cbA);
    const unsubB = observeBatchedResize(elB, cbB);
    const stats = getBatchedResizeObserverStats();
    expect(stats.observedElementCount).toBe(2);
    expect(stats.totalSubscriberCount).toBe(2);

    unsubA();
    unsubB();
    expect(getBatchedResizeObserverStats().observedElementCount).toBe(0);
    expect(getBatchedResizeObserverStats().hasActiveSingleton).toBe(false);

    // Live Multi-Template Split Sandbox inside ThemeDesignLabPanel
    const labHost = document.createElement('div');
    document.body.appendChild(labHost);
    const lab = mount(ThemeDesignLabPanel, {
      target: labHost,
      props: { brandColor: '#0ea5e9', autoClampContrast: true },
    });
    flushSync();

    const sandbox = labHost.querySelector('[data-testid="designlab-live-page-sandbox"]');
    expect(sandbox).not.toBeNull();
    expect(labHost.querySelector('[data-testid="designlab-sandbox-pane-light"]')).not.toBeNull();
    expect(labHost.querySelector('[data-testid="designlab-sandbox-pane-dark"]')).not.toBeNull();
    expect(labHost.querySelector('[data-testid="designlab-sandbox-pane-compact"]')).not.toBeNull();

    const tableTab = labHost.querySelector<HTMLButtonElement>('[data-testid="designlab-template-tab-table-crud"]');
    tableTab?.click();
    flushSync();
    expect(sandbox?.getAttribute('data-active-template')).toBe('table-crud');
    expect(sandbox?.textContent).toContain('#ORD-901');

    void unmount(lab);
    labHost.remove();
  });
});
