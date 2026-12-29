import type {
  TArray,
  TBoolean,
  TInteger,
  TLiteral,
  TLiteralValue,
  TNever,
  TNull,
  TNumber,
  TObject,
  TOptional,
  TProperties,
  TRecord,
  TSchema,
  TString,
  TUnion,
  TUnknown,
} from 'typebox';
import { SURFACE_LIMITS } from './types.js';

// 轻量级 TypeBox 1.x 描述符纯函数构造器：直接函数调用配合 @__PURE__ 让打包器完整 Tree-Shake 未引用模式。
function withKind<T>(kind: string, target: Record<string, unknown>): T {
  Object.defineProperty(target, '~kind', { value: kind, writable: true, enumerable: false, configurable: true });
  return target as unknown as T;
}

export const tString = (o: Record<string, unknown> = {}): TString => withKind('String', { type: 'string', ...o });
export const tNumber = (o: Record<string, unknown> = {}): TNumber => withKind('Number', { type: 'number', ...o });
export const tInteger = (o: Record<string, unknown> = {}): TInteger => withKind('Integer', { type: 'integer', ...o });
export const tBoolean = (): TBoolean => withKind('Boolean', { type: 'boolean' });
export const tNull = (): TNull => withKind('Null', { type: 'null' });
export const tUnknown = (): TUnknown => withKind('Unknown', {});
export const tNever = (): TNever => withKind('Never', { not: {} });
export const tLiteral = <V extends TLiteralValue>(v: V): TLiteral<V> => withKind('Literal', { type: typeof v, const: v });
export function tOptional<S extends TSchema>(s: S): TOptional<S> {
  const c = { ...(s as Record<string, unknown>) };
  const k = (s as Record<string, unknown>)['~kind'];
  if (typeof k === 'string') withKind(k, c);
  Object.defineProperty(c, '~optional', { value: true, writable: true, enumerable: false, configurable: true });
  return c as unknown as TOptional<S>;
}
export const tArray = <S extends TSchema>(items: S, o: Record<string, unknown> = {}): TArray<S> =>
  withKind('Array', { type: 'array', items, ...o });
export const tUnion = <S extends TSchema[]>(anyOf: [...S]): TUnion<S> => withKind('Union', { anyOf });
export const tRecord = <K extends TSchema, V extends TSchema>(_k: K, v: V): TRecord<string, V> =>
  withKind('Record', { type: 'object', patternProperties: { '^.*$': v } });
export function tObject<P extends TProperties>(properties: P, o: Record<string, unknown> = {}): TObject<P> {
  const required = Object.keys(properties).filter((k) => !(properties[k] as Record<string, unknown> | undefined)?.['~optional']);
  return withKind('Object', { type: 'object', ...(required.length ? { required } : {}), properties, ...o });
}

// 结构定义只维护一份：运行时校验与 AI 输出 schema 共用，策略校验仍在 validation.ts。
export const surfaceIdSchema = /* @__PURE__ */ tString({
  minLength: 1,
  maxLength: SURFACE_LIMITS.maxIdLength,
  pattern: '^[A-Za-z][A-Za-z0-9_-]*$',
});
const fieldSchema = /* @__PURE__ */ tString({ minLength: 1, maxLength: SURFACE_LIMITS.maxIdLength });
const jsonPrimitiveSchema = /* @__PURE__ */ tUnion([
  /* @__PURE__ */ tString(),
  /* @__PURE__ */ tNumber(),
  /* @__PURE__ */ tBoolean(),
  /* @__PURE__ */ tNull(),
]);

const tLits = <S extends TSchema[]>(spaceSeparated: string): TUnion<S> =>
  withKind('Union', { anyOf: spaceSeparated.split(' ').map((v) => tLiteral(v)) }) as unknown as TUnion<S>;

export const surfaceFilterSchema = /* @__PURE__ */ tUnion([
  /* @__PURE__ */ tObject({
    field: fieldSchema,
    operator: /* @__PURE__ */ tLits<
      [
        TLiteral<'eq'>, TLiteral<'ne'>, TLiteral<'lt'>, TLiteral<'lte'>, TLiteral<'gt'>,
        TLiteral<'gte'>, TLiteral<'contains'>, TLiteral<'startswith'>, TLiteral<'endswith'>,
      ]
    >('eq ne lt lte gt gte contains startswith endswith'),
    value: jsonPrimitiveSchema,
  }, { additionalProperties: false }),
  /* @__PURE__ */ tObject({
    field: fieldSchema,
    operator: /* @__PURE__ */ tLits<[TLiteral<'in'>, TLiteral<'nin'>]>('in nin'),
    value: /* @__PURE__ */ tArray(jsonPrimitiveSchema),
  }, { additionalProperties: false }),
  /* @__PURE__ */ tObject({
    field: fieldSchema,
    operator: /* @__PURE__ */ tLits<[TLiteral<'null'>, TLiteral<'nnull'>]>('null nnull'),
  }, { additionalProperties: false }),
]);

