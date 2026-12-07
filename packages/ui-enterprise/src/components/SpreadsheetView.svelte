<script module lang="ts">
  export type { SheetData, SpreadsheetLimits } from './spreadsheet-engine.js';
</script>

<script lang="ts">
  import { onDestroy } from 'svelte';
  import { Button } from '@svadmin/ui/components/ui/button/index.js';
  import { Plus, Download, FileSpreadsheet, Redo2, Undo2, Trash2, Upload, Bold, Italic, Copy } from '@lucide/svelte';
  import { cn } from '../utils.js';
  import { parseSpreadsheetClipboard, serializeSpreadsheetClipboard, parseSpreadsheetWorkbook, snapshotSpreadsheetWorkbook, serializeSpreadsheetWorkbook, type SpreadsheetCellFormat, type SpreadsheetWorkbook } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import {
    buildSheetExportCsv,
    collectSelectedKeys,
    colNameToIndex,
    computeFillCellValues,
    computeRangeBounds,
    createDefaultSpreadsheetSheets,
    evaluateSheetCells,
    fingerprintSheets,
    formatRenderedCellValue,
    getColName,
    isCellInRangeBounds,
    parseCellKey,
    resolveSpreadsheetLimits,
    snapshotSheets,
    triggerBlobDownload,
    workbookFitsLimits as fitsWorkbookLimits,
    type SheetData as SheetModel,
    type SpreadsheetHistoryEntry as HistoryEntry,
    type SpreadsheetViewProps as Props,
  } from './spreadsheet-engine.js';

  const i18n = useTranslation();

  let {
    sheets = $bindable(createDefaultSpreadsheetSheets()),
    activeSheetId = $bindable('sheet1'),
    scopeKey,
    readonly = false,
    onchange,
    onexport,
    onworkbookexport,
    onxlsxexport,
    xlsxexporter,
    xlsximporter,
    limits: limitOverrides = {},
    class: className = '',
  }: Props = $props();

  let selectedCell = $state<string>('A1');
  let fileInput: HTMLInputElement;
  let workbookImportError = $state(false);
  let workbookXlsxError = $state(false);
  let workbookXlsxExporting = $state(false);
  let importRequest: object | undefined;
  let importController: AbortController | undefined;
  let importMounted = true;
  let pendingWorkbook = $state.raw<{ workbook: SpreadsheetWorkbook; context: object }>();
  onDestroy(() => { importMounted = false; importRequest = undefined; importController?.abort(); });
  let selectedRangeEnd = $state<string>('A1');
  let selectionError = $state(false);
  let selectionSheetId: string | undefined;
  let formulaInput = $state('');
  const HISTORY_LIMIT = 100;
  const HISTORY_TEXT_LIMIT = 2_000_000;
  let undoHistory = $state.raw<HistoryEntry[]>([]);
  let redoHistory = $state.raw<HistoryEntry[]>([]);
  let committedFingerprint = '';
  let committedScopeKey: string | undefined;
  let committedSheets: SheetModel[] | undefined;
  let committedLimits = '';
  let xlsxExportRequest: object | undefined;

  function pushBounded(history: HistoryEntry[]): HistoryEntry[] {
    const data = fingerprintSheets(sheets);
    if (data.length > HISTORY_TEXT_LIMIT) return [];
    const next = [...history, { data, activeSheetId }].slice(-HISTORY_LIMIT);
    let size = next.reduce((total, entry) => total + entry.data.length, 0);
    while (size > HISTORY_TEXT_LIMIT) {
      const oldest = next.shift();
      if (!oldest) break;
      size -= oldest.data.length;
    }
    return next;
  }

  function notifyChange(value: SheetModel[]) {
    onchange?.(snapshotSheets(value));
  }

  function commitSheets(next: SheetModel[], nextActiveSheetId = activeSheetId) {
    synchronizeHistory();
    const nextSnapshot = snapshotSheets(next);
    if (fingerprintSheets(nextSnapshot) === committedFingerprint && nextActiveSheetId === activeSheetId) return;
    undoHistory = pushBounded(undoHistory);
    redoHistory = [];
    sheets = nextSnapshot;
    activeSheetId = nextActiveSheetId;
    committedSheets = sheets;
    committedFingerprint = fingerprintSheets(nextSnapshot);
    committedScopeKey = scopeKey;
    notifyChange(nextSnapshot);
  }

  function synchronizeHistory() {
    const fingerprint = fingerprintSheets(sheets);
    const limitKey = JSON.stringify(limits);
    const scopeChanged = committedScopeKey !== scopeKey;
    const externalDataChanged = committedSheets !== sheets || committedFingerprint !== fingerprint;
    if (scopeChanged || externalDataChanged || committedLimits !== limitKey) {
      undoHistory = [];
      redoHistory = [];
      committedSheets = sheets;
      committedLimits = limitKey;
      committedFingerprint = fingerprint;
      committedScopeKey = scopeKey;
      if (scopeChanged || externalDataChanged) {
        selectedCell = 'A1';
        selectedRangeEnd = 'A1';
        selectionError = false;
      }
    }
  }

  const limits = $derived(resolveSpreadsheetLimits(limitOverrides));
  $effect.pre(synchronizeHistory);
  const validWorkbook = $derived(sheets.length <= limits.maxSheets && new Set(sheets.map(sheet => sheet.id)).size === sheets.length);
  const currentSheet = $derived(validWorkbook ? (sheets.find(s => s.id === activeSheetId) ?? sheets[0]) : undefined);
  const validGrid = $derived(Boolean(currentSheet
    && Number.isSafeInteger(currentSheet.rows) && currentSheet.rows > 0 && currentSheet.rows <= limits.maxRows
    && Number.isSafeInteger(currentSheet.cols) && currentSheet.cols > 0 && currentSheet.cols <= limits.maxCols
    && currentSheet.rows * currentSheet.cols <= limits.maxCells));
  const gridRows = $derived(validGrid && currentSheet ? currentSheet.rows : 0);
  const gridCols = $derived(validGrid && currentSheet ? currentSheet.cols : 0);
  const cellSnapshot = $derived.by(() => {
    if (!validGrid || !currentSheet || !currentSheet.cells || typeof currentSheet.cells !== 'object') return null;
    const cells: Record<string, string> = {};
    let textLength = 0;
    for (let row = 1; row <= gridRows; row++) {
      for (let col = 0; col < gridCols; col++) {
        const key = `${getColName(col)}${row}`;
        const raw = Object.hasOwn(currentSheet.cells, key) ? currentSheet.cells[key] : '';
        if (typeof raw !== 'string' || raw.length > limits.maxCellLength) return null;
        textLength += raw.length;
        if (textLength > 1_000_000) return null;
        cells[key] = raw;
      }
    }
    return cells;
  });
  const canRender = $derived(validGrid && cellSnapshot !== null);
  const importContext = $derived({
    scopeKey, readonly, data: fingerprintSheets(sheets), limits: JSON.stringify(limits), activeSheetId, xlsximporter,
  });
  const importReady = $derived(pendingWorkbook?.context === importContext && !readonly);
  const xlsxContext = $derived({ context: importContext, xlsxexporter, onxlsxexport });
  $effect.pre(() => {
    void xlsxContext;
    xlsxExportRequest = undefined;
    workbookXlsxExporting = false;
    workbookXlsxError = false;
  });
  $effect.pre(() => {
    void importContext;
    pendingWorkbook = undefined;
    workbookImportError = false;
    importRequest = undefined;
    importController?.abort();
  });
  const workbookJson = $derived.by(() => {
    if (!validWorkbook || !currentSheet || sheets.some(sheet =>
      sheet.rows > limits.maxRows || sheet.cols > limits.maxCols
      || sheet.rows * sheet.cols > limits.maxCells
      || Object.values(sheet.cells).some(value => typeof value !== 'string' || value.length > limits.maxCellLength))) return;
    return serializeSpreadsheetWorkbook({
      protocolVersion: 1, sheets: snapshotSheets(sheets), activeSheetId: currentSheet.id,
    });
  });
  const canAddRow = $derived(canRender && gridRows < limits.maxRows && (gridRows + 1) * gridCols <= limits.maxCells);
  const canAddCol = $derived(canRender && gridCols < limits.maxCols && gridRows * (gridCols + 1) <= limits.maxCells);

  const evaluatedCells = $derived(evaluateSheetCells({
    cells: cellSnapshot,
    sheets,
    currentSheet,
    limits,
  }));

  $effect.pre(() => {
    if (selectionSheetId !== currentSheet?.id) {
      selectionSheetId = currentSheet?.id;
      selectedCell = 'A1';
      selectedRangeEnd = 'A1';
      selectionError = false;
    }
    if (cellSnapshot && !Object.hasOwn(cellSnapshot, selectedCell)) selectedCell = 'A1';
    if (cellSnapshot && !Object.hasOwn(cellSnapshot, selectedRangeEnd)) selectedRangeEnd = selectedCell;
    formulaInput = cellSnapshot?.[selectedCell] ?? '';
  });

  function getRenderedValue(key: string): string {
    return formatRenderedCellValue(evaluatedCells.get(key) ?? '', cellFormat(key), i18n.locale);
  }

  function cellFormat(key = selectedCell): SpreadsheetCellFormat {
    return currentSheet?.formats?.[key] ?? {};
  }

  function updateCellFormat(patch: Partial<SpreadsheetCellFormat>) {
    if (readonly || !currentSheet || !canRender) return;
    const keys = selectedKeys();
    const targets = keys.length > 1 ? keys : [selectedCell];
    const nextSheets = sheets.map(sheet => {
      if (sheet.id !== currentSheet.id) return sheet;
      const formats = { ...(sheet.formats ?? {}) };
      for (const key of targets) formats[key] = { ...(formats[key] ?? {}), ...patch };
      return { ...sheet, formats };
    });
    commitSheets(nextSheets);
  }

  function selectCell(key: string) {
    selectionError = false;
    selectedRangeEnd = key;
    selectedCell = key;
    if (currentSheet) {
      formulaInput = currentSheet.cells[key] ?? '';
    }
  }

  function selectRange(key: string, extend: boolean) {
    selectionError = false;
    if (extend) {
      selectedRangeEnd = key;
      return;
    }
    selectCell(key);
  }

  function rangeBounds() {
    return computeRangeBounds(selectedCell, selectedRangeEnd);
  }

  function selectedKeys() {
    return collectSelectedKeys(selectedCell, selectedRangeEnd);
  }

  function isCellSelected(key: string) {
    return isCellInRangeBounds(key, selectedCell, selectedRangeEnd);
  }

  function applyCellValues(values: Map<string, string>): boolean {
    if (readonly || !currentSheet || !canRender || !cellSnapshot) return false;
    let textLength = Object.values(cellSnapshot).reduce((total, value) => total + value.length, 0);
    for (const [key, value] of values) {
      if (!Object.hasOwn(cellSnapshot, key) || value.length > limits.maxCellLength) return false;
      textLength += value.length - (cellSnapshot[key]?.length ?? 0);
    }
    if (textLength > 1_000_000) return false;
    const nextSheets = sheets.map((sheet) => sheet.id === currentSheet.id
      ? { ...sheet, cells: { ...sheet.cells, ...Object.fromEntries(values) } }
      : sheet);
    commitSheets(nextSheets);
    return true;
  }

  function clearSelection() {
    synchronizeHistory();
    const values = new Map(selectedKeys().map(key => [key, '']));
    applyCellValues(values);
  }

  function fillSelection() {
    if (readonly || !currentSheet || !canRender) return;
    const bounds = rangeBounds();
    if (!bounds || (bounds.firstRow === bounds.lastRow && bounds.firstCol === bounds.lastCol)) return;
    let values: Map<string, string>;
    try {
      values = computeFillCellValues({ bounds, cells: currentSheet.cells, gridRows, gridCols });
    } catch {
      selectionError = true;
      return;
    }
    selectionError = !applyCellValues(values);
  }

  function handleCellKeydown(event: KeyboardEvent) {
    if (event.isComposing) return;
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'd') {
      event.preventDefault();
      fillSelection();
      return;
    }
    const end = parseCellKey(selectedRangeEnd);
    if (event.shiftKey && end && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
      event.preventDefault();
      const col = Math.max(0, Math.min(gridCols - 1, colNameToIndex(end.col)
        + (event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0)));
      const row = Math.max(1, Math.min(gridRows, end.row
        + (event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0)));
      selectedRangeEnd = `${getColName(col)}${row}`;
      return;
    }
    if ((event.key === 'Delete' || event.key === 'Backspace') && selectedKeys().length > 1) {
      event.preventDefault();
      clearSelection();
    }
  }

  function handlePaste(event: ClipboardEvent) {
    event.preventDefault();
    synchronizeHistory();
    if (readonly || !currentSheet || !canRender || !event.clipboardData) return;
    const csv = event.clipboardData.getData('text/csv');
    const text = csv || event.clipboardData.getData('text/plain');
    const rows = parseSpreadsheetClipboard(text, csv ? 'csv' : 'tsv');
    const bounds = rangeBounds();
    selectionError = true;
    const firstPastedRow = rows?.[0];
    if (!rows || !firstPastedRow || !bounds) return;
    const firstRow = bounds.firstRow;
    const firstCol = bounds.firstCol;
    const values = new Map<string, string>();
    for (const [rowOffset, row] of rows.entries()) {
      for (const [colOffset, value] of row.entries()) {
        const rowIndex = firstRow + rowOffset;
        const colIndex = firstCol + colOffset;
        if (rowIndex > gridRows || colIndex >= gridCols) return;
        values.set(`${getColName(colIndex)}${rowIndex}`, value);
      }
    }
    if (!applyCellValues(values)) return;
    selectionError = false;
    selectedCell = `${getColName(firstCol)}${firstRow}`;
    selectedRangeEnd = `${getColName(firstCol + firstPastedRow.length - 1)}${firstRow + rows.length - 1}`;
  }

  function handleCopy(event: ClipboardEvent) {
    if (!canRender || !currentSheet || selectedKeys().length <= 1 || !event.clipboardData) return;
    const bounds = rangeBounds();
    if (!bounds) return;
    const rows: (string | number)[][] = [];
    for (let row = bounds.firstRow; row <= bounds.lastRow; row += 1) {
      const values: (string | number)[] = [];
      for (let col = bounds.firstCol; col <= bounds.lastCol; col += 1) {
        values.push(evaluatedCells.get(`${getColName(col)}${row}`) ?? '');
      }
      rows.push(values);
    }
    event.preventDefault();
    const tsv = serializeSpreadsheetClipboard(rows, 'tsv');
    const csv = serializeSpreadsheetClipboard(rows, 'csv');
    if (tsv === undefined || csv === undefined) return;
    event.clipboardData.setData('text/plain', tsv);
    event.clipboardData.setData('text/csv', csv);
  }

  function updateCellValue(key: string, val: string) {
    if (readonly || !currentSheet || !canRender || !cellSnapshot || !Object.hasOwn(cellSnapshot, key)
      || val.length > limits.maxCellLength) return;
    const textLength = Object.values(cellSnapshot).reduce((total, value) => total + value.length, 0);
    if (textLength - (cellSnapshot[key]?.length ?? 0) + val.length > 1_000_000) return;
    const nextSheets = sheets.map((s) => {
      if (s.id === currentSheet.id) {
        return {
          ...s,
          cells: {
            ...s.cells,
            [key]: val,
          },
        };
      }
      return s;
    });
    commitSheets(nextSheets);
  }

  function addRow() {
    if (readonly || !currentSheet || !canAddRow) return;
    const next = sheets.map((s) => (s.id === currentSheet.id ? { ...s, rows: s.rows + 1 } : s));
    commitSheets(next);
  }

  function addCol() {
    if (readonly || !currentSheet || !canAddCol) return;
    const next = sheets.map((s) => (s.id === currentSheet.id ? { ...s, cols: s.cols + 1 } : s));
    commitSheets(next);
  }

  function undo() {
    synchronizeHistory();
    if (readonly || undoHistory.length === 0) return;
    const previous = undoHistory.at(-1);
    if (!previous) return;
    redoHistory = pushBounded(redoHistory);
    undoHistory = undoHistory.slice(0, -1);
    restoreHistory(previous);
  }

  function redo() {
    synchronizeHistory();
    if (readonly || redoHistory.length === 0) return;
    const next = redoHistory.at(-1);
    if (!next) return;
    undoHistory = pushBounded(undoHistory);
    redoHistory = redoHistory.slice(0, -1);
    restoreHistory(next);
  }

  function restoreHistory(entry: HistoryEntry) {
    // 历史仅来自当前组件序列化的 SheetModel，不接收外部历史载荷。
    const restored = JSON.parse(entry.data) as SheetModel[];
    sheets = restored;
    activeSheetId = entry.activeSheetId;
    committedSheets = sheets;
    committedFingerprint = fingerprintSheets(restored);
    committedScopeKey = scopeKey;
    notifyChange(restored);
  }

  function exportCsv() {
    if (!currentSheet || !canRender) return;
    const csvContent = buildSheetExportCsv(currentSheet, evaluatedCells);
    if (onexport) {
      onexport(csvContent);
    } else {
      triggerBlobDownload(new Blob([csvContent], { type: 'text/csv;charset=utf-8;' }), `${currentSheet.name}_${Date.now()}.csv`);
    }
  }

  function exportWorkbook() {
    const json = workbookJson;
    if (json === undefined) return;
    if (onworkbookexport) {
      onworkbookexport(json);
      return;
    }
    triggerBlobDownload(new Blob([json], { type: 'application/json;charset=utf-8;' }), 'workbook.json');
  }

  function workbookFitsLimits(workbook: SpreadsheetWorkbook): boolean {
    return fitsWorkbookLimits(workbook, limits);
  }

  async function exportWorkbookXlsx() {
    const json = workbookJson;
    const exporter = xlsxexporter;
    const deliver = onxlsxexport;
    if (json === undefined || !exporter || workbookXlsxExporting) return;
    const request = {};
    const context = xlsxContext;
    xlsxExportRequest = request;
    const current = () => importMounted && xlsxExportRequest === request && context === xlsxContext;
    workbookXlsxError = false;
    workbookXlsxExporting = true;
    try {
      const workbook = parseSpreadsheetWorkbook(json);
      if (!workbook) throw new Error('invalid workbook');
      const bytes = await exporter(workbook);
      if (!current()) return;
      if (!(bytes instanceof Uint8Array) || bytes.byteLength < 4 || bytes.byteLength > 50 * 1024 * 1024
        || bytes[0] !== 80 || bytes[1] !== 75 || bytes[2] !== 3 || bytes[3] !== 4) throw new Error('invalid export');
      const snapshot = new Uint8Array(bytes);
      if (deliver) {
        await deliver(snapshot);
      } else {
        triggerBlobDownload(
          new Blob([snapshot], {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          }),
          'workbook.xlsx',
        );
      }
    } catch {
      if (current()) workbookXlsxError = true;
    } finally {
      if (current()) workbookXlsxExporting = false;
    }
  }

  async function importWorkbook(event: Event) {
    const input = event.currentTarget;
    if (!(input instanceof HTMLInputElement)) return;
    const file = input.files?.[0];
    input.value = '';
    workbookImportError = false;
    pendingWorkbook = undefined;
    importController?.abort();
    const controller = new AbortController();
    importController = controller;
    const importer = xlsximporter;
    const request = {};
    importRequest = request;
    const context = importContext;
    const current = () => importMounted && importRequest === request && context === importContext && !readonly;
    if (readonly || !file || file.size > 10_000_000) {
      workbookImportError = Boolean(file);
      return;
    }
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (!current()) return;
      const isXlsx = file.type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        || file.name.toLowerCase().endsWith('.xlsx')
        || bytes[0] === 0x50 && bytes[1] === 0x4b;
      const workbook = isXlsx
        ? importer ? snapshotSpreadsheetWorkbook(await importer(bytes.slice(), { ...limits }, controller.signal)) : undefined
        : parseSpreadsheetWorkbook(new TextDecoder().decode(bytes));
      if (!current()) return;
      if (!workbook || !workbookFitsLimits(workbook)) throw new Error('invalid workbook');
      pendingWorkbook = { workbook, context };
    } catch {
      if (current()) workbookImportError = true;
    }
  }

  function confirmWorkbookImport() {
    if (!importReady || !pendingWorkbook) return;
    const workbook = pendingWorkbook.workbook;
    pendingWorkbook = undefined;
    const firstSheet = workbook.sheets[0];
    if (!firstSheet) return;
    commitSheets(workbook.sheets, workbook.activeSheetId ?? firstSheet.id);
  }

  function addSheet() {
    if (readonly || !validWorkbook || sheets.length >= limits.maxSheets) return;
    const id = `sheet_${crypto.randomUUID()}`;
    const newSheet: SheetModel = {
      id,
      name: i18n.t('spreadsheet.sheetName', { number: String(sheets.length + 1) }),
      rows: Math.min(6, limits.maxRows, limits.maxCells),
      cols: Math.min(5, limits.maxCols, Math.max(1, Math.floor(limits.maxCells / Math.min(6, limits.maxRows, limits.maxCells)))),
      cells: {},
    };
    const nextSheets = [...sheets, newSheet];
    commitSheets(nextSheets, id);
  }
