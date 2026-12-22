import type { Snippet } from 'svelte';
import type { ControlVariant } from './component-config.js';
import type { SemanticSlotResolver, SemanticSlotsFor } from '../semantic-anatomy.js';
import {
  defaultFilterSelectOption,
  type ComboboxVirtualRow,
  type RichSelectMode,
  type RichSelectSize,
  type RichSelectStatus,
  type SelectFieldNames,
  type SelectOptionInput,
  type SelectOptionItem,
} from './select-utils.js';

export interface SelectLabeledValue {
  value: string | number;
  label: string;
}

export type RichSelectValue = string | number | SelectLabeledValue | null | (string | number | SelectLabeledValue)[];

export interface RichSelectProps {
  id?: string | undefined;
  value?: RichSelectValue | undefined;
  defaultValue?: RichSelectValue | undefined;
  options?: readonly SelectOptionInput[] | undefined;
  /** Cross-page fallback label map for selected values whose options are not in the current page. */
  fallbackLabels?: Readonly<Record<string, string>> | undefined;
  /** Resolve human-readable labels for selected values missing from the current option page. */
  resolveMissingLabels?: ((missingValues: readonly string[]) => Promise<Readonly<Record<string, string>>> | Readonly<Record<string, string>>) | undefined;
  fieldNames?: SelectFieldNames | undefined;
  mode?: RichSelectMode | undefined;
  multiple?: boolean | undefined;
  maxCount?: number | undefined;
  maxTagCount?: number | 'responsive' | undefined;
  maxTagPlaceholder?: ((omittedValues: SelectOptionItem[]) => string) | undefined;
  tokenSeparators?: string[] | undefined;
  /** 多选或配置 `tokenSeparators` 时，粘贴多行/分隔符文本自动拆分为批量选中项（默认 `true`） */
  splitOnPaste?: boolean | undefined;
  /** 多选模式下允许拖拽已选标签调整顺序（默认 `false`）。 */
  dragToSort?: boolean | undefined;
  /** 搜索或创建模式下输入框失焦时自动将非空输入固化为标签或匹配项（默认 `false`）。 */
  saveOnBlur?: boolean | undefined;
  labelInValue?: boolean | undefined;
  optionLabelProp?: string | undefined;
  popupMatchSelectWidth?: boolean | number | undefined;
  showArrow?: boolean | undefined;
  prefix?: Snippet | undefined;
  suffixIcon?: Snippet | undefined;
  virtual?: boolean | undefined;
  virtualList?: boolean | undefined;
  virtualItemHeight?: number | undefined;
  itemHeight?: number | undefined;
  allowCreate?: boolean | undefined;
  showSearch?: boolean | undefined;
  optionFilterProp?: string | undefined;
  filterOption?: boolean | ((query: string, option: SelectOptionItem) => boolean) | undefined;
  allowClear?: boolean | undefined;
  loading?: boolean | undefined;
  hasMore?: boolean | undefined;
  loadingMore?: boolean | undefined;
  loadMoreThreshold?: number | undefined;
  onLoadMore?: (() => void) | undefined;
  disabled?: boolean | undefined;
  size?: RichSelectSize | undefined;
  variant?: ControlVariant | undefined;
  status?: RichSelectStatus | undefined;
  invalid?: boolean | undefined;
  placeholder?: string | undefined;
  emptyText?: string | undefined;
  notFoundContent?: string | undefined;
  ariaLabel?: string | undefined;
  open?: boolean | undefined;
  defaultOpen?: boolean | undefined;
  class?: string | undefined;
  classNames?: SemanticSlotResolver<SemanticSlotsFor<'Select'>> | undefined;
  styles?: SemanticSlotResolver<SemanticSlotsFor<'Select'>> | undefined;
  header?: Snippet | undefined;
  footer?: Snippet | undefined;
  dropdownRender?: Snippet<[Snippet]> | undefined;
  renderOption?: Snippet<[SelectOptionItem, boolean]> | undefined;
  renderTag?: Snippet<[{ value: string | number; label: string; closable: boolean; onClose: () => void }]> | undefined;
  onchange?: ((value: RichSelectValue) => void) | undefined;
  onChange?: ((value: RichSelectValue) => void) | undefined;
  onsearch?: ((query: string) => void) | undefined;
  onSearch?: ((query: string) => void) | undefined;
  onclear?: (() => void) | undefined;
  onCreate?: ((value: string) => void) | undefined;
  onBatchPaste?: ((result: { matchedValues: (string | number)[]; addedValues: string[]; unmatchedTokens: string[] }) => void) | undefined;
  onDropdownVisibleChange?: ((open: boolean) => void) | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
  onPopupScroll?: ((event: Event) => void) | undefined;
}

