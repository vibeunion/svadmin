import { getContext, hasContext, setContext } from 'svelte';
import { useInitialState } from './initial-state.svelte.js';

export type AccessPredicate = (params?: Record<string, unknown>) => boolean;
export type AccessRuleValue = boolean | AccessPredicate;
export type AccessMap = Record<string, AccessRuleValue>;
export type AccessFactory<T extends AccessMap = AccessMap, TInitial = unknown> =
  | T
  | ((initialState: TInitial | undefined) => T);

const ACCESS_CONTEXT_KEY = Symbol('svadmin-sync-access');

interface AccessHolder<T extends AccessMap = AccessMap> {
  readonly current: T;
}

/**
 * 判断同步权限映射中的布尔或谓词规则是否通过。
 */
export function canAccess(
  access: AccessMap,
  key: string,
  params?: Record<string, unknown>,
): boolean {
  const rule = access[key];
  if (typeof rule === 'function') {
    return Boolean(rule(params));
  }
  return Boolean(rule);
}

/**
 * 注入声明式同步权限映射或派生函数（对齐 `access(initialState) => Record<string, boolean>`）。
 */
export function provideAccess<T extends AccessMap = AccessMap, TInitial = Record<string, unknown>>(
  factoryOrMap: AccessFactory<T, TInitial>,
): AccessHolder<T> {
  const initialCtrl = useInitialState<TInitial>();
  const resolved = $derived.by(() =>
    typeof factoryOrMap === 'function'
      ? (factoryOrMap as (state: TInitial | undefined) => T)(initialCtrl.initialState)
      : factoryOrMap,
  );

  const holder: AccessHolder<T> = {
    get current() {
      return resolved;
    },
  };
  setContext(ACCESS_CONTEXT_KEY, holder);
  return holder;
}

/** 读取当前 Component/App 树下的声明式同步权限对象（支持实时响应式读取）。 */
export function useAccess<T extends AccessMap = AccessMap>(): T {
  let holder: AccessHolder<T> | undefined;
  try {
    if (hasContext(ACCESS_CONTEXT_KEY)) {
      holder = getContext<AccessHolder<T>>(ACCESS_CONTEXT_KEY);
    }
  } catch {
    holder = undefined;
  }

  return new Proxy({} as T, {
    get(_target, prop) {
      if (!holder) return false;
      const map = holder.current as Record<string | symbol, unknown>;
      return map[prop];
    },
    has(_target, prop) {
      return holder ? prop in holder.current : false;
    },
    ownKeys() {
      return holder ? Reflect.ownKeys(holder.current) : [];
    },
    getOwnPropertyDescriptor(_target, prop) {
      if (!holder || !(prop in holder.current)) return undefined;
      return {
        enumerable: true,
        configurable: true,
        value: (holder.current as Record<string | symbol, unknown>)[prop],
      };
    },
  });
}
