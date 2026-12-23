<script lang="ts">
  import { Value } from 'typebox/value';
  import { surfaceTable } from '../recipes.js';
  import '../styles.css';
  import CardContent from '@svadmin/ui/components/ui/card/card-content.svelte';
  import CardHeader from '@svadmin/ui/components/ui/card/card-header.svelte';
  import CardTitle from '@svadmin/ui/components/ui/card/card-title.svelte';
  import Card from '@svadmin/ui/components/ui/card/card.svelte';
  import TableBody from '@svadmin/ui/components/ui/table/table-body.svelte';
  import TableCell from '@svadmin/ui/components/ui/table/table-cell.svelte';
  import TableHead from '@svadmin/ui/components/ui/table/table-head.svelte';
  import TableHeader from '@svadmin/ui/components/ui/table/table-header.svelte';
  import TableRow from '@svadmin/ui/components/ui/table/table-row.svelte';
  import Table from '@svadmin/ui/components/ui/table/table.svelte';
  import { styledResourceTablePropsSchema as resourceTablePropsSchema } from '../builtin-schemas.js';
  import type { SurfaceWidgetRendererProps } from '../catalog.js';
  import { projectInteractionRecord } from '../interactions.js';
  import { resolveSurfaceMessages, surfaceErrorMessage } from '../localization.js';
  import { asRecordArray, displayTableValue } from '../widget-data.js';
  import type { JsonObject } from '../types.js';

  let { props, data, locale = 'en-US', messages, onSelectRecord }: SurfaceWidgetRendererProps = $props();
  const activeMessages = $derived(resolveSurfaceMessages(locale, messages));

  const tableProps = $derived(Value.Decode(resourceTablePropsSchema, props));
  const tableClasses = $derived(surfaceTable());
  const records = $derived(data.status === 'ready' ? asRecordArray(data.value) : null);
  const fields = $derived(tableProps.columns.map((column) => column.field));
  const selectable = $derived(onSelectRecord !== undefined);
  const selectLabel = $derived(activeMessages.tableSelect ?? 'Select');

  const stateBaseClass = 'table-state m-0 grid min-h-[var(--svadmin-table-state-height,8rem)] place-items-center text-muted-foreground';

  function selectRecord(record: JsonObject): void {
    if (!onSelectRecord) return;
    const projected = projectInteractionRecord(record, fields);
    if (projected !== null) onSelectRecord(projected);
  }
</script>

<Card class={tableClasses?.root}>
  <CardHeader class={tableClasses?.header}>
    <CardTitle>{tableProps.title}</CardTitle>
  </CardHeader>
  <CardContent class={tableClasses?.content}>
    {#if data.status === 'loading'}
      <div class="{stateBaseClass} table-loading animate-pulse rounded-[4px] bg-muted motion-reduce:animate-none {tableClasses?.state ?? ''}" role="status">{activeMessages.tableLoading}</div>
    {:else if data.status === 'empty'}
      <p class="{stateBaseClass} {tableClasses?.state ?? ''}" role="status">{tableProps.emptyLabel ?? activeMessages.tableNoRecords}</p>
    {:else if data.status === 'error'}
      <p class="{stateBaseClass} {tableClasses?.state ?? ''}" role="alert">{surfaceErrorMessage(data.error, activeMessages, activeMessages.tableUnavailable, activeMessages.tableInvalidData)}</p>
    {:else if data.status === 'ready' && records?.ok}
      <div class="surface-table max-md:[&_[data-slot=table-cell]]:px-1.5 max-md:[&_[data-slot=table-cell]]:whitespace-normal max-md:[&_[data-slot=table-cell]]:[overflow-wrap:anywhere] max-md:[&_[data-slot=table-container]]:overflow-x-visible max-md:[&_[data-slot=table-head]]:px-1.5 max-md:[&_[data-slot=table-head]]:whitespace-normal max-md:[&_[data-slot=table-head]]:[overflow-wrap:anywhere] max-md:[&_[data-slot=table]]:table-fixed">
        <Table aria-label={tableProps.title}>
          <TableHeader>
            <TableRow>
              {#each tableProps.columns as column (column.field)}
                <TableHead class={tableClasses?.head} scope="col">{column.label}</TableHead>
              {/each}
              {#if selectable}
                <TableHead class={tableClasses?.head} scope="col">{selectLabel}</TableHead>
              {/if}
            </TableRow>
          </TableHeader>
          <TableBody>
            {#each records.value as record, index (index)}
              <TableRow>
                {#each tableProps.columns as column (column.field)}
                  <TableCell class={tableClasses?.cell}>{displayTableValue(record[column.field], {
                    format: column.format,
                    locale,
                    messages: activeMessages,
                  })}</TableCell>
                {/each}
                {#if selectable}
                  <TableCell class={tableClasses?.cell}>
                    <button
                      type="button"
                      class="surface-record-select cursor-pointer rounded-[2px] border border-border bg-background px-2 py-0.5 text-xs text-foreground hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                      aria-label="{tableProps.title}: {selectLabel} {index + 1}"
                      onclick={() => selectRecord(record)}
                    >
                      {selectLabel}
                    </button>
                  </TableCell>
                {/if}
              </TableRow>
            {/each}
          </TableBody>
        </Table>
      </div>
    {:else}
      <p class="{stateBaseClass} {tableClasses?.state ?? ''}" role="alert">{records && !records.ok ? activeMessages.tableInvalidData : activeMessages.tableUnavailable}</p>
    {/if}
  </CardContent>
</Card>
