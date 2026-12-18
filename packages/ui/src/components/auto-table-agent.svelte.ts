import {
  projectSafeAgentRecord,
  registerWebMcpTool,
  type WebMcpPropertySchema,
  type WebMcpToolDefinition,
} from '@svadmin/core/webmcp';
import type { FieldDefinition, Filter, Pagination, ResourceDefinition, Sort } from '@svadmin/core';
import { resolveRowId } from './auto-table-helpers.js';
import { tableRowKey } from './table-contract.js';

export interface AutoTableAgentBindingOptions {
  readonly getResourceName: () => string;
  readonly getResource: () => ResourceDefinition;
  readonly getPrimaryKey: () => string;
  readonly getCanRead: () => boolean;
  readonly getSelectable: () => boolean;
  readonly getSelectionMode: () => 'checkbox' | 'radio';
  readonly getRecords: () => readonly Record<string, unknown>[];
  readonly getTotal: () => number;
  readonly getIsFetching: () => boolean;
  readonly getSearchText: () => string;
  readonly getFilters: () => readonly Filter[];
  readonly getSorters: () => readonly Sort[];
  readonly getPagination: () => Pagination;
  readonly getSelectedIds: () => readonly (string | number)[];
  readonly getFilterableFields: () => readonly FieldDefinition[];
  readonly setFilterValue: (field: string, value: string) => void;
  readonly clearFilters: () => void;
  readonly commitSearch: (query: string) => void;
  readonly clearSearch: () => void;
  readonly setPageInfo: (info: Partial<{ current: number; pageSize: number }>) => void;
  readonly selectIds: (ids: readonly (string | number)[]) => void;
  readonly clearSelection: () => void;
}

/**
 * Registers live WebMCP + `window.__SVADMIN_AGENT__` tools for an `AutoTable` instance:
 * - `svadmin_table_<resource>_inspect` (read-only snapshot of rows, filters, pagination, selection)
 * - `svadmin_table_<resource>_filter` (structured filter/search/page jump without DOM clicks)
 * - `svadmin_table_<resource>_select` (programmatic row selection for batch actions)
 */
