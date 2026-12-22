import type { Column, ColumnDef, Header, TableFeatures } from '@tanstack/table-core';
import {
  column_getAfter,
  column_getIsPinned,
  column_getStart,
  header_getSize,
} from '@tanstack/table-core/static-functions';
import type { FieldDefinition } from '@svadmin/core';
import { decodeBaseRecord, rejectProviderResponse, snapshotPlainData } from '@svadmin/core/schema';
import type { LightFilterItem } from './light-filter-types.js';
import { canMigrateLegacyListPreferences, type ListPreferenceScope } from './saved-list-views.js';
import type { AutoTableColumnField, AutoTableColumnsStateConfig } from './auto-table-types.js';
import { formatTableExportRows, type TableExportFieldSpec } from '../table-export.js';
import type { AutoTableSummaryColumn } from './auto-table-request.js';
import { copyTableRecord, tableExportRows, tableRowKey, type TableRecord } from './table-contract.js';

let confirmDialogModulePromise: Promise<typeof import('./ConfirmDialog.svelte')> | null = null;
export function getConfirmDialogModule(): Promise<typeof import('./ConfirmDialog.svelte')> {
  confirmDialogModulePromise ??= import('./ConfirmDialog.svelte');
  return confirmDialogModulePromise;
}

let detailSectionsModulePromise: Promise<typeof import('./DetailWorkspaceSections.svelte')> | null = null;
export function getDetailSectionsModule(): Promise<typeof import('./DetailWorkspaceSections.svelte')> {
  detailSectionsModulePromise ??= import('./DetailWorkspaceSections.svelte');
  return detailSectionsModulePromise;
}

export function resolveRowId(
  record: Record<string, unknown> | undefined | null,
  primaryKey = 'id',
): string | number {
  if (!record) return '';
  const pkVal = record[primaryKey];
  if (typeof pkVal === 'string' || (typeof pkVal === 'number' && Number.isFinite(pkVal))) return pkVal;
  const idVal = record['id'];
  if (typeof idVal === 'string' || (typeof idVal === 'number' && Number.isFinite(idVal))) return idVal;
  const keyVal = record['key'];
  if (typeof keyVal === 'string' || (typeof keyVal === 'number' && Number.isFinite(keyVal))) return keyVal;
  return '';
}

export function copyTableRecordForKey(value: unknown, primaryKey = 'id'): TableRecord {
  if (primaryKey === 'id') return copyTableRecord(value);
  const record = decodeBaseRecord(snapshotPlainData(value));
  const idVal = record[primaryKey] ?? record['id'] ?? record['key'];
  if (typeof idVal !== 'string' && !(typeof idVal === 'number' && Number.isFinite(idVal))) {
    return rejectProviderResponse();
  }
  return record as TableRecord;
}

export function checkedTableRowsForKey(rows: readonly unknown[], primaryKey = 'id'): TableRecord[] {
  const records = rows.map((row) => copyTableRecordForKey(row, primaryKey));
  const keys = new Set(records.map((record) => tableRowKey(resolveRowId(record, primaryKey))));
  if (keys.size !== records.length) return rejectProviderResponse();
  return records;
}

export function exportAutoTableRows(
  rows: readonly TableRecord[],
  fields: readonly TableExportFieldSpec[],
  primaryKey = 'id',
  options?: {
    summaryColumns?: readonly AutoTableSummaryColumn[] | undefined;
    columnEmptyText?: string | false | undefined;
  },
): Record<string, unknown>[] {
  const normalized = primaryKey === 'id'
    ? rows.map((r) => copyTableRecord(r))
    : rows.map((row) => copyTableRecord({ ...row, id: row['id'] ?? resolveRowId(row, primaryKey) }));
  const needsFormattedExport = Boolean(
    options?.summaryColumns?.length ||
    fields.some((f) => Boolean(
      f.exportFormatter ||
      f.valueEnum ||
      (f.options && f.options.length > 0) ||
      f.emptyText !== undefined ||
      (f.valueType ?? f.type) === 'percent' ||
      (f.valueType ?? f.type) === 'currency' ||
      (f.valueType ?? f.type) === 'money',
    )),
  );
  if (needsFormattedExport) {
    return formatTableExportRows({
      rows: normalized,
      fields,
      summaryColumns: options?.summaryColumns,
      columnEmptyText: options?.columnEmptyText,
    });
  }
  return tableExportRows(normalized, fields);
}

