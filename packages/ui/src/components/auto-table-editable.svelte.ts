import type { AutoTableEditableConfig } from './auto-table-enhancements.js';
import { copyTableRecord } from './table-contract.js';

export interface AutoTableEditableController {
  getDraftRows: () => Record<string, unknown>[];
  getPersistedDraftRows: () => Record<string, unknown>[];
  addCreatorDraft: (recordCreatorProps: AutoTableEditableConfig['recordCreatorProps'], primaryKey: string, builder: (props: AutoTableEditableConfig['recordCreatorProps'], pk: string) => { id: string | number; row: Record<string, unknown> }) => void;
  isEditing: (key: string | number) => boolean;
  isNew: (key: string | number) => boolean;
  isSaving: (key: string | number) => boolean;
  getRowError: (key: string | number) => string | undefined;
  getCellError: (key: string | number, fieldKey: string) => string | undefined;
  getAlertMessage: () => string | null;
  clearAlertMessage: () => void;
  getDraftRow: (key: string | number, fallback: Record<string, unknown>) => Record<string, unknown>;
  startEdit: (key: string | number, record: Record<string, unknown>, isNew?: boolean) => boolean;
  updateDraft: (key: string | number, fieldKey: string, val: unknown, dataSource?: readonly Record<string, unknown>[]) => void;
  getDraftValue: (key: string | number, fieldKey: string, fallback: unknown) => unknown;
  saveRow: (key: string | number, origin: Record<string, unknown>) => Promise<void>;
  deleteRow: (key: string | number, origin: Record<string, unknown>) => Promise<void>;
  cancelRow: (key: string | number, origin: Record<string, unknown>) => void;
}

