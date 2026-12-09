import { getContext, hasContext, setContext } from 'svelte';

export interface InitialStateController<T = Record<string, unknown>> {
  readonly initialState: T | undefined;
  readonly loading: boolean;
  readonly error: unknown;
  refresh: () => Promise<T | undefined>;
  setInitialState: (next: T | ((prev: T | undefined) => T)) => void;
}

const INITIAL_STATE_KEY = Symbol('svadmin-initial-state');

function isPromiseLike<T>(val: Promise<T> | T): val is Promise<T> {
  return (
    val !== null
    && (typeof val === 'object' || typeof val === 'function')
    && typeof (val as PromiseLike<T>).then === 'function'
  );
}

/**
 * 在应用根组件初始化并注入全局 initialState（对齐 getInitialState + useModel('@@initialState') 能力）。
 */
export function provideInitialState<T = Record<string, unknown>>(
  fetcher: () => Promise<T> | T,
  initialValue?: T,
): InitialStateController<T> {
  let state = $state<T | undefined>(initialValue);
  let loading = $state(initialValue === undefined);
  let error = $state<unknown>(null);
  let requestEpoch = 0;

  async function refresh(): Promise<T | undefined> {
    const epoch = ++requestEpoch;
    error = null;
    try {
      const maybePromise = fetcher();
      if (isPromiseLike(maybePromise)) {
        loading = true;
        const resolved = await maybePromise;
        if (epoch === requestEpoch) {
          state = resolved;
          loading = false;
        }
        return resolved;
      }

      if (epoch === requestEpoch) {
        state = maybePromise;
        loading = false;
      }
      return maybePromise;
    } catch (err) {
      if (epoch === requestEpoch) {
        error = err;
        loading = false;
      }
      return undefined;
    }
  }

  function setInitialState(next: T | ((prev: T | undefined) => T)): void {
    state = typeof next === 'function' ? (next as (prev: T | undefined) => T)(state) : next;
  }

  const controller: InitialStateController<T> = {
    get initialState() { return state; },
    get loading() { return loading; },
    get error() { return error; },
    refresh,
    setInitialState,
  };

  setContext(INITIAL_STATE_KEY, controller);
  // 已提供同步 initialValue 时不强制发起异步加载导致 loading=true；SSR 阶段不主动触发客户端异步拉取
  if (initialValue === undefined && typeof window !== 'undefined') {
    void refresh();
  }
  return controller;
}

/** 读取当前 AdminApp/组件树提供的全局 initialState 控制器。 */
export function useInitialState<T = Record<string, unknown>>(): InitialStateController<T> {
  try {
    if (hasContext(INITIAL_STATE_KEY)) {
      return getContext<InitialStateController<T>>(INITIAL_STATE_KEY);
    }
  } catch {
    // Called outside Svelte component initialization: fall back safely to noop controller.
  }
  return {
    initialState: undefined,
    loading: false,
    error: null,
    refresh: async () => undefined,
    setInitialState: () => {},
  };
}