export function isColumnCheckboxDisabled(
  columnsState: AutoTableColumnsStateConfig | undefined,
  fields: readonly AutoTableColumnField[],
  columnId: string,
): boolean {
  const stateDisable = columnsState?.value?.[columnId]?.disable ?? columnsState?.defaultValue?.[columnId]?.disable;
  const fieldDisable = fields.find((f) => f.key === columnId)?.disable;
  const cfg = stateDisable ?? fieldDisable;
  if (cfg === true) return true;
  if (cfg && typeof cfg === 'object') return Boolean(cfg.checkbox);
  return false;
}

export function resolveCardBorderFlags(
  cardBordered: boolean | { search?: boolean; table?: boolean } | undefined,
  ghost: boolean,
): { tableBordered: boolean; searchBordered: boolean } {
  if (ghost) return { tableBordered: false, searchBordered: false };
  if (cardBordered === false) return { tableBordered: false, searchBordered: false };
  if (cardBordered && typeof cardBordered === 'object') {
    return {
      tableBordered: cardBordered.table !== false,
      searchBordered: cardBordered.search !== false,
    };
  }
  return { tableBordered: true, searchBordered: true };
}

export function resolvePaginationPositions(
  position:
    | Array<'topLeft' | 'topCenter' | 'topRight' | 'bottomLeft' | 'bottomCenter' | 'bottomRight'>
    | 'top'
    | 'bottom'
    | 'both'
    | undefined,
): { top: boolean; bottom: boolean } {
  if (!position) return { top: false, bottom: true };
  if (position === 'top') return { top: true, bottom: false };
  if (position === 'both') return { top: true, bottom: true };
  if (position === 'bottom') return { top: false, bottom: true };
  const top = position.some((p) => p.startsWith('top'));
  const bottom = position.some((p) => p.startsWith('bottom'));
  return { top, bottom: bottom || !top };
}

export function isColumnPinDisabled(
  columnsState: AutoTableColumnsStateConfig | undefined,
  fields: readonly AutoTableColumnField[],
  columnId: string,
): boolean {
  const stateDisable = columnsState?.value?.[columnId]?.disable ?? columnsState?.defaultValue?.[columnId]?.disable;
  const fieldDisable = fields.find((f) => f.key === columnId)?.disable;
  const cfg = stateDisable ?? fieldDisable;
  if (cfg === true) return true;
  if (cfg && typeof cfg === 'object') return Boolean(cfg.icon);
  return false;
}

export interface AutoTableScopeSnapshot {
  readonly contract: unknown;
  readonly resourceName: string;
  readonly provider: unknown;
  readonly meta: string | undefined;
  readonly tenant: unknown;
  readonly auth: unknown;
  readonly router: unknown;
  readonly permissionProvider: unknown;
  readonly canRead: boolean;
  readonly canDelete: boolean;
  readonly variables: unknown;
}

