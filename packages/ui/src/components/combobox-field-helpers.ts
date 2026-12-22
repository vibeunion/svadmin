import { definedReactiveOptions } from '@svadmin/core/options';
import { observeDualOverlayGeometry } from '../overlay-geometry.js';
import { buildComboboxVirtualRows, groupComboboxOptions } from './select-utils.js';
import type { Snippet } from 'svelte';
import { on } from 'svelte/events';
import type { HTMLButtonAttributes } from 'svelte/elements';
import type { BaseRecord, Filter, useResourceContract } from '@svadmin/core';
import type { ButtonProps } from './ui/button/index.js';
import type { ControlVariant } from './component-config.js';

export interface ComboboxOption {
  value: string | number;
  label: string;
  group?: string | undefined;
  disabled?: boolean | undefined;
}

export type ComboboxSize = 'mini' | 'small' | 'default' | 'large' | 'compact';

export interface ComboboxFieldProps extends Omit<
  HTMLButtonAttributes,
  'value' | 'onchange' | 'children' | 'onclick' | 'type'
> {
  resource?: string | undefined;
  options?: ComboboxOption[] | undefined;
  value?: string | number | null | (string | number)[] | undefined;
  onchange?: ((value: string | number | null | (string | number)[]) => void) | undefined;
  optionLabel?: string | undefined;
  optionValue?: string | undefined;
  placeholder?: string | undefined;
  searchable?: boolean | undefined;
  multiple?: boolean | undefined;
  maxTagCount?: number | 'responsive' | undefined;
  allowCreate?: boolean | undefined;
  allowClear?: boolean | undefined;
  tokenSeparators?: readonly string[] | undefined;
  splitOnPaste?: boolean | undefined;
  autoAlignPopupWidth?: boolean | 'min' | number | undefined;
  footer?: Snippet | undefined;
  size?: ComboboxSize | undefined;
  variant?: ControlVariant | undefined;
  status?: 'normal' | 'error' | 'warning' | 'success' | undefined;
  portal?: boolean | undefined;
  renderOption?: Snippet<[ComboboxOption, boolean]>;
  renderTag?: Snippet<[{ value: string | number; label: string; onClose: () => void }]>;
  onCreate?: ((input: string) => void | Promise<void>) | undefined;
  onBatchPaste?: ((result: { matchedValues: (string | number)[]; addedValues: string[]; unmatchedTokens: string[] }) => void) | undefined;
  onSearch?: ((value: string) => Filter[]) | undefined;
  fetchSize?: number | undefined;
  requestTimeout?: number | undefined;
  virtualized?: boolean | undefined;
  itemHeight?: number | undefined;
  viewportHeight?: number | undefined;
  id?: string | undefined;
  class?: string | undefined;
}

export function createStaticComboboxSelectStub() {
  return {
    options: [] as ComboboxOption[],
    isLoading: false,
    isFetching: false,
    isError: false,
    query: { data: undefined as { options: ComboboxOption[]; total: number } | undefined, isFetching: false },
    defaultValueQuery: { isError: false },
    cancel: () => {},
    refetch: () => {},
  };
}

export function extractComboboxRecordValue(row: BaseRecord, field: string): string | number {
  const candidate = row[field];
  if (typeof candidate === 'string' || (typeof candidate === 'number' && Number.isFinite(candidate))) {
    return candidate;
  }
  throw new TypeError('Invalid select value field');
}

export function createComboboxMenuInteractions(options: {
  isOpen: () => boolean;
  getPopupEl: () => HTMLElement | null;
  onClose: () => void;
  onKeydown: (event: KeyboardEvent) => void;
}) {
  return function menuInteractions(node: HTMLElement) {
    const handler = (e: MouseEvent) => {
      const popupEl = options.getPopupEl();
      if (e.target instanceof Node && !node.contains(e.target) && !popupEl?.contains(e.target) && options.isOpen()) {
        options.onClose();
      }
    };
    document.addEventListener('click', handler, true);
    const removeKeydown = on(node, 'keydown', options.onKeydown);
    return {
      destroy() {
        document.removeEventListener('click', handler, true);
        removeKeydown();
      },
    };
  };
}

export function resolveComboboxSize(
  raw: unknown,
  componentSize: string | undefined,
  density: string | undefined,
): ComboboxSize {
  if (raw) return raw as ComboboxSize;
  if (componentSize === 'mini') return 'mini';
  if (density === 'compact' || componentSize === 'sm') return 'compact';
  if (componentSize === 'lg') return 'large';
  return 'default';
}

