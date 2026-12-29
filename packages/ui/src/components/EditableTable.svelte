<script module lang="ts">
  export type {
    EditableActionRenderContext, EditableDynamicPropContext, EditableRecordCreatorProps, EditableRowForm,
    EditableStickyMetaItem, EditableSummaryCell, EditableTableColumn, EditableTableEditor,
  } from './editable-table-helpers.js';
</script>

<script lang="ts">
  import { untrack } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { Button } from './ui/button/index.js';
  import { Plus, Trash2, Save, Loader2, Pencil, Check, X, GripVertical, Undo2, Redo2 } from '@lucide/svelte';
  import { resolveSemanticAnatomy } from '../semantic-anatomy.js';
  import { useComponentConfig } from './component-config.js';
  import { componentText } from './component-messages.js';
  import { observeHorizontalScrollEdges } from './auto-table-helpers.js';
  import EditableTableCell from './EditableTableCell.svelte';
  import {
    computeEditableStickyMeta,
    createEditableRowForm,
    getEditableRowId,
    isEditableCellInRange,
    isEditableColumnCellEditable,
    resolveEditableDynamicProps,
    resolveEditableSummaryCells,
    serializeEditableRangeToTsv,
    validateEditableRowSync,
    type EditableCellRange,
  } from './editable-table-helpers.js';
  import {
    applyCancelEditableTableRow,
    applyExternalEditableRowValidation,
    buildNewEditableTableRow,
    fillDownEditableColumnRange,
    findNextEditableTableCell,
    focusEditableTableCellControl,
    mergeMatrixPasteErrors,
    reorderEditableTableRows,
    resolveEditableClipboardPaste,
    revalidateEditableRowsSync,
    stripEditableErrorsForRow,
    type EditableTableProps,
    type EditableValidationMessages,
  } from './editable-table-runtime.js';
  import {
    createEditableTableHistory,
    resolveEditableHistoryShortcut,
    type EditableHistoryLabel,
    type EditableHistoryMeta,
  } from './editable-table-history.js';
  import {
    computeEditableRowScrollOffset,
    computeEditableVirtualWindow,
    validateAllEditableTableRows,
    type ValidateAllEditableRowsReport,
  } from '../editable-table-virtual.js';
  import { cn } from '../utils.js';

  let {
    data = $bindable([]),
    editableKeys = $bindable<Array<string | number>>([]),
    class: className = '',
    ...p
  }: EditableTableProps = $props();

  const title = $derived(p.title);
  const columns = $derived(p.columns);
  const rowKey = $derived(p.rowKey ?? 'id');
  const allowAdd = $derived(p.allowAdd ?? true);
  const allowDelete = $derived(p.allowDelete ?? true);
  const maxLength = $derived(p.maxLength);
  const editableMode = $derived(p.editableMode ?? 'always');
  const cellTrigger = $derived(p.cellTrigger ?? 'click');
  const recordCreatorProps = $derived(p.recordCreatorProps);
  const dragSortKey = $derived(p.dragSortKey);
  const actionRender = $derived(p.actionRender);
  const summary = $derived(p.summary);
  const summaryColumns = $derived(p.summaryColumns);
  const onsave = $derived(p.onsave);
  const rangeSelection = $derived(p.rangeSelection ?? true);
  const enableMatrixPaste = $derived(p.enableMatrixPaste ?? true);
  const virtual = $derived(Boolean(p.virtual));
  const virtualRowHeight = $derived(p.virtualRowHeight ?? 44);
  const virtualViewportHeight = $derived(p.virtualViewportHeight ?? 420);
  const editor = $derived(p.editor);
  const historyEnabled = $derived(p.history !== false && !editor);
  const initialMaxHistory = untrack(() => p.maxHistory);
  const historyStack = createEditableTableHistory({
    initialRows: untrack(() => data),
    ...(initialMaxHistory !== undefined ? { maxDepth: initialMaxHistory } : {}),
  });

  const rows = $derived(editor ? editor.rows : data);
  const i18n = useTranslation();
  const config = useComponentConfig();
  const slotMap = $derived(resolveSemanticAnatomy({ component: 'EditableTable', props: { editableMode, count: rows.length, allowAdd, allowDelete }, baseStyles: { root: p.style }, configClassNames: config.semanticClassNames, configStyles: config.semanticStyles, classNames: p.classNames, styles: p.styles }));
  const isZhLocale = $derived((i18n.locale ?? '').toLowerCase().startsWith('zh'));

  let isSaving = $state(false);
  let rowSnapshots = $state<Record<string, Record<string, unknown>>>({});
  let unsavedNewRowKeys = $state<Record<string, boolean>>({});
  let editingCell = $state<{ rowKey: string | number; colKey: string; prevValue: unknown } | null>(null);
  let selectedRange = $state<EditableCellRange | null>(null);
  let dragSourceIndex = $state<number | null>(null);
  let dragOverIndex = $state<number | null>(null);
  let dragDropPosition = $state<'before' | 'after' | null>(null);
  let validationErrors = $state<Record<string, string>>({});
  let rowLevelErrors = $state<Record<string, string>>({});
  let editorAlertMessage = $state<string | null>(null);
  let historyTick = $state(0);
  const historyCan = $derived.by(() => {
    void historyTick;
    return {
      undo: historyEnabled && historyStack.canUndo(),
      redo: historyEnabled && historyStack.canRedo(),
    };
  });

  function recordHistory(nextData: Record<string, unknown>[], label: EditableHistoryLabel, meta?: EditableHistoryMeta): void {
    if (!historyEnabled) return;
    historyStack.record(nextData, label, meta);
    historyTick += 1;
  }

  const effectiveDraggableRows = $derived((p.draggableRows ?? false) || Boolean(dragSortKey));
  const hasLeadingDragCol = $derived(effectiveDraggableRows && !dragSortKey);
  const hasActionsCol = $derived(
    Boolean(allowDelete || (editableMode !== 'always' && editableMode !== 'cell') || actionRender),
  );
  const maxLengthReached = $derived(maxLength !== undefined && rows.length >= maxLength);
  const creatorEnabled = $derived(recordCreatorProps === false ? false : allowAdd);
  const creatorPosition = $derived(
    typeof recordCreatorProps === 'object' ? (recordCreatorProps.position ?? 'bottom') : 'bottom',
  );
  const creatorText = $derived(
    typeof recordCreatorProps === 'object' && recordCreatorProps.text
      ? recordCreatorProps.text
      : componentText(i18n, i18n.locale, 'editableTable.addRow'),
  );
  const stickyMeta = $derived(computeEditableStickyMeta(columns, { hasLeadingDragCol }));
  const getRowId = (row: Record<string, unknown>, rowIndex: number) => getEditableRowId(row, rowKey, rowIndex);
  const getRowForm = (rowIndex: number) => createEditableRowForm(rowIndex, () => rows, updateCell);

  function validationMessages(): EditableValidationMessages {
    return {
      required: (label: string) => componentText(i18n, i18n.locale, 'editableTable.required', { label }),
      min: (m: number) => componentText(i18n, i18n.locale, 'form.minValue').replace('{min}', String(m)),
      max: (m: number) => componentText(i18n, i18n.locale, 'form.maxValue').replace('{max}', String(m)),
      pattern: componentText(i18n, i18n.locale, 'form.validationFailed'),
    };
  }

  function validateRowSync(row: Record<string, unknown>, rowIndex: number): boolean {
    const result = validateEditableRowSync(columns, row, rowIndex, rowKey, validationErrors, validationMessages(), getRowForm);
    validationErrors = result.errors;
    return result.valid;
  }

  function applyHistoryRows(nextRows: Record<string, unknown>[] | null): boolean {
    if (!nextRows) return false;
    data = nextRows;
    p.onchange?.(nextRows);
    editingCell = null;
    selectedRange = null;
    rowSnapshots = {};
    unsavedNewRowKeys = {};
    const report = revalidateEditableRowsSync({
      rows: nextRows, columns, rowKey, messages: validationMessages(), initialErrors: validationErrors,
    });
    validationErrors = report.errors;
    rowLevelErrors = {};
    historyTick += 1;
    return true;
  }

  export function undo(): boolean {
    if (!historyEnabled) return false;
    return applyHistoryRows(historyStack.undo());
  }

  export function redo(): boolean {
    if (!historyEnabled) return false;
    return applyHistoryRows(historyStack.redo());
  }

  export function canUndo(): boolean {
    return historyCan.undo;
  }

  export function canRedo(): boolean {
    return historyCan.redo;
  }

  export function clearHistory(): void {
    historyStack.clear();
    historyTick += 1;
  }

  function handleTableKeydown(event: KeyboardEvent): void {
    if (!historyEnabled) return;
    const action = resolveEditableHistoryShortcut(event);
    if (action === 'undo') {
      if (undo()) event.preventDefault();
    } else if (action === 'redo') {
      if (redo()) event.preventDefault();
    }
  }

  async function validateRow(row: Record<string, unknown>, rowIndex: number): Promise<boolean> {
    const syncValid = validateRowSync(row, rowIndex);
    const key = getRowId(row, rowIndex);
    const verdict = p.validateRow ? await p.validateRow(key, row, rowIndex) : undefined;
    const merged = applyExternalEditableRowValidation({
      syncValid,
      idKey: String(key),
      verdict,
      validationErrors,
      rowLevelErrors,
    });
    validationErrors = merged.validationErrors;
    rowLevelErrors = merged.rowLevelErrors;
    return merged.valid;
  }

  let virtualScrollTop = $state(0);
  const virtualWindow = $derived(computeEditableVirtualWindow({
    totalRows: rows.length,
    scrollTop: virtualScrollTop,
    viewportHeight: virtualViewportHeight,
    rowHeight: virtualRowHeight,
    overscan: p.virtualOverscan,
    enabled: virtual,
  }));
  const renderedRowEntries = $derived(
    virtualWindow.enabled
      ? rows.slice(virtualWindow.startIndex, virtualWindow.endIndex).map((row, idx) => ({ row, rowIndex: virtualWindow.startIndex + idx }))
      : rows.map((row, rowIndex) => ({ row, rowIndex })),
  );

  export function scrollToRow(targetRowIndex: number, align: 'start' | 'center' = 'center'): void {
    if (targetRowIndex < 0 || targetRowIndex >= rows.length) return;
    const nextTop = computeEditableRowScrollOffset(targetRowIndex, virtualRowHeight, virtualViewportHeight, align);
    virtualScrollTop = nextTop;
    if (scrollHostEl) scrollHostEl.scrollTop = nextTop;
  }

  export async function validateAllRowsDetailed(): Promise<ValidateAllEditableRowsReport> {
    const report = await validateAllEditableTableRows({
      rows,
      columns,
      rowKey,
      ...(p.validateRow ? { validateRow: p.validateRow } : {}),
      messages: validationMessages(),
    });
    validationErrors = report.cellErrors;
    rowLevelErrors = report.rowErrors;
    if (!report.valid && report.firstInvalidRowIndex !== null) {
      scrollToRow(report.firstInvalidRowIndex, 'center');
      if (report.firstInvalidRowKey !== null && report.firstInvalidColKey) {
        focusEditableTableCellControl(report.firstInvalidRowKey, report.firstInvalidColKey);
      }
    }
    return report;
  }

  export async function validateAllRows(): Promise<boolean> {
    const report = await validateAllRowsDetailed();
    return report.valid;
  }

  function clearErrorsForRow(idKey: string): void {
    const stripped = stripEditableErrorsForRow(idKey, validationErrors, rowLevelErrors);
    validationErrors = stripped.validationErrors;
    rowLevelErrors = stripped.rowLevelErrors;
  }

  function isRowEditing(row: Record<string, unknown>, rowIndex: number): boolean {
    if (editableMode === 'always') return true;
    if (editableMode === 'cell') return false;
    return editableKeys.includes(getRowId(row, rowIndex));
  }

  function startEditRow(row: Record<string, unknown>, rowIndex: number) {
    const key = getRowId(row, rowIndex);
    if (editableMode === 'single' && editableKeys.length > 0 && !editableKeys.includes(key)) {
      editorAlertMessage =
        p.onlyOneLineEditorAlertMessage ?? (isZhLocale ? '只能同时编辑一行' : 'Only one row can be edited at a time');
      return;
    }
    editorAlertMessage = null;
    rowSnapshots = { ...rowSnapshots, [String(key)]: { ...row } };
    if (editableMode === 'single') editableKeys = [key];
    else if (!editableKeys.includes(key)) editableKeys = [...editableKeys, key];
  }

  function navigateEditableCell(
    currentRowIndex: number,
    currentColIndex: number,
    direction: 'next' | 'prev' | 'down' | 'up',
  ): void {
    const next = findNextEditableTableCell({ rows, columns, rowKey, currentRowIndex, currentColIndex, direction });
    editingCell = next;
    if (next) focusEditableTableCellControl(next.rowKey, next.colKey);
  }

  async function saveSingleRow(row: Record<string, unknown>, rowIndex: number) {
    if (!(await validateRow(row, rowIndex))) return;
    const key = getRowId(row, rowIndex);
    try {
      await p.onRowSave?.(key, row, rowIndex);
      if (unsavedNewRowKeys[String(key)]) {
        const { [String(key)]: _drop, ...rest } = unsavedNewRowKeys;
        unsavedNewRowKeys = rest;
      }
      editableKeys = editableKeys.filter((k) => k !== key);
      editorAlertMessage = null;
    } catch (err) {
      rowLevelErrors = {
        ...rowLevelErrors,
        [String(key)]:
          err instanceof Error && err.message ? err.message : componentText(i18n, i18n.locale, 'editableTable.saveFailed'),
      };
    }
  }

  function cancelEditRow(row: Record<string, unknown>, rowIndex: number) {
    const key = getRowId(row, rowIndex);
    const sKey = String(key);
    clearErrorsForRow(sKey);
    const outcome = applyCancelEditableTableRow({ row, rowIndex, sKey, unsavedNewRowKeys, rowSnapshots, editor, data });
    unsavedNewRowKeys = outcome.unsavedNewRowKeys;
    if (outcome.nextData) {
      data = outcome.nextData;
      p.onchange?.(outcome.nextData);
    }
    editableKeys = editableKeys.filter((k) => k !== key);
    editorAlertMessage = null;
    p.onRowCancel?.(key, row, rowIndex);
  }

  function updateCell(rowIndex: number, columnKey: string, value: unknown) {
    if (editor?.onCell) {
      editor.onCell(rowIndex, columnKey, value);
      validateRowSync({ ...(rows[rowIndex] ?? {}), [columnKey]: value }, rowIndex);
      return;
    }
    const nextData = [...data];
    const updatedRow = { ...nextData[rowIndex], [columnKey]: value };
    nextData[rowIndex] = updatedRow;
    recordHistory(nextData, 'cell', { rowKey: getRowId(updatedRow, rowIndex), colKey: columnKey });
    data = nextData;
    validateRowSync(updatedRow, rowIndex);
    p.onchange?.(nextData);
  }

  function handleCellTsvPaste(event: ClipboardEvent, startRowIdx: number, startColIdx: number): void {
    const pasted = resolveEditableClipboardPaste({
      event, rows, columns, startRowIdx, startColIdx, enableMatrixPaste,
      autoAppendRows: (p.autoAppendOnPaste ?? true) && allowAdd, rowKey, maxLength,
    });
    if (!pasted) return;
    if (editor?.onCell) {
      for (const cell of pasted.appliedCells) editor.onCell(cell.rowIndex, cell.colKey, cell.value);
    } else {
      recordHistory(pasted.nextRows, 'paste');
      data = pasted.nextRows;
      p.onchange?.(pasted.nextRows);
    }
    if (pasted.matrixErrors.length > 0) {
      validationErrors = mergeMatrixPasteErrors(
        validationErrors,
        { nextRows: pasted.nextRows, errors: pasted.matrixErrors },
        getRowId,
      );
    }
    for (const rIdx of new Set(pasted.appliedCells.map((c) => c.rowIndex))) {
      const r = pasted.nextRows[rIdx];
      if (r) validateRowSync(r, rIdx);
    }
  }

  function handleCellRangeCopy(event: ClipboardEvent): void {
    if (!rangeSelection || !selectedRange) return;
    if (selectedRange.start.rowIndex === selectedRange.end.rowIndex && selectedRange.start.colIndex === selectedRange.end.colIndex)
      return;
    event.preventDefault();
    event.clipboardData?.setData('text/plain', serializeEditableRangeToTsv(rows, columns, selectedRange));
  }

  export function fillDownRange(startRowIndex: number, endRowIndex: number, startColIndex: number, endColIndex = startColIndex): number {
    const filled = fillDownEditableColumnRange({
      rows,
      columns,
      startRowIndex,
      endRowIndex,
      startColIndex,
      endColIndex,
    });
    if (filled.appliedCells.length === 0) return 0;
    if (editor?.onCell) {
      for (const cell of filled.appliedCells) editor.onCell(cell.rowIndex, cell.colKey, cell.value);
    } else {
      recordHistory(filled.nextRows, 'fill-down');
      data = filled.nextRows;
      p.onchange?.(filled.nextRows);
    }
    for (const rIdx of new Set(filled.appliedCells.map((c) => c.rowIndex))) {
      const r = filled.nextRows[rIdx];
      if (r) validateRowSync(r, rIdx);
    }
    return filled.appliedCells.length;
  }

  function handleCellFillDownKeydown(event: KeyboardEvent, fallbackRowIdx: number, fallbackColIdx: number): void {
    if (!((event.ctrlKey || event.metaKey) && (event.key === 'd' || event.key === 'D'))) return;
    if (selectedRange && (selectedRange.start.rowIndex !== selectedRange.end.rowIndex)) {
      event.preventDefault();
      fillDownRange(selectedRange.start.rowIndex, selectedRange.end.rowIndex, selectedRange.start.colIndex, selectedRange.end.colIndex);
      return;
    }
    if (fallbackRowIdx > 0) {
      event.preventDefault();
      fillDownRange(fallbackRowIdx - 1, fallbackRowIdx, fallbackColIdx, fallbackColIdx);
    }
  }

  function handleAddRow() {
    if (maxLengthReached) return;
    if (
      editableMode !== 'always' &&
      editableMode !== 'cell' &&
      editableKeys.length > 0 &&
      (editableMode === 'single' || p.onlyAddOneLineAlertMessage !== undefined)
    ) {
      editorAlertMessage =
        p.onlyAddOneLineAlertMessage ??
        (isZhLocale ? '请先保存当前编辑行再新增' : 'Please save the current row before adding a new one');
      return;
    }
    editorAlertMessage = null;
    if (editor?.onAdd) {
      editor.onAdd();
      return;
    }
    const newRow = buildNewEditableTableRow({ columns, rowKey, recordCreatorProps });
    const nextData = creatorPosition === 'top' ? [newRow, ...data] : [...data, newRow];
    recordHistory(nextData, 'add-row');
    data = nextData;
    p.onchange?.(nextData);
    if (editableMode !== 'always' && editableMode !== 'cell') {
      const key = getRowId(newRow, creatorPosition === 'top' ? 0 : nextData.length - 1);
      unsavedNewRowKeys = { ...unsavedNewRowKeys, [String(key)]: true };
      editableKeys = editableMode === 'single' ? [key] : [...editableKeys, key];
    }
  }

  function handleDeleteRow(index: number) {
    editorAlertMessage = null;
    if (editor?.onDelete) {
      editor.onDelete(index);
      return;
    }
    const nextData = data.filter((_, idx) => idx !== index);
    recordHistory(nextData, 'delete-row');
    data = nextData;
    p.onchange?.(nextData);
  }

  function moveRow(fromIndex: number, toIndex: number) {
    if (!effectiveDraggableRows) return;
    const next = reorderEditableTableRows(rows, fromIndex, toIndex);
    if (!next) return;
    if (editor) editor.onReorder?.(fromIndex, toIndex, next);
    else {
      recordHistory(next, 'reorder');
      data = next;
      p.onchange?.(next);
    }
    void p.onRowReorder?.(fromIndex, toIndex, next);
  }

  function handleDropRow(targetIndex: number) {
    const fromIdx = dragSourceIndex;
    dragSourceIndex = null;
    dragOverIndex = null;
    dragDropPosition = null;
    if (fromIdx !== null) moveRow(fromIdx, targetIndex);
  }

  function handleDragHandleKeydown(rowIndex: number, event: KeyboardEvent): void {
    if (!effectiveDraggableRows) return;
    if (event.key === 'ArrowUp' && rowIndex > 0) {
      event.preventDefault();
      moveRow(rowIndex, rowIndex - 1);
    } else if (event.key === 'ArrowDown' && rowIndex < rows.length - 1) {
      event.preventDefault();
      moveRow(rowIndex, rowIndex + 1);
    }
  }

  async function handleSave() {
    if (editor?.onSubmit) {
      await editor.onSubmit();
      return;
    }
    if (!(await validateAllRows())) return;
    isSaving = true;
    try {
      await onsave?.(data);
    } finally {
      isSaving = false;
    }
  }

  const totalColCount = $derived(columns.length + (hasActionsCol ? 1 : 0) + (hasLeadingDragCol ? 1 : 0));
  let scrollHostEl = $state<HTMLElement | undefined>(undefined);
  let scrollStartEdge = $state(false);
  let scrollEndEdge = $state(false);
  $effect(() =>
    observeHorizontalScrollEdges(scrollHostEl, (start, end) => {
      scrollStartEdge = start;
      scrollEndEdge = end;
    }),
  );

  function attachTableShortcuts(node: HTMLElement): { destroy(): void } {
    node.addEventListener('keydown', handleTableKeydown);
    return { destroy: () => node.removeEventListener('keydown', handleTableKeydown) };
  }
