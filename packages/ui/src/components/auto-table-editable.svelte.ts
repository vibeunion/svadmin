import type { AutoTableEditableConfig } from './auto-table-enhancements.js';
import type { AutoTableColumnField, AutoTableEditableRowForm } from './auto-table-types.js';
import type { FormRule } from './form-context.svelte.js';
import { runFieldValidationRules } from './pro-form/pro-form-context.svelte.js';
import { copyTableRecordForKey, resolveRowId } from './auto-table-helpers.js';

export interface AutoTableEditableController {
  getDraftRows: () => Record<string, unknown>[];
  getPersistedDraftRows: () => Record<string, unknown>[];
  addCreatorDraft: (recordCreatorProps: AutoTableEditableConfig['recordCreatorProps'], primaryKey: string, builder: (props: AutoTableEditableConfig['recordCreatorProps'], pk: string) => { id: string | number; row: Record<string, unknown> }) => void;
  isEditing: (key: string | number) => boolean;
  isCellEditing: (key: string | number, fieldKey: string) => boolean;
  isNew: (key: string | number) => boolean;
  isSaving: (key: string | number) => boolean;
  getRowError: (key: string | number) => string | undefined;
  getCellError: (key: string | number, fieldKey: string) => string | undefined;
  getAlertMessage: () => string | null;
  clearAlertMessage: () => void;
  getDraftRow: (key: string | number, fallback: Record<string, unknown>) => Record<string, unknown>;
  getRowForm: (key: string | number, fallback: Record<string, unknown>) => AutoTableEditableRowForm;
  startEdit: (key: string | number, record: Record<string, unknown>, isNew?: boolean) => boolean;
  startCellEdit: (key: string | number, fieldKey: string, record: Record<string, unknown>) => boolean;
  updateDraft: (key: string | number, fieldKey: string, val: unknown, dataSource?: readonly Record<string, unknown>[]) => void;
  getDraftValue: (key: string | number, fieldKey: string, fallback: unknown) => unknown;
  saveRow: (key: string | number, origin: Record<string, unknown>) => Promise<void>;
  saveCell: (key: string | number, fieldKey: string, origin: Record<string, unknown>) => Promise<boolean>;
  deleteRow: (key: string | number, origin: Record<string, unknown>) => Promise<void>;
  cancelRow: (key: string | number, origin: Record<string, unknown>) => void;
  cancelCell: (key: string | number, fieldKey: string, origin: Record<string, unknown>) => void;
}

const NUMERIC_TYPES = new Set(['number', 'currency', 'money', 'percent', 'rate', 'rating', 'slider']);

function isFieldEditableForRow(field: AutoTableColumnField, draft: Record<string, unknown>, rowIndex: number): boolean {
  if (field.editable === undefined) return true;
  if (typeof field.editable === 'function') return field.editable(draft[field.key], draft, rowIndex);
  return field.editable !== false;
}

async function validateFieldRulesForRow(
  field: AutoTableColumnField,
  val: unknown,
  draft: Record<string, unknown>,
  form: AutoTableEditableRowForm,
  rowKey: string | number,
  rowIndex: number,
): Promise<string | undefined> {
  const fipRaw = field.formItemProps;
  const fip = typeof fipRaw === 'function' ? fipRaw(form, { rowKey, rowIndex, entity: draft }) : fipRaw;
  const rules: FormRule[] = [];
  if (field.required || fip?.['required']) rules.push({ required: true, message: `${field.label} is required` });
  if (field.min !== undefined) rules.push({ min: field.min, ...(NUMERIC_TYPES.has(field.valueType ?? field.type) ? { type: 'number' as const } : {}) });
  if (field.max !== undefined) rules.push({ max: field.max, ...(NUMERIC_TYPES.has(field.valueType ?? field.type) ? { type: 'number' as const } : {}) });
  if (field.pattern !== undefined) {
    const regex = field.pattern instanceof RegExp ? field.pattern : new RegExp(field.pattern);
    rules.push({ pattern: regex });
  }
  if (Array.isArray(field.rules)) rules.push(...field.rules);
  const rawFipRules = fip?.['rules'];
  const fipRules = typeof rawFipRules === 'function' ? rawFipRules(form, { rowKey, rowIndex, entity: draft }) : rawFipRules;
  if (Array.isArray(fipRules)) {
    for (const r of fipRules) {
      if (r && typeof r === 'object') rules.push(r as FormRule);
    }
  }
  if (rules.length > 0) {
    const isNumericField = NUMERIC_TYPES.has(field.valueType ?? field.type);
    for (const r of rules) {
      const ruleIsNum = isNumericField || r.type === 'number' || typeof val === 'number';
      if (r.required) {
        const empty = val === undefined || val === null || val === ''
          || (typeof val === 'string' && r.whitespace && val.trim() === '')
          || (Array.isArray(val) && val.length === 0);
        if (empty) return r.message ?? `${field.label} is required`;
      }
      if (val !== undefined && val !== null && val !== '') {
        if (ruleIsNum) {
          const num = Number(val);
          if (Number.isFinite(num)) {
            if (r.min !== undefined && num < r.min) return r.message ?? `Minimum value is ${r.min}`;
            if (r.max !== undefined && num > r.max) return r.message ?? `Maximum value is ${r.max}`;
          }
        }
        if (r.minLength !== undefined && String(val).length < r.minLength) {
          return r.message ?? `Minimum length is ${r.minLength}`;
        }
        if (r.maxLength !== undefined && String(val).length > r.maxLength) {
          return r.message ?? `Maximum length is ${r.maxLength}`;
        }
        if (r.pattern) {
          const safeRe = new RegExp(r.pattern.source, r.pattern.flags.replace('g', ''));
          if (!safeRe.test(String(val))) return r.message ?? 'Invalid format';
        }
      }
    }
    const msg = await runFieldValidationRules(field.key, val, rules, draft, `${field.label} is required`);
    if (msg) return msg;
  }
  if (field.validate) {
    const customMsg = field.validate(val, draft);
    if (customMsg) return customMsg;
  }
  return undefined;
}