export function normalizeComboboxMetrics(
  fetchSize: number,
  itemHeight: number,
  viewportHeight: number,
): {
  normalizedFetchSize: number;
  normalizedItemHeight: number;
  normalizedViewportHeight: number;
  menuViewportHeight: number;
} {
  const normalizedFetchSize = Number.isSafeInteger(fetchSize) && fetchSize >= 10 && fetchSize <= 200 ? fetchSize : 50;
  const normalizedItemHeight =
    Number.isSafeInteger(itemHeight) && itemHeight >= 32 && itemHeight <= 100 ? itemHeight : 36;
  const normalizedViewportHeight =
    Number.isSafeInteger(viewportHeight) && viewportHeight >= 120 && viewportHeight <= 800 ? viewportHeight : 280;
  const full = Math.max(1, Math.floor(normalizedViewportHeight / normalizedItemHeight));
  const menuViewportHeight = full * normalizedItemHeight + Math.round(normalizedItemHeight / 2);
  return {
    normalizedFetchSize,
    normalizedItemHeight,
    normalizedViewportHeight,
    menuViewportHeight,
  };
}

export function sameComboboxSourceScope<T extends Record<string, unknown>>(left: T, right: T): boolean {
  return (Object.keys(left) as (keyof T)[]).every((key) => left[key] === right[key]);
}

export function evaluateComboboxSearchFilters(options: {
  appliedSearch: string;
  optionLabel: string;
  searchable: boolean;
  onSearch: ((value: string) => Filter[]) | undefined;
}): { filters: Filter[]; invalid: boolean } {
  const { appliedSearch, optionLabel, searchable, onSearch } = options;
  try {
    if (!appliedSearch || (!onSearch && !searchable)) {
      return { filters: [], invalid: false };
    }
    const filters: Filter[] = onSearch
      ? onSearch(appliedSearch)
      : [{ field: optionLabel, operator: 'contains', value: appliedSearch }];
    return { filters, invalid: false };
  } catch {
    return { filters: [], invalid: true };
  }
}

export function resolveComboboxAvailableOptions<TScope extends Record<string, unknown>>(options: {
  staticMode: boolean;
  searchInputValue: string;
  staticOptionsProp: readonly ComboboxOption[] | undefined;
  createdStaticOptions: readonly ComboboxOption[];
  isError: boolean;
  invalidFilters: boolean;
  loaded: { scope: TScope; search: string; options: ComboboxOption[] } | undefined;
  sourceScope: TScope;
  appliedSearch: string;
  selectOptions: readonly ComboboxOption[];
}): ComboboxOption[] {
  const {
    staticMode,
    searchInputValue,
    staticOptionsProp,
    createdStaticOptions,
    isError,
    invalidFilters,
    loaded,
    sourceScope,
    appliedSearch,
    selectOptions,
  } = options;
  if (staticMode) {
    const q = searchInputValue.trim().toLowerCase();
    const base = [...(staticOptionsProp ?? []), ...createdStaticOptions];
    if (!q) return base;
    return base.filter((opt) => opt.label.toLowerCase().includes(q) || String(opt.value).toLowerCase().includes(q));
  }
  if (isError || invalidFilters) return [];
  const merged = new Map<string | number, ComboboxOption>(
    loaded && sameComboboxSourceScope(loaded.scope, sourceScope) && loaded.search === appliedSearch
      ? loaded.options.map((option) => [option.value, option])
      : [],
  );
  for (const option of selectOptions) merged.set(option.value, option);
  return [...merged.values()];
}

export function resolveComboboxSelectionOptions<TScope extends Record<string, unknown>>(options: {
  staticMode: boolean;
  staticOptionsProp: readonly ComboboxOption[] | undefined;
  createdStaticOptions: readonly ComboboxOption[];
  defaultValueIsError: boolean;
  loaded: { scope: TScope; search: string; options: ComboboxOption[] } | undefined;
  sourceScope: TScope;
  selectOptions: readonly ComboboxOption[];
}): Map<string | number, ComboboxOption> {
  const {
    staticMode,
    staticOptionsProp,
    createdStaticOptions,
    defaultValueIsError,
    loaded,
    sourceScope,
    selectOptions,
  } = options;
  const map = new Map<string | number, ComboboxOption>();
  if (staticMode) {
    for (const option of [...(staticOptionsProp ?? []), ...createdStaticOptions]) map.set(option.value, option);
    return map;
  }
  if (defaultValueIsError) return map;
  if (loaded && sameComboboxSourceScope(loaded.scope, sourceScope)) {
    for (const option of loaded.options) map.set(option.value, option);
  }
  for (const option of selectOptions) map.set(option.value, option);
  return map;
}

