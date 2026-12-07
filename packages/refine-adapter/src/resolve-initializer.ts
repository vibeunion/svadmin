export type RefineProviderInitializer<TArgs extends unknown[] = unknown[]> = (...args: TArgs) => unknown;

export interface ResolveInitializerOptions {
  label: string;
  packageName: string;
  keys?: readonly string[];
  missingMessage?: string;
}

const DEFAULT_INITIALIZER_KEYS = ['default', 'dataProvider', 'DataProvider'] as const;

/** 从动态导入的 `@refinedev/*` 模块中安全解析 DataProvider 初始化函数。 */
export function resolveRefineProviderInitializer<TArgs extends unknown[] = unknown[]>(
  pkg: unknown,
  options: ResolveInitializerOptions,
): RefineProviderInitializer<TArgs> {
  if (typeof pkg !== 'object' || pkg === null) {
    throw new TypeError(`Invalid ${options.label} provider module`);
  }
  const exports = pkg as Record<string, unknown>;
  const keys = options.keys ?? DEFAULT_INITIALIZER_KEYS;
  for (const key of keys) {
    const candidate = exports[key];
    if (typeof candidate === 'function') {
      return candidate as RefineProviderInitializer<TArgs>;
    }
  }
  throw new Error(
    options.missingMessage
      ?? `[svadmin] Failed to resolve ${options.packageName} data provider. Ensure the package is installed correctly.`,
  );
}
