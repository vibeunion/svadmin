<script lang="ts">
  import { formatGpuiCellValue } from '../field-utils.js';
  import type { DesktopWorkbench } from '../workbench.svelte.js';

  interface Props {
    workbench: DesktopWorkbench;
  }

  let { workbench }: Props = $props();
</script>

<div
  class="show-shell"
  data-svadmin-component="GpuiShowPanel"
  data-svadmin-resource={workbench.activeResourceName ?? ''}
  data-testid="gpui-show-panel"
>
  <div class="show-header">
    <div class="show-title">
      {workbench.activeResource?.label ?? 'Record'} #{String(workbench.activeRecordId ?? '')}
    </div>
    <div class="show-actions">
      <button
        type="button"
        class="btn"
        data-testid="gpui-show-back-btn"
        onclick={() => workbench.backToList()}
      >
        Back
      </button>
      {#if workbench.activeRecord && workbench.activeResource?.canEdit !== false}
        <button
          type="button"
          class="btn btn-primary"
          data-testid="gpui-show-edit-btn"
          onclick={() => workbench.activeRecord && workbench.openEdit(workbench.activeRecord)}
        >
          Edit
        </button>
      {/if}
      {#if workbench.activeRecordId !== null && workbench.activeResource?.canDelete !== false}
        <button
          type="button"
          class="btn btn-danger"
          data-testid="gpui-show-delete-btn"
          onclick={() => workbench.activeRecordId !== null && void workbench.deleteRecord(workbench.activeRecordId)}
        >
          Delete
        </button>
      {/if}
    </div>
  </div>

  <div class="show-body">
    {#each workbench.showFields as field (field.key)}
      <div
        class="detail-row"
        data-svadmin-field={field.key}
        data-testid={`gpui-show-field-${field.key}`}
      >
        <div class="detail-label">{field.label}</div>
        <div class="detail-value">
          {workbench.activeRecord
            ? formatGpuiCellValue(workbench.activeRecord[field.key], field)
            : '—'}
        </div>
      </div>
    {/each}
  </div>
</div>

<style>
  .show-shell {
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

  .show-header {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    padding: 12px 16px;
    border-bottom-width: 1px;
    border-bottom-style: solid;
    border-bottom-color: var(--sv-gpui-border);
  }

  .show-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--sv-gpui-ink);
  }

  .show-actions {
    display: flex;
    flex-direction: row;
    gap: 8px;
  }

  .show-body {
    display: flex;
    flex-direction: column;
    flex: 1;
    padding: 8px 16px;
    overflow-y: auto;
  }

  .detail-row {
    display: flex;
    flex-direction: row;
    align-items: flex-start;
    gap: 16px;
    padding: 10px 0px;
    border-bottom-width: 1px;
    border-bottom-style: solid;
    border-bottom-color: var(--sv-gpui-border);
  }

  .detail-label {
    width: 180px;
    font-size: 12px;
    font-weight: 600;
    color: var(--sv-gpui-muted);
  }

  .detail-value {
    flex: 1;
    font-size: 13px;
    color: var(--sv-gpui-ink);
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
</style>
