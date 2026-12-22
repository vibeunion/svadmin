import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import LiveOpenUISurfaceBridge from './components/LiveOpenUISurfaceBridge.svelte';
import {
  MAX_OPENUI_AST_DEPTH,
  auditOpenUIAstSafety,
  checkOpenUIActionCommitSafety,
  createOptimisticMutationEnvelope,
  detectOpenUIReferenceCycles,
  evaluateKeyedOpenUIEach,
  evaluateOpenUIProgramCompleteness,
  extractQuoteAwareOpenUIFences,
  generateGroupedOpenUISystemPrompt,
  routeSurfaceCatalogByIntent,
  runOpenUIBenchSuite,
  scanOpenUIStreamPrefixConsistency,
  verifyOptimisticMutationVersion,
} from './openui.js';
import { createRichSurfaceCatalog } from './rich.js';
import type { SurfacePolicy } from './types.js';

const POLICY: SurfacePolicy = {
  resources: {
    orders: {
      readFields: ['id', 'customer', 'amount', 'cost', 'status', 'region'],
      filterFields: ['status', 'region'],
      sortFields: ['amount'],
      maxPageSize: 50,
      mutations: {
        update: {
          allowedFields: ['amount', 'status'],
        },
      },
    },
  },
};

afterEach(() => {
  cleanup();
});