export function createAutoTableEditableController(
  getConfig: () => AutoTableEditableConfig | undefined,
  getPrimaryKey: () => string = () => 'id',
  getDataSource?: () => readonly Record<string, unknown>[],
  getFields?: () => readonly AutoTableColumnField[],
  onRowPersisted?: (row: Record<string, unknown>, isNew: boolean, position: 'top' | 'bottom') => void,
  onRowDeleted?: (key: string | number) => void,
): AutoTableEditableController {
  let internalKeys = $state<Array<string | number>>([]);
  let drafts = $state<Record<string, Record<string, unknown>>>({});
  let draftRows = $state<Record<string, unknown>[]>([]);
  let persistedDraftRows = $state<Record<string, unknown>[]>([]);
  let savingKeys = $state<Record<string, boolean>>({});
  let activeCell = $state<{ key: string | number; fieldKey: string } | null>(null);
  let rowErrors = $state<Record<string, string>>({});
  let cellErrors = $state<Record<string, Record<string, string>>>({});
  let alertMessage = $state<string | null>(null);

  const isDraftKey = (k: string | number): boolean => {
    const pk = getPrimaryKey();
    return draftRows.some((r) => String(resolveRowId(r, pk)) === String(k));
  };
  const dropDraftRow = (k: string | number): void => {
    const pk = getPrimaryKey();
    draftRows = draftRows.filter((r) => String(resolveRowId(r, pk)) !== String(k));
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
      const cfg = getConfig();
      const maxLength = recordCreatorProps && typeof recordCreatorProps === 'object' ? recordCreatorProps.maxLength : undefined;
      if (maxLength !== undefined && (getDataSource?.() ?? []).length >= maxLength) {
        alertMessage = cfg?.onlyAddOneLineAlertMessage ?? `Maximum ${maxLength} rows allowed`;
        return;
      }
      const { id, row } = builder(recordCreatorProps, primaryKey);
      if (this.startEdit(id, row, true)) {
        draftRows = [...draftRows, row];
      }
    },
    isEditing(key) {
      return activeKeys().some((k) => String(k) === String(key));
    },
    isCellEditing(key, fieldKey) {
      return Boolean(activeCell && String(activeCell.key) === String(key) && activeCell.fieldKey === fieldKey);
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
      const pk = getPrimaryKey();
      return drafts[String(key)] ?? copyTableRecordForKey(fallback, pk);
    },
    getRowForm(key, fallback) {
      const sKey = String(key);
      const pk = getPrimaryKey();
      const applyValues = (patch: Record<string, unknown>) => {
        const cfg = getConfig();
        const current = drafts[sKey] ?? copyTableRecordForKey(fallback, pk);
        const updated = { ...current, ...patch };
        drafts = { ...drafts, [sKey]: updated };
        if (rowErrors[sKey]) {
          const { [sKey]: _drop, ...restErr } = rowErrors;
          rowErrors = restErr;
        }
        const existingCells = cellErrors[sKey];
        if (existingCells) {
          const nextCells = { ...existingCells };
          for (const fKey of Object.keys(patch)) Reflect.deleteProperty(nextCells, fKey);
          cellErrors = Object.keys(nextCells).length > 0
            ? { ...cellErrors, [sKey]: nextCells }
            : (() => {
                const { [sKey]: _dropRow, ...restAll } = cellErrors;
                return restAll;
              })();
        }
        if (cfg?.onValuesChange) {
          const source = getDataSource?.() ?? [];
          const nextList = source.map((row) =>
            String(resolveRowId(row, pk)) === sKey ? updated : copyTableRecordForKey(row, pk),
          );
          cfg.onValuesChange(updated, nextList);
        }
      };
      return {
        getFieldValue: (fieldKey) => {
          const draft = drafts[sKey];
          return draft && fieldKey in draft ? draft[fieldKey] : fallback[fieldKey];
        },
        setFieldValue: (fieldKey, val) => applyValues({ [fieldKey]: val }),
        setFieldsValue: (values) => applyValues(values),
        getFieldsValue: () => ({ ...(drafts[sKey] ?? copyTableRecordForKey(fallback, pk)) }),
      };
    },
    startEdit(key, record, isNew = false) {
      const cfg = getConfig();
      const pk = getPrimaryKey();
      const sKey = String(key);
      const current = activeKeys();
      const anotherActive = current.some((k) => String(k) !== sKey);
      if (cfg?.type === 'single' && anotherActive) {
        alertMessage = isNew
          ? (cfg.onlyAddOneLineAlertMessage ?? cfg.onlyOneLineEditorAlertMessage ?? 'Only one line can be added at a time')
          : (cfg.onlyOneLineEditorAlertMessage ?? 'Only one line can be edited at a time');
        return false;
      }
      if (isNew && cfg?.onlyAddOneLineAlertMessage !== undefined && anotherActive) {
        alertMessage = cfg.onlyAddOneLineAlertMessage;
        return false;
      }
      alertMessage = null;
      drafts = { ...drafts, [sKey]: copyTableRecordForKey(record, pk) };
      clearErrorsForRow(sKey);
      if (cfg?.type === 'single') {
        setKeys([key]);
      } else if (!current.some((k) => String(k) === sKey)) {
        setKeys([...current, key]);
      }
      return true;
    },
    startCellEdit(key, fieldKey, record) {
      const cfg = getConfig();
      const pk = getPrimaryKey();
      const sKey = String(key);
      if (cfg?.type === 'single' && activeCell && String(activeCell.key) !== sKey) {
        alertMessage = cfg.onlyOneLineEditorAlertMessage ?? 'Only one line can be edited at a time';
        return false;
      }
      alertMessage = null;
      if (!drafts[sKey]) {
        drafts = { ...drafts, [sKey]: copyTableRecordForKey(record, pk) };
      }
      const existingCells = cellErrors[sKey];
      if (existingCells && existingCells[fieldKey]) {
        const { [fieldKey]: _dropField, ...restFieldErrors } = existingCells;
        cellErrors = Object.keys(restFieldErrors).length > 0
          ? { ...cellErrors, [sKey]: restFieldErrors }
          : (() => { const { [sKey]: _dropRow, ...restAll } = cellErrors; return restAll; })();
      }
      activeCell = { key, fieldKey };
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
          String(resolveRowId(row, pk)) === sKey ? updated : copyTableRecordForKey(row, pk),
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
      const pk = getPrimaryKey();
      const cfg = getConfig();
      const draft = drafts[sKey] ?? copyTableRecordForKey(origin, pk);
      const wasNew = isDraftKey(key);
      const creatorPos = cfg?.recordCreatorProps && typeof cfg.recordCreatorProps === 'object'
        ? (cfg.recordCreatorProps.position ?? 'bottom')
        : 'bottom';
      savingKeys = { ...savingKeys, [sKey]: true };
      try {
        const scopedErrors: Record<string, string> = {};
        const fields = getFields?.() ?? [];
        if (fields.length > 0) {
          const source = getDataSource?.() ?? [];
          const rowIndex = Math.max(0, source.findIndex((r) => String(resolveRowId(r, pk)) === sKey));
          const form = this.getRowForm(key, origin);
          for (const field of fields) {
            if (field.key === pk || field.key === 'id') continue;
            if (!isFieldEditableForRow(field, draft, rowIndex)) continue;
            const errMsg = await validateFieldRulesForRow(field, draft[field.key], draft, form, key, rowIndex);
            if (errMsg) scopedErrors[field.key] = errMsg;
          }
        }
        if (cfg?.validateRow) {
          const verdict = await cfg.validateRow(key, draft);
          if (typeof verdict === 'string' && verdict) {
            rowErrors = { ...rowErrors, [sKey]: verdict };
            if (Object.keys(scopedErrors).length > 0) {
              cellErrors = { ...cellErrors, [sKey]: scopedErrors };
            }
            return;
          }
          if (verdict && typeof verdict === 'object') {
            for (const [fieldKey, msg] of Object.entries(verdict)) {
              if (msg) scopedErrors[fieldKey] = msg;
            }
          }
        }
        if (Object.keys(scopedErrors).length > 0) {
          cellErrors = { ...cellErrors, [sKey]: scopedErrors };
          return;
        }
        const savedRes = await cfg?.onSave?.(key, draft, copyTableRecordForKey(origin, pk));
        const finalRow = savedRes && typeof savedRes === 'object' && !Array.isArray(savedRes)
          ? copyTableRecordForKey({ ...draft, ...(savedRes as Record<string, unknown>) }, pk)
          : copyTableRecordForKey(draft, pk);
        onRowPersisted?.(finalRow, wasNew, creatorPos);
        const existingPersistedIdx = persistedDraftRows.findIndex((r) => String(resolveRowId(r, pk)) === sKey);
        if (existingPersistedIdx >= 0) {
          const nextPersisted = [...persistedDraftRows];
          nextPersisted[existingPersistedIdx] = finalRow;
          persistedDraftRows = nextPersisted;
        } else if (wasNew) {
          persistedDraftRows = creatorPos === 'top'
            ? [finalRow, ...persistedDraftRows]
            : [...persistedDraftRows, finalRow];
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
    async saveCell(key, fieldKey, origin) {
      const sKey = String(key);
      const pk = getPrimaryKey();
      const cfg = getConfig();
      const draft = drafts[sKey] ?? copyTableRecordForKey(origin, pk);
      savingKeys = { ...savingKeys, [sKey]: true };
      try {
        const fields = getFields?.() ?? [];
        const field = fields.find((f) => f.key === fieldKey);
        if (field) {
          const source = getDataSource?.() ?? [];
          const rowIndex = Math.max(0, source.findIndex((r) => String(resolveRowId(r, pk)) === sKey));
          const form = this.getRowForm(key, origin);
          const errMsg = await validateFieldRulesForRow(field, draft[fieldKey], draft, form, key, rowIndex);
          if (errMsg) {
            cellErrors = { ...cellErrors, [sKey]: { ...(cellErrors[sKey] ?? {}), [fieldKey]: errMsg } };
            return false;
          }
        }
        if (cfg?.validateRow) {
          const verdict = await cfg.validateRow(key, draft);
          if (typeof verdict === 'string' && verdict) {
            rowErrors = { ...rowErrors, [sKey]: verdict };
            return false;
          }
          if (verdict && typeof verdict === 'object' && verdict[fieldKey]) {
            cellErrors = { ...cellErrors, [sKey]: { ...(cellErrors[sKey] ?? {}), [fieldKey]: verdict[fieldKey] } };
            return false;
          }
        }
        const savedRes = await cfg?.onSave?.(key, draft, copyTableRecordForKey(origin, pk));
        const finalRow = savedRes && typeof savedRes === 'object' && !Array.isArray(savedRes)
          ? copyTableRecordForKey({ ...draft, ...(savedRes as Record<string, unknown>) }, pk)
          : copyTableRecordForKey(draft, pk);
        onRowPersisted?.(finalRow, isDraftKey(key), 'bottom');
        if (activeCell && String(activeCell.key) === sKey && activeCell.fieldKey === fieldKey) {
          activeCell = null;
        }
        const { [sKey]: _removed, ...rest } = drafts;
        drafts = rest;
        clearErrorsForRow(sKey);
        return true;
      } catch (err) {
        rowErrors = {
          ...rowErrors,
          [sKey]: err instanceof Error && err.message ? err.message : 'Save failed',
        };
        return false;
      } finally {
        const { [sKey]: _done, ...restSaving } = savingKeys;
        savingKeys = restSaving;
      }
    },
    cancelCell(key, fieldKey, origin) {
      const sKey = String(key);
      const pk = getPrimaryKey();
      if (activeCell && String(activeCell.key) === sKey && activeCell.fieldKey === fieldKey) {
        activeCell = null;
      }
      if (drafts[sKey]) {
        drafts = { ...drafts, [sKey]: { ...drafts[sKey], [fieldKey]: origin[fieldKey] } };
      }
      clearErrorsForRow(sKey);
      getConfig()?.onCancel?.(key, copyTableRecordForKey(origin, pk));
    },
    async deleteRow(key, origin) {
      const sKey = String(key);
      const pk = getPrimaryKey();
      const cfg = getConfig();
      savingKeys = { ...savingKeys, [sKey]: true };
      try {
        if (!isDraftKey(key)) {
          await cfg?.onDelete?.(key, copyTableRecordForKey(origin, pk));
          onRowDeleted?.(key);
        }
        dropDraftRow(key);
        persistedDraftRows = persistedDraftRows.filter((r) => String(resolveRowId(r, pk)) !== sKey);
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
      const pk = getPrimaryKey();
      getConfig()?.onCancel?.(key, copyTableRecordForKey(origin, pk));
      dropDraftRow(key);
      const { [sKey]: _removed, ...rest } = drafts;
      drafts = rest;
      clearErrorsForRow(sKey);
      alertMessage = null;
      setKeys(activeKeys().filter((k) => String(k) !== sKey));
    },
  };
}
