import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import Batch3RuntimeHost from './batch3-runtime.test-host.svelte';
import { createRouteTabs } from './route-tabs.svelte.js';
import { clearRequestCache, getCurrentRequestSignal, useRequest } from './useRequest.svelte.js';
import { createRequestClient } from './request.js';
import { clearDictCache } from './dict.svelte.js';

afterEach(() => {
  cleanup();
  clearRequestCache();
  clearDictCache();
  window.sessionStorage.clear();
  window.localStorage.clear();
  vi.restoreAllMocks();
});

describe('Batch 3 core runtime', () => {
  it('supports route-tabs closeLeft, reorder, and storage persistence', () => {
    const key = 'svadmin-test-tabs-b3';
    const tabs = createRouteTabs({ storageKey: key, storage: 'session' });
    tabs.open({ path: '/users', title: 'Users' });
    tabs.open({ path: '/orders', title: 'Orders' });
    tabs.open({ path: '/logs', title: 'Logs' });
    expect(tabs.tabs.map((t) => t.path)).toEqual(['/', '/users', '/orders', '/logs']);

    tabs.reorder('/logs', '/users');
    expect(tabs.tabs.map((t) => t.path)).toEqual(['/', '/logs', '/users', '/orders']);

    tabs.closeLeft('/orders');
    expect(tabs.tabs.map((t) => t.path)).toEqual(['/', '/orders']);

    // Recreate controller from storageKey to confirm persistence
    const restored = createRouteTabs({ storageKey: key, storage: 'session' });
    expect(restored.tabs.map((t) => t.path)).toEqual(['/', '/orders']);
    expect(restored.activeKey).toBe('/orders');
  });

  it('supports useRequest SWR cache, retry, throttle, and real AbortSignal abort', async () => {
    let calls = 0;
    let sawSignal: AbortSignal | undefined;
    const req = useRequest(
      async (query: string) => {
        calls += 1;
        sawSignal = getCurrentRequestSignal();
        if (calls === 1) throw new Error('transient');
        return `ok:${query}`;
      },
      {
        manual: true,
        cacheKey: 'b3-req-key',
        staleTime: 60_000,
        retryCount: 1,
        retryInterval: 5,
      },
    );

    const first = await req.runAsync('alpha');
    expect(first).toBe('ok:alpha');
    expect(calls).toBe(2);
    expect(sawSignal).toBeDefined();
    expect(sawSignal?.aborted).toBe(false);

    // Hit fresh cache without another service call
    const cached = await req.runAsync('alpha');
    expect(cached).toBe('ok:alpha');
    expect(calls).toBe(2);

    // Abort in-flight request via cancel()
    let inflightSignal: AbortSignal | undefined;
    const slowReq = useRequest(
      async () => {
        inflightSignal = getCurrentRequestSignal();
        return await new Promise<string>((_resolve, reject) => {
          inflightSignal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
        });
      },
      { manual: true },
    );
    const pending = slowReq.runAsync();
    expect(inflightSignal?.aborted).toBe(false);
    slowReq.cancel();
    expect(inflightSignal?.aborted).toBe(true);
    await expect(pending).rejects.toThrow();
  });

  it('combines caller signal with request timeout in createRequestClient', async () => {
    let capturedSignal: AbortSignal | undefined;
    const callerController = new AbortController();
    const client = createRequestClient({
      fetchImpl: (async (_url: RequestInfo | URL, init?: RequestInit) => {
        capturedSignal = init?.signal ?? undefined;
        return await new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
        });
      }) as typeof fetch,
      errorConfig: { errorHandler: () => {} },
      timeout: 5000,
    });

    const promise = client.get('/api/items', { signal: callerController.signal }).catch((e) => e);
    await vi.waitFor(() => expect(capturedSignal).toBeDefined());
    callerController.abort();
    await promise;
    expect(capturedSignal?.aborted).toBe(true);
  });

  it('provides initialState, access, models, and cached dict in component tree', async () => {
    render(Batch3RuntimeHost);

    await waitFor(() => {
      expect(screen.getByTestId('initial-loading').textContent).toBe('ready');
      expect(screen.getByTestId('access-admin').textContent).toBe('true:true');
      expect(screen.getByTestId('access-delete').textContent).toBe('false');
      expect(screen.getByTestId('dict-items').textContent).toContain('open=order_status:Open');
      expect(screen.getByTestId('dict-enum').textContent).toBe('order_status:Open');
    });

    await fireEvent.click(screen.getByTestId('model-inc'));
    expect(screen.getByTestId('model-count').textContent).toBe('2:4');
  });

  it('supports route-tabs keepAlive:false, affixTab, icon, dirty and onBeforeClose hook', async () => {
    let allowClose = false;
    const tabs = createRouteTabs({
      onBeforeClose: (tab) => (tab.dirty ? allowClose : true),
    });

    tabs.open({ path: '/dashboard', title: 'Dashboard', affixTab: true, icon: 'home' });
    tabs.open({ path: '/reports', title: 'Reports', keepAlive: false, icon: 'chart' });
    tabs.open({ path: '/editor', title: 'Editor', dirty: true, icon: 'edit' });

    expect(tabs.keepAliveKeys).toEqual(['/', '/dashboard', '/editor']);
    expect(tabs.tabs.find((t) => t.key === '/dashboard')?.pinned).toBe(true);
    expect(tabs.tabs.find((t) => t.key === '/dashboard')?.closable).toBe(false);
    expect(tabs.tabs.find((t) => t.key === '/reports')?.icon).toBe('chart');

    // affixTab cannot be unpinned or closed
    tabs.togglePin('/dashboard');
    expect(tabs.tabs.find((t) => t.key === '/dashboard')?.pinned).toBe(true);
    tabs.close('/dashboard');
    expect(tabs.tabs.some((t) => t.key === '/dashboard')).toBe(true);

    // dirty tab blocked by onBeforeClose returning false
    tabs.close('/editor');
    expect(tabs.tabs.some((t) => t.key === '/editor')).toBe(true);

    // clean tab closes normally
    tabs.close('/reports');
    expect(tabs.tabs.some((t) => t.key === '/reports')).toBe(false);

    // allow close once confirmed
    allowClose = true;
    await tabs.closeAsync('/editor');
    expect(tabs.tabs.some((t) => t.key === '/editor')).toBe(false);
  });

  it('respects manual:true, focusTimespan, cancel() on focus revalidation, and sync cacheKey hit in useRequest', async () => {
    let manualCalls = 0;
    const manualReq = useRequest(async () => {
      manualCalls += 1;
      return 'manual';
    }, { manual: true, refreshOnWindowFocus: true, focusTimespan: 0 });
    window.dispatchEvent(new Event('focus'));
    document.dispatchEvent(new Event('visibilitychange'));
    await Promise.resolve();
    expect(manualCalls).toBe(0);
    manualReq.cancel();

    let nowMs = 10_000;
    vi.spyOn(Date, 'now').mockImplementation(() => nowMs);
    let focusCalls = 0;
    const autoReq = useRequest(async () => {
      focusCalls += 1;
      return `v${focusCalls}`;
    }, { manual: false, refreshOnWindowFocus: true, focusTimespan: 5_000 });

    await waitFor(() => expect(focusCalls).toBe(1));

    // First focus succeeds
    nowMs = 16_000;
    window.dispatchEvent(new Event('focus'));
    await waitFor(() => expect(focusCalls).toBe(2));

    // Within focusTimespan (5000ms) -> throttled
    nowMs = 18_000;
    window.dispatchEvent(new Event('focus'));
    await Promise.resolve();
    expect(focusCalls).toBe(2);

    // Cancel blocks subsequent focus revalidation until explicit run
    nowMs = 25_000;
    autoReq.cancel();
    window.dispatchEvent(new Event('focus'));
    await Promise.resolve();
    expect(focusCalls).toBe(2);

    // Sync cacheKey hit populates data immediately before async SWR refetch
    let swrCalls = 0;
    const primer = useRequest(async () => {
      swrCalls += 1;
      return 'cached-v1';
    }, { manual: true, cacheKey: 'swr-sync-key', staleTime: 0 });
    await primer.runAsync();

    let resolveSecond!: (val: string) => void;
    const secondReq = useRequest(
      () => new Promise<string>((resolve) => { resolveSecond = resolve; }),
      { manual: true, cacheKey: 'swr-sync-key', staleTime: 0 },
    );
    expect(secondReq.data).toBe('cached-v1');
    const pendingSecond = secondReq.runAsync();
    expect(secondReq.data).toBe('cached-v1');
    expect(secondReq.loading).toBe(true);
    resolveSecond('fresh-v2');
    expect(await pendingSecond).toBe('fresh-v2');
    expect(secondReq.data).toBe('fresh-v2');
    expect(swrCalls).toBe(1);
  });

  it('supports batchProvider, useDicts, and clearDictCache clearing both module and context caches', async () => {
    const { provideDictProvider, useDicts, useDict } = await import('./dict.svelte.js');
    const batchCalls: string[][] = [];
    provideDictProvider(
      async (code) => [{ label: `single:${code}`, value: code }],
      {
        batchProvider: async (codes) => {
          batchCalls.push(codes);
          return Object.fromEntries(
            codes.map((code) => [code, [{ label: `${code}:Ready`, value: 'ready' }]]),
          );
        },
      },
    );

    const multi = useDicts(['status', 'priority'], { manual: true });
    await multi.refresh();
    expect(batchCalls).toEqual([['status', 'priority']]);
    expect(multi.get('status')[0]?.label).toBe('status:Ready');
    expect(multi.getValueEnum('priority')['ready']).toEqual({ text: 'priority:Ready' });

    // Single useDict hits shared cache populated by batchProvider
    const single = useDict('status', { manual: true });
    expect(single.items[0]?.label).toBe('status:Ready');

    clearDictCache('status');
    const afterClear = useDict('status', { manual: true });
    expect(afterClear.items).toEqual([]);
  });
});