describe('Horizon-7 P0 — Enterprise Drilldown Catalog, Two-Stage Intent Router, Stream Hardening & Bench Evaluator', () => {
  it('h7-1: renders StepsProgress, ScatterChart with padded domain, InlineEditableTable, and DrawerBlock drilldown containers', async () => {
    const catalog = createRichSurfaceCatalog();
    const dsl = [
      'root = Surface("ops_drill", "Operations Drilldown", [src], [steps, scatter, drawer, editTbl])',
      'src = Query("orders", {}, {"pageSize": 20})',
      'steps = StepsProgress("sp1", {"title":"Rollout Pipeline","currentStep":1,"steps":[{"key":"s1","label":"Canary"},{"key":"s2","label":"Regional"},{"key":"s3","label":"Global"}]}, null, 12)',
      'scatter = ScatterChart("sc1", {"title":"Order Cost vs Revenue","xField":"cost","yField":"amount","labelField":"customer","domainPaddingRatio":0.1}, "src", 6)',
      'drawer = DrawerBlock("dr1", {"title":"Batch Quota Drawer","subtitle":"Adjust regional order limits","triggerLabel":"Open Quota Editor","defaultOpen":false,"placement":"right","widgetIds":["et1"]}, null, 6)',
      'editTbl = InlineEditableTable("et1", {"title":"Editable Orders","rowKeyField":"id","submitLabel":"Apply Batch","columns":[{"field":"id","label":"ID","editable":false},{"field":"amount","label":"Amount","kind":"number"}]}, "src", 12)',
    ].join('\n');

    const { getByTestId, queryByTestId } = render(LiveOpenUISurfaceBridge, {
      props: {
        dsl,
        streaming: false,
        catalog,
        policy: POLICY,
        dataProvider: {
          async getList() {
            return {
              data: [
                { id: 'ORD-1', customer: 'Alpha', cost: 100, amount: 240, status: 'paid', region: 'APAC' },
                { id: 'ORD-2', customer: 'Beta', cost: 350, amount: 780, status: 'pending', region: 'EMEA' },
              ],
              total: 2,
            };
          },
          async getOne() {
            return { data: { id: 'ORD-1' } };
          },
        },
      },
    });

    await waitFor(() => {
      expect(getByTestId('surface-drilldown-toggle-dr1')).toBeTruthy();
    });
    expect(queryByTestId('surface-drilldown-panel-dr1')).toBeNull();

    await fireEvent.click(getByTestId('surface-drilldown-toggle-dr1'));
    expect(getByTestId('surface-drilldown-panel-dr1')).toBeTruthy();
    expect(getByTestId('surface-editable-submit-et1')).toBeTruthy();
  });

  it('h7-2: generates byte-identical staticCacheablePrefix and prunes large catalogs via two-stage intent routing', () => {
    const catalog = createRichSurfaceCatalog();
    const promptA = generateGroupedOpenUISystemPrompt({ catalog, policy: POLICY, editMode: 'full' });
    const promptB = generateGroupedOpenUISystemPrompt({
      catalog: { ...catalog, widgets: [...catalog.widgets].reverse() },
      policy: {
        resources: {
          tenants: { readFields: ['id', 'name'], maxPageSize: 10 },
          ...POLICY.resources,
        },
      },
      editMode: 'delta',
    });

    // Static catalog prefix MUST remain 100% byte-identical even if widget registration order or tenant policy changes
    expect(promptA.staticCacheablePrefix).toBe(promptB.staticCacheablePrefix);
    expect(promptA.staticCacheablePrefix).toContain('### Layout & Drilldown Containers');
    expect(promptA.dynamicPolicySuffix).not.toBe(promptB.dynamicPolicySuffix);

    const routed = routeSurfaceCatalogByIntent({
      query: '在抽屉 drawer 下钻详情中查看散点 scatter 相关性与表格 editable 批量编辑',
      catalog,
      policy: POLICY,
      maxWidgets: 10,
    });
    expect(routed.prunedCatalog.widgets.length).toBe(10);
    expect(routed.tokenReductionRatio).toBeGreaterThan(0.4);
    expect(routed.selectedTypes).toContain('scatter-chart');
    expect(routed.selectedTypes).toContain('drawer-block');
    expect(routed.selectedTypes).toContain('inline-editable-table');
  });

  it('h7-3: enforces partial===false action commit lock, AST depth & 3-color cycle detection, quote-aware fences, keyed @Each, and optimistic concurrency', () => {
    // 1. Streaming partial action commit lock prevents submitting half-streamed numeric values ("$10" vs "$1000")
    expect(
      checkOpenUIActionCommitSafety({
        streaming: true,
        partialWidgetActive: true,
        unresolvedRefs: [],
      }),
    ).toEqual({
      canCommit: false,
      blockedReason: 'partial_statement_in_flight',
    });
    expect(
      checkOpenUIActionCommitSafety({
        streaming: false,
        partialWidgetActive: false,
        unresolvedRefs: [],
      }).canCommit,
    ).toBe(true);

    // 2. AST nesting depth cap & unary spam detection
    const deepExpr = `${'('.repeat(MAX_OPENUI_AST_DEPTH + 3)}1${')'.repeat(MAX_OPENUI_AST_DEPTH + 3)}`;
    const depthAudit = auditOpenUIAstSafety(`x = ${deepExpr}`);
    expect(depthAudit.ok).toBe(false);
    expect(depthAudit.violationCode).toBe('max_depth_exceeded');

    const unarySpam = auditOpenUIAstSafety('x = !!!!!!!!!!!!!!!!!!!!true');
    expect(unarySpam.ok).toBe(false);
    expect(unarySpam.violationCode).toBe('excessive_unary_chain');

    // 3. O(V+E) 3-color DFS cyclic reference breaker (`boxA -> boxB -> boxA`)
    const cyclicIds = detectOpenUIReferenceCycles([
      'root = Surface("s1", "Cycle Test", [], [boxA])',
      'boxA = ModalBlock("m1", "Modal A", [boxB])',
      'boxB = DrawerBlock("d1", "Drawer B", [boxA])',
    ].join('\n'));
    expect(cyclicIds).toContain('boxA');
    expect(cyclicIds).toContain('boxB');

    // 4. Quote-aware triple-backtick extractor ignores literal ``` inside double-quoted strings
    const markdownWithInnerTicks = [
      'Here is the generated view:',
      '```openui',
      'root = Surface("s_q", "Fence Guard", [], [note])',
      'note = Callout("c1", "Code Tip", "Wrap snippets in ```ts ... ``` fences safely", "info", 12)',
      '```',
    ].join('\n');
    const fences = extractQuoteAwareOpenUIFences(markdownWithInnerTicks);
    expect(fences).toHaveLength(1);
    expect(fences[0]?.complete).toBe(true);
    expect(fences[0]?.code).toContain('Wrap snippets in ```ts ... ``` fences safely');

    // 5. Keyed @Each stable identity projection
    const keyed = evaluateKeyedOpenUIEach(
      [
        { orderId: 'ORD-9', total: 120 },
        { orderId: 'ORD-3', total: 450 },
      ],
      {
        keyField: 'orderId',
        mapRow: (row) => `${String(row['orderId'])}:$${String(row['total'])}`,
      },
    );
    expect(keyed.duplicateKeys).toHaveLength(0);
    expect(keyed.items.map((it) => it.key)).toEqual(['ORD-9', 'ORD-3']);

    // 6. Optimistic concurrency envelope & version verification
    const env = createOptimisticMutationEnvelope({
      resource: 'orders',
      recordId: 'ORD-1',
      expectedVersion: 7,
      payload: { amount: 900 },
      operationId: 'op_fixed_1',
    });
    expect(verifyOptimisticMutationVersion(env, 7)).toEqual({ ok: true, idempotentReplay: false });
    expect(verifyOptimisticMutationVersion(env, 8, new Set(['op_fixed_1']))).toEqual({
      ok: true,
      idempotentReplay: true,
    });
    const conflict = verifyOptimisticMutationVersion(env, 8);
    expect(conflict.ok).toBe(false);
    if (!conflict.ok) {
      expect(conflict.code).toBe('VERSION_CONFLICT');
    }
  });

  it('h7-4: scores structural completeness & orphan statements and verifies stream-vs-batch prefix consistency', () => {
    const catalog = createRichSurfaceCatalog();
    const cleanDsl = [
      'root = Surface("bench_ok", "Revenue Overview", [src], [kpi, chart])',
      'src = Source({"id":"src","type":"resource-list","resource":"orders"})',
      'kpi = Metric("m1", {"label":"Orders","format":"number"}, "src:/total", 4)',
      'chart = BarChart("b1", {"title":"By Customer","labelField":"customer","valueField":"amount"}, "src", 8)',
    ].join('\n');

    const cleanReport = evaluateOpenUIProgramCompleteness(cleanDsl, { catalog, policy: POLICY });
    expect(cleanReport.renderable).toBe(true);
    expect(cleanReport.complete).toBe(true);
    expect(cleanReport.orphanedStatements).toHaveLength(0);
    expect(cleanReport.failureCategory).toBe('none');

    const orphanDsl = `${cleanDsl}\nunusedCard = Callout("ghost", {"title":"Orphan","body":"Unreferenced"}, null, 6)`;
    const orphanReport = evaluateOpenUIProgramCompleteness(orphanDsl, { catalog, policy: POLICY });
    expect(orphanReport.complete).toBe(false);
    expect(orphanReport.orphanedStatements).toContain('unusedCard');
    expect(orphanReport.failureCategory).toBe('reference_graph');

    const suite = runOpenUIBenchSuite(
      [
        { id: 'case-clean', program: cleanDsl },
        { id: 'case-orphan', program: orphanDsl },
      ],
      { catalog, policy: POLICY },
    );
    expect(suite.totalCases).toBe(2);
    expect(suite.renderableCount).toBe(2);
    expect(suite.completeCount).toBe(1);
    expect(suite.completenessRate).toBe(0.5);

    const streamDrift = scanOpenUIStreamPrefixConsistency(cleanDsl, {
      catalog,
      policy: POLICY,
      stepSize: 9,
    });
    expect(streamDrift.ok).toBe(true);
    expect(streamDrift.midStreamCrashes).toBe(0);
    expect(streamDrift.batchEqualsStreamFinal).toBe(true);
  });
});