</script>

<div data-testid="spreadsheet-view" class={cn('rounded-md border border-border bg-card shadow-xs text-xs space-y-2 p-3 overflow-hidden', className)}>
  <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-border/60">
    <div class="flex items-center gap-2">
      <FileSpreadsheet class="h-4 w-4 text-primary shrink-0" />
      <span class="font-semibold text-foreground">{currentSheet?.name ?? i18n.t('spreadsheet.title')}</span>
    </div>

    <div class="flex items-center gap-1.5" style:flex-wrap="wrap">
      <input bind:this={fileInput} aria-label={i18n.t('spreadsheet.importWorkbook')} hidden type="file"
        accept={xlsximporter ? 'application/json,.json,.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' : 'application/json,.json'}
        onchange={importWorkbook} />
      {#if !readonly}
        <Button variant="outline" size="sm" onclick={() => fileInput?.click()}>
          <Upload class="h-3 w-3" />
          {i18n.t('spreadsheet.importWorkbook')}
        </Button>
        <Button variant="ghost" size="sm" disabled={undoHistory.length === 0} class="h-6 p-0" onclick={undo} aria-label={i18n.t('spreadsheet.undo')} title={i18n.t('spreadsheet.undo')}>
          <Undo2 class="h-3.5 w-3.5" />
        </Button>
        <Button variant="ghost" size="sm" disabled={redoHistory.length === 0} class="h-6 p-0" onclick={redo} aria-label={i18n.t('spreadsheet.redo')} title={i18n.t('spreadsheet.redo')}>
          <Redo2 class="h-3.5 w-3.5" />
        </Button>
        <Button variant="ghost" size="sm" disabled={!canRender} onclick={clearSelection} aria-label={i18n.t('spreadsheet.clear')} title={i18n.t('spreadsheet.clear')}>
          <Trash2 class="h-3.5 w-3.5" />
        </Button>
        <Button variant="ghost" size="sm" disabled={!canRender || selectedKeys().length < 2} onclick={fillSelection} aria-label={i18n.t('spreadsheet.fill')} title={i18n.t('spreadsheet.fill')}>
          <Copy aria-hidden="true" />
        </Button>
        <Button variant="ghost" size="sm" disabled={!canRender} aria-pressed={cellFormat().bold === true} onclick={() => updateCellFormat({ bold: !cellFormat().bold })} aria-label={i18n.t('spreadsheet.bold')} title={i18n.t('spreadsheet.bold')}>
          <Bold aria-hidden="true" />
        </Button>
        <Button variant="ghost" size="sm" disabled={!canRender} aria-pressed={cellFormat().italic === true} onclick={() => updateCellFormat({ italic: !cellFormat().italic })} aria-label={i18n.t('spreadsheet.italic')} title={i18n.t('spreadsheet.italic')}>
          <Italic aria-hidden="true" />
        </Button>
        <select disabled={!canRender} aria-label={i18n.t('spreadsheet.numberFormat')} value={cellFormat().numberFormat ?? 'general'} onchange={(event) => {
          const value = event.currentTarget.value;
          if (value === 'general' || value === 'number' || value === 'percent') updateCellFormat({ numberFormat: value });
        }}>
          <option value="general">{i18n.t('spreadsheet.general')}</option>
          <option value="number">{i18n.t('spreadsheet.number')}</option>
          <option value="percent">{i18n.t('spreadsheet.percent')}</option>
        </select>
        <input type="number" min="0" max="20" step="1" style:width="4rem"
          disabled={!canRender} aria-label={i18n.t('spreadsheet.decimalPlaces')}
          value={cellFormat().decimalPlaces ?? 2} onchange={(event) => {
            const value = event.currentTarget.valueAsNumber;
            if (Number.isInteger(value) && value >= 0 && value <= 20) updateCellFormat({ decimalPlaces: value });
          }} />
        <select disabled={!canRender} aria-label={i18n.t('spreadsheet.align')} value={cellFormat().align ?? 'left'} onchange={(event) => {
          const value = event.currentTarget.value;
          if (value === 'left' || value === 'center' || value === 'right') updateCellFormat({ align: value });
        }}>
          <option value="left">{i18n.t('spreadsheet.left')}</option>
          <option value="center">{i18n.t('spreadsheet.center')}</option>
          <option value="right">{i18n.t('spreadsheet.right')}</option>
        </select>
        <Button variant="outline" size="sm" disabled={!canAddRow} class="h-7 text-xs gap-1" onclick={addRow}>
          <Plus class="h-3 w-3" />
          {i18n.t('spreadsheet.row')}
        </Button>
        <Button variant="outline" size="sm" disabled={!canAddCol} class="h-7 text-xs gap-1" onclick={addCol}>
          <Plus class="h-3 w-3" />
          {i18n.t('spreadsheet.column')}
        </Button>
      {/if}

      <Button size="sm" disabled={!canRender} class="h-7 text-xs gap-1" onclick={exportCsv}>
        <Download class="h-3 w-3" />
        {i18n.t('spreadsheet.export')}
      </Button>
      <Button size="sm" disabled={workbookJson === undefined} class="h-7 text-xs gap-1" onclick={exportWorkbook}>
        <Download class="h-3 w-3" />
        {i18n.t('spreadsheet.exportWorkbook')}
      </Button>
      {#if xlsxexporter}
        <Button size="sm" disabled={workbookJson === undefined || workbookXlsxExporting} aria-busy={workbookXlsxExporting}
          class="h-7 text-xs gap-1" onclick={exportWorkbookXlsx}>
          <Download class="h-3 w-3" />
          {i18n.t('spreadsheet.exportXlsx')}
        </Button>
      {/if}
    </div>
  </div>
  {#if workbookImportError}<p role="alert">{i18n.t('spreadsheet.importRejected')}</p>{/if}
  {#if workbookXlsxError}<p role="alert">{i18n.t('common.operationFailed')}</p>{/if}
  {#if importReady && pendingWorkbook}
    <div role="group" aria-label={i18n.t('spreadsheet.confirmImport')}>
      <p>{i18n.t('spreadsheet.replaceWorkbook')}</p>
      <Button onclick={confirmWorkbookImport}>{i18n.t('spreadsheet.confirmImport')}</Button>
      <Button variant="ghost" onclick={() => { pendingWorkbook = undefined; }}>{i18n.t('common.cancel')}</Button>
    </div>
  {/if}

  <!-- Formula Bar -->
  <div class="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-muted/40 border border-border/60 font-mono">
    <div class="px-2 py-0.5 rounded bg-background border border-border text-foreground font-semibold text-[11px] min-w-10 text-center">{selectedCell}</div>
    <span class="text-muted-foreground text-xs">fx</span>
    <input
      type="text"
      bind:value={formulaInput}
      {readonly}
      disabled={!canRender}
      maxlength={limits.maxCellLength}
      aria-label={i18n.t('spreadsheet.formula')}
      class="flex-1 h-6 bg-transparent border-0 px-1 text-xs text-foreground focus-visible:outline-none placeholder:text-muted-foreground/60 font-mono"
      oninput={(e) => updateCellValue(selectedCell, e.currentTarget.value)}
      onkeydown={(e) => { if (e.key === 'Enter') updateCellValue(selectedCell, e.currentTarget.value); }}
    />
  </div>

  <!-- Spreadsheet Grid -->
  {#if selectionError}
    <p role="alert">{i18n.t('spreadsheet.pasteRejected')}</p>
  {/if}
  {#if !validWorkbook || (currentSheet && !canRender)}
    <p role="alert">{i18n.t('spreadsheet.invalid')}</p>
  {:else if !currentSheet}
    <p role="status">{i18n.t('spreadsheet.empty')}</p>
  {:else}
    <div class="overflow-auto max-h-[500px] border border-border/60 rounded-lg">
      <table class="w-full border-collapse text-left font-mono">
        <thead class="bg-muted/60 sticky top-0 z-10 text-muted-foreground">
          <tr>
            <th class="w-10 p-1.5 text-center border-r border-b border-border/60 bg-muted/80 text-[10px]">#</th>
            {#each Array.from({ length: gridCols }) as _, c (c)}
              <th class="min-w-24 p-1.5 text-center border-r border-b border-border/60 font-semibold text-foreground text-xs">
                {getColName(c)}
              </th>
            {/each}
          </tr>
        </thead>
        <tbody class="divide-y divide-border/40">
          {#each Array.from({ length: gridRows }) as _, r (r)}
            {@const rowNum = r + 1}
            <tr class="hover:bg-muted/10">
              <td class="w-10 p-1 text-center border-r border-border/60 bg-muted/30 text-[10px] font-semibold text-muted-foreground select-none">
                {rowNum}
              </td>
              {#each Array.from({ length: gridCols }) as _, c (c)}
                {@const cellKey = `${getColName(c)}${rowNum}`}
                {@const computedCell = evaluatedCells.get(cellKey)}
                {@const errorCell = typeof computedCell === 'string' ? computedCell : ''}
                {@const isSelected = isCellSelected(cellKey)}
                <td
                  data-selected={isSelected || undefined}
                  class={cn(
                    'p-0 border-r border-border/40 relative cursor-pointer',
                    isSelected ? 'ring-2 ring-primary z-10 bg-primary/5' : ''
                  )}
                  onmousedown={(event) => {
                    if (event.shiftKey) event.preventDefault();
                  }}
                  onclick={(event) => selectRange(cellKey, event.shiftKey)}
                >
                  <input
                    type="text"
                    {readonly}
                    aria-label={cellKey}
                    maxlength={limits.maxCellLength}
                    value={selectedCell === cellKey && !readonly
                      && !errorCell.startsWith('#')
                      ? (cellSnapshot?.[cellKey] ?? '')
                      : getRenderedValue(cellKey)}
                    class={cn(
                      'w-full h-7 px-2 bg-transparent border-0 text-xs font-mono focus-visible:outline-none',
                      typeof computedCell === 'number' ? 'text-right' : 'text-left'
                    )}
                    style:font-weight={cellFormat(cellKey).bold === true ? '700' : '400'}
                    style:font-style={cellFormat(cellKey).italic === true ? 'italic' : 'normal'}
                    style:text-align={['left', 'center', 'right'].includes(cellFormat(cellKey).align ?? '')
                      ? cellFormat(cellKey).align : typeof computedCell === 'number' ? 'right' : 'left'}
                    onfocus={() => selectCell(cellKey)}
                    oninput={(e) => updateCellValue(cellKey, e.currentTarget.value)}
                    onkeydown={handleCellKeydown}
                    oncopy={handleCopy}
                    onpaste={handlePaste}
                  />
                </td>
              {/each}
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
  <div class="flex items-center justify-between gap-2 pt-1 border-t border-border/60">
    <div class="flex items-center gap-1 overflow-x-auto">
      {#each (validWorkbook ? sheets : []) as sheet (sheet.id)}
        {@const isActive = sheet.id === activeSheetId}
        <button
          type="button"
          class={cn(
            'px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer border',
            isActive
              ? 'bg-primary text-primary-foreground border-primary shadow-xs'
              : 'bg-card text-muted-foreground border-border/60 hover:text-foreground hover:bg-muted/60'
          )}
          onclick={() => {
            activeSheetId = sheet.id;
            selectedCell = 'A1';
            selectedRangeEnd = 'A1';
            selectionError = false;
            formulaInput = sheet.cells['A1'] ?? '';
          }}
        >
          {sheet.name}
        </button>
      {/each}

      {#if !readonly}
        <Button variant="ghost" size="sm" disabled={!validWorkbook || sheets.length >= limits.maxSheets} class="h-6 w-6 p-0 text-muted-foreground" onclick={addSheet} aria-label={i18n.t('spreadsheet.newSheet')} title={i18n.t('spreadsheet.newSheet')}>
          <Plus class="h-3.5 w-3.5" />
        </Button>
      {/if}
    </div>
  </div>
</div>
