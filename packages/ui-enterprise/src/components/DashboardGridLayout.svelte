<script module lang="ts">
  /* eslint-disable no-import-assign */
  export type {
    DashboardGridItem,
    DashboardWidgetItem,
    ResolvedGridRect,
  } from './dashboard-grid-utils.js';
</script>

<script lang="ts">
  import { onDestroy, untrack, type Snippet } from 'svelte';
  import {
    LayoutDashboard,
    GripVertical,
    Plus,
    RotateCcw,
    Edit3,
    Check,
    Trash2,
    Lock,
    Unlock,
    Maximize2,
    Minimize2,
    ArrowUp,
    ArrowDown,
    BarChart3,
    Table as TableIcon,
    Filter,
    X,
  } from '@lucide/svelte';
  import TinyArea from '@svadmin/charts/components/TinyArea.svelte';
  import TinyColumn from '@svadmin/charts/components/TinyColumn.svelte';
  import TinyLine from '@svadmin/charts/components/TinyLine.svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { cn } from '../utils.js';
  import { Button } from '@svadmin/ui/components/ui/button/index.js';
  import {
    createDefaultDashboardItems,
    normalizeMiniChartValues,
    resolveGridPositions,
    type DashboardGridItem,
  } from './dashboard-grid-utils.js';
  import {
    provideDashboardFilterBus,
    type DashboardFilterEntry,
  } from './dashboard-filter-bus.svelte.js';

  const i18n = useTranslation();

  export interface DashboardGridLayoutProps {
    items?: DashboardGridItem[] | undefined;
    isEditable?: boolean | undefined;
    title?: string | undefined;
    description?: string | undefined;
    class?: string | undefined;
    renderWidget?: Snippet<[{ item: DashboardGridItem }]> | undefined;
    children?: Snippet<[{ item: DashboardGridItem }]> | undefined;
    onLayoutChange?: ((items: DashboardGridItem[]) => void) | undefined;
    onAddWidget?: ((type: DashboardGridItem['widgetType']) => void) | undefined;
    onRemoveWidget?: ((id: string) => void) | undefined;
    onResetLayout?: (() => void) | undefined;
    initialFilters?: Record<string, DashboardFilterEntry> | undefined;
    onFilterChange?: ((filters: Record<string, DashboardFilterEntry>) => void) | undefined;
  }

  let {
    items: itemsProp = $bindable<DashboardGridItem[] | undefined>(undefined),
    isEditable = $bindable(false),
    title,
    description,
    class: className = '',
    renderWidget,
    children,
    onLayoutChange,
    onAddWidget,
    onRemoveWidget,
    onResetLayout,
    initialFilters,
    onFilterChange,
  }: DashboardGridLayoutProps = $props();

  const filterBus = provideDashboardFilterBus(untrack(() => initialFilters), (next) => {
    onFilterChange?.(next);
  });

  let localCustomItems = $state<DashboardGridItem[] | null>(null);
  let gridHostEl = $state<HTMLDivElement | null>(null);
  let draggedId = $state<string | null>(null);
  let dragOverId = $state<string | null>(null);

  let pointerDrag = $state<{
    id: string;
    title: string;
    w: number;
    h: number;
    x: number;
    y: number;
    targetId: string | null;
  } | null>(null);

  let pointerResize = $state<{
    id: string;
    mode: 'right' | 'bottom' | 'corner';
    startX: number;
    startY: number;
    origW: number;
    origH: number;
    colPx: number;
  } | null>(null);

  const isZh = $derived(i18n.locale?.startsWith('zh') ?? false);
  const activeItems = $derived(
    itemsProp ?? localCustomItems ?? createDefaultDashboardItems(isZh),
  );
  const gridPositions = $derived(resolveGridPositions(activeItems, 12));

  const resolvedTitle = $derived(
    title ?? (isZh ? '智能动态业务大屏 (Dashboard Grid)' : 'Dynamic Business Dashboard Grid'),
  );
  const resolvedDescription = $derived(
    description ??
      (isZh
        ? '12 栅格自适应流式排版，支持小部件拖拽、尺寸自由伸缩与布局方案持久化'
        : '12-column responsive grid supporting drag reordering, flexible sizing, and persistent layouts'),
  );

  function commitItems(next: DashboardGridItem[], notify = true) {
    localCustomItems = next;
    itemsProp = next;
    if (notify) onLayoutChange?.(next);
  }

  function toggleEditable() {
    isEditable = !isEditable;
    if (!isEditable) {
      draggedId = null;
      dragOverId = null;
      pointerDrag = null;
      pointerResize = null;
      onLayoutChange?.(activeItems);
    }
  }

  function resizeItemTo(id: string, targetW: number, targetH: number, notify = true) {
    const next = activeItems.map((it) => {
      if (it.id !== id || it.static) return it;
      const minW = it.minW ?? 2;
      const minH = it.minH ?? 1;
      const newW = Math.max(minW, Math.min(12, targetW));
      const newH = Math.max(minH, Math.min(8, targetH));
      return { ...it, w: newW, h: newH };
    });
    commitItems(next, notify);
  }

  function resizeItem(id: string, deltaW: number, deltaH: number) {
    const current = activeItems.find((it) => it.id === id);
    if (!current || current.static) return;
    resizeItemTo(id, current.w + deltaW, current.h + deltaH, true);
  }

  function reorderItems(sourceId: string, targetId: string) {
    if (!sourceId || sourceId === targetId) return;
    const fromIdx = activeItems.findIndex((it) => it.id === sourceId);
    const toIdx = activeItems.findIndex((it) => it.id === targetId);
    if (fromIdx < 0 || toIdx < 0) return;
    const sourceItem = activeItems[fromIdx];
    const targetItem = activeItems[toIdx];
    if (!sourceItem || !targetItem || sourceItem.static || targetItem.static) return;

    const updatedSource: DashboardGridItem = {
      ...sourceItem,
      x: targetItem.x,
      y: targetItem.y,
    };
    const updatedTarget: DashboardGridItem = {
      ...targetItem,
      x: sourceItem.x,
      y: sourceItem.y,
    };

    const next = [...activeItems];
    next[fromIdx] = updatedSource;
    next[toIdx] = updatedTarget;
    next.splice(fromIdx, 1);
    next.splice(toIdx, 0, updatedSource);
    commitItems(next, true);
  }

  function handleDragStart(e: DragEvent, item: DashboardGridItem) {
    if (!isEditable || item.static) {
      e.preventDefault();
      return;
    }
    draggedId = item.id;
    e.dataTransfer?.setData('text/plain', item.id);
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = 'move';
    }
  }

  function handleDragOver(e: DragEvent, item: DashboardGridItem) {
    if (!isEditable || item.static || !draggedId || draggedId === item.id) return;
    e.preventDefault();
    dragOverId = item.id;
  }

  function handleDrop(e: DragEvent, targetItem: DashboardGridItem) {
    if (!isEditable || targetItem.static) return;
    e.preventDefault();
    const sourceId = draggedId ?? e.dataTransfer?.getData('text/plain') ?? '';
    if (sourceId) {
      reorderItems(sourceId, targetItem.id);
    }
    draggedId = null;
    dragOverId = null;
  }

  function handleDragEnd() {
    draggedId = null;
    dragOverId = null;
  }

  function findDropTargetAtPoint(clientX: number, clientY: number, selfId: string): string | null {
    if (!gridHostEl) return null;
    const cards = Array.from(gridHostEl.querySelectorAll<HTMLElement>('[data-grid-item]'));
    for (const card of cards) {
      const id = card.getAttribute('data-grid-item');
      if (!id || id === selfId) continue;
      const rect = card.getBoundingClientRect();
      if (
        rect.width > 0 &&
        rect.height > 0 &&
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom
      ) {
        return id;
      }
    }
    if (typeof document !== 'undefined' && typeof document.elementFromPoint === 'function') {
      const hit = document.elementFromPoint(clientX, clientY);
      const cardEl = hit?.closest?.('[data-grid-item]');
      const id = cardEl?.getAttribute('data-grid-item');
      if (id && id !== selfId) return id;
    }
    return null;
  }

  function onWindowPointerMove(e: PointerEvent) {
    if (pointerDrag) {
      const targetId = findDropTargetAtPoint(e.clientX, e.clientY, pointerDrag.id);
      const targetItem = targetId ? activeItems.find((it) => it.id === targetId) : null;
      const validTargetId = targetItem && !targetItem.static ? targetId : null;
      pointerDrag = {
        ...pointerDrag,
        x: e.clientX,
        y: e.clientY,
        targetId: validTargetId,
      };
      dragOverId = validTargetId;
    } else if (pointerResize) {
      const deltaX = e.clientX - pointerResize.startX;
      const deltaY = e.clientY - pointerResize.startY;
      const dCols =
        pointerResize.mode === 'bottom' ? 0 : Math.round(deltaX / Math.max(24, pointerResize.colPx));
      const dRows = pointerResize.mode === 'right' ? 0 : Math.round(deltaY / 72);
      resizeItemTo(
        pointerResize.id,
        pointerResize.origW + dCols,
        pointerResize.origH + dRows,
        false,
      );
    }
  }

  function stopPointerListeners() {
    if (typeof window === 'undefined') return;
    window.removeEventListener('pointermove', onWindowPointerMove);
    window.removeEventListener('pointerup', onWindowPointerUp);
    window.removeEventListener('pointercancel', onWindowPointerUp);
  }

  function onWindowPointerUp() {
    if (pointerDrag) {
      const { id, targetId } = pointerDrag;
      if (targetId && targetId !== id) {
        reorderItems(id, targetId);
      }
      pointerDrag = null;
      draggedId = null;
      dragOverId = null;
    }
    if (pointerResize) {
      pointerResize = null;
      onLayoutChange?.(activeItems);
    }
    stopPointerListeners();
  }

  function startPointerDrag(e: PointerEvent, item: DashboardGridItem) {
    if (!isEditable || item.static || e.button > 0) return;
    draggedId = item.id;
    pointerDrag = {
      id: item.id,
      title: item.title,
      w: item.w,
      h: item.h,
      x: e.clientX,
      y: e.clientY,
      targetId: null,
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('pointermove', onWindowPointerMove);
      window.addEventListener('pointerup', onWindowPointerUp);
      window.addEventListener('pointercancel', onWindowPointerUp);
    }
  }

  function startPointerResize(
    e: PointerEvent,
    item: DashboardGridItem,
    mode: 'right' | 'bottom' | 'corner',
  ) {
    if (!isEditable || item.static || e.button > 0) return;
    e.preventDefault();
    e.stopPropagation();
    const gridWidth = gridHostEl?.getBoundingClientRect().width || 720;
    pointerResize = {
      id: item.id,
      mode,
      startX: e.clientX,
      startY: e.clientY,
      origW: item.w,
      origH: item.h,
      colPx: Math.max(24, gridWidth / 12),
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('pointermove', onWindowPointerMove);
      window.addEventListener('pointerup', onWindowPointerUp);
      window.addEventListener('pointercancel', onWindowPointerUp);
    }
  }

  function toggleLock(id: string) {
    const next = activeItems.map((it) => {
      if (it.id !== id) return it;
      return { ...it, static: !it.static };
    });
    commitItems(next, true);
  }

  function removeItem(id: string) {
    const next = activeItems.filter((it) => it.id !== id);
    commitItems(next, false);
    onRemoveWidget?.(id);
    onLayoutChange?.(next);
  }

  function addSampleWidget(type: DashboardGridItem['widgetType'] = 'kpi') {
    const id = `wgt-${Date.now()}`;
    const titleText = isZh
      ? type === 'kpi'
        ? '新指标计分卡'
        : type === 'chart'
          ? '新业务统计图表'
          : '新待办数据表'
      : type === 'kpi'
        ? 'New KPI Scorecard'
        : type === 'chart'
          ? 'New Analytics Chart'
          : 'New Data Table';
    const newWidget: DashboardGridItem = {
      id,
      title: titleText,
      w: type === 'chart' ? 6 : 4,
      h: type === 'chart' ? 3 : 2,
      widgetType: type,
      category: isZh ? '自定义' : 'Custom',
      metricValue: type === 'kpi' ? '98.5%' : undefined,
      chartData: type === 'chart' ? [34, 48, 42, 65, 58, 76, 84] : undefined,
    };
    const next = [...activeItems, newWidget];
    commitItems(next, false);
    onAddWidget?.(type);
    onLayoutChange?.(next);
  }

  function resetToDefault() {
    localCustomItems = null;
    itemsProp = undefined;
    const defaults = createDefaultDashboardItems(isZh);
    onResetLayout?.();
    onLayoutChange?.(defaults);
  }

  onDestroy(() => {
    stopPointerListeners();
  });
