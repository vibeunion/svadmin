import { cleanup, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import LiteApprovalTimeline from './LiteApprovalTimeline.svelte';
import LiteMediaGallery from './LiteMediaGallery.svelte';
import LiteNumberRoll from './LiteNumberRoll.svelte';
import LitePricingTable from './LitePricingTable.svelte';
import LiteQuotaProgressBar from './LiteQuotaProgressBar.svelte';
import LiteServerStatusGrid from './LiteServerStatusGrid.svelte';
import LiteWidgetContainer from './LiteWidgetContainer.svelte';

afterEach(() => cleanup());

describe('Lite enterprise panel data rendering', () => {
  it('renders approval steps as table rows', () => {
    const view = render(LiteApprovalTimeline, {
      title: 'Approval',
      steps: [{ id: 's1', title: 'Review', approverName: 'Ada', status: 'approved' }],
    });
    expect(view.getByRole('cell', { name: 'Review' })).toBeTruthy();
    expect(view.getByRole('cell', { name: 'Ada' })).toBeTruthy();
  });

  it('renders pricing plans with the selected cycle', () => {
    const view = render(LitePricingTable, {
      title: 'Plans',
      plans: [{ key: 'pro', title: 'Pro', monthlyPrice: 10, yearlyPrice: 100 }],
    });
    expect(view.getByRole('cell', { name: 'Pro' })).toBeTruthy();
    expect(view.getByRole('region', { name: 'Plans' }).getAttribute('data-cycle')).toBe('monthly');
  });

  it('renders server nodes with latency and utilization', () => {
    const view = render(LiteServerStatusGrid, {
      title: 'Nodes',
      nodes: [{ id: 'n1', name: 'api-1', region: 'cn', status: 'healthy', latencyMs: 12, cpuPercent: 20, memoryPercent: 30 }],
    });
    expect(view.getByRole('cell', { name: 'api-1' })).toBeTruthy();
    expect(view.getByRole('cell', { name: '12 ms' })).toBeTruthy();
  });

  it('renders quota usage with progressbar semantics', () => {
    const view = render(LiteQuotaProgressBar, { label: 'API', used: 50, total: 100, unit: 'req' });
    expect(view.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('50');
    expect(view.getByRole('region', { name: 'API' }).getAttribute('data-state')).toBe('normal');
  });

  it('formats numbers with separators and suffixes', () => {
    const view = render(LiteNumberRoll, { title: 'Revenue', value: 1234567.5, decimals: 1, suffix: ' USD' });
    expect(view.getByText('1,234,567.5 USD')).toBeTruthy();
    expect(view.getByRole('region', { name: 'Revenue' }).getAttribute('data-kind')).toBe('number-roll');
  });

  it('renders media gallery items with links', () => {
    const view = render(LiteMediaGallery, {
      title: 'Assets',
      items: [{ id: 'm1', src: '/a.png', title: 'Hero' }],
    });
    expect(view.getByRole('link', { name: 'Hero' })).toBeTruthy();
    expect(view.getByRole('img', { name: 'Hero' })).toBeTruthy();
  });

  it('renders widget container loading and error states', () => {
    const loading = render(LiteWidgetContainer, { title: 'Widget', loading: true });
    expect(loading.getByRole('status').textContent).toContain('Loading');
    cleanup();
    const failed = render(LiteWidgetContainer, { title: 'Widget', error: 'boom' });
    expect(failed.getByText('boom')).toBeTruthy();
  });
});