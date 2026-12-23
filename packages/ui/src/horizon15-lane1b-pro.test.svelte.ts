import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import AutoTable from './components/AutoTable.svelte';
import BetaSchemaForm from './components/BetaSchemaForm.svelte';
import Horizon15FormHost from './components/horizon15-lane1b-form-host.svelte';
import type { AutoTableColumnField } from './components/auto-table-types.js';
import type { BetaSchemaLayoutColumn } from './beta-schema-layout.js';
import {
  clampColumnWidth,
  createDebouncedAsyncFieldValidator,
  loadPersistedColumnLayout,
  savePersistedColumnLayout,
} from './horizon15-exports.js';

beforeEach(() => {
  localStorage.clear();
  document.body.innerHTML = '';
});

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe('Horizon-15 Lane 1B h15-3 AutoTable column layout', () => {
  it('supports clamped pointer resize, double-click auto-fit, header reorder, and persistence restore', async () => {
    const onColumnWidthChange = vi.fn();
    const onColumnOrderChange = vi.fn();
    const storageKey = 'lane1b-users-layout';
    const fieldDefs: AutoTableColumnField[] = [
      { key: 'name', label: 'Name', type: 'text', width: '160px', resizable: true, minWidth: 100, maxWidth: 220 },
      { key: 'department', label: 'Department', type: 'text', width: '160px', resizable: true, minWidth: 80, maxWidth: 360 },
    ];
    const dataSource = [
      { id: '1', name: 'Alice', department: 'Engineering' },
      { id: '2', name: 'Bob', department: 'Design' },
    ];
    const props = {
      resourceName: 'users',
      syncWithLocation: false,
      fieldDefs,
      dataSource,
      resizableColumns: true,
      reorderableColumns: true,
      columnLayoutStorageKey: storageKey,
      onColumnWidthChange,
      onColumnOrderChange,
    };
    const view = render(AutoTable, { props });
    await waitFor(() => expect(view.container.textContent).toContain('Alice'));

    const resizer = view.container.querySelector<HTMLElement>('[data-column-resizer="name"]');
    if (!resizer) throw new Error('Expected column resizer separator');
    expect(resizer.getAttribute('role')).toBe('separator');
    expect(resizer.getAttribute('aria-orientation')).toBe('vertical');

    await fireEvent.pointerDown(resizer, { clientX: 200 });
    await fireEvent.pointerMove(window, { clientX: 900 });
    await fireEvent.pointerUp(window, { clientX: 900 });
    expect(onColumnWidthChange).toHaveBeenLastCalledWith(
      'name',
      220,
      expect.objectContaining({ name: 220 }),
    );

    await fireEvent.dblClick(resizer);
    const autoWidth = onColumnWidthChange.mock.calls.at(-1)?.[1] as number | undefined;
    expect(autoWidth).toBeGreaterThanOrEqual(100);
    expect(autoWidth).toBeLessThanOrEqual(220);
    expect(autoWidth).toBe(clampColumnWidth(autoWidth ?? 0, 100, 220));

    const source = view.container.querySelector<HTMLElement>('[data-column-draggable="name"]');
    const target = view.container.querySelector<HTMLElement>('[data-column-draggable="department"]');
    if (!source || !target) throw new Error('Expected draggable column headers');
    await fireEvent.dragStart(source);
    await fireEvent.dragOver(target);
    await fireEvent.drop(target);
    await waitFor(() => expect(onColumnOrderChange).toHaveBeenCalled());
    const order = onColumnOrderChange.mock.calls.at(-1)?.[0] as string[] | undefined;
    expect(order).toBeTruthy();
    if (order) {
      expect(order.indexOf('department')).toBeGreaterThan(-1);
      expect(order.indexOf('department')).toBeLessThan(order.indexOf('name'));
    }

    const persisted = loadPersistedColumnLayout(storageKey);
    expect(persisted.widths['name']).toBe(autoWidth);
    expect(persisted.order.indexOf('department')).toBeLessThan(persisted.order.indexOf('name'));

    view.unmount();

    const restored = render(AutoTable, { props });
    await waitFor(() => {
      const headers = Array.from(restored.container.querySelectorAll<HTMLElement>('th[data-svadmin-field]'))
        .map((node) => node.getAttribute('data-svadmin-field'));
      const departmentIndex = headers.indexOf('department');
      const nameIndex = headers.indexOf('name');
      expect(departmentIndex).toBeGreaterThan(-1);
      expect(nameIndex).toBeGreaterThan(departmentIndex);
    });
    await waitFor(() => {
      const nameHeader = restored.container.querySelector<HTMLElement>('th[data-svadmin-field="name"]');
      expect(nameHeader?.style.width).toBe(`${autoWidth}px`);
    });
  });

  it('persists merged column layouts through localStorage helpers', () => {
    const key = 'lane1b-helper';
    savePersistedColumnLayout(key, { widths: { name: 180 }, order: ['name', 'department'] });
    savePersistedColumnLayout(key, { widths: { department: 240 }, order: [] });
    const loaded = loadPersistedColumnLayout(key);
    expect(loaded.widths['name']).toBe(180);
    expect(loaded.widths['department']).toBe(240);
    expect(loaded.order).toEqual(['name', 'department']);
  });
});

