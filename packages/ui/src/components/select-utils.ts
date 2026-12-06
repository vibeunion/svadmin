export type RichSelectSize = 'mini' | 'small' | 'default' | 'large' | 'compact';
export type RichSelectMode = 'single' | 'multiple' | 'tags';
export type RichSelectStatus = 'normal' | 'error' | 'warning' | 'success';

export interface SelectOptionItem {
  label: string;
  value: string | number;
  disabled?: boolean | undefined;
  group?: string | undefined;
  extra?: Record<string, unknown> | undefined;
}

export type SelectOptionInput = string | number | Record<string, unknown>;

export interface SelectFieldNames {
  label?: string | undefined;
  value?: string | undefined;
  disabled?: string | undefined;
  group?: string | undefined;
  options?: string | undefined;
}

export function normalizeSelectOptions(
  raw: readonly SelectOptionInput[] | undefined,
  fieldNames?: SelectFieldNames,
): SelectOptionItem[] {
  if (!raw || raw.length === 0) return [];
  const labelKey = fieldNames?.label ?? 'label';
  const valueKey = fieldNames?.value ?? 'value';
  const disabledKey = fieldNames?.disabled ?? 'disabled';
  const groupKey = fieldNames?.group ?? 'group';
  const childrenKey = fieldNames?.options ?? 'options';

  const result: SelectOptionItem[] = [];
  for (const entry of raw) {
    if (typeof entry === 'string' || typeof entry === 'number') {
      result.push({ label: String(entry), value: entry });
      continue;
    }
    if (!entry || typeof entry !== 'object') continue;
    const nested = entry[childrenKey];
    if (Array.isArray(nested)) {
      const groupName = String(entry[labelKey] ?? entry['title'] ?? '');
      for (const child of nested) {
        if (typeof child === 'string' || typeof child === 'number') {
          result.push({ label: String(child), value: child, group: groupName });
        } else if (child && typeof child === 'object') {
          const rec = child as Record<string, unknown>;
          const val = rec[valueKey] ?? rec['id'] ?? rec['name'] ?? rec[labelKey] ?? '';
          const lbl = rec[labelKey] ?? rec['title'] ?? rec['name'] ?? val;
          result.push({
            label: String(lbl),
            value: typeof val === 'number' ? val : String(val),
            disabled: Boolean(rec[disabledKey]),
            group: groupName || (typeof rec[groupKey] === 'string' ? rec[groupKey] : undefined),
            extra: rec,
          });
        }
      }
      continue;
    }
    const rec = entry as Record<string, unknown>;
    const val = rec[valueKey] ?? rec['id'] ?? rec['name'] ?? rec[labelKey] ?? '';
    const lbl = rec[labelKey] ?? rec['title'] ?? rec['name'] ?? val;
    result.push({
      label: String(lbl),
      value: typeof val === 'number' ? val : String(val),
      disabled: Boolean(rec[disabledKey]),
      group: typeof rec[groupKey] === 'string' ? rec[groupKey] : undefined,
      extra: rec,
    });
  }
  return result;
}

export function groupSelectOptions(
  options: readonly SelectOptionItem[],
): Array<{ group: string | undefined; items: Array<{ opt: SelectOptionItem; index: number }> }> {
  const groups: Array<{ group: string | undefined; items: Array<{ opt: SelectOptionItem; index: number }> }> = [];
  const bucketMap = new Map<string, { group: string | undefined; items: Array<{ opt: SelectOptionItem; index: number }> }>();
  options.forEach((opt, index) => {
    const key = opt.group ?? '';
    let bucket = bucketMap.get(key);
    if (!bucket) {
      bucket = { group: opt.group, items: [] };
      bucketMap.set(key, bucket);
      groups.push(bucket);
    }
    bucket.items.push({ opt, index });
  });
  return groups;
}

export function defaultFilterSelectOption(query: string, option: SelectOptionItem): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return option.label.toLowerCase().includes(q) || String(option.value).toLowerCase().includes(q);
}

export type ComboboxVirtualRow<T extends { group?: string | undefined }> =
  | { kind: 'group'; label: string }
  | { kind: 'option'; opt: T; optionIndex: number };

export function buildComboboxVirtualRows<T extends { group?: string | undefined }>(
  options: readonly T[],
): ComboboxVirtualRow<T>[] {
  const rows: ComboboxVirtualRow<T>[] = [];
  let lastGroup: string | undefined;
  for (let i = 0; i < options.length; i += 1) {
    const opt = options[i];
    if (!opt) continue;
    if (opt.group && opt.group !== lastGroup) {
      lastGroup = opt.group;
      rows.push({ kind: 'group', label: opt.group });
    }
    rows.push({ kind: 'option', opt, optionIndex: i });
  }
  return rows;
}

export function groupComboboxOptions<T extends { group?: string | undefined }>(
  options: readonly T[],
): Array<{ group: string | undefined; items: Array<{ opt: T; index: number }> }> {
  const groups: Array<{ group: string | undefined; items: Array<{ opt: T; index: number }> }> = [];
  const byName = new Map<string, { group: string | undefined; items: Array<{ opt: T; index: number }> }>();
  options.forEach((opt, idx) => {
    const key = opt.group ?? '';
    let bucket = byName.get(key);
    if (!bucket) {
      bucket = { group: opt.group, items: [] };
      byName.set(key, bucket);
      groups.push(bucket);
    }
    bucket.items.push({ opt, index: idx });
  });
  return groups;
}