export function readLocalPreference(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function readScopedPreference(
  ready: boolean,
  scope: ListPreferenceScope,
  scopedKey: string,
  legacyKey: string,
): string | null {
  if (!ready) return null;
  const scoped = readLocalPreference(scopedKey);
  if (scoped !== null || !canMigrateLegacyListPreferences(scope)) return scoped;
  const legacy = readLocalPreference(legacyKey);
  if (legacy === null || typeof window === 'undefined') return null;
  try {
    localStorage.setItem(scopedKey, legacy);
    localStorage.removeItem(legacyKey);
  } catch { /* 迁移无法持久化时保持旧值可读 */ }
  return legacy;
}

export function sameScopeExceptIdentity(left: ListPreferenceScope, right: ListPreferenceScope): boolean {
  return left.resourceName === right.resourceName
    && left.providerName === right.providerName
    && left.tenantIdentity === right.tenantIdentity;
}

export function clonePlainValue(value: unknown): unknown {
  return value === undefined ? undefined : snapshotPlainData(value);
}

export function buildLightFilterItems(fields: readonly FieldDefinition[]): LightFilterItem[] {
  return fields.map((field) => {
    const resolvedType = (field as AutoTableColumnField).valueType ?? field.type;
    let type: LightFilterItem['type'] = 'input';
    if (resolvedType === 'multiselect' || resolvedType === 'checkbox-group') type = 'multiselect';
    else if (resolvedType === 'select' || resolvedType === 'radio' || resolvedType === 'radioButton' || resolvedType === 'segmented' || field.valueEnum) type = 'select';
    else if (resolvedType === 'boolean') type = 'switch';
    else if (resolvedType === 'date' || resolvedType === 'datetime') type = 'date';
    else if (resolvedType === 'daterange' || resolvedType === 'dateTimeRange') type = 'daterange';
    else if (resolvedType === 'digitRange') type = 'digitRange';
    else if (
      resolvedType === 'number' || resolvedType === 'currency' || resolvedType === 'money'
      || resolvedType === 'percent' || resolvedType === 'rate' || resolvedType === 'rating' || resolvedType === 'slider'
    ) type = 'number';
    else if (resolvedType === 'cascader') type = 'cascader';
    else if (resolvedType === 'tree-select' || resolvedType === 'treeselect') type = 'treeSelect';

    return {
      key: field.key,
      label: field.label,
      type,
      ...(field.valueEnum ? { valueEnum: field.valueEnum } : {}),
      ...(field.options ? { options: field.options.map((o) => ({ label: o.label, value: o.value })) } : {}),
      ...(field.treeOptions ? { treeOptions: field.treeOptions as NonNullable<LightFilterItem['treeOptions']> } : {}),
      ...(field.cascaderOptions ? { cascaderOptions: field.cascaderOptions as NonNullable<LightFilterItem['cascaderOptions']> } : {}),
    };
  });
}

export function computePaginationPages(currentPage: number, totalPages: number): (number | '...')[] {
  const pages: (number | '...')[] = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pages.push(i);
    return pages;
  }
  pages.push(1);
  if (currentPage > 3) pages.push('...');
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);
  for (let i = start; i <= end; i++) pages.push(i);
  if (currentPage < totalPages - 2) pages.push('...');
  pages.push(totalPages);
  return pages;
}

export function stickySide(column: Column<TableFeatures, TableRecord, unknown>): 'left' | 'right' | false {
  const pinned = column_getIsPinned(column);
  return pinned === 'start' ? 'left' : pinned === 'end' ? 'right' : false;
}

export function stickyEdgeAttr(
  column: Column<TableFeatures, TableRecord, unknown>,
  stickyEdgeIds: { left?: string | undefined; right?: string | undefined },
): 'left' | 'right' | undefined {
  const side = stickySide(column);
  if (side === 'left' && column.id === stickyEdgeIds.left) return 'left';
  if (side === 'right' && column.id === stickyEdgeIds.right) return 'right';
  return undefined;
}

export function columnStickyStyle(
  column: Column<TableFeatures, TableRecord, unknown>,
  explicitWidth?: number,
): string | undefined {
  const side = stickySide(column);
  const parts: string[] = [];
  if (explicitWidth !== undefined && Number.isFinite(explicitWidth)) {
    parts.push(`width:${explicitWidth}px`, `min-width:${explicitWidth}px`);
  }
  if (side === 'left') {
    const offset = column_getStart(column, 'start');
    parts.push(`--svadmin-sticky-offset:${offset}px`, `inset-inline-start:${offset}px`);
  } else if (side === 'right') {
    const offset = column_getAfter(column, 'end');
    parts.push(`--svadmin-sticky-offset:${offset}px`, `inset-inline-end:${offset}px`);
  }
  return parts.length > 0 ? parts.join(';') : undefined;
}

export function headerColumnStyle(
  header: Header<TableFeatures, TableRecord, unknown>,
  resizableColumns: boolean,
): string | undefined {
  const size = header_getSize(header);
  const explicitWidth = resizableColumns || (size != null && size !== 150) ? size : undefined;
  return columnStickyStyle(header.column, explicitWidth);
}

export function observeHorizontalScrollEdges(
  container: HTMLElement | null | undefined,
  onChange: (start: boolean, end: boolean) => void,
): () => void {
  if (!container) { onChange(false, false); return () => {}; }
  const sync = () => {
    const maxScroll = Math.max(0, container.scrollWidth - container.clientWidth);
    onChange(container.scrollLeft > 1, maxScroll > 1 && container.scrollLeft < maxScroll - 1);
  };
  sync();
  container.addEventListener('scroll', sync, { passive: true });
  const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(sync) : null;
  observer?.observe(container);
  return () => { container.removeEventListener('scroll', sync); observer?.disconnect(); };
}

