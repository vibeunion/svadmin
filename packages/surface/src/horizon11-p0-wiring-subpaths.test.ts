import { describe, expect, test, vi } from 'vitest';
import {
  buildLiveSurfaceQueryDescriptors,
  createLiveSurfaceQueryBridge,
  extractOpenUIQueryDeclarations,
} from './openui-live-query-bridge.js';
import { sanitizeWidgetPropsForStreaming } from './openui-render-isolation.js';

describe('Horizon-11 P0 (h11-1 & h11-2): Query pushdown bridge, SVG streaming guard & subpaths', () => {
  test('extracts Query(refreshSeconds, waitFor, searchArgKeys) and drives reactive pushdown + retry recovery', async () => {
    const dsl = [
      '$region = "APAC"',
      'q_orders = Query("orders", {"region": "$region"}, {"refreshSeconds": 10, "searchArgKeys": ["keyword"]})',
      'q_summary = Query("orderSummary", {"region": "$region"}, {"waitFor": ["q_orders"]})',
    ].join('\n');

    const decls = extractOpenUIQueryDeclarations(dsl);
    expect(decls).toHaveLength(2);
    expect(decls[0]).toMatchObject({
      id: 'q_orders',
      resourceOrTool: 'orders',
      refreshSeconds: 10,
      searchArgKeys: ['keyword'],
    });
    expect(decls[1]).toMatchObject({
      id: 'q_summary',
      waitFor: ['q_orders'],
    });

    const descriptors = buildLiveSurfaceQueryDescriptors({
      program: dsl,
      spec: null,
      paramValues: { region: 'EMEA' },
    });
    expect(descriptors[0]?.args).toEqual({ region: 'EMEA' });

    let shouldFail = true;
    const refreshedIds: string[] = [];
    const ordersSpy = vi.fn(async (ctx: { readonly args: Readonly<Record<string, unknown>> }) => {
      if (shouldFail) throw new Error('Backend timeout');
      return { items: [{ id: '1', region: String(ctx.args['region'] ?? '') }], total: 1 };
    });
    const summarySpy = vi.fn(async () => ({ revenue: 4200 }));

    const bridge = createLiveSurfaceQueryBridge({
      getToolProvider: () => ({ orders: ordersSpy, orderSummary: summarySpy }),
      getDataProvider: () => undefined,
      onSourceRefreshed: (qid) => refreshedIds.push(qid),
      isDocumentHidden: () => true,
    });

    await bridge.syncQueries(descriptors);
    expect(bridge.getSnapshots()['q_orders']?.status).toBe('error');
    expect(bridge.getSnapshots()['q_orders']?.error).toBe('Backend timeout');
    // Dependent query waits while upstream errored
    expect(bridge.getSnapshots()['q_summary']?.status).toBe('waiting');

    // One-click retry recovers both root and dependent DAG query
    shouldFail = false;
    await bridge.retryQuery('q_orders');
    expect(bridge.getSnapshots()['q_orders']?.status).toBe('ready');
    expect(bridge.getSnapshots()['q_summary']?.status).toBe('ready');
    expect(refreshedIds).toContain('q_orders');
    expect(refreshedIds).toContain('q_summary');

    bridge.dispose();
  });

  test('sanitizeWidgetPropsForStreaming gates half-streamed or viewBox-less inline SVGs during streaming', () => {
    const partialMarkup = 'Overview <svg><path d="M0 0 L10 10"';
    const midStream = sanitizeWidgetPropsForStreaming(
      { markdown: partialMarkup, values: [10, 'bad' as unknown as number, 30] },
      true,
    );
    expect(midStream.coercedCount).toBe(1);
    expect(midStream.heldBackSvgCount).toBe(1);
    expect(midStream.props['markdown']).toContain('data-surface-svg-pending="true"');

    const completedWithViewBox = 'Overview <svg viewBox="0 0 24 24"><path d="M0 0 L10 10"/></svg>';
    const readyMidStream = sanitizeWidgetPropsForStreaming({ markdown: completedWithViewBox }, true);
    expect(readyMidStream.heldBackSvgCount).toBe(0);
    expect(readyMidStream.props['markdown']).toBe(completedWithViewBox);
  });
});
