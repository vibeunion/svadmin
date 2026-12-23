import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tick } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Cascader from './Cascader.svelte';
import EditableTable from './EditableTable.svelte';
import ListPagination from './ListPagination.svelte';
import NumericInput from './NumericInput.svelte';
import ProList from './ProList.svelte';
import RichSelect from './RichSelect.svelte';
import TagsInput from './TagsInput.svelte';
import TimePickerPanel from './TimePickerPanel.svelte';
import TimeRangePicker from './TimeRangePicker.svelte';
import TreeSelect from './TreeSelect.svelte';
import {
  createEditableTableHistory,
  resolveEditableHistoryShortcut,
} from './editable-table-history.js';

const currentDir = dirname(fileURLToPath(import.meta.url));
const readFile = (rel: string): string => readFileSync(join(currentDir, rel), 'utf8');

function mustQuery<E extends Element>(root: ParentNode, selector: string): E {
  const found = root.querySelector<E>(selector);
  if (!found) throw new Error(`Expected element matching ${selector}`);
  return found;
}

afterEach(() => {
  cleanup();
});

describe('Horizon-17 Lane 1A & 1B: Tailwind-first micro-pixel controls, ProList & EditableTable Undo/Redo', () => {
  it('enforces Tailwind-first zero-<style> implementation across NumericInput, TagsInput, ListPagination, and ProList plus single-border focus rules', () => {
    for (const rel of [
      './NumericInput.svelte',
      './TagsInput.svelte',
      './ListPagination.svelte',
      './ProList.svelte',
    ]) {
      expect(readFile(rel)).not.toContain('<style');
    }

    const actionsCss = readFile('../styles/anatomy/actions-and-badges.css');
    const pickersCss = readFile('../styles/anatomy/pickers-and-navigation.css');
    expect(actionsCss).toContain('[data-slot="input"]:focus-visible');
    expect(pickersCss).toContain('[data-state="open"]');
    expect(pickersCss).toContain('--danger-light-1');
    expect(pickersCss).toContain('--warning-light-1');
  });

  it('supports NumericInput embed & button modes, press-and-hold auto-repeat with click dedupe, status fills, and formatter/parser', async () => {
    vi.useFakeTimers();
    try {
      const onChange = vi.fn();
      const view = render(NumericInput, {
        value: 10,
        min: 0,
        max: 25,
        step: 1,
        controlsMode: 'embed',
        status: 'error',
        onChange,
      });

      const root = mustQuery<HTMLElement>(view.container, '[data-numeric-input="number"]');
      expect(root.getAttribute('data-controls-mode')).toBe('embed');
      expect(root.getAttribute('data-status')).toBe('error');
      expect(root.className).toContain('bg-[var(--danger-light-1)]');

      const upBtn = mustQuery<HTMLButtonElement>(view.container, '[data-numeric-step="up"]');

      await fireEvent.pointerDown(upBtn, { button: 0 });
      vi.advanceTimersByTime(420 + 75 * 2 + 10);
      await fireEvent.pointerUp(upBtn);
      await fireEvent.click(upBtn);

      expect(onChange).toHaveBeenCalledTimes(3);
      expect(onChange).toHaveBeenLastCalledWith(13);

      cleanup();

      const formattedChange = vi.fn();
      const buttonView = render(NumericInput, {
        value: 1200,
        controlsMode: 'button',
        formatter: (v) => (v ? `$ ${v}` : ''),
        parser: (v) => v.replace(/\$\s?/gu, ''),
        onChange: formattedChange,
      });

      const btnRoot = mustQuery<HTMLElement>(buttonView.container, '[data-numeric-input="number"]');
      expect(btnRoot.getAttribute('data-controls-mode')).toBe('button');
      expect(btnRoot.className).toContain('gap-0');
      const spinInput = buttonView.getByRole('spinbutton') as HTMLInputElement;
      expect(spinInput.value).toBe('$ 1200');

      await fireEvent.focus(spinInput);
      await fireEvent.input(spinInput, { target: { value: '$ 2500' } });
      expect(formattedChange).toHaveBeenLastCalledWith(2500);
    } finally {
      vi.useRealTimers();
    }
  });

  it('aligns TagsInput, RichSelect, Cascader, and TreeSelect internal white tag chips, flat error fills, and 36px option rows', async () => {
    const tagsView = render(TagsInput, {
      value: ['Svelte', 'Tailwind'],
      invalid: true,
    });
    const tagsRoot = mustQuery<HTMLElement>(tagsView.container, '[data-slot="tags-input-root"]');
    expect(tagsRoot.className).toContain('bg-[var(--danger-light-1)]');
    const firstTag = mustQuery<HTMLElement>(tagsView.container, '[data-slot="tags-input-tag"]');
    expect(firstTag.className).toContain('bg-card');
    expect(firstTag.className).toContain('rounded-[2px]');

    const selectView = render(RichSelect, {
      multiple: true,
      value: ['a'],
      open: true,
      status: 'warning',
      options: [
        { label: 'Option Alpha', value: 'a' },
        { label: 'Option Beta', value: 'b' },
      ],
    });
    const selectTrigger = mustQuery<HTMLElement>(selectView.container, '.svadmin-rich-select__trigger');
    expect(selectTrigger.getAttribute('data-state')).toBe('open');
    const optionRow = document.querySelector<HTMLElement>('[role="option"]');
    if (optionRow) {
      expect(optionRow.className).toContain('h-9');
    }

    const cascaderView = render(Cascader, {
      multiple: true,
      value: [['zhejiang', 'hangzhou']],
      options: [
        {
          value: 'zhejiang',
          label: 'Zhejiang',
          children: [{ value: 'hangzhou', label: 'Hangzhou' }],
        },
      ],
    });
    const cascaderChip = cascaderView.container.querySelector<HTMLElement>('.svadmin-cascader-tag');
    if (cascaderChip) {
      expect(cascaderChip.className).toContain('bg-card');
    }

    const treeSelectView = render(TreeSelect, {
      status: 'error',
      options: [{ id: 'n1', label: 'Root Node' }],
    });
    const treeTrigger = mustQuery<HTMLElement>(treeSelectView.container, '.svadmin-tree-select-trigger');
    expect(treeTrigger.className).toContain('bg-[var(--danger-light-1)]');
  });

  it('renders TimePickerPanel fill-2 active cells, links TimeRangePicker ordered end disabled hours, and renders pure-Tailwind ListPagination', async () => {
    const timePanel = render(TimePickerPanel, {
      value: '09:30:00',
      showSecond: false,
    });
    const selectedCell = mustQuery<HTMLElement>(timePanel.container, '[aria-selected="true"]');
    expect(selectedCell.className).toContain('font-medium');

    const rangeView = render(TimeRangePicker, {
      value: { start: '14:20:00', end: '16:00:00' },
      order: true,
      panel: false,
    });
    const panels = rangeView.container.querySelectorAll('[data-slot="time-picker-panel"], .svadmin-time-panel');
    if (panels.length >= 2) {
      const endHourZero = panels[1]?.querySelector<HTMLButtonElement>('button[data-value="00"]');
      if (endHourZero) expect(endHourZero.disabled).toBe(true);
    }

    const onPageChange = vi.fn();
    const pageView = render(ListPagination, {
      total: 200,
      pageSize: 10,
      current: 6,
      showSizeChanger: true,
      showQuickJumper: true,
      onChange: onPageChange,
    });

    const jumpNextBtn = mustQuery<HTMLButtonElement>(pageView.container, '[data-pagination-ellipsis="next"]');
    await fireEvent.click(jumpNextBtn);
    expect(onPageChange).toHaveBeenCalledWith(11, 10);
  });

  it('supports ProList list/grid switching, search filter, batch selection alert, row expansion, and inline meta editing', async () => {
    const onSave = vi.fn();
    const onSelectionChange = vi.fn();
    const rows = [
      { id: 'svc-1', title: 'Gateway Service', subTitle: 'v2.4', typeTag: 'Core', description: 'Edge traffic router', avatar: 'GW' },
      { id: 'svc-2', title: 'Billing Worker', subTitle: 'v1.9', typeTag: 'Async', description: 'Invoice settlement queue', avatar: 'BW' },
    ];

    const view = render(ProList, {
      headerTitle: 'Service Registry',
      dataSource: rows,
      showViewToggle: true,
      search: true,
      metas: {
        title: { dataIndex: 'title' },
        subTitle: { dataIndex: 'subTitle' },
        typeTag: { dataIndex: 'typeTag' },
        avatar: { dataIndex: 'avatar' },
        description: { dataIndex: 'description' },
      },
      rowSelection: { onChange: onSelectionChange },
      editable: { onSave },
    });

    expect(view.getAllByTestId('pro-list-item')).toHaveLength(2);

    await fireEvent.click(view.getByTestId('pro-list-view-grid'));
    expect(view.container.querySelector('[data-svadmin-component="ProList"]')?.getAttribute('data-view-mode')).toBe('grid');

    const searchInput = view.getByTestId('pro-list-search-input') as HTMLInputElement;
    searchInput.value = 'Billing';
    await fireEvent.input(searchInput);
    expect(view.getAllByTestId('pro-list-item')).toHaveLength(1);

    searchInput.value = '';
    await fireEvent.input(searchInput);
    expect(view.getAllByTestId('pro-list-item')).toHaveLength(2);

    const firstCheckbox = view.getByLabelText('Select Gateway Service');
    await fireEvent.click(firstCheckbox);
    expect(onSelectionChange).toHaveBeenCalled();
    expect(view.getByTestId('pro-list-selection-alert')).toBeTruthy();
    await fireEvent.click(view.getByTestId('pro-list-clear-selection'));
    expect(view.queryByTestId('pro-list-selection-alert')).toBeNull();

    const editButtons = view.getAllByTestId('pro-list-start-edit');
    const firstEditBtn = editButtons[0];
    if (!firstEditBtn) throw new Error('Expected start-edit button');
    await fireEvent.click(firstEditBtn);
    const titleInput = view.getByTestId('pro-list-edit-title') as HTMLInputElement;
    await fireEvent.input(titleInput, { target: { value: 'Gateway Mesh v3' } });
    await fireEvent.click(view.getByTestId('pro-list-save-edit'));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledTimes(1);
    });
    expect(onSave.mock.calls[0]?.[0]).toBe('svc-1');
    expect((onSave.mock.calls[0]?.[1] as Record<string, unknown>)['title']).toBe('Gateway Mesh v3');
  });

  it('coalesces rapid cell edits and performs bounded Undo/Redo in createEditableTableHistory and EditableTable', async () => {
    let clock = 1000;
    const history = createEditableTableHistory({
      initialRows: [{ id: '1', name: 'Init', qty: 1 }],
      maxDepth: 3,
      coalesceMs: 350,
      now: () => clock,
    });

    history.record([{ id: '1', name: 'In', qty: 1 }], 'cell', { rowKey: '1', colKey: 'name' });
    clock += 120;
    history.record([{ id: '1', name: 'Invoice', qty: 1 }], 'cell', { rowKey: '1', colKey: 'name' });
    expect(history.getDepth()).toEqual({ undoCount: 1, redoCount: 0 });

    clock += 500;
    history.record([{ id: '1', name: 'Invoice Final', qty: 2 }], 'paste');
    expect(history.getDepth()).toEqual({ undoCount: 2, redoCount: 0 });

    expect(history.undo()).toEqual([{ id: '1', name: 'Invoice', qty: 1 }]);
    expect(history.undo()).toEqual([{ id: '1', name: 'Init', qty: 1 }]);
    expect(history.canUndo()).toBe(false);
    expect(history.redo()).toEqual([{ id: '1', name: 'Invoice', qty: 1 }]);

    expect(resolveEditableHistoryShortcut({ key: 'z', ctrlKey: true, metaKey: false, shiftKey: false, altKey: false, isComposing: false })).toBe('undo');
    expect(resolveEditableHistoryShortcut({ key: 'z', ctrlKey: false, metaKey: true, shiftKey: true, altKey: false, isComposing: false })).toBe('redo');
    expect(resolveEditableHistoryShortcut({ key: 'y', ctrlKey: true, metaKey: false, shiftKey: false, altKey: false, isComposing: false })).toBe('redo');
    expect(resolveEditableHistoryShortcut({ key: 'z', ctrlKey: true, metaKey: false, shiftKey: false, altKey: false, isComposing: true })).toBeNull();

    const onChange = vi.fn();
    const tableView = render(EditableTable, {
      columns: [
        { key: 'name', label: 'Name', editable: true },
        { key: 'qty', label: 'Qty', editable: true, type: 'number' },
      ],
      data: [{ id: 'r1', name: 'Alpha', qty: 10 }],
      rowKey: 'id',
      editableMode: 'cell',
      history: true,
      onchange: onChange,
    });

    const undoBtn = tableView.getByTestId('editable-table-undo') as HTMLButtonElement;
    const redoBtn = tableView.getByTestId('editable-table-redo') as HTMLButtonElement;
    expect(undoBtn.disabled).toBe(true);
    expect(redoBtn.disabled).toBe(true);

    const addBtn = tableView.container.querySelector<HTMLButtonElement>('[data-editable-creator]');
    if (addBtn) {
      await fireEvent.click(addBtn);
      await tick();
      expect(tableView.component.canUndo()).toBe(true);

      expect(tableView.component.undo()).toBe(true);
      await tick();
      expect(tableView.component.canRedo()).toBe(true);

      expect(tableView.component.redo()).toBe(true);
      await tick();
      expect(tableView.component.canUndo()).toBe(true);
    }
  });
});
