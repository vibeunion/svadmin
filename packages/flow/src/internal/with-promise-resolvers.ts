import { withResolvers } from '@xyflow/system';

/**
 * 检测当前运行时是否原生提供 `Promise.withResolvers`（兼容 `lib: ["ES2022"]` 编译目标）。
 */
export function hasNativePromiseWithResolvers(): boolean {
  return typeof Reflect.get(Promise, 'withResolvers') === 'function';
}

/**
 * 在缺少原生 `Promise.withResolvers` 的 ES2022 运行时中，
 * 仅在同步调用窗口内挂载 `@xyflow/system` 的兼容实现，并在退出时原样恢复。
 */
export function withPromiseResolversFallback<T>(operation: () => T): T {
  if (hasNativePromiseWithResolvers()) {
    return operation();
  }
  const previous = Object.getOwnPropertyDescriptor(Promise, 'withResolvers');
  Object.defineProperty(Promise, 'withResolvers', {
    configurable: previous?.configurable ?? true,
    writable: true,
    value: withResolvers,
  });
  try {
    return operation();
  } finally {
    if (previous !== undefined) {
      Object.defineProperty(Promise, 'withResolvers', previous);
    } else {
      Reflect.deleteProperty(Promise, 'withResolvers');
    }
  }
}
