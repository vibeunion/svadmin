/**
 * Horizon-14: DescriptionList 内联编辑辅助类型与值转换。
 */

export type DescriptionInlineValueType = 'text' | 'number' | 'select' | 'date';

export interface DescriptionInlineOption {
  readonly label: string;
  readonly value: string;
}

export interface DescriptionInlineEditSaveContext {
  readonly key: string;
  readonly nextValue: unknown;
  readonly item: Record<string, unknown>;
}

export type DescriptionInlineSaveHandler =
  | ((key: string, nextValue: unknown, item: Record<string, unknown>) => boolean | Promise<boolean>)
  | ((key: string, nextValue: unknown, item: Record<string, unknown>) => void | Promise<void>);

export interface DescriptionInlineEditConfig {
  readonly onSave?: DescriptionInlineSaveHandler | undefined;
  readonly editableKeys?: readonly string[] | undefined;
}

export type DescriptionEditableProp = boolean | DescriptionInlineEditConfig;

export function resolveDescriptionCellKey(item: { key?: string | undefined; label?: string | undefined }, index: number): string {
  if (typeof item.key === 'string' && item.key.length > 0) return item.key;
  if (typeof item.label === 'string' && item.label.length > 0) return item.label;
  return `item-${index}`;
}

export function isDescriptionItemEditable(options: {
  editable: DescriptionEditableProp | undefined;
  item: { editable?: boolean | undefined };
  cellKey: string;
}): boolean {
  const { editable, item, cellKey } = options;
  if (item.editable === false) return false;
  if (item.editable === true) return true;
  if (editable === true) return true;
  if (editable && typeof editable === 'object') {
    const keys = editable.editableKeys;
    if (keys && keys.length > 0) return keys.includes(cellKey);
    return true;
  }
  return false;
}

export function parseDescriptionInlineValue(
  raw: string,
  valueType: DescriptionInlineValueType | undefined,
):
  | { ok: true; value: unknown }
  | { ok: false; error: string } {
  if (valueType === 'number') {
    const trimmed = raw.trim();
    if (trimmed === '') return { ok: true, value: null };
    const parsed = Number(trimmed);
    if (!Number.isFinite(parsed)) return { ok: false, error: `Invalid number: ${raw}` };
    return { ok: true, value: parsed };
  }
  if (valueType === 'date') {
    const trimmed = raw.trim();
    if (trimmed === '') return { ok: true, value: '' };
    if (Number.isNaN(Date.parse(trimmed))) return { ok: false, error: `Invalid date: ${raw}` };
    return { ok: true, value: trimmed };
  }
  return { ok: true, value: raw };
}

export function initialDescriptionDraftValue(value: unknown, valueType: DescriptionInlineValueType | undefined): string {
  if (value === null || value === undefined) return '';
  if (valueType === 'date' && typeof value === 'string') {
    const match = /^(\d{4}-\d{2}-\d{2})/u.exec(value);
    return match?.[1] ?? value;
  }
  return String(value);
}
