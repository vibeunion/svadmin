<script lang="ts">
  import type { Editor } from '@tiptap/core';
  import {
    TableIcon, Plus, Minus, Trash2,
    MergeIcon, SplitIcon,
    ArrowDownToLine, ArrowRightToLine,
  } from '@lucide/svelte';
  import ToolbarButton, { EDITOR_POPOVER_SURFACE_CLASS } from './ToolbarButton.svelte';
  import { t } from '@svadmin/core';

  let { editor, onclose }: {
    editor: Editor;
    onclose?: () => void;
  } = $props();

  const isInTable = $derived(editor.isActive('table'));

  function insertTable() {
    editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
    onclose?.();
  }

  function addRowBefore() { editor.chain().focus().addRowBefore().run(); }
  function addRowAfter() { editor.chain().focus().addRowAfter().run(); }
  function deleteRow() { editor.chain().focus().deleteRow().run(); }
  function addColumnBefore() { editor.chain().focus().addColumnBefore().run(); }
  function addColumnAfter() { editor.chain().focus().addColumnAfter().run(); }
  function deleteColumn() { editor.chain().focus().deleteColumn().run(); }
  function mergeCells() { editor.chain().focus().mergeCells().run(); }
  function splitCell() { editor.chain().focus().splitCell().run(); }
  function deleteTable() { editor.chain().focus().deleteTable().run(); onclose?.(); }
  function toggleHeaderRow() { editor.chain().focus().toggleHeaderRow().run(); }
</script>

{#if !isInTable}
  <ToolbarButton title={t('editor.table')} onclick={insertTable}>
    <TableIcon />
  </ToolbarButton>
{:else}
  <div class="{EDITOR_POPOVER_SURFACE_CLASS} svadmin-color-picker--table min-w-[180px]">
    <div class="svadmin-table-menu-stack flex flex-col gap-0.5">
      <div class="svadmin-table-menu-heading px-1 py-0.5 text-[11px] font-semibold tracking-wider text-[var(--editor-muted,var(--muted-foreground))] uppercase">
        Rows
      </div>
      <div class="svadmin-table-menu-row flex gap-0.5">
        <ToolbarButton title={t('editor.table.insertRowAbove')} onclick={addRowBefore}>
          <Plus />
        </ToolbarButton>
        <ToolbarButton title={t('editor.table.insertRowBelow')} onclick={addRowAfter}>
          <ArrowDownToLine />
        </ToolbarButton>
        <ToolbarButton title={t('editor.table.deleteRow')} onclick={deleteRow}>
          <Minus />
        </ToolbarButton>
      </div>

      <div class="svadmin-table-menu-heading svadmin-table-menu-heading--spaced mt-1 px-1 py-0.5 text-[11px] font-semibold tracking-wider text-[var(--editor-muted,var(--muted-foreground))] uppercase">
        Columns
      </div>
      <div class="svadmin-table-menu-row flex gap-0.5">
        <ToolbarButton title={t('editor.table.insertColumnLeft')} onclick={addColumnBefore}>
          <Plus />
        </ToolbarButton>
        <ToolbarButton title={t('editor.table.insertColumnRight')} onclick={addColumnAfter}>
          <ArrowRightToLine />
        </ToolbarButton>
        <ToolbarButton title={t('editor.table.deleteColumn')} onclick={deleteColumn}>
          <Minus />
        </ToolbarButton>
      </div>

      <div class="svadmin-table-menu-heading svadmin-table-menu-heading--spaced mt-1 px-1 py-0.5 text-[11px] font-semibold tracking-wider text-[var(--editor-muted,var(--muted-foreground))] uppercase">
        Cells
      </div>
      <div class="svadmin-table-menu-row flex gap-0.5">
        <ToolbarButton title={t('editor.table.mergeCells')} onclick={mergeCells}>
          <MergeIcon />
        </ToolbarButton>
        <ToolbarButton title="Split cell" onclick={splitCell}>
          <SplitIcon />
        </ToolbarButton>
        <ToolbarButton title="Toggle header row" onclick={toggleHeaderRow}>
          <TableIcon />
        </ToolbarButton>
      </div>

      <div class="svadmin-table-menu-divider mt-1 border-t border-[var(--editor-border,var(--border))] pt-1">
        <ToolbarButton title={t('editor.table.deleteTable')} onclick={deleteTable}>
          <Trash2 />
        </ToolbarButton>
      </div>
    </div>
  </div>
{/if}
