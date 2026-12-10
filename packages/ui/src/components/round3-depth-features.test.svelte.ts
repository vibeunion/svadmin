import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { createRawSnippet, tick } from 'svelte';
import {
  getUnsavedChanges,
  resetContext,
  resetUnsavedChanges,
  setUnsavedChanges,
  type FieldDefinition,
} from '@svadmin/core';
import { renderWithI18n } from '../../test/fixtures/render-with-i18n';
import AutoTable from './AutoTable.svelte';
import ColumnHeaderFilter from './ColumnHeaderFilter.svelte';
import type { ColumnHeaderFilterDropdownContext } from './auto-table-types.js';
import type { AutoTableActionRef } from './auto-table-enhancements.js';
import EditableTable from './EditableTable.svelte';
import {
  DEFAULT_ISO_DATE_ADAPTER,
  getDateAdapter,
  registerDateAdapter,
  resetDateAdapter,
} from './date-adapter.js';
import {
  formatDisplayDate,
  getDefaultWeekStartsOn,
  parseFormattedDate,
} from './date-picker-utils.js';

function mustFind<T extends Element>(el: T | null | undefined, label: string): T {
  if (!el) throw new Error(`Expected element: ${label}`);
  return el;
}

afterEach(() => {
  cleanup();
  resetDateAdapter();
  resetContext();
  resetUnsavedChanges();
});

describe('Round 3: ColumnHeaderFilter multi-select, filterSearch, and custom filterDropdown', () => {
  const statusField: FieldDefinition = {
    key: 'status',
    label: 'Status',
    type: 'select',
    options: [
      { label: 'Active', value: 'active' },
      { label: 'Pending', value: 'pending' },
      { label: 'Archived', value: 'archived' },
      { label: 'Paused', value: 'paused' },
      { label: 'Draft', value: 'draft' },
      { label: 'Deleted', value: 'deleted' },
    ],
  };

  it('supports multi-select Checkbox filtering (in operator) and option keyword search', async () => {
    const onapply = vi.fn();
    const { container } = render(ColumnHeaderFilter, {
      props: {
        field: statusField,
        onapply,
      },
    });

    const trigger = mustFind(
      container.querySelector<HTMLButtonElement>('[data-column-header-filter="status"]'),
      'filter trigger',
    );
    expect(trigger.className).toContain('rounded-[2px]');

    await fireEvent.click(trigger);
    await waitFor(() => {
      expect(document.querySelector('[data-column-header-filter-popover="status"]')).not.toBeNull();
    });

    const popover = mustFind(
      document.querySelector<HTMLElement>('[data-column-header-filter-popover="status"]'),
      'filter popover',
    );
    expect(popover.className).toContain('rounded-[4px]');
    expect(popover.className).toContain('text-sm');

    // Auto-enabled filterSearch because options.length > 5
    const searchInput = mustFind(
      popover.querySelector<HTMLInputElement>('[data-header-filter-search="status"]'),
      'option search input',
    );

    // Select "Active" and "Pending"
    const activeCb = mustFind(popover.querySelector<HTMLElement>('[aria-label="Active"]'), 'Active checkbox');
    const pendingCb = mustFind(popover.querySelector<HTMLElement>('[aria-label="Pending"]'), 'Pending checkbox');
    await fireEvent.click(activeCb);
    await fireEvent.click(pendingCb);

    // Filter options list by keyword
    await fireEvent.input(searchInput, { target: { value: 'arch' } });
    await tick();
    const visibleLabels = [...popover.querySelectorAll('[data-header-filter-options="status"] label')].map((el) =>
      el.textContent?.trim(),
    );
    expect(visibleLabels).toEqual(['Archived']);

    // Apply emits `in` operator with both checked values
    const applyBtn = mustFind(
      [...popover.querySelectorAll('button')].find((b) => /apply|确认|确定|应用/i.test(b.textContent ?? '')),
      'apply button',
    );
    await fireEvent.click(applyBtn);

    expect(onapply).toHaveBeenCalledWith('in', ['active', 'pending']);
  });

  it('renders custom filterDropdown snippet and passes apply/clear/close controls', async () => {
    const onapply = vi.fn();
    const customSnippet = createRawSnippet<[ColumnHeaderFilterDropdownContext]>((getCtx) => ({
      render: () => '<div data-custom-dropdown><button type="button" data-custom-apply>Custom Apply</button></div>',
      setup: (node) => {
        const btn = node.querySelector<HTMLButtonElement>('[data-custom-apply]');
        const handler = () => {
          getCtx().apply('eq', 'custom-val');
        };
        btn?.addEventListener('click', handler);
        return () => btn?.removeEventListener('click', handler);
      },
    }));

    const { container } = render(ColumnHeaderFilter, {
      props: {
        field: statusField,
        filterDropdown: customSnippet,
        onapply,
      },
    });

    const trigger = mustFind(
      container.querySelector<HTMLButtonElement>('[data-column-header-filter="status"]'),
      'custom trigger',
    );
    await fireEvent.click(trigger);

    await waitFor(() => {
      expect(document.querySelector('[data-custom-apply]')).not.toBeNull();
    });

    await fireEvent.click(mustFind(document.querySelector('[data-custom-apply]'), 'custom apply button'));
    expect(onapply).toHaveBeenCalledWith('eq', 'custom-val');
  });
});