export function resolveRichSelectSize(
  raw: unknown,
  componentSize: string | undefined,
  density: string | undefined,
): RichSelectSize {
  if (raw) return raw as RichSelectSize;
  if (componentSize === 'mini') return 'mini';
  if (density === 'compact' || componentSize === 'sm') return 'compact';
  if (componentSize === 'lg') return 'large';
  return 'default';
}

export function unwrapRichSelectScalar(item: string | number | SelectLabeledValue): string | number {
  return typeof item === 'object' && item !== null ? item.value : item;
}

export function toRichSelectScalarArray(currentValue: RichSelectValue | undefined): (string | number)[] {
  if (Array.isArray(currentValue)) return currentValue.map(unwrapRichSelectScalar);
  if (currentValue === null || currentValue === undefined || currentValue === '') return [];
  return [unwrapRichSelectScalar(currentValue)];
}

export function filterRichSelectOptions(options: {
  normalizedOptions: SelectOptionItem[];
  effectiveShowSearch: boolean;
  filterOption: boolean | ((query: string, option: SelectOptionItem) => boolean);
  query: string;
  optionFilterProp: string | undefined;
}): SelectOptionItem[] {
  const { normalizedOptions, effectiveShowSearch, filterOption, query, optionFilterProp } = options;
  if (!effectiveShowSearch || filterOption === false || !query.trim()) return normalizedOptions;
  if (typeof filterOption === 'function') {
    return normalizedOptions.filter((opt) => filterOption(query, opt));
  }
  if (optionFilterProp) {
    const q = query.trim().toLowerCase();
    return normalizedOptions.filter((opt) => {
      const raw =
        optionFilterProp === 'label'
          ? opt.label
          : optionFilterProp === 'value'
            ? opt.value
            : (opt.extra?.[optionFilterProp] ?? opt.label);
      return String(raw ?? '')
        .toLowerCase()
        .includes(q);
    });
  }
  return normalizedOptions.filter((opt) => defaultFilterSelectOption(query, opt));
}

export function computeRichSelectVirtualWindow<T extends { group?: string | undefined }>(
  virtualRows: readonly ComboboxVirtualRow<T>[],
  listScrollTop: number,
  itemHeight: number,
  visibleCount: number,
) {
  const start = Math.max(0, Math.floor(listScrollTop / itemHeight) - 2);
  const end = Math.min(virtualRows.length, start + visibleCount + 4);
  return {
    start,
    end,
    topPad: start * itemHeight,
    bottomPad: Math.max(0, (virtualRows.length - end) * itemHeight),
    rows: virtualRows.slice(start, end),
  };
}

export function buildRichSelectOptionLabelMap(
  normalizedOptions: readonly SelectOptionItem[],
  optionLabelProp: string | undefined,
): Map<string | number, string> {
  const map = new Map<string | number, string>();
  for (const opt of normalizedOptions) {
    const display = optionLabelProp
      ? String(opt.extra?.[optionLabelProp] ?? (optionLabelProp === 'value' ? opt.value : opt.label))
      : opt.label;
    map.set(opt.value, display);
  }
  return map;
}

export function canCreateRichSelectQuery(
  effectiveAllowCreate: boolean,
  query: string,
  normalizedOptions: readonly SelectOptionItem[],
): boolean {
  if (!effectiveAllowCreate) return false;
  const trimmed = query.trim();
  if (!trimmed) return false;
  const lower = trimmed.toLowerCase();
  return !normalizedOptions.some(
    (opt) => opt.label.toLowerCase() === lower || String(opt.value).toLowerCase() === lower,
  );
}

