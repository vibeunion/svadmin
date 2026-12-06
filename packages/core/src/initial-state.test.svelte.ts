import { cleanup, render, waitFor } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useInitialState } from './initial-state.svelte.js';
import InitialStateHarness from './__fixtures__/initial-state.test-host.svelte';

afterEach(() => cleanup());

describe('@svadmin/core initialState controller', () => {
  it('provides initialState, refreshes via async fetcher, and updates via setInitialState', async () => {
    const fetcher = vi.fn(async () => ({ user: { name: 'Alice' }, role: 'admin' }));
    const view = render(InitialStateHarness, {
      props: { fetcher },
    });

    await waitFor(() => {
      expect(view.container.textContent).toContain('Alice');
    });
    expect(fetcher).toHaveBeenCalledTimes(1);

    const mutateBtn = view.container.querySelector<HTMLButtonElement>('[data-update-state]');
    mutateBtn?.click();
    await waitFor(() => {
      expect(view.container.textContent).toContain('Bob');
    });
  });

  it('returns safe noop fallback outside context', async () => {
    const fallback = useInitialState();
    expect(fallback.initialState).toBeUndefined();
    expect(fallback.loading).toBe(false);
    expect(await fallback.refresh()).toBeUndefined();
  });
});
