<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeDiffStatSummary,
    computeGanttMilestoneLayout,
    computePermissionMatrixSummary,
  } from '../gantt-transfer-diff-permission-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedTaskId = $state('');
  let assignedKeysOverride = $state<string[] | null>(null);
  let selectedFilePath = $state('');
  let selectedGrantCell = $state('');

  function normalizeParamKey(raw: unknown): string {
    if (typeof raw !== 'string') return '';
    return raw.trim().replace(/^\$/u, '');
  }

  function emitParam(paramRaw: unknown, nextVal: string | number | boolean | null): void {
    const key = normalizeParamKey(paramRaw);
    if (!key) return;
    onSubmitValues?.({ [key]: nextVal });
  }

  function ganttBadgeClass(status: string): string {
    if (status === 'completed') return 'bg-success/15 text-success';
    if (status === 'at-risk') return 'bg-warning/15 text-warning';
    if (status === 'delayed') return 'bg-destructive/15 text-destructive';
    return 'bg-primary/12 text-primary';
  }

  function ganttBarClass(status: string): string {
    if (status === 'completed') return 'bg-success';
    if (status === 'at-risk') return 'bg-warning';
    if (status === 'delayed') return 'bg-destructive';
    return 'bg-primary';
  }

  function diffStatusBadgeClass(status: string): string {
    if (status === 'added') return 'bg-success/15 text-success';
    if (status === 'deleted') return 'bg-destructive/15 text-destructive';
    if (status === 'renamed') return 'bg-info/15 text-info';
    return 'bg-warning/15 text-warning';
  }

  function grantCellClass(effect: string, active: boolean): string {
    const ring = active ? 'ring-1 ring-primary ' : '';
    if (effect === 'allow') return `${ring}bg-success/15 text-success`;
    if (effect === 'conditional') return `${ring}bg-warning/15 text-warning`;
    return `${ring}bg-muted text-muted-foreground`;
  }

  const title = $derived(typeof props['title'] === 'string' ? props['title'] : '');
</script>