export function tableScopesEqual(left: AutoTableScopeSnapshot, right: AutoTableScopeSnapshot): boolean {
  return left.contract === right.contract
    && left.resourceName === right.resourceName
    && left.provider === right.provider
    && left.meta === right.meta
    && left.tenant === right.tenant
    && left.auth === right.auth
    && left.router === right.router
    && left.permissionProvider === right.permissionProvider
    && left.canRead === right.canRead
    && left.canDelete === right.canDelete
    && left.variables === right.variables;
}

export function buildAutoTableColumns(options: {
  selectionColumnVisible: boolean;
  hasExpandedRowRender: boolean;
  visibleFields: readonly FieldDefinition[];
  resizableColumns: boolean;
  actionsLabel: string;
}): ColumnDef<TableFeatures, TableRecord, unknown>[] {
  return [
    ...(options.selectionColumnVisible ? [{
      id: '_select',
      header: () => '',
      cell: () => '',
      size: 40,
      enableSorting: false,
      enableResizing: false,
    } satisfies ColumnDef<TableFeatures, TableRecord, unknown>] : []),
    ...(options.hasExpandedRowRender ? [{
      id: '_expand',
      header: () => '',
      cell: () => '',
      size: 40,
      enableSorting: false,
      enableResizing: false,
    } satisfies ColumnDef<TableFeatures, TableRecord, unknown>] : []),
    ...options.visibleFields.map((field): ColumnDef<TableFeatures, TableRecord, unknown> => {
      const size = field.width ? parseInt(String(field.width)) : undefined;
      return {
        id: field.key,
        accessorKey: field.key,
        header: () => field.label,
        enableResizing: options.resizableColumns,
        ...(size === undefined ? {} : { size }),
      };
    }),
    {
      id: '_actions',
      header: () => options.actionsLabel,
      cell: () => '',
      size: 100,
      enableSorting: false,
      enableResizing: false,
    },
  ];
}

export function applyColumnOrder(
  columns: readonly ColumnDef<TableFeatures, TableRecord, unknown>[],
  columnOrder: readonly string[],
): ColumnDef<TableFeatures, TableRecord, unknown>[] {
  if (!columnOrder.length) return [...columns];
  const columnsById = new Map(columns.map((column) => [column.id, column]));
  const orderedIds = new Set(columnOrder);
  return [
    ...columnOrder.flatMap((id) => {
      const column = columnsById.get(id);
      return column ? [column] : [];
    }),
    ...columns.filter((column) => !orderedIds.has(column.id ?? '')),
  ];
}

export function computeSwappedColumnOrder(
  allIds: readonly string[],
  columnId: string,
  delta: -1 | 1,
): Array<{ id: string }> | null {
  const dataIds = allIds.filter((id) => !id.startsWith('_'));
  const currentDataIdx = dataIds.indexOf(columnId);
  const targetDataIdx = currentDataIdx + delta;
  if (currentDataIdx < 0 || targetDataIdx < 0 || targetDataIdx >= dataIds.length) return null;
  const neighborId = dataIds[targetDataIdx];
  const a = allIds.indexOf(columnId);
  const b = neighborId ? allIds.indexOf(neighborId) : -1;
  if (a < 0 || b < 0) return null;
  const itemA = allIds[a];
  const itemB = allIds[b];
  if (itemA === undefined || itemB === undefined) return null;
  const nextIds = [...allIds];
  nextIds[a] = itemB;
  nextIds[b] = itemA;
  return nextIds.map((id) => ({ id }));
}

export function resolveDraggableOrderedRows<TRow extends { id: string }>(
  base: TRow[],
  order: readonly string[] | null,
  enabled: boolean,
): TRow[] {
  if (!enabled || !order || order.length !== base.length) return base;
  const byId = new Map(base.map((row) => [row.id, row]));
  const ordered = order.map((id) => byId.get(id)).filter((row): row is TRow => row !== undefined);
  return ordered.length === base.length ? ordered : base;
}
