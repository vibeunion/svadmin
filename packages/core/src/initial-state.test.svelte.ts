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

  it('does not force loading=true when synchronous initialValue is supplied until async refresh runs', async () => {
    let resolveRefresh!: (v: { user: { name: string }; role: string }) => void;
    const asyncFetcher = vi.fn(
      () => new Promise<{ user: { name: string }; role: string }>((resolve) => { resolveRefresh = resolve; }),
    );
    let ctrl: ReturnType<typeof useInitialState<{ user: { name: string }; role: string }>> | undefined;
    const view = render(InitialStateHarness, {
      props: {
        fetcher: asyncFetcher,
        initialValue: { user: { name: 'SyncInit' }, role: 'admin' },
        onController: (c: ReturnType<typeof useInitialState<{ user: { name: string }; role: string }>>) => { ctrl = c; },
      },
    });

    const span = view.container.querySelector('[data-loading]');
    expect(span?.getAttribute('data-loading')).toBe('false');
    expect(view.container.textContent).toContain('SyncInit');
    expect(ctrl?.loading).toBe(false);
    expect(asyncFetcher).not.toHaveBeenCalled();

    if (!ctrl) throw new Error('Expected initialState controller');
    const refreshPromise = ctrl.refresh();
    expect(ctrl?.loading).toBe(true);
    expect(asyncFetcher).toHaveBeenCalledTimes(1);
    resolveRefresh({ user: { name: 'AsyncUpdated' }, role: 'admin' });
    await refreshPromise;
    await waitFor(() => {
      expect(ctrl?.loading).toBe(false);
      expect(view.container.textContent).toContain('AsyncUpdated');
    });
  });

  it('returns safe noop fallback outside context', async () => {
    const fallback = useInitialState();
    expect(fallback.initialState).toBeUndefined();
    expect(fallback.loading).toBe(false);
    expect(await fallback.refresh()).toBeUndefined();
  });
});
