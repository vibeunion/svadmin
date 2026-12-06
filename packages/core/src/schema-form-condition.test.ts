import { describe, expect, it } from 'bun:test';
import {
  applySchemaFormComputed,
  assertSchemaFormSchema,
  isSchemaFormNodeDisabled,
  isSchemaFormNodeRequired,
  matchesSchemaFormCondition,
  prepareSchemaFormValue,
  type SchemaFormSchema,
} from './schema-form';

const schema: SchemaFormSchema = {
  type: 'object',
  properties: {
    kind: { type: 'string' },
    tier: { type: 'string' },
    quantity: { type: 'number' },
    price: { type: 'number' },
    first: { type: 'string' },
    last: { type: 'string' },
    total: { type: 'number', computed: { from: ['quantity', 'price'], op: 'sum' } },
    itemCount: { type: 'number', computed: { from: ['first', 'last'], op: 'count' } },
    label: { type: 'string', computed: { from: ['first', 'last'], op: 'concat', separator: ' ' } },
    preview: {
      type: 'string',
      visibleWhen: {
        all: [
          { path: ['kind'], equals: 'paid' },
          { not: { path: ['tier'], equals: 'blocked' } },
        ],
      },
    },
  },
};

describe('schema form condition combinators', () => {
  it('evaluates all/any/not', () => {
    expect(matchesSchemaFormCondition({ all: [{ path: ['a'], equals: 1 }, { path: ['b'], equals: 2 }] }, { a: 1, b: 2 })).toBe(true);
    expect(matchesSchemaFormCondition({ all: [{ path: ['a'], equals: 1 }, { path: ['b'], equals: 2 }] }, { a: 1, b: 3 })).toBe(false);
    expect(matchesSchemaFormCondition({ any: [{ path: ['a'], equals: 1 }, { path: ['b'], equals: 2 }] }, { a: 0, b: 2 })).toBe(true);
    expect(matchesSchemaFormCondition({ not: { path: ['a'], equals: 1 } }, { a: 2 })).toBe(true);
  });

  it('compares against another field value', () => {
    expect(matchesSchemaFormCondition({ path: ['a'], equalsField: ['b'] }, { a: 4, b: 4 })).toBe(true);
    expect(matchesSchemaFormCondition({ path: ['a'], equalsField: ['b'] }, { a: 4, b: 5 })).toBe(false);
  });

  it('keeps unknown keys and empty combinators out of the contract', () => {
    expect(() => assertSchemaFormSchema({ type: 'object', properties: { a: { type: 'string' } }, visibleWhen: { path: ['a'] } } as SchemaFormSchema)).toThrow();
    expect(() => assertSchemaFormSchema({
      type: 'object',
      properties: { a: { type: 'string', visibleWhen: { all: [] } } },
    })).toThrow(/Invalid schema form configuration/);
    expect(() => assertSchemaFormSchema({
      type: 'object',
      properties: { a: { type: 'string', visibleWhen: { path: ['a'], all: [{ path: ['a'], exists: true }] } } },
    })).toThrow(/Invalid schema form configuration/);
    expect(() => assertSchemaFormSchema({
      type: 'object',
      properties: { a: { type: 'string', visibleWhen: { path: ['missing'], equals: 1 } } },
    })).toThrow(/Invalid schema form configuration/);
  });

  it('accepts the composed schema and validates it', () => {
    expect(() => assertSchemaFormSchema(schema)).not.toThrow();
  });
});

describe('schema form computed fields', () => {
  it('derives sum, count and concat without mutating the input', () => {
    const value = { quantity: 2, price: 3.5, first: 'Ada', last: 'Lovelace' };
    const result = applySchemaFormComputed(schema, value) as Record<string, unknown>;
    expect(result['total']).toBe(5.5);
    expect(result['itemCount']).toBe(2);
    expect(result['label']).toBe('Ada Lovelace');
    expect(value).not.toHaveProperty('total');
  });

  it('ignores non-numeric sources instead of producing NaN', () => {
    const result = applySchemaFormComputed(schema, { quantity: '2', price: 'n/a' }) as Record<string, unknown>;
    expect(result['total']).toBe(2);
  });

  it('rejects computed output on object and array targets', () => {
    expect(() => assertSchemaFormSchema({
      type: 'object',
      properties: {
        list: { type: 'array', items: { type: 'string' }, computed: { from: ['x'], op: 'count' } },
        x: { type: 'string' },
      },
    })).toThrow(/Invalid schema form configuration/);
  });

  it('rejects unknown operators and separators on non-concat ops', () => {
    expect(() => assertSchemaFormSchema({
      type: 'object',
      properties: {
        x: { type: 'string' },
        y: { type: 'string', computed: { from: ['x'], op: 'eval' as 'sum' } },
      },
    })).toThrow(/Invalid schema form configuration/);
    expect(() => assertSchemaFormSchema({
      type: 'object',
      properties: {
        x: { type: 'string' },
        y: { type: 'string', computed: { from: ['x'], op: 'first', separator: ' ' } },
      },
    })).toThrow(/Invalid schema form configuration/);
  });

  it('supports extended comparison operators, disabledWhen/requiredWhen, and arithmetic computed ops', () => {
    const schema = {
      type: 'object',
      properties: {
        tier: { type: 'string' },
        qty: { type: 'number' },
        unitPrice: { type: 'number' },
        discount: { type: 'number' },
        note: { type: 'string', disabledWhen: { path: ['tier'], in: ['free', 'trial'] } },
        approvalCode: { type: 'string', requiredWhen: { path: ['qty'], gte: 10 } },
        subtotal: { type: 'number', computed: { from: ['qty', 'unitPrice'], op: 'multiply' as const } },
        netTotal: { type: 'number', computed: { from: ['qty', 'discount'], op: 'diff' as const } },
        unitAvg: { type: 'number', computed: { from: ['qty', 'unitPrice'], op: 'avg' as const } },
        ratio: { type: 'number', computed: { from: ['qty', 'discount'], op: 'divide' as const } },
        low: { type: 'number', computed: { from: ['qty', 'unitPrice'], op: 'min' as const } },
        high: { type: 'number', computed: { from: ['qty', 'unitPrice'], op: 'max' as const } },
      },
    };
    assertSchemaFormSchema(schema);
    expect(matchesSchemaFormCondition({ path: ['tier'], in: ['pro', 'enterprise'] }, { tier: 'pro' })).toBe(true);
    expect(matchesSchemaFormCondition({ path: ['tier'], notIn: ['free'] }, { tier: 'pro' })).toBe(true);
    expect(matchesSchemaFormCondition({ path: ['qty'], gt: 5, lte: 10 }, { qty: 10 })).toBe(true);
    expect(matchesSchemaFormCondition({ path: ['note'], contains: 'urgent' }, { note: 'mark urgent order' })).toBe(true);
    const derived = applySchemaFormComputed(schema, { tier: 'free', qty: 10, unitPrice: 20, discount: 2 });
    expect(derived).toMatchObject({ subtotal: 200, netTotal: 8, unitAvg: 15, ratio: 5, low: 10, high: 20 });
    expect(isSchemaFormNodeDisabled(schema.properties.note, { tier: 'free' })).toBe(true);
    expect(isSchemaFormNodeRequired(schema.properties.approvalCode, false, { qty: 10 })).toBe(true);
    expect(prepareSchemaFormValue(schema, { tier: 'pro', qty: 12 }).errors.some((e: { path: string }) => e.path.includes('approvalCode'))).toBe(true);
    expect(prepareSchemaFormValue(schema, { tier: 'pro', qty: 2 }).errors).toHaveLength(0);
  });
});