export function canCreateComboboxCurrent(
  allowCreate: boolean,
  searchInputValue: string,
  availableOptions: readonly ComboboxOption[],
): boolean {
  if (!allowCreate) return false;
  const candidate = searchInputValue.trim();
  if (!candidate) return false;
  const lower = candidate.toLowerCase();
  return !availableOptions.some(
    (opt) => opt.label.toLowerCase() === lower || String(opt.value).toLowerCase() === lower,
  );
}

export function isComboboxButtonKeydown(
  event: KeyboardEvent,
): event is KeyboardEvent & { currentTarget: HTMLButtonElement } {
  return event.currentTarget instanceof HTMLButtonElement;
}

export function computeComboboxRevealScrollTop(
  rowIdx: number,
  normalizedItemHeight: number,
  clampedListScrollTop: number,
  menuViewportHeight: number,
): number {
  const top = rowIdx * normalizedItemHeight;
  const bottom = top + normalizedItemHeight;
  if (top < clampedListScrollTop) return top;
  if (bottom > clampedListScrollTop + menuViewportHeight) return bottom - menuViewportHeight;
  return clampedListScrollTop;
}

export function evaluateComboboxVirtualKeydown(options: {
  event: KeyboardEvent;
  open: boolean;
  disabled: boolean | null | undefined;
  shouldVirtualize: boolean;
  searchInput: HTMLInputElement | null;
  commandRoot: HTMLElement | null;
  availableOptions: readonly ComboboxOption[];
  activeIndex: number;
}):
  | { type: 'delta'; delta: 1 | -1 }
  | { type: 'index'; index: number }
  | { type: 'select'; value: string | number }
  | null {
  const { event, open, disabled, shouldVirtualize, searchInput, commandRoot, availableOptions, activeIndex } = options;
  if (
    !open ||
    disabled ||
    event.defaultPrevented ||
    event.isComposing ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    !shouldVirtualize
  )
    return null;
  const target = event.target;
  if (!(target instanceof Node) || (target !== searchInput && !(commandRoot && commandRoot.contains(target)))) {
    return null;
  }
  if (!availableOptions.length) return null;
  const key = event.key;
  if (key === 'ArrowDown' || key === 'ArrowUp' || key === 'Home' || key === 'End') {
    event.preventDefault();
    event.stopPropagation();
    if (key === 'ArrowDown' || key === 'ArrowUp') return { type: 'delta', delta: key === 'ArrowDown' ? 1 : -1 };
    return { type: 'index', index: key === 'Home' ? 0 : availableOptions.length - 1 };
  }
  if (key === 'Enter' && activeIndex >= 0) {
    const option = availableOptions[activeIndex];
    if (!option) return null;
    event.preventDefault();
    event.stopPropagation();
    return { type: 'select', value: option.value };
  }
  return null;
}

export function observeComboboxPopupRect(
  triggerButton: HTMLElement,
  onRect: (rect: { top: number; left: number; width?: number | undefined; minWidth?: number | undefined } | null) => void,
  options?: {
    getPopup?: (() => HTMLElement | null | undefined) | undefined;
    autoAlignPopupWidth?: boolean | 'min' | number | undefined;
  },
): () => void {
  const handle = observeDualOverlayGeometry({
    getAnchor: () => triggerButton,
    getPopup: () => options?.getPopup?.() ?? null,
    side: 'bottom',
    align: 'start',
    sideOffset: 4,
    autoAlignPopupWidth: options?.autoAlignPopupWidth ?? true,
    onUpdate(placement) {
      const box = triggerButton.getBoundingClientRect();
      if (box.width <= 0 && box.height <= 0) {
        onRect(null);
        return;
      }
      onRect({
        top: placement.top,
        left: placement.left,
        ...(placement.width !== undefined ? { width: placement.width } : {}),
        ...(placement.minWidth !== undefined ? { minWidth: placement.minWidth } : {}),
      });
    },
  });
  return () => handle.destroy();
}

export function pickComboboxButtonRestProps(
  rawProps: ComboboxFieldProps & { class?: string | undefined },
): Omit<ButtonProps, 'children' | 'variant' | 'size'> {
  const {
    resource: _r,
    options: _o,
    value: _v,
    onchange: _oc,
    optionLabel: _ol,
    optionValue: _ov,
    placeholder: _ph,
    searchable: _s,
    multiple: _m,
    maxTagCount: _mtc,
    allowCreate: _ac,
    allowClear: _acl,
    tokenSeparators: _ts,
    splitOnPaste: _sop,
    autoAlignPopupWidth: _aapw,
    footer: _ft,
    size: _sz,
    variant: _vr,
    status: _st,
    portal: _pt,
    renderOption: _ro,
    renderTag: _rt,
    onCreate: _ocr,
    onBatchPaste: _obp,
    onSearch: _os,
    fetchSize: _fs,
    requestTimeout: _rto,
    virtualized: _vt,
    itemHeight: _ih,
    viewportHeight: _vh,
    disabled: _d,
    ...rest
  } = rawProps;
  return rest as Omit<ButtonProps, 'children' | 'variant' | 'size'>;
}

