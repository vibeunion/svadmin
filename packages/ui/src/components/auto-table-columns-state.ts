import type { FieldDefinition } from '@svadmin/core';
import type { AutoTableColumnsStateConfig, AutoTableColumnStateValue } from './auto-table-types.js';
import type { AutoTableRecordCreatorProps } from './auto-table-enhancements.js';
import type { SavedListViewColumnPinning } from './saved-list-views.js';
import type { TableRecord } from './table-contract.js';

export function readColumnsStateFromStorage(
  config: AutoTableColumnsStateConfig | undefined,
): Record<string, AutoTableColumnStateValue> | undefined {
  if (!config) return undefined;
  if (config.value) return config.value;
  if (config.persistenceKey && typeof window !== 'undefined') {
    try {
      const store = config.persistenceType === 'sessionStorage' ? window.sessionStorage : window.localStorage;
      const raw = store.getItem(config.persistenceKey);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
          return parsed as Record<string, AutoTableColumnStateValue>;
        }
      }
    } catch {
      // Ignore storage failures
    }
  }
  return config.defaultValue;
}

export function persistColumnsState(
  config: AutoTableColumnsStateConfig | undefined,
  visibility: Readonly<Record<string, boolean>>,
  order: readonly string[],
  pinning: SavedListViewColumnPinning,
  sizing?: Readonly<Record<string, number>>,
): void {
  if (!config) return;
  const map: Record<string, AutoTableColumnStateValue> = {};
  const keys = new Set([
    ...Object.keys(visibility),
    ...order,
    ...pinning.left,
    ...pinning.right,
    ...(sizing ? Object.keys(sizing) : []),
  ]);
  for (const key of keys) {
    const orderIdx = order.indexOf(key);
    const fixed = pinning.left.includes(key) ? 'left' : pinning.right.includes(key) ? 'right' : undefined;
    const width = sizing?.[key];
    map[key] = {
      ...(key in visibility ? { show: visibility[key] } : {}),
      ...(orderIdx >= 0 ? { order: orderIdx } : {}),
      ...(fixed ? { fixed } : {}),
      ...(typeof width === 'number' && Number.isFinite(width) ? { width } : {}),
    };
  }
  config.onChange?.(map);
  if (config.persistenceKey && typeof window !== 'undefined') {
    try {
      const store = config.persistenceType === 'sessionStorage' ? window.sessionStorage : window.localStorage;
      store.setItem(config.persistenceKey, JSON.stringify(map));
    } catch {
      // Ignore storage failures
    }
  }
}

export function reorderColumnIdsList(
  currentOrder: readonly string[],
  fields: readonly FieldDefinition[],
  fromId: string,
  toId: string,
): Array<{ id: string }> | null {
  const base = currentOrder.length ? [...currentOrder] : fields.map((f) => f.key);
  const fromIdx = base.indexOf(fromId);
  const toIdx = base.indexOf(toId);
  if (fromIdx === -1 || toIdx === -1 || fromIdx === toIdx) return null;
  const [moved] = base.splice(fromIdx, 1);
  if (!moved) return null;
  base.splice(toIdx, 0, moved);
  return base.map((id) => ({ id }));
}

