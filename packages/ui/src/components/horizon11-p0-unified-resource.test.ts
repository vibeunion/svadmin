import { describe, expect, test } from 'vitest';
import {
  defineUnifiedEntitySchema,
  defineUnifiedEntitySchemaFromResource,
} from './unified-schema-registry.js';

describe('Horizon-11 P0 (h11-3): UnifiedEntitySchema <-> Core ResourceDefinition & MCP Schema Bridge', () => {
  test('projects single-source schema into ResourceDefinition, round-trips back, and emits typed MCP JSON Schema', () => {
    const orderSchema = defineUnifiedEntitySchema<{
      id: string;
      status: string;
      amount: number;
      internalNote: string;
    }>([
      { key: 'id', title: 'Order ID', hideInForm: true, sortable: true, copyable: true },
      {
        key: 'status',
        title: 'Order Status',
        valueType: 'select',
        required: true,
        valueEnum: {
          pending: { text: 'Pending', status: 'processing' },
          paid: { text: 'Paid', status: 'success' },
        },
        tabKey: 'basic',
      },
      {
        key: 'amount',
        title: 'Total Amount',
        valueType: 'money',
        currencyCode: 'CNY',
        required: true,
        stepIndex: 1,
      },
      {
        key: 'internalNote',
        title: 'Internal Note',
        valueType: 'textarea',
        hideInTable: true,
        hideInSearch: true,
      },
    ]);

    const resourceDef = orderSchema.toResourceDefinition({
      name: 'orders',
      primaryKey: 'id',
      canCreate: true,
      canEdit: true,
    });
    expect(resourceDef.name).toBe('orders');
    expect(resourceDef.label).toBe('Orders');
    expect(resourceDef.fields).toHaveLength(4);
    expect(resourceDef.fields[0]?.showInForm).toBe(false);
    expect(resourceDef.fields[1]?.options).toEqual([
      { value: 'pending', label: 'Pending' },
      { value: 'paid', label: 'Paid' },
    ]);
    expect(resourceDef.fields[2]?.currency).toBe('CNY');
    expect(resourceDef.fields[2]?.layout).toEqual({ type: 'steps', step: 1 });
    expect(resourceDef.fields[3]?.showInList).toBe(false);

    // Reverse projection from ResourceDefinition drives AutoTable / BetaSchemaForm / ProDescriptions
    const roundTripped = defineUnifiedEntitySchemaFromResource(resourceDef);
    expect(roundTripped.toAutoTableColumns().map((c) => c.key)).toEqual(['id', 'status', 'amount']);
    expect(roundTripped.toBetaSchemaColumns('QueryFilter').map((c) => c.dataIndex)).toEqual([
      'id',
      'status',
      'amount',
    ]);
    expect(roundTripped.resolveErrorRevealContainer('status')).toEqual({
      fieldKey: 'status',
      tabKey: 'basic',
    });

    // Typed MCP JSON Schema projection
    const createMcpSchema = orderSchema.toMCPInputJsonSchema('create');
    expect(createMcpSchema).toEqual({
      type: 'object',
      properties: {
        status: {
          type: 'string',
          description: 'Order Status',
          enum: ['pending', 'paid'],
        },
        amount: {
          type: 'number',
          description: 'Total Amount',
        },
        internalNote: {
          type: 'string',
          description: 'Internal Note',
        },
      },
      required: ['status', 'amount'],
      additionalProperties: false,
    });
  });
});