export function bindAutoTableAgentTools(options: AutoTableAgentBindingOptions): void {
  $effect(() => {
    const resourceName = options.getResourceName();
    const canRead = options.getCanRead();
    if (!resourceName || !canRead) return;

    const resource = options.getResource();
    const filterableFields = options.getFilterableFields();
    const selectable = options.getSelectable();
    const controller = new AbortController();
    const prefix = `svadmin_table_${resourceName}`;

    const filterProperties: Record<string, WebMcpPropertySchema> = {
      q: { type: 'string', description: 'Keyword search query applied to searchable columns' },
      page: { type: 'number', description: '1-indexed page number' },
      pageSize: { type: 'number', description: 'Rows per page' },
      clear: { type: 'boolean', description: 'When true, clears existing filters and search before applying new criteria' },
    };
    for (const field of filterableFields) {
      const enumValues = field.options?.map((o) => o.value);
      filterProperties[field.key] = {
        type: 'string',
        description: `Exact or option filter for ${field.label || field.key}`,
        ...(enumValues && enumValues.length > 0 ? { enum: enumValues } : {}),
      };
    }

    const tools: WebMcpToolDefinition[] = [
      {
        name: `${prefix}_inspect`,
        description: `Inspect visible ${resource.label || resourceName} table rows (sanitized), total count, active filters, pagination, and selected row IDs.`,
        resource: resourceName,
        component: 'AutoTable',
        inputSchema: { type: 'object', properties: {}, additionalProperties: false },
        annotations: {
          readOnlyHint: true,
          destructiveHint: false,
          idempotentHint: true,
          requiresConfirmation: false,
        },
        execute: () => {
          const pk = options.getPrimaryKey();
          const records = options.getRecords();
          return {
            resource: resourceName,
            primaryKey: pk,
            loading: options.getIsFetching(),
            total: options.getTotal(),
            pagination: { ...options.getPagination() },
            search: options.getSearchText(),
            filters: options.getFilters().map((f) => ({ ...f })),
            sorters: options.getSorters().map((s) => ({ ...s })),
            selectedIds: [...options.getSelectedIds()],
            filterableFields: filterableFields.map((f) => f.key),
            rows: records.map((row) => projectSafeAgentRecord(row, { resource })),
          };
        },
      },
      {
        name: `${prefix}_filter`,
        description: `Filter, search, or paginate the ${resource.label || resourceName} table directly via structured parameters.`,
        resource: resourceName,
        component: 'AutoTable',
        inputSchema: {
          type: 'object',
          properties: filterProperties,
          additionalProperties: false,
        },
        annotations: {
          readOnlyHint: true,
          destructiveHint: false,
          idempotentHint: true,
          requiresConfirmation: false,
        },
        execute: (args) => {
          if (args['clear'] === true) {
            options.clearFilters();
            options.clearSearch();
          }
          if (typeof args['q'] === 'string') {
            if (args['q'].trim().length === 0) options.clearSearch();
            else options.commitSearch(args['q']);
          }
          const allowedFilterKeys = new Set(filterableFields.map((f) => f.key));
          const appliedFilters: Record<string, string> = {};
          for (const [key, val] of Object.entries(args)) {
            if (!allowedFilterKeys.has(key) || val === undefined || val === null) continue;
            const strVal = String(val);
            options.setFilterValue(key, strVal);
            appliedFilters[key] = strVal;
          }
          const nextPage = typeof args['page'] === 'number' && Number.isSafeInteger(args['page']) && args['page'] >= 1
            ? args['page']
            : undefined;
          const nextSize = typeof args['pageSize'] === 'number' && Number.isSafeInteger(args['pageSize']) && args['pageSize'] >= 1
            ? args['pageSize']
            : undefined;
          if (nextPage !== undefined || nextSize !== undefined) {
            options.setPageInfo({
              ...(nextPage !== undefined ? { current: nextPage } : {}),
              ...(nextSize !== undefined ? { pageSize: nextSize } : {}),
            });
          }
          return {
            resource: resourceName,
            search: options.getSearchText(),
            appliedFilters,
            pagination: { ...options.getPagination() },
          };
        },
      },
    ];

    if (selectable) {
      tools.push({
        name: `${prefix}_select`,
        description: `Select or clear row IDs on the ${resource.label || resourceName} table without triggering destructive batch mutations.`,
        resource: resourceName,
        component: 'AutoTable',
        inputSchema: {
          type: 'object',
          properties: {
            ids: {
              type: 'array',
              items: { type: 'string' },
              description: 'Primary key values to select on the current table',
            },
            clear: {
              type: 'boolean',
              description: 'Clear all currently selected rows',
            },
          },
          additionalProperties: false,
        },
        annotations: {
          readOnlyHint: false,
          destructiveHint: false,
          idempotentHint: true,
          requiresConfirmation: false,
        },
        execute: (args) => {
          if (args['clear'] === true) {
            options.clearSelection();
            return { resource: resourceName, selectedIds: [] };
          }
          const rawIds = Array.isArray(args['ids']) ? args['ids'] : [];
          const pk = options.getPrimaryKey();
          const records = options.getRecords();
          const resolvedIds: Array<string | number> = rawIds
            .filter((v): v is string | number => typeof v === 'string' || typeof v === 'number')
            .map((candidate) => {
              const matched = records.find(
                (row) => String(resolveRowId(row, pk)) === String(candidate),
              );
              return matched ? resolveRowId(matched, pk) : candidate;
            });
          const limited =
            options.getSelectionMode() === 'radio' ? resolvedIds.slice(0, 1) : resolvedIds;
          options.selectIds(limited);
          return {
            resource: resourceName,
            selectedIds: [...options.getSelectedIds()],
          };
        },
      });
    }

    for (const tool of tools) {
      registerWebMcpTool(tool, { signal: controller.signal });
    }

    return () => {
      controller.abort();
    };
  });
}

export { tableRowKey };