describe('Round 3: EditableTable spreadsheet cell keyboard navigation', () => {
  it('supports Tab, Shift+Tab (skipping readonly), Enter (next row), and Escape (revert)', async () => {
    const onchange = vi.fn();
    const { container } = render(EditableTable, {
      props: {
        editableMode: 'cell',
        cellTrigger: 'click',
        allowAdd: false,
        allowDelete: false,
        recordCreatorProps: false,
        data: [
          { id: 1, name: 'Alpha', code: 'RO-1', qty: 10 },
          { id: 2, name: 'Beta', code: 'RO-2', qty: 20 },
        ],
        columns: [
          { key: 'name', label: 'Name', type: 'text' },
          { key: 'code', label: 'Code', type: 'text', readonly: true },
          { key: 'qty', label: 'Qty', type: 'number' },
        ],
        onchange,
      },
    });

    const r1Name = mustFind(container.querySelector<HTMLElement>('[data-editable-cell="1:name"]'), 'cell 1:name');
    await fireEvent.click(r1Name);
    await tick();
    expect(r1Name.getAttribute('data-cell-editing')).toBe('true');

    // Tab skips readonly `code` and enters `1:qty`
    await fireEvent.keyDown(r1Name, { key: 'Tab' });
    await tick();
    const r1Qty = mustFind(container.querySelector<HTMLElement>('[data-editable-cell="1:qty"]'), 'cell 1:qty');
    expect(r1Qty.getAttribute('data-cell-editing')).toBe('true');

    // Enter moves down to `2:qty`
    await fireEvent.keyDown(r1Qty, { key: 'Enter' });
    await tick();
    const r2Qty = mustFind(container.querySelector<HTMLElement>('[data-editable-cell="2:qty"]'), 'cell 2:qty');
    expect(r2Qty.getAttribute('data-cell-editing')).toBe('true');

    // Shift+Tab moves back to `2:name` (skipping readonly `2:code`)
    await fireEvent.keyDown(r2Qty, { key: 'Tab', shiftKey: true });
    await tick();
    const r2Name = mustFind(container.querySelector<HTMLElement>('[data-editable-cell="2:name"]'), 'cell 2:name');
    expect(r2Name.getAttribute('data-cell-editing')).toBe('true');

    // Modify and press Escape to revert value and close editor
    const input = mustFind(r2Name.querySelector<HTMLInputElement>('input'), 'cell 2:name input');
    await fireEvent.input(input, { target: { value: 'Beta-Edited' } });
    await fireEvent.keyDown(r2Name, { key: 'Escape' });
    await tick();
    expect(r2Name.getAttribute('data-cell-editing')).toBeNull();
    expect(r2Name.textContent).toContain('Beta');
  });
});

describe('Round 3: Pluggable DateAdapter', () => {
  it('defaults to zero-dependency ISO adapter and delegates custom format/parse/weekStartsOn', () => {
    expect(getDateAdapter()).toBe(DEFAULT_ISO_DATE_ADAPTER);
    expect(DEFAULT_ISO_DATE_ADAPTER.parse('2026/12/10')).toBe('2026-12-10');
    expect(DEFAULT_ISO_DATE_ADAPTER.parse('2026-02-30')).toBeNull();
    expect(DEFAULT_ISO_DATE_ADAPTER.format('2026-12-10', 'DD/MM/YYYY')).toBe('10/12/2026');

    registerDateAdapter({
      parse: (raw) => (raw === 'TODAY_CUSTOM' ? '2026-12-10' : null),
      format: (iso, fmt) => `[${fmt ?? 'custom'}:${iso}]`,
      getWeekStartsOn: () => 6,
    });

    expect(parseFormattedDate('TODAY_CUSTOM')).toBe('2026-12-10');
    expect(formatDisplayDate('2026-12-10', 'YYYY.MM.DD')).toBe('[YYYY.MM.DD:2026-12-10]');
    expect(getDefaultWeekStartsOn('zh-CN')).toBe(6);

    resetDateAdapter();
    expect(getDateAdapter()).toBe(DEFAULT_ISO_DATE_ADAPTER);
    expect(getDefaultWeekStartsOn('zh-CN')).toBe(1);
  });

  it('tracks global unsaved-changes flag used by Layout tab close guard', () => {
    setUnsavedChanges(true);
    expect(getUnsavedChanges()).toBe(true);
    resetUnsavedChanges();
    expect(getUnsavedChanges()).toBe(false);
  });
});

describe('Round 3: AutoTable actionRef.scrollTo', () => {
  it('scrolls to a target row by key or index and returns false for unknown rows', async () => {
    let capturedRef: AutoTableActionRef | undefined;
    const scrollSpy = vi.fn();
    const origScrollIntoView = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = scrollSpy;
    try {
      const view = renderWithI18n(AutoTable, {
        resourceName: 'scroll_items',
        fieldDefs: [
          { key: 'id', label: 'ID', type: 'text' },
          { key: 'name', label: 'Name', type: 'text' },
        ],
        dataSource: [
          { id: 'row-1', name: 'One' },
          { id: 'row-2', name: 'Two' },
          { id: 'row-3', name: 'Three' },
        ],
        actionRef: (ref: AutoTableActionRef) => { capturedRef = ref; },
      });

      await waitFor(() => {
        expect(capturedRef).toBeDefined();
        expect(view.container.querySelector('tbody tr[data-row-id="row-3"]')).not.toBeNull();
      });

      if (!capturedRef) throw new Error('Expected actionRef');
      expect(capturedRef.scrollTo({ key: 'row-3', align: 'center' })).toBe(true);
      expect(scrollSpy).toHaveBeenCalledWith({ block: 'center' });
      expect(capturedRef.scrollTo({ index: 1 })).toBe(true);
      expect(capturedRef.scrollTo({ key: 'non-existent' })).toBe(false);
      expect(capturedRef.scrollTo({ index: 99 })).toBe(false);
    } finally {
      Element.prototype.scrollIntoView = origScrollIntoView;
    }
  });
});
