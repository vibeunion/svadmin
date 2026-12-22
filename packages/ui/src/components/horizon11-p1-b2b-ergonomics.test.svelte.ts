import { render, fireEvent } from '@testing-library/svelte';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import Cascader from './Cascader.svelte';
import TreeSelect from './TreeSelect.svelte';
import BetaSchemaForm from './BetaSchemaForm.svelte';
import QueryFilter from './QueryFilter.svelte';
import DataTable from './DataTable.svelte';
import EditableTable from './EditableTable.svelte';
import { fillDownEditableColumnRange } from './editable-table-runtime.js';

describe('Horizon-11 P1 (h11-5 & h11-6): B2B responsive tags, syncToUrl/transform, showExpandAll, and fill-down', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', 'http://localhost:3000/orders');
  });

  it('h11-5: Cascader & TreeSelect support maxTagCount="responsive" without NaN truncation and render overflow popover', async () => {
    const cascaderRender = render(Cascader, {
      props: {
        multiple: true,
        maxTagCount: 'responsive',
        options: [
          {
            value: 'asia',
            label: 'Asia Pacific',
            children: [
              { value: 'tokyo', label: 'Tokyo' },
              { value: 'osaka', label: 'Osaka' },
              { value: 'seoul', label: 'Seoul' },
            ],
          },
        ],
        value: [
          ['asia', 'tokyo'],
          ['asia', 'osaka'],
          ['asia', 'seoul'],
        ],
      },
    });
    expect(cascaderRender.container.querySelector('[data-responsive-tags="true"]')).toBeTruthy();
    // Before ResizeObserver reports narrow width (width = 0 in jsdom), all 3 tags render cleanly (never slice(0, 'responsive') -> 0 tags!)
    expect(cascaderRender.container.textContent).toContain('Tokyo');
    expect(cascaderRender.container.textContent).toContain('Osaka');
    expect(cascaderRender.container.textContent).toContain('Seoul');

    // Numeric maxTagCount=1 renders +2 overflow popover trigger with per-tag removal
    const treeRender = render(TreeSelect, {
      props: {
        multiple: true,
        maxTagCount: 1,
        options: [
          { value: 'n1', label: 'Node Alpha' },
          { value: 'n2', label: 'Node Beta' },
          { value: 'n3', label: 'Node Gamma' },
        ],
        value: ['n1', 'n2', 'n3'],
      },
    });
    const badgeBtn = treeRender.container.querySelector('[data-testid="responsive-overflow-tags-trigger"]') as HTMLButtonElement | null;
    expect(badgeBtn).toBeTruthy();
    expect(badgeBtn?.textContent).toContain('+2');
  });

  it('h11-6: BetaSchemaForm & QueryFilter support function-form syncToUrl(values, type), extraUrlParams, and transform destructuring', async () => {
    window.history.replaceState(null, '', 'http://localhost:3000/orders?q_keyword=chip&tab=open');
    const onFinish = vi.fn();

    const { container } = render(BetaSchemaForm, {
      props: {
        syncToUrlAsImportant: true,
        extraUrlParams: { tab: 'open' },
        syncToUrl: (vals, type) => {
          if (type === 'get') {
            return {
              ...(vals['q_keyword'] !== undefined ? { keyword: vals['q_keyword'] } : {}),
            };
          }
          const { keyword, ...rest } = vals;
          return {
            ...rest,
            ...(keyword ? { q_keyword: keyword } : {}),
          };
        },
        columns: [
          {
            title: 'Keyword',
            dataIndex: 'keyword',
            valueType: 'text',
            transform: (val) => ({ keyword: String(val ?? '').trim(), normalized: true }),
          },
        ],
        onFinish,
      },
    });

    const input = container.querySelector('input') as HTMLInputElement | null;
    expect(input?.value).toBe('chip');

    if (input) {
      await fireEvent.input(input, { target: { value: 'wafer-lot' } });
    }
    const formEl = container.querySelector('form');
    if (formEl) await fireEvent.submit(formEl);

    expect(onFinish).toHaveBeenCalledWith({ keyword: 'wafer-lot', normalized: true });
    expect(window.location.search).toContain('q_keyword=wafer-lot');
    expect(window.location.search).toContain('tab=open');

    // Also verify standalone QueryFilter syncToUrl + transform
    window.history.replaceState(null, '', 'http://localhost:3000/orders?sku=SKU-99');
    const onSearch = vi.fn();
    let qfApi: { submit: () => Promise<void>; reset: () => void } | undefined;
    render(QueryFilter, {
      props: {
        syncToUrl: true,
        syncToUrlAsImportant: true,
        extraUrlParams: { view: 'compact' },
        formRef: (api) => { qfApi = api; },
        onSearch,
      },
    });
    await qfApi?.submit();
    expect(onSearch).toHaveBeenCalled();
    expect(window.location.search).toContain('view=compact');
  });

  it('h11-6: DataTable expandable.showExpandAll toggles all expandable rows and fires onExpandAll', async () => {
    const onExpandAll = vi.fn();
    const onExpandedRowsChange = vi.fn();
    const rows = [
      { id: 'r1', name: 'Cluster A', expandable: true },
      { id: 'r2', name: 'Cluster B', expandable: false },
      { id: 'r3', name: 'Cluster C', expandable: true },
    ];

    const { container } = render(DataTable, {
      props: {
        rowKey: 'id',
        columns: [{ key: 'name', title: 'Cluster', dataIndex: 'name' }],
        data: rows,
        expandable: {
          showExpandAll: true,
          rowExpandable: (rec) => Boolean(rec['expandable']),
          onExpandAll,
          onExpandedRowsChange,
          // Provide snippet-compatible function for Svelte 5 detail expand column activation
          expandedRowRender: (() => {}) as never,
        },
      },
    });

    const btn = container.querySelector('[data-testid="data-table-expand-all-btn"]') as HTMLButtonElement | null;
    if (!btn) throw new Error('Expected expand-all button');
    expect(btn.getAttribute('aria-expanded')).toBe('false');

    await fireEvent.click(btn);
    expect(onExpandAll).toHaveBeenCalledTimes(1);
    expect(onExpandAll.mock.calls[0]?.[0]).toBe(true);
    expect((onExpandAll.mock.calls[0]?.[1] as Array<{ id: string }>).map((r) => r.id)).toEqual(['r1', 'r3']);
    expect(onExpandedRowsChange).toHaveBeenLastCalledWith(['r1', 'r3']);

    await fireEvent.click(btn);
    expect(onExpandAll).toHaveBeenCalledTimes(2);
    expect(onExpandAll.mock.calls[1]?.[0]).toBe(false);
    expect(onExpandedRowsChange).toHaveBeenLastCalledWith([]);
  });

  it('h11-6: EditableTable fillDownEditableColumnRange & Ctrl+D fill-down copies top cell across editable target rows', async () => {
    const columns = [
      { key: 'code', label: 'Code', editable: false },
      { key: 'price', label: 'Price', type: 'number' as const },
    ];
    const seedRows = [
      { id: '1', code: 'A-1', price: 128 },
      { id: '2', code: 'A-2', price: 0 },
      { id: '3', code: 'A-3', price: 0 },
    ];

    const pureResult = fillDownEditableColumnRange({
      rows: seedRows,
      columns,
      startRowIndex: 0,
      endRowIndex: 2,
      startColIndex: 0,
      endColIndex: 1,
    });
    // Non-editable 'code' column is preserved while 'price' fills down to rows 1 & 2
    expect(pureResult.nextRows[1]?.['code']).toBe('A-2');
    expect(pureResult.nextRows[1]?.['price']).toBe(128);
    expect(pureResult.nextRows[2]?.['price']).toBe(128);

    const onChange = vi.fn();
    const { container } = render(EditableTable, {
      props: {
        rowKey: 'id',
        columns,
        data: seedRows.map((r) => ({ ...r })),
        rangeSelection: true,
        onchange: onChange,
      },
    });
    const secondRowPriceTd = container.querySelectorAll('tbody tr')[1]?.querySelectorAll('td')[1];
    if (!secondRowPriceTd) throw new Error('Expected secondRowPriceTd');
    await fireEvent.keyDown(secondRowPriceTd, { key: 'd', ctrlKey: true });
    expect(onChange).toHaveBeenCalled();
    const updatedRows = onChange.mock.calls.at(-1)?.[0] as Array<Record<string, unknown>>;
    expect(updatedRows[1]?.['price']).toBe(128);
  });
});
