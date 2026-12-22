import { cleanup, render, waitFor } from '@testing-library/svelte';
import { Type } from 'typebox';
import { afterEach, describe, expect, it } from 'vitest';
import type { SurfaceWidgetRendererProps } from './catalog.js';
import LiveOpenUISurfaceBridge from './components/LiveOpenUISurfaceBridge.svelte';
import { installLiveOpenUISurfaceBridge } from './live-bridge-installer.js';
import {
  createOpenUILibrary,
  defineOpenUIWidget,
  repairOpenUIWithAutofix,
} from './openui-library.js';
import { createRichSurfaceCatalog } from './rich.js';
import type { SurfacePolicy } from './types.js';

const TEST_POLICY: SurfacePolicy = {
  resources: {
    orders: {
      readFields: ['id', 'amount', 'status'],
      filterFields: ['status'],
      maxPageSize: 50,
    },
  },
};

afterEach(() => {
  cleanup();
});

describe('Horizon-4 P0.1 & P0.2 — Single-Source OpenUI Library, Policy Autofix & LiveOpenUISurfaceBridge', () => {
  it('derives positional OpenUI signatures, prompts, and .extend() variants from a single defineOpenUIWidget contract', () => {
    const baseRich = createRichSurfaceCatalog();
    const baseComponent = baseRich.widgets[0]?.component as import('svelte').Component<SurfaceWidgetRendererProps>;
    const removableType = baseRich.widgets[1]?.type ?? 'metric';
    const kpiBadge = defineOpenUIWidget({
      type: 'kpi-badge',
      dataKind: 'none',
      description: 'Compact SLA KPI indicator badge',
      propsSchema: Type.Object({
        title: Type.String(),
        targetPct: Type.Number(),
        note: Type.Optional(Type.String()),
      }),
      component: baseComponent,
      examples: [{ title: 'SLA Uptime', targetPct: 99.95, note: 'P99' }],
    });

    expect(kpiBadge.openUiName).toBe('KpiBadge');
    expect(kpiBadge.signature.positionalProps.map((p) => p.name)).toEqual(['title', 'targetPct', 'note']);

    const baseLib = createOpenUILibrary({
      version: 'ops-lib/v1',
      baseCatalog: baseRich,
      widgets: [kpiBadge],
    });
    expect(baseLib.prompt(TEST_POLICY)).toContain('KpiBadge(');
    expect(baseLib.messages('Build SLA overview', TEST_POLICY)).toHaveLength(2);

    const overriddenBadge = defineOpenUIWidget({
      type: 'kpi-badge',
      dataKind: 'none',
      description: 'Extended SLA KPI badge with severity tier',
      propsSchema: Type.Object({
        title: Type.String(),
        targetPct: Type.Number(),
        severity: Type.Optional(Type.String()),
      }),
      component: baseComponent,
    });

    const derivedLib = baseLib.extend({
      version: 'ops-lib/v2',
      override: [overriddenBadge],
      remove: [removableType],
    });

    expect(derivedLib.version).toBe('ops-lib/v2');
    expect(derivedLib.catalog.widgets.some((w) => w.type === removableType)).toBe(false);
    const updatedSig = derivedLib.signatures.find((s) => s.widgetType === 'kpi-badge');
    expect(updatedSig?.positionalProps.map((p) => p.name)).toEqual(['title', 'targetPct', 'severity']);
  });

  it('repairs syntax locally on tier-1 and invokes single-turn policy Autofix on unauthorized columns', async () => {
    const catalog = createRichSurfaceCatalog();

    // Tier-1 deterministic line repair (missing root Surface wrapper around valid Source + Metric)
    const tier1 = await repairOpenUIWithAutofix({
      rawInput: [
        's1 = Source({"id":"s1","type":"resource-list","resource":"orders","pageSize":10})',
        'm1 = Metric("kpi_1", "Orders Count", "number", null, "s1:/total", 6)',
      ].join('\n'),
      catalog,
      policy: TEST_POLICY,
    });
    expect(tier1.ok).toBe(true);
    expect(tier1.usedModelAutofix).toBe(false);
    expect(tier1.fixSummary.status).toBe('line_sanitized');

    // Tier-2 policy Autofix: `secretMargin` is not in `orders.readFields`
    const brokenPolicyDsl = [
      'root = Surface("ops_audit", "Order Audit", [s1], [t1])',
      's1 = Source({"id":"s1","type":"resource-list","resource":"orders","pageSize":10})',
      't1 = ResourceTable("tbl_1", {"title":"Orders","columns":[{"field":"id","label":"ID"},{"field":"secretMargin","label":"Margin"}]}, "s1", 12)',
    ].join('\n');

    let capturedAutofixPrompt = '';
    const tier2 = await repairOpenUIWithAutofix({
      rawInput: brokenPolicyDsl,
      catalog,
      policy: TEST_POLICY,
      repairComplete: async (prompt) => {
        capturedAutofixPrompt = prompt;
        return [
          'root = Surface("ops_audit", "Order Audit", [s1], [t1])',
          's1 = Source({"id":"s1","type":"resource-list","resource":"orders","pageSize":10})',
          't1 = ResourceTable("tbl_1", {"title":"Orders","columns":[{"field":"id","label":"ID"},{"field":"amount","label":"Amount"}]}, "s1", 12)',
        ].join('\n');
      },
    });

    expect(tier2.ok).toBe(true);
    expect(tier2.usedModelAutofix).toBe(true);
    expect(tier2.fixSummary.status).toBe('autofixed');
    expect(capturedAutofixPrompt).toContain('readFields=[id, amount, status]');
    expect(tier2.program).not.toContain('secretMargin');
  });

  it('mounts real SurfaceRenderer widgets progressively via LiveOpenUISurfaceBridge and merges multi-turn deltas', async () => {
    const baseProgram = [
      'root = Surface("live_ops", "Live Operations Hub", [s1], [m1])',
      '$status = Param("enum", "paid", "Status", ["paid", "pending"])',
      's1 = Source({"id":"s1","type":"resource-list","resource":"orders","pageSize":10})',
      'm1 = Metric("kpi_1", "Gross Throughput", "number", null, "s1", 6)',
    ].join('\n');

    const view = render(LiveOpenUISurfaceBridge, {
      props: {
        policy: TEST_POLICY,
        dsl: baseProgram,
        streaming: true,
      },
    });

    expect(view.getByTestId('live-openui-surface-bridge').getAttribute('data-streaming')).toBe('true');
    expect(view.container.textContent).toContain('Live Operations Hub');
    expect(view.container.textContent).toContain('Gross Throughput');

    // Follow-up delta turn adds m2 without repeating `root = Surface(...)`
    await view.rerender({
      policy: TEST_POLICY,
      baseProgram,
      dsl: 'm2 = Metric("kpi_2", "Net Latency P95", "number", null, "s1", 6)',
      streaming: false,
    });

    await waitFor(() => {
      expect(view.container.textContent).toContain('Gross Throughput');
      expect(view.container.textContent).toContain('Net Latency P95');
    });

    // Global bridge installer registers and cleans up Symbol.for('svadmin.openui.liveRenderer')
    const key = Symbol.for('svadmin.openui.liveRenderer');
    const uninstall = installLiveOpenUISurfaceBridge({ policy: TEST_POLICY });
    expect((globalThis as Record<symbol, unknown>)[key]).toBeTruthy();
    uninstall();
    expect((globalThis as Record<symbol, unknown>)[key]).toBeFalsy();
  });
});
