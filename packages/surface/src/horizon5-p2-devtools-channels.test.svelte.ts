import { describe, expect, it } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import OpenUIDevtools from './components/OpenUIDevtools.svelte';
import {
  projectOpenUIToA2UIMessages,
  projectOpenUIToMatrixAppCard,
} from './openui.js';
import type { SurfacePolicy } from './types.js';

const TEST_POLICY: SurfacePolicy = {
  resources: {
    orders: {
      readFields: ['id', 'customer', 'amount', 'status'],
      filterFields: ['status'],
      sortFields: ['amount'],
      maxPageSize: 50,
      mutations: {
        create: { allowedFields: ['customer', 'amount', 'status'] },
        update: { allowedFields: ['status', 'amount'] },
      },
    },
  },
};

const SAMPLE_OPENUI_PROGRAM = [
  'root = Surface("ops_hub", "Operations Hub", [q_orders], [m_kpi, f_create])',
  '$status = Param("enum", "active", "Status", ["active", "pending"])',
  'q_orders = Query("orders", {"status": "$status"}, {"pageSize": 15})',
  'm_kpi = Metric("totalMetric", "Active Orders", "number", null, "q_orders:/total", 4)',
  'f_create = SurfaceForm("createForm", {"title":"Quick Order","fields":[{"name":"customer","label":"Customer","kind":"text"}]}, null, 8)',
  'mut1 = Mutation("createForm", "orders", "create", ["customer"])',
].join('\n');

describe('Horizon-5 P2 <OpenUIDevtools> & Multi-Channel Card Projection', () => {
  it('mounts <OpenUIDevtools>, replays streaming chunks interactively, inspects AST/Diff/$params, and previews 1-click .svelte eject', () => {
    const host = document.createElement('div');
    document.body.appendChild(host);

    const dslWithBadLine = `${SAMPLE_OPENUI_PROGRAM}\nhallucinatedNode = NonExistentWidget("bad", {})`;

    const instance = mount(OpenUIDevtools, {
      target: host,
      props: {
        dsl: dslWithBadLine,
        policy: TEST_POLICY,
        mockDatasets: {
          orders: [{ id: '1', customer: 'Seagoo Labs', amount: 1800, status: 'active' }],
        },
      },
    });
    flushSync();

    const rootEl = host.querySelector('[data-testid="openui-devtools"]');
    expect(rootEl).not.toBeNull();
    expect(host.querySelector('[data-testid="openui-devtools-repair-count"]')?.textContent).toContain('autofix');

    const resetBtn = host.querySelector<HTMLButtonElement>('[data-testid="openui-devtools-reset"]');
    const nextBtn = host.querySelector<HTMLButtonElement>('[data-testid="openui-devtools-next"]');
    resetBtn?.click();
    flushSync();
    expect(host.querySelector('[data-testid="openui-devtools-prefix"]')?.textContent).toContain('stream buffer empty');

    nextBtn?.click();
    nextBtn?.click();
    nextBtn?.click();
    flushSync();
    expect(host.querySelector('[data-testid="openui-devtools-prefix"]')?.textContent).toContain('q_orders = Query');

    host.querySelector<HTMLButtonElement>('[data-testid="openui-devtools-end"]')?.click();
    flushSync();

    host.querySelector<HTMLButtonElement>('[data-testid="openui-devtools-tab-ast-diff"]')?.click();
    flushSync();
    expect(host.querySelector('[data-testid="openui-devtools-ast"]')?.textContent).toContain('"totalMetric"');

    host.querySelector<HTMLButtonElement>('[data-testid="openui-devtools-tab-params"]')?.click();
    flushSync();
    const paramInput = host.querySelector<HTMLInputElement>('[data-testid="openui-devtools-param-status"]');
    expect(paramInput?.value).toBe('active');

    host.querySelector<HTMLButtonElement>('[data-testid="openui-devtools-tab-eject"]')?.click();
    flushSync();
    expect(host.querySelector('[data-testid="openui-devtools-eject-svelte"]')?.textContent).toContain('<PageContainer');
    expect(host.querySelector('[data-testid="openui-devtools-eject-block"]')?.textContent).toContain('"ops-hub"');

    void unmount(instance);
    host.remove();
  });

  it('projects OpenUI Lang programs to A2UI v0.9 JSON Pointer envelopes and Matrix com.xigu.app.card v1 cards with origin validation', () => {
    const a2ui = projectOpenUIToA2UIMessages(SAMPLE_OPENUI_PROGRAM, { policy: TEST_POLICY });
    expect(a2ui).toHaveLength(3);
    expect(a2ui[0]).toMatchObject({
      version: '0.9',
      type: 'createSurface',
      surfaceId: 'ops_hub',
      title: 'Operations Hub',
    });
    const compMsg = a2ui[1];
    expect(compMsg?.type).toBe('updateComponents');
    if (compMsg?.type === 'updateComponents') {
      expect(compMsg.operations.map((o) => o.path)).toEqual([
        '/components/totalMetric',
        '/components/createForm',
      ]);
    }

    const matrixCard = projectOpenUIToMatrixAppCard(SAMPLE_OPENUI_PROGRAM, {
      policy: TEST_POLICY,
    });
    expect(matrixCard.msgtype).toBe('com.xigu.app.card');
    expect(matrixCard.version).toBe('1.0');
    expect(matrixCard.metrics).toHaveLength(1);
    expect(matrixCard.metrics[0]?.id).toBe('totalMetric');
    expect(matrixCard.actions.some((a) => a.kind === 'mutation' && a.resource === 'orders')).toBe(true);

    expect(() =>
      projectOpenUIToMatrixAppCard(SAMPLE_OPENUI_PROGRAM, {
        policy: TEST_POLICY,
        embedUrl: 'not-a-valid-origin',
      }),
    ).toThrow(/Invalid Matrix card embedUrl/);
  });
});
