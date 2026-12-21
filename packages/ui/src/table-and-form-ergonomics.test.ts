import { describe, expect, it } from 'vitest';
import {
  applyFormInboundConverters,
  applyFormSubmitTransforms,
  type ProFieldTransformMap,
} from './components/auto-form-pro-utils.js';
import {
  isElementTextTruncated,
  resolveUnifiedTableCapabilities,
  tableOverflowDelegate,
} from './table-ergonomics.js';

describe('@svadmin/ui unified table ergonomics & ProForm bidirectional field transforms', () => {
  it('converges virtual, editable, tree, summary, and pinned flags into a deterministic execution plan', () => {
    const densePlan = resolveUnifiedTableCapabilities({
      rowCount: 1500,
      editable: true,
      summary: true,
      pinnedLeftCount: 2,
    });
    expect(densePlan.useVirtualRows).toBe(true);
    expect(densePlan.useInlineEditor).toBe(true);
    expect(densePlan.useSummaryFooter).toBe(true);
    expect(densePlan.hasPinnedColumns).toBe(true);
    expect(densePlan.keyboardFocusMode).toBe('grid');
    expect(densePlan.useDelegatedOverflowTooltip).toBe(true);

    const smallPlan = resolveUnifiedTableCapabilities({ rowCount: 25 });
    expect(smallPlan.useVirtualRows).toBe(false);
    expect(smallPlan.keyboardFocusMode).toBe('row');
  });

  it('mounts a single delegated overflow tooltip lazily only when a cell is genuinely truncated', () => {
    const table = document.createElement('div');
    const cell = document.createElement('div');
    cell.setAttribute('data-ellipsis-cell', 'true');
    cell.textContent = 'Long military specification identifier GJB-33A-2026-lot-991';
    Object.defineProperty(cell, 'clientWidth', { value: 80, configurable: true });
    Object.defineProperty(cell, 'scrollWidth', { value: 240, configurable: true });
    Object.defineProperty(cell, 'clientHeight', { value: 20, configurable: true });
    Object.defineProperty(cell, 'scrollHeight', { value: 20, configurable: true });
    table.appendChild(cell);
    document.body.appendChild(table);

    expect(isElementTextTruncated(cell)).toBe(true);
    const handle = tableOverflowDelegate(table, { maxTooltipWidthPx: 280 });
    cell.dispatchEvent(new MouseEvent('pointerover', { bubbles: true }));

    const tip = document.querySelector<HTMLElement>('[data-slot="table-delegated-overflow-tooltip"]');
    expect(tip).not.toBeNull();
    expect(tip?.textContent).toContain('GJB-33A-2026-lot-991');
    expect(tip?.style.display).toBe('block');

    handle.destroy();
    expect(document.querySelector('[data-slot="table-delegated-overflow-tooltip"]')).toBeNull();
    table.remove();
  });

  it('hydrates inbound convertValue fields and unpacks outbound transform tuples cleanly with omitNil', () => {
    const codecs: ProFieldTransformMap = {
      activeWindow: {
        convertValue: (_raw, rec) =>
          rec['startDate'] && rec['endDate'] ? [rec['startDate'], rec['endDate']] : undefined,
        transform: (val) => {
          if (!Array.isArray(val) || val.length !== 2) return { startDate: undefined, endDate: undefined };
          return { startDate: val[0], endDate: val[1] };
        },
      },
      amountCents: {
        convertValue: (v) => (typeof v === 'number' ? v / 100 : 0),
        transform: (v) => (typeof v === 'number' ? Math.round(v * 100) : 0),
      },
    };

    const hydrated = applyFormInboundConverters(
      { id: 'ord-1', startDate: '2026-12-01', endDate: '2026-12-31', amountCents: 12550 },
      codecs,
    );
    expect(hydrated['activeWindow']).toEqual(['2026-12-01', '2026-12-31']);
    expect(hydrated['amountCents']).toBe(125.5);

    const submitted = applyFormSubmitTransforms(
      {
        activeWindow: ['2026-12-10', '2026-12-20'],
        amountCents: 99.95,
        optionalNote: null,
      },
      codecs,
      { omitNil: true },
    );
    expect(submitted).toEqual({
      startDate: '2026-12-10',
      endDate: '2026-12-20',
      amountCents: 9995,
    });
  });
});
