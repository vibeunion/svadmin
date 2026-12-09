import { getContext, hasContext, setContext } from 'svelte';
import { useInitialState } from './initial-state.svelte.js';

export type ModelFactory<T = unknown> = () => T;

export interface ModelRegistry {
  get<T = unknown>(namespace: string): T;
  set<T = unknown>(namespace: string, instance: T): void;
  has(namespace: string): boolean;
}

const MODELS_CONTEXT_KEY = Symbol('svadmin-models-registry');
const globalFactories = new Map<string, ModelFactory>();
const fallbackInstances = new Map<string, unknown>();

/** 全局注册命名共享 Model 工厂，支持 `useModel(namespace, selector)` 按需订阅。 */
export function registerModel<T>(namespace: string, factory: ModelFactory<T>): void {
  globalFactories.set(namespace, factory);
  fallbackInstances.delete(namespace);
}

/** 清空全局 Model 注册表（测试辅助）。 */
export function clearRegisteredModels(): void {
  globalFactories.clear();
  fallbackInstances.clear();
}

/** 为当前 `<AdminApp>` / 组件树注入隔离的命名 Model 注册表。 */
export function provideModels(
  initialModels: Record<string, ModelFactory | unknown> = {},
): ModelRegistry {
  const localFactories = new Map<string, ModelFactory>(globalFactories);
  const instances = new Map<string, unknown>();

  for (const [key, entry] of Object.entries(initialModels)) {
    if (typeof entry === 'function') {
      localFactories.set(key, entry as ModelFactory);
    } else {
      instances.set(key, entry);
    }
  }

  const registry: ModelRegistry = {
    get<T = unknown>(namespace: string): T {
      if (instances.has(namespace)) {
        return instances.get(namespace) as T;
      }
      const factory = localFactories.get(namespace);
      if (factory) {
        const created = factory();
        instances.set(namespace, created);
        return created as T;
      }
      throw new Error(`SVAdmin model "${namespace}" is not registered.`);
    },
    set<T = unknown>(namespace: string, instance: T): void {
      instances.set(namespace, instance);
    },
    has(namespace: string): boolean {
      return instances.has(namespace) || localFactories.has(namespace);
    },
  };

  setContext(MODELS_CONTEXT_KEY, registry);
  return registry;
}

/** 创建响应式 selector 代理，支持对象属性访问与基础类型模板插值追踪 */
function createReactiveModelSelector<TModel, TResult>(
  resolveModel: () => TModel,
  selector: (model: TModel) => TResult,
): TResult {
  const selected = $derived.by(() => selector(resolveModel()));
  const proxyTarget: Record<string | symbol, unknown> = {};

  return new Proxy(proxyTarget, {
    get(_target, prop) {
      const current = selected;
      if (prop === Symbol.toPrimitive) {
        return (hint?: string) => {
          if (current === null || current === undefined) {
            return hint === 'number' ? 0 : '';
          }
          if (typeof current !== 'object' && typeof current !== 'function') {
            return current;
          }
          return hint === 'number' ? Number(current) : String(current);
        };
      }
      if (prop === 'valueOf') {
        return () => current;
      }
      if (prop === 'toString') {
        return () => (current === null || current === undefined ? '' : String(current));
      }
      if (prop === 'toJSON') {
        return () => current;
      }
      if (current !== null && (typeof current === 'object' || typeof current === 'function')) {
        const member = Reflect.get(current as object, prop, current);
        return typeof member === 'function' ? member.bind(current) : member;
      }
      if (prop === 'current' || prop === 'value') {
        return current;
      }
      return undefined;
    },
    has(_target, prop) {
      if (prop === 'valueOf' || prop === 'toString' || prop === 'toJSON' || prop === 'current' || prop === 'value' || prop === Symbol.toPrimitive) {
        return true;
      }
      const current = selected;
      return current !== null && typeof current === 'object' ? prop in (current as object) : false;
    },
    ownKeys() {
      const current = selected;
      return current !== null && typeof current === 'object' ? Reflect.ownKeys(current as object) : [];
    },
    getOwnPropertyDescriptor(_target, prop) {
      const current = selected;
      if (current === null || typeof current !== 'object') {
        return undefined;
      }
      if (!(prop in (current as object))) {
        return undefined;
      }
      return {
        enumerable: true,
        configurable: true,
        value: Reflect.get(current as object, prop, current),
      };
    },
  }) as unknown as TResult;
}

/** 读取命名共享 Model，可选传 `selector` 进行投影并响应内部 `$state` 更新。 */
export function useModel<TModel = Record<string, unknown>, TResult = TModel>(
  namespace: string,
  selector?: (model: TModel) => TResult,
): TResult {
  if (namespace === '@@initialState') {
    const initial = useInitialState<TModel>();
    const resolveInitial = () => initial as unknown as TModel;
    return selector
      ? createReactiveModelSelector(resolveInitial, selector)
      : (initial as unknown as TResult);
  }

  let registry: ModelRegistry | undefined;
  try {
    if (hasContext(MODELS_CONTEXT_KEY)) {
      registry = getContext<ModelRegistry>(MODELS_CONTEXT_KEY);
    }
  } catch {
    registry = undefined;
  }

  if (registry) {
    const activeRegistry = registry;
    const resolveScoped = () => activeRegistry.get<TModel>(namespace);
    if (!selector) {
      return resolveScoped() as unknown as TResult;
    }
    // 预先解析一次确保未注册命名空间立即报错，同时保留响应式读取
    resolveScoped();
    return createReactiveModelSelector(resolveScoped, selector);
  }

  if (!fallbackInstances.has(namespace)) {
    const factory = globalFactories.get(namespace);
    if (!factory) {
      throw new Error(`SVAdmin model "${namespace}" is not registered.`);
    }
    const created = factory();
    if (typeof window === 'undefined') {
      // Never cache singleton fallback instances across concurrent SSR requests.
      const resolveEphemeral = () => created as TModel;
      return selector
        ? createReactiveModelSelector(resolveEphemeral, selector)
        : (created as unknown as TResult);
    }
    fallbackInstances.set(namespace, created);
  }
  const resolveFallback = () => fallbackInstances.get(namespace) as TModel;
  return selector
    ? createReactiveModelSelector(resolveFallback, selector)
    : (resolveFallback() as unknown as TResult);
}

/** 精确值盒：用于订阅基础类型 (`0` / `false` / `''` / `null`) 并避免 JS Proxy 始终为真 (`Boolean(proxy) === true`) 的陷阱。 */
export function useModelValue<TModel = Record<string, unknown>, TResult = TModel>(
  namespace: string,
  selector?: (model: TModel) => TResult,
): { readonly current: TResult; readonly value: TResult } {
  const selectedOrModel = selector
    ? useModel<TModel, TResult>(namespace, selector)
    : (useModel<TModel, TModel>(namespace) as unknown as TResult);
  const currentValue = $derived.by(() => {
    if (
      selectedOrModel !== null
      && selectedOrModel !== undefined
      && typeof selectedOrModel === 'object'
      && typeof (selectedOrModel as { valueOf?: unknown }).valueOf === 'function'
    ) {
      return (selectedOrModel as { valueOf: () => TResult }).valueOf();
    }
    return selectedOrModel;
  });
  return {
    get current() { return currentValue; },
    get value() { return currentValue; },
  };
}
