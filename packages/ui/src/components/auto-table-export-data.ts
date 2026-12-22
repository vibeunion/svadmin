import { downloadData, type ExportFormat } from '@svadmin/core';
import { table_getAllLeafColumns } from '@tanstack/table-core/static-functions';
import type { FieldDefinition, ResourceDefinition } from '@svadmin/core';
import type { AutoTableColumnGroup, AutoTableCellSpanContext, AutoTableCellSpanResult } from './auto-table-enhancements.js';
import type { TableRecord } from './table-contract.js';
import type { AutoTableSummaryColumn } from './auto-table-request.js';
import { downloadTableExportXlsx, serializeTableExportXlsx } from '../table-xlsx-export.js';
import { exportAutoTableRows } from './auto-table-helpers.js';
import type { TableFeatures } from '@tanstack/table-core';

export interface AutoTableExportDataOptions {
  format: ExportFormat;
  canRead: boolean;
  canExport: boolean;
  ok: boolean;
  isError: boolean;
  isFetching: boolean;
  rows: readonly Record<string, unknown>[];
  tbl: unknown;
  visibleFields: readonly FieldDefinition[];
  isColumnVisible: (key: string) => boolean;
  title: string | undefined;
  resource: ResourceDefinition;
  resourceName: string;
  primaryKey: string;
  columnGroups?: readonly AutoTableColumnGroup[] | undefined;
  cellSpan?: ((ctx: AutoTableCellSpanContext) => AutoTableCellSpanResult | undefined) | undefined;
  summaryColumns?: readonly AutoTableSummaryColumn[] | undefined;
  columnEmptyText?: string | false | undefined;
  onError: () => void;
}

export function runAutoTableExport(options: AutoTableExportDataOptions): void {
  if (
    !options.canRead
    || !options.canExport
    || !options.ok
    || options.isError
    || options.isFetching
    || options.rows.length === 0
  ) return;
  try {
    const exportFields = table_getAllLeafColumns(options.tbl as never).flatMap((column) => {
      const field = options.visibleFields.find((item) => item.key === column.id);
      return field && options.isColumnVisible(field.key) ? [field] : [];
    });
    if (!exportFields.length) return;
    if (options.format === 'xlsx') {
      const data = serializeTableExportXlsx({
        sheetName: options.title ?? options.resource.label ?? options.resourceName,
        rows: options.rows as Record<string, unknown>[],
        fields: exportFields,
        columnGroups: options.columnGroups as never,
        cellSpan: options.cellSpan as never,
        summaryColumns: options.summaryColumns,
        columnEmptyText: options.columnEmptyText,
      });
      downloadTableExportXlsx(data, `${options.resourceName}_export.xlsx`);
      return;
    }
    downloadData(
      exportAutoTableRows(
        options.rows as TableRecord[],
        exportFields,
        options.primaryKey,
        { summaryColumns: options.summaryColumns, columnEmptyText: options.columnEmptyText },
      ),
      options.resourceName,
      options.format,
    );
  } catch {
    options.onError();
  }
}

export type AutoTableFeatureArg = TableFeatures;
