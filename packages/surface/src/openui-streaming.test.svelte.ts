import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  createIncrementalOpenUISurfaceStream,
  createOpenUIActionInvocation,
  packageOpenUIAssistantContext,
} from './openui.js';
import { createRichSurfaceCatalog } from './rich.js';
import type { SurfaceDataProvider, SurfacePolicy } from './types.js';

afterEach(() => {
  cleanup();
});

const policy: SurfacePolicy = {
  resources: {
    orders: {
      readFields: ['id', 'region', 'amount'],
      filterFields: ['region', 'amount'],
      sortFields: ['amount'],
      maxPageSize: 50,
    },
  },
};

describe('Horizon-2 P1 — Incremental Character-Streaming OpenUI AST & Bidirectional $param Controls', () => {
  it('progressively mounts resolved widgets and forward-ref slot skeletons during character streaming', () => {
    const catalog = createRichSurfaceCatalog();
    const stream = createIncrementalOpenUISurfaceStream({ catalog, policy });

    // Chunk 1: root = Surface(...) arrives at the very top referencing forward widgets [ctrl1, kpi1, tbl1], plus partial kpi1
    const snap1 = stream.push(
      'root = Surface("q4_sales", "Q4 Sales Live", [s1], [ctrl1, kpi1, tbl1])\n' +
        '$region = Param("enum", "APAC", "Region", ["APAC", "EMEA"])\n' +
        's1 = Source({"id":"s1","type":"resource-list","resource":"orders","pageSize":20})\n' +
        'ctrl1 = SegmentedFilter("region_ctrl", "Region Filter", "$region")\n' +
        'kpi1 = Metric("rev_kpi", "Total Orders',
    );

    expect(snap1.complete).toBe(false);
    expect(snap1.spec?.widgets.map((w) => w.id)).toEqual(['region_ctrl']);
    // kpi1 and tbl1 are unresolved forward references at slotIndex 1 and 2!
    expect(snap1.pendingWidgets.map((p) => [p.id, p.slotIndex])).toEqual([
      ['kpi1', 1],
      ['tbl1', 2],
    ]);
    // Unclosed trailing kpi1 line produces a partial streaming widget preview!
    expect(snap1.partialWidget?.ref).toBe('kpi1');
    expect(snap1.partialWidget?.widgetId).toBe('rev_kpi');

    // Chunk 2: kpi1 finishes and tbl1 starts streaming columns
    const snap2 = stream.push(
      '", "number", null, "s1", 4)\n' +
        'tbl1 = ResourceTable("orders_tbl", {"title":"Regional Orders","columns":[{"field":"id","label":"Order ID"}',
    );
    expect(snap2.spec?.widgets.map((w) => w.id)).toEqual(['region_ctrl', 'rev_kpi']);
    expect(snap2.pendingWidgets.map((p) => [p.id, p.slotIndex])).toEqual([['tbl1', 2]]);
    expect(snap2.partialWidget?.widgetType).toBe('resource-table');
    expect(snap2.partialWidget?.items.length).toBe(1);

    // Chunk 3: tbl1 + BindFilter complete and stream finalizes
    stream.push(
      ',{"field":"region","label":"Region"}]}, "s1", 8)\n' +
        'bf1 = BindFilter("s1", "region", "eq", "$region")\n',
    );
    const finalSnap = stream.finish();
    expect(finalSnap.complete).toBe(true);
    expect(finalSnap.pendingWidgets.length).toBe(0);
    expect(finalSnap.partialWidget).toBeNull();
    expect(finalSnap.spec?.widgets.map((w) => w.id)).toEqual(['region_ctrl', 'rev_kpi', 'orders_tbl']);
  });

  it('writes back bidirectional SegmentedFilter & SliderControl changes live into $params and packages @ToAssistant context', async () => {
    const catalog = createRichSurfaceCatalog();
    const program = [
      '$region = Param("enum", "APAC", "Region", ["APAC", "EMEA"])',
      '$minAmount = Param("number", 100, "Min Amount", null, 0, 1000)',
      's1 = Source({"id":"s1","type":"resource-list","resource":"orders","pageSize":10})',
      'bf1 = BindFilter("s1", "region", "eq", "$region")',
      'bf2 = BindFilter("s1", "amount", "gte", "$minAmount")',
      'seg1 = SegmentedFilter("seg_region", "Region", "$region", ["APAC", "EMEA"], 6)',
      'sld1 = SliderControl("sld_amount", "Minimum Amount", "$minAmount", 0, 1000, 50, 6)',
      'tbl1 = ResourceTable("orders_tbl", {"title":"Orders","columns":[{"field":"id","label":"ID"},{"field":"region","label":"Region"}]}, "s1", 12)',
      'root = Surface("interactive_ops", "Interactive Ops", [s1], [seg1, sld1, tbl1])',
    ].join('\n');

    const stream = createIncrementalOpenUISurfaceStream({ catalog, policy });
    stream.push(program);
    const parsed = stream.finish();
    expect(parsed.spec).not.toBeNull();

    const queriedFilters: unknown[] = [];
    const dataProvider: SurfaceDataProvider = {
      async getList(params) {
        queriedFilters.push(params.filters);
        return {
          data: [{ id: 'ORD-1', region: 'EMEA', amount: 450 }],
          total: 1,
        };
      },
      async getOne() {
        return { data: { id: 'ORD-1', region: 'EMEA', amount: 450 } };
      },
    };

    let latestParams: Record<string, unknown> = {};
    const view = render(SurfaceRenderer, {
      props: {
        spec: parsed.spec,
        paramBindings: parsed.paramBindings,
        catalog,
        policy,
        dataProvider,
        onParamChange: (next) => {
          latestParams = { ...next };
        },
      },
    });

    // Click "EMEA" segmented button -> liveSubmit writes directly to $region without clicking an Apply button!
    const emeaBtn = await waitFor(() => {
      const btn = view.container.querySelector<HTMLButtonElement>('[data-surface-segmented-option="EMEA"]');
      expect(btn).toBeTruthy();
      return btn;
    });
    if (emeaBtn) await fireEvent.click(emeaBtn);
    expect(latestParams['region']).toBe('EMEA');

    // Slide Minimum Amount to 350 -> writes directly to $minAmount!
    const slider = view.container.querySelector<HTMLInputElement>('input[type="range"][data-surface-form-field="minAmount"]');
    expect(slider).toBeTruthy();
    if (slider) {
      await fireEvent.input(slider, { target: { value: '350' } });
    }
    expect(latestParams['minAmount']).toBe(350);

    // Package @ToAssistant context snapshot
    const inv = createOpenUIActionInvocation('@ToAssistant', ['Explain EMEA orders above threshold', { view: 'ops' }]);
    const packaged = packageOpenUIAssistantContext(
      inv,
      { region: 'EMEA', minAmount: 350 },
      { note: 'urgent' },
    );
    expect(packaged).toEqual({
      prompt: 'Explain EMEA orders above threshold',
      context: {
        params: { region: 'EMEA', minAmount: 350 },
        formValues: { note: 'urgent' },
        extra: { view: 'ops' },
      },
    });
  });
});
