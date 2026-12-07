import { cleanup, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import LiteBatchEditModal from './LiteBatchEditModal.svelte';
import LiteCursorListFooter from './LiteCursorListFooter.svelte';
import LiteDataState from './LiteDataState.svelte';
import LiteDateTimeRangePicker from './LiteDateTimeRangePicker.svelte';
import LiteFilterToolbar from './LiteFilterToolbar.svelte';

afterEach(() => cleanup());

describe('Lite composition primitive semantics', () => {
  it('renders datetime ranges as two datetime-local inputs', () => {
    const view = render(LiteDateTimeRangePicker, { label: 'Window', startName: 'from', endName: 'to' });
    const inputs = view.container.querySelectorAll('input[type="datetime-local"]');
    expect(inputs).toHaveLength(2);
    expect((inputs[1] as HTMLInputElement).name).toBe('to');
  });

  it('renders batch edit fields as a native form', () => {
    const view = render(LiteBatchEditModal, {
      selectedCount: 2,
      action: '/batch',
      fields: [{ key: 'status', label: 'Status', type: 'select', options: [{ label: 'Open', value: 'open' }] }],
    });
    expect(view.getByRole('combobox', { name: 'Status' })).toBeTruthy();
    expect(view.container.querySelector('form')?.getAttribute('action')).toBe('/batch');
  });

  it('renders data states with busy and error semantics', () => {
    const loading = render(LiteDataState, { title: 'Orders', state: 'loading' });
    expect(loading.getByRole('status')).toBeTruthy();
    cleanup();
    const error = render(LiteDataState, { title: 'Orders', state: 'error', error: 'network down' });
    expect(error.getByText('network down')).toBeTruthy();
  });

  it('renders filter toolbars as GET search forms', () => {
    const view = render(LiteFilterToolbar, { action: '/orders' });
    const form = view.container.querySelector('form');
    expect(form?.getAttribute('method')).toBe('get');
    expect(form?.getAttribute('role')).toBe('search');
  });

  it('renders cursor pagination links with rel attributes', () => {
    const view = render(LiteCursorListFooter, {
      label: 'Orders',
      page: 2,
      loadedCount: 40,
      hasPrevious: true,
      hasNext: true,
      previousHref: '/?cursor=a',
      nextHref: '/?cursor=b',
    });
    expect(view.getByRole('link', { name: 'Previous' }).getAttribute('rel')).toBe('prev');
    expect(view.getByRole('link', { name: 'Next' }).getAttribute('rel')).toBe('next');
  });
});