export const surfaceListSourceSchema = /* @__PURE__ */ tObject({
  id: surfaceIdSchema,
  type: /* @__PURE__ */ tLiteral('resource-list'),
  resource: surfaceIdSchema,
  pageSize: /* @__PURE__ */ tOptional(/* @__PURE__ */ tInteger({ minimum: 1 })),
  sorters: /* @__PURE__ */ tOptional(/* @__PURE__ */ tArray(/* @__PURE__ */ tObject({
    field: fieldSchema,
    order: /* @__PURE__ */ tLits<[TLiteral<'asc'>, TLiteral<'desc'>]>('asc desc'),
  }, { additionalProperties: false }))),
  filters: /* @__PURE__ */ tOptional(/* @__PURE__ */ tArray(surfaceFilterSchema)),
}, { additionalProperties: false });

export const surfaceOneSourceSchema = /* @__PURE__ */ tObject({
  id: surfaceIdSchema,
  type: /* @__PURE__ */ tLiteral('resource-one'),
  resource: surfaceIdSchema,
  recordId: /* @__PURE__ */ tUnion([/* @__PURE__ */ tString(), /* @__PURE__ */ tNumber()]),
}, { additionalProperties: false });

export const surfaceLayoutSchema = /* @__PURE__ */ tObject({
  type: /* @__PURE__ */ tLiteral('grid'),
  columns: /* @__PURE__ */ tLiteral(12),
  gap: /* @__PURE__ */ tOptional(/* @__PURE__ */ tLits<[TLiteral<'sm'>, TLiteral<'md'>, TLiteral<'lg'>]>('sm md lg')),
}, { additionalProperties: false });

export const surfaceVisibilityConditionSchema = /* @__PURE__ */ tObject({
  param: surfaceIdSchema,
  operator: /* @__PURE__ */ tLits<
    [
      TLiteral<'eq'>, TLiteral<'neq'>, TLiteral<'gt'>, TLiteral<'gte'>, TLiteral<'lt'>,
      TLiteral<'lte'>, TLiteral<'truthy'>, TLiteral<'falsy'>, TLiteral<'in'>, TLiteral<'notIn'>,
    ]
  >('eq neq gt gte lt lte truthy falsy in notIn'),
  value: /* @__PURE__ */ tOptional(/* @__PURE__ */ tUnion([jsonPrimitiveSchema, /* @__PURE__ */ tArray(jsonPrimitiveSchema, { maxItems: 32 })])),
  expression: /* @__PURE__ */ tOptional(/* @__PURE__ */ tString({ minLength: 1, maxLength: 512 })),
}, { additionalProperties: false });

export const surfaceWidgetSchema = /* @__PURE__ */ tObject({
  id: surfaceIdSchema,
  type: surfaceIdSchema,
  props: /* @__PURE__ */ tRecord(/* @__PURE__ */ tString(), /* @__PURE__ */ tUnknown()),
  binding: /* @__PURE__ */ tOptional(/* @__PURE__ */ tObject({
    sourceId: surfaceIdSchema,
    pointer: /* @__PURE__ */ tOptional(/* @__PURE__ */ tString()),
  }, { additionalProperties: false })),
  placement: /* @__PURE__ */ tOptional(/* @__PURE__ */ tObject({
    columnSpan: /* @__PURE__ */ tOptional(/* @__PURE__ */ tInteger({ minimum: 1, maximum: 12 })),
  }, { additionalProperties: false })),
  visibleWhen: /* @__PURE__ */ tOptional(surfaceVisibilityConditionSchema),
}, { additionalProperties: false });

export const surfaceSpecSchema = /* @__PURE__ */ tObject({
  schemaVersion: /* @__PURE__ */ tString(),
  catalogVersion: /* @__PURE__ */ tString({ minLength: 1 }),
  surfaceId: surfaceIdSchema,
  title: /* @__PURE__ */ tString({ minLength: 1, maxLength: SURFACE_LIMITS.maxTitleLength }),
  layout: surfaceLayoutSchema,
  dataSources: /* @__PURE__ */ tArray(/* @__PURE__ */ tUnion([surfaceListSourceSchema, surfaceOneSourceSchema])),
  widgets: /* @__PURE__ */ tArray(surfaceWidgetSchema),
}, { additionalProperties: false });
