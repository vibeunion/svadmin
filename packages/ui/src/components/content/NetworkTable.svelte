<script lang="ts" generics="T extends object">
  import { definedOptions } from '@svadmin/core/options';

  import type { Snippet } from 'svelte';
  import * as Table from '../ui/table/index.js';
  import DataState from './DataState.svelte';
  import type { BlockingDataStateKind } from './DataState.svelte';
  import type { NetworkColumn } from './NetworkTable.types.js';
  interface Props { rows?: T[]; columns: NetworkColumn<T>[]; row?: Snippet<[T]>; state?: BlockingDataStateKind; stateTitle?: string; stateDescription?: string; emptyTitle?: string; emptyDescription?: string; retry?: () => void; retryLabel?: string; loadingLabel?: string; class?: string; }
  let { rows = [], columns, row, state, stateTitle, stateDescription, emptyTitle, emptyDescription, retry, retryLabel, loadingLabel, class: className = '' }: Props = $props();
  const resolvedState = $derived(state ?? (rows.length === 0 ? 'empty' : undefined));
</script>
{#if resolvedState}
  <DataState state={resolvedState} {...definedOptions({ title: stateTitle ?? emptyTitle, description: stateDescription ?? emptyDescription, retry, retryLabel, loadingLabel })} class={className} />
{:else}
<div class={'overflow-x-auto rounded-lg border border-border bg-card ' + className}>
  <Table.Root data-svadmin-datatable class="[.layout-clean-flat_&]:min-w-0 [.layout-clean-flat_&]:table-fixed [.layout-clean-flat_&]:border-separate [.layout-clean-flat_&]:border-spacing-0 lg:[.layout-clean-flat_&]:min-w-[760px]">
    <Table.Header data-svadmin-table-head><Table.Row>{#each columns as column (String(column.key))}<Table.Head>{column.label}</Table.Head>{/each}</Table.Row></Table.Header>
    <Table.Body>
      {#each rows as item, index (String('id' in item ? item.id : index))}
        {#if row}{@render row(item)}{:else}<Table.Row data-svadmin-table-row>{#each columns as column (String(column.key))}<Table.Cell>{String(item[column.key] ?? '')}</Table.Cell>{/each}</Table.Row>{/if}
      {/each}
    </Table.Body>
  </Table.Root>
</div>
{/if}
