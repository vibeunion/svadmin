<script lang="ts">
  import { Badge } from '@svadmin/ui/components/ui/badge/index.js';
  import { cn } from '../utils.js';
  import { useTranslation } from '@svadmin/core/i18n';
  import { GANTT_LIMITS, validateGantt } from '@svadmin/core/gantt';
  import { Diamond, Download, RotateCw, ZoomIn } from '@lucide/svelte';
  import { Button } from '@svadmin/ui/components/ui/button/index.js';

  export type GanttZoomScale = 'day' | 'week' | 'month';

  export interface GanttTask {
    id: string;
    title: string;
    startDay: number; // 0-based offset
    durationDays: number;
    progress?: number; // 0 to 100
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

  let gridEl = $state<HTMLDivElement | null>(null);
  let dragPreviewDays = $state<Record<string, number>>({});
  let dragState = $state<{ taskId: string; originDay: number; durationDays: number; startClientX: number } | null>(null);

  function getEffectiveStartDay(task: GanttTask): number {
    return dragPreviewDays[task.id] ?? task.startDay;
  }

  function startDragReschedule(e: PointerEvent, task: GanttTask) {
    if (!available || !onreschedule) return;
    e.stopPropagation();
    dragState = {
      taskId: task.id,
      originDay: getEffectiveStartDay(task),
      durationDays: task.durationDays,
      startClientX: e.clientX,
    };
  }

  function handleDragMove(e: PointerEvent) {
    if (!dragState || !gridEl || safeDays === 0) return;
    const rect = gridEl.getBoundingClientRect();
    const width = Math.max(1, rect.width);
    const deltaDays = Math.round(((e.clientX - dragState.startClientX) / width) * safeDays);
    const maxStart = Math.max(0, safeDays - dragState.durationDays);
    const nextDay = Math.max(0, Math.min(maxStart, dragState.originDay + deltaDays));
    dragPreviewDays = { ...dragPreviewDays, [dragState.taskId]: nextDay };
  }

  function commitDragReschedule() {
    if (!dragState) return;
    const state = dragState;
    dragState = null;
    const task = tasks.find((t) => t.id === state.taskId);
    const nextDay = dragPreviewDays[state.taskId];
    if (task && nextDay !== undefined && nextDay !== task.startDay) {
      onreschedule?.({ task, startDay: nextDay, durationDays: task.durationDays });
    }
  }

  const dependencyPaths = $derived.by(() => {
    if (safeDays === 0 || tasks.length === 0) return [];
    const indexById = new Map<string, { task: GanttTask; rowIndex: number }>();
    tasks.forEach((t, idx) => indexById.set(t.id, { task: t, rowIndex: idx }));
    const rowH = 40;
    const paths: Array<{ id: string; d: string }> = [];
    tasks.forEach((target, targetIdx) => {
      if (!target.dependencies?.length) return;
      const targetStart = getEffectiveStartDay(target);
      const x2 = (targetStart / safeDays) * 1000;
      const y2 = targetIdx * rowH + rowH / 2;
      for (const depId of target.dependencies) {
        const srcEntry = indexById.get(depId);
        if (!srcEntry) continue;
        const srcStart = getEffectiveStartDay(srcEntry.task);
        const x1 = ((srcStart + (srcEntry.task.milestone ? 0.5 : srcEntry.task.durationDays)) / safeDays) * 1000;
        const y1 = srcEntry.rowIndex * rowH + rowH / 2;
        const midX = x1 <= x2 ? (x1 + x2) / 2 : x1 + 18;
        const d = `M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${midX.toFixed(1)} ${y1.toFixed(1)} L ${midX.toFixed(1)} ${y2.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}`;
        paths.push({ id: `${depId}->${target.id}`, d });
      }
    });
    return paths;
  });

  function exportSvg() {
    if (typeof document === 'undefined' || typeof URL.createObjectURL !== 'function' || safeDays === 0) return;
    const labelW = 180;
    const chartW = 820;
    const rowH = 36;
    const headH = 32;
    const width = labelW + chartW;
    const height = headH + Math.max(1, tasks.length) * rowH + 16;
    const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const barRows = tasks
      .map((t, idx) => {
        const y = headH + idx * rowH;
        const x = labelW + (getEffectiveStartDay(t) / safeDays) * chartW;
        const w = Math.max(6, (t.durationDays / safeDays) * chartW);
        return `<text x="8" y="${y + 22}" font-size="11" fill="currentColor">${esc(t.title)}</text><rect x="${x.toFixed(1)}" y="${y + 8}" width="${w.toFixed(1)}" height="20" rx="4" fill="#3b82f6" opacity="0.85" />`;
      })
      .join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" fill="#ffffff" />${barRows}</svg>`;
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
    const range = task.milestone ? i18n.t('gantt.milestone', { day: task.startDay + 1 })
      : i18n.t('gantt.range', { start: task.startDay + 1, end: task.startDay + task.durationDays });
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
</script>

<div
  role="region"
  aria-label={ariaLabel ?? i18n.t('gantt.title')}
  aria-busy={loading}
  class={cn('svadmin-gantt space-y-3 rounded-[var(--radius)] border border-border bg-card p-4 text-xs shadow-none [&_.svadmin-badge]:rounded-[2px] [&_.svadmin-badge]:text-[length:var(--svadmin-text-caption)] [&_.svadmin-badge]:font-medium [&_.svadmin-badge]:tracking-normal [&_.svadmin-badge]:normal-case [&_[role=button]]:min-h-[var(--svadmin-table-head-h)] [&_[role=group]]:min-h-[var(--svadmin-table-head-h)]', className)}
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

      <!-- Task Rows & Dependency Arrows -->
      <div class="relative divide-y divide-border/40">
        {#if dependencyPaths.length > 0}
          <svg
            data-gantt-dependencies
            aria-hidden="true"
            class="pointer-events-none absolute top-0 bottom-0 right-0 left-56 z-20 h-full w-[calc(100%-14rem)] overflow-visible"
            viewBox={`0 0 1000 ${Math.max(40, tasks.length * 40)}`}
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

        {#each tasks as task (task.id)}
          {@const currentStart = getEffectiveStartDay(task)}
          {@const leftPct = (currentStart / Math.max(1, safeDays)) * 100}
          {@const widthPct = (task.durationDays / Math.max(1, safeDays)) * 100}
          <!-- 只有配置选择回调时才同时启用按钮角色和键盘焦点。 -->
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
                const next = Math.max(0, Math.min(Math.max(0, safeDays - task.durationDays), currentStart + delta));
                dragPreviewDays = { ...dragPreviewDays, [task.id]: next };
                onreschedule({ task, startDay: next, durationDays: task.durationDays });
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
              <!-- Grid vertical guideline background -->
              <div class="absolute inset-0 flex pointer-events-none">
                {#each days as _, idx (idx)}
                  <div class="flex-1 border-e border-border/20 last:border-e-0"></div>
                {/each}
              </div>

              <!-- Bar element -->
              {#if task.milestone}
                <span data-gantt-milestone style={`position: absolute; left: ${leftPct}%; width: 16px; height: 16px;`}>
                  <Diamond aria-hidden="true" size={16} />
                </span>
              {:else}
              <div
                class={cn(
                  'svadmin-gantt__bar relative h-6 flex items-center justify-between rounded-[2px] shadow-none px-2 text-[10px] font-medium overflow-hidden transition-all group hover:brightness-110',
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
                    aria-valuemax={Math.max(0, safeDays - task.durationDays)}
                    aria-valuenow={currentStart}
                    data-gantt-drag={task.id}
                    class="absolute inset-0 z-20 cursor-grab active:cursor-grabbing"
                    onpointerdown={(e) => startDragReschedule(e, task)}
                  ></div>
                {/if}
                <!-- Inner progress fill -->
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
        {/each}

      </div>
    </div>
  </div>
  {/if}
</div>
