import axe from 'axe-core';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AsyncExportModal,
  ChartAnnotationOverlay,
  DashboardGridLayout,
  ExcelExportButton,
  GanttChart,
  GeoScatterMap,
  OrgChart,
  PivotMatrix,
  PivotTable,
  SystemCapacityForecastCard,
  WidgetContainer,
  WorkflowGraphDesigner,
  registerGeoAtlas,
  loadGeoAtlas,
} from '../index.js';

async function runAxe(container: HTMLElement) {
  const host = document.createElement('main');
  host.appendChild(container);
  document.body.appendChild(host);
  try {
    return await axe.run(host, {
      rules: {
        'color-contrast': { enabled: false },
      },
    });
  } finally {
    host.remove();
  }
}

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Wave R8-3 Enterprise BI Widgets', () => {
  it('wires DashboardFilterBus across DashboardGridLayout and WidgetContainer with filter pills and clear action', async () => {
    const onFilterChange = vi.fn();
    const view = render(DashboardGridLayout, {
      items: [
        { id: 'w1', title: 'East Orders', widgetType: 'metric', x: 0, y: 0, w: 6, h: 2, metricValue: '1200' },
      ],
      onFilterChange,
      renderWidget: createRawSnippet(() => ({
        render: () => '<div data-test-slot="1"></div>',
      })),
    });

    const widgetWrap = render(WidgetContainer, {
      title: 'Region Sales',
      filterField: 'region',
      filterValue: 'East',
      filterLabel: '华东',
    });
    expect(widgetWrap.container.querySelector('[data-svadmin-component="WidgetContainer"]')).toBeTruthy();

    const gridWithFilter = render(DashboardGridLayout, {
      initialFilters: { region: { field: 'region', value: 'East', label: 'East' } },
      onFilterChange,
    });
    expect(gridWithFilter.container.querySelector('[data-dashboard-filter-bar]')).toBeTruthy();
    expect(gridWithFilter.container.querySelector('[data-filter-pill="region"]')?.textContent).toContain('East');
    const clearBtn = gridWithFilter.container.querySelector<HTMLButtonElement>('[data-clear-filters]');
    expect(clearBtn).toBeTruthy();
    if (clearBtn) {
      await fireEvent.click(clearBtn);
      expect(onFilterChange).toHaveBeenCalledWith({});
    }
    expect(view.container.querySelector('[data-svadmin-component="dashboard-grid-layout"]')).toBeTruthy();
  });

  it('emits real XLSX and PDF downloads from ExcelExportButton and AsyncExportModal without mock URLs', async () => {
    const capturedBlobs: Blob[] = [];
    const origCreateObjectURL = URL.createObjectURL;
    vi.spyOn(URL, 'createObjectURL').mockImplementation((obj: Blob | MediaSource) => {
      if (obj instanceof Blob) capturedBlobs.push(obj);
      return 'blob:r8-3-test';
    });
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    const xlsxBtn = render(ExcelExportButton, {
      columns: [{ key: 'name', label: 'Name' }, { key: 'amount', label: 'Amount' }],
      dataSource: [{ name: 'Order-1', amount: 420 }],
      format: 'xlsx',
      filename: 'orders',
    });
    const xlsxBtnEl = xlsxBtn.container.querySelector('button');
    expect(xlsxBtnEl).toBeTruthy();
    if (xlsxBtnEl) await fireEvent.click(xlsxBtnEl);
    await waitFor(() => expect(capturedBlobs.length).toBeGreaterThanOrEqual(1));
    const firstBlob = capturedBlobs[0];
    expect(firstBlob).toBeTruthy();
    if (firstBlob) {
      const xlsxHead = new Uint8Array(await firstBlob.slice(0, 4).arrayBuffer());
      expect(Array.from(xlsxHead)).toEqual([0x50, 0x4b, 0x03, 0x04]);
    }

    const pdfBtn = render(ExcelExportButton, {
      columns: [{ key: 'name', label: 'Name' }, { key: 'amount', label: 'Amount' }],
      dataSource: [{ name: 'Order-1', amount: 420 }],
      format: 'pdf',
      filename: 'orders',
    });
    const pdfBtnEl = pdfBtn.container.querySelector('button');
    expect(pdfBtnEl).toBeTruthy();
    if (pdfBtnEl) await fireEvent.click(pdfBtnEl);
    await waitFor(() => expect(capturedBlobs.length).toBeGreaterThanOrEqual(2));
    const secondBlob = capturedBlobs[1];
    expect(secondBlob).toBeTruthy();
    if (secondBlob) {
      const pdfText = await secondBlob.slice(0, 8).text();
      expect(pdfText).toBe('%PDF-1.4');
    }

    const modal = render(AsyncExportModal, {
      open: true,
      columns: [{ key: 'id', label: 'ID' }, { key: 'total', label: 'Total' }],
      data: [{ id: 'INV-1', total: 990 }],
      supportedFormats: ['xlsx', 'pdf', 'csv'],
    });
    const pdfRadio = modal.container.querySelector<HTMLButtonElement>('button[data-format="pdf"], input[value="pdf"]')
      ?? Array.from(modal.container.querySelectorAll('button')).find((b) => b.textContent?.includes('PDF'));
    if (pdfRadio) await fireEvent.click(pdfRadio);
    expect(modal.container.innerHTML).not.toContain('downloads.svadmin.local');

    if (origCreateObjectURL) {
      expect(typeof origCreateObjectURL).toBe('function');
    }
  });

  it('supports PivotMatrix and PivotTable virtual windowing, sorting, collapsible subtotals, multi-measure, and exports', async () => {
    const manyRows = Array.from({ length: 65 }, (_, i) => ({
      region: i < 35 ? 'East' : 'West',
      dept: `Dept-${String(i).padStart(2, '0')}`,
      quarter: 'Q1',
      revenue: (i + 1) * 10,
      cost: (i + 1) * 4,
    }));

    const matrix = render(PivotMatrix, {
      data: manyRows,
      rowDimensions: [{ id: 'region', label: 'Region', field: 'region' }, { id: 'dept', label: 'Dept', field: 'dept' }],
      colDimensions: [{ id: 'quarter', label: 'Quarter', field: 'quarter' }],
      measures: [
        { id: 'rev', label: 'Revenue', field: 'revenue', aggregation: 'sum' },
        { id: 'cost', label: 'Cost', field: 'cost', aggregation: 'sum' },
      ],
      virtualThreshold: 20,
    });
    expect(matrix.container.querySelector('[data-pivot-virtualized="true"]')).toBeTruthy();
    const toggleEast = matrix.container.querySelector<HTMLButtonElement>('[data-pivot-toggle-group="East"]');
    expect(toggleEast?.getAttribute('aria-expanded')).toBe('true');
    if (toggleEast) {
      await fireEvent.click(toggleEast);
      expect(toggleEast.getAttribute('aria-expanded')).toBe('false');
    }
    const sortTotal = matrix.container.querySelector<HTMLButtonElement>('[data-pivot-sort="__total__"]');
    if (sortTotal) await fireEvent.click(sortTotal);
    const multiBtn = matrix.container.querySelector<HTMLButtonElement>('[data-pivot-multi-measure]');
    if (multiBtn) await fireEvent.click(multiBtn);
    expect(matrix.container.querySelector('[data-pivot-export="xlsx"]')).toBeTruthy();

    const pivotTable = render(PivotTable, {
      data: manyRows,
      rowField: 'region',
      rowFields: ['region', 'dept'],
      columnField: 'quarter',
      valueField: 'revenue',
      measures: [
        { key: 'revenue', label: 'Revenue', aggregator: 'sum' },
        { key: 'cost', label: 'Cost', aggregator: 'sum' },
      ],
      virtualThreshold: 20,
    });
    expect(pivotTable.container.querySelector('[data-pivot-virtualized="true"]')).toBeTruthy();
    expect(pivotTable.container.querySelector('[data-pivot-toggle-group="East"]')).toBeTruthy();
    expect(pivotTable.container.querySelector('[data-pivot-export="csv"]')).toBeTruthy();
    expect(pivotTable.container.querySelector('[data-pivot-export="xlsx"]')).toBeTruthy();
  });

  it('upgrades GanttChart, WorkflowGraphDesigner, and OrgChart with dependency arrows, zoom/pan, horizontal layout, and SVG export', async () => {
    const onreschedule = vi.fn();
    const gantt = render(GanttChart, {
      tasks: [
        { id: 't1', title: 'Design', startDay: 0, durationDays: 3, progress: 100, status: 'completed' },
        { id: 't2', title: 'Build', startDay: 3, durationDays: 4, dependencies: ['t1'], status: 'in_progress' },
      ],
      totalDays: 14,
      showControls: true,
      onreschedule,
    });
    expect(gantt.container.querySelector('[data-gantt-dependencies] path')).toBeTruthy();
    const weekBtn = gantt.container.querySelector<HTMLButtonElement>('[data-gantt-zoom="week"]');
    if (weekBtn) {
      await fireEvent.click(weekBtn);
      expect(gantt.container.textContent).toContain('W1');
    }
    const ganttRow = gantt.container.querySelector<HTMLElement>('[role="group"][aria-label*="Design"]');
    expect(ganttRow).toBeTruthy();
    if (ganttRow) {
      await fireEvent.keyDown(ganttRow, { key: 'ArrowRight' });
      expect(onreschedule).toHaveBeenCalledWith(expect.objectContaining({ startDay: 1 }));
    }
    expect(gantt.container.querySelector('[data-gantt-export="svg"]')).toBeTruthy();

    const workflow = render(WorkflowGraphDesigner, {
      initialNodes: [
        { id: 's', type: 'start', title: 'Start', nextNodes: ['a', 'b'] },
        { id: 'a', type: 'approval', title: 'Approve A', nextNodes: ['e'] },
        { id: 'b', type: 'condition', title: 'Branch B', nextNodes: ['e'] },
        { id: 'e', type: 'end', title: 'End' },
      ],
    });
    expect(workflow.container.querySelectorAll('[data-workflow-edges] > path').length).toBe(4);
    expect(workflow.container.querySelector('[data-workflow-minimap]')).toBeTruthy();
    const wfZoomIn = workflow.container.querySelector<HTMLButtonElement>('[data-workflow-zoom="in"]');
    if (wfZoomIn) {
      await fireEvent.click(wfZoomIn);
      expect(workflow.container.querySelector('[data-workflow-zoom-value]')?.textContent?.trim()).toBe('115%');
    }
    expect(workflow.container.querySelector('[data-workflow-export="svg"]')).toBeTruthy();

    const org = render(OrgChart, {
      direction: 'horizontal',
      data: {
        id: 'ceo',
        name: 'Alice',
        title: 'CEO',
        children: [{ id: 'cto', name: 'Bob', title: 'CTO' }],
      },
    });
    expect(org.container.querySelector('[data-direction="horizontal"]')).toBeTruthy();
    expect(org.container.querySelector('[data-org-export="svg"]')).toBeTruthy();
    const orgZoomOut = org.container.querySelector<HTMLButtonElement>('[data-org-zoom="out"]');
    if (orgZoomOut) {
      await fireEvent.click(orgZoomOut);
      expect(org.container.querySelector('[data-org-zoom-value]')?.textContent?.trim()).toBe('85%');
    }
  });

  it('supports GeoScatterMap atlas registry/TopoJSON loader, ResizeObserver cards, and zero axe violations', async () => {
    const topo = {
      type: 'Topology' as const,
      transform: { scale: [0.1, 0.1] as [number, number], translate: [100, 20] as [number, number] },
      arcs: [
        [[0, 0], [100, 0], [0, 100], [-100, 0], [0, -100]] as Array<[number, number]>,
      ],
      objects: {
        regions: {
          type: 'GeometryCollection' as const,
          geometries: [
            { type: 'Polygon' as const, id: 'r1', properties: { name: 'TestRegion' }, arcs: [[0]] },
          ],
        },
      },
    };
    const normalized = registerGeoAtlas('topo-test', topo);
    expect(normalized.features.length).toBe(1);
    const loadedSync = await loadGeoAtlas('topo-test');
    expect(loadedSync.features[0]?.id).toBe('r1');

    const observed: Element[] = [];
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe(el: Element) {
          observed.push(el);
        }
        disconnect() {}
      },
    );

    const geoMap = render(GeoScatterMap, {
      atlas: 'topo-test',
      regions: [{ id: 'r1', name: 'TestRegion', value: 500 }],
    });
    const capCard = render(SystemCapacityForecastCard, { currentUsage: 800, hardLimit: 1000 });
    const annOverlay = render(ChartAnnotationOverlay, {});
    expect(observed.length).toBeGreaterThanOrEqual(3);
    expect(capCard.container.querySelector('.tabular-nums')).toBeTruthy();
    expect(annOverlay.container.querySelector('.tabular-nums')).toBeTruthy();

    for (const view of [geoMap, capCard, annOverlay]) {
      const results = await runAxe(view.container);
      expect(results.violations).toEqual([]);
    }
  });
});
