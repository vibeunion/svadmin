import { describe, expect, it } from 'bun:test';
import {
  computeOpenUILineDiff,
  createOpenUIDevtoolsSession,
  splitOpenUIStreamChunks,
} from './index';

describe('Horizon-5 P2 headless OpenUIDevtools session engine', () => {
  it('replays OpenUI stream chunks step-by-step, computes autofix line diffs, and records mock queries/mutations', () => {
    const raw = [
      'root = Surface("ops", "Ops Console", [ordersSrc], [kpiCard, orderForm])',
      'ordersSrc = Query("orders")',
      'kpiCard = Metric("kpi", {"label": "Total Orders", "value": "12"})',
      'badHallucinated = UnknownGhostWidget("x")',
      'orderForm = Form("orderForm", {"title": "New Order"})',
    ].join('\n');

    const repaired = [
      'root = Surface("ops", "Ops Console", [ordersSrc], [kpiCard, orderForm])',
      'ordersSrc = Query("orders")',
      'kpiCard = Metric("kpi", {"label": "Total Orders", "value": "12"})',
      'orderForm = Form("orderForm", {"title": "New Order"})',
    ].join('\n');

    const lineChunks = splitOpenUIStreamChunks(raw, { mode: 'line' });
    expect(lineChunks).toHaveLength(5);

    const charChunks = splitOpenUIStreamChunks(raw, { mode: 'char', chunkSize: 32 });
    expect(charChunks.join('')).toBe(raw);

    const diff = computeOpenUILineDiff(raw, repaired);
    expect(diff.filter((d) => d.kind === 'removed').map((d) => d.text)).toEqual([
      'badHallucinated = UnknownGhostWidget("x")',
    ]);

    const session = createOpenUIDevtoolsSession({
      program: raw,
      repairedProgram: repaired,
    });

    session.resetReplay();
    expect(session.snapshot().currentChunk).toBe(0);
    expect(session.snapshot().isStreaming).toBe(true);

    session.stepNext();
    session.stepNext();
    expect(session.snapshot().currentChunk).toBe(2);
    expect(session.snapshot().activePrefix).toContain('ordersSrc = Query("orders")');

    session.jumpToEnd();
    expect(session.snapshot().isStreaming).toBe(false);
    expect(session.snapshot().changedLineCount).toBe(1);

    session.setParamOverride('status', 'active');
    session.setMockQueryRows('orders', [{ id: 'ord_1', amount: 300 }]);
    session.recordMockMutationCall({
      widgetId: 'orderForm',
      resource: 'orders',
      action: 'create',
      payload: { customer: 'Acme' },
      status: 'approved',
    });

    const finalSnap = session.snapshot();
    expect(finalSnap.paramOverrides['status']).toBe('active');
    expect(finalSnap.mockQueries['orders']).toHaveLength(1);
    expect(finalSnap.mutationLog).toHaveLength(1);
    expect(finalSnap.mutationLog[0]?.resource).toBe('orders');
  });
});
