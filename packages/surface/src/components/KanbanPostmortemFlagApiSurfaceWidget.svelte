<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeApiEndpointSummary,
    computeFeatureFlagSummary,
    computeIncidentPostmortemSummary,
    computeKanbanSwimlaneSummary,
  } from '../kanban-postmortem-flag-api-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedCardId = $state('');
  let selectedFlagKey = $state('');
  let selectedEndpointId = $state('');
  let methodFilter = $state<string>('ALL');

  function normalizeParamKey(raw: unknown): string {
    if (typeof raw !== 'string') return '';
    return raw.trim().replace(/^\$/u, '');
  }

  function emitParam(paramRaw: unknown, nextVal: string | number | boolean | null): void {
    const key = normalizeParamKey(paramRaw);
    if (!key) return;
    onSubmitValues?.({ [key]: nextVal });
  }

  function priorityBadgeClass(priority: string | undefined): string {
    if (priority === 'p0') return 'bg-destructive/15 text-destructive';
    if (priority === 'p1') return 'bg-warning/15 text-warning';
    if (priority === 'p2') return 'bg-info/15 text-info';
    return 'bg-muted text-muted-foreground';
  }

  function severityBadgeClass(sev: string): string {
    if (sev === 'sev1') return 'bg-destructive/15 text-destructive';
    if (sev === 'sev2') return 'bg-warning/15 text-warning';
    return 'bg-info/15 text-info';
  }

  function actionStatusBadgeClass(status: string): string {
    if (status === 'done') return 'bg-success/15 text-success';
    if (status === 'in-progress') return 'bg-warning/15 text-warning';
    return 'bg-muted text-muted-foreground';
  }

  function httpMethodBadgeClass(method: string): string {
    if (method === 'GET') return 'bg-info/15 text-info';
    if (method === 'POST') return 'bg-success/15 text-success';
    if (method === 'DELETE') return 'bg-destructive/15 text-destructive';
    return 'bg-warning/15 text-warning';
  }

  const title = $derived(typeof props['title'] === 'string' ? props['title'] : '');
</script>

