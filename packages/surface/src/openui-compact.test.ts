import { Type } from 'typebox';
import { describe, expect, it } from 'vitest';
import {
  buildCompactSurfaceOpenUIMessages,
  buildSurfaceOpenUIMessages,
  createOpenUIActionInvocation,
  parseReactiveOpenUISurface,
  validateOpenUIActionSlot,
} from './openui.js';
import { createSurfaceParamController } from './reactive-params.js';
import type { SurfaceCatalog, SurfacePolicy } from './types.js';

const demoCatalog: SurfaceCatalog = {
  version: 'v1',
  widgets: [
    {
      type: 'kpi-card',
      dataKind: 'items',
      description: 'Displays a headline KPI metric',
      propsSchema: Type.Object(
        {
          title: Type.String(),
          unit: Type.Optional(Type.String()),
          precision: Type.Optional(Type.Number()),
        },
        { additionalProperties: false },
      ),
    },
    {
      type: 'note-banner',
      dataKind: 'none',
      description: 'Static notice banner',
      propsSchema: Type.Object(
        {
          text: Type.String(),
          tone: Type.Optional(Type.Union([Type.Literal('info'), Type.Literal('warning')])),
        },
        { additionalProperties: false },
      ),
    },
  ],
};

const demoPolicy: SurfacePolicy = {
  resources: {
    orders: {
      readFields: ['id', 'status', 'amount'],
      filterFields: ['status'],
      sortFields: ['amount'],
      maxPageSize: 50,
    },
  },
};

describe('@svadmin/surface/openui compact positional & reactive bridge', () => {
  it('generates significantly smaller prompt contracts than full JSON schema serialization', () => {
    const legacy = buildSurfaceOpenUIMessages('Show active order KPIs', demoCatalog, demoPolicy);
    const compact = buildCompactSurfaceOpenUIMessages('Show active order KPIs', demoCatalog, demoPolicy);
    const legacySystemLen = legacy[0]?.content.length ?? 0;
    expect(compact[0].content.length).toBeLessThan(legacySystemLen);
    expect(compact[0].content).toContain('KpiCard(id: string, title: string, unit?: string, precision?: number');
  });

  it('parses forward references, compact positional widgets, and bridges $param filters to createSurfaceParamController', () => {
    const program = [
      'root = Surface("ops-dash", "Operations Dashboard", [ordersSrc], [kpi1, banner1], "md")',
      '$status = Param("enum", "active", "Order Status", ["active", "pending", "closed"])',
      'ordersSrc = Source({"id":"orders","type":"resource-list","resource":"orders","pageSize":20})',
      'bf1 = BindFilter("orders", "status", "eq", "$status")',
      'vw1 = VisibleWhen("banner-closed", "$status", "eq", "closed")',
      'ts1 = TriggerSlot("quickFilter", @Set("$status", "closed"))',
      'kpi1 = KpiCard("kpi-orders", "Total Orders", "USD", 2, "orders", 6)',
      'banner1 = NoteBanner("banner-closed", "Viewing closed orders archive", "info", 6)',
    ].join('\n');

    const parsed = parseReactiveOpenUISurface(program, {
      catalog: demoCatalog,
      policy: demoPolicy,
      actionSlots: {
        quickFilter: { slotName: 'quickFilter', allowedActions: ['@Set', '@Reset'] },
      },
    });

    expect(parsed.spec.widgets).toHaveLength(2);
    expect(parsed.spec.widgets[0]?.props).toEqual({ title: 'Total Orders', unit: 'USD', precision: 2 });
    expect(parsed.spec.widgets[0]?.binding).toEqual({ sourceId: 'orders', pointer: '/items' });
    expect(parsed.spec.widgets[0]?.placement).toEqual({ columnSpan: 6 });
    expect(parsed.validatedActions).toHaveLength(1);

    const controller = createSurfaceParamController({
      baseSpec: parsed.spec,
      bindings: parsed.paramBindings,
      catalog: demoCatalog,
      policy: demoPolicy,
    });
    const initial = controller.getSpec();
    expect(initial.dataSources[0]).toMatchObject({
      id: 'orders',
      filters: [{ field: 'status', operator: 'eq', value: 'active' }],
    });
    // banner-closed is hidden while $status == "active"
    expect(initial.widgets.filter((w) => !w.visibleWhen || w.visibleWhen.value === 'active').map((w) => w.id)).toEqual(['kpi-orders']);

    const updated = controller.setParam('status', 'closed');
    expect(updated.ok).toBe(true);
    const resolvedClosed = controller.getSpec();
    expect(resolvedClosed.dataSources[0]).toMatchObject({
      id: 'orders',
      filters: [{ field: 'status', operator: 'eq', value: 'closed' }],
    });
  });

  it('enforces fail-closed runtime action-slot union checks, blocks spoofed objects, and blocks unsafe URLs', () => {
    const params = new Map([
      ['status', { name: 'status', kind: 'enum' as const, defaultValue: 'active', options: ['active', 'closed'] }],
    ]);
    const slot = {
      slotName: 'shareAction',
      allowedActions: ['@Set', '@OpenUrl'] as const,
      knownParams: params,
      allowedUrlOrigins: ['https://console.example.com'],
    };

    // Rejects plain data objects shaped like actions (cannot spoof)
    const spoofed = validateOpenUIActionSlot(slot, { action: '@Set', args: ['$status', 'closed'] });
    expect(spoofed.ok).toBe(false);
    if (!spoofed.ok) expect(spoofed.code).toBe('spoofed_action');

    // Rejects valid literal action whose tag is outside the slot's allowed union
    const wrongKind = validateOpenUIActionSlot(slot, createOpenUIActionInvocation('@ToAssistant', ['Summarize']));
    expect(wrongKind.ok).toBe(false);
    if (!wrongKind.ok) expect(wrongKind.code).toBe('disallowed_action_kind');

    // Rejects javascript: or untrusted origin URLs
    const badUrl = validateOpenUIActionSlot(slot, createOpenUIActionInvocation('@OpenUrl', ['javascript:alert(1)']));
    expect(badUrl.ok).toBe(false);
    if (!badUrl.ok) expect(badUrl.code).toBe('unsafe_url');

    // Accepts valid @Set within enum options and trusted @OpenUrl
    expect(validateOpenUIActionSlot(slot, createOpenUIActionInvocation('@Set', ['$status', 'closed'])).ok).toBe(true);
    expect(
      validateOpenUIActionSlot(slot, createOpenUIActionInvocation('@OpenUrl', ['https://console.example.com/orders'])).ok,
    ).toBe(true);
  });
});
