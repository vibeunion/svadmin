import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, within } from '@testing-library/svelte';
import { createRawSnippet, tick } from 'svelte';
import { renderWithI18n as render } from '../test/fixtures/render-with-i18n';
import ConfigProvider from './components/ConfigProvider.svelte';
import { Button } from './components/ui/button/index.js';
import RichSelect from './components/RichSelect.svelte';
import VirtualTable from './components/VirtualTable.svelte';
import { exportFullComponentTokensDTCG } from './theme-token-export.js';
import { COMPONENT_TOKEN_REGISTRY } from './component-tokens.js';
import {
  mergeSemanticClassNamesConfig,
  mergeSemanticStylesConfig,
  resolveSemanticAnatomy,
} from './semantic-anatomy.js';
import {
  computeVirtualColumns,
  computeVirtualRange,
  formatGridRangeAsTsv,
  moveGridCellFocus,
} from './virtual-window.js';

function textSnippet(text: string) {
  return createRawSnippet(() => ({
    render: () => `<span>${text}</span>`,
  }));
}

describe('UI Ecosystem Gap Closure V2 (Semantic Anatomy, 2D VirtualTable, Async Picker, Component Tokens)', () => {
  afterEach(() => {
    cleanup();
  });

  it('resolves static and functional semantic classNames and styles with nested ConfigProvider merging', () => {
    const parentClasses = {
      Button: { root: 'global-btn-root', icon: 'global-btn-icon' },
    } as const;
    const childClasses = {
      Button: ({ props }: { readonly props: Readonly<Record<string, unknown>> }) => ({
        root: props['variant'] === 'destructive' ? 'child-danger-btn' : 'child-normal-btn',
      }),
    };
    const mergedClasses = mergeSemanticClassNamesConfig(parentClasses, childClasses);

    const parentStyles = {
      Button: { root: '--btn-track: 1' },
    } as const;
    const childStyles = {
      Button: { root: 'letter-spacing: 0.04em;' },
    } as const;
    const mergedStyles = mergeSemanticStylesConfig(parentStyles, childStyles);

    const resolved = resolveSemanticAnatomy({
      component: 'Button',
      props: { variant: 'destructive' },
      baseClasses: { root: 'base-btn' },
      configClassNames: mergedClasses,
      configStyles: mergedStyles,
      classNames: ({ props }) => ({
        root: props['variant'] === 'destructive' ? 'local-danger-override' : undefined,
      }),
      styles: { root: 'font-weight: 600' },
    });

    expect(resolved.classes.root).toContain('base-btn');
    expect(resolved.classes.root).toContain('global-btn-root');
    expect(resolved.classes.root).toContain('child-danger-btn');
    expect(resolved.classes.root).toContain('local-danger-override');
    expect(resolved.classes.icon).toBe('global-btn-icon');
    expect(resolved.styles.root).toBe('--btn-track: 1; letter-spacing: 0.04em; font-weight: 600;');
  });

  it('applies functional classNames and styles on Button and restriction wrapper', () => {
    const view = render(Button, {
      status: 'danger',
      disabledReason: 'Requires manager approval',
      disabledReasonDisplay: 'inline',
      classNames: ({ props }) => ({
        root: props['variant'] === 'destructive' ? 'semantic-danger-root' : 'semantic-default-root',
        restriction: 'semantic-restriction-box',
      }),
      styles: {
        root: 'border-width: 2px',
        restriction: 'padding: 4px',
      },
      children: textSnippet('Delete Order'),
    });

    const btn = view.container.querySelector<HTMLButtonElement>('[data-slot="button"]');
    const restriction = view.container.querySelector<HTMLElement>('[data-slot="button-restriction"]');
    expect(btn?.className).toContain('semantic-danger-root');
    expect(btn?.getAttribute('style')).toContain('border-width: 2px');
    expect(restriction?.className).toContain('semantic-restriction-box');
    expect(restriction?.getAttribute('style')).toContain('padding: 4px');
  });

  it('wires ConfigProvider semanticClassNames and semanticStyles down to RichSelect and triggers onLoadMore on scroll threshold', async () => {
    const onLoadMore = vi.fn();
    const options = Array.from({ length: 12 }, (_, idx) => ({
      label: `Option ${idx + 1}`,
      value: `opt-${idx + 1}`,
    }));

    const view = render(RichSelect, {
      options,
      multiple: true,
      value: ['opt-1'],
      defaultOpen: true,
      hasMore: true,
      loadMoreThreshold: 40,
      onLoadMore,
      classNames: {
        root: 'custom-select-root',
        trigger: 'custom-select-trigger',
        listbox: 'custom-select-listbox',
        option: 'custom-select-option',
        tag: 'custom-select-tag',
      },
      styles: {
        trigger: 'min-height: 38px',
      },
    });
    await tick();

    const root = view.container.querySelector<HTMLElement>('[data-svadmin-component="RichSelect"]');
    const trigger = view.container.querySelector<HTMLElement>('.svadmin-rich-select__trigger');
    const tag = view.container.querySelector<HTMLElement>('.svadmin-rich-select__tag');
    expect(root?.className).toContain('custom-select-root');
    expect(trigger?.className).toContain('custom-select-trigger');
    expect(trigger?.getAttribute('style')).toContain('min-height: 38px');
    expect(tag?.className).toContain('custom-select-tag');

    const listbox = document.querySelector<HTMLElement>('[role="listbox"].custom-select-listbox');
    expect(listbox).not.toBeNull();
    if (listbox) {
      Object.defineProperty(listbox, 'scrollHeight', { value: 400, configurable: true });
      Object.defineProperty(listbox, 'clientHeight', { value: 200, configurable: true });
      Object.defineProperty(listbox, 'scrollTop', { value: 175, configurable: true });
      await fireEvent.scroll(listbox);
      expect(onLoadMore).toHaveBeenCalledTimes(1);
    }
  });

  it('supports 2D row + horizontal column virtualization, dynamic row heights, and keyboard cell range TSV copy in VirtualTable', async () => {
    // 1. Headless 2D virtual window & dynamic height binary search verification
    const varRange = computeVirtualRange({
      count: 1000,
      scrollOffset: 300,
      viewportSize: 120,
      defaultItemSize: 30,
      overscan: 1,
      getItemSize: (idx) => (idx % 2 === 0 ? 30 : 60),
    });
    expect(varRange.totalSize).toBe(45000);
    expect(varRange.items.length).toBeGreaterThan(0);
    expect(varRange.items.length).toBeLessThan(10);

    const wideColumns = [
      { key: 'id', label: 'ID', width: '80px', fixed: 'left' as const },
      ...Array.from({ length: 60 }, (_, idx) => ({
        key: `metric_${idx}`,
        label: `Metric ${idx}`,
        width: '120px',
      })),
      { key: 'actions', label: 'Actions', width: '100px', fixed: 'right' as const },
    ];
    const colWin = computeVirtualColumns({
      columns: wideColumns,
      getColumnWidthPx: (col) => Number.parseInt(col.width ?? '120', 10),
      scrollLeft: 1200,
      viewportWidth: 600,
      enabled: true,
      overscan: 1,
    });
    expect(colWin.pinnedLeft.map((c) => c.key)).toEqual(['id']);
    expect(colWin.pinnedRight.map((c) => c.key)).toEqual(['actions']);
    expect(colWin.visibleCenter.length).toBeLessThan(10);
    expect(colWin.leftSpacerPx).toBeGreaterThan(0);
    expect(colWin.rightSpacerPx).toBeGreaterThan(0);

    // 2. Rendered VirtualTable with 62 columns, dynamic rowHeight, cellNavigation & Ctrl+C TSV copy
    const rows = Array.from({ length: 200 }, (_, r) => {
      const rec: Record<string, unknown> = { id: `row-${r}`, actions: 'View' };
      for (let c = 0; c < 60; c += 1) {
        rec[`metric_${c}`] = `R${r}C${c}`;
      }
      return rec;
    });
    const onCellCopy = vi.fn();

    const view = render(VirtualTable, {
      items: rows,
      columns: wideColumns,
      height: 180,
      overscan: 1,
      rowHeight: (_item, index) => (index % 2 === 0 ? 36 : 54),
      columnVirtualization: true,
      columnOverscan: 1,
      cellNavigation: true,
      onCellCopy,
      classNames: {
        root: 'vt-semantic-root',
        headerCell: 'vt-semantic-hcell',
        cell: 'vt-semantic-cell',
      },
    });

    const table = view.getByRole('table');
    expect(table.className).toContain('vt-semantic-root');
    expect(table.getAttribute('aria-colcount')).toBe('62');
    // Only pinned + visible center columns are mounted in DOM instead of all 62!
    const renderedHeaders = view.getAllByRole('columnheader');
    expect(renderedHeaders.length).toBeLessThan(20);
    expect(view.container.querySelector('[data-virtual-col="id"]')).not.toBeNull();
    expect(view.container.querySelector('[data-virtual-col="actions"]')).not.toBeNull();

    const viewport = view.getByTestId('virtual-table-viewport');
    const renderedRows = within(viewport).getAllByRole('row');
    expect(renderedRows[0]?.style.height).toBe('36px');
    expect(renderedRows[1]?.style.height).toBe('54px');

    // Select anchor at (0, 1) -> Shift+ArrowDown -> Shift+ArrowRight -> Ctrl+C
    const firstRow = renderedRows[0];
    expect(firstRow).toBeDefined();
    const firstMetricCell = firstRow ? within(firstRow).getByText('R0C0').closest('[role="cell"]') : null;
    expect(firstMetricCell).not.toBeNull();
    if (firstMetricCell) {
      await fireEvent.click(firstMetricCell);
    }
    await fireEvent.keyDown(viewport, { key: 'ArrowDown', shiftKey: true });
    await fireEvent.keyDown(viewport, { key: 'ArrowRight', shiftKey: true });
    await fireEvent.keyDown(viewport, { key: 'c', ctrlKey: true });

    expect(onCellCopy).toHaveBeenCalledTimes(1);
    const [tsv] = onCellCopy.mock.calls[0] as [string];
    expect(tsv).toBe('R0C0\tR0C1\nR1C0\tR1C1');

    // Pure helpers sanity check
    expect(moveGridCellFocus({ rowIndex: 0, colIndex: 0 }, 'End', 10, 5)).toEqual({ rowIndex: 0, colIndex: 4 });
    expect(
      formatGridRangeAsTsv(rows, ['id', 'metric_0'], {
        anchor: { rowIndex: 0, colIndex: 0 },
        focus: { rowIndex: 1, colIndex: 1 },
      }),
    ).toBe('row-0\tR0C0\nrow-1\tR1C0');
  });

  it('exports expanded Pro, Surface, and Enterprise component token groups in W3C DTCG format', () => {
    const groups = new Set(COMPONENT_TOKEN_REGISTRY.map((s) => s.component));
    for (const expectedGroup of [
      'ProTable',
      'ProForm',
      'ProCard',
      'PageContainer',
      'ApprovalCenter',
      'KanbanBoard',
      'GanttChart',
      'PivotTable',
      'Surface',
      'Splitter',
      'Tour',
      'Watermark',
    ] as const) {
      expect(groups.has(expectedGroup)).toBe(true);
    }

    const dtcgJson = exportFullComponentTokensDTCG({
      customBrandColor: '#165DFF',
      borderRadiusPx: 6,
      fontSizePx: 14,
      densityPreset: 'default',
      fontFamilyPreset: 'sans',
      componentRegistryOverrides: {
        ProTable: { toolbarBg: '#ffffff' },
        Surface: { widgetRadius: '8px' },
      },
    });
    const parsed = JSON.parse(dtcgJson) as Record<string, unknown>;
    const componentsSection = parsed['componentRegistry'] as Record<string, Record<string, { $value: string }>>;
    expect(componentsSection['ProTable']?.['toolbarBg']?.$value).toBe('#ffffff');
    expect(componentsSection['Surface']?.['widgetRadius']?.$value).toBe('8px');
    expect(componentsSection['KanbanBoard']?.['laneWidth']?.$value).toBe('18rem');

    // ConfigProvider also scopes new Pro/Surface component token overrides onto inline CSS variables
    const providerView = render(ConfigProvider, {
      themeConfig: {
        components: {
          ProTable: { toolbarBg: 'var(--card)' },
          Surface: { widgetRadius: '10px' },
        },
      },
      children: textSnippet('Tokens'),
    });
    const scope = providerView.container.querySelector<HTMLElement>('.svadmin-config-provider');
    expect(scope?.style.getPropertyValue('--svadmin-pro-table-toolbar-bg').trim()).toBe('var(--card)');
    expect(scope?.style.getPropertyValue('--svadmin-surface-widget-radius').trim()).toBe('10px');
  });
});