{#if widgetType === 'gantt-milestone-track'}
  {@const rawTasks = Array.isArray(props['tasks'])
    ? props['tasks'].filter(
        (
          it,
        ): it is {
          id: string;
          label: string;
          startDay: number;
          durationDays: number;
          progressPercent?: number;
          status?: 'completed' | 'on-track' | 'at-risk' | 'delayed';
          owner?: string;
          milestone?: boolean;
        } =>
          Boolean(
            it &&
              typeof it === 'object' &&
              typeof (it as Record<string, unknown>)['id'] === 'string',
          ),
      )
    : []}
  {@const horizonDays = typeof props['horizonDays'] === 'number' ? props['horizonDays'] : undefined}
  {@const unitLabel = typeof props['unitLabel'] === 'string' && props['unitLabel'] ? props['unitLabel'] : 'd'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const layout = computeGanttMilestoneLayout({ ...(horizonDays !== undefined ? { horizonDays } : {}), tasks: rawTasks })}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="gantt-milestone-track"
    data-widget-id={widgetId}
    data-testid="surface-gantt-milestone-track"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <div class="flex items-center gap-2 text-xs tabular-nums text-muted-foreground">
        <span>Horizon: {layout.totalDays}{unitLabel}</span>
        <span class="rounded-[2px] bg-success/15 px-1.5 py-0.5 text-[11px] font-medium text-success">
          {layout.completedCount}/{layout.bars.length} done
        </span>
        {#if layout.atRiskOrDelayedCount > 0}
          <span class="rounded-[2px] bg-warning/15 px-1.5 py-0.5 text-[11px] font-medium text-warning">
            {layout.atRiskOrDelayedCount} risk
          </span>
        {/if}
      </div>
    </div>
    <div class="flex flex-col gap-2">
      {#each layout.bars as bar (bar.id)}
        {@const isSelected = selectedTaskId === bar.id}
        <button
          type="button"
          disabled={!hasParam}
          data-testid="surface-gantt-task-{widgetId}-{bar.id}"
          class="flex w-full flex-col gap-1.5 rounded-[4px] border px-2.5 py-2 text-start transition-colors {isSelected ? 'border-primary bg-primary/5' : 'border-border/70 bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
          onclick={() => {
            if (!hasParam) return;
            selectedTaskId = bar.id;
            emitParam(props['param'], bar.id);
          }}
        >
          <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div class="flex items-center gap-1.5">
              {#if bar.milestone}
                <span class="text-primary" aria-hidden="true">◆</span>
              {/if}
              <span class="font-medium text-foreground">{bar.label}</span>
              {#if bar.owner}
                <span class="rounded-[2px] bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">{bar.owner}</span>
              {/if}
            </div>
            <div class="flex items-center gap-1.5 tabular-nums">
              <span class="text-[11px] text-muted-foreground">
                {bar.startDay}{unitLabel}–{bar.startDay + bar.durationDays}{unitLabel}
              </span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-medium {ganttBadgeClass(bar.status)}">
                {bar.status} · {bar.progressPercent}%
              </span>
            </div>
          </div>
          <div class="relative h-2.5 w-full overflow-hidden rounded-full bg-muted/70">
            <div
              class="absolute top-0 h-full rounded-full opacity-35 {ganttBarClass(bar.status)}"
              style:left={`${bar.leftPercent}%`}
              style:width={`${bar.widthPercent}%`}
            ></div>
            <div
              class="absolute top-0 h-full rounded-full {ganttBarClass(bar.status)}"
              style:left={`${bar.leftPercent}%`}
              style:width={`${Number(((bar.widthPercent * bar.progressPercent) / 100).toFixed(1))}%`}
            ></div>
          </div>
        </button>
      {/each}
    </div>
  </section>
{:else if widgetType === 'transfer-bucket-card'}
  {@const rawItems = Array.isArray(props['items'])
    ? props['items'].filter(
        (
          it,
        ): it is {
          key: string;
          label: string;
          badge?: string;
          disabled?: boolean;
        } =>
          Boolean(
            it &&
              typeof it === 'object' &&
              typeof (it as Record<string, unknown>)['key'] === 'string',
          ),
      )
    : []}
  {@const defaultKeys = Array.isArray(props['defaultTargetKeys'])
    ? props['defaultTargetKeys'].filter((k): k is string => typeof k === 'string')
    : []}
  {@const activeTargetKeys = assignedKeysOverride ?? defaultKeys}
  {@const targetSet = new Set(activeTargetKeys)}
  {@const sourceItems = rawItems.filter((it) => !targetSet.has(it.key))}
  {@const targetItems = rawItems.filter((it) => targetSet.has(it.key))}
  {@const sourceTitle = typeof props['sourceTitle'] === 'string' && props['sourceTitle'] ? props['sourceTitle'] : 'Available'}
  {@const targetTitle = typeof props['targetTitle'] === 'string' && props['targetTitle'] ? props['targetTitle'] : 'Assigned'}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="transfer-bucket-card"
    data-widget-id={widgetId}
    data-testid="surface-transfer-bucket-card"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <div class="flex items-center gap-1.5">
        <button
          type="button"
          data-testid="surface-transfer-all-{widgetId}"
          class="inline-flex h-6 cursor-pointer items-center rounded-[2px] border border-border bg-muted/50 px-2 text-[11px] font-medium text-foreground transition-colors hover:bg-muted"
          onclick={() => {
            const nextKeys = rawItems
              .filter((it) => !it.disabled || targetSet.has(it.key))
              .map((it) => it.key);
            assignedKeysOverride = nextKeys;
            emitParam(props['param'], nextKeys.join(','));
          }}
        >
          Assign All
        </button>
        <button
          type="button"
          data-testid="surface-transfer-clear-{widgetId}"
          class="inline-flex h-6 cursor-pointer items-center rounded-[2px] border border-border bg-transparent px-2 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onclick={() => {
            const locked = rawItems
              .filter((it) => it.disabled && targetSet.has(it.key))
              .map((it) => it.key);
            assignedKeysOverride = locked;
            emitParam(props['param'], locked.join(','));
          }}
        >
          Clear
        </button>
      </div>
    </div>
    <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div class="flex flex-col gap-1.5 rounded-[4px] border border-border bg-background p-2.5">
        <div class="flex items-center justify-between text-xs font-medium text-muted-foreground">
          <span>{sourceTitle}</span>
          <span class="tabular-nums">{sourceItems.length}</span>
        </div>
        <ul class="m-0 flex list-none flex-col gap-1 p-0">
          {#each sourceItems as item (item.key)}
            <li>
              <button
                type="button"
                disabled={item.disabled}
                data-testid="surface-transfer-add-{widgetId}-{item.key}"
                class="flex w-full cursor-pointer items-center justify-between gap-2 rounded-[2px] border border-transparent bg-card px-2 py-1.5 text-start text-xs text-foreground transition-colors enabled:hover:border-primary/40 enabled:hover:bg-muted/50 disabled:cursor-not-allowed disabled:opacity-50"
                onclick={() => {
                  const next = [...activeTargetKeys, item.key];
                  assignedKeysOverride = next;
                  emitParam(props['param'], next.join(','));
                }}
              >
                <span class="truncate">{item.label}</span>
                <span class="inline-flex shrink-0 items-center gap-1 text-[11px] text-primary">
                  {#if item.badge}
                    <span class="rounded-[2px] bg-muted px-1 py-0.5 text-[10px] text-muted-foreground">{item.badge}</span>
                  {/if}
                  →
                </span>
              </button>
            </li>
          {/each}
        </ul>
      </div>
      <div class="flex flex-col gap-1.5 rounded-[4px] border border-primary/30 bg-primary/5 p-2.5">
        <div class="flex items-center justify-between text-xs font-medium text-foreground">
          <span>{targetTitle}</span>
          <span class="tabular-nums text-primary">{targetItems.length}</span>
        </div>
        <ul class="m-0 flex list-none flex-col gap-1 p-0">
          {#each targetItems as item (item.key)}
            <li>
              <button
                type="button"
                disabled={item.disabled}
                data-testid="surface-transfer-remove-{widgetId}-{item.key}"
                class="flex w-full cursor-pointer items-center justify-between gap-2 rounded-[2px] border border-border bg-card px-2 py-1.5 text-start text-xs text-foreground transition-colors enabled:hover:border-destructive/40 disabled:cursor-not-allowed disabled:opacity-50"
                onclick={() => {
                  const next = activeTargetKeys.filter((k) => k !== item.key);
                  assignedKeysOverride = next;
                  emitParam(props['param'], next.join(','));
                }}
              >
                <span class="truncate font-medium">{item.label}</span>
                <span class="inline-flex shrink-0 items-center gap-1 text-[11px] text-muted-foreground">
                  {#if item.badge}
                    <span class="rounded-[2px] bg-muted px-1 py-0.5 text-[10px]">{item.badge}</span>
                  {/if}
                  ×
                </span>
              </button>
            </li>
          {/each}
        </ul>
      </div>
    </div>
  </section>
{:else if widgetType === 'diff-stat-summary'}
  {@const rawFiles = Array.isArray(props['files'])
    ? props['files'].filter(
        (
          it,
        ): it is {
          path: string;
          additions: number;
          deletions: number;
          status?: 'added' | 'modified' | 'deleted' | 'renamed';
        } =>
          Boolean(
            it &&
              typeof it === 'object' &&
              typeof (it as Record<string, unknown>)['path'] === 'string',
          ),
      )
    : []}
  {@const summary = computeDiffStatSummary(rawFiles)}
  {@const baseRef = typeof props['baseRef'] === 'string' ? props['baseRef'] : ''}
  {@const headRef = typeof props['headRef'] === 'string' ? props['headRef'] : ''}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="diff-stat-summary"
    data-widget-id={widgetId}
    data-testid="surface-diff-stat-summary"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-2">
        <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
        {#if baseRef && headRef}
          <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
            {baseRef}…{headRef}
          </span>
        {/if}
      </div>
      <div class="flex items-center gap-2 font-mono text-xs tabular-nums">
        <span class="text-muted-foreground">{summary.fileCount} files</span>
        <span class="font-semibold text-success">+{summary.totalAdditions}</span>
        <span class="font-semibold text-destructive">-{summary.totalDeletions}</span>
      </div>
    </div>
    <ul class="m-0 flex list-none flex-col divide-y divide-border overflow-hidden rounded-[4px] border border-border p-0">
      {#each summary.entries as entry, idx (entry.path)}
        {@const isSelected = selectedFilePath === entry.path}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-diff-file-{widgetId}-{idx}"
            class="flex w-full flex-wrap items-center justify-between gap-2 px-3 py-2 text-start text-xs transition-colors {isSelected ? 'bg-primary/8' : 'bg-background'} {hasParam ? 'cursor-pointer hover:bg-muted/50' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedFilePath = entry.path;
              emitParam(props['param'], entry.path);
            }}
          >
            <div class="flex min-w-0 items-center gap-2">
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-medium uppercase {diffStatusBadgeClass(entry.status)}">
                {entry.status.slice(0, 1)}
              </span>
              <span class="truncate font-mono text-foreground">{entry.path}</span>
            </div>
            <div class="flex shrink-0 items-center gap-2 font-mono tabular-nums">
              <span class="text-success">+{entry.additions}</span>
              <span class="text-destructive">-{entry.deletions}</span>
              <span class="inline-flex items-center gap-0.5" aria-hidden="true">
                {#each Array.from({ length: entry.addBlocks }) as _, bIdx (`a-${bIdx}`)}
                  <span class="size-2 rounded-[1px] bg-success"></span>
                {/each}
                {#each Array.from({ length: entry.delBlocks }) as _, bIdx (`d-${bIdx}`)}
                  <span class="size-2 rounded-[1px] bg-destructive"></span>
                {/each}
              </span>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'permission-matrix-card'}
  {@const actions = Array.isArray(props['actions'])
    ? props['actions'].filter((a): a is string => typeof a === 'string')
    : []}
  {@const rows = Array.isArray(props['rows'])
    ? props['rows'].filter(
        (
          r,
        ): r is {
          roleId: string;
          roleLabel: string;
          grants: Array<'allow' | 'deny' | 'conditional'>;
        } =>
          Boolean(
            r &&
              typeof r === 'object' &&
              typeof (r as Record<string, unknown>)['roleId'] === 'string',
          ),
      )
    : []}
  {@const summary = computePermissionMatrixSummary({ actions, rows })}
  {@const scopeLabel = typeof props['scopeLabel'] === 'string' ? props['scopeLabel'] : ''}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="permission-matrix-card"
    data-widget-id={widgetId}
    data-testid="surface-permission-matrix-card"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
        {#if scopeLabel}
          <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">{scopeLabel}</span>
        {/if}
      </div>
      <div class="flex items-center gap-1.5 text-[11px] tabular-nums">
        <span class="rounded-[2px] bg-success/15 px-1.5 py-0.5 font-medium text-success">{summary.allowCount} allow</span>
        {#if summary.conditionalCount > 0}
          <span class="rounded-[2px] bg-warning/15 px-1.5 py-0.5 font-medium text-warning">{summary.conditionalCount} cond</span>
        {/if}
        <span class="rounded-[2px] bg-muted px-1.5 py-0.5 text-muted-foreground">{summary.denyCount} deny</span>
      </div>
    </div>
    <div class="w-full overflow-x-auto">
      <table class="w-full border-collapse text-xs">
        <thead>
          <tr class="border-b border-border bg-muted/50 text-muted-foreground">
            <th class="px-2.5 py-2 text-start font-medium">Role</th>
            {#each actions as act (act)}
              <th class="px-2.5 py-2 text-center font-mono font-medium">{act}</th>
            {/each}
          </tr>
        </thead>
        <tbody class="divide-y divide-border">
          {#each rows as row (row.roleId)}
            <tr>
              <td class="px-2.5 py-2 font-medium text-foreground">{row.roleLabel}</td>
              {#each actions as act, actIdx (act)}
                {@const effect = row.grants[actIdx] ?? 'deny'}
                {@const cellKey = `${row.roleId}:${act}`}
                <td class="px-2 py-1.5 text-center">
                  <button
                    type="button"
                    disabled={!hasParam}
                    data-testid="surface-perm-cell-{widgetId}-{row.roleId}-{act}"
                    class="inline-flex min-w-16 items-center justify-center rounded-[2px] border-0 px-2 py-0.5 text-[11px] font-medium transition-colors {grantCellClass(effect, selectedGrantCell === cellKey)} {hasParam ? 'cursor-pointer hover:opacity-85' : 'cursor-default'}"
                    onclick={() => {
                      if (!hasParam) return;
                      selectedGrantCell = cellKey;
                      emitParam(props['param'], cellKey);
                    }}
                  >
                    {effect}
                  </button>
                </td>
              {/each}
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </section>
{/if}