describe('Horizon-15 Lane 1B h15-5 BetaSchemaForm polymorphic layouts', () => {
  const columns: BetaSchemaLayoutColumn[] = [
    { dataIndex: 'name', title: 'Name', valueType: 'text', required: true, stepIndex: 0 },
    {
      dataIndex: 'status',
      title: 'Status',
      valueType: 'select',
      valueEnum: { open: { text: 'Open' }, closed: { text: 'Closed' } },
      stepIndex: 1,
    },
  ];

  it('renders Form, ModalForm, DrawerForm, StepsForm, QueryFilter, and LightFilter from one schema', async () => {
    const formView = render(BetaSchemaForm, { props: { layoutType: 'Form', columns } });
    expect(formView.container.querySelector('[data-layout-type="Form"]')).toBeTruthy();
    expect(formView.container.querySelectorAll('input, [role="combobox"]').length).toBeGreaterThan(0);
    formView.unmount();
    cleanup();

    const modalView = render(BetaSchemaForm, {
      props: { layoutType: 'ModalForm', title: 'Create User', columns, visible: true },
    });
    await waitFor(() => expect(document.body.querySelector('[data-svadmin-schema-layout="ModalForm"]')).toBeTruthy());
    modalView.unmount();
    cleanup();

    const drawerView = render(BetaSchemaForm, {
      props: { layoutType: 'DrawerForm', title: 'Edit User', columns, visible: true },
    });
    await waitFor(() => expect(document.body.querySelector('[data-svadmin-schema-layout="DrawerForm"]')).toBeTruthy());
    drawerView.unmount();
    cleanup();

    const stepsView = render(BetaSchemaForm, {
      props: {
        layoutType: 'StepsForm',
        columns,
        steps: [{ title: 'Basic' }, { title: 'Review' }],
      },
    });
    expect(stepsView.container.querySelector('[data-svadmin-steps-bar]')).toBeTruthy();
    expect(stepsView.container.textContent).toContain('Basic');
    expect(stepsView.container.textContent).toContain('Review');
    const nameInput = stepsView.container.querySelector<HTMLInputElement>('input[name="name"]');
    if (!nameInput) throw new Error('Expected first step field');
    await fireEvent.input(nameInput, { target: { value: 'Ada' } });
    const nextButton = Array.from(stepsView.container.querySelectorAll('button'))
      .find((button) => /next|下一步/i.test(button.textContent ?? ''));
    if (!nextButton) throw new Error('Expected steps next button');
    await fireEvent.click(nextButton);
    await waitFor(() => expect(stepsView.container.textContent).toContain('2 / 2'));
    stepsView.unmount();
    cleanup();

    const onFinish = vi.fn();
    const onReset = vi.fn();
    const queryView = render(BetaSchemaForm, {
      props: { layoutType: 'QueryFilter', columns, cols: 2, onFinish, onReset },
    });
    expect(queryView.container.querySelector('[data-svadmin-schema-layout="QueryFilter"]')).toBeTruthy();
    const queryInput = queryView.container.querySelector<HTMLInputElement>('input[name="name"]');
    if (!queryInput) throw new Error('Expected query filter input');
    await fireEvent.input(queryInput, { target: { value: 'Alpha' } });
    const searchButton = queryView.container.querySelector<HTMLButtonElement>('.svadmin-btn-search');
    if (!searchButton) throw new Error('Expected query filter search button');
    await fireEvent.click(searchButton);
    await waitFor(() => expect(onFinish).toHaveBeenCalledWith(expect.objectContaining({ name: 'Alpha' })));
    const resetButton = queryView.container.querySelector<HTMLButtonElement>('.svadmin-btn-reset');
    if (!resetButton) throw new Error('Expected query filter reset button');
    await fireEvent.click(resetButton);
    await waitFor(() => expect(onReset).toHaveBeenCalled());
    queryView.unmount();
    cleanup();

    const lightFilterOnFinish = vi.fn();
    const lightView = render(BetaSchemaForm, {
      props: { layoutType: 'LightFilter', columns, onFinish: lightFilterOnFinish },
    });
    expect(lightView.container.querySelector('[data-svadmin-schema-layout="LightFilter"]')).toBeTruthy();
    expect(lightView.container.querySelector('[data-svadmin-component="LightFilter"]')).toBeTruthy();
    lightView.unmount();
  });
});

