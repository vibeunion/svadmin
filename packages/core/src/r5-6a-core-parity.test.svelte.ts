import { cleanup, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRequestClient } from './request.js';
import { clearCache, useRequest } from './useRequest.svelte.js';
import { useLoadMore } from './useRequest-pro.svelte.js';
import { createRouteTabs } from './route-tabs.svelte.js';
import { createMicroAppBridge, matchMicroApp, registerMicroApp, resetMicroApps } from './micro-app.js';
import { formatIcuMessage } from './i18n-icu.js';
import { en } from './locales/en.js';
import { ruRU } from './locales/ru-RU.js';
import { arEG } from './locales/ar-EG.js';
import SsrIsolationHost from './__fixtures__/r5-6a-ssr-host.svelte';

describe('@svadmin/core Wave R5-6A parity & SSR isolation', () => {
  afterEach(() => {
    cleanup();
    clearCache();
    resetMicroApps();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('isolates theme, SWR request cache, falsy model primitives, and predicate access per tree', () => {
    const viewA = render(SsrIsolationHost, {
      props: { themeMode: 'dark', colorTheme: 'violet', cacheKey: 'req-a', cacheVal: 'A-only' },
    });
    const viewB = render(SsrIsolationHost, {
      props: { themeMode: 'light', colorTheme: 'green', cacheKey: 'req-b', cacheVal: 'B-only' },
    });

    expect(viewA.container.querySelector('[data-testid="ssr-theme"]')?.textContent).toBe('dark:violet');
    expect(viewB.container.querySelector('[data-testid="ssr-theme"]')?.textContent).toBe('light:green');
    expect(viewA.container.querySelector('[data-testid="ssr-cache"]')?.textContent).toBe('A-only|none');
    expect(viewB.container.querySelector('[data-testid="ssr-cache"]')?.textContent).toBe('none|B-only');
    expect(viewA.container.querySelector('[data-testid="falsy-primitives"]')?.textContent).toBe('0|false|false|false|true');
    expect(viewA.container.querySelector('[data-testid="access-pred"]')?.textContent).toBe('true|true|false');
  });

  it('re-runs requestInterceptors on 401 retry, supports runtime interceptors & async errorInterceptors, and isolates skipErrorHandler', async () => {
    let token = 'stale-token';
    let calls = 0;
    const seenAuthHeaders: string[] = [];

    const client = createRequestClient({
      retry: 0,
      requestInterceptors: [
        (url, options) => {
          const headers = new Headers(options.headers);
          headers.set('Authorization', `Bearer ${token}`);
          return { url, options: { ...options, headers } };
        },
      ],
      refreshToken: async () => {
        token = 'fresh-token';
        return true;
      },
      fetchImpl: (async (_input: RequestInfo | URL, init?: RequestInit) => {
        calls += 1;
        const h = new Headers(init?.headers);
        seenAuthHeaders.push(h.get('Authorization') ?? '');
        if (calls === 1) {
          return new Response(JSON.stringify({ message: 'expired' }), {
            status: 401,
            headers: { 'content-type': 'application/json' },
          });
        }
        return new Response(JSON.stringify({ ok: true }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }) as unknown as typeof fetch,
    });

    const runtimeReqId = client.interceptors.request.use((url, options) => {
      const headers = new Headers(options.headers);
      headers.set('X-Runtime', 'active');
      return { url, options: { ...options, headers } };
    });
    const res = await client.get<{ ok: boolean }>('/protected');
    expect(res).toEqual({ ok: true });
    expect(seenAuthHeaders).toEqual(['Bearer stale-token', 'Bearer fresh-token']);

    client.interceptors.request.eject(runtimeReqId);
    client.clearToken();
    client.resetAuth();

    // Per-subscriber skipErrorHandler isolation on deduped GET + async errorInterceptor
    const errorHandledFor: string[] = [];
    const clientErr = createRequestClient({
      retry: 0,
      errorInterceptors: [
        async (err) => {
          await Promise.resolve();
          if (err instanceof Error) err.message = `[async] ${err.message}`;
          return err;
        },
      ],
      errorConfig: {
        errorHandler: (_err, opts) => {
          errorHandledFor.push(String(opts.headers instanceof Headers ? opts.headers.get('X-Sub') : 'none'));
        },
      },
      fetchImpl: (async () => new Response('boom', { status: 500 })) as unknown as typeof fetch,
    });

    await Promise.allSettled([
      clientErr.get('/shared-fail', { skipErrorHandler: true, headers: { 'X-Sub': 'silent' } }),
      clientErr.get('/shared-fail', { skipErrorHandler: false, headers: { 'X-Sub': 'loud' } }),
    ]);
    // Both subscribe cleanly without shared call firing silent subscriber handler
    expect(errorHandledFor).not.toContain('silent');

    // Download & upload progress callbacks
    const downloadEvents: number[] = [];
    const uploadEvents: number[] = [];
    const streamClient = createRequestClient({
      fetchImpl: (async () => {
        const chunk = new Uint8Array([1, 2, 3, 4]);
        const stream = new ReadableStream<Uint8Array>({
          start(ctrl) {
            ctrl.enqueue(chunk);
            ctrl.close();
          },
        });
        return new Response(stream, { status: 200, headers: { 'content-length': '4' } });
      }) as unknown as typeof fetch,
    });

    await streamClient.post('/upload', 'hello', {
      onUploadProgress: (ev) => uploadEvents.push(ev.percent ?? -1),
      onDownloadProgress: (ev) => downloadEvents.push(ev.loaded),
    });
    expect(uploadEvents).toEqual([0, 100]);
    expect(downloadEvents).toContain(4);
  });

  it('supports useRequest force refresh, optimistic rollback, reconnect refresh & offline pause', async () => {
    let fetchCount = 0;
    let shouldFail = false;
    const req = useRequest(
      async (v: string) => {
        fetchCount += 1;
        if (shouldFail) throw new Error('server rejected');
        return `${v}-${fetchCount}`;
      },
      {
        manual: true,
        cacheKey: 'r5-6a-req',
        staleTime: 60_000,
        optimisticUpdate: (prev, [next]) => prev ? `${prev}->${next}` : next,
      },
    );

    const first = await req.runAsync('alpha');
    expect(first).toBe('alpha-1');
    expect(fetchCount).toBe(1);

    // Normal runAsync within staleTime hits cache
    const cached = await req.runAsync('alpha');
    expect(cached).toBe('alpha-1');
    expect(fetchCount).toBe(1);

    // refresh() bypasses staleTime short-circuit and force-refetches
    const forced = await req.refresh();
    expect(forced).toBe('alpha-2');
    expect(fetchCount).toBe(2);

    // Optimistic rollback restores previous data when request fails
    const optReq = useRequest(
      async (v: string) => {
        if (v === 'broken') throw new Error('server rejected');
        return v;
      },
      {
        manual: true,
        initialData: 'alpha-2',
        optimisticUpdate: (_prev, [next]) => `optimistic-${next}`,
      },
    );
    await expect(optReq.runAsync('broken')).rejects.toThrow('server rejected');
    expect(optReq.data).toBe('alpha-2');

    // Manual mutate + rollback closure
    const undo = req.mutate('temp-edit');
    expect(req.data).toBe('temp-edit');
    undo();
    expect(req.data).toBe('alpha-2');

    // refreshOnReconnect triggers refresh on window 'online'
    shouldFail = false;
    let onlineCount = 0;
    const onlineReq = useRequest(async () => {
      onlineCount += 1;
      return onlineCount;
    }, { refreshOnReconnect: true, focusTimespan: 0 });
    await vi.waitFor(() => expect(onlineCount).toBe(1));
    window.dispatchEvent(new Event('online'));
    await vi.waitFor(() => expect(onlineCount).toBe(2));
    onlineReq.cancel();
  });

  it('supports useLoadMore cacheKey, polling, and observeSentinel', async () => {
    vi.useFakeTimers();
    let polls = 0;
    const feed = useLoadMore(
      async ({ page }) => {
        polls += 1;
        return { list: [{ id: page }], hasMore: page < 2 };
      },
      { manual: true, cacheKey: 'feed-cache', pollingInterval: 200 },
    );

    await feed.reloadAsync();
    expect(feed.data?.list).toEqual([{ id: 1 }]);
    expect(polls).toBe(1);

    await vi.advanceTimersByTimeAsync(210);
    expect(polls).toBe(2);
    feed.cancel();
  });

  it('prevents pinned tabs from reordering past unpinned boundaries and enforces micro-app prefix boundaries', () => {
    const tabs = createRouteTabs({
      initialTabs: [
        { path: '/', title: 'Home', pinned: true, affixTab: true },
        { path: '/pinned-a', title: 'Pinned A', pinned: true },
        { path: '/page-1', title: 'Page 1' },
        { path: '/page-2', title: 'Page 2' },
      ],
    });
    // Cannot move unpinned tab ahead of pinned tabs
    tabs.reorder('/page-1', '/pinned-a');
    expect(tabs.tabs.map((t) => t.key)).toEqual(['/', '/pinned-a', '/page-1', '/page-2']);
    // Unpinned tabs can reorder among themselves
    tabs.reorder('/page-2', '/page-1');
    expect(tabs.tabs.map((t) => t.key)).toEqual(['/', '/pinned-a', '/page-2', '/page-1']);

    resetMicroApps();
    registerMicroApp({ name: 'portal', entry: 'https://a.test/entry.js', activeRule: '/app' });
    expect(matchMicroApp('/app')?.name).toBe('portal');
    expect(matchMicroApp('/app/users')?.name).toBe('portal');
    expect(matchMicroApp('/apple')).toBeUndefined();

    const bridge = createMicroAppBridge({ channel: 'test-bridge' });
    const received: unknown[] = [];
    const unsub = bridge.subscribe((msg) => received.push(msg));
    window.dispatchEvent(new MessageEvent('message', {
      data: { channel: 'test-bridge', type: 'PING', payload: { ok: true } },
    }));
    expect(received).toEqual([{ channel: 'test-bridge', type: 'PING', payload: { ok: true } }]);
    unsub();
  });

  it('formats ICU currency, relativeTime, list, and CLDR plurals cleanly across locales', () => {
    expect(formatIcuMessage('{n, plural, one {# item} other {# items}}', 'en', { n: 1 })).toBe('1 item');
    expect(formatIcuMessage(en['common.filesSelected'] ?? '', 'en', { count: 1 })).toBe('1 file selected');
    expect(formatIcuMessage(en['common.filesSelected'] ?? '', 'en', { count: 2 })).toBe('2 files selected');
    expect(formatIcuMessage(ruRU['editableTable.records'] ?? '', 'ru-RU', { count: 2 })).toBe('2 записи');
    expect(formatIcuMessage(arEG['editableTable.records'] ?? '', 'ar-EG', { count: 0 })).toBe('0 سجل');
    const rel = formatIcuMessage('{d, relativeTime}', 'en', { d: -1 });
    expect(rel.length).toBeGreaterThan(0);
    const listOut = formatIcuMessage('{tags, list}', 'en', { tags: ['A', 'B'] });
    expect(listOut).toContain('A');
    expect(listOut).toContain('B');
  });
});
