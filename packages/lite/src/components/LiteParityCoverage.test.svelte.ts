import { cleanup, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import LiteItemList from './LiteItemList.svelte';
import LitePrintableReportLayout from './LitePrintableReportLayout.svelte';
import LiteConversionFunnel from './LiteConversionFunnel.svelte';
import LiteSankeyChart from './LiteSankeyChart.svelte';
import LiteSchemaVisualModeler from './LiteSchemaVisualModeler.svelte';
import LiteMicroAppBridge from './LiteMicroAppBridge.svelte';
import LiteRuleExpressionBuilder from './LiteRuleExpressionBuilder.svelte';
import LiteClusterTopologyGraph from './LiteClusterTopologyGraph.svelte';
import LiteSnapshotTimelineReplay from './LiteSnapshotTimelineReplay.svelte';
import LiteActionPalette from './LiteActionPalette.svelte';
import LiteI18nLanguagePackEditor from './LiteI18nLanguagePackEditor.svelte';

afterEach(() => cleanup());

describe('@svadmin/lite wave 30 fallback parity coverage', () => {
  it('renders LiteItemList with custom class and rows', () => {
    const view = render(LiteItemList, {
      props: {
        title: 'Tasks',
        items: [{ id: '1', title: 'Audit', meta: 'Open' }],
        class: 'custom-lite-list',
      },
    });
    expect(view.container.querySelector('.custom-lite-list')).toBeTruthy();
    expect(view.container.textContent).toContain('Audit');
  });

  it('renders LitePrintableReportLayout and LiteConversionFunnel', () => {
    const rpt = render(LitePrintableReportLayout, {
      props: { title: 'Monthly Settlement', documentNo: 'INV-90', rows: [{ label: 'Total', value: '$500' }] },
    });
    expect(rpt.container.textContent).toContain('Monthly Settlement');
    expect(rpt.container.textContent).toContain('INV-90');

    const funnel = render(LiteConversionFunnel, {
      props: { stages: [{ name: 'Visit', value: 100 }, { name: 'Pay', value: 40 }] },
    });
    expect(funnel.container.textContent).toContain('Visit');
    expect(funnel.container.textContent).toContain('40%');
  });

  it('renders LiteSankeyChart, LiteSchemaVisualModeler, and LiteMicroAppBridge', () => {
    const sankey = render(LiteSankeyChart, {
      props: { links: [{ source: 'Web', target: 'API', value: 120 }] },
    });
    expect(sankey.container.textContent).toContain('Web');
    expect(sankey.container.textContent).toContain('120');

    const schema = render(LiteSchemaVisualModeler, {
      props: { fields: [{ key: 'email', type: 'string', required: true }] },
    });
    expect(schema.container.textContent).toContain('email');
    expect(schema.container.textContent).toContain('Yes');

    const bridge = render(LiteMicroAppBridge, {
      props: { appId: 'billing-ui', url: 'https://billing.local' },
    });
    expect(bridge.container.textContent).toContain('billing-ui');
    expect(bridge.container.querySelector('a[href="https://billing.local"]')).toBeTruthy();
  });

  it('renders LiteRuleExpressionBuilder, LiteClusterTopologyGraph, and LiteSnapshotTimelineReplay', () => {
    const rule = render(LiteRuleExpressionBuilder, {
      props: { logic: 'OR', rules: [{ field: 'role', operator: 'eq', value: 'admin' }] },
    });
    expect(rule.container.textContent).toContain('Operator: OR');
    expect(rule.container.textContent).toContain('admin');

    const cluster = render(LiteClusterTopologyGraph, {
      props: { nodes: [{ id: 'api-1', role: 'gateway', status: 'healthy' }] },
    });
    expect(cluster.container.textContent).toContain('api-1');
    expect(cluster.container.textContent).toContain('healthy');

    const timeline = render(LiteSnapshotTimelineReplay, {
      props: { snapshots: [{ version: 'v12', timestamp: '2026-12-06', summary: 'Updated CORS' }] },
    });
    expect(timeline.container.textContent).toContain('v12');
    expect(timeline.container.textContent).toContain('Updated CORS');
  });

  it('renders LiteActionPalette and LiteI18nLanguagePackEditor', () => {
    const palette = render(LiteActionPalette, {
      props: { actions: [{ id: 'create', label: 'Create Order', shortcut: 'C', href: '/orders/create' }] },
    });
    expect(palette.container.textContent).toContain('Create Order');
    expect(palette.container.querySelector('a[href="/orders/create"]')).toBeTruthy();

    const pack = render(LiteI18nLanguagePackEditor, {
      props: { locale: 'he-IL', entries: [{ key: 'common.save', source: 'Save', translation: 'שמור' }] },
    });
    expect(pack.container.textContent).toContain('he-IL');
    expect(pack.container.textContent).toContain('common.save');
  });
});
