import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetToast } from '@svadmin/core';
import AutoTableR53aHost from './auto-table-r5-3a.test-host.svelte';
import AutoTable from './AutoTable.svelte';
import EditableTable from './EditableTable.svelte';
import DraggableRowTable from './DraggableRowTable.svelte';
import { buildLightFilterItems } from './auto-table-helpers.js';
import type { AutoTableActionRef } from './auto-table-enhancements.js';
import type { AutoTableColumnField, AutoTableColumnsStateConfig } from './auto-table-types.js';
import type { AutoTableRequestParams, AutoTableSummaryColumn } from './auto-table-request.js';

describe('Wave R5-3A AutoTable, EditableTable & DraggableRowTable depth', () => {
  let animateSpy: ReturnType<typeof vi.spyOn> | undefined;

  beforeAll(() => {
    animateSpy = vi.spyOn(Element.prototype, 'animate').mockImplementation(() => ({
      finished: Promise.resolve({} as Animation),
      cancel: () => {},
      finish: () => {},
      play: () => {},
      pause: () => {},
      reverse: () => {},
      persist: () => {},
      commitStyles: () => {},
      updatePlaybackRate: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
      onfinish: null,
      oncancel: null,
      onremove: null,
      effect: null,
      id: '',
      pending: false,
      playState: 'finished',
      replaceState: 'active',
      startTime: 0,
      currentTime: 0,
      playbackRate: 1,
      timeline: null,
    }) as unknown as Animation);
  });

  afterAll(() => {
    animateSpy?.mockRestore();
  });

  beforeEach(() => {
    resetToast();
    localStorage.clear();
    sessionStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it('1. supports dynamic primaryKey="code" across selection, expandable, editable, and drag reorder', async () => {
    const onSelectionChange = vi.fn();
    const onExpandedRowsChange = vi.fn();
    const onRowReorder = vi.fn();
    const onSave = vi.fn();
    let ref: AutoTableActionRef | undefined;

    const { container } = render(AutoTable, {
      props: {
        resourceName: 'items',
        primaryKey: 'code',
        syncWithLocation: false,
        draggableRows: true,
        fieldDefs: [
          { key: 'code', label: 'Code', type: 'text' },
          { key: 'name', label: 'Name', type: 'text' },
        ],
        request: async () => ({
          data: [
            { code: 'C01', name: 'Alpha' },
            { code: 'C02', name: 'Beta' },
          ],
          total: 2,
        }),
        expandedRowRender: createRawSnippet(() => ({
          render: () => '<div data-expanded-detail>Expanded Detail</div>',
        })),
        onExpandedRowsChange,
        onSelectionChange,
        onRowReorder,
        editable: { onSave },
        actionRef: (a) => { ref = a; },
      },
    });

    await waitFor(() => {
      expect(container.querySelector('tr[data-row-id="C01"]')).toBeTruthy();
      expect(container.querySelector('tr[data-row-id="C02"]')).toBeTruthy();
    });

    // Selection uses 'code'
    const cb1 = container.querySelector<HTMLElement>('tr[data-row-id="C01"] [role="checkbox"]');
    if (!cb1) throw new Error('Expected checkbox for C01');
    await fireEvent.click(cb1);
    await waitFor(() => {
      expect(ref?.getSelectedIds()).toEqual(['C01']);
      expect(onSelectionChange).toHaveBeenCalledWith(['C01'], expect.objectContaining({ ids: ['C01'] }));
    });

    // Expandable row uses 'code'
    const expandBtn = container.querySelector<HTMLButtonElement>('tr[data-row-id="C01"] button[aria-label="Expand"], tr[data-row-id="C01"] button[aria-label="展开"]');
    if (expandBtn) await fireEvent.click(expandBtn);
    await waitFor(() => {
      expect(onExpandedRowsChange).toHaveBeenCalledWith(['C01']);
      expect(container.querySelector('[data-expanded-detail]')).toBeTruthy();
    });

    // Editable row uses 'code'
    ref?.startEditable('C02');
    await waitFor(() => {
      expect(container.querySelector('tr[data-row-id="C02"] [data-svadmin-editable-cell="name"] input')).toBeTruthy();
    });
    const input2 = container.querySelector<HTMLInputElement>('tr[data-row-id="C02"] [data-svadmin-editable-cell="name"] input');
    if (input2) await fireEvent.input(input2, { target: { value: 'Beta Edited' } });
    const save2 = container.querySelector<HTMLButtonElement>('[data-editable-save="C02"]');
    if (save2) await fireEvent.click(save2);
    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith('C02', expect.objectContaining({ code: 'C02', name: 'Beta Edited' }), expect.any(Object));
      expect(container.textContent).toContain('Beta Edited');
    });

    // Drag handle uses 'code' and reorders visually
    const h1 = container.querySelector<HTMLElement>('[data-svadmin-row-drag-handle="C01"]');
    const row2 = container.querySelector<HTMLElement>('tr[data-row-id="C02"]');
    expect(h1?.getAttribute('draggable')).toBe('true');
    expect(container.querySelector('tr[data-row-id="C01"]')?.getAttribute('draggable')).toBeNull();
    if (!h1 || !row2) throw new Error('Expected handle and target row');
    await fireEvent.dragStart(h1);
    await fireEvent.dragOver(row2);
    expect(row2.getAttribute('data-drop-position')).toBe('after');
    await fireEvent.drop(row2);
    await waitFor(() => {
      expect(onRowReorder).toHaveBeenCalledWith(0, 1, expect.arrayContaining([expect.objectContaining({ code: 'C02' })]));
    });
  });

  it('2. unifies virtual + stickyHeader scroll container with z-30/z-20/z-10 stacking', async () => {
    const rows = Array.from({ length: 30 }, (_, i) => ({ id: String(i + 1), name: `Row-${i + 1}`, role: 'user' }));
    const { container } = render(AutoTable, {
      props: {
        resourceName: 'vrows',
        syncWithLocation: false,
        virtual: true,
        stickyHeader: true,
        virtualViewportHeight: 200,
        defaultColumnPinning: { left: ['name'], right: [] },
        fieldDefs: [
          { key: 'name', label: 'Name', type: 'text' },
          { key: 'role', label: 'Role', type: 'text' },
        ],
        dataSource: rows,
      },
    });

    await waitFor(() => {
      expect(container.textContent).toContain('Row-1');
    });

    const tableContainer = container.querySelector<HTMLElement>('.svadmin-table-container');
    expect(tableContainer?.style.maxHeight).toBe('200px');
    expect(tableContainer?.style.overflow).toBe('auto');

    const desktopWrap = container.querySelector<HTMLElement>('.svadmin-auto-table__desktop');
    expect(desktopWrap?.getAttribute('style')).toBeNull();

    const pinnedTh = container.querySelector<HTMLElement>('th[data-svadmin-field="name"][data-sticky="left"]');
    const normalTh = container.querySelector<HTMLElement>('th[data-svadmin-field="role"]');
    const pinnedTd = container.querySelector<HTMLElement>('td[data-svadmin-field="name"][data-sticky="left"]');
    expect(pinnedTh?.className).toContain('z-30');
    expect(normalTh?.className).toContain('z-20');
    expect(pinnedTd?.className).toContain('z-10');
  });

  it('3. handles request success:false, onRequestError, postData, onLoad, cardBordered:false, params reset, toolbarTabs/headerFilter, and await reload', async () => {
    const onRequestError = vi.fn();
    const onLoad = vi.fn();
    let shouldFail = true;
    let resolveSlow: ((v: { data: Array<{ id: string; name: string; status: string }>; total: number }) => void) | undefined;
    let slowMode = false;
    const seenParams: AutoTableRequestParams[] = [];

    let ref: AutoTableActionRef | undefined;
    const { container, rerender } = render(AutoTable, {
      props: {
        resourceName: 'orders',
        syncWithLocation: false,
        cardBordered: false,
        headerFilter: true,
        params: { env: 'dev' },
        toolbarTabs: [
          { key: 'all', label: 'All', filter: null },
          { key: 'open', label: 'Open', filter: { field: 'status', value: 'open' } },
        ],
        fieldDefs: [
          { key: 'name', label: 'Name', type: 'text', filterable: true },
          { key: 'status', label: 'Status', type: 'text', filterable: true },
        ],
        postData: (list) => list.map((r) => ({ ...r, name: `${String(r['name'])}*` })),
        onLoad,
        onRequestError,
        request: async (p) => {
          seenParams.push(p);
          if (shouldFail) return { data: [], total: 0, success: false, message: 'Backend down' };
          if (slowMode) {
            return await new Promise((resolve) => { resolveSlow = resolve; });
          }
          return {
            data: Array.from({ length: 15 }, (_, i) => ({ id: String(i + 1), name: `Order-${i + 1}`, status: i % 2 === 0 ? 'open' : 'closed' })),
            total: 15,
            success: true,
          };
        },
        actionRef: (a) => { ref = a; },
      },
    });

    await waitFor(() => {
      expect(onRequestError).toHaveBeenCalled();
      expect(container.querySelector('[data-svadmin-data-state="error"]')).toBeTruthy();
    });
    expect(container.querySelector('[data-card-bordered="false"]')).toBeTruthy();

    shouldFail = false;
    await ref?.reload();
    await waitFor(() => {
      expect(container.textContent).toContain('Order-1*');
      expect(onLoad).toHaveBeenCalled();
    });

    // Navigate to page 2, then change params -> resets current to 1
    ref?.setPageInfo({ current: 2 });
    await waitFor(() => {
      expect(seenParams.at(-1)?.current).toBe(2);
    });
    await rerender({
      resourceName: 'orders',
      syncWithLocation: false,
      cardBordered: false,
      headerFilter: true,
      params: { env: 'prod' },
      toolbarTabs: [
        { key: 'all', label: 'All', filter: null },
        { key: 'open', label: 'Open', filter: { field: 'status', value: 'open' } },
      ],
      fieldDefs: [
        { key: 'name', label: 'Name', type: 'text', filterable: true },
        { key: 'status', label: 'Status', type: 'text', filterable: true },
      ],
      postData: (list) => list.map((r) => ({ ...r, name: `${String(r['name'])}*` })),
      onLoad,
      onRequestError,
      request: async (p) => {
        seenParams.push(p);
        if (slowMode) return await new Promise((resolve) => { resolveSlow = resolve; });
        return {
          data: [{ id: '1', name: 'ProdOrder', status: 'open' }],
          total: 1,
          success: true,
        };
      },
      actionRef: (a) => { ref = a; },
    });
    await waitFor(() => {
      expect(seenParams.at(-1)?.params).toEqual({ env: 'prod' });
      expect(seenParams.at(-1)?.current).toBe(1);
    });

    // toolbarTab filter reaches request(...)
    const openTab = container.querySelector<HTMLButtonElement>('[data-svadmin-toolbar-tab="open"]');
    if (openTab) await fireEvent.click(openTab);
    await waitFor(() => {
      expect(seenParams.at(-1)?.filters['status']).toBe('open');
    });

    // reload() actually awaits in-flight request Promise
    slowMode = true;
    let reloadResolved = false;
    if (!ref) throw new Error('Expected actionRef');
    const reloadPromise = ref.reload().then(() => { reloadResolved = true; });
    await waitFor(() => expect(resolveSlow).toBeDefined());
    expect(reloadResolved).toBe(false);
    if (!resolveSlow) throw new Error('Expected resolveSlow');
    resolveSlow({ data: [{ id: '99', name: 'SlowLoaded', status: 'open' }], total: 1 });
    await reloadPromise;
    expect(reloadResolved).toBe(true);
  });

  it('4. editable supports default creator button, cache new-row persistence, optimistic request update, real form helper, and rules validation', async () => {
    const fieldPropsSpy = vi.fn((form, cfg) => {
      const mode = form?.getFieldValue('mode');
      return { placeholder: mode === 'strict' ? 'Strict title' : `Edit ${String(cfg.rowKey ?? '')}` };
    });
    const onSave = vi.fn();

    const fieldDefs: AutoTableColumnField[] = [
      {
        key: 'mode',
        label: 'Mode',
        type: 'select',
        options: [{ label: 'Normal', value: 'normal' }, { label: 'Strict', value: 'strict' }],
      },
      {
        key: 'title',
        label: 'Title',
        type: 'text',
        required: true,
        pattern: /^[A-Za-z0-9 ]+$/,
        fieldProps: fieldPropsSpy,
        formItemProps: (_form) => ({
          rules: [{ min: 3, message: 'Title min 3 chars' }],
        }),
      },
      { key: 'score', label: 'Score', type: 'number', min: 1, max: 100 },
    ];

    const { container } = render(AutoTable, {
      props: {
        resourceName: 'reviews',
        syncWithLocation: false,
        fieldDefs,
        request: async () => ({
          data: [{ id: 'r1', mode: 'normal', title: 'Initial', score: 50 }],
          total: 1,
        }),
        editable: { onSave },
      },
    });

    await waitFor(() => {
      expect(container.textContent).toContain('Initial');
    });

    // Default recordCreatorProps (undefined) shows bottom creator button
    const creatorBtn = container.querySelector<HTMLButtonElement>('[data-editable-creator][data-creator-position="bottom"]');
    expect(creatorBtn).toBeTruthy();

    // Edit existing row: check real form helper & rules validation
    const editBtn = container.querySelector<HTMLButtonElement>('[data-editable-start="r1"]');
    if (!editBtn) throw new Error('Expected edit button');
    await fireEvent.click(editBtn);

    await waitFor(() => {
      expect(fieldPropsSpy).toHaveBeenCalled();
      const firstFormArg = fieldPropsSpy.mock.calls[0]?.[0];
      expect(typeof firstFormArg?.getFieldValue).toBe('function');
      expect(typeof firstFormArg?.setFieldValue).toBe('function');
      expect(typeof firstFormArg?.setFieldsValue).toBe('function');
      expect(typeof firstFormArg?.getFieldsValue).toBe('function');
    });

    const titleInput = container.querySelector<HTMLInputElement>('tr[data-row-id="r1"] [data-svadmin-editable-cell="title"] input');
    const scoreInput = container.querySelector<HTMLInputElement>('tr[data-row-id="r1"] [data-svadmin-editable-cell="score"] input');
    if (!titleInput || !scoreInput) throw new Error('Expected title & score inputs');
    await fireEvent.input(titleInput, { target: { value: 'ab' } });
    await fireEvent.input(scoreInput, { target: { value: '150' } });

    const saveBtn = container.querySelector<HTMLButtonElement>('[data-editable-save="r1"]');
    if (!saveBtn) throw new Error('Expected save button');
    await fireEvent.click(saveBtn);
    await waitFor(() => {
      expect(container.querySelector('[data-editable-cell-error="title"]')?.textContent).toContain('Title min 3 chars');
      expect(container.querySelector('[data-editable-cell-error="score"]')).toBeTruthy();
    });
    expect(onSave).not.toHaveBeenCalled();

    // Fix values and save -> persists optimistically without snapping back to 'Initial'
    await fireEvent.input(titleInput, { target: { value: 'Updated Title' } });
    await fireEvent.input(scoreInput, { target: { value: '88' } });
    await fireEvent.click(saveBtn);
    await waitFor(() => {
      expect(onSave).toHaveBeenCalledTimes(1);
      expect(container.textContent).toContain('Updated Title');
      expect(container.textContent).not.toContain('Initial');
    });

    // Add new row (default newRecordType) -> fill -> save -> row persists in table
    if (!creatorBtn) throw new Error('Expected creator button');
    await fireEvent.click(creatorBtn);
    await waitFor(() => {
      expect(container.querySelectorAll('tbody tr[data-row-id]').length).toBe(2);
    });
    const newRow = container.querySelectorAll<HTMLTableRowElement>('tbody tr[data-row-id]')[1];
    const newId = newRow?.getAttribute('data-row-id') ?? '';
    const newTitleInput = newRow?.querySelector<HTMLInputElement>('[data-svadmin-editable-cell="title"] input');
    if (newTitleInput) await fireEvent.input(newTitleInput, { target: { value: 'Created Row' } });
    const newSave = container.querySelector<HTMLButtonElement>(`[data-editable-save="${newId}"]`);
    if (newSave) await fireEvent.click(newSave);
    await waitFor(() => {
      expect(container.textContent).toContain('Created Row');
      expect(container.querySelectorAll('tbody tr[data-row-id]').length).toBe(2);
    });
  });

  it('5. EditableTable preserves empty numeric as null and validates validateRow; DraggableRowTable supports dragSortKey and drop-position', async () => {
    const onSaveAll = vi.fn();
    const etView = render(EditableTable, {
      props: {
        columns: [
          { key: 'name', label: 'Name', type: 'text', required: true },
          { key: 'qty', label: 'Qty', type: 'number' },
        ],
        data: [{ id: 'e1', name: 'Widget', qty: 10 }],
        validateRow: (_k, row) => (row['name'] === 'Forbidden' ? 'Row forbidden' : undefined),
        onsave: onSaveAll,
      },
    });

    const qtyInput = etView.container.querySelector<HTMLInputElement>('input[aria-label="Qty"]');
    const nameInput = etView.container.querySelector<HTMLInputElement>('input[aria-label="Name"]');
    if (!qtyInput || !nameInput) throw new Error('Expected EditableTable inputs');
    await fireEvent.input(qtyInput, { target: { value: '' } });
    expect(qtyInput.value).toBe('');
    await fireEvent.input(nameInput, { target: { value: 'Forbidden' } });
    const saveAllBtn = Array.from(etView.container.querySelectorAll('button')).find((b) => b.textContent?.includes('Save All'));
    if (saveAllBtn) await fireEvent.click(saveAllBtn);
    await waitFor(() => {
      expect(etView.container.querySelector('[data-editable-row-error="e1"]')?.textContent).toContain('Row forbidden');
    });
    expect(onSaveAll).not.toHaveBeenCalled();

    await fireEvent.input(nameInput, { target: { value: 'Allowed' } });
    if (saveAllBtn) await fireEvent.click(saveAllBtn);
    await waitFor(() => {
      expect(onSaveAll).toHaveBeenCalledWith([{ id: 'e1', name: 'Allowed', qty: null }]);
    });

    cleanup();
    const onReorder = vi.fn();
    const dtView = render(DraggableRowTable, {
      props: {
        rowKey: 'code',
        dragSortKey: 'title',
        columns: [{ key: 'title', label: 'Title' }],
        items: [{ code: 'D1', title: 'First' }, { code: 'D2', title: 'Second' }],
        dragSortHandlerRender: createRawSnippet(() => ({
          render: () => '<span data-custom-drag-grip>::</span>',
        })),
        onReorder,
      },
    });
    const d1Handle = dtView.container.querySelector<HTMLElement>('[data-drag-handle="D1"]');
    const d2Row = dtView.container.querySelector<HTMLElement>('tr[data-row-id="D2"]');
    expect(d1Handle?.getAttribute('draggable')).toBe('true');
    expect(dtView.container.querySelector('tr[data-row-id="D1"]')?.getAttribute('draggable')).toBeNull();
    expect(dtView.container.querySelector('[data-custom-drag-grip]')).toBeTruthy();
    if (!d1Handle || !d2Row) throw new Error('Expected handle and target row');
    await fireEvent.dragStart(d1Handle);
    await fireEvent.dragOver(d2Row);
    expect(d2Row.getAttribute('data-drop-position')).toBe('after');
    await fireEvent.drop(d2Row);
    expect(onReorder).toHaveBeenCalledWith([{ code: 'D2', title: 'Second' }, { code: 'D1', title: 'First' }]);
  });

  it('6. draggableRows resets customRowOrder on sort, columnsState disable/unpin/batching/no-pollution, search=false, toolbar.tabs, tableAlertRender, pagination & SummaryRow', async () => {
    const onColumnsChange = vi.fn();
    const colState: AutoTableColumnsStateConfig = {
      persistenceKey: 'r5-cols-key',
      value: {
        name: { show: true, fixed: 'left', disable: true, width: 180 },
        dept: { show: true, fixed: 'right' },
      },
      onChange: onColumnsChange,
    };

    const summaryCols: AutoTableSummaryColumn[] = [
      { key: 'amount', render: (rs) => rs.reduce((s, r) => s + Number(r['amount'] ?? 0), 0), align: 'right' },
    ];

    const { container, rerender } = render(AutoTable, {
      props: {
        resourceName: 'pro_items',
        syncWithLocation: false,
        stripe: true,
        draggableRows: true,
        search: false,
        columnsState: colState,
        columnGroups: [{ id: 'grp', label: 'Info', children: ['name', 'dept'] }],
        toolbar: {
          tabs: {
            items: [
              { key: 'all', label: 'All', filter: null },
              { key: 'eng', label: 'Eng', filter: { field: 'dept', value: 'Eng' } },
            ],
          },
        },
        tableAlertRender: false,
        pagination: { pageSize: 2, pageSizeOptions: [2, 5], showQuickJumper: true, simple: false, showTotal: (t) => `Items=${t}` },
        summaryColumns: summaryCols,
        fieldDefs: [
          { key: 'name', label: 'Name', type: 'text', sortable: true, filterable: true },
          { key: 'dept', label: 'Dept', type: 'text', filterable: true },
          { key: 'amount', label: 'Amount', type: 'number' },
        ],
        dataSource: [
          { id: '1', name: 'Zebra', dept: 'Eng', amount: 10 },
          { id: '2', name: 'Alpha', dept: 'Sales', amount: 20 },
          { id: '3', name: 'Mango', dept: 'Eng', amount: 30 },
        ],
      },
    });

    await waitFor(() => {
      expect(container.textContent).toContain('Zebra');
    });

    // stripe attribute
    expect(container.querySelector('.svadmin-auto-table__desktop[data-stripe="true"]')).toBeTruthy();

    // search={false} hides popover filter trigger
    const filterButtons = Array.from(container.querySelectorAll('button')).filter((b) => b.textContent?.trim() === 'Filter');
    expect(filterButtons).toHaveLength(0);

    // No listColumnPreferences pollution when columnsState.persistenceKey is active
    const allLocalKeys = Object.keys(localStorage);
    expect(allLocalKeys.some((k) => k.startsWith('svadmin:list:'))).toBe(false);

    // Drag reorder then click sort header -> customRowOrder resets and sort takes effect!
    const h1 = container.querySelector<HTMLElement>('[data-svadmin-row-drag-handle="1"]');
    const r2 = container.querySelector<HTMLElement>('tr[data-row-id="2"]');
    if (!h1 || !r2) throw new Error('Expected drag handle and row 2');
    await fireEvent.dragStart(h1);
    await fireEvent.drop(r2);
    await waitFor(() => {
      const firstRow = container.querySelector('tbody tr[data-row-id]');
      expect(firstRow?.getAttribute('data-row-id')).toBe('2');
    });
    const nameSortBtn = container.querySelector<HTMLButtonElement>('th[data-svadmin-field="name"] button');
    if (nameSortBtn) await fireEvent.click(nameSortBtn);
    await waitFor(() => {
      const firstRow = container.querySelector('tbody tr[data-row-id]');
      expect(firstRow?.getAttribute('data-row-id')).toBe('2'); // Alpha first asc
    });

    // toolbar.tabs applies tab.filter automatically
    const engTab = container.querySelector<HTMLButtonElement>('[data-svadmin-toolbar-tab="eng"]');
    if (engTab) await fireEvent.click(engTab);
    await waitFor(() => {
      expect(container.textContent).toContain('Zebra');
      expect(container.textContent).not.toContain('Alpha');
    });

    // SummaryRow leaf colSpan across columnGroups & sticky offsets
    const summaryRow = container.querySelector('[data-svadmin-summary-columns]');
    expect(summaryRow?.textContent).toContain('Total');
    expect(summaryRow?.textContent).toContain('40');

    // Pagination options & showTotal & quick jumper
    expect(container.querySelector('[data-pagination-total]')?.textContent).toBe('Items=2');
    expect(container.querySelector('[data-pagination-jumper]')).toBeTruthy();

    // Controlled pinning removal (removing fixed on dept unpins it)
    expect(container.querySelector('th[data-svadmin-field="dept"][data-sticky="right"]')).toBeTruthy();
    await rerender({
      resourceName: 'pro_items',
      syncWithLocation: false,
      columnsState: {
        persistenceKey: 'r5-cols-key',
        value: { name: { show: true, fixed: 'left', disable: true, width: 180 }, dept: { show: true } },
        onChange: onColumnsChange,
      },
      fieldDefs: [
        { key: 'name', label: 'Name', type: 'text', sortable: true, filterable: true },
        { key: 'dept', label: 'Dept', type: 'text', filterable: true },
        { key: 'amount', label: 'Amount', type: 'number' },
      ],
      dataSource: [{ id: '1', name: 'Zebra', dept: 'Eng', amount: 10 }],
    });
    await waitFor(() => {
      expect(container.querySelector('th[data-svadmin-field="dept"][data-sticky="right"]')).toBeNull();
    });

    // ColumnMenu batched select all & col.disable checkbox lock
    const colBtn = container.querySelector<HTMLButtonElement>('button[aria-label="Columns"], button[aria-label="列"]');
    if (colBtn) {
      await fireEvent.click(colBtn);
      await waitFor(() => {
        expect(document.body.querySelector('[data-column-menu-reset]')).toBeTruthy();
      });
      const disabledNameCb = Array.from(document.body.querySelectorAll('[role="menuitemcheckbox"]'))
        .find((el) => el.textContent?.includes('Name'));
      expect(disabledNameCb?.getAttribute('aria-disabled')).toBe('true');

      onColumnsChange.mockClear();
      const selectAllCb = document.body.querySelector<HTMLElement>('[role="menu"] label [role="checkbox"]');
      if (selectAllCb) await fireEvent.click(selectAllCb);
      expect(onColumnsChange).toHaveBeenCalledTimes(1);
    }

    // buildLightFilterItems maps diverse field types
    const lightItems = buildLightFilterItems([
      { key: 'd', label: 'Date', type: 'date' },
      { key: 'n', label: 'Count', type: 'number' },
      { key: 'b', label: 'Active', type: 'boolean' },
      { key: 'dr', label: 'Range', type: 'daterange' },
      { key: 'ms', label: 'Tags', type: 'multiselect' },
    ]);
    expect(lightItems.map((i) => i.type)).toEqual(['date', 'number', 'switch', 'daterange', 'multiselect']);
  });

  it('7. supports custom tableAlertRender + tableAlertOptionRender together, cross-page selectedRows, pagination=false, FilterBar explicit submit, and beforeSearchSubmit in useList', async () => {
    const getListSpy = vi.fn();
    const useListBeforeSubmit = vi.fn((vals: Record<string, unknown>) => (
      vals['name'] ? { ...vals, tag: 'a' } : vals
    ));
    const hostView = render(AutoTableR53aHost, {
      props: {
        onGetList: getListSpy,
        beforeSearchSubmit: useListBeforeSubmit,
      },
    });
    await waitFor(() => expect(hostView.container.textContent).toContain('DocOne'), { timeout: 3000 });
    const barName = hostView.container.querySelector<HTMLInputElement>('#autotable-bar-name');
    if (barName) await fireEvent.input(barName, { target: { value: 'Doc' } });
    const barSubmit = hostView.container.querySelector<HTMLButtonElement>('[data-svadmin-component="AutoTableFilterBar"] button[type="submit"]');
    if (barSubmit) await fireEvent.click(barSubmit);
    await waitFor(() => {
      expect(useListBeforeSubmit).toHaveBeenCalled();
      expect(getListSpy).toHaveBeenLastCalledWith(expect.objectContaining({
        filters: expect.arrayContaining([
          expect.objectContaining({ field: 'tag', value: 'a' }),
        ]),
      }));
    });
    cleanup();

    const noPagView = render(AutoTable, {
      props: {
        resourceName: 'nopag',
        syncWithLocation: false,
        pagination: false,
        fieldDefs: [{ key: 'name', label: 'Name', type: 'text' }],
        dataSource: [{ id: '1', name: 'Only' }],
      },
    });
    await waitFor(() => expect(noPagView.container.textContent).toContain('Only'));
    expect(noPagView.container.querySelector('[data-svadmin-pagination]')).toBeNull();
    cleanup();

    const beforeSearchSubmit = vi.fn((vals: Record<string, unknown>) => ({ ...vals, injected: 'yes' }));
    const alertRenderSpy = vi.fn();
    const { container } = render(AutoTable, {
      props: {
        resourceName: 'docs',
        syncWithLocation: false,
        filterMode: 'bar',
        beforeSearchSubmit,
        pagination: { pageSize: 1 },
        fieldDefs: [
          { key: 'name', label: 'Name', type: 'text', filterable: true },
        ],
        request: async (p) => {
          if (p.current === 1) return { data: [{ id: 'p1', name: 'PageOne' }], total: 2 };
          return { data: [{ id: 'p2', name: 'PageTwo' }], total: 2 };
        },
        tableAlertRender: createRawSnippet((ctx: () => { selectedRowKeys: Array<string | number>; selectedRows: Record<string, unknown>[]; onCleanSelected: () => void }) => ({
          render: () => `<span data-custom-alert>${alertRenderSpy(ctx())}Count:${ctx().selectedRowKeys.length}:Rows:${ctx().selectedRows.map((r) => String(r['name'] ?? '')).join(',')}</span>`,
        })),
        tableAlertOptionRender: createRawSnippet(() => ({
          render: () => '<button type="button" data-custom-alert-opt>BatchOpt</button>',
        })),
      },
    });

    await waitFor(() => expect(container.textContent).toContain('PageOne'));

    // FilterBar explicit submit: typing does NOT immediately filter until Submit is clicked
    const nameFilterInput = container.querySelector<HTMLInputElement>('#autotable-bar-name');
    if (!nameFilterInput) throw new Error('Expected FilterBar input');
    beforeSearchSubmit.mockClear();
    await fireEvent.input(nameFilterInput, { target: { value: 'Alpha' } });
    expect(beforeSearchSubmit).not.toHaveBeenCalled();

    const submitFilterBtn = container.querySelector<HTMLButtonElement>('[data-svadmin-component="AutoTableFilterBar"] button[type="submit"]');
    if (submitFilterBtn) await fireEvent.click(submitFilterBtn);
    await waitFor(() => {
      expect(beforeSearchSubmit).toHaveBeenCalledWith(expect.objectContaining({ name: 'Alpha' }));
    });

    // Select p1, go to page 2 -> p1 remains in selectedRows alongside tableAlertOptionRender
    const cbP1 = container.querySelector<HTMLElement>('tr[data-row-id="p1"] [role="checkbox"]');
    if (cbP1) await fireEvent.click(cbP1);
    await waitFor(() => {
      expect(container.querySelector('[data-custom-alert]')?.textContent).toContain('Rows:PageOne');
      expect(container.querySelector('[data-custom-alert-opt]')).toBeTruthy();
    });
    const nextBtn = container.querySelector<HTMLButtonElement>('[data-svadmin-pagination] button[aria-label*="Next" i], [data-svadmin-pagination] button:has(svg)');
    const nextLinks = Array.from(container.querySelectorAll<HTMLButtonElement>('[data-svadmin-pagination] button'));
    const page2Btn = nextLinks.find((b) => b.textContent?.trim() === '2');
    const targetPageBtn = page2Btn ?? nextBtn;
    if (targetPageBtn) await fireEvent.click(targetPageBtn);
    await waitFor(() => expect(container.textContent).toContain('PageTwo'));
    expect(container.querySelector('[data-custom-alert]')?.textContent).toContain('Rows:PageOne');
  });
});
