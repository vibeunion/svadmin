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

  // Kanban local optimistic status overrides keyed by rowKey
  let kanbanStatusOverrides = $state<Record<string, string>>({});

  // Sandbox iframe element & dynamic clamped height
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
</script>

{#if widgetType === 'kanban-board'}
  {@const kb = props as unknown as KanbanBoardWidgetProps}
  {@const keyField = kb.rowKeyField ?? 'id'}
  <section class="svadmin-b2b-widget" data-surface-widget="kanban-board" data-widget-id={widgetId}>
    {#if kb.title}<h3 class="svadmin-b2b-widget__title">{kb.title}</h3>{/if}
    <div class="svadmin-b2b-kanban" role="region" aria-label={kb.title ?? 'Kanban board'}>
      {#each kb.columns as col, colIdx (col.key)}
        {@const laneItems = rows
          .map((row, idx) => ({ row, idx, id: String(row[keyField] ?? idx) }))
          .filter((entry) => (kanbanStatusOverrides[entry.id] ?? String(entry.row[kb.statusField] ?? '')) === col.key)}
        {@const nextCol = kb.columns[colIdx + 1]}
        <div
          class="svadmin-b2b-kanban__lane"
          data-kanban-lane={col.key}
          data-wip-exceeded={col.wipLimit && laneItems.length > col.wipLimit ? 'true' : undefined}
        >
          <header class="svadmin-b2b-kanban__lane-head">
            <strong>{col.label}</strong>
            <span class="svadmin-b2b-badge">
              {laneItems.length}{col.wipLimit ? ` / ${col.wipLimit}` : ''}
            </span>
          </header>
          <div class="svadmin-b2b-kanban__cards">
            {#each laneItems as item (item.id)}
              <div class="svadmin-b2b-kanban__card" data-kanban-card={item.id}>
                <button
                  type="button"
                  class="svadmin-b2b-kanban__card-trigger"
                  onclick={() => onSelectRecord?.(item.row)}
                >
                  <span class="svadmin-b2b-kanban__card-title">{String(item.row[kb.titleField] ?? item.id)}</span>
                  <span class="svadmin-b2b-kanban__card-meta">
                    {#if kb.assigneeField && item.row[kb.assigneeField]}
                      <span>{String(item.row[kb.assigneeField])}</span>
                    {/if}
                    {#if kb.priorityField && item.row[kb.priorityField]}
                      <span class="svadmin-b2b-badge">{String(item.row[kb.priorityField])}</span>
                    {/if}
                  </span>
                </button>
                {#if nextCol}
                  <button
                    type="button"
                    class="svadmin-b2b-kanban__advance"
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
  <section class="svadmin-b2b-widget" data-surface-widget="comparison-matrix" data-widget-id={widgetId}>
    {#if cm.title}<h3 class="svadmin-b2b-widget__title">{cm.title}</h3>{/if}
    <div class="svadmin-b2b-table-wrap">
      <table class="svadmin-b2b-matrix">
        <thead>
          <tr>
            <th scope="col">Attribute</th>
            {#each cm.entities as ent (ent.key)}
              <th scope="col">
                <span>{ent.label}</span>
                {#if ent.badge}<span class="svadmin-b2b-badge">{ent.badge}</span>{/if}
              </th>
            {/each}
          </tr>
        </thead>
        <tbody>
          {#each cm.rows as r, rIdx (`${r.attribute}:${rIdx}`)}
            {@const changed = highlightDiff && isRowDifferent(cm.entities, r.values)}
            <tr data-diff={changed ? 'changed' : 'identical'}>
              <th scope="row">{r.attribute}</th>
              {#each cm.entities as ent (ent.key)}
                {@const cellVal = r.values[ent.key]}
                <td>{cellVal === null || cellVal === undefined ? '—' : String(cellVal)}</td>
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
  <section class="svadmin-b2b-widget" data-surface-widget="calendar-schedule" data-widget-id={widgetId}>
    {#if cs.title}<h3 class="svadmin-b2b-widget__title">{cs.title}</h3>{/if}
    <div class="svadmin-b2b-schedule" role="list">
      {#each normalizedEvents as ev (ev.id)}
        <button
          type="button"
          class="svadmin-b2b-schedule__item"
          data-tone={ev.tone ?? 'neutral'}
          onclick={() => onSelectRecord?.({ id: ev.id, date: ev.date, title: ev.title })}
        >
          <span class="svadmin-b2b-schedule__date">{ev.date}</span>
          <span class="svadmin-b2b-schedule__title">{ev.title}</span>
          {#if ev.timeRange}<span class="svadmin-b2b-badge">{ev.timeRange}</span>{/if}
          {#if ev.assignee}<span class="svadmin-b2b-schedule__assignee">{ev.assignee}</span>{/if}
        </button>
      {/each}
    </div>
  </section>
{:else if widgetType === 'sql-sandbox'}
  {@const sq = props as unknown as SqlSandboxWidgetProps}
  <section class="svadmin-b2b-widget" data-surface-widget="sql-sandbox" data-widget-id={widgetId}>
    <header class="svadmin-b2b-sql__head">
      <div>
        {#if sq.title}<h3 class="svadmin-b2b-widget__title">{sq.title}</h3>{/if}
        <span class="svadmin-b2b-badge">{sq.dialect ?? 'postgres'} · read-only</span>
      </div>
      {#if sq.allowRunAction ?? true}
        <button
          type="button"
          class="svadmin-b2b-btn"
          onclick={() => onSubmitValues?.({ dialect: sq.dialect ?? 'postgres', query: sq.query })}
        >Run Query</button>
      {/if}
    </header>
    <pre class="svadmin-b2b-sql__code"><code>{sq.query}</code></pre>
    {#if sq.explainSummary}
      <p class="svadmin-b2b-sql__explain">{sq.explainSummary}</p>
    {/if}
    {#if rows.length > 0}
      {@const cols = Object.keys(rows[0] ?? {}).slice(0, 8)}
      <div class="svadmin-b2b-table-wrap">
        <table class="svadmin-b2b-matrix">
          <thead>
            <tr>{#each cols as c (c)}<th scope="col">{c}</th>{/each}</tr>
          </thead>
          <tbody>
            {#each rows.slice(0, 10) as row, rIdx (`sql:${rIdx}`)}
              <tr>{#each cols as c (c)}<td>{String(row[c] ?? '—')}</td>{/each}</tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </section>
{:else if widgetType === 'sandbox-artifact'}
  {@const sa = props as unknown as SandboxArtifactWidgetProps}
  <section class="svadmin-b2b-widget" data-surface-widget="sandbox-artifact" data-widget-id={widgetId}>
    <header class="svadmin-b2b-sql__head">
      <h3 class="svadmin-b2b-widget__title">{sa.title}</h3>
      <span class="svadmin-b2b-badge">CSP Sandboxed</span>
    </header>
    <iframe
      bind:this={iframeEl}
      title={sa.title}
      class="svadmin-b2b-sandbox-frame"
      sandbox="allow-scripts"
      referrerpolicy="no-referrer"
      style:height="{dynamicIframeHeight}px"
      srcdoc={buildStrictSandboxArtifactSrcDoc(sa)}
      data-testid="surface-sandbox-iframe-{widgetId}"
    ></iframe>
  </section>
{/if}

<style>
  .svadmin-b2b-widget {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    padding: 1rem;
    border: 1px solid var(--border);
    border-radius: 0.75rem;
    background: var(--card);
    color: var(--foreground);
  }
  .svadmin-b2b-widget__title {
    margin: 0;
    font-size: 0.9375rem;
    font-weight: 600;
  }
  .svadmin-b2b-badge {
    display: inline-flex;
    align-items: center;
    padding: 0.125rem 0.5rem;
    border-radius: 999px;
    border: 1px solid var(--border);
    background: var(--muted, rgba(127, 127, 127, 0.12));
    color: var(--muted-foreground);
    font-size: 0.6875rem;
    font-weight: 500;
  }
  .svadmin-b2b-kanban {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(12.5rem, 1fr));
    gap: 0.75rem;
  }
  .svadmin-b2b-kanban__lane {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    padding: 0.625rem;
    border: 1px solid var(--border);
    border-radius: 0.5rem;
    background: var(--background);
  }
  .svadmin-b2b-kanban__lane[data-wip-exceeded='true'] {
    border-color: var(--destructive);
  }
  .svadmin-b2b-kanban__lane-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 0.8125rem;
  }
  .svadmin-b2b-kanban__cards {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
  .svadmin-b2b-kanban__card {
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
    padding: 0.5rem;
    border: 1px solid var(--border);
    border-radius: 0.375rem;
    background: var(--card);
  }
  .svadmin-b2b-kanban__card-trigger {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.25rem;
    border: none;
    background: transparent;
    color: inherit;
    padding: 0;
    text-align: start;
    cursor: pointer;
  }
  .svadmin-b2b-kanban__card-title {
    font-size: 0.8125rem;
    font-weight: 500;
  }
  .svadmin-b2b-kanban__card-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 0.375rem;
    font-size: 0.6875rem;
    color: var(--muted-foreground);
  }
  .svadmin-b2b-kanban__advance,
  .svadmin-b2b-btn {
    align-self: flex-start;
    border: 1px solid var(--border);
    border-radius: 0.375rem;
    background: var(--background);
    color: var(--foreground);
    padding: 0.1875rem 0.5rem;
    font-size: 0.6875rem;
    cursor: pointer;
  }
  .svadmin-b2b-table-wrap {
    overflow-x: auto;
  }
  .svadmin-b2b-matrix {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.8125rem;
  }
  .svadmin-b2b-matrix th,
  .svadmin-b2b-matrix td {
    padding: 0.5rem 0.625rem;
    border-bottom: 1px solid var(--border);
    text-align: start;
  }
  .svadmin-b2b-matrix tr[data-diff='changed'] {
    background: color-mix(in oklch, var(--primary) 9%, transparent);
  }
  .svadmin-b2b-schedule {
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
  }
  .svadmin-b2b-schedule__item {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
    padding: 0.5rem 0.75rem;
    border: 1px solid var(--border);
    border-radius: 0.5rem;
    background: var(--background);
    color: var(--foreground);
    text-align: start;
    cursor: pointer;
  }
  .svadmin-b2b-schedule__date {
    font-family: ui-monospace, monospace;
    font-size: 0.75rem;
    color: var(--muted-foreground);
  }
  .svadmin-b2b-schedule__title {
    flex: 1 1 auto;
    font-size: 0.8125rem;
    font-weight: 500;
  }
  .svadmin-b2b-schedule__assignee {
    font-size: 0.75rem;
    color: var(--muted-foreground);
  }
  .svadmin-b2b-sql__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
  }
  .svadmin-b2b-sql__code {
    margin: 0;
    padding: 0.75rem;
    border: 1px solid var(--border);
    border-radius: 0.5rem;
    background: var(--background);
    font-family: ui-monospace, monospace;
    font-size: 0.75rem;
    overflow-x: auto;
  }
  .svadmin-b2b-sql__explain {
    margin: 0;
    font-size: 0.75rem;
    color: var(--muted-foreground);
  }
  .svadmin-b2b-sandbox-frame {
    width: 100%;
    border: 1px solid var(--border);
    border-radius: 0.5rem;
    background: var(--background);
  }
  @media (forced-colors: active) {
    .svadmin-b2b-widget,
    .svadmin-b2b-kanban__lane,
    .svadmin-b2b-kanban__card,
    .svadmin-b2b-schedule__item,
    .svadmin-b2b-sandbox-frame {
      border: 1px solid CanvasText;
    }
    .svadmin-b2b-matrix tr[data-diff='changed'] {
      outline: 1px dashed Highlight;
    }
  }
</style>
