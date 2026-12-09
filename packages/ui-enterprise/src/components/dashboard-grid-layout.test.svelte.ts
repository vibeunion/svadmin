import { describe, expect, it, vi } from 'vitest';
import { fireEvent } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { renderWithI18n } from '../../../ui/test/fixtures/render-with-i18n';
import DashboardGridLayout, { type DashboardGridItem } from './DashboardGridLayout.svelte';

describe('DashboardGridLayout component suite', () => {
  it('renders grid widgets and localized EN/ZH labels', async () => {
    const { getByText, container, unmount } = renderWithI18n(DashboardGridLayout, {
      title: 'Monitoring Command Center',
    }, 'en');

    expect(getByText('Monitoring Command Center')).toBeTruthy();
    expect(getByText('Quarterly Revenue (GMV)')).toBeTruthy();
    expect(getByText('Edit Layout')).toBeTruthy();
    expect(container.querySelector('[data-svadmin-component="dashboard-grid-layout"]')).toBeTruthy();
    unmount();

    const zhView = renderWithI18n(DashboardGridLayout, {}, 'zh-CN');
    expect(zhView.getByText('智能动态业务大屏 (Dashboard Grid)')).toBeTruthy();
    expect(zhView.getByText('本季度核心营收 (GMV)')).toBeTruthy();
    expect(zhView.getByText('编辑布局')).toBeTruthy();
  });

  it('toggles editable mode, adds a widget, and resizes width and height (+1/-1)', async () => {
    const onAdd = vi.fn();
    const onLayoutChange = vi.fn();
    const { getByText, container } = renderWithI18n(DashboardGridLayout, {
      onAddWidget: onAdd,
      onLayoutChange,
    }, 'en');

    await fireEvent.click(getByText('Edit Layout'));
    expect(getByText('Done')).toBeTruthy();

    await fireEvent.click(getByText('Add Card'));
    expect(onAdd).toHaveBeenCalledWith('kpi');

    const firstCard = container.querySelector('[data-grid-item="wgt-kpi-rev"]');
    expect(firstCard?.getAttribute('data-grid-h')).toBe('2');

    const incH = firstCard?.querySelector('button[data-resize-h="up"]');
    expect(incH).toBeTruthy();
    if (incH) await fireEvent.click(incH);
    expect(firstCard?.getAttribute('data-grid-h')).toBe('3');

    const decH = firstCard?.querySelector('button[data-resize-h="down"]');
    expect(decH).toBeTruthy();
    if (decH) await fireEvent.click(decH);
    expect(firstCard?.getAttribute('data-grid-h')).toBe('2');
    expect(onLayoutChange).toHaveBeenCalled();
  });

  it('supports drag-to-reorder and custom renderWidget snippet slot', async () => {
    const onLayoutChange = vi.fn();
    const items: DashboardGridItem[] = [
      { id: 'item-a', title: 'Alpha Chart', w: 6, h: 2, widgetType: 'chart' },
      { id: 'item-b', title: 'Beta Table', w: 6, h: 2, widgetType: 'table' },
    ];
    const renderWidget = createRawSnippet<[ { item: DashboardGridItem } ]>((getArgs) => ({
      render: () => `<div data-rendered-widget="${getArgs().item.id}">Custom:${getArgs().item.title}</div>`,
    }));

    const { container } = renderWithI18n(DashboardGridLayout, {
      items,
      isEditable: true,
      renderWidget,
      onLayoutChange,
    }, 'en');

    expect(container.querySelector('[data-rendered-widget="item-a"]')?.textContent).toBe('Custom:Alpha Chart');
    expect(container.querySelector('[data-rendered-widget="item-b"]')?.textContent).toBe('Custom:Beta Table');

    const elA = container.querySelector('[data-grid-item="item-a"]');
    const elB = container.querySelector('[data-grid-item="item-b"]');
    expect(elA && elB).toBeTruthy();
    if (elA && elB) {
      await fireEvent.dragStart(elA);
      await fireEvent.dragOver(elB);
      await fireEvent.drop(elB);
    }

    const orderedIds = Array.from(container.querySelectorAll('[data-grid-item]')).map((el) =>
      el.getAttribute('data-grid-item'),
    );
    expect(orderedIds).toEqual(['item-b', 'item-a']);
    expect(onLayoutChange).toHaveBeenCalled();
  });

  it('removes a widget when clicking remove in editable mode', async () => {
    const onRemove = vi.fn();
    const { container } = renderWithI18n(DashboardGridLayout, {
      isEditable: true,
      onRemoveWidget: onRemove,
    }, 'en');

    const removeBtns = container.querySelectorAll('button[data-remove-widget]');
    expect(removeBtns.length).toBeGreaterThan(0);
    if (removeBtns[0]) {
      await fireEvent.click(removeBtns[0]);
    }
    expect(onRemove).toHaveBeenCalled();
  });

  it('resolves 2D x/y collisions, supports pointer drag ghost & resize handles, renders mini @svadmin/charts, and reacts to setLocale', async () => {
    const view = renderWithI18n(DashboardGridLayout, {}, 'en');
    expect(view.getByText('Quarterly Revenue (GMV)')).toBeTruthy();
    await view.wrapper.setLocale('zh-CN');
    expect(view.getByText('本季度核心营收 (GMV)')).toBeTruthy();
    view.unmount();

    const onLayoutChange = vi.fn();
    const collidedItems: DashboardGridItem[] = [
      { id: 'c1', title: 'Primary Chart', x: 0, y: 0, w: 6, h: 2, widgetType: 'chart', chartType: 'line', chartData: [12, 24, 18, 36] },
      { id: 'c2', title: 'Overlapping KPI', x: 2, y: 0, w: 6, h: 2, widgetType: 'kpi', metricValue: '99%' },
    ];
    const gridView = renderWithI18n(DashboardGridLayout, {
      items: collidedItems,
      isEditable: true,
      onLayoutChange,
    }, 'en');

    const c1 = gridView.container.querySelector('[data-grid-item="c1"]');
    const c2 = gridView.container.querySelector('[data-grid-item="c2"]');
    expect(c1?.getAttribute('data-grid-y')).toBe('0');
    expect(c2?.getAttribute('data-grid-y')).toBe('2');
    expect(gridView.container.querySelector('[data-grid-mini-chart="c1"]')).toBeTruthy();

    // Pointer drag ghost
    const dragHandle = gridView.container.querySelector('[data-drag-handle="c1"]');
    expect(dragHandle).toBeTruthy();
    if (dragHandle) {
      await fireEvent.pointerDown(dragHandle, { clientX: 20, clientY: 20, button: 0 });
      expect(gridView.container.querySelector('[data-drag-ghost="c1"]')).toBeTruthy();
      await fireEvent.pointerUp(window);
      expect(gridView.container.querySelector('[data-drag-ghost="c1"]')).toBeNull();
    }

    // Pointer corner resize handle
    const cornerHandle = gridView.container.querySelector('[data-resize-handle="corner"][data-resize-item="c1"]');
    expect(cornerHandle).toBeTruthy();
    if (cornerHandle) {
      await fireEvent.pointerDown(cornerHandle, { clientX: 100, clientY: 100, button: 0 });
      await fireEvent.pointerMove(window, { clientX: 220, clientY: 172 });
      await fireEvent.pointerUp(window);
      expect(Number(c1?.getAttribute('data-grid-w'))).toBeGreaterThan(6);
      expect(Number(c1?.getAttribute('data-grid-h'))).toBeGreaterThan(2);
    }
  });
});