export function computeComboboxVirtualWindow(options: {
  virtualized: boolean;
  availableOptions: ComboboxOption[];
  normalizedItemHeight: number;
  menuViewportHeight: number;
  listScrollTop: number;
  activeIndex: number;
  optionId: (index: number) => string;
}) {
  const {
    virtualized,
    availableOptions,
    normalizedItemHeight,
    menuViewportHeight,
    listScrollTop,
    activeIndex,
    optionId,
  } = options;
  const shouldVirtualize = virtualized && availableOptions.length >= 200;
  const virtualRows = buildComboboxVirtualRows(availableOptions);
  const virtualTotalHeight = virtualRows.length * normalizedItemHeight;
  const virtualMaxScroll = Math.max(0, virtualTotalHeight - menuViewportHeight);
  const clampedListScrollTop = Math.max(0, Math.min(listScrollTop, virtualMaxScroll));
  const virtualStart = Math.max(0, Math.floor(clampedListScrollTop / normalizedItemHeight) - 5);
  const virtualEnd = Math.min(
    virtualRows.length,
    Math.ceil((clampedListScrollTop + menuViewportHeight) / normalizedItemHeight) + 5,
  );
  const renderedVirtualRows = shouldVirtualize ? virtualRows.slice(virtualStart, virtualEnd) : [];
  const renderedOptions = shouldVirtualize
    ? renderedVirtualRows
        .filter((row): row is { kind: 'option'; opt: ComboboxOption; optionIndex: number } => row.kind === 'option')
        .map((row) => row.opt)
    : availableOptions;
  const groupedRendered = groupComboboxOptions(renderedOptions);
  const activeVirtualRowIndex =
    activeIndex >= 0 ? virtualRows.findIndex((row) => row.kind === 'option' && row.optionIndex === activeIndex) : -1;
  const activeOptionId =
    shouldVirtualize &&
    activeVirtualRowIndex >= 0 &&
    availableOptions[activeIndex] &&
    activeVirtualRowIndex >= virtualStart &&
    activeVirtualRowIndex < virtualEnd
      ? optionId(activeIndex)
      : undefined;
  return {
    shouldVirtualize,
    virtualRows,
    virtualTotalHeight,
    clampedListScrollTop,
    virtualStart,
    virtualEnd,
    renderedVirtualRows,
    groupedRendered,
    activeVirtualRowIndex,
    activeOptionId,
  };
}

export function buildComboboxUseSelectOptions(getters: {
  getBinding: () => ReturnType<typeof useResourceContract> | undefined;
  getOptionLabel: () => string;
  getOptionValue: () => string;
  getFetchSize: () => number;
  getRequestTimeout: () => number | undefined;
  getPage: () => number;
  getValue: () => string | number | (string | number)[] | null;
  getSearchFilters: () => { filters: Filter[]; invalid: boolean };
}) {
  return definedReactiveOptions({
    get resource() {
      const b = getters.getBinding();
      if (!b) throw new TypeError('ComboboxField requires a resource contract');
      return b.resource;
    },
    get dataProviderName() {
      return getters.getBinding()?.dataProviderName;
    },
    get optionLabel() {
      return getters.getOptionLabel();
    },
    get optionValue() {
      const field = getters.getOptionValue();
      return (row: BaseRecord) => extractComboboxRecordValue(row, field);
    },
    get projectionKey() {
      return `combobox:${getters.getOptionLabel()}:${getters.getOptionValue()}`;
    },
    get fetchSize() {
      return getters.getFetchSize();
    },
    get requestTimeout() {
      return getters.getRequestTimeout();
    },
    get pagination() {
      return { current: getters.getPage(), pageSize: getters.getFetchSize() };
    },
    get defaultValue() {
      const val = getters.getValue();
      if (Array.isArray(val)) return val;
      return val === null || val === undefined || val === '' ? [] : [val];
    },
    get filters() {
      return getters.getSearchFilters().filters;
    },
    get queryOptions() {
      return { enabled: !getters.getSearchFilters().invalid };
    },
  });
}
