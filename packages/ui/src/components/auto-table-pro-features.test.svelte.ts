import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetToast } from '@svadmin/core';
import AutoTableProHarness from '../../test/fixtures/AutoTableProHarness.svelte';
import type { AutoTableActionRef } from './auto-table-enhancements.js';

describe('AutoTable pro features', () => {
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
  });

  it('supports sticky column pinning, resize handles, and actionRef pinning/reset', async () => {
    let ref: AutoTableActionRef | undefined;
    const onColumnPinningChange = vi.fn();

    const { container } = render(AutoTableProHarness, {
      props: {
        defaultColumnPinning: { left: ['name'], right: ['_actions'] },
        resizableColumns: true,
        onColumnPinningChange,
        actionRef: (actions) => { ref = actions; },
      },
    });

    await waitFor(() => {
      expect(container.querySelector('th[data-svadmin-field="name"][data-sticky="left"]')).toBeTruthy();
      expect(container.querySelector('th[data-svadmin-field="_actions"][data-sticky="right"]')).toBeTruthy();
    });

    const nameHead = container.querySelector('th[data-svadmin-field="name"]');
    expect(nameHead?.getAttribute('data-sticky-edge')).toBe('left');
    expect(nameHead?.getAttribute('style')).toMatch(/--svadmin-sticky-offset:\s*0px/);
    expect(container.querySelectorAll('.svadmin-table-resizer').length).toBeGreaterThan(0);

    // Trigger actionRef updates
    expect(ref).toBeDefined();
    ref?.setColumnPinning({ left: ['name', 'department'], right: ['_actions'] });
    expect(onColumnPinningChange).toHaveBeenCalledWith({ left: ['name', 'department'], right: ['_actions'] });

    await waitFor(() => {
      const deptHead = container.querySelector('th[data-svadmin-field="department"][data-sticky="left"]');
      expect(deptHead).toBeTruthy();
      expect(deptHead?.getAttribute('data-sticky-edge')).toBe('left');
    });

    // Double-click resizer resets column size cleanly without error
    const resizer = container.querySelector<HTMLButtonElement>('.svadmin-table-resizer');
    expect(resizer).toBeTruthy();
    if (resizer) await fireEvent.dblClick(resizer);
  });

  it('renders multi-level column groups and merges body cells via cellSpan', async () => {
    const { container } = render(AutoTableProHarness, {
      props: {
        columnGroups: [
          { id: 'identity', label: 'Identity Info', children: ['name', 'department'] },
        ],
        cellSpan: ({ field, rowIndex, data }) => {
          if (field.key !== 'department') return undefined;
          const current = data[rowIndex]?.['department'];
          const prev = rowIndex > 0 ? data[rowIndex - 1]?.['department'] : undefined;
          if (rowIndex > 0 && current === prev) return { rowSpan: 0 };
          let count = 1;
          while (rowIndex + count < data.length && data[rowIndex + count]?.['department'] === current) {
            count += 1;
          }
          return count > 1 ? { rowSpan: count } : undefined;
        },
      },
    });

    await waitFor(() => {
      const groupTh = container.querySelector('th[data-svadmin-column-group="identity"]');
      expect(groupTh?.textContent?.trim()).toBe('Identity Info');
      expect(groupTh?.getAttribute('colspan')).toBe('2');
    });

    const deptCells = container.querySelectorAll('tbody td[data-svadmin-field="department"]');
    // 3 rows with 2 merged Engineering + 1 Design => 2 DOM td cells rendered
    expect(deptCells).toHaveLength(2);
    expect(deptCells[0]?.getAttribute('rowspan')).toBe('2');
    expect(deptCells[0]?.textContent?.trim()).toBe('Engineering');
    expect(deptCells[1]?.textContent?.trim()).toBe('Design');
  });

  it('supports radio selection mode, getRowSelectable/rowDisabledReason, and onSelectionChange', async () => {
    const onSelectionChange = vi.fn();
    let ref: AutoTableActionRef | undefined;

    const { container } = render(AutoTableProHarness, {
      props: {
        selectionMode: 'radio',
        getRowSelectable: (row) => row['status'] !== 'disabled',
        rowDisabledReason: (row) => (row['status'] === 'disabled' ? 'Account is disabled' : undefined),
        onSelectionChange,
        actionRef: (actions) => { ref = actions; },
      },
    });

    await waitFor(() => {
      const radios = container.querySelectorAll<HTMLInputElement>('.svadmin-auto-table__desktop input[type="radio"].svadmin-table-radio');
      expect(radios).toHaveLength(3);
    });

    const radios = Array.from(container.querySelectorAll<HTMLInputElement>('.svadmin-auto-table__desktop input[type="radio"].svadmin-table-radio'));
    expect(radios[0]?.disabled).toBe(false);
    expect(radios[1]?.disabled).toBe(true);
    expect(radios[1]?.getAttribute('data-disabled-reason')).toBe('Account is disabled');
    expect(radios[2]?.disabled).toBe(false);

    // Select row 1 then row 3 -> radio guarantees single selection
    if (!radios[0] || !radios[2]) throw new Error('Expected radio inputs');
    await fireEvent.click(radios[0]);
    await waitFor(() => {
      expect(ref?.getSelectedIds()).toEqual(['1']);
    });

    await fireEvent.click(radios[2]);
    await waitFor(() => {
      expect(ref?.getSelectedIds()).toEqual(['3']);
      expect(onSelectionChange).toHaveBeenCalled();
    });

    ref?.clearSelection();
    await waitFor(() => {
      expect(ref?.getSelectedIds()).toEqual([]);
    });
  });

  it('renders top AutoTableFilterBar when filterMode="bar" and filters records', async () => {
    const onGetList = vi.fn();
    const { container, findByLabelText } = render(AutoTableProHarness, {
      props: {
        filterMode: 'bar',
        onGetList,
      },
    });

    await waitFor(() => {
      expect(container.querySelector('[data-svadmin-component="AutoTableFilterBar"]')).toBeTruthy();
    });

    const filterBar = container.querySelector<HTMLElement>('[data-svadmin-component="AutoTableFilterBar"]');
    expect(filterBar).toBeTruthy();

    const deptInput = await findByLabelText('Department') as HTMLInputElement;
    await fireEvent.input(deptInput, { target: { value: 'Design' } });
    const submitBtn = filterBar?.querySelector<HTMLButtonElement>('button[type="submit"]');
    expect(submitBtn).toBeTruthy();
    if (submitBtn) await fireEvent.click(submitBtn);

    await waitFor(() => {
      const rows = container.querySelectorAll('tbody tr');
      expect(rows).toHaveLength(1);
      expect(container.textContent).toContain('Cara');
    });
  });

  it('supports pollingInterval periodic refetch and actionRef.reload/reset', async () => {
    let calls = 0;
    let ref: AutoTableActionRef | undefined;

    render(AutoTableProHarness, {
      props: {
        pollingInterval: 180,
        onGetList: () => { calls += 1; },
        actionRef: (actions) => { ref = actions; },
      },
    });

    await waitFor(() => {
      expect(calls).toBeGreaterThanOrEqual(2);
    }, { timeout: 1500 });

    const beforeReload = calls;
    await new Promise((resolve) => setTimeout(resolve, 30));
    await ref?.reload();
    await waitFor(() => {
      expect(calls).toBeGreaterThan(beforeReload);
    });
  });
});