</script>

<div
  class={cn('w-full rounded-md border border-border bg-card text-foreground shadow-sm flex flex-col overflow-hidden relative', className)}
  data-svadmin-component="dashboard-grid-layout"
>
  <!-- 头部控制栏 -->
  <div class="p-4 border-b border-border bg-muted/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
    <div class="flex items-center gap-2.5">
      <div class="flex items-center justify-center w-8 h-8 rounded-lg bg-primary/10 text-primary border border-primary/20 shrink-0">
        <LayoutDashboard class="w-4 h-4" />
      </div>
      <div>
        <h3 class="text-sm font-semibold text-foreground tracking-tight">{resolvedTitle}</h3>
        <p class="text-xs text-muted-foreground">{resolvedDescription}</p>
      </div>
    </div>

    <!-- 顶部操作按钮 -->
    <div class="flex items-center gap-2">
      {#if isEditable}
        <Button
          variant="outline"
          size="sm"
          class="h-8 gap-1 text-xs"
          onclick={() => addSampleWidget('kpi')}
        >
          <Plus class="w-3.5 h-3.5 text-primary" />
          <span>{isZh ? '添加卡片' : 'Add Card'}</span>
        </Button>

        <Button
          variant="outline"
          size="sm"
          class="h-8 gap-1 text-xs"
          onclick={() => addSampleWidget('chart')}
        >
          <BarChart3 class="w-3.5 h-3.5 text-primary" />
          <span>{isZh ? '添加图表' : 'Add Chart'}</span>
        </Button>

        <Button
          variant="ghost"
          size="sm"
          class="h-8 gap-1 text-xs text-muted-foreground"
          onclick={resetToDefault}
        >
          <RotateCcw class="w-3.5 h-3.5" />
          <span>{isZh ? '重置默认' : 'Reset'}</span>
        </Button>
      {/if}

      <Button
        variant={isEditable ? 'default' : 'outline'}
        size="sm"
        class={cn('h-8 gap-1.5 text-xs', isEditable && 'bg-primary text-primary-foreground')}
        onclick={toggleEditable}
      >
        {#if isEditable}
          <Check class="w-3.5 h-3.5" />
          <span>{isZh ? '完成排版' : 'Done'}</span>
        {:else}
          <Edit3 class="w-3.5 h-3.5" />
          <span>{isZh ? '编辑布局' : 'Edit Layout'}</span>
        {/if}
      </Button>
    </div>
  </div>

  <!-- 12 栅格自适应容器 -->
  <div class="p-4 bg-muted/5 min-h-[420px]">
    {#if filterBus.activeList.length > 0}
      <div
        class="mb-3 flex flex-wrap items-center gap-1.5 rounded-md border border-border bg-card px-3 py-2 text-xs"
        data-dashboard-filter-bar
      >
        <Filter class="h-3.5 w-3.5 text-primary shrink-0" />
        <span class="text-muted-foreground">{isZh ? '联动筛选:' : 'Active filters:'}</span>
        {#each filterBus.activeList as entry (entry.field)}
          <button
            type="button"
            data-filter-pill={entry.field}
            class="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary hover:bg-primary/15 cursor-pointer"
            onclick={() => filterBus.clearFilter(entry.field)}
          >
            <span>{entry.field}: {entry.label ?? String(entry.value)}</span>
            <X class="h-3 w-3" />
          </button>
        {/each}
        <button
          type="button"
          data-clear-filters
          class="ms-auto rounded border border-border px-2 py-0.5 text-[11px] text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
          onclick={() => filterBus.clearAll()}
        >
          {isZh ? '清空筛选' : 'Clear all'}
        </button>
      </div>
    {/if}
    {#if activeItems.length === 0}
      <div class="py-24 text-center text-sm text-muted-foreground">
        <LayoutDashboard class="w-10 h-10 mx-auto mb-2 opacity-30" />
        <p>{isZh ? '当前画布暂无小部件，点击上方按钮添加小部件' : 'No widgets on the canvas. Click the actions above to add widgets.'}</p>
      </div>
    {:else}
      <div bind:this={gridHostEl} class="grid grid-cols-12 gap-3.5" role="list">
        {#each activeItems as item (item.id)}
          {@const rect = gridPositions.get(item.id) ?? { x: 0, y: 0, w: item.w, h: item.h }}
          {@const miniSeries = normalizeMiniChartValues(item.chartData)}
          <div
            role="listitem"
            aria-label={item.title}
            class={cn(
              'rounded-md border border-border bg-card p-3.5 flex flex-col justify-between transition-all duration-150 relative shadow-2xs',
              isEditable && 'ring-1 ring-primary/30 border-primary/40',
              item.static && 'opacity-90',
              dragOverId === item.id && 'ring-2 ring-primary bg-primary/5',
              draggedId === item.id && 'opacity-50',
            )}
            style="grid-column: {rect.x + 1} / span {rect.w}; grid-row: {rect.y + 1} / span {rect.h}; min-height: {rect.h * 72}px;"
            data-grid-item={item.id}
            data-grid-x={rect.x}
            data-grid-y={rect.y}
            data-grid-w={rect.w}
            data-grid-h={rect.h}
            draggable={isEditable && !item.static}
            ondragstart={(e) => handleDragStart(e, item)}
            ondragover={(e) => handleDragOver(e, item)}
            ondragleave={() => { if (dragOverId === item.id) dragOverId = null; }}
            ondrop={(e) => handleDrop(e, item)}
            ondragend={handleDragEnd}
          >
            {#if dragOverId === item.id}
              <div
                class="pointer-events-none absolute inset-0 rounded-md border-2 border-dashed border-primary bg-primary/5 z-10"
                data-drop-indicator={item.id}
                aria-hidden="true"
              ></div>
            {/if}

            <!-- 小部件头部 -->
            <div class="flex items-start justify-between gap-2 mb-2">
              <div class="flex items-center gap-1.5 min-w-0">
                {#if isEditable && !item.static}
                  <button
                    type="button"
                    class="cursor-grab text-muted-foreground/60 hover:text-foreground p-0.5 rounded"
                    data-drag-handle={item.id}
                    aria-label={isZh ? `拖拽移动 ${item.title}` : `Drag ${item.title}`}
                    onpointerdown={(e) => startPointerDrag(e, item)}
                  >
                    <GripVertical class="w-3.5 h-3.5" />
                  </button>
                {/if}
                <div class="flex flex-col min-w-0">
                  <div class="flex items-center gap-1.5">
                    <span class="text-xs font-semibold text-foreground truncate">{item.title}</span>
                    {#if item.category}
                      <button
                        type="button"
                        data-widget-category-filter={item.id}
                        class={cn(
                          'text-[9px] px-1.5 py-0.2 rounded border transition-colors cursor-pointer',
                          filterBus.filters['category']?.value === item.category
                            ? 'bg-primary/15 text-primary border-primary/40 font-semibold'
                            : 'bg-muted text-muted-foreground border-border hover:text-foreground',
                        )}
                        onclick={() => filterBus.toggleFilter({
                          field: 'category',
                          value: item.category ?? '',
                          label: item.category,
                          sourceWidgetId: item.id,
                        })}
                      >
                        {item.category}
                      </button>
                    {/if}
                  </div>
                  {#if item.description}
                    <p class="text-[10px] text-muted-foreground truncate mt-0.5">{item.description}</p>
                  {/if}
                </div>
              </div>

              <!-- 编辑工具按钮 -->
              {#if isEditable}
                <div class="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    class="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted"
                    title={item.static ? (isZh ? '解锁小部件' : 'Unlock widget') : (isZh ? '锁定位置' : 'Lock widget')}
                    aria-label={item.static ? (isZh ? '解锁小部件' : 'Unlock widget') : (isZh ? '锁定位置' : 'Lock widget')}
                    onclick={() => toggleLock(item.id)}
                  >
                    {#if item.static}
                      <Lock class="w-3 h-3 text-warning" />
                    {:else}
                      <Unlock class="w-3 h-3" />
                    {/if}
                  </button>

                  {#if !item.static}
                    <button
                      type="button"
                      class="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted"
                      title={isZh ? '放大宽度 (+1)' : 'Widen (+1 col)'}
                      aria-label={isZh ? '放大宽度' : 'Increase width'}
                      data-resize-w="up"
                      disabled={item.w >= 12}
                      onclick={() => resizeItem(item.id, 1, 0)}
                    >
                      <Maximize2 class="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      class="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted"
                      title={isZh ? '缩小宽度 (-1)' : 'Narrow (-1 col)'}
                      aria-label={isZh ? '缩小宽度' : 'Decrease width'}
                      data-resize-w="down"
                      disabled={item.w <= (item.minW ?? 2)}
                      onclick={() => resizeItem(item.id, -1, 0)}
                    >
                      <Minimize2 class="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      class="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted"
                      title={isZh ? '增加高度 (+1行)' : 'Increase height (+1 row)'}
                      aria-label={isZh ? '增加高度' : 'Increase height'}
                      data-resize-h="up"
                      disabled={item.h >= 8}
                      onclick={() => resizeItem(item.id, 0, 1)}
                    >
                      <ArrowDown class="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      class="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-muted"
                      title={isZh ? '减小高度 (-1行)' : 'Decrease height (-1 row)'}
                      aria-label={isZh ? '减小高度' : 'Decrease height'}
                      data-resize-h="down"
                      disabled={item.h <= (item.minH ?? 1)}
                      onclick={() => resizeItem(item.id, 0, -1)}
                    >
                      <ArrowUp class="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      class="p-1 rounded text-destructive hover:bg-destructive/10"
                      title={isZh ? '移除小部件' : 'Remove widget'}
                      aria-label={isZh ? `移除 ${item.title}` : `Remove ${item.title}`}
                      data-remove-widget={item.id}
                      onclick={() => removeItem(item.id)}
                    >
                      <Trash2 class="w-3 h-3" />
                    </button>
                  {/if}
                </div>
              {/if}
            </div>

            <!-- 小部件内容呈现 -->
            <div class="flex-1 flex flex-col justify-center">
              {#if renderWidget}
                {@render renderWidget({ item })}
              {:else if children}
                {@render children({ item })}
              {:else if item.widgetType === 'kpi'}
                <div class="flex items-baseline justify-between mt-1">
                  <span class="text-xl font-bold tracking-tight text-foreground font-mono tabular-nums">
                    {item.metricValue ?? '0'}
                  </span>
                  {#if item.metricTrend}
                    <span class="text-xs font-medium text-success bg-success/10 px-1.5 py-0.5 rounded border border-success/20">
                      {item.metricTrend}
                    </span>
                  {/if}
                </div>
              {:else if item.widgetType === 'chart'}
                {#if miniSeries.length > 0}
                  <div class="h-28 w-full rounded-lg bg-muted/15 border border-border/60 p-2 flex items-center justify-center" data-grid-mini-chart={item.id}>
                    {#if item.chartType === 'column'}
                      <TinyColumn data={miniSeries} width={220} height={84} color={item.chartColor ?? 'var(--primary)'} locale={i18n.locale} />
                    {:else if item.chartType === 'line'}
                      <TinyLine data={miniSeries} width={220} height={84} color={item.chartColor ?? 'var(--primary)'} locale={i18n.locale} />
                    {:else}
                      <TinyArea data={miniSeries} width={220} height={84} color={item.chartColor ?? 'var(--primary)'} locale={i18n.locale} />
                    {/if}
                  </div>
                {:else}
                  <div class="h-28 w-full rounded-lg bg-muted/20 border border-dashed border-border/70 flex items-center justify-center text-xs text-muted-foreground flex-col gap-1">
                    <BarChart3 class="w-6 h-6 text-primary/60 mb-1" />
                    <span>{isZh ? `实时时序图表绘制区域 (${rect.w}x${rect.h} 栅格)` : `Time-series chart area (${rect.w}x${rect.h} grid)`}</span>
                  </div>
                {/if}
              {:else if item.widgetType === 'table'}
                <div class="h-28 w-full rounded-lg bg-muted/20 border border-dashed border-border/70 flex items-center justify-center text-xs text-muted-foreground flex-col gap-1">
                  <TableIcon class="w-6 h-6 text-primary/60 mb-1" />
                  <span>{isZh ? '结构化数据表格展示区域' : 'Structured data table area'}</span>
                </div>
              {:else}
                <div class="h-20 w-full rounded bg-muted/30 flex items-center justify-center text-xs text-muted-foreground">
                  {isZh ? '自定义业务小部件' : 'Custom widget'}
                </div>
              {/if}
            </div>

            <!-- 边缘与角点拖拽缩放手柄 -->
            {#if isEditable && !item.static}
              <button
                type="button"
                class="absolute top-2 bottom-2 end-0 w-1.5 cursor-ew-resize opacity-0 hover:opacity-100 bg-primary/40 rounded-e"
                aria-label={isZh ? `拖拽调整 ${item.title} 宽度` : `Resize width of ${item.title}`}
                data-resize-handle="right"
                data-resize-item={item.id}
                onpointerdown={(e) => startPointerResize(e, item, 'right')}
              ></button>
              <button
                type="button"
                class="absolute start-2 end-2 bottom-0 h-1.5 cursor-ns-resize opacity-0 hover:opacity-100 bg-primary/40 rounded-b"
                aria-label={isZh ? `拖拽调整 ${item.title} 高度` : `Resize height of ${item.title}`}
                data-resize-handle="bottom"
                data-resize-item={item.id}
                onpointerdown={(e) => startPointerResize(e, item, 'bottom')}
              ></button>
              <button
                type="button"
                class="absolute bottom-0.5 end-0.5 h-3 w-3 cursor-nwse-resize rounded-xs border-b-2 border-e-2 border-primary/60 hover:border-primary"
                aria-label={isZh ? `对角缩放 ${item.title}` : `Resize ${item.title}`}
                data-resize-handle="corner"
                data-resize-item={item.id}
                onpointerdown={(e) => startPointerResize(e, item, 'corner')}
              ></button>
            {/if}
          </div>
        {/each}
      </div>
    {/if}
  </div>

  {#if pointerDrag}
    <div
      class="fixed pointer-events-none z-50 rounded-md border border-primary bg-card/95 px-3 py-1.5 text-xs font-semibold text-foreground shadow-lg"
      style="left: {pointerDrag.x + 12}px; top: {pointerDrag.y + 12}px;"
      data-drag-ghost={pointerDrag.id}
      aria-hidden="true"
    >
      {pointerDrag.title} ({pointerDrag.w}×{pointerDrag.h})
    </div>
  {/if}
</div>