</script>

<div use:attachTableShortcuts class={cn('space-y-3 rounded-md border border-border bg-card p-4 shadow-xs text-xs', slotMap.classes.root, className)} style={slotMap.styles.root} data-svadmin-component="EditableTable" data-editable-mode={editableMode}>
  <div class={cn("flex items-center justify-between gap-2 pb-2 border-b border-border/60", slotMap.classes.header)} style={slotMap.styles.header}>
    <div class="font-semibold text-foreground">
      {title ?? componentText(i18n, i18n.locale, 'editableTable.title')}
      <span class="text-muted-foreground font-normal">({componentText(i18n, i18n.locale, 'editableTable.records').replace('{count}', String(rows.length))})</span>
    </div>

    <div class="flex items-center gap-2">
      {#if historyEnabled}
        <div class="inline-flex items-center gap-1" data-editable-history-controls>
          <Button variant="ghost" size="sm" class="h-8 w-8 p-0" data-testid="editable-table-undo" aria-label={isZhLocale ? '撤销' : 'Undo'} disabled={!historyCan.undo} onclick={() => undo()}><Undo2 class="h-3.5 w-3.5" /></Button>
          <Button variant="ghost" size="sm" class="h-8 w-8 p-0" data-testid="editable-table-redo" aria-label={isZhLocale ? '重做' : 'Redo'} disabled={!historyCan.redo} onclick={() => redo()}><Redo2 class="h-3.5 w-3.5" /></Button>
        </div>
      {/if}
      {#if creatorEnabled && creatorPosition === 'top'}
        <Button variant="outline" size="sm" class="h-8 text-xs gap-1" disabled={maxLengthReached} data-editable-max-length-reached={maxLengthReached ? 'true' : undefined} onclick={handleAddRow}><Plus class="h-3.5 w-3.5" />{creatorText}</Button>
      {/if}
      {#if onsave || editor?.onSubmit}
        <Button size="sm" class="h-8 text-xs gap-1 min-w-20" disabled={isSaving || editor?.saving} onclick={handleSave}>{#if isSaving || editor?.saving}<Loader2 class="h-3.5 w-3.5 animate-spin" />{:else}<Save class="h-3.5 w-3.5" />{/if}{componentText(i18n, i18n.locale, 'editableTable.saveAll')}</Button>
      {/if}
      {#if editor?.failure && editor.onRetry}
        <Button variant="outline" size="sm" class="h-8 text-xs" onclick={() => editor?.onRetry?.()}>{componentText(i18n, i18n.locale, 'editableTable.retry')}</Button>
      {/if}
    </div>
  </div>

  {#if editor?.failure}
    <p class="text-destructive" data-testid="editable-table-failure">{editor.failure}</p>
  {/if}
  {#if editorAlertMessage}
    <p class="rounded border border-warning/40 bg-warning/10 px-3 py-1.5 text-xs text-warning" role="alert" data-editable-alert>
      {editorAlertMessage}
    </p>
  {/if}

  <div
    bind:this={scrollHostEl}
    data-scroll-start-edge={scrollStartEdge ? 'true' : undefined}
    data-scroll-end-edge={scrollEndEdge ? 'true' : undefined}
    data-editable-virtual={virtualWindow.enabled ? 'true' : undefined}
    style={virtualWindow.enabled ? `max-height:${virtualViewportHeight}px;overflow-y:auto;` : undefined}
    onscroll={(e) => { if (virtualWindow.enabled) virtualScrollTop = (e.currentTarget as HTMLElement).scrollTop; }}
    class="svadmin-sticky-scroll-host [&_thead]:print:table-header-group print:overflow-visible print:max-h-none print:h-auto overflow-x-auto rounded-lg border border-border/60 data-[scroll-start-edge=true]:[&_:is([data-fixed=left],[data-sticky-edge=left])]:shadow-[6px_0_10px_-6px_color-mix(in_srgb,var(--foreground)_14%,transparent)] data-[scroll-end-edge=true]:[&_:is([data-fixed=right],[data-sticky-edge=right])]:shadow-[-6px_0_10px_-6px_color-mix(in_srgb,var(--foreground)_14%,transparent)]"
  >
    <table class="w-full text-start border-collapse">
      <thead class="bg-muted/40 font-semibold text-muted-foreground border-b border-border/60">
        <tr>
          {#if hasLeadingDragCol}<th class="w-8 px-2 py-2.5"></th>{/if}
          {#each columns as col, colIdx (col.key)}
            {@const colSticky = stickyMeta[colIdx]}
            <th data-sticky={colSticky?.sticky ? colSticky.sticky : undefined} data-sticky-edge={colSticky?.edge} style={colSticky?.style} class={cn('px-3 py-2.5', col.align === 'center' && 'text-center', col.align === 'right' && 'text-end', colSticky?.sticky && 'sticky z-20 bg-muted/40')}>
              {col.label}{#if col.required}<span class="text-destructive">*</span>{/if}
            </th>
          {/each}
          {#if hasActionsCol}<th class="w-24 px-3 py-2.5 text-center">{componentText(i18n, i18n.locale, 'editableTable.action')}</th>{/if}
        </tr>
      </thead>
      <tbody class="divide-y divide-border/40">
        {#if virtualWindow.enabled && virtualWindow.topSpacerPx > 0}
          <tr aria-hidden="true" data-editable-virtual-spacer="top"><td colspan={totalColCount} style="height:{virtualWindow.topSpacerPx}px;padding:0;border:0;"></td></tr>
        {/if}
        {#each renderedRowEntries as entry (entry.row[rowKey] ?? entry.rowIndex)}
          {@const row = entry.row}
          {@const rowIndex = entry.rowIndex}
          {@const rowEditing = isRowEditing(row, rowIndex)}
          {@const id = getRowId(row, rowIndex)}
          {@const rowErr = rowLevelErrors[String(id)] ?? editor?.errors?.[String(row[rowKey] ?? '')]}
          {@const isOver = effectiveDraggableRows && dragOverIndex === rowIndex}
          {@const rowForm = getRowForm(rowIndex)}
          <tr
            class={cn('hover:bg-muted/20 transition-colors', isOver && dragDropPosition === 'before' && 'border-t-2 border-t-primary bg-primary/5', isOver && dragDropPosition === 'after' && 'border-b-2 border-b-primary bg-primary/5', slotMap.classes.row)}
            style={slotMap.styles.row}
            data-editable-row-id={String(id)}
            data-drop-position={isOver && dragDropPosition ? dragDropPosition : undefined}
            ondragstart={(e) => {
              if (!effectiveDraggableRows) return;
              const fromHandle = e.target instanceof Element && Boolean(e.target.closest('[data-editable-drag-handle]'));
              if (fromHandle || e.target === e.currentTarget) dragSourceIndex = rowIndex; else e.preventDefault();
            }}
            ondragover={(e) => {
              if (!effectiveDraggableRows || dragSourceIndex === null || dragSourceIndex === rowIndex) return;
              e.preventDefault();
              dragOverIndex = rowIndex;
              if (e.currentTarget instanceof HTMLElement && e.clientY > 0) {
                const rect = e.currentTarget.getBoundingClientRect();
                dragDropPosition = rect.height > 0 && e.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
              } else dragDropPosition = rowIndex < dragSourceIndex ? 'before' : 'after';
            }}
            ondrop={(e) => { if (effectiveDraggableRows) { e.preventDefault(); handleDropRow(rowIndex); } }}
            ondragend={() => { dragSourceIndex = null; dragOverIndex = null; dragDropPosition = null; }}
          >
            {#if hasLeadingDragCol}
              <td class="px-2 py-1.5 text-muted-foreground">
                <button type="button" draggable={true} data-editable-drag-handle={String(id)} aria-label={`Reorder row ${String(id)}`} class="inline-flex items-center justify-center rounded p-0.5 text-muted-foreground hover:text-foreground cursor-grab" ondragstart={() => { dragSourceIndex = rowIndex; }} ondragend={() => { dragSourceIndex = null; dragOverIndex = null; dragDropPosition = null; }} onkeydown={(e) => handleDragHandleKeydown(rowIndex, e)}>
                  <GripVertical class="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </td>
            {/if}
            {#each columns as col, colIdx (col.key)}
              {@const colSticky = stickyMeta[colIdx]}
              {@const dynProps = resolveEditableDynamicProps(col, row, rowIndex, id, rowForm)}
              {@const cellEditable = isEditableColumnCellEditable(col, row, rowIndex, dynProps.fieldProps)}
              {@const cellEditing = editableMode === 'cell' ? (editingCell !== null && String(editingCell.rowKey) === String(id) && editingCell.colKey === col.key) : rowEditing}
              {@const cellError = validationErrors[`${String(id)}:${col.key}`] ?? editor?.errors?.[`${rowIndex}.${col.key}`]}
              {@const isDragCol = effectiveDraggableRows && dragSortKey === col.key}
              {@const inSelectedRange = rangeSelection && isEditableCellInRange(selectedRange, rowIndex, colIdx)}
              <td
                data-sticky={colSticky?.sticky ? colSticky.sticky : undefined}
                data-sticky-edge={colSticky?.edge}
                data-cell-selected={inSelectedRange ? 'true' : undefined}
                style={colSticky?.style}
                onmousedown={(ev) => {
                  if (!rangeSelection) return;
                  selectedRange = ev.shiftKey && selectedRange ? { start: selectedRange.start, end: { rowIndex, colIndex: colIdx } } : { start: { rowIndex, colIndex: colIdx }, end: { rowIndex, colIndex: colIdx } };
                }}
                oncopy={handleCellRangeCopy}
                onpaste={(event) => handleCellTsvPaste(event, rowIndex, colIdx)}
                onkeydown={(event) => handleCellFillDownKeydown(event, rowIndex, colIdx)}
                class={cn('p-1.5 align-top', col.align === 'center' && 'text-center', col.align === 'right' && 'text-end', colSticky?.sticky && 'sticky z-10 bg-card', inSelectedRange && 'bg-primary/10 outline-1 outline-primary/50', slotMap.classes.cell)}
              >
                <div class={isDragCol ? 'flex items-center gap-1.5' : undefined}>
                  {#if isDragCol}
                    <button type="button" draggable={true} data-editable-drag-handle={String(id)} data-drag-sort-key={dragSortKey} aria-label={`Reorder row ${String(id)}`} class="inline-flex shrink-0 items-center justify-center rounded p-0.5 text-muted-foreground hover:text-foreground cursor-grab" ondragstart={() => { dragSourceIndex = rowIndex; }} ondragend={() => { dragSourceIndex = null; dragOverIndex = null; dragDropPosition = null; }} onkeydown={(e) => handleDragHandleKeydown(rowIndex, e)}>
                      <GripVertical class="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  {/if}
                  <div class={isDragCol ? 'min-w-0 flex-1' : undefined}>
                    <EditableTableCell
                      {col} {row} {rowIndex} rowId={id} value={row[col.key]} {cellEditing} {cellEditable} {editableMode} {cellTrigger} {cellError}
                      fieldProps={dynProps.fieldProps} formItemProps={dynProps.formItemProps}
                      onUpdateCell={(val) => updateCell(rowIndex, col.key, val)}
                      onStartCellEdit={() => { editingCell = { rowKey: id, colKey: col.key, prevValue: row[col.key] }; }}
                      onCommitCellEdit={() => { editingCell = null; }}
                      onCancelCellEdit={() => { if (editingCell) { updateCell(rowIndex, editingCell.colKey, editingCell.prevValue); editingCell = null; } }}
                      onNavigateCell={(direction) => navigateEditableCell(rowIndex, colIdx, direction)}
                    />
                  </div>
                </div>
              </td>
            {/each}

            {#if hasActionsCol}
              <td class="p-1.5 text-center whitespace-nowrap">
                {#if actionRender}
                  {@render actionRender({ row, rowIndex, key: id, isEditing: rowEditing, save: () => saveSingleRow(row, rowIndex), cancel: () => cancelEditRow(row, rowIndex), edit: () => startEditRow(row, rowIndex), remove: () => handleDeleteRow(rowIndex) })}
                {:else}
                  <div class="inline-flex items-center gap-1">
                    {#if editableMode !== 'always' && editableMode !== 'cell'}
                      {#if rowEditing}
                        <Button variant="ghost" size="sm" class="h-7 w-7 p-0 text-primary" aria-label={i18n.t('common.save')} onclick={() => saveSingleRow(row, rowIndex)}><Check class="h-3.5 w-3.5" /></Button>
                        <Button variant="ghost" size="sm" class="h-7 w-7 p-0 text-muted-foreground" aria-label={i18n.t('common.cancel')} onclick={() => cancelEditRow(row, rowIndex)}><X class="h-3.5 w-3.5" /></Button>
                      {:else}
                        <Button variant="ghost" size="sm" class="h-7 w-7 p-0 text-muted-foreground" aria-label={i18n.t('common.edit')} onclick={() => startEditRow(row, rowIndex)}><Pencil class="h-3.5 w-3.5" /></Button>
                      {/if}
                    {/if}
                    {#if allowDelete}
                      <Button variant="ghost" size="sm" class="h-7 w-7 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10" aria-label={i18n.t('common.delete')} onclick={() => handleDeleteRow(rowIndex)}><Trash2 class="h-3.5 w-3.5" /></Button>
                    {/if}
                  </div>
                {/if}
              </td>
            {/if}
          </tr>
          {#if rowErr}
            <tr><td colspan={totalColCount} class="px-3 py-1 text-destructive"><p role="alert" data-editable-row-error={String(id)}>{rowErr}</p></td></tr>
          {/if}
        {/each}
        {#if virtualWindow.enabled && virtualWindow.bottomSpacerPx > 0}
          <tr aria-hidden="true" data-editable-virtual-spacer="bottom"><td colspan={totalColCount} style="height:{virtualWindow.bottomSpacerPx}px;padding:0;border:0;"></td></tr>
        {/if}

        {#if rows.length === 0}
          <tr><td colspan={totalColCount} class="py-8 text-center text-muted-foreground">{componentText(i18n, i18n.locale, 'editableTable.emptyHint', { text: creatorText })}</td></tr>
        {/if}
      </tbody>
      {#if summary}
        <tfoot class="border-t border-border bg-muted/30 font-medium">
          {@render summary({ data: rows, columns })}
        </tfoot>
      {:else if summaryColumns && summaryColumns.length > 0}
        {@const summaryCells = resolveEditableSummaryCells(summaryColumns, columns, stickyMeta, rows, { hasLeadingDragCol, hasActionsCol })}
        <tfoot class="border-t border-border bg-muted/30 font-medium">
          <tr data-svadmin-editable-summary>
            {#each summaryCells as cell (cell.key)}
              <td
                colspan={cell.colSpan}
                data-sticky={cell.sticky ? cell.sticky : undefined}
                data-sticky-edge={cell.edge}
                style={cell.style}
                class={cn(
                  'px-3 py-2',
                  cell.align === 'center' && 'text-center',
                  cell.align === 'right' && 'text-end',
                  cell.sticky && 'sticky z-10 bg-muted/30',
                )}
              >
                {cell.text}
              </td>
            {/each}
          </tr>
        </tfoot>
      {/if}
    </table>
  </div>

  {#if creatorEnabled && creatorPosition === 'bottom'}
    <div class={cn("pt-1", slotMap.classes.creator)} style={slotMap.styles.creator}>
      <Button variant="outline" size="sm" class="h-8 w-full border-dashed text-xs gap-1" disabled={maxLengthReached} data-editable-max-length-reached={maxLengthReached ? 'true' : undefined} onclick={handleAddRow}>
        <Plus class="h-3.5 w-3.5" />
        {creatorText}
      </Button>
    </div>
  {/if}
</div>
