import { cleanup, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import LiteSearch from './LiteSearch.svelte';

afterEach(cleanup);

describe('LiteSearch', () => {
  it('renders native GET search form preserving parameters and clear link when value is active', () => {
    const view = render(LiteSearch, {
      value: 'orders',
      placeholder: 'Search orders',
      preserveParams: { sort: 'created_at', order: 'desc' },
    });

    const form = view.container.querySelector('form');
    expect(form?.getAttribute('method')?.toLowerCase()).toBe('get');
    const queryInput = view.container.querySelector('input[name="q"]') as HTMLInputElement | null;
    expect(queryInput?.value).toBe('orders');
    const hiddenSort = view.container.querySelector('input[name="sort"]') as HTMLInputElement | null;
    expect(hiddenSort?.value).toBe('created_at');
    expect(view.container.querySelector('a[href="?"]')).toBeTruthy();
  });
});