{#if widgetType === 'kanban-swimlane'}
  {@const rawLanes = Array.isArray(props['lanes'])
    ? props['lanes'].filter(
        (
          ln,
        ): ln is {
          id: string;
          label: string;
          wipLimit?: number;
          cards: readonly {
            id: string;
            title: string;
            owner?: string;
            priority?: 'p0' | 'p1' | 'p2' | 'p3';
            blocked?: boolean;
            points?: number;
          }[];
        } =>
          Boolean(
            ln &&
              typeof ln === 'object' &&
              typeof (ln as Record<string, unknown>)['id'] === 'string',
          ),
      )
    : []}
  {@const summary = computeKanbanSwimlaneSummary(
    rawLanes as Parameters<typeof computeKanbanSwimlaneSummary>[0],
  )}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="kanban-swimlane"
    data-widget-id={widgetId}
    data-testid="surface-kanban-swimlane"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <span class="rounded-[2px] bg-muted px-1.5 py-0.5 text-foreground">{summary.totalCards} cards</span>
        {#if summary.totalPoints > 0}
          <span class="rounded-[2px] bg-info/15 px-1.5 py-0.5 text-info">{summary.totalPoints} pts</span>
        {/if}
        {#if summary.blockedCards > 0}
          <span class="rounded-[2px] bg-destructive/15 px-1.5 py-0.5 text-destructive">{summary.blockedCards} blocked</span>
        {/if}
        {#if summary.overWipLaneIds.length > 0}
          <span class="rounded-[2px] bg-warning/15 px-1.5 py-0.5 text-warning">{summary.overWipLaneIds.length} over WIP</span>
        {/if}
      </div>
    </div>

    <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {#each rawLanes as lane (lane.id)}
        {@const overWip = typeof lane.wipLimit === 'number' && lane.cards.length > lane.wipLimit}
        <div
          class="flex min-w-0 flex-col gap-2 rounded-[6px] border p-2.5 {overWip ? 'border-warning bg-warning/5' : 'border-border bg-background'}"
          data-testid="surface-kanban-lane-{widgetId}-{lane.id}"
        >
          <div class="flex items-center justify-between gap-2 border-b border-border pb-1.5">
            <span class="text-xs font-semibold text-foreground">{lane.label}</span>
            <span class="rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums {overWip ? 'bg-warning/15 text-warning' : 'bg-muted text-muted-foreground'}">
              {lane.cards.length}{typeof lane.wipLimit === 'number' ? ` / ${lane.wipLimit} WIP` : ''}
            </span>
          </div>

          <div class="flex flex-col gap-1.5">
            {#each lane.cards as card (card.id)}
              {@const isSelected = selectedCardId === card.id}
              <button
                type="button"
                disabled={!hasParam}
                data-testid="surface-kanban-card-{widgetId}-{card.id}"
                class="flex w-full flex-col gap-1.5 rounded-[4px] border p-2 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : card.blocked ? 'border-destructive/50 bg-destructive/5' : 'border-border bg-card'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
                onclick={() => {
                  if (!hasParam) return;
                  selectedCardId = card.id;
                  emitParam(props['param'], card.id);
                }}
              >
                <div class="flex items-start justify-between gap-1.5">
                  <span class="font-medium text-foreground">{card.title}</span>
                  {#if card.priority}
                    <span class="shrink-0 rounded-[2px] px-1 py-0.5 font-mono text-[10px] font-semibold uppercase {priorityBadgeClass(card.priority)}">{card.priority}</span>
                  {/if}
                </div>
                <div class="flex flex-wrap items-center gap-1.5 font-mono text-[10px] text-muted-foreground">
                  <span>{card.id}</span>
                  {#if card.owner}
                    <span>@{card.owner}</span>
                  {/if}
                  {#if typeof card.points === 'number'}
                    <span class="rounded-[2px] bg-muted px-1 py-px text-foreground">{card.points}pt</span>
                  {/if}
                  {#if card.blocked}
                    <span class="rounded-[2px] bg-destructive/15 px-1 py-px font-semibold text-destructive">BLOCKED</span>
                  {/if}
                </div>
              </button>
            {/each}
          </div>
        </div>
      {/each}
    </div>
  </section>
{:else if widgetType === 'incident-postmortem-card'}
  {@const incidentId = typeof props['incidentId'] === 'string' ? props['incidentId'] : 'INC'}
  {@const severity = typeof props['severity'] === 'string' ? props['severity'] : 'sev3'}
  {@const durationMinutes = typeof props['durationMinutes'] === 'number' ? props['durationMinutes'] : 0}
  {@const rootCause = typeof props['rootCause'] === 'string' ? props['rootCause'] : ''}
  {@const impactSummary = typeof props['impactSummary'] === 'string' ? props['impactSummary'] : ''}
  {@const actionLabel = typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasAction = typeof props['actionParam'] === 'string' && props['actionParam'].length > 0 && actionLabel.length > 0}
  {@const rawActions = Array.isArray(props['actionItems'])
    ? props['actionItems'].filter(
        (
          it,
        ): it is {
          id: string;
          title: string;
          owner?: string;
          status: 'done' | 'in-progress' | 'open';
          dueDate?: string;
        } =>
          Boolean(
            it &&
              typeof it === 'object' &&
              typeof (it as Record<string, unknown>)['id'] === 'string',
          ),
      )
    : []}
  {@const summary = computeIncidentPostmortemSummary(rawActions)}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="incident-postmortem-card"
    data-widget-id={widgetId}
    data-testid="surface-incident-postmortem-card"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-2">
        <span class="rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase {severityBadgeClass(severity)}">{severity}</span>
        <code class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[11px] text-foreground">{incidentId}</code>
        <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      </div>
      <div class="flex items-center gap-2 font-mono text-[11px] tabular-nums">
        <span class="text-muted-foreground">Duration: <strong class="text-foreground">{durationMinutes}m</strong></span>
        <span class="rounded-[2px] bg-success/15 px-1.5 py-0.5 text-success">{summary.completedActions}/{summary.totalActions} ({summary.completionPercent}%)</span>
        {#if hasAction}
          <button
            type="button"
            data-testid="surface-postmortem-action-{widgetId}"
            class="inline-flex h-6 cursor-pointer items-center rounded-[2px] border-0 bg-primary px-2.5 font-sans text-[11px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
            onclick={() => emitParam(props['actionParam'], incidentId)}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </div>

    <div class="grid gap-2 rounded-[4px] border border-border bg-background p-3 text-xs">
      <div>
        <span class="font-semibold text-foreground">Root Cause: </span>
        <span class="text-muted-foreground">{rootCause}</span>
      </div>
      {#if impactSummary}
        <div>
          <span class="font-semibold text-foreground">Impact: </span>
          <span class="text-muted-foreground">{impactSummary}</span>
        </div>
      {/if}
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each rawActions as item (item.id)}
        <li class="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-border/80 bg-background px-2.5 py-1.5 text-xs">
          <div class="flex items-center gap-2">
            <span class="rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase {actionStatusBadgeClass(item.status)}">{item.status}</span>
            <span class="text-foreground">{item.title}</span>
          </div>
          <div class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
            {#if item.owner}<span>@{item.owner}</span>{/if}
            {#if item.dueDate}<span>due {item.dueDate}</span>{/if}
          </div>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'feature-flag-table'}
  {@const environment = typeof props['environment'] === 'string' ? props['environment'] : ''}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const rawFlags = Array.isArray(props['flags'])
    ? props['flags'].filter(
        (
          f,
        ): f is {
          key: string;
          label: string;
          enabled: boolean;
          rolloutPercent: number;
          targetingRule?: string;
          stale?: boolean;
          owner?: string;
        } =>
          Boolean(
            f &&
              typeof f === 'object' &&
              typeof (f as Record<string, unknown>)['key'] === 'string',
          ),
      )
    : []}
  {@const summary = computeFeatureFlagSummary(rawFlags)}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="feature-flag-table"
    data-widget-id={widgetId}
    data-testid="surface-feature-flag-table"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-2">
        <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
        {#if environment}
          <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">{environment}</span>
        {/if}
      </div>
      <div class="flex items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <span class="rounded-[2px] bg-success/15 px-1.5 py-0.5 text-success">{summary.enabledCount}/{summary.totalFlags} on</span>
        {#if summary.canaryCount > 0}
          <span class="rounded-[2px] bg-info/15 px-1.5 py-0.5 text-info">{summary.canaryCount} canary</span>
        {/if}
        {#if summary.staleCount > 0}
          <span class="rounded-[2px] bg-warning/15 px-1.5 py-0.5 text-warning">{summary.staleCount} stale</span>
        {/if}
      </div>
    </div>

    <div class="w-full overflow-x-auto rounded-[4px] border border-border">
      <table class="w-full border-collapse text-xs">
        <thead>
          <tr class="border-b border-border bg-muted/50 text-muted-foreground">
            <th class="px-2.5 py-2 text-start font-medium">Flag</th>
            <th class="px-2.5 py-2 text-start font-medium">State</th>
            <th class="px-2.5 py-2 text-start font-medium">Rollout</th>
            <th class="px-2.5 py-2 text-start font-medium">Targeting</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-border">
          {#each rawFlags as flg (flg.key)}
            {@const isSelected = selectedFlagKey === flg.key}
            <tr class={isSelected ? 'bg-primary/6' : 'bg-background'}>
              <td class="px-2.5 py-2">
                <button
                  type="button"
                  disabled={!hasParam}
                  data-testid="surface-flag-row-{widgetId}-{flg.key}"
                  class="flex flex-col items-start gap-0.5 border-0 bg-transparent p-0 text-start {hasParam ? 'cursor-pointer hover:text-primary' : 'cursor-default'}"
                  onclick={() => {
                    if (!hasParam) return;
                    selectedFlagKey = flg.key;
                    emitParam(props['param'], flg.key);
                  }}
                >
                  <span class="font-medium text-foreground">{flg.label}</span>
                  <div class="flex items-center gap-1.5 font-mono text-[10px] text-muted-foreground">
                    <span>{flg.key}</span>
                    {#if flg.stale}
                      <span class="rounded-[2px] bg-warning/15 px-1 py-px font-semibold text-warning">STALE</span>
                    {/if}
                  </div>
                </button>
              </td>
              <td class="px-2.5 py-2">
                <span class="rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] font-semibold {flg.enabled ? 'bg-success/15 text-success' : 'bg-muted text-muted-foreground'}">
                  {flg.enabled ? 'ENABLED' : 'OFF'}
                </span>
              </td>
              <td class="px-2.5 py-2 font-mono tabular-nums text-foreground">{flg.rolloutPercent}%</td>
              <td class="px-2.5 py-2 font-mono text-[11px] text-muted-foreground">{flg.targetingRule ?? 'all traffic'}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </section>
{:else if widgetType === 'api-endpoint-catalog'}
  {@const serviceVersion = typeof props['serviceVersion'] === 'string' ? props['serviceVersion'] : ''}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const rawEndpoints = Array.isArray(props['endpoints'])
    ? props['endpoints'].filter(
        (
          ep,
        ): ep is {
          id: string;
          method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
          path: string;
          summary?: string;
          authScope?: string;
          p95LatencyMs?: number;
          deprecated?: boolean;
        } =>
          Boolean(
            ep &&
              typeof ep === 'object' &&
              typeof (ep as Record<string, unknown>)['id'] === 'string',
          ),
      )
    : []}
  {@const summary = computeApiEndpointSummary(rawEndpoints)}
  {@const visibleEndpoints = methodFilter === 'ALL' ? rawEndpoints : rawEndpoints.filter((ep) => ep.method === methodFilter)}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="api-endpoint-catalog"
    data-widget-id={widgetId}
    data-testid="surface-api-endpoint-catalog"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-2">
        <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
        {#if serviceVersion}
          <code class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-foreground">{serviceVersion}</code>
        {/if}
      </div>
      <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="HTTP method filter">
        {#each ['ALL', 'GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as m (m)}
          <button
            type="button"
            role="tab"
            aria-selected={methodFilter === m}
            data-testid="surface-api-method-filter-{widgetId}-{m}"
            class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium transition-colors {methodFilter === m ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
            onclick={() => {
              methodFilter = m;
            }}
          >
            {m}
          </button>
        {/each}
      </div>
    </div>

    <div class="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums text-muted-foreground">
      <span>{summary.totalEndpoints} routes ({summary.mutationCount} write)</span>
      {#if summary.maxP95LatencyMs > 0}
        <span>max p95: <strong class="text-foreground">{summary.maxP95LatencyMs}ms</strong></span>
      {/if}
      {#if summary.deprecatedCount > 0}
        <span class="rounded-[2px] bg-warning/15 px-1.5 py-0.5 text-warning">{summary.deprecatedCount} deprecated</span>
      {/if}
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleEndpoints as ep (ep.id)}
        {@const isSelected = selectedEndpointId === ep.id}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-api-endpoint-{widgetId}-{ep.id}"
            class="flex w-full flex-wrap items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedEndpointId = ep.id;
              emitParam(props['param'], ep.id);
            }}
          >
            <div class="flex flex-wrap items-center gap-2">
              <span class="rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] font-semibold {httpMethodBadgeClass(ep.method)}">{ep.method}</span>
              <code class="font-mono text-xs text-foreground {ep.deprecated ? 'line-through opacity-75' : ''}">{ep.path}</code>
              {#if ep.deprecated}
                <span class="rounded-[2px] bg-warning/15 px-1 py-px font-mono text-[10px] font-semibold text-warning">DEPRECATED</span>
              {/if}
              {#if ep.summary}
                <span class="text-muted-foreground">{ep.summary}</span>
              {/if}
            </div>
            <div class="flex items-center gap-2 font-mono text-[11px] tabular-nums text-muted-foreground">
              {#if ep.authScope}
                <span class="rounded-[2px] bg-muted px-1.5 py-0.5">{ep.authScope}</span>
              {/if}
              {#if typeof ep.p95LatencyMs === 'number'}
                <span>p95 {ep.p95LatencyMs}ms</span>
              {/if}
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