describe('Horizon-15 Lane 1B h15-5 FormItem async validation', () => {
  it('aborts stale debounced validations and resolves only the latest result', async () => {
    vi.useFakeTimers();
    try {
      const calls: Array<{
        value: string;
        signal: AbortSignal;
        resolve: (result: string | null) => void;
      }> = [];
      const controller = createDebouncedAsyncFieldValidator({
        validateDebounceMs: 40,
        validator: (value, signal) => new Promise<string | null>((resolve) => {
          calls.push({ value: String(value ?? ''), signal, resolve });
        }),
      });

      const first = controller.validate('al');
      expect(controller.isPending()).toBe(true);
      vi.advanceTimersByTime(40);
      expect(calls).toHaveLength(1);
      expect(calls[0]?.value).toBe('al');

      const second = controller.validate('alice');
      expect(calls[0]?.signal.aborted).toBe(true);
      vi.advanceTimersByTime(40);
      expect(calls).toHaveLength(2);
      expect(calls[1]?.value).toBe('alice');

      calls[1]?.resolve('Name is taken');
      await expect(second).resolves.toBe('Name is taken');
      await expect(first).resolves.toBeNull();
      expect(controller.isPending()).toBe(false);

      controller.cancel();
    } finally {
      vi.useRealTimers();
    }
  });

  it('shows validating state, ignores stale slow errors, and renders the final async error', async () => {
    const validate = vi.fn(async (value: unknown, signal: AbortSignal) => {
      const text = String(value ?? '');
      if (text === 'taken') {
        await new Promise((resolve) => setTimeout(resolve, 90));
        if (signal.aborted) return null;
        return 'Username is already taken';
      }
      await new Promise((resolve) => setTimeout(resolve, 10));
      if (signal.aborted) return null;
      return null;
    });

    const view = render(Horizon15FormHost, {
      props: { asyncValidator: validate, validateDebounceMs: 25 },
    });
    const input = view.container.querySelector<HTMLInputElement>('input[name="username"]');
    if (!input) throw new Error('Expected username input');

    await fireEvent.input(input, { target: { value: 'taken' } });
    await waitFor(() => expect(view.container.querySelector('[data-validating="true"]')).toBeTruthy());
    await fireEvent.input(input, { target: { value: 'free' } });
    await new Promise((resolve) => setTimeout(resolve, 150));
    expect(view.container.textContent).not.toContain('Username is already taken');
    expect(view.container.querySelector('[role="alert"]')).toBeNull();
    expect(validate).toHaveBeenCalled();

    await fireEvent.input(input, { target: { value: 'taken' } });
    await waitFor(() => expect(view.container.querySelector('[role="alert"]')?.textContent).toContain('Username is already taken'));
    expect(view.container.querySelector('[data-validating="true"]')).toBeNull();
  });
});
