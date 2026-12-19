import { describe, expect, it } from 'bun:test';
import type { DataProvider } from '@svadmin/core';
import {
  MCP_APP_CSP,
  MCP_APP_MIME_TYPE,
  createMCPAppRegistry,
  renderSurfaceMCPAppHtml,
} from './index';

const dummyProvider: DataProvider = {
  getList: async () => ({ data: [], total: 0 }),
  getOne: async () => ({ data: { id: '1' } as never }),
  create: async ({ variables }) => ({ data: variables as never }),
  update: async ({ variables }) => ({ data: variables as never }),
  deleteOne: async () => ({ data: { id: '1' } as never }),
  getApiUrl: () => '',
};

describe('Ecosystem V4 — @svadmin/mcp Surface-to-MCP-App Compiler', () => {
  it('compiles a validated SurfaceSpec and resolvedData into a self-contained SEP-1865 HTML sandbox', () => {
    const html = renderSurfaceMCPAppHtml(
      {
        title: 'APAC Revenue <Surface>',
        subtitle: 'Q4 Snapshot',
        spec: {
          title: 'APAC Revenue',
          widgets: [
            {
              id: 'kpi1',
              type: 'metric',
              binding: { sourceId: 'orders', pointer: '/total' },
              props: { label: 'Total Orders', unit: 'deals' },
              layout: { span: 4 },
            },
            {
              id: 'split1',
              type: 'split-container',
              props: {
                title: 'Split View',
                leftWidgetIds: ['bar1'],
                rightWidgetIds: ['tbl1'],
              },
            },
            {
              id: 'bar1',
              type: 'bar-chart',
              binding: { sourceId: 'orders', pointer: '/items' },
              props: { title: 'By Region', xField: 'region', yField: 'amount' },
            },
            {
              id: 'tbl1',
              type: 'table',
              binding: { sourceId: 'orders', pointer: '/items' },
              props: { title: 'Deals', columns: ['region', 'amount'] },
            },
          ],
        },
        resolvedData: {
          orders: {
            total: 2,
            items: [
              { region: 'APAC', amount: 320 },
              { region: 'EU</script>', amount: 180 },
            ],
          },
        },
        initialParams: { region: 'APAC' },
        generatedAt: '2026-12-19T08:00:00.000Z',
      },
      'SVAdmin Enterprise',
    );

    expect(html).toContain(`content="${MCP_APP_CSP}"`);
    expect(html).toContain('data-svadmin-mcp-view="surface"');
    expect(html).toContain('APAC Revenue &lt;Surface&gt;');
    expect(html).not.toContain('EU</script>');
    expect(html).toContain('EU\\u003c/script\\u003e');
  });

  it('registers and serves ui://svadmin/surfaces/{id} snapshots via MCPAppRegistry', async () => {
    const registry = createMCPAppRegistry({
      dataProvider: dummyProvider,
      resources: ['orders'],
      getDiagnosticsPayload: async () => ({ status: 'ok' }),
    });

    const templates = registry.listResourceTemplates();
    expect(templates.some((t) => t.uriTemplate === 'ui://svadmin/surfaces/{id}')).toBe(true);

    const uri = registry.recordSurfaceSnapshot('q4-dashboard', {
      title: 'Q4 Generative Surface',
      spec: {
        widgets: [
          {
            id: 'm1',
            type: 'gauge-chart',
            binding: { sourceId: 's1', pointer: '/total' },
            props: { title: 'Health', unit: '%' },
          },
        ],
      },
      resolvedData: { s1: { total: 96 } },
    });

    expect(uri.startsWith('ui://svadmin/surfaces/q4-dashboard-')).toBe(true);
    const resource = await registry.readResource(uri);
    expect(resource.mimeType).toBe(MCP_APP_MIME_TYPE);
    expect(resource._meta?.ui?.csp).toBe(MCP_APP_CSP);
    expect(resource.text).toContain('Q4 Generative Surface');
  });

  it('embeds bidirectional host-to-guest JSON-RPC handlers (ui/themeChanged, ui/updateData, ui/setParams) and ResizeObserver sizeChanged notifications', () => {
    const html = renderSurfaceMCPAppHtml({
      title: 'Bidirectional SEP-1865 App',
      spec: {
        widgets: [
          {
            id: 'kpi-live',
            type: 'metric',
            binding: { sourceId: 'metrics', pointer: '/total' },
            props: { label: 'Live Total' },
          },
        ],
      },
      resolvedData: { metrics: { total: 10 } },
      generatedAt: '2026-12-20T00:00:00.000Z',
    });

    expect(html).toContain(':root[data-theme="dark"]');
    expect(html).toContain(':root[data-theme="light"]');
    expect(html).toContain("msg.method === 'ui/themeChanged'");
    expect(html).toContain("msg.method === 'ui/updateData'");
    expect(html).toContain("msg.method === 'ui/setParams'");
    expect(html).toContain("postHostRpc('ui/notifications/sizeChanged'");
    expect(html).toContain('new ResizeObserver');
    // 验证原型污染防御守卫内嵌在宿主消息处理器中
    expect(html).toContain("k !== '__proto__'");
  });
});