export function createAutoTableEditableController(
  getConfig: () => AutoTableEditableConfig | undefined,
  getPrimaryKey: () => string = () => 'id',
  getDataSource?: () => readonly Record<string, unknown>[],
): AutoTableEditableController {
  let internalKeys = $state<Array<string | number>>([]);
  let drafts = $state<Record<string, Record<string, unknown>>>({});
  let draftRows = $state<Record<string, unknown>[]>([]);
  let persistedDraftRows = $state<Record<string, unknown>[]>([]);
  let savingKeys = $state<Record<string, boolean>>({});
  let rowErrors = $state<Record<string, string>>({});
  let cellErrors = $state<Record<string, Record<string, string>>>({});
  let alertMessage = $state<string | null>(null);

  const isDraftKey = (k: string | number): boolean => {
    const pk = getPrimaryKey();
    return draftRows.some((r) => String(r[pk] ?? r['id']) === String(k));
  };
  const dropDraftRow = (k: string | number): void => {
    const pk = getPrimaryKey();
    draftRows = draftRows.filter((r) => String(r[pk] ?? r['id']) !== String(k));
  };

  function activeKeys(): Array<string | number> {
    const cfg = getConfig();
    return cfg?.editableKeys ?? internalKeys;
  }

  function setKeys(next: Array<string | number>): void {
    const cfg = getConfig();
    if (cfg?.editableKeys === undefined) internalKeys = next;
    cfg?.onChange?.(next);
  }

  function clearErrorsForRow(sKey: string): void {
    if (rowErrors[sKey]) {
      const { [sKey]: _drop, ...rest } = rowErrors;
      rowErrors = rest;
    }
    if (cellErrors[sKey]) {
      const { [sKey]: _dropCells, ...restCells } = cellErrors;
      cellErrors = restCells;
    }
  }

  return {
    getDraftRows() {
      return draftRows;
    },
    getPersistedDraftRows() {
      return persistedDraftRows;
    },
    addCreatorDraft(recordCreatorProps, primaryKey, builder) {
      const { id, row } = builder(recordCreatorProps, primaryKey);
      if (this.startEdit(id, row, true)) {
        draftRows = [...draftRows, row];
      }
    },
    isEditing(key) {
      return activeKeys().some((k) => String(k) === String(key));
    },
    isNew(key) {
      return isDraftKey(key);
    },
    isSaving(key) {
      return Boolean(savingKeys[String(key)]);
    },
    getRowError(key) {
      return rowErrors[String(key)];
    },
    getCellError(key, fieldKey) {
      return cellErrors[String(key)]?.[fieldKey];
    },
    getAlertMessage() {
      return alertMessage;
    },
    clearAlertMessage() {
      alertMessage = null;
    },
    getDraftRow(key, fallback) {
      return drafts[String(key)] ?? copyTableRecord(fallback);
    },
    startEdit(key, record, isNew = false) {
      const cfg = getConfig();
      const sKey = String(key);
      const current = activeKeys();
      if (cfg?.type === 'single') {
        const anotherActive = current.some((k) => String(k) !== sKey);
        if (anotherActive) {
          alertMessage = isNew
            ? (cfg.onlyAddOneLineAlertMessage ?? cfg.onlyOneLineEditorAlertMessage ?? 'Only one line can be added at a time')
            : (cfg.onlyOneLineEditorAlertMessage ?? 'Only one line can be edited at a time');
          return false;
        }
      }
      alertMessage = null;
      drafts = { ...drafts, [sKey]: copyTableRecord(record) };
      clearErrorsForRow(sKey);
      if (cfg?.type === 'single') {
        setKeys([key]);
      } else if (!current.some((k) => String(k) === sKey)) {
        setKeys([...current, key]);
      }
      return true;
    },
    updateDraft(key, fieldKey, val, dataSource) {
      const sKey = String(key);
      const cfg = getConfig();
      const current = drafts[sKey] ?? {};
      const updated = { ...current, [fieldKey]: val };
      drafts = { ...drafts, [sKey]: updated };
      if (rowErrors[sKey]) {
        const { [sKey]: _drop, ...restErr } = rowErrors;
        rowErrors = restErr;
      }
      const existingCells = cellErrors[sKey];
      if (existingCells && existingCells[fieldKey]) {
        const { [fieldKey]: _dropField, ...restFieldErrors } = existingCells;
        cellErrors = Object.keys(restFieldErrors).length > 0
          ? { ...cellErrors, [sKey]: restFieldErrors }
          : (() => {
              const { [sKey]: _dropRow, ...restAll } = cellErrors;
              return restAll;
            })();
      }
      if (cfg?.onValuesChange) {
        const pk = getPrimaryKey();
        const source = dataSource ?? getDataSource?.() ?? [];
        const nextList = source.map((row) =>
          String(row[pk] ?? row['id']) === sKey ? updated : copyTableRecord(row),
        );
        cfg.onValuesChange(updated, nextList);
      }
    },
    getDraftValue(key, fieldKey, fallback) {
      const draft = drafts[String(key)];
      return draft && fieldKey in draft ? draft[fieldKey] : fallback;
    },
    async saveRow(key, origin) {
      const sKey = String(key);
      const cfg = getConfig();
      const draft = drafts[sKey] ?? copyTableRecord(origin);
      savingKeys = { ...savingKeys, [sKey]: true };
      try {
        if (cfg?.validateRow) {
          const verdict = await cfg.validateRow(key, draft);
          if (typeof verdict === 'string' && verdict) {
            rowErrors = { ...rowErrors, [sKey]: verdict };
            return;
          }
          if (verdict && typeof verdict === 'object') {
            const scoped: Record<string, string> = {};
            for (const [fieldKey, msg] of Object.entries(verdict)) {
              if (msg) scoped[fieldKey] = msg;
            }
            if (Object.keys(scoped).length > 0) {
              cellErrors = { ...cellErrors, [sKey]: scoped };
              return;
            }
          }
        }
        await cfg?.onSave?.(key, draft, copyTableRecord(origin));
        if (isDraftKey(key) && cfg?.recordCreatorProps && cfg.recordCreatorProps.newRecordType === 'dataSource') {
          persistedDraftRows = [...persistedDraftRows, copyTableRecord(draft)];
        }
        dropDraftRow(key);
        const { [sKey]: _removed, ...rest } = drafts;
        drafts = rest;
        clearErrorsForRow(sKey);
        alertMessage = null;
        setKeys(activeKeys().filter((k) => String(k) !== sKey));
      } catch (err) {
        rowErrors = {
          ...rowErrors,
          [sKey]: err instanceof Error && err.message ? err.message : 'Save failed',
        };
      } finally {
        const { [sKey]: _done, ...restSaving } = savingKeys;
        savingKeys = restSaving;
      }
    },
    async deleteRow(key, origin) {
      const sKey = String(key);
      const cfg = getConfig();
      savingKeys = { ...savingKeys, [sKey]: true };
      try {
        if (!isDraftKey(key)) await cfg?.onDelete?.(key, copyTableRecord(origin));
        dropDraftRow(key);
        const pk = getPrimaryKey();
        persistedDraftRows = persistedDraftRows.filter((r) => String(r[pk] ?? r['id']) !== sKey);
        const { [sKey]: _removed, ...rest } = drafts;
        drafts = rest;
        clearErrorsForRow(sKey);
        alertMessage = null;
        setKeys(activeKeys().filter((k) => String(k) !== sKey));
      } catch (err) {
        rowErrors = {
          ...rowErrors,
          [sKey]: err instanceof Error && err.message ? err.message : 'Delete failed',
        };
      } finally {
        const { [sKey]: _done, ...restSaving } = savingKeys;
        savingKeys = restSaving;
      }
    },
    cancelRow(key, origin) {
      const sKey = String(key);
      getConfig()?.onCancel?.(key, copyTableRecord(origin));
      dropDraftRow(key);
      const { [sKey]: _removed, ...rest } = drafts;
      drafts = rest;
      clearErrorsForRow(sKey);
      alertMessage = null;
      setKeys(activeKeys().filter((k) => String(k) !== sKey));
    },
  };
}
