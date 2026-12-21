import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { Type } from 'typebox';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { SurfaceWidgetRendererProps } from './catalog.js';
import LiveOpenUISurfaceBridge from './components/LiveOpenUISurfaceBridge.svelte';
import {
  compileOpenUIProgramToSvelte,
  createOpenUIComputedCall,
  createOpenUILibrary,
  defineOpenUIWidget,
  evaluateOpenUIValue,
  executeOpenUIActionChain,
  exportOpenUIProgramAsRegistryBlock,
  generateConditionalOpenUIPrompt,
  parseReactiveOpenUISurface,
  pluckOpenUIColumn,
  resolveOpenUIDataPath,
} from './openui.js';
import { createRichSurfaceCatalog } from './rich.js';
import type { SurfacePolicy } from './types.js';

const POLICY_WITH_MUTATION: SurfacePolicy = {
  resources: {
    orders: {
      readFields: ['id', 'customer', 'amount', 'status', 'region'],
      filterFields: ['status', 'region'],
      sortFields: ['amount'],
      maxPageSize: 50,
      mutations: {
        create: { allowedFields: ['customer', 'amount', 'status'] },
        update: { allowedFields: ['status', 'amount'] },
      },
    },
  },
};

afterEach(() => {
  cleanup();
});

describe('Horizon-5 P0.1 & P0.2 — Client @ Computed Expressions, .ref Slot Validation, Controlled Action Chains & 1-Click Eject .svelte', () => {
  it('evaluates pure client @Count/@Sum/@Avg/@Min/@Max/@Filter/@Sort/@Round and dot-path column plucking without eval', () => {
    const rows = [
      { id: '1', status: 'paid', amount: 120.555, meta: { tier: 'enterprise' } },
      { id: '2', status: 'pending', amount: 40.0, meta: { tier: 'pro' } },
      { id: '3', status: 'paid', amount: 279.445, meta: { tier: 'enterprise' } },
    ];
    expect(pluckOpenUIColumn(rows, 'amount')).toEqual([120.555, 40, 279.445]);
    expect(pluckOpenUIColumn(rows, 'meta.tier')).toEqual(['enterprise', 'pro', 'enterprise']);

    const ctx = {
      data: { orders: { items: rows, total: 3 } },
      params: { targetStatus: 'paid' },
    };
    expect(resolveOpenUIDataPath('orders.items.amount', ctx)).toEqual([120.555, 40, 279.445]);

    // Nested @Round(@Avg(@Filter(orders, "status", "eq", "$targetStatus"), "amount"), 2)
    const filteredExpr = createOpenUIComputedCall('@Filter', ['orders', 'status', 'eq', '$targetStatus']);
    const sortedExpr = createOpenUIComputedCall('@Sort', [filteredExpr, 'amount', 'desc']);
    const sumPaid = evaluateOpenUIValue(createOpenUIComputedCall('@Sum', [filteredExpr, 'amount']), ctx);
    const avgPaid = evaluateOpenUIValue(
      createOpenUIComputedCall('@Round', [createOpenUIComputedCall('@Avg', [filteredExpr, 'amount']), 2]),
      ctx,
    );
    const countPaid = evaluateOpenUIValue(createOpenUIComputedCall('@Count', [filteredExpr]), ctx);
    const minPaid = evaluateOpenUIValue(createOpenUIComputedCall('@Min', [filteredExpr, 'amount']), ctx);
    const maxPaid = evaluateOpenUIValue(createOpenUIComputedCall('@Max', [filteredExpr, 'amount']), ctx);
    const sortedPaid = evaluateOpenUIValue(sortedExpr, ctx) as Array<{ id: string }>;

    expect(countPaid).toBe(2);
    expect(sumPaid).toBe(400);
    expect(avgPaid).toBe(200);
    expect(minPaid).toBe(120.555);
    expect(maxPaid).toBe(279.445);
    expect(sortedPaid.map((r) => r.id)).toEqual(['3', '1']);
  });

  it('enforces .ref typed child-slot topology constraints in createOpenUILibrary().extend() and validateChildSlots()', () => {
    const rich = createRichSurfaceCatalog();
    const dummyComp = rich.widgets[0]?.component as import('svelte').Component<SurfaceWidgetRendererProps>;

    const leafCard = defineOpenUIWidget({
      type: 'kpi-leaf',
      dataKind: 'none',
      description: 'Leaf KPI card',
      propsSchema: Type.Object({ label: Type.String() }),
      component: dummyComp,
    });
    const noteCard = defineOpenUIWidget({
      type: 'note-leaf',
      dataKind: 'none',
      description: 'Note leaf',
      propsSchema: Type.Object({ body: Type.String() }),
      component: dummyComp,
    });
    const kpiDeck = defineOpenUIWidget({
      type: 'kpi-deck',
      dataKind: 'none',
      description: 'Container accepting only kpi-leaf children',
      propsSchema: Type.Object({
        title: Type.String(),
        childIds: Type.Array(Type.String()),
      }),
      component: dummyComp,
      childSlots: {
        cards: {
          allowedTypes: ['kpi-leaf'],
          required: true,
          extractSlotWidgetIds: (props) =>
            Array.isArray(props['childIds']) ? (props['childIds'] as string[]) : [],
        },
      },
    });

    const lib = createOpenUILibrary({
      version: 'slot-lib/v1',
      widgets: [leafCard, noteCard, kpiDeck],
    });

    // Removing the sole allowed child component of `kpi-deck.cards` must throw synchronously!
    expect(() => lib.extend({ remove: ['kpi-leaf'] })).toThrow(/slot integrity violation/iu);
    // Removing root Surface must throw synchronously!
    expect(() => lib.extend({ remove: ['Surface'] })).toThrow(/Cannot remove root Surface/iu);

    // Validating a spec where `kpi-deck` puts `note-leaf` into `cards` slot reports exact violation
    const invalidChildIssues = lib.validateChildSlots({
      schemaVersion: 'surface/v1',
      catalogVersion: lib.version,
      surfaceId: 's_test',
      title: 'Slot Check',
      layout: { type: 'grid', columns: 12 },
      dataSources: [],
      widgets: [
        { id: 'deck1', type: 'kpi-deck', props: { title: 'Main', childIds: ['n1'] } },
        { id: 'n1', type: 'note-leaf', props: { body: 'Wrong child type' } },
      ],
    });
    expect(invalidChildIssues).toHaveLength(1);
    expect(invalidChildIssues[0]?.slotName).toBe('cards');
  });

  it('compiles controlled Query, Mutation, and sequential Action([...]) chains with HITL operator approval', async () => {
    const rich = createRichSurfaceCatalog();
    const program = [
      'root = Surface("ops_mut", "Controlled Order Console", [q_orders], [m_kpi, f_create])',
      '$status = Param("enum", "paid", "Status", ["paid", "pending"])',
      '$draftCustomer = Param("string", "Acme Corp", "Customer")',
      'q_orders = Query("orders", {"status": "$status"}, {"pageSize": 15})',
      'c_sum = Computed(@Sum(q_orders.items.amount))',
      'm_kpi = Metric("kpi_total", "Paid Orders", "number", null, "q_orders:/total", 6)',
      'f_create = SurfaceForm("frm_order", {"title":"Quick Order","fields":[{"name":"customer","label":"Customer","kind":"text"},{"name":"amount","label":"Amount","kind":"number"}]}, null, 6)',
      'mut1 = Mutation("frm_order", "orders", "create", ["customer", "amount"])',
      'act1 = TriggerSlot("onQuickSubmit", Action([@Run("createOrder", {"customer": "$draftCustomer"}), @Run("q_orders"), @Reset("$draftCustomer")]))',
    ].join('\n');

    const parsed = parseReactiveOpenUISurface(program, {
      catalog: rich,
      policy: POLICY_WITH_MUTATION,
      actionSlots: {
        onQuickSubmit: {
          slotName: 'onQuickSubmit',
          allowedActions: ['@Run', '@Reset', '@Set'],
          allowedRunTargets: ['createOrder', 'q_orders'],
        },
      },
    });

    expect(parsed.spec.dataSources[0]).toMatchObject({ id: 'q_orders', resource: 'orders', pageSize: 15 });
    expect(parsed.paramBindings.filters?.[0]).toMatchObject({ sourceId: 'q_orders', field: 'status', paramName: 'status' });
    expect(parsed.mutationBindings?.['frm_order']).toEqual({ resource: 'orders', operation: 'create' });
    expect(parsed.validatedActions).toHaveLength(3);

    // Raw SQL in Query is strictly blocked
    expect(() =>
      parseReactiveOpenUISurface(
        'root = Surface("bad", "Bad", [q1], [])\nq1 = Query("SELECT * FROM orders")',
        { catalog: rich, policy: POLICY_WITH_MUTATION },
      ),
    ).toThrow(/prohibited/iu);

    // Execute sequential Action chain with HITL approval gate: rejected first, then approved
    const runSpy = vi.fn(async ({ args }) => ({
      data: { createdId: 'ord-901', customer: args['customer'] },
    }));

    const rejected = await executeOpenUIActionChain({
      steps: parsed.validatedActions,
      paramDefs: new Map(parsed.paramBindings.params.map((p) => [p.name, p])),
      initialParams: { status: 'paid', draftCustomer: 'Beta Ltd' },
      toolProvider: { createOrder: runSpy },
      knownSourceIds: new Set(['q_orders']),
      approvalRequiredTargets: new Set(['createOrder']),
      onRequestApproval: async () => ({ approved: false, reason: 'Operator denied write' }),
    });
    expect(rejected.ok).toBe(false);
    expect(rejected.status).toBe('rejected_by_operator');
    expect(runSpy).not.toHaveBeenCalled();

    const approved = await executeOpenUIActionChain({
      steps: parsed.validatedActions,
      paramDefs: new Map(parsed.paramBindings.params.map((p) => [p.name, p])),
      initialParams: { status: 'paid', draftCustomer: 'Beta Ltd' },
      toolProvider: { createOrder: runSpy },
      knownSourceIds: new Set(['q_orders']),
      approvalRequiredTargets: new Set(['createOrder']),
      onRequestApproval: async (req) => {
        expect(req.args['customer']).toBe('Beta Ltd');
        return { approved: true };
      },
    });
    expect(approved.ok).toBe(true);
    expect(runSpy).toHaveBeenCalledTimes(1);
    expect(approved.invalidatedSourceIds).toEqual(['q_orders']);
    // @Reset("$draftCustomer") restores Param default "Acme Corp"
    expect(approved.nextParams['draftCustomer']).toBe('Acme Corp');
  });

  it('strips unused sections in generateConditionalOpenUIPrompt and ejects live OpenUI canvas to .svelte in 1 click', async () => {
    const rich = createRichSurfaceCatalog();
    const minimalPrompt = generateConditionalOpenUIPrompt(rich, POLICY_WITH_MUTATION, {
      allowedWidgetTypes: ['metric'],
      includeReactiveParams: false,
      includeComputedFunctions: false,
      includeControlledActions: false,
      editMode: 'delta',
    });
    const fullPrompt = generateConditionalOpenUIPrompt(rich, POLICY_WITH_MUTATION, {
      includeReactiveParams: true,
      includeComputedFunctions: true,
      includeControlledActions: true,
      editMode: 'full',
    });

    expect(minimalPrompt.length).toBeLessThan(fullPrompt.length * 0.45);
    expect(minimalPrompt).toContain('Delta Edit Mode:');
    expect(minimalPrompt).not.toContain('@Filter(');
    expect(fullPrompt).toContain('@Filter(');
    expect(fullPrompt).toContain('Mutation(formWidgetId');

    const dsl = [
      'root = Surface("revenue_cockpit", "Revenue Cockpit", [q1], [m1])',
      '$region = Param("enum", "APAC", "Region", ["APAC", "EMEA"])',
      'q1 = Query("orders", {"region": "$region"}, {"pageSize": 20})',
      'm1 = Metric("kpi_rev", "Regional Orders", "number", null, "q1:/total", 6)',
    ].join('\n');

    const svelteArtifact = compileOpenUIProgramToSvelte(dsl, {
      catalog: rich,
      policy: POLICY_WITH_MUTATION,
    });
    expect(svelteArtifact.fileName).toBe('RevenueCockpitSurface.svelte');
    expect(svelteArtifact.svelteCode).toContain('<PageContainer title="Revenue Cockpit">');
    expect(svelteArtifact.svelteCode).toContain('useList');

    const registryBlock = exportOpenUIProgramAsRegistryBlock(dsl, {
      catalog: rich,
      policy: POLICY_WITH_MUTATION,
    });
    expect(registryBlock.name).toBe('revenue-cockpit');
    expect(registryBlock.files[0]?.sha256).toHaveLength(64);

    // Mount LiveOpenUISurfaceBridge and click "Eject .svelte" button
    const onEject = vi.fn();
    const view = render(LiveOpenUISurfaceBridge, {
      props: {
        policy: POLICY_WITH_MUTATION,
        dsl,
        streaming: false,
        onEjectSvelte: onEject,
      },
    });

    const ejectBtn = view.getByTestId('live-openui-eject-svelte');
    await fireEvent.click(ejectBtn);

    await waitFor(() => {
      expect(onEject).toHaveBeenCalledTimes(1);
      expect(view.getByTestId('live-openui-ejected-code').textContent).toContain('Revenue Cockpit');
    });
  });
});
