<script lang="ts">
  import type { BaseRecord, FieldDefinition } from '@svadmin/core/kernel';
  import type { Snippet } from 'svelte';
  import { readGpuiInputValue } from '../bridge.js';
  import { formatGpuiCellValue, resolveRecordId } from '../field-utils.js';
  import type { DesktopWorkbench } from '../workbench.svelte.js';

  interface CellSlotContext {
    record: BaseRecord;
    field: FieldDefinition;
    formatted: string;
  }

  interface RowActionsSlotContext {
    record: BaseRecord;
    id: string | number | undefined;
  }

  interface Props {
    workbench: DesktopWorkbench;
    cell?: Snippet<[CellSlotContext]> | undefined;
    rowActions?: Snippet<[RowActionsSlotContext]> | undefined;
  }

  let { workbench, cell, rowActions }: Props = $props();

  const primaryKey = $derived(workbench.activeResource?.primaryKey ?? 'id');
  const allPageIds = $derived(
    workbench.rows
      .map((record) => resolveRecordId(record, primaryKey))
      .filter((id): id is string | number => id !== undefined),
  );
  const allSelected = $derived(
    allPageIds.length > 0 && allPageIds.every((id) => workbench.selectedIds.includes(id)),
  );

  function handleSearchInput(event: Event): void {
    void workbench.setSearchQuery(readGpuiInputValue(event));
  }

  function sortIndicator(fieldKey: string): string {
    if (!workbench.sort || workbench.sort.field !== fieldKey) return '';
    return workbench.sort.order === 'asc' ? ' ↑' : ' ↓';
  }
</script>

<div
  class="table-shell"
  data-svadmin-component="GpuiAutoTable"
  data-svadmin-resource={workbench.activeResourceName ?? ''}
  data-testid="gpui-auto-table"
