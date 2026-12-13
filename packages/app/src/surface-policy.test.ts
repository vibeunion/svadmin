import { describe, expect, test } from 'bun:test';
import type { AccessControlProvider, ResourceDefinition } from '@svadmin/core';
import {
  buildAuthorizedSurfaceContextPrompt,
  deriveAuthorizedSurfacePolicy,
} from './surface-policy';

const sampleResources: ResourceDefinition[] = [
  {
    name: 'orders',
    label: 'Customer Orders',
    fields: [
      { key: 'id', label: 'Order ID', type: 'number', sortable: true },
      {
        key: 'status',
        label: 'Status',
        type: 'select',
        options: [
          { label: 'Paid', value: 'paid' },
          { label: 'Pending', value: 'pending' },
          { label: 'Archived', value: 'archived', disabled: true },
        ],
      },
      { key: 'customerEmail', label: 'Email', type: 'email', searchable: true },
      { key: 'internalToken', label: 'Token', type: 'password' },
      { key: 'payload', label: 'Raw Payload', type: 'json' },
    ],
  },
  {
    name: 'payroll',
    label: 'Payroll Secrets',
    fields: [
      { key: 'id', label: 'ID', type: 'number' },
      { key: 'salary', label: 'Salary', type: 'currency' },
    ],
  },
];

describe('deriveAuthorizedSurfacePolicy & buildAuthorizedSurfaceContextPrompt', () => {
  test('excludes unauthorized resources, strips sensitive/denied fields, and formats enum context', async () => {
    const accessControlProvider: AccessControlProvider = {
      async can({ resource, action, params }) {
        if (resource === 'payroll') return { can: false, reason: 'HR only' };
        if (resource === 'orders' && action === 'show') return { can: false };
        if (resource === 'orders' && action === 'field' && params?.['field'] === 'customerEmail') {
          return { can: false, reason: 'PII masked' };
        }
        return { can: true };
      },
    };

    const result = await deriveAuthorizedSurfacePolicy({
      resources: sampleResources,
      accessControlProvider,
      checkFieldPermissions: true,
      defaultMaxPageSize: 30,
    });

    expect(result.excludedResources).toEqual(['payroll']);
    expect(Object.keys(result.policy.resources)).toEqual(['orders']);

    const ordersPolicy = result.policy.resources['orders'];
    if (!ordersPolicy) throw new Error('Expected orders policy');
    expect(ordersPolicy.allowGetOne).toBe(false);
    expect(ordersPolicy.maxPageSize).toBe(30);
    // password 与被字段级权限拒绝的 customerEmail 均不得出现在 readFields
    expect(ordersPolicy.readFields).toEqual(['id', 'status', 'payload']);
    expect(ordersPolicy.filterFields).toEqual(['status']);
    // json 类型默认不进入 sortFields
    expect(ordersPolicy.sortFields).toEqual(['id', 'status']);

    const prompt = buildAuthorizedSurfaceContextPrompt({
      authorized: result,
      notes: ['Amounts are settled in USD.'],
    });
    expect(prompt).toContain('orders ("Customer Orders", getOne=false, maxPageSize=30)');
    expect(prompt).toContain('status(select[FS]=["paid","pending"] "Status")');
    expect(prompt).not.toContain('payroll');
    expect(prompt).not.toContain('internalToken');
    expect(prompt).not.toContain('customerEmail');
    expect(prompt).toContain('Amounts are settled in USD.');
  });

  test('does not let resource.pageSize raise the authorized page cap', async () => {
    const resources: ResourceDefinition[] = [
      {
        name: 'orders',
        label: 'Orders',
        pageSize: 80,
        fields: [{ key: 'id', label: 'ID', type: 'number' }],
      },
      {
        name: 'inventory',
        label: 'Inventory',
        pageSize: 5,
        fields: [{ key: 'id', label: 'ID', type: 'number' }],
      },
    ];

    const result = await deriveAuthorizedSurfacePolicy({
      resources,
      accessControlProvider: { async can() { return { can: true }; } },
      defaultMaxPageSize: 12,
    });

    expect(result.policy.resources['orders']?.maxPageSize).toBe(12);
    expect(result.policy.resources['inventory']?.maxPageSize).toBe(12);
    expect(result.dictionary.map((entry) => entry.maxPageSize)).toEqual([12, 12]);

    const prompt = buildAuthorizedSurfaceContextPrompt({ authorized: result });
    expect(prompt).toContain('orders ("Orders", getOne=true, maxPageSize=12)');
    expect(prompt).toContain('inventory ("Inventory", getOne=true, maxPageSize=12)');
    expect(prompt).not.toContain('maxPageSize=80');
    expect(prompt).not.toContain('maxPageSize=5');
  });
});
