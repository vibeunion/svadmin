import { cleanup, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import LiteExcelImportWizard from './LiteExcelImportWizard.svelte';
import LiteFeatureFlagStudio from './LiteFeatureFlagStudio.svelte';
import LitePivotDrilldown from './LitePivotDrilldown.svelte';
import LiteRealtimeMonitorView from './LiteRealtimeMonitorView.svelte';
import LiteWorkflowDesigner from './LiteWorkflowDesigner.svelte';

afterEach(() => cleanup());

describe('Lite final sweep semantics', () => {
  it('renders feature flags with rollout percentages', () => {
    const view = render(LiteFeatureFlagStudio, {
      flags: [{ key: 'f1', name: 'New checkout', enabled: true, rolloutPercentage: 25 }],
    });
    expect(view.getByRole('cell', { name: 'New checkout' })).toBeTruthy();
    expect(view.getByRole('cell', { name: '25%' })).toBeTruthy();
  });

  it('renders monitor metrics and log rows', () => {
    const view = render(LiteRealtimeMonitorView, {
      liveStatus: 'live',
      metrics: [{ label: 'Bitrate', value: '4.2 Mbps', status: 'normal' }],
      logs: [{ id: 'l1', time: '10:00', level: 'info', message: 'stream started' }],
    });
    expect(view.getByRole('cell', { name: 'Bitrate' })).toBeTruthy();
    expect(view.getByRole('cell', { name: 'stream started' })).toBeTruthy();
  });

  it('renders workflow designer nodes in order and as a table', () => {
    const view = render(LiteWorkflowDesigner, {
      nodes: [{ id: 'n1', name: 'Manager review', type: 'approval', approver: 'Ada' }],
    });
    expect(view.getByRole('listitem')).toBeTruthy();
    expect(view.getByRole('cell', { name: 'Manager review' })).toBeTruthy();
  });

  it('renders pivot drilldown filters and records', () => {
    const view = render(LitePivotDrilldown, {
      filters: [{ dimension: 'region', value: 'east' }],
      columns: [{ key: 'id', label: 'ID' }],
      records: [{ id: 'r1' }],
    });
    expect(view.getByText('region=east')).toBeTruthy();
    expect(view.getByRole('cell', { name: 'r1' })).toBeTruthy();
  });

  it('renders excel import fields as a multipart upload form', () => {
    const view = render(LiteExcelImportWizard, {
      fields: [{ name: 'email', label: 'Email', required: true }],
      templateUrl: '/template.xlsx',
    });
    expect(view.container.querySelector('form')?.getAttribute('enctype')).toBe('multipart/form-data');
    expect(view.getByRole('link', { name: 'Download template' })).toBeTruthy();
  });
});