>
  <div class="table-toolbar">
    <div class="toolbar-left">
      <div class="toolbar-title">{workbench.activeResource?.label ?? 'Resources'}</div>
      {#if workbench.dataState === 'refreshing'}
        <div class="refresh-badge" data-testid="gpui-refreshing-badge">Refreshing…</div>
      {/if}
    </div>
    <div class="toolbar-right">
      <input
        class="search-input"
        type="text"
        placeholder="Search records..."
        aria-label="Search records"
        data-testid="gpui-search-input"
        value={workbench.searchQuery}
        oninput={handleSearchInput}
      />
      {#if workbench.selectedIds.length > 0 && workbench.activeResource?.canDelete !== false}
        <button
          type="button"
          class="btn btn-danger"
          data-testid="gpui-delete-selected-btn"
          onclick={() => void workbench.deleteSelected()}
        >
          Delete ({workbench.selectedIds.length})
        </button>
      {/if}
      <button
        type="button"
        class="btn"
        data-testid="gpui-refresh-btn"
        onclick={() => void workbench.refresh()}
      >
        Refresh
      </button>
      {#if workbench.activeResource && workbench.activeResource.canCreate !== false}
        <button
          type="button"
          class="btn btn-primary"
          data-testid="gpui-create-btn"
          onclick={() => workbench.openCreate()}
        >
          Create
        </button>
      {/if}
    </div>
  </div>

  {#if workbench.dataState === 'loading'}
    <div class="state-box" data-testid="gpui-state-loading">
      <div class="state-title">Loading {workbench.activeResource?.label ?? 'data'}…</div>
    </div>
  {:else if workbench.dataState === 'error'}
    <div class="state-box state-error" data-testid="gpui-state-error">
      <div class="state-title">Failed to load records</div>
      <div class="state-desc">{workbench.errorMessage ?? 'Unknown provider error'}</div>
      <button
        type="button"
        class="btn"
        data-testid="gpui-retry-btn"
        onclick={() => void workbench.refresh()}
      >
        Retry
      </button>
    </div>
  {:else if workbench.dataState === 'empty'}
    <div class="state-box" data-testid="gpui-state-empty">
      <div class="state-title">No records found</div>
      <div class="state-desc">
        {workbench.searchQuery
          ? 'Try adjusting or clearing your search query.'
          : 'Create the first record to populate this resource.'}
      </div>
      {#if workbench.activeResource && workbench.activeResource.canCreate !== false && !workbench.searchQuery}
        <button
          type="button"
          class="btn btn-primary"
          data-testid="gpui-empty-create-btn"
          onclick={() => workbench.openCreate()}
        >
          Create {workbench.activeResource.label}
        </button>
      {/if}
    </div>
  {:else}
    <div class="grid-container">
      <div class="grid-header" role="row">
        <div class="col-check">
          <button
            type="button"
            class={allSelected ? 'check-box check-box-on' : 'check-box'}
            aria-label={allSelected ? 'Deselect all rows' : 'Select all rows'}
            data-testid="gpui-select-all"
            onclick={() => workbench.toggleSelectAll()}
          >
            {allSelected ? '✓' : ''}
          </button>
        </div>
        {#each workbench.listFields as field (field.key)}
          <div class="col-cell" data-svadmin-field={field.key}>
            {#if field.sortable !== false}
              <button
                type="button"
                class="col-sort-btn"
                data-testid={`gpui-sort-${field.key}`}
                onclick={() => void workbench.toggleSort(field.key)}
              >
                {field.label}{sortIndicator(field.key)}
              </button>
            {:else}
              <div class="col-label">{field.label}</div>
            {/if}
          </div>
        {/each}
        <div class="col-actions">
          <div class="col-label">Actions</div>
        </div>
      </div>

      <div class="grid-body">
        {#each workbench.rows as record, rowIndex (resolveRecordId(record, primaryKey) !== undefined ? `id:${String(resolveRecordId(record, primaryKey))}` : `idx:${rowIndex}`)}
          {@const rowId = resolveRecordId(record, primaryKey)}
          {@const isSelected = rowId !== undefined && workbench.selectedIds.includes(rowId)}
          <div
            class={isSelected ? 'grid-row grid-row-selected' : 'grid-row'}
            role="row"
            data-svadmin-component="GpuiAutoTableRow"
            data-svadmin-resource={workbench.activeResourceName ?? ''}
            data-testid={`gpui-row-${String(rowId ?? rowIndex)}`}
          >
            <div class="col-check">
              {#if rowId !== undefined}
                <button
                  type="button"
                  class={isSelected ? 'check-box check-box-on' : 'check-box'}
                  aria-label={`Select row ${String(rowId)}`}
                  data-testid={`gpui-select-${String(rowId)}`}
                  onclick={() => workbench.toggleRowSelection(rowId)}
                >
                  {isSelected ? '✓' : ''}
                </button>
              {/if}
            </div>
            {#each workbench.listFields as field (field.key)}
              {@const formatted = formatGpuiCellValue(record[field.key], field)}
              <div
                class="col-cell col-value"
                data-svadmin-field={field.key}
                data-testid={`gpui-cell-${String(rowId ?? rowIndex)}-${field.key}`}
              >
                {#if cell}
                  {@render cell({ record, field, formatted })}
                {:else}
                  <div class="cell-text">{formatted}</div>
                {/if}
              </div>
            {/each}
            <div class="col-actions">
              {#if rowActions}
                {@render rowActions({ record, id: rowId })}
              {:else}
                {#if workbench.activeResource?.canShow !== false}
                  <button
                    type="button"
                    class="row-btn"
                    data-testid={`gpui-show-${String(rowId ?? rowIndex)}`}
                    onclick={() => workbench.openShow(record)}
                  >
                    Show
                  </button>
                {/if}
                {#if workbench.activeResource?.canEdit !== false}
                  <button
                    type="button"
                    class="row-btn"
                    data-testid={`gpui-edit-${String(rowId ?? rowIndex)}`}
                    onclick={() => workbench.openEdit(record)}
                  >
                    Edit
                  </button>
                {/if}
                {#if workbench.activeResource?.canDelete !== false && rowId !== undefined}
                  <button
                    type="button"
                    class="row-btn row-btn-danger"
                    data-testid={`gpui-delete-${String(rowId)}`}
                    onclick={() => void workbench.deleteRecord(rowId)}
                  >
                    Delete
                  </button>
                {/if}
              {/if}
            </div>
          </div>
        {/each}
      </div>
    </div>
  {/if}

  <div class="table-footer">
    <div class="footer-meta" data-testid="gpui-pagination-info">
      Page {workbench.page} of {workbench.totalPages} · {workbench.total} total
    </div>
    <div class="footer-actions">
      <button
        type="button"
        class="btn"
        disabled={workbench.page <= 1}
        data-testid="gpui-prev-page"
        onclick={() => void workbench.setPage(workbench.page - 1)}
      >
        Prev
      </button>
      <button
        type="button"
        class="btn"
        disabled={workbench.page >= workbench.totalPages}
        data-testid="gpui-next-page"
        onclick={() => void workbench.setPage(workbench.page + 1)}
      >
        Next
      </button>
    </div>
  </div>
</div>

<style>
  .table-shell {
    display: flex;
    flex-direction: column;
    flex: 1;
    width: 100%;
    height: 100%;
    background-color: var(--sv-gpui-panel);
    border-width: 1px;
    border-style: solid;
    border-color: var(--sv-gpui-border);
    border-radius: 4px;
    overflow: hidden;
  }

  .table-toolbar {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 12px 16px;
    border-bottom-width: 1px;
    border-bottom-style: solid;
    border-bottom-color: var(--sv-gpui-border);
  }

  .toolbar-left {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 8px;
  }

  .toolbar-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--sv-gpui-ink);
  }

  .refresh-badge {
    padding: 2px 6px;
    font-size: 11px;
    color: var(--sv-gpui-accent-ink);
    background-color: var(--sv-gpui-accent-wash);
    border-width: 1px;
    border-style: solid;
    border-color: var(--sv-gpui-border);
    border-radius: 4px;
  }

  .toolbar-right {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 8px;
  }

  .search-input {
    width: 220px;
    padding: 6px 10px;
    font-size: 13px;
    color: var(--sv-gpui-ink);
    background-color: var(--sv-gpui-bg);
    border-width: 1px;
    border-style: solid;
    border-color: var(--sv-gpui-border);
    border-radius: 4px;
  }

  .btn {
    padding: 6px 12px;
    font-size: 13px;
    color: var(--sv-gpui-ink);
    background-color: var(--sv-gpui-raised);
    border-width: 1px;
    border-style: solid;
    border-color: var(--sv-gpui-border);
    border-radius: 4px;
  }

  .btn:hover {
    background-color: var(--sv-gpui-raised-hover);
  }

  .btn-primary {
    color: var(--sv-gpui-on-accent);
    background-color: var(--sv-gpui-accent);
    border-width: 1px;
    border-style: solid;
    border-color: var(--sv-gpui-accent);
  }

  .btn-danger {
    color: var(--sv-gpui-danger);
    background-color: var(--sv-gpui-danger-wash);
    border-width: 1px;
    border-style: solid;
    border-color: var(--sv-gpui-danger);
  }

  .state-box {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 8px;
    flex: 1;
    padding: 36px 24px;
  }

  .state-error {
    background-color: var(--sv-gpui-danger-wash);
  }

  .state-title {
    font-size: 14px;
    font-weight: 600;
    color: var(--sv-gpui-ink);
  }

  .state-desc {
    font-size: 13px;
    color: var(--sv-gpui-muted);
  }

  .grid-container {
    display: flex;
    flex-direction: column;
    flex: 1;
    overflow: hidden;
  }

  .grid-header {
    display: flex;
    flex-direction: row;
    align-items: center;
    padding: 8px 12px;
    background-color: var(--sv-gpui-bg);
    border-bottom-width: 1px;
    border-bottom-style: solid;
    border-bottom-color: var(--sv-gpui-border);
  }

  .grid-body {
    display: flex;
    flex-direction: column;
    flex: 1;
    overflow-y: auto;
  }

  .grid-row {
    display: flex;
    flex-direction: row;
    align-items: center;
    padding: 8px 12px;
    border-bottom-width: 1px;
    border-bottom-style: solid;
    border-bottom-color: var(--sv-gpui-border);
  }

  .grid-row:hover {
    background-color: var(--sv-gpui-raised);
  }

  .grid-row-selected {
    background-color: var(--sv-gpui-accent-wash);
  }

  .col-check {
    width: 36px;
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: center;
  }

  .check-box {
    width: 18px;
    height: 18px;
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: center;
    font-size: 11px;
    color: var(--sv-gpui-on-accent);
    background-color: var(--sv-gpui-panel);
    border-width: 1px;
    border-style: solid;
    border-color: var(--sv-gpui-border-strong);
    border-radius: 3px;
  }

  .check-box-on {
    background-color: var(--sv-gpui-accent);
    border-width: 1px;
    border-style: solid;
    border-color: var(--sv-gpui-accent);
  }

  .col-cell {
    flex: 1;
    padding-left: 8px;
    padding-right: 8px;
    display: flex;
    flex-direction: row;
    align-items: center;
    overflow: hidden;
  }

  .col-sort-btn {
    padding: 2px 4px;
    font-size: 12px;
    font-weight: 600;
    color: var(--sv-gpui-muted);
    background-color: transparent;
    border-width: 0px;
    border-style: solid;
    border-color: transparent;
    text-align: left;
  }

  .col-sort-btn:hover {
    color: var(--sv-gpui-ink);
  }

  .col-label {
    font-size: 12px;
    font-weight: 600;
    color: var(--sv-gpui-muted);
  }

  .col-value {
    font-size: 13px;
    color: var(--sv-gpui-ink);
  }

  .cell-text {
    font-size: 13px;
    color: var(--sv-gpui-ink);
  }

  .col-actions {
    width: 176px;
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: flex-end;
    gap: 6px;
  }

  .row-btn {
    padding: 4px 8px;
    font-size: 12px;
    color: var(--sv-gpui-ink);
    background-color: var(--sv-gpui-raised);
    border-width: 1px;
    border-style: solid;
    border-color: var(--sv-gpui-border);
    border-radius: 4px;
  }

  .row-btn:hover {
    background-color: var(--sv-gpui-raised-hover);
  }

  .row-btn-danger {
    color: var(--sv-gpui-danger);
    border-width: 1px;
    border-style: solid;
    border-color: var(--sv-gpui-danger);
    background-color: var(--sv-gpui-danger-wash);
  }

  .table-footer {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    padding: 10px 16px;
    background-color: var(--sv-gpui-bg);
    border-top-width: 1px;
    border-top-style: solid;
    border-top-color: var(--sv-gpui-border);
  }

  .footer-meta {
    font-size: 12px;
    color: var(--sv-gpui-muted);
  }

  .footer-actions {
    display: flex;
    flex-direction: row;
    gap: 8px;
  }
</style>
