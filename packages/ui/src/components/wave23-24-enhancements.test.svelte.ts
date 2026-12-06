import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import Wave2324Harness from '../../test/fixtures/Wave2324Harness.svelte';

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

afterEach(() => {
  cleanup();
});

describe('Waves 23-24 enterprise enhancements', () => {
  it('propagates ConfigProvider variant across form primitives and composite controls', () => {
    const { container } = render(Wave2324Harness, { props: { mode: 'variants', variant: 'filled' } });
    const variantNodes = container.querySelectorAll('[data-variant="filled"]');
    expect(variantNodes.length).toBeGreaterThanOrEqual(7);
  });

  it('supports AutoTable headerFilter, multiSort priority badges, rowClassName, and row clicks', async () => {
    const onRowClick = vi.fn();
    const onRowDoubleClick = vi.fn();
    const { container } = render(Wave2324Harness, {
      props: { mode: 'auto-table', onRowClick, onRowDoubleClick },
    });

    await waitFor(() => {
      expect(container.querySelectorAll('tbody tr').length).toBe(3);
    });

    const inactiveRow = container.querySelector<HTMLTableRowElement>('tbody tr.row-inactive-highlight');
    expect(inactiveRow).not.toBeNull();
    if (inactiveRow) {
      await fireEvent.click(inactiveRow);
      await fireEvent.dblClick(inactiveRow);
    }
    expect(onRowClick).toHaveBeenCalledTimes(1);
    expect(onRowDoubleClick).toHaveBeenCalledTimes(1);

    const sortName = container.querySelector<HTMLButtonElement>('[data-column-sort="name"]');
    expect(sortName).not.toBeNull();
    if (sortName) {
      await fireEvent.click(sortName);
      await waitFor(() => {
        expect(container.querySelector('[data-sort-priority="name"]')).not.toBeNull();
      });
    }
    const sortScore = container.querySelector<HTMLButtonElement>('[data-column-sort="score"]');
    expect(sortScore).not.toBeNull();
    if (sortScore) {
      await fireEvent.click(sortScore);
      await waitFor(() => {
        expect(container.querySelector('[data-sort-priority="name"]')).not.toBeNull();
        expect(container.querySelector('[data-sort-priority="score"]')).not.toBeNull();
      });
    }

    const filterBtn = container.querySelector<HTMLButtonElement>('button[aria-label*="Service"]');
    expect(filterBtn).not.toBeNull();
  });

  it('isolates AdminApp route crashes cleanly and renders shell extension slots', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      const { container } = render(Wave2324Harness, {
        props: { mode: 'admin-route-isolation', crashDashboard: true },
      });

      expect(container.querySelector('[data-error-boundary-inline="true"]')).not.toBeNull();
      expect(container.querySelector('[data-test-menu-header]')).not.toBeNull();
      expect(container.querySelector('[data-test-menu-footer]')).not.toBeNull();
      expect(container.querySelector('[data-test-header-action]')).not.toBeNull();
      expect(consoleSpy).toHaveBeenCalled();
    } finally {
      consoleSpy.mockRestore();
    }
  });

  it('supports CheckboxGroup, FieldRenderer checkbox-group, and standalone local AutoComplete', async () => {
    const onCheckboxChange = vi.fn();
    const onAutoCompleteChange = vi.fn();
    const view = render(Wave2324Harness, {
      props: { mode: 'checkbox-autocomplete', onCheckboxChange, onAutoCompleteChange },
    });

    expect(view.container.querySelector('[data-svadmin-component="CheckboxGroup"][data-direction="vertical"]')).not.toBeNull();
    expect(view.container.querySelectorAll('[data-svadmin-component="CheckboxGroup"]').length).toBeGreaterThanOrEqual(2);

    const selectAll = view.getByRole('checkbox', { name: 'Select all' });
    await fireEvent.click(selectAll);
    expect(onCheckboxChange).toHaveBeenCalledWith(['email', 'webhook', 'sms']);

    const combo = view.getByRole('combobox', { name: 'Standalone lookup' });
    await fireEvent.focus(combo);
    expect(await view.findByText('Core')).toBeTruthy();
    await fireEvent.input(combo, { target: { value: 'Audit' } });
    const auditOption = await view.findByRole('option', { name: /Audit Stream/i });
    await fireEvent.click(auditOption);
    expect(onAutoCompleteChange).toHaveBeenCalledWith('audit');

    await fireEvent.input(combo, { target: { value: 'Custom Free Text' } });
    expect(onAutoCompleteChange).toHaveBeenLastCalledWith('Custom Free Text');
  });

  it('collapses Cascader and TreeSelect checked values when showCheckedStrategy="parent"', async () => {
    const onCascaderChange = vi.fn();
    const onTreeChange = vi.fn();
    const view = render(Wave2324Harness, {
      props: {
        mode: 'checked-strategy',
        cascaderStrategy: 'parent',
        treeStrategy: 'parent',
        onCascaderChange,
        onTreeChange,
      },
    });

    const cascaderTrigger = view.container.querySelector('[data-testid="cascader"] button');
    expect(cascaderTrigger).not.toBeNull();
    if (cascaderTrigger) await fireEvent.click(cascaderTrigger);
    const parentCheck = await view.findByRole('checkbox', { name: 'Select Zhejiang' });
    await fireEvent.click(parentCheck);
    await waitFor(() => expect(onCascaderChange).toHaveBeenCalled());
    expect(onCascaderChange.mock.calls.at(-1)?.[0]).toEqual([['zhejiang']]);

    const treeBtn = view.getByRole('button', { name: 'Strategy TreeSelect' });
    await fireEvent.click(treeBtn);
    const parentNode = await view.findByRole('treeitem', { name: 'Engineering' });
    await fireEvent.click(parentNode);
    await waitFor(() => expect(onTreeChange).toHaveBeenCalled());
    expect(onTreeChange.mock.calls.at(-1)?.[0]).toEqual(['dept-1']);
  });

  it('renders ProCardGroup 24-grid, PageContainer loading/tabExtra/watermark, and Steps percent/inline', async () => {
    const view = render(Wave2324Harness, { props: { mode: 'pro-layout-steps' } });

    expect(view.container.querySelector('[data-svadmin-component="ProCardGroup"]')).not.toBeNull();
    expect(view.container.querySelectorAll('[data-col-span="12"]').length).toBe(2);
    expect(view.container.querySelector('[data-svadmin-component="ProSkeleton"]')).not.toBeNull();
    expect(view.container.querySelector('[data-slot="tab-bar-extra"]')).not.toBeNull();

    const toggle = view.container.querySelector<HTMLButtonElement>('[data-toggle-page-loading]');
    if (toggle) await fireEvent.click(toggle);
    await waitFor(() => {
      expect(view.container.querySelector('[data-svadmin-watermark]')).not.toBeNull();
      expect(view.container.querySelector('[data-page-content]')).not.toBeNull();
    });

    expect(view.container.querySelector('[data-step-percent="65"]')).not.toBeNull();
    expect(view.container.querySelector('[data-type="inline"]')).not.toBeNull();
  });
});
