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

export function measureSelectResponsiveTagFit(
  containerEl: HTMLElement | null,
  selectedValues: readonly (string | number)[],
  cache: Map<string | number, number>,
  reservePx: number,
): number | undefined {
  if (!containerEl || selectedValues.length === 0) return undefined;
  const containerW = containerEl.clientWidth;
  if (containerW <= 0) return undefined;
  const tagEls = Array.from(containerEl.querySelectorAll<HTMLElement>('[data-select-tag-value]'));
  for (const el of tagEls) {
    const rawKey = el.getAttribute('data-select-tag-value');
    if (rawKey !== null) {
      const w = el.getBoundingClientRect().width || el.offsetWidth;
      if (w > 0) cache.set(rawKey, w);
    }
  }
  const avail = Math.max(40, containerW - reservePx);
  let used = 0;
  let fit = 0;
  for (const val of selectedValues) {
    const w = cache.get(String(val)) ?? 72;
    if (used + w + 4 <= avail || fit === 0) {
      used += w + 4;
      fit += 1;
    } else {
      break;
    }
  }
  return fit < selectedValues.length ? fit : undefined;
}

export interface BatchPasteSelectOptions {
  rawText: string;
  separators?: readonly string[] | undefined;
  existingOptions: readonly SelectOptionItem[];
  selectedValues: readonly (string | number)[];
  isMultiple: boolean;
  allowCreate?: boolean | undefined;
  maxCount?: number | undefined;
}

export interface BatchPasteSelectResult {
  matchedValues: (string | number)[];
  added: SelectOptionItem[];
  unmatched: string[];
  nextSelected: (string | number)[];
  singleValue: string | number | undefined;
}

export const DEFAULT_BATCH_PASTE_SEPARATORS: readonly string[] = Object.freeze([
  '\r\n',
  '\n',
  '\t',
  ',',
  ';',
  '，',
  '；',
]);

/**
 * 批量粘贴分词与 O(1) 选项匹配引擎：
 * 支持多行制表符列表或逗号/分号分隔文本一键粘贴为多选标签，
 * 自动按 value / label 大小写不敏感匹配已有可选项、去重、遵守 `maxCount`，并在 `allowCreate` 下创建新标签。
 */
export function parseBatchPastedSelectTokens(input: BatchPasteSelectOptions): BatchPasteSelectResult | null {
  const { rawText, existingOptions, selectedValues, isMultiple, allowCreate = false, maxCount } = input;
  if (!rawText) return null;
  const seps = input.separators && input.separators.length > 0 ? input.separators : DEFAULT_BATCH_PASTE_SEPARATORS;
  if (!seps.some((sep) => rawText.includes(sep))) {
    return null;
  }

  const escaped = [...seps]
    .sort((a, b) => b.length - a.length)
    .map((s) => s.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&'))
    .join('|');
  const tokens = rawText
    .split(new RegExp(escaped, 'gu'))
    .map((s) => s.trim())
    .filter(Boolean);
  if (tokens.length === 0) return null;

  const byExactValue = new Map<string, SelectOptionItem>();
  const byLowerValue = new Map<string, SelectOptionItem>();
  const byLowerLabel = new Map<string, SelectOptionItem>();

  for (const opt of existingOptions) {
    const valStr = String(opt.value);
    if (!byExactValue.has(valStr)) byExactValue.set(valStr, opt);
    if (!byLowerValue.has(valStr.toLowerCase())) byLowerValue.set(valStr.toLowerCase(), opt);
    const lblLower = opt.label.trim().toLowerCase();
    if (lblLower && !byLowerLabel.has(lblLower)) byLowerLabel.set(lblLower, opt);
  }

  const matchedValues: (string | number)[] = [];
  const added: SelectOptionItem[] = [];
  const unmatched: string[] = [];
  const nextSelected: (string | number)[] = [...selectedValues];
  const selectedKeySet = new Set(nextSelected.map((v) => `${typeof v}:${v}`));
  let firstResolved: string | number | undefined;

  const tryAppendSelected = (val: string | number): void => {
    if (firstResolved === undefined) firstResolved = val;
    if (!isMultiple) return;
    const key = `${typeof val}:${val}`;
    if (selectedKeySet.has(key)) return;
    if (maxCount !== undefined && nextSelected.length >= maxCount) return;
    selectedKeySet.add(key);
    nextSelected.push(val);
  };

  for (const token of tokens) {
    const lower = token.toLowerCase();
    const hit = byExactValue.get(token) ?? byLowerValue.get(lower) ?? byLowerLabel.get(lower);
    if (hit) {
      if (!hit.disabled) {
        matchedValues.push(hit.value);
        tryAppendSelected(hit.value);
      }
      continue;
    }
    if (allowCreate) {
      const createdOpt: SelectOptionItem = { value: token, label: token };
      added.push(createdOpt);
      byExactValue.set(token, createdOpt);
      byLowerValue.set(lower, createdOpt);
      byLowerLabel.set(lblLowerKey(token), createdOpt);
      tryAppendSelected(token);
    } else {
      unmatched.push(token);
    }
  }

  if (matchedValues.length === 0 && added.length === 0 && unmatched.length === 0) {
    return null;
  }

  return {
    matchedValues,
    added,
    unmatched,
    nextSelected,
    singleValue: firstResolved,
  };
}

function lblLowerKey(s: string): string {
  return s.trim().toLowerCase();
}

export function splitSelectTokenInput(
  rawVal: string,
  separators: readonly string[],
  existingOptions: readonly SelectOptionItem[],
  selectedValues: readonly (string | number)[],
  isMultiple: boolean,
  maxCount: number | undefined,
): { added: SelectOptionItem[]; nextSelected: (string | number)[]; singleValue: string | undefined } | null {
  if (!rawVal || separators.length === 0 || !separators.some((sep) => rawVal.includes(sep))) {
    return null;
  }
  const res = parseBatchPastedSelectTokens({
    rawText: rawVal,
    separators,
    existingOptions,
    selectedValues,
    isMultiple,
    allowCreate: true,
    maxCount,
  });
  if (!res) return null;
  return {
    added: res.added,
    nextSelected: res.nextSelected,
    singleValue: res.singleValue !== undefined ? String(res.singleValue) : undefined,
  };
}

export function shouldTriggerPickerLoadMore(
  target: Pick<HTMLElement, 'scrollTop' | 'clientHeight' | 'scrollHeight'>,
  thresholdPx = 32,
): boolean {
  const safeThreshold = Number.isFinite(thresholdPx) ? Math.max(0, thresholdPx) : 32;
  const remaining = target.scrollHeight - target.scrollTop - target.clientHeight;
  return remaining <= safeThreshold;
}
