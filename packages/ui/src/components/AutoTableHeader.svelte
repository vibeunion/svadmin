<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Download, Plus, Rows, Trash2 } from '@lucide/svelte';
  import type { Filter, ExportFormat, Sort, TaskProvider } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import { definedOptions } from '@svadmin/core/options';
  import { Button } from './ui/button/index.js';
  import BatchActionBar from './BatchActionBar.svelte';
  import ExportButton from './buttons/ExportButton.svelte';
  import AutoTableToolbarTabs from './AutoTableToolbarTabs.svelte';
  import type { AutoTableToolbarTab } from './auto-table-enhancements.js';
  import { copyTableRecord, type BatchSelection, type TableRecord } from './table-contract.js';

  interface Props {
    showHeader: boolean;
    title: string | undefined;
    resourceLabel: string;
    resourceName: string;
    primaryKey: string;
    canExport: boolean;
    canCreate: boolean;
    acEnabled: boolean;
    exportTaskName?: string;
    exportTaskProvider?: TaskProvider;
    exportTaskIdempotencyKey?: string;
    exportFormat: ExportFormat;
    exportMaxItemCount?: number;
    activeFilters: Filter[];
    sorters: Sort[];
    headerActions?: Snippet;
    selectedCount: number;
    allMatchingSelected: boolean;
    deleteBatchPending: boolean;
    deleteBatchActive: boolean;
    tableAlertRender?: Snippet<[{ selectedRowKeys: Array<string | number>; selectedRows: Record<string, unknown>[]; onCleanSelected: () => void }]>;
    tableAlertOptionRender?: Snippet<[{ selectedRowKeys: Array<string | number>; onCleanSelected: () => void }]>;
    pageRecordsData: readonly TableRecord[];
    selectedIds: readonly (string | number)[];
    selectionLabel: string;
    batchActions?: Snippet<[{ selectedIds: (string | number)[]; selection: BatchSelection }]>;
    selectionReady: boolean;
    canSelectAllMatching: boolean;
    matchingTotal: number;
    confirmPending: boolean;
    confirmOpen: boolean;
    canBatchDelete: boolean;
    toolbarTabs?: readonly AutoTableToolbarTab[];
    resolvedActiveToolbarTab?: string;
    onExportCSV: () => void;
    onCreate: () => void;
    onClearSelection: () => void;
    onSelectAllMatching: () => void;
    onBatchDelete: () => void;
    onApplyToolbarTab: (tab: AutoTableToolbarTab) => void;
    batchSelectionSnapshot: () => BatchSelection;
  }

  let {
    showHeader,
    title,
    resourceLabel,
    resourceName,
    primaryKey,
    canExport,
    canCreate,
    acEnabled,
    exportTaskName,
    exportTaskProvider,
    exportTaskIdempotencyKey,
    exportFormat,
    exportMaxItemCount,
    activeFilters,
    sorters,
    headerActions,
    selectedCount,
    allMatchingSelected,
    deleteBatchPending,
    deleteBatchActive,
    tableAlertRender,
    tableAlertOptionRender,
    pageRecordsData,
    selectedIds,
    selectionLabel,
    batchActions,
    selectionReady,
    canSelectAllMatching,
    matchingTotal,
    confirmPending,
    confirmOpen,
    canBatchDelete,
    toolbarTabs,
    resolvedActiveToolbarTab,
    onExportCSV,
    onCreate,
    onClearSelection,
    onSelectAllMatching,
    onBatchDelete,
    onApplyToolbarTab,
    batchSelectionSnapshot,
  }: Props = $props();

  const i18n = useTranslation();
</script>

{#if showHeader}
  <!-- Header -->
  <div class="flex flex-wrap items-center justify-between gap-2">
    <h1 class="text-lg sm:text-xl font-semibold text-foreground">{title ?? resourceLabel}</h1>
    <div class="flex flex-wrap items-center gap-2">
      {#if canExport}
        {#if exportTaskName}
          <ExportButton
            resource={resourceName}
            taskName={exportTaskName}
            {...definedOptions({ taskProvider: exportTaskProvider, taskIdempotencyKey: exportTaskIdempotencyKey, maxItemCount: exportMaxItemCount })}
            format={exportFormat}
            filters={activeFilters}
            sorters={sorters}
            accessControl={{ enabled: acEnabled, hideIfUnauthorized: true }}
          />
        {:else}
          <Button variant="outline" size="sm" onclick={onExportCSV}>
            <Download class="h-4 w-4" data-icon="inline-start" /> {i18n.t("common.export")}
          </Button>
        {/if}
      {/if}
      {#if headerActions}
        {@render headerActions()}
      {/if}
      {#if canCreate}
        <Button onclick={onCreate}>
          <Plus class="h-4 w-4" data-icon="inline-start" /> {i18n.t("common.create")}
        </Button>
      {/if}
    </div>
  </div>
{/if}

{#if selectedCount > 0 || allMatchingSelected || (deleteBatchActive && deleteBatchPending)}
  <div data-svadmin-batch-toolbar>
    {#if tableAlertRender}
      {@const selectedRows = pageRecordsData.filter((r) => selectedIds.includes(r[primaryKey] as string | number)).map(copyTableRecord)}
      {@render tableAlertRender({ selectedRowKeys: [...selectedIds], selectedRows, onCleanSelected: onClearSelection })}
    {:else}
      <BatchActionBar
        {selectedCount}
        selectedLabel={selectionLabel}
        ariaLabel={selectionLabel}
        forceVisible={allMatchingSelected}
        pending={deleteBatchPending}
        onclear={onClearSelection}
      >
        {#if batchActions && selectionReady && selectedCount > 0}
          {@render batchActions({ selectedIds: [...selectedIds], selection: batchSelectionSnapshot() })}
        {/if}
        {#if tableAlertOptionRender && selectedCount > 0}
          {@render tableAlertOptionRender({ selectedRowKeys: [...selectedIds], onCleanSelected: onClearSelection })}
        {/if}
        {#if !allMatchingSelected && canSelectAllMatching && selectedCount < matchingTotal}
          <Button variant="outline" size="sm" disabled={confirmPending || confirmOpen} onclick={onSelectAllMatching}>
            <Rows class="h-3.5 w-3.5" data-icon="inline-start" aria-hidden="true" />
            {i18n.t('common.selectAllMatching', { count: matchingTotal })}
          </Button>
        {/if}
        {#if canBatchDelete}
          <Button
            variant="destructive"
            size="sm"
            class="h-8 text-xs whitespace-nowrap"
            disabled={deleteBatchPending}
            onclick={onBatchDelete}
          >
            <Trash2 class="h-3.5 w-3.5" data-icon="inline-start" aria-hidden="true" /> {i18n.t("common.batchDelete", { count: selectedCount })}
          </Button>
        {/if}
      </BatchActionBar>
    {/if}
  </div>
{/if}

{#if toolbarTabs && toolbarTabs.length > 0}
  <AutoTableToolbarTabs
    tabs={toolbarTabs}
    activeKey={resolvedActiveToolbarTab}
    onchange={onApplyToolbarTab}
  />
{/if}
