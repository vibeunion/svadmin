import { render } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import LiteI18nStudio from './LiteI18nStudio.svelte';
import LitePivotDrilldown from './LitePivotDrilldown.svelte';
import LiteRealtimeMonitorView from './LiteRealtimeMonitorView.svelte';
import LiteTrafficTopologyInspector from './LiteTrafficTopologyInspector.svelte';
import LiteWorkflowDesigner from './LiteWorkflowDesigner.svelte';
import LiteExcelImportWizard from './LiteExcelImportWizard.svelte';

describe('Lite final sweep part 2', () => {
  it('LiteI18nStudio renders the i18n-studio snapshot surface', () => {
    const view = render(LiteI18nStudio, {});
    const node = view.container.querySelector('[data-kind="i18n-studio"]');
    expect(node).toBeTruthy();
    expect(node?.getAttribute('data-kind')).toBe('i18n-studio');
  });

  it('LitePivotDrilldown renders the pivot-drilldown snapshot surface', () => {
    const view = render(LitePivotDrilldown, {});
    const node = view.container.querySelector('[data-kind="pivot-drilldown"]');
    expect(node).toBeTruthy();
    expect(node?.getAttribute('data-kind')).toBe('pivot-drilldown');
  });

  it('LiteRealtimeMonitorView renders the realtime-monitor snapshot surface', () => {
    const view = render(LiteRealtimeMonitorView, {});
    const node = view.container.querySelector('[data-kind="realtime-monitor"]');
    expect(node).toBeTruthy();
    expect(node?.getAttribute('data-kind')).toBe('realtime-monitor');
  });

  it('LiteTrafficTopologyInspector renders the traffic-topology snapshot surface', () => {
    const view = render(LiteTrafficTopologyInspector, {});
    const node = view.container.querySelector('[data-kind="traffic-topology"]');
    expect(node).toBeTruthy();
    expect(node?.getAttribute('data-kind')).toBe('traffic-topology');
  });

  it('LiteWorkflowDesigner renders the workflow-designer snapshot surface', () => {
    const view = render(LiteWorkflowDesigner, {});
    const node = view.container.querySelector('[data-kind="workflow-designer"]');
    expect(node).toBeTruthy();
    expect(node?.getAttribute('data-kind')).toBe('workflow-designer');
  });

  it('LiteExcelImportWizard renders the excel-import-wizard snapshot surface', () => {
    const view = render(LiteExcelImportWizard, {});
    const node = view.container.querySelector('[data-kind="excel-import-wizard"]');
    expect(node).toBeTruthy();
    expect(node?.getAttribute('data-kind')).toBe('excel-import-wizard');
  });
});
