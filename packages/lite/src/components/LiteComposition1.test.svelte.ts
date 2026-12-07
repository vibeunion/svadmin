import { render } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import LiteDateTimeRangePicker from './LiteDateTimeRangePicker.svelte';
import LiteBatchActionBar from './LiteBatchActionBar.svelte';
import LiteBatchEditModal from './LiteBatchEditModal.svelte';
import LiteCursorListFooter from './LiteCursorListFooter.svelte';
import LiteDataState from './LiteDataState.svelte';
import LiteDataTableShell from './LiteDataTableShell.svelte';
import LiteFilterToolbar from './LiteFilterToolbar.svelte';

describe('Lite composition primitives part 1', () => {
  it('LiteDateTimeRangePicker renders the datetime-range-picker structure', () => {
    const view = render(LiteDateTimeRangePicker, {});
    const root = view.container.querySelector('[data-kind="datetime-range-picker"]');
    expect(root).toBeTruthy();
    expect(root?.tagName).toBe('FIELDSET');
  });

  it('LiteBatchActionBar renders the batch-action-bar structure', () => {
    const view = render(LiteBatchActionBar, {});
    const root = view.container.querySelector('[data-kind="batch-action-bar"]');
    expect(root).toBeTruthy();
    expect(root?.tagName).toBe('FORM');
  });

  it('LiteBatchEditModal renders the batch-edit-modal structure', () => {
    const view = render(LiteBatchEditModal, {});
    const root = view.container.querySelector('[data-kind="batch-edit-modal"]');
    expect(root).toBeTruthy();
    expect(root?.tagName).toBe('SECTION');
  });

  it('LiteCursorListFooter renders the cursor-list-footer structure', () => {
    const view = render(LiteCursorListFooter, {});
    const root = view.container.querySelector('[data-kind="cursor-list-footer"]');
    expect(root).toBeTruthy();
    expect(root?.tagName).toBe('NAV');
  });

  it('LiteDataState renders the data-state structure', () => {
    const view = render(LiteDataState, {});
    const root = view.container.querySelector('[data-kind="data-state"]');
    expect(root).toBeTruthy();
    expect(root?.tagName).toBe('SECTION');
  });

  it('LiteDataTableShell renders the data-table-shell structure', () => {
    const view = render(LiteDataTableShell, {});
    const root = view.container.querySelector('[data-kind="data-table-shell"]');
    expect(root).toBeTruthy();
    expect(root?.tagName).toBe('SECTION');
  });

  it('LiteFilterToolbar renders the filter-toolbar structure', () => {
    const view = render(LiteFilterToolbar, {});
    const root = view.container.querySelector('[data-kind="filter-toolbar"]');
    expect(root).toBeTruthy();
    expect(root?.tagName).toBe('FORM');
  });
});
