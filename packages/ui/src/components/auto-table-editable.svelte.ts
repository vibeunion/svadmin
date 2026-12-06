import type { AutoTableEditableConfig } from './auto-table-enhancements.js';
import { copyTableRecord } from './table-contract.js';

export interface AutoTableEditableController {
  isEditing: (key: string | number) => boolean;
  startEdit: (key: string | number, record: Record<string, unknown>) => void;
  updateDraft: (key: string | number, fieldKey: string, val: unknown) => void;
  getDraftValue: (key: string | number, fieldKey: string, fallback: unknown) => unknown;
  saveRow: (key: string | number, origin: Record<string, unknown>) => Promise<void>;
  cancelRow: (key: string | number, origin: Record<string, unknown>) => void;
}

export function createAutoTableEditableController(
  getConfig: () => AutoTableEditableConfig | undefined,
): AutoTableEditableController {
  let internalKeys = $state<Array<string | number>>([]);
  let drafts = $state<Record<string, Record<string, unknown>>>({});

  function activeKeys(): Array<string | number> {
    const cfg = getConfig();
    return cfg?.editableKeys ?? internalKeys;
  }

  function setKeys(next: Array<string | number>): void {
    const cfg = getConfig();
    if (cfg?.editableKeys === undefined) internalKeys = next;
    cfg?.onChange?.(next);
  }

  return {
    isEditing(key) {
      return activeKeys().some((k) => String(k) === String(key));
    },
    startEdit(key, record) {
      const cfg = getConfig();
      const sKey = String(key);
      drafts = { ...drafts, [sKey]: copyTableRecord(record) };
      if (cfg?.type === 'single') {
        setKeys([key]);
      } else if (!activeKeys().some((k) => String(k) === sKey)) {
        setKeys([...activeKeys(), key]);
      }
    },
    updateDraft(key, fieldKey, val) {
      const sKey = String(key);
      const current = drafts[sKey] ?? {};
      drafts = { ...drafts, [sKey]: { ...current, [fieldKey]: val } };
    },
    getDraftValue(key, fieldKey, fallback) {
      const draft = drafts[String(key)];
      return draft && fieldKey in draft ? draft[fieldKey] : fallback;
    },
    async saveRow(key, origin) {
      const sKey = String(key);
      const draft = drafts[sKey] ?? copyTableRecord(origin);
      await getConfig()?.onSave?.(key, draft, copyTableRecord(origin));
      const { [sKey]: _removed, ...rest } = drafts;
      drafts = rest;
      setKeys(activeKeys().filter((k) => String(k) !== sKey));
    },
    cancelRow(key, origin) {
      const sKey = String(key);
      getConfig()?.onCancel?.(key, copyTableRecord(origin));
      const { [sKey]: _removed, ...rest } = drafts;
      drafts = rest;
      setKeys(activeKeys().filter((k) => String(k) !== sKey));
    },
  };
}
