/**
 * 结构化 Surface IR 类型（与 `@svadmin/surface` 的 `SurfaceSpec` 完全结构兼容）。
 *
 * `@svadmin/gpui` 不硬依赖 `@svadmin/surface`，避免在纯桌面运行时引入 TypeBox 校验器或 Web 渲染器代码。
 */
export type GpuiJsonPrimitive = string | number | boolean | null;
export type GpuiJsonValue =
  | GpuiJsonPrimitive
  | GpuiJsonObject
  | readonly GpuiJsonValue[];
export interface GpuiJsonObject {
  readonly [key: string]: GpuiJsonValue;
}

export type GpuiSurfaceGridSpan = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;

export interface GpuiSurfaceGridLayout {
  readonly type: 'grid';
  readonly columns: 12;
  readonly gap?: 'sm' | 'md' | 'lg' | undefined;
}

export interface GpuiSurfaceSort {
  readonly field: string;
  readonly order: 'asc' | 'desc';
}

export type GpuiSurfaceFilter =
  | {
      readonly field: string;
      readonly operator:
        | 'eq'
        | 'ne'
        | 'lt'
        | 'lte'
        | 'gt'
        | 'gte'
        | 'contains'
        | 'startswith'
        | 'endswith';
      readonly value: GpuiJsonPrimitive;
    }
  | {
      readonly field: string;
      readonly operator: 'in' | 'nin';
      readonly value: readonly GpuiJsonPrimitive[];
    }
  | {
      readonly field: string;
      readonly operator: 'null' | 'nnull';
    };

export interface GpuiSurfaceListSource {
  readonly id: string;
  readonly type: 'resource-list';
  readonly resource: string;
  readonly pageSize?: number | undefined;
  readonly sorters?: readonly GpuiSurfaceSort[] | undefined;
  readonly filters?: readonly GpuiSurfaceFilter[] | undefined;
}

export interface GpuiSurfaceOneSource {
  readonly id: string;
  readonly type: 'resource-one';
  readonly resource: string;
  readonly recordId: string | number;
}

export type GpuiSurfaceDataSource = GpuiSurfaceListSource | GpuiSurfaceOneSource;

export interface GpuiSurfaceBinding {
  readonly sourceId: string;
  readonly pointer?: string | undefined;
}

export type GpuiSurfaceVisibilityOperator =
  | 'eq'
  | 'neq'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'truthy'
  | 'falsy'
  | 'in'
  | 'notIn';

export interface GpuiSurfaceVisibilityCondition {
  readonly param: string;
  readonly operator: GpuiSurfaceVisibilityOperator;
  readonly value?: GpuiJsonPrimitive | readonly GpuiJsonPrimitive[] | undefined;
  readonly expression?: string | undefined;
}

export interface GpuiSurfaceWidget {
  readonly id: string;
  readonly type: string;
  readonly props: GpuiJsonObject;
  readonly binding?: GpuiSurfaceBinding | undefined;
  readonly placement?: { readonly columnSpan?: GpuiSurfaceGridSpan | undefined } | undefined;
  readonly visibleWhen?: GpuiSurfaceVisibilityCondition | undefined;
}

export interface GpuiSurfaceLikeSpec {
  readonly schemaVersion: 'surface/v1';
  readonly catalogVersion: string;
  readonly surfaceId: string;
  readonly title: string;
  readonly layout: GpuiSurfaceGridLayout;
  readonly dataSources: readonly GpuiSurfaceDataSource[];
  readonly widgets: readonly GpuiSurfaceWidget[];
}

export type GpuiSurfaceParamValue = GpuiJsonPrimitive;

export interface GpuiSurfaceColumnSpec {
  readonly key: string;
  readonly label: string;
}

export interface GpuiSurfaceFieldSpec {
  readonly key: string;
  readonly label: string;
}

/**
 * 纯函数求值 Surface `visibleWhen` 条件（零 `eval` / `Function`）。
 */
export function evaluateGpuiVisibility(
  condition: GpuiSurfaceVisibilityCondition | undefined,
  params: Readonly<Record<string, GpuiSurfaceParamValue>>,
): boolean {
  if (!condition) return true;
  const actual = params[condition.param];
  const expected = condition.value;
  switch (condition.operator) {
    case 'truthy':
      return Boolean(actual);
    case 'falsy':
      return !actual;
    case 'eq':
      return actual === expected;
    case 'neq':
      return actual !== expected;
    case 'gt':
      return typeof actual === 'number' && typeof expected === 'number' && actual > expected;
    case 'gte':
      return typeof actual === 'number' && typeof expected === 'number' && actual >= expected;
    case 'lt':
      return typeof actual === 'number' && typeof expected === 'number' && actual < expected;
    case 'lte':
      return typeof actual === 'number' && typeof expected === 'number' && actual <= expected;
    case 'in':
      return Array.isArray(expected) && actual !== undefined && expected.includes(actual);
    case 'notIn':
      return !Array.isArray(expected) || actual === undefined || !expected.includes(actual);
    default:
      return false;
  }
}

/**
 * 安全解析 RFC 6901 JSON Pointer（禁止原型链键访问）。
 */
export function resolveGpuiJsonPointer(root: unknown, pointer: string | undefined): unknown {
  if (!pointer || pointer === '') return root;
  if (!pointer.startsWith('/')) return undefined;
  const segments = pointer
    .slice(1)
    .split('/')
    .map((segment) => segment.replaceAll('~1', '/').replaceAll('~0', '~'));
  let current: unknown = root;
  for (const segment of segments) {
    if (segment === '__proto__' || segment === 'prototype' || segment === 'constructor') {
      return undefined;
    }
    if (Array.isArray(current)) {
      if (!/^\d+$/.test(segment)) return undefined;
      current = current[Number(segment)];
      continue;
    }
    if (typeof current === 'object' && current !== null) {
      if (!Object.hasOwn(current, segment)) return undefined;
      current = Reflect.get(current, segment);
      continue;
    }
    return undefined;
  }
  return current;
}