export function computeRichSelectActiveScrollTop<T extends { group?: string | undefined }>(
  virtualRows: readonly ComboboxVirtualRow<T>[],
  activeIndex: number,
  itemHeight: number,
  visibleCount: number,
  currentScrollTop: number,
): number | null {
  const rowIdx = virtualRows.findIndex((row) => row.kind === 'option' && row.optionIndex === activeIndex);
  if (rowIdx < 0) return null;
  const top = rowIdx * itemHeight;
  const bottom = top + itemHeight;
  const viewport = visibleCount * itemHeight;
  if (top < currentScrollTop) return top;
  if (bottom > currentScrollTop + viewport) return bottom - viewport;
  return currentScrollTop;
}

export function formatRichSelectEmitValue(
  next: string | number | null | (string | number)[],
  labelInValue: boolean,
  optionLabelMap: ReadonlyMap<string | number, string>,
): RichSelectValue {
  if (!labelInValue) return next;
  if (next === null) return null;
  if (Array.isArray(next)) {
    return next.map((v) => ({ value: v, label: optionLabelMap.get(v) ?? String(v) }));
  }
  return { value: next, label: optionLabelMap.get(next) ?? String(next) };
}

export function resolveRichSelectPopupInlineWidth(popupMatchSelectWidth: boolean | number): string | undefined {
  if (typeof popupMatchSelectWidth === 'number') return `width:${popupMatchSelectWidth}px`;
  if (popupMatchSelectWidth === false) return 'min-width:var(--bits-popover-anchor-width,12rem);width:auto';
  return undefined;
}

export type RichSelectKeyAction =
  | { type: 'open'; nextIndex: number }
  | { type: 'move'; nextIndex: number }
  | { type: 'create' }
  | { type: 'select'; index: number }
  | { type: 'close' }
  | { type: 'remove-last'; value: string | number };

export function evaluateRichSelectTriggerKeydown(options: {
  event: KeyboardEvent;
  disabled: boolean;
  open: boolean;
  canCreateQuery: boolean;
  filteredLength: number;
  activeIndex: number;
  isMultiple: boolean;
  query: string;
  selectedArray: readonly (string | number)[];
}): RichSelectKeyAction | null {
  const { event, disabled, open, canCreateQuery, filteredLength, activeIndex, isMultiple, query, selectedArray } =
    options;
  if (disabled) return null;
  const minIndex = canCreateQuery ? -1 : 0;
  const maxIndex = filteredLength - 1;
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    if (!open) return { type: 'open', nextIndex: minIndex };
    if (maxIndex >= minIndex) {
      const nextIndex =
        event.key === 'ArrowDown'
          ? activeIndex >= maxIndex
            ? minIndex
            : activeIndex + 1
          : activeIndex <= minIndex
            ? maxIndex
            : activeIndex - 1;
      return { type: 'move', nextIndex };
    }
    return null;
  }
  if (event.key === 'Home' && open && maxIndex >= minIndex) {
    event.preventDefault();
    return { type: 'move', nextIndex: minIndex };
  }
  if (event.key === 'End' && open && maxIndex >= minIndex) {
    event.preventDefault();
    return { type: 'move', nextIndex: maxIndex };
  }
  if (event.key === 'Enter' && open) {
    event.preventDefault();
    if (canCreateQuery && (activeIndex === -1 || filteredLength === 0)) {
      return { type: 'create' };
    }
    return { type: 'select', index: activeIndex };
  }
  if (event.key === 'Escape' && open) {
    event.preventDefault();
    return { type: 'close' };
  }
  if (event.key === 'Backspace' && isMultiple && !query && selectedArray.length > 0) {
    const last = selectedArray.at(-1);
    if (last !== undefined) return { type: 'remove-last', value: last };
  }
  return null;
}

export function reorderSelectedTagValues<T extends string | number>(
  selectedArray: readonly T[],
  fromIndex: number,
  toIndex: number,
): T[] {
  if (
    fromIndex === toIndex ||
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= selectedArray.length ||
    toIndex >= selectedArray.length
  ) {
    return [...selectedArray];
  }
  const next = [...selectedArray];
  const [moved] = next.splice(fromIndex, 1);
  if (moved !== undefined) next.splice(toIndex, 0, moved);
  return next;
}
