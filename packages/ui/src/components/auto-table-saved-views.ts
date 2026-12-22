import type { Filter, Sort } from '@svadmin/core';
import {
  createTableSavedViewsController,
  type SavedTableViewPreset,
  type SavedTableViewStatePatch,
  type TableSavedViewsController,
} from '../table-saved-views.js';

export interface AutoTableSavedViewsCaptureInput {
  filters: readonly Filter[];
  sorters: readonly Sort[];
  columnOrder: readonly string[];
  columnVisibility: Readonly<Record<string, boolean>>;
  columnPinning?: { left: readonly string[]; right: readonly string[] } | undefined;
  density?: 'compact' | 'default' | 'comfortable' | undefined;
}

export interface AutoTableSavedViewsApplyInput {
  filterValues: Readonly<Record<string, string>>;
  sorters?: readonly Sort[] | undefined;
  hasSorting: boolean;
  columnVisibility: Record<string, boolean>;
  columnOrder: readonly string[];
  columnPinning?: { left: string[]; right: string[] } | undefined;
  density?: 'compact' | 'default' | 'comfortable' | undefined;
}

export interface AutoTableSavedViewsOptions {
  presets?: readonly SavedTableViewPreset[] | undefined;
  storageKey?: string | undefined;
  onSavedViewsChange?: ((views: readonly SavedTableViewPreset[]) => void) | undefined;
  capture: () => AutoTableSavedViewsCaptureInput;
  apply: (next: AutoTableSavedViewsApplyInput) => void;
}

export function createAutoTableSavedViewsController(
  options: AutoTableSavedViewsOptions,
): TableSavedViewsController {
  return createTableSavedViewsController({
    presets: options.presets,
    storageKey: options.storageKey,
    onSavedViewsChange: options.onSavedViewsChange,
    captureState: (): SavedTableViewStatePatch => {
      const state = options.capture();
      const filters: Record<string, unknown> = {};
      for (const filter of state.filters) {
        if ('field' in filter) filters[filter.field] = filter.value;
      }
      const hiddenColumns = Object.entries(state.columnVisibility)
        .filter(([, visible]) => visible === false)
        .map(([key]) => key);
      return {
        filters,
        sorting: state.sorters.map((sorter) => ({ id: sorter.field, desc: sorter.order === 'desc' })),
        columnOrder: [...state.columnOrder],
        hiddenColumns,
        ...(state.columnPinning
          ? {
              pinnedColumns: {
                left: [...state.columnPinning.left],
                right: [...state.columnPinning.right],
              },
            }
          : {}),
        ...(state.density ? { density: state.density } : {}),
      };
    },
    applyState: (preset) => {
      const current = options.capture();
      const filterValues: Record<string, string> = {};
      for (const [key, value] of Object.entries(preset.filters ?? {})) {
        filterValues[key] = value == null ? '' : typeof value === 'string' ? value : JSON.stringify(value);
      }
      const hidden = new Set(preset.hiddenColumns ?? []);
      const columnVisibility = { ...current.columnVisibility };
      for (const key of Object.keys(columnVisibility)) columnVisibility[key] = !hidden.has(key);
      for (const key of hidden) columnVisibility[key] = false;
      options.apply({
        filterValues,
        sorters: preset.sorting
          ? preset.sorting.map((sorter) => ({ field: sorter.id, order: sorter.desc ? 'desc' as const : 'asc' as const }))
          : undefined,
        hasSorting: Boolean(preset.sorting),
        columnVisibility,
        columnOrder: preset.columnOrder ? [...preset.columnOrder] : [...current.columnOrder],
        columnPinning: preset.pinnedColumns
          ? {
              left: [...(preset.pinnedColumns.left ?? [])],
              right: [...(preset.pinnedColumns.right ?? [])],
            }
          : undefined,
        density: preset.density,
      });
    },
  });
}
