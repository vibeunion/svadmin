import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearCache,
  getCache,
  invalidateRequestCache,
  resolveDataState,
  setCache,
  useRequest,
} from './useRequest.svelte.js';
import {
  useLoadMore,
  usePagination,
} from './useRequest-pro.svelte.js';

describe('@svadmin/core useRequest Pro ergonomics', () => {
  afterEach(() => {
    clearCache();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('supports shared cacheKey cross-instance deduplication and getCache/setCache/clearCache helpers', async () => {
    let calls = 0;
    let resolveFetch!: (val: { count: number }) => void;
    const service = () => {
      calls += 1;
      return new Promise<{ count: number }>((resolve) => {
        resolveFetch = resolve;
      });
    };

    const reqA = useRequest(service, { manual: true, cacheKey: 'shared-stats', staleTime: 10_000 });
    const reqB = useRequest(service, { manual: true, cacheKey: 'shared-stats', staleTime: 10_000 });

    const pA = reqA.runAsync();
    const pB = reqB.runAsync();
    expect(calls).toBe(1);

    resolveFetch({ count: 7 });
    const [resA, resB] = await Promise.all([pA, pB]);
    expect(resA).toEqual({ count: 7 });
    expect(resB).toEqual({ count: 7 });
    expect(getCache<{ count: number }>('shared-stats')?.data).toEqual({ count: 7 });

    setCache('shared-stats', { count: 42 });
    expect(reqA.data).toEqual({ count: 42 });
    expect(reqB.data).toEqual({ count: 42 });

    clearCache('shared-stats');
    expect(getCache('shared-stats')).toBeUndefined();
  });

  it('supports debounceLeading, debounceMaxWait, throttleLeading, and throttleTrailing', async () => {
    vi.useFakeTimers();

    const debouncedCalls: string[] = [];
    const debounced = useRequest(
      async (q: string) => {
        debouncedCalls.push(q);
        return q;
      },
      { manual: true, debounceWait: 100, debounceLeading: true, debounceMaxWait: 150 },
    );

    debounced.run('a');
    expect(debouncedCalls).toEqual(['a']);
    vi.advanceTimersByTime(60);
    debounced.run('b');
    vi.advanceTimersByTime(60);
    debounced.run('c');
    // At t=120 (< 60+100=160 and < 150), still pending
    expect(debouncedCalls).toEqual(['a']);
    // Advance past debounceMaxWait (150ms from 'b' or burst)
    vi.advanceTimersByTime(90);
    expect(debouncedCalls).toEqual(['a', 'c']);

    const throttledCalls: string[] = [];
    const throttled = useRequest(
      async (q: string) => {
        throttledCalls.push(q);
        return q;
      },
      { manual: true, throttleWait: 100, throttleLeading: false, throttleTrailing: true },
    );

    throttled.run('t1');
    throttled.run('t2');
    expect(throttledCalls).toEqual([]);
    vi.advanceTimersByTime(100);
    expect(throttledCalls).toEqual(['t2']);

    debounced.cancel();
    throttled.cancel();
  });

  it('runs refreshDepsAction instead of default run when refreshDeps change', async () => {
    let dep = $state(1);
    let serviceCalls = 0;
    let actionCalls = 0;

    const cleanup = $effect.root(() => {
      useRequest(
        async () => {
          serviceCalls += 1;
          return serviceCalls;
        },
        {
          manual: false,
          refreshDeps: () => dep,
          refreshDepsAction: () => {
            actionCalls += 1;
          },
        },
      );
    });

    await vi.waitFor(() => expect(serviceCalls).toBe(1));
    expect(actionCalls).toBe(0);

    dep = 2;
    await vi.waitFor(() => expect(actionCalls).toBe(1));
    expect(serviceCalls).toBe(1);
    cleanup();
  });

  it('supports usePagination with current/pageSize/total/changeCurrent/changePageSize/changePagination', async () => {
    const pager = usePagination(
      async ({ current, pageSize }) => ({
        list: Array.from({ length: pageSize }, (_, idx) => `${current}-${idx}`),
        total: 45,
      }),
      { defaultCurrent: 1, defaultPageSize: 10 },
    );

    await vi.waitFor(() => expect(pager.data?.list).toHaveLength(10));
    expect(pager.pagination.current).toBe(1);
    expect(pager.pagination.pageSize).toBe(10);
    expect(pager.pagination.total).toBe(45);
    expect(pager.pagination.totalPage).toBe(5);

    pager.pagination.changeCurrent(3);
    await vi.waitFor(() => expect(pager.data?.list?.[0]).toBe('3-0'));
    expect(pager.pagination.current).toBe(3);

    pager.pagination.changePageSize(20);
    await vi.waitFor(() => expect(pager.data?.list).toHaveLength(20));
    expect(pager.pagination.current).toBe(1);
    expect(pager.pagination.pageSize).toBe(20);
    expect(pager.pagination.totalPage).toBe(3);

    pager.pagination.changePagination(2, 15);
    await vi.waitFor(() => expect(pager.data?.list).toHaveLength(15));
    expect(pager.pagination.current).toBe(2);
    expect(pager.pagination.pageSize).toBe(15);
    expect(pager.pagination.totalPage).toBe(3);
    pager.cancel();
  });

  it('supports useLoadMore with cursor/page append, loadingMore, noMore, and reload', async () => {
    let resolveSecond!: (val: { list: string[]; nextCursor: string | null }) => void;
    const feed = useLoadMore<{ list: string[]; nextCursor: string | null }>(
      async ({ page, cursor }) => {
        if (page === 1) {
          return { list: ['item-1', 'item-2'], nextCursor: 'c2' };
        }
        expect(cursor).toBe('c2');
        return await new Promise((resolve) => {
          resolveSecond = resolve;
        });
      },
      { pageSize: 2 },
    );

    await vi.waitFor(() => expect(feed.data?.list).toEqual(['item-1', 'item-2']));
    expect(feed.noMore).toBe(false);

    const morePromise = feed.loadMoreAsync();
    expect(feed.loadingMore).toBe(true);
    expect(feed.loading).toBe(false);

    resolveSecond({ list: ['item-3'], nextCursor: null });
    await morePromise;

    expect(feed.loadingMore).toBe(false);
    expect(feed.data?.list).toEqual(['item-1', 'item-2', 'item-3']);
    expect(feed.noMore).toBe(true);

    await feed.reloadAsync();
    expect(feed.data?.list).toEqual(['item-1', 'item-2']);
    expect(feed.noMore).toBe(false);
    feed.cancel();
  });

  it('distinguishes initialLoading from refreshing, supports dynamic cacheKey, and maps resolveDataState cleanly', async () => {
    let resolveCall!: (val: { total: number; window: string }) => void;
    const fetchSummary = (_windowKey: string) =>
      new Promise<{ total: number; window: string }>((resolve) => {
        resolveCall = resolve;
      });

    const stats = useRequest(fetchSummary, {
      manual: true,
      cacheKey: (windowKey) => `dashboard:summary:${windowKey}`,
      staleTime: 20_000,
    });

    expect(stats.initialLoading).toBe(false);
    expect(stats.refreshing).toBe(false);
    expect(resolveDataState(stats)).toEqual({
      blocking: 'empty',
      refreshing: false,
      state: 'empty',
    });

    const firstFetch = stats.runAsync('today');
    expect(stats.loading).toBe(true);
    expect(stats.initialLoading).toBe(true);
    expect(stats.refreshing).toBe(false);
    expect(resolveDataState(stats)).toEqual({
      blocking: 'loading',
      refreshing: false,
      state: 'loading',
    });

    resolveCall({ total: 18, window: 'today' });
    await firstFetch;
    expect(stats.data).toEqual({ total: 18, window: 'today' });
    expect(stats.initialLoading).toBe(false);
    expect(stats.refreshing).toBe(false);
    expect(resolveDataState(stats)).toEqual({
      blocking: null,
      refreshing: false,
      state: null,
    });

    // Switching to an uncached dynamic cacheKey retains previous data by default (refreshing=true, blocking=null)
    const secondFetch = stats.runAsync('7d');
    expect(stats.data).toEqual({ total: 18, window: 'today' });
    expect(stats.initialLoading).toBe(false);
    expect(stats.refreshing).toBe(true);
    expect(resolveDataState(stats)).toEqual({
      blocking: null,
      refreshing: true,
      state: 'refreshing',
    });

    resolveCall({ total: 126, window: '7d' });
    await secondFetch;
    expect(stats.data).toEqual({ total: 126, window: '7d' });
    expect(stats.refreshing).toBe(false);

    // Switching back to 'today' within staleTime hits cache synchronously with zero loading flicker
    const cachedToday = await stats.runAsync('today');
    expect(cachedToday).toEqual({ total: 18, window: 'today' });
    expect(stats.data).toEqual({ total: 18, window: 'today' });
    expect(stats.loading).toBe(false);
    stats.cancel();
  });

  it('invalidates by prefix/RegExp and triggers background revalidation on mounted subscribers without clearing existing data', async () => {
    let version = 0;
    let resolvePending!: (val: { version: number }) => void;
    let blockNext = false;

    const reqToday = useRequest(
      async (windowKey: string) => {
        version += 1;
        if (blockNext) {
          return await new Promise<{ version: number; windowKey?: string }>((resolve) => {
            resolvePending = resolve;
          });
        }
        return { version, windowKey };
      },
      {
        manual: true,
        defaultParams: ['today'],
        cacheKey: (windowKey) => `stats:tenant-a:${windowKey}`,
        staleTime: 30_000,
      },
    );

    const reqOther = useRequest(
      async () => ({ ok: true }),
      {
        manual: true,
        cacheKey: 'catalog:items',
        staleTime: 30_000,
      },
    );

    await reqToday.runAsync('today');
    await reqOther.runAsync();
    expect(reqToday.data).toEqual({ version: 1, windowKey: 'today' });
    expect(getCache('catalog:items')?.data).toEqual({ ok: true });

    blockNext = true;
    const matched = invalidateRequestCache('stats:tenant-a:', { prefix: true });
    expect(matched).toEqual(['stats:tenant-a:today']);
    expect(getCache('stats:tenant-a:today')).toBeUndefined();
    expect(getCache('catalog:items')?.data).toEqual({ ok: true });

    // Previous data remains mounted while background revalidation runs
    expect(reqToday.data).toEqual({ version: 1, windowKey: 'today' });
    expect(reqToday.initialLoading).toBe(false);
    expect(reqToday.refreshing).toBe(true);

    resolvePending({ version: 2 });
    await vi.waitFor(() => expect(reqToday.refreshing).toBe(false));
    expect(reqToday.data).toEqual({ version: 2 });

    reqToday.cancel();
    reqOther.cancel();
  });

  it('classifies 403 errors and filtered empty arrays in resolveDataState', () => {
    expect(
      resolveDataState({
        data: undefined,
        loading: false,
        error: Object.assign(new Error('Denied'), { status: 403 }),
      }),
    ).toEqual({
      blocking: 'forbidden',
      refreshing: false,
      state: 'forbidden',
    });

    expect(
      resolveDataState(
        { data: [] as string[], loading: false, error: undefined },
        { hasActiveFilters: true },
      ),
    ).toEqual({
      blocking: 'filtered-empty',
      refreshing: false,
      state: 'filtered-empty',
    });
  });
});
