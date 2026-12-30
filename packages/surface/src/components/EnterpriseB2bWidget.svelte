<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import type { SurfaceWidgetRendererProps } from '../catalog.js';
  import {
    buildStrictSandboxArtifactSrcDoc,
    parseSandboxArtifactRpcMessage,
    type CalendarScheduleWidgetProps,
    type ComparisonMatrixWidgetProps,
    type KanbanBoardWidgetProps,
    type SandboxArtifactWidgetProps,
    type SqlSandboxWidgetProps,
  } from '../enterprise-b2b-definitions.js';
  import type { JsonObject, JsonPrimitive } from '../types.js';

  let {
    widgetId,
    widgetType,
    props,
    data,
    onSelectRecord,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  const rows = $derived<readonly JsonObject[]>(
    Array.isArray(data) ? (data as readonly JsonObject[]) : [],
  );

  let kanbanStatusOverrides = $state<Record<string, string>>({});

  let iframeEl = $state<HTMLIFrameElement | null>(null);
  let dynamicIframeHeight = $state<number>(
    untrack(() => {
      const h = (props as { heightPx?: number }).heightPx;
      return typeof h === 'number' && Number.isFinite(h) ? Math.max(120, Math.min(960, h)) : 260;
    }),
  );

  function isRowDifferent(
    entities: ComparisonMatrixWidgetProps['entities'],
    values: ComparisonMatrixWidgetProps['rows'][number]['values'],
  ): boolean {
    if (entities.length <= 1) return false;
    const firstKey = entities[0]?.key ?? '';
    const baseline = String(values[firstKey] ?? '');
    return entities.slice(1).some((ent) => String(values[ent.key] ?? '') !== baseline);
  }

  function moveKanbanCard(
    kb: KanbanBoardWidgetProps,
    row: JsonObject,
    rowIdx: number,
    targetColumnKey: string,
  ): void {
    const keyField = kb.rowKeyField ?? 'id';
    const cardId = String(row[keyField] ?? rowIdx);
    kanbanStatusOverrides = { ...kanbanStatusOverrides, [cardId]: targetColumnKey };
    onSubmitValues?.({
      cardId,
      [kb.statusField]: targetColumnKey,
    });
  }

  onMount(() => {
    if (widgetType !== 'sandbox-artifact') return;
    const handleMessage = (event: MessageEvent): void => {
      if (!iframeEl || event.source !== iframeEl.contentWindow) return;
      const sa = props as unknown as SandboxArtifactWidgetProps;
      const parsed = parseSandboxArtifactRpcMessage(event.data, sa.allowedIntents);
      if (!parsed) return;
      if (parsed.kind === 'resize' && parsed.heightPx) {
        dynamicIframeHeight = parsed.heightPx;
      } else if (parsed.kind === 'intent' && parsed.intent) {
        const flatPayload: Record<string, JsonPrimitive> = { intent: parsed.intent };
        for (const [k, v] of Object.entries(parsed.payload ?? {})) {
          if (v === null || typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
            flatPayload[k] = v;
          }
        }
        onSubmitValues?.(flatPayload);
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  });

  const shellClass = 'svadmin-b2b-widget flex flex-col gap-3 rounded-[4px] border border-border bg-card p-4 text-foreground forced-colors:border-[CanvasText]';
  const badgeClass = 'svadmin-b2b-badge inline-flex items-center rounded-full border border-border bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground';
  const smallBtnClass = 'cursor-pointer self-start rounded-[2px] border border-border bg-background px-2 py-0.5 text-[11px] text-foreground hover:bg-muted';
</script>

{#if widgetType === 'kanban-board'}
  {@const kb = props as unknown as KanbanBoardWidgetProps}
  {@const keyField = kb.rowKeyField ?? 'id'}
  <section class={shellClass} data-surface-widget="kanban-board" data-widget-id={widgetId}>
    {#if kb.title}<h3 class="svadmin-b2b-widget__title m-0 text-[15px] font-semibold">{kb.title}</h3>{/if}
    <div class="svadmin-b2b-kanban grid grid-cols-[repeat(auto-fit,minmax(12.5rem,1fr))] gap-3" role="region" aria-label={kb.title ?? 'Kanban board'}>
      {#each kb.columns as col, colIdx (col.key)}
        {@const laneItems = rows
          .map((row, idx) => ({ row, idx, id: String(row[keyField] ?? idx) }))
          .filter((entry) => (kanbanStatusOverrides[entry.id] ?? String(entry.row[kb.statusField] ?? '')) === col.key)}
        {@const nextCol = kb.columns[colIdx + 1]}
        {@const wipExceeded = Boolean(col.wipLimit && laneItems.length > col.wipLimit)}
        <div
          class="svadmin-b2b-kanban__lane flex min-w-[var(--svadmin-kanban-board-lane-width,18rem)] flex-col gap-2 rounded-[4px] border bg-[var(--svadmin-kanban-board-lane-bg,var(--svadmin-fill-1,var(--background)))] p-2.5 forced-colors:border-[CanvasText] {wipExceeded ? 'border-destructive' : 'border-border'}"
          data-kanban-lane={col.key}
          data-wip-exceeded={wipExceeded ? 'true' : undefined}
        >
          <header class="svadmin-b2b-kanban__lane-head flex items-center justify-between text-[13px]">
            <strong>{col.label}</strong>
            <span class={badgeClass}>
              {laneItems.length}{col.wipLimit ? ` / ${col.wipLimit}` : ''}
            </span>
          </header>
          <div class="svadmin-b2b-kanban__cards flex flex-col gap-2">
            {#each laneItems as item (item.id)}
              <div class="svadmin-b2b-kanban__card flex flex-col gap-1.5 rounded-[2px] border border-border bg-[var(--svadmin-kanban-board-card-bg,var(--card))] p-2 forced-colors:border-[CanvasText]" data-kanban-card={item.id}>
                <button
                  type="button"
                  class="svadmin-b2b-kanban__card-trigger flex cursor-pointer flex-col items-start gap-1 border-0 bg-transparent p-0 text-start text-inherit"
                  onclick={() => onSelectRecord?.(item.row)}
                >
                  <span class="svadmin-b2b-kanban__card-title text-[13px] font-medium">{String(item.row[kb.titleField] ?? item.id)}</span>
                  <span class="svadmin-b2b-kanban__card-meta flex flex-wrap gap-1.5 text-[11px] text-muted-foreground">
                    {#if kb.assigneeField && item.row[kb.assigneeField]}
                      <span>{String(item.row[kb.assigneeField])}</span>
                    {/if}
                    {#if kb.priorityField && item.row[kb.priorityField]}
                      <span class={badgeClass}>{String(item.row[kb.priorityField])}</span>
                    {/if}
                  </span>
                </button>
                {#if nextCol}
                  <button
                    type="button"
                    class="svadmin-b2b-kanban__advance {smallBtnClass}"
                    aria-label="Move to {nextCol.label}"
                    onclick={() => moveKanbanCard(kb, item.row, item.idx, nextCol.key)}
                  >Move to {nextCol.label}</button>
                {/if}
              </div>
            {/each}
          </div>
        </div>
      {/each}
    </div>
  </section>
{:else if widgetType === 'comparison-matrix'}
  {@const cm = props as unknown as ComparisonMatrixWidgetProps}
  {@const highlightDiff = cm.highlightDifferences ?? true}
  <section class={shellClass} data-surface-widget="comparison-matrix" data-widget-id={widgetId}>
    {#if cm.title}<h3 class="svadmin-b2b-widget__title m-0 text-[15px] font-semibold">{cm.title}</h3>{/if}
    <div class="svadmin-b2b-table-wrap overflow-x-auto">
      <table class="svadmin-b2b-matrix w-full border-collapse text-[13px]">
        <thead>
          <tr>
            <th scope="col" class="border-b border-border px-2.5 py-2 text-start font-medium text-muted-foreground">Attribute</th>
            {#each cm.entities as ent (ent.key)}
              <th scope="col" class="border-b border-border px-2.5 py-2 text-start font-medium text-foreground">
                <span>{ent.label}</span>
                {#if ent.badge}<span class="ms-1.5 {badgeClass}">{ent.badge}</span>{/if}
              </th>
            {/each}
          </tr>
        </thead>
        <tbody>
          {#each cm.rows as r, rIdx (`${r.attribute}:${rIdx}`)}
            {@const changed = highlightDiff && isRowDifferent(cm.entities, r.values)}
            <tr
              class={changed ? 'bg-primary/10 forced-colors:outline-1 forced-colors:outline-dashed forced-colors:outline-[Highlight]' : ''}
              data-diff={changed ? 'changed' : 'identical'}
            >
              <th scope="row" class="border-b border-border px-2.5 py-2 text-start font-medium">{r.attribute}</th>
              {#each cm.entities as ent (ent.key)}
                {@const cellVal = r.values[ent.key]}
                <td class="border-b border-border px-2.5 py-2 text-start">{cellVal === null || cellVal === undefined ? '—' : String(cellVal)}</td>
              {/each}
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </section>
{:else if widgetType === 'calendar-schedule'}
  {@const cs = props as unknown as CalendarScheduleWidgetProps}
  {@const normalizedEvents = cs.events ?? rows.map((row, idx) => ({
    id: String(row['id'] ?? idx),
    date: String(row[cs.dateField ?? 'date'] ?? ''),
    title: String(row[cs.titleField ?? 'title'] ?? ''),
    timeRange: row['timeRange'] ? String(row['timeRange']) : undefined,
    assignee: cs.assigneeField && row[cs.assigneeField] ? String(row[cs.assigneeField]) : undefined,
    tone: 'neutral' as const,
  }))}
  <section class={shellClass} data-surface-widget="calendar-schedule" data-widget-id={widgetId}>
    {#if cs.title}<h3 class="svadmin-b2b-widget__title m-0 text-[15px] font-semibold">{cs.title}</h3>{/if}
    <div class="svadmin-b2b-schedule flex flex-col gap-1.5" role="list">
      {#each normalizedEvents as ev (ev.id)}
        <button
          type="button"
          class="svadmin-b2b-schedule__item flex cursor-pointer flex-wrap items-center gap-2 rounded-[4px] border border-border bg-background px-3 py-2 text-start text-foreground hover:bg-muted/40 forced-colors:border-[CanvasText]"
          data-tone={ev.tone ?? 'neutral'}
          onclick={() => onSelectRecord?.({ id: ev.id, date: ev.date, title: ev.title })}
        >
          <span class="svadmin-b2b-schedule__date font-mono text-xs text-muted-foreground">{ev.date}</span>
          <span class="svadmin-b2b-schedule__title flex-1 text-[13px] font-medium">{ev.title}</span>
          {#if ev.timeRange}<span class={badgeClass}>{ev.timeRange}</span>{/if}
          {#if ev.assignee}<span class="svadmin-b2b-schedule__assignee text-xs text-muted-foreground">{ev.assignee}</span>{/if}
        </button>
      {/each}
    </div>
  </section>
{:else if widgetType === 'sql-sandbox'}
  {@const sq = props as unknown as SqlSandboxWidgetProps}
  <section class={shellClass} data-surface-widget="sql-sandbox" data-widget-id={widgetId}>
    <header class="svadmin-b2b-sql__head flex items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-2">
        {#if sq.title}<h3 class="svadmin-b2b-widget__title m-0 text-[15px] font-semibold">{sq.title}</h3>{/if}
        <span class={badgeClass}>{sq.dialect ?? 'postgres'} · read-only</span>
      </div>
      {#if sq.allowRunAction ?? true}
        <button
          type="button"
          class="svadmin-b2b-btn {smallBtnClass}"
          onclick={() => onSubmitValues?.({ dialect: sq.dialect ?? 'postgres', query: sq.query })}
        >Run Query</button>
      {/if}
    </header>
    <pre class="svadmin-b2b-sql__code m-0 overflow-x-auto rounded-[2px] border border-border bg-background p-3 font-mono text-xs"><code>{sq.query}</code></pre>
    {#if sq.explainSummary}
      <p class="svadmin-b2b-sql__explain m-0 text-xs text-muted-foreground">{sq.explainSummary}</p>
    {/if}
    {#if rows.length > 0}
      {@const cols = Object.keys(rows[0] ?? {}).slice(0, 8)}
      <div class="svadmin-b2b-table-wrap overflow-x-auto">
        <table class="svadmin-b2b-matrix w-full border-collapse text-[13px]">
          <thead>
            <tr>{#each cols as c (c)}<th scope="col" class="border-b border-border px-2.5 py-2 text-start font-medium text-muted-foreground">{c}</th>{/each}</tr>
          </thead>
          <tbody>
            {#each rows.slice(0, 10) as row, rIdx (`sql:${rIdx}`)}
              <tr>{#each cols as c (c)}<td class="border-b border-border px-2.5 py-2 text-start">{String(row[c] ?? '—')}</td>{/each}</tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </section>
{:else if widgetType === 'sandbox-artifact'}
  {@const sa = props as unknown as SandboxArtifactWidgetProps}
  <section class={shellClass} data-surface-widget="sandbox-artifact" data-widget-id={widgetId}>
    <header class="svadmin-b2b-sql__head flex items-center justify-between gap-2">
      <h3 class="svadmin-b2b-widget__title m-0 text-[15px] font-semibold">{sa.title}</h3>
      <span class={badgeClass}>CSP Sandboxed</span>
    </header>
    <iframe
      bind:this={iframeEl}
      title={sa.title}
      class="svadmin-b2b-sandbox-frame w-full rounded-[4px] border border-border bg-background forced-colors:border-[CanvasText]"
      sandbox="allow-scripts"
      referrerpolicy="no-referrer"
      style:height="{dynamicIframeHeight}px"
      srcdoc={buildStrictSandboxArtifactSrcDoc(sa)}
      data-testid="surface-sandbox-iframe-{widgetId}"
    ></iframe>
  </section>
{/if}
