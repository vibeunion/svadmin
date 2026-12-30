<script lang="ts">
  import { Badge } from '@svadmin/ui/components/ui/badge/index.js';
  import { cn } from '../utils.js';
  import { useTranslation } from '@svadmin/core/i18n';
  import { GANTT_LIMITS, validateGantt } from '@svadmin/core/gantt';
  import { ChevronDown, ChevronRight, Diamond, Download, RotateCw, ZoomIn } from '@lucide/svelte';
  import { Button } from '@svadmin/ui/components/ui/button/index.js';

  export type GanttZoomScale = 'day' | 'week' | 'month';

  export interface GanttTask {
    id: string;
    title: string;
    startDay: number;
    durationDays: number;
    progress?: number;
    category?: string;
    assignee?: string;
    status?: 'planned' | 'in_progress' | 'completed' | 'delayed';
    dependencies?: string[];
    milestone?: boolean;
  }

  interface Props {
    tasks: GanttTask[];
    totalDays?: number;
    dayLabelPrefix?: string;
    zoomScale?: GanttZoomScale;
    showControls?: boolean;
    todayDay?: number | undefined;
    groupByCategory?: boolean | undefined;
    onselecttask?: (task: GanttTask) => void;
    onreschedule?: (params: { task: GanttTask; startDay: number; durationDays: number }) => void;
    enableExport?: boolean;
    loading?: boolean;
    error?: string | undefined;
    onRetry?: () => void;
    ariaLabel?: string;
    class?: string;
  }

  let {
    tasks = [],
    totalDays = 14,
    dayLabelPrefix = 'D',
    zoomScale: zoomScaleProp = 'day',
    showControls = false,
    todayDay,
    groupByCategory = true,
    onselecttask,
    onreschedule,
    enableExport = false,
    loading = false,
    error,
    onRetry,
    ariaLabel,
    class: className = '',
  }: Props = $props();

  const showZoomControls = $derived(showControls || zoomScaleProp !== 'day' || Boolean(onreschedule));
  const showExportButton = $derived(enableExport || showControls);

  let activeScale = $derived<GanttZoomScale>(zoomScaleProp);

  const safeDays = $derived(
    Number.isSafeInteger(totalDays) && totalDays > 0 && totalDays <= GANTT_LIMITS.days ? totalDays : 0,
  );
  const scaleStep = $derived(activeScale === 'week' ? 7 : activeScale === 'month' ? 30 : 1);
  const gridTotalDays = $derived(
    safeDays === 0 ? 0 : Math.ceil(safeDays / scaleStep) * scaleStep,
  );
  const days = $derived.by(() => {
    if (safeDays === 0) return [];
    if (activeScale === 'week') {
      const weeks = Math.max(1, Math.ceil(safeDays / 7));
      return Array.from({ length: weeks }, (_, i) => `W${i + 1}`);
    }
    if (activeScale === 'month') {
      const months = Math.max(1, Math.ceil(safeDays / 30));
      return Array.from({ length: months }, (_, i) => `M${i + 1}`);
    }
    return Array.from({ length: safeDays }, (_, i) => `${dayLabelPrefix}${i + 1}`);
  });
  const i18n = useTranslation();
  const isZh = $derived(i18n.locale?.startsWith('zh') ?? false);
  const validationError = $derived(validateGantt(loading || error ? [] : tasks, totalDays));
  const displayError = $derived(error || (validationError ? i18n.t(`gantt.${validationError}`) : ''));
  const available = $derived(!loading && !displayError);

  let rootEl = $state<HTMLDivElement | null>(null);
  let gridEl = $state<HTMLDivElement | null>(null);
  let dragPreviewDays = $state<Record<string, number>>({});
  let dragPreviewDurations = $state<Record<string, number>>({});
  let dragState = $state<{ taskId: string; originDay: number; durationDays: number; startClientX: number } | null>(null);
  let resizeState = $state<{ taskId: string; startDay: number; originDuration: number; startClientX: number } | null>(null);
  let collapsedCategories = $state<Set<string>>(new Set());

  const hasWbsGroups = $derived(groupByCategory && tasks.some((t) => Boolean(t.category)));
  const wbsEntries = $derived.by<Array<{ kind: 'group'; category: string; count: number } | { kind: 'task'; task: GanttTask }>>(() => {
    if (!hasWbsGroups) return tasks.map((task) => ({ kind: 'task', task }));
    const buckets = new Map<string, GanttTask[]>();
    for (const t of tasks) {
      const cat = t.category || (isZh ? '未分组' : 'General');
      const arr = buckets.get(cat) ?? [];
      arr.push(t);
      buckets.set(cat, arr);
    }
    const list: Array<{ kind: 'group'; category: string; count: number } | { kind: 'task'; task: GanttTask }> = [];
    for (const [category, groupTasks] of buckets.entries()) {
      list.push({ kind: 'group', category, count: groupTasks.length });
      if (!collapsedCategories.has(category)) {
        for (const task of groupTasks) list.push({ kind: 'task', task });
      }
    }
    return list;
  });

  const visibleTasks = $derived(
    wbsEntries.filter((e): e is { kind: 'task'; task: GanttTask } => e.kind === 'task').map((e) => e.task),
  );

  function toggleWbsCategory(cat: string) {
    const next = new Set(collapsedCategories);
    if (next.has(cat)) next.delete(cat);
    else next.add(cat);
    collapsedCategories = next;
  }

  function getEffectiveStartDay(task: GanttTask): number {
    return dragPreviewDays[task.id] ?? task.startDay;
  }

  function getEffectiveDuration(task: GanttTask): number {
    return dragPreviewDurations[task.id] ?? task.durationDays;
  }

  function startDragReschedule(e: PointerEvent, task: GanttTask) {
    if (!available || !onreschedule) return;
    e.stopPropagation();
    dragState = {
      taskId: task.id,
      originDay: getEffectiveStartDay(task),
      durationDays: getEffectiveDuration(task),
      startClientX: e.clientX,
    };
  }

  function startDragResize(e: PointerEvent, task: GanttTask) {
    if (!available || !onreschedule || task.milestone) return;
    e.stopPropagation();
    resizeState = {
      taskId: task.id,
      startDay: getEffectiveStartDay(task),
      originDuration: getEffectiveDuration(task),
      startClientX: e.clientX,
    };
  }

  function handleDragMove(e: PointerEvent) {
    if ((!dragState && !resizeState) || !gridEl || safeDays === 0) return;
    const rect = gridEl.getBoundingClientRect();
    const width = Math.max(1, rect.width);
    const spanDays = Math.max(1, gridTotalDays);
    if (resizeState) {
      const deltaDays = Math.round(((e.clientX - resizeState.startClientX) / width) * spanDays);
      const maxDur = Math.max(1, safeDays - resizeState.startDay);
      const nextDur = Math.max(1, Math.min(maxDur, resizeState.originDuration + deltaDays));
      dragPreviewDurations = { ...dragPreviewDurations, [resizeState.taskId]: nextDur };
      return;
    }
    if (dragState) {
      const deltaDays = Math.round(((e.clientX - dragState.startClientX) / width) * spanDays);
      const maxStart = Math.max(0, safeDays - dragState.durationDays);
      const nextDay = Math.max(0, Math.min(maxStart, dragState.originDay + deltaDays));
      dragPreviewDays = { ...dragPreviewDays, [dragState.taskId]: nextDay };
    }
  }

  function commitDragReschedule() {
    if (resizeState) {
      const rs = resizeState;
      resizeState = null;
      const task = tasks.find((t) => t.id === rs.taskId);
      const nextDur = dragPreviewDurations[rs.taskId];
      if (task && nextDur !== undefined && nextDur !== task.durationDays) {
        onreschedule?.({ task, startDay: rs.startDay, durationDays: nextDur });
      }
    }
    if (dragState) {
      const state = dragState;
      dragState = null;
      const task = tasks.find((t) => t.id === state.taskId);
      const nextDay = dragPreviewDays[state.taskId];
      if (task && nextDay !== undefined && nextDay !== task.startDay) {
        onreschedule?.({ task, startDay: nextDay, durationDays: getEffectiveDuration(task) });
      }
    }
  }

  $effect(() => {
    if (typeof window === 'undefined' || (!dragState && !resizeState)) return;
    const onMove = (e: PointerEvent) => handleDragMove(e);
    const onUp = () => commitDragReschedule();
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  });

  const dependencyPaths = $derived.by(() => {
    if (safeDays === 0 || visibleTasks.length === 0) return [];
    const spanDays = Math.max(1, gridTotalDays);
    const indexById = new Map<string, { task: GanttTask; rowIndex: number }>();
    let rowIdx = 0;
    for (const entry of wbsEntries) {
      if (entry.kind === 'task') {
        indexById.set(entry.task.id, { task: entry.task, rowIndex: rowIdx });
      }
      rowIdx += 1;
    }
    const rowH = 40;
    const paths: Array<{ id: string; d: string }> = [];
    for (const entry of wbsEntries) {
      if (entry.kind !== 'task') continue;
      const target = entry.task;
      const targetEntry = indexById.get(target.id);
      if (!targetEntry || !target.dependencies?.length) continue;
      const targetStart = getEffectiveStartDay(target);
      const x2 = (targetStart / spanDays) * 1000;
      const y2 = targetEntry.rowIndex * rowH + rowH / 2;
      for (const depId of target.dependencies) {
        const srcEntry = indexById.get(depId);
        if (!srcEntry) continue;
        const srcStart = getEffectiveStartDay(srcEntry.task);
        const srcDur = srcEntry.task.milestone ? 0.5 : getEffectiveDuration(srcEntry.task);
        const x1 = ((srcStart + srcDur) / spanDays) * 1000;
        const y1 = srcEntry.rowIndex * rowH + rowH / 2;
        const midX = x1 <= x2 ? (x1 + x2) / 2 : x1 + 18;
        const d = `M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${midX.toFixed(1)} ${y1.toFixed(1)} L ${midX.toFixed(1)} ${y2.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}`;
        paths.push({ id: `${depId}->${target.id}`, d });
      }
    }
    return paths;
  });

  function resolveCssToken(tokenName: string, fallback: string): string {
    if (typeof window === 'undefined' || !rootEl) return fallback;
    const raw = getComputedStyle(rootEl).getPropertyValue(tokenName).trim();
    return raw || fallback;
  }

  function exportSvg() {
    if (typeof document === 'undefined' || typeof URL.createObjectURL !== 'function' || safeDays === 0) return;
    const labelW = 180;
    const chartW = 820;
    const rowH = 36;
    const headH = 32;
    const width = labelW + chartW;
    const height = headH + Math.max(1, visibleTasks.length) * rowH + 16;
    const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const bgColor = resolveCssToken('--card', 'Canvas');
    const fgColor = resolveCssToken('--foreground', 'CanvasText');
    const borderColor = resolveCssToken('--border', 'GrayText');
    const primaryColor = resolveCssToken('--primary', 'Highlight');
    const successColor = resolveCssToken('--success', 'Green');
    const dangerColor = resolveCssToken('--destructive', 'Red');

    const indexMap = new Map<string, number>();
    visibleTasks.forEach((t, idx) => indexMap.set(t.id, idx));

    const barRows = visibleTasks
      .map((t, idx) => {
        const y = headH + idx * rowH;
        const start = getEffectiveStartDay(t);
        const dur = getEffectiveDuration(t);
        const x = labelW + (start / safeDays) * chartW;
        const w = Math.max(6, (dur / safeDays) * chartW);
        const fill = t.status === 'completed' ? successColor : t.status === 'delayed' ? dangerColor : primaryColor;
        const progW = t.progress !== undefined ? (w * Math.max(0, Math.min(100, t.progress))) / 100 : 0;
        const progRect = progW > 0 ? `<rect x="${x.toFixed(1)}" y="${y + 8}" width="${progW.toFixed(1)}" height="20" rx="4" fill="${fgColor}" opacity="0.22" />` : '';
        return `<text x="8" y="${y + 22}" font-size="11" fill="${fgColor}">${esc(t.title)}</text><rect x="${x.toFixed(1)}" y="${y + 8}" width="${w.toFixed(1)}" height="20" rx="4" fill="${fill}" opacity="0.88" />${progRect}`;
      })
      .join('');

    const depArrows = visibleTasks
      .flatMap((t, targetIdx) =>
        (t.dependencies ?? []).map((depId) => {
          const srcIdx = indexMap.get(depId);
          if (srcIdx === undefined) return '';
          const src = visibleTasks[srcIdx];
          if (!src) return '';
          const x1 = labelW + ((getEffectiveStartDay(src) + (src.milestone ? 0.5 : getEffectiveDuration(src))) / safeDays) * chartW;
          const y1 = headH + srcIdx * rowH + rowH / 2;
          const x2 = labelW + (getEffectiveStartDay(t) / safeDays) * chartW;
          const y2 = headH + targetIdx * rowH + rowH / 2;
          const midX = x1 <= x2 ? (x1 + x2) / 2 : x1 + 14;
          return `<path d="M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${midX.toFixed(1)} ${y1.toFixed(1)} L ${midX.toFixed(1)} ${y2.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}" fill="none" stroke="${primaryColor}" stroke-width="1.5" stroke-dasharray="3 2" marker-end="url(#gantt-export-arrow)" />`;
        }),
      )
      .join('');

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs><marker id="gantt-export-arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M 0 0 L 6 3 L 0 6 z" fill="${primaryColor}" /></marker></defs><rect width="100%" height="100%" fill="${bgColor}" stroke="${borderColor}" />${barRows}${depArrows}</svg>`;
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'gantt-chart.svg';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 100);
  }

  function taskLabel(task: GanttTask): string {
    const start = getEffectiveStartDay(task);
    const dur = getEffectiveDuration(task);
    const range = task.milestone
      ? i18n.t('gantt.milestone', { day: start + 1 })
      : i18n.t('gantt.range', { start: start + 1, end: start + dur });
    const progress = task.progress === undefined ? '' : `, ${i18n.t('gantt.progress', { progress: task.progress })}`;
    const dependencies = task.dependencies?.length
      ? `, ${i18n.t('gantt.dependsOn', { tasks: task.dependencies.join(', ') })}` : '';
    return `${task.title}, ${range}, ${i18n.t(`gantt.${task.status ?? 'planned'}`)}${progress}${dependencies}`;
  }

  function selectTask(task: GanttTask): void {
    if (available) onselecttask?.(task);
  }

  function getStatusBadgeVariant(status?: string) {
    switch (status) {
      case 'completed':
        return 'bg-success/15 text-success border-success/30';
      case 'delayed':
        return 'bg-destructive/15 text-destructive border-destructive/30';
      case 'in_progress':
        return 'bg-primary/15 text-primary border-primary/30';
      default:
        return 'bg-muted text-muted-foreground border-border/40';
    }
  }

  function getBarColor(status?: string) {
    switch (status) {
      case 'completed':
        return 'bg-success text-success-foreground';
      case 'delayed':
        return 'bg-destructive text-destructive-foreground';
      default:
        return 'bg-primary text-primary-foreground';
    }
  }

  const hasTodayIndicator = $derived(
    todayDay !== undefined && Number.isFinite(todayDay) && todayDay >= 0 && todayDay < safeDays,
  );
</script>

<div
  bind:this={rootEl}
  role="region"
  aria-label={ariaLabel ?? i18n.t('gantt.title')}
  aria-busy={loading}
  class={cn('svadmin-gantt space-y-3 rounded-[var(--radius)] border border-border bg-card p-4 text-xs text-foreground leading-[var(--svadmin-leading-body)] shadow-none [&_.svadmin-badge]:rounded-[2px] [&_.svadmin-badge]:text-[length:var(--svadmin-text-caption)] [&_.svadmin-badge]:font-medium [&_.svadmin-badge]:tracking-normal [&_.svadmin-badge]:normal-case [&_[role=button]]:min-h-[var(--svadmin-table-head-h)] [&_[role=group]]:min-h-[var(--svadmin-table-head-h)]', className)}
  onpointermove={handleDragMove}
  onpointerup={commitDragReschedule}
>
  <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-border/60">
    <div class="text-[length:var(--svadmin-text-section)] font-semibold text-foreground">
      {i18n.t('gantt.title')} <span class="text-muted-foreground font-normal tabular-nums">({i18n.t('gantt.summary', { tasks: tasks.length, days: totalDays })})</span>
    </div>
    {#if available && tasks.length > 0 && (showZoomControls || showExportButton)}
      <div class="flex items-center gap-1.5">
        {#if showZoomControls}
          <div class="inline-flex items-center rounded border border-border bg-muted/30 p-0.5" role="group" aria-label={isZh ? '时间刻度' : 'Time scale'}>
            <ZoomIn class="mx-1 h-3 w-3 text-muted-foreground" aria-hidden="true" />
            {#each ['day', 'week', 'month'] as const as scale (scale)}
              <button
                type="button"
                data-gantt-zoom={scale}
                class={cn(
                  'rounded px-2 py-0.5 text-[11px] font-medium transition-colors',
                  activeScale === scale ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
                )}
                onclick={() => { activeScale = scale; }}
              >
                {scale === 'day' ? (isZh ? '日' : 'Day') : scale === 'week' ? (isZh ? '周' : 'Week') : (isZh ? '月' : 'Month')}
              </button>
            {/each}
          </div>
        {/if}
        {#if showExportButton}
          <button
            type="button"
            data-gantt-export="svg"
            class="inline-flex items-center gap-1 rounded border border-border bg-background px-2 py-1 text-[11px] font-medium text-foreground hover:bg-muted transition-colors"
            onclick={exportSvg}
          >
            <Download class="h-3 w-3" aria-hidden="true" />
            <span>SVG</span>
          </button>
        {/if}
      </div>
    {/if}
  </div>

  {#if loading}
    <div role="status">{i18n.t('common.loading')}</div>
  {:else if displayError}
    <div role="alert">{displayError}</div>
    {#if error && onRetry}
      <Button type="button" variant="ghost" size="sm" onclick={onRetry}><RotateCw aria-hidden="true" />{i18n.t('common.retry')}</Button>
    {/if}
  {:else if tasks.length === 0}
    <div role="status">{i18n.t('gantt.noData')}</div>
  {:else}
  <div class="overflow-x-auto rounded-lg border border-border/60">
    <div class="min-w-[700px]">
      <!-- Timeline Header -->
      <div class="svadmin-gantt__head flex min-h-[var(--svadmin-table-head-h)] border-b border-border/60 bg-muted/40 text-[length:var(--svadmin-text-caption)] font-semibold tracking-normal text-muted-foreground [&>div]:min-h-[var(--svadmin-table-head-h)]">
        <div class="w-56 p-2.5 border-e border-border/60 text-start shrink-0">{i18n.t('gantt.task')}</div>
        <div class="flex-1 flex tabular-nums" bind:this={gridEl}>
          {#each days as day (day)}
            <div class="flex-1 p-2 text-center border-e border-border/40 text-[11px] font-mono tabular-nums last:border-e-0">
              {day}
            </div>
          {/each}
        </div>
      </div>

      <!-- Task Rows, Today Indicator & Dependency Arrows -->
      <div class="relative divide-y divide-border/40">
        {#if hasTodayIndicator && todayDay !== undefined}
          {@const todayPct = ((todayDay + 0.5) / Math.max(1, gridTotalDays)) * 100}
          <div
            data-gantt-today
            aria-hidden="true"
            class="pointer-events-none absolute top-0 bottom-0 z-10 border-s-2 border-dashed border-destructive/80"
            style={`left: calc(14rem + (100% - 14rem) * ${(todayPct / 100).toFixed(4)});`}
          >
            <span class="absolute -top-0.5 -translate-x-1/2 rounded bg-destructive px-1 py-0.2 text-[9px] font-semibold text-destructive-foreground">
              {isZh ? '今日' : 'Today'}
            </span>
          </div>
        {/if}

        {#if dependencyPaths.length > 0}
          <svg
            data-gantt-dependencies
            aria-hidden="true"
            class="pointer-events-none absolute top-0 bottom-0 right-0 left-56 z-20 h-full w-[calc(100%-14rem)] overflow-visible"
            viewBox={`0 0 1000 ${Math.max(40, wbsEntries.length * 40)}`}
            preserveAspectRatio="none"
          >
            <defs>
              <marker id="gantt-dep-arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
                <path d="M 0 0 L 6 3 L 0 6 z" fill="var(--primary)" />
              </marker>
            </defs>
            {#each dependencyPaths as dep (dep.id)}
              <path
                d={dep.d}
                fill="none"
                stroke="var(--primary)"
                stroke-width="1.5"
                stroke-dasharray="3 2"
                marker-end="url(#gantt-dep-arrow)"
              />
            {/each}
          </svg>
        {/if}

        {#each wbsEntries as entry (entry.kind === 'group' ? `grp:${entry.category}` : entry.task.id)}
          {#if entry.kind === 'group'}
            {@const isCollapsed = collapsedCategories.has(entry.category)}
            <div class="flex items-center bg-muted/35 h-10 px-2.5 font-semibold text-foreground" data-gantt-wbs-group={entry.category}>
              <button
                type="button"
                data-gantt-toggle-group={entry.category}
                aria-expanded={!isCollapsed}
                class="inline-flex items-center gap-1.5 hover:text-primary"
                onclick={() => toggleWbsCategory(entry.category)}
              >
                {#if isCollapsed}<ChevronRight class="h-3.5 w-3.5" aria-hidden="true" />{:else}<ChevronDown class="h-3.5 w-3.5" aria-hidden="true" />{/if}
                <span>{entry.category}</span>
                <span class="text-[10px] font-normal text-muted-foreground tabular-nums">({entry.count})</span>
              </button>
            </div>
          {:else}
            {@const task = entry.task}
            {@const currentStart = getEffectiveStartDay(task)}
            {@const currentDur = getEffectiveDuration(task)}
            {@const leftPct = (currentStart / Math.max(1, gridTotalDays)) * 100}
            {@const widthPct = (currentDur / Math.max(1, gridTotalDays)) * 100}
            <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
            <div
              role={onselecttask ? 'button' : 'group'}
              tabindex={onselecttask ? 0 : undefined}
              aria-label={taskLabel(task)}
              class="flex items-center hover:bg-muted/20 transition-colors cursor-pointer"
              onclick={() => selectTask(task)}
              onkeydown={(e) => {
                if (onreschedule && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
                  e.preventDefault();
                  const delta = e.key === 'ArrowRight' ? 1 : -1;
                  const next = Math.max(0, Math.min(Math.max(0, safeDays - currentDur), currentStart + delta));
                  dragPreviewDays = { ...dragPreviewDays, [task.id]: next };
                  onreschedule({ task, startDay: next, durationDays: currentDur });
                  return;
                }
                if (onselecttask && (e.key === 'Enter' || e.key === ' ') && !e.repeat && !e.isComposing) {
                  e.preventDefault();
                  selectTask(task);
                }
              }}
            >
              <!-- Task Info Column -->
              <div class="w-56 p-2.5 border-e border-border/60 flex items-center justify-between gap-2 shrink-0">
                <div class="truncate font-medium text-foreground">{task.title}</div>
                {#if task.status}
                  <Badge variant="outline" class={cn('text-[9px] px-1 py-0', getStatusBadgeVariant(task.status))}>
                    {i18n.t(`gantt.${task.status}`)}
                  </Badge>
                {/if}
              </div>

              <!-- Task Bar Grid Area -->
              <div class="flex-1 relative h-10 flex items-center px-1">
                <div class="absolute inset-0 flex pointer-events-none">
                  {#each days as _, idx (idx)}
                    <div class="flex-1 border-e border-border/20 last:border-e-0"></div>
                  {/each}
                </div>

                {#if task.milestone}
                  <span data-gantt-milestone class="text-[var(--svadmin-gantt-chart-milestone-color,var(--warning))]" style={`position: absolute; left: ${leftPct}%; width: 16px; height: 16px;`}>
                    <Diamond aria-hidden="true" size={16} />
                  </span>
                {:else}
                <div
                  class={cn(
                    'svadmin-gantt__bar group relative flex h-6 items-center justify-between overflow-hidden rounded-[2px] px-2 text-[10px] font-medium shadow-none transition-all hover:brightness-110',
                    onreschedule && 'cursor-grab active:cursor-grabbing',
                    getBarColor(task.status)
                  )}
                  data-gantt-bar={task.id}
                  style={`margin-left: ${leftPct}%; width: ${widthPct}%; flex-shrink: 0;`}
                >
                  {#if onreschedule}
                    <div
                      role="slider"
                      tabindex="0"
                      aria-label={isZh ? `调整 ${task.title} 开始日期` : `Reschedule ${task.title}`}
                      aria-valuemin={0}
                      aria-valuemax={Math.max(0, safeDays - currentDur)}
                      aria-valuenow={currentStart}
                      data-gantt-drag={task.id}
                      class="absolute inset-y-0 start-0 end-2 z-20 cursor-grab active:cursor-grabbing"
                      onpointerdown={(e) => startDragReschedule(e, task)}
                    ></div>
                    <div
                      role="slider"
                      tabindex="0"
                      aria-label={isZh ? `调整 ${task.title} 持续天数` : `Resize ${task.title} duration`}
                      aria-valuemin={1}
                      aria-valuemax={Math.max(1, safeDays - currentStart)}
                      aria-valuenow={currentDur}
                      data-gantt-resize={task.id}
                      class="absolute inset-y-0 end-0 w-2 z-30 cursor-ew-resize bg-foreground/20 hover:bg-foreground/40"
                      onpointerdown={(e) => startDragResize(e, task)}
                    ></div>
                  {/if}
                  {#if task.progress !== undefined}
                    <div
                      class="absolute inset-y-0 left-0 bg-foreground/20 pointer-events-none"
                      style={`width: ${task.progress}%;`}
                    ></div>
                  {/if}

                  <span class="truncate relative z-10">{task.title}</span>
                  {#if task.progress !== undefined}
                    <span class="relative z-10 text-[9px] opacity-90 font-mono tabular-nums">{task.progress}%</span>
                  {/if}
                </div>
                {/if}
              </div>
            </div>
          {/if}
        {/each}
      </div>
    </div>
  </div>
  {/if}
</div>