export function resolveColumnsStateRestore(
  restored: Record<string, AutoTableColumnStateValue> | undefined,
  baseFieldKeys: readonly string[],
): {
  visibility: Record<string, boolean>;
  order: string[] | undefined;
  pinning: SavedListViewColumnPinning | undefined;
  hasPinning: boolean;
  sizing: Record<string, number> | undefined;
} | undefined {
  if (!restored) return undefined;
  const visibility: Record<string, boolean> = {};
  const sizing: Record<string, number> = {};
  let hasOrder = false;
  let hasPinning = false;
  let hasSizing = false;
  const entries = Object.entries(restored);
  for (const [key, cfg] of entries) {
    if (!cfg || typeof cfg !== 'object') continue;
    if (cfg.show !== undefined) visibility[key] = cfg.show;
    if (typeof cfg.order === 'number') hasOrder = true;
    if (cfg.fixed === 'left' || cfg.fixed === 'right') hasPinning = true;
    if (typeof cfg.width === 'number' && Number.isFinite(cfg.width) && cfg.width >= 40) {
      sizing[key] = cfg.width;
      hasSizing = true;
    }
  }
  let order: string[] | undefined;
  if (hasOrder) {
    const allKeys = [...baseFieldKeys];
    for (const key of Object.keys(restored)) {
      if (!allKeys.includes(key)) allKeys.push(key);
    }
    const indexMap = new Map(allKeys.map((k, idx) => [k, idx]));
    order = [...allKeys].sort((a, b) => {
      const oa = restored[a]?.order;
      const ob = restored[b]?.order;
      if (oa !== undefined && ob !== undefined) return oa - ob;
      if (oa !== undefined) return -1;
      if (ob !== undefined) return 1;
      return (indexMap.get(a) ?? 0) - (indexMap.get(b) ?? 0);
    });
  }
  let pinning: SavedListViewColumnPinning | undefined;
  if (hasPinning) {
    const orderedKeys = order ?? [...baseFieldKeys, ...Object.keys(restored).filter((k) => !baseFieldKeys.includes(k))];
    const left: string[] = [];
    const right: string[] = [];
    for (const key of orderedKeys) {
      const fixed = restored[key]?.fixed;
      if (fixed === 'left') left.push(key);
      else if (fixed === 'right') right.push(key);
    }
    pinning = { left, right };
  }
  return { visibility, order, pinning, hasPinning, sizing: hasSizing ? sizing : undefined };
}

export function buildCreatorDraftRow(
  recordCreatorProps: AutoTableRecordCreatorProps | false | undefined,
  primaryKey = 'id',
): { row: TableRecord; id: string | number } {
  const cfg = recordCreatorProps || undefined;
  const base = cfg?.record ? cfg.record() : {};
  const existing = base[primaryKey] ?? base['id'];
  const id = (typeof existing === 'string' || typeof existing === 'number') ? existing : `new-${Date.now()}`;
  const row = primaryKey === 'id'
    ? { ...base, id }
    : { ...base, [primaryKey]: id };
  return { id, row: row as TableRecord };
}

export function mergeDraftRecords(
  records: readonly TableRecord[],
  drafts: readonly TableRecord[],
  recordCreatorProps: AutoTableRecordCreatorProps | false | undefined,
): TableRecord[] {
  if (drafts.length === 0) return [...records];
  return recordCreatorProps && recordCreatorProps.position === 'top'
    ? [...drafts, ...records]
    : [...records, ...drafts];
}

export type PersistedTableDensity = 'compact' | 'default' | 'comfortable';

export function normalizeTableDensityValue(raw: unknown): PersistedTableDensity | undefined {
  if (raw === 'compact' || raw === 'default' || raw === 'comfortable') return raw;
  if (raw === 'small' || raw === 'mini') return 'compact';
  if (raw === 'middle') return 'default';
  if (raw === 'large') return 'comfortable';
  return undefined;
}

export function readTableDensityFromStorage(
  config: AutoTableColumnsStateConfig | undefined,
): PersistedTableDensity | undefined {
  if (!config?.persistenceKey || typeof window === 'undefined') return undefined;
  try {
    const store = config.persistenceType === 'sessionStorage' ? window.sessionStorage : window.localStorage;
    return normalizeTableDensityValue(store.getItem(`${config.persistenceKey}:density`));
  } catch {
    return undefined;
  }
}

export function persistTableDensity(
  config: AutoTableColumnsStateConfig | undefined,
  density: PersistedTableDensity,
): void {
  if (!config?.persistenceKey || typeof window === 'undefined') return;
  try {
    const store = config.persistenceType === 'sessionStorage' ? window.sessionStorage : window.localStorage;
    store.setItem(`${config.persistenceKey}:density`, density);
  } catch {
    // Ignore storage failures
  }
}
