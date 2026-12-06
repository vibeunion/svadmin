import { onDestroy } from 'svelte';

export interface UseRequestOptions<TData, TParams extends unknown[] = unknown[]> {
  /** 是否手动触发；为 false 时组件初始化自动执行一次。 */
  manual?: boolean;
  /** 自动触发时传入的默认参数。 */
  defaultParams?: TParams;
  /** 防抖等待毫秒数；>0 时对 `run` 做防抖。 */
  debounceWait?: number;
  /** 轮询间隔毫秒数；>0 时按固定周期自动重拉。 */
  pollingInterval?: number;
  /** 窗口重新获得焦点时自动刷新（需要已完成至少一次执行或 !manual）。 */
  refreshOnWindowFocus?: boolean;
  /** 初始 data 占位。 */
  initialData?: TData;
  onBefore?: (params: TParams) => void;
  onSuccess?: (data: TData, params: TParams) => void;
  onError?: (error: Error, params: TParams) => void;
  onFinally?: (params: TParams, data: TData | undefined, error: Error | undefined) => void;
}

export interface UseRequestResult<TData, TParams extends unknown[] = unknown[]> {
  readonly data: TData | undefined;
  readonly loading: boolean;
  readonly error: Error | undefined;
  readonly params: TParams;
  run: (...params: TParams) => void;
  runAsync: (...params: TParams) => Promise<TData>;
  refresh: () => Promise<TData | undefined>;
  mutate: (next: TData | ((prev: TData | undefined) => TData)) => void;
  cancel: () => void;
}

/**
 * Svelte 5 响应式异步请求 Hook，支持 manual / debounce / polling / focus 刷新与竞态取消。
 */
export function useRequest<TData, TParams extends unknown[] = unknown[]>(
  service: (...params: TParams) => Promise<TData>,
  options: UseRequestOptions<TData, TParams> = {},
): UseRequestResult<TData, TParams> {
  let data = $state<TData | undefined>(options.initialData);
  let loading = $state(false);
  let error = $state<Error | undefined>(undefined);
  let lastParams = $state<TParams>((options.defaultParams ?? []) as TParams);

  let latestSeq = 0;
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  let pollingTimer: ReturnType<typeof setTimeout> | null = null;
  let unmounted = false;

  function clearPolling(): void {
    if (pollingTimer !== null) {
      clearTimeout(pollingTimer);
      pollingTimer = null;
    }
  }

  function clearDebounce(): void {
    if (debounceTimer !== null) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }
  }

  function schedulePolling(params: TParams): void {
    clearPolling();
    const interval = options.pollingInterval ?? 0;
    if (interval > 0 && !unmounted) {
      pollingTimer = setTimeout(() => {
        pollingTimer = null;
        void runAsync(...params).catch(() => {});
      }, interval);
    }
  }

  async function runAsync(...params: TParams): Promise<TData> {
    clearPolling();
    const callParams = (params.length > 0 ? params : lastParams) as TParams;
    lastParams = callParams;
    const seq = ++latestSeq;
    loading = true;
    error = undefined;
    options.onBefore?.(callParams);

    let resolvedData: TData | undefined;
    let resolvedError: Error | undefined;
    try {
      const res = await service(...callParams);
      if (seq !== latestSeq || unmounted) {
        return res;
      }
      data = res;
      resolvedData = res;
      loading = false;
      options.onSuccess?.(res, callParams);
      schedulePolling(callParams);
      return res;
    } catch (err) {
      const normalized = err instanceof Error ? err : new Error(String(err));
      if (seq === latestSeq && !unmounted) {
        error = normalized;
        resolvedError = normalized;
        loading = false;
        options.onError?.(normalized, callParams);
        schedulePolling(callParams);
      }
      throw normalized;
    } finally {
      if (seq === latestSeq && !unmounted) {
        options.onFinally?.(callParams, resolvedData, resolvedError);
      }
    }
  }

  function run(...params: TParams): void {
    const wait = options.debounceWait ?? 0;
    if (wait > 0) {
      clearDebounce();
      debounceTimer = setTimeout(() => {
        debounceTimer = null;
        void runAsync(...params).catch(() => {});
      }, wait);
      return;
    }
    void runAsync(...params).catch(() => {});
  }

  function refresh(): Promise<TData | undefined> {
    return runAsync(...lastParams);
  }

  function mutate(next: TData | ((prev: TData | undefined) => TData)): void {
    data = typeof next === 'function'
      ? (next as (prev: TData | undefined) => TData)(data)
      : next;
  }

  function cancel(): void {
    latestSeq += 1;
    clearDebounce();
    clearPolling();
    loading = false;
  }

  if (options.refreshOnWindowFocus && typeof window !== 'undefined') {
    const onFocus = () => {
      if (!unmounted && !loading) {
        void runAsync(...lastParams).catch(() => {});
      }
    };
    window.addEventListener('focus', onFocus);
    onDestroy(() => window.removeEventListener('focus', onFocus));
  }

  if (!options.manual) {
    queueMicrotask(() => {
      if (!unmounted) {
        void runAsync(...((options.defaultParams ?? []) as TParams)).catch(() => {});
      }
    });
  }

  onDestroy(() => {
    unmounted = true;
    cancel();
  });

  return {
    get data() { return data; },
    get loading() { return loading; },
    get error() { return error; },
    get params() { return lastParams; },
    run,
    runAsync,
    refresh,
    mutate,
    cancel,
  };
}
