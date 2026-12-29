/**
 * W3C Open UI `focusgroup` Progressive-Enhancement Svelte Action (`use:focusgroup`).
 *
 * Sets the native HTML `focusgroup` attribute when supported by the browser engine
 * (`"focusgroup" in HTMLElement.prototype`) and provides deterministic roving `tabindex`,
 * arrow-key / Home / End navigation, focus memory restoration, and automatic Tab-escape
 * for native arrow-consuming controls (`<input>`, `<textarea>`, `[contenteditable]`).
 */

import { isFocusable } from 'tabbable';

export type FocusgroupOrientation = 'horizontal' | 'vertical' | 'both' | 'grid';

export interface FocusgroupOptions {
  readonly orientation?: FocusgroupOrientation;
  readonly wrap?: boolean;
  readonly memory?: boolean;
  /** Column count when `orientation === 'grid'` and items are not inside native `<tr>` rows. */
  readonly columns?: number;
  /** Custom CSS selector for focusable group items. */
  readonly itemSelector?: string;
  readonly disabled?: boolean;
}

const DEFAULT_ITEM_SELECTOR = [
  'button:not(:disabled)',
  '[href]',
  '[role="tab"]:not([aria-disabled="true"])',
  '[role="menuitem"]:not([aria-disabled="true"])',
  '[role="option"]:not([aria-disabled="true"])',
  '[role="gridcell"]:not([aria-disabled="true"])',
  '[data-focusgroup-item]:not([aria-disabled="true"])',
].join(',');

export function supportsNativeFocusgroup(): boolean {
  if (typeof HTMLElement === 'undefined') return false;
  return 'focusgroup' in HTMLElement.prototype;
}

export function formatNativeFocusgroupAttr(options: FocusgroupOptions): string {
  if (options.disabled) return 'none';
  const tokens: string[] = ['toolbar'];
  if (options.orientation === 'horizontal') tokens.push('inline');
  else if (options.orientation === 'vertical') tokens.push('block');
  else if (options.orientation === 'grid') return 'grid';
  if (options.wrap !== false) tokens.push('wrap');
  if (options.memory === false) tokens.push('nomemory');
  return tokens.join(' ');
}

function isArrowKeyConflictTarget(el: EventTarget | null): boolean {
  if (!el || typeof HTMLElement === 'undefined' || !(el instanceof HTMLElement)) return false;
  const tag = el.tagName;
  if (tag === 'TEXTAREA' || el.isContentEditable) return true;
  if (tag === 'INPUT') {
    const type = (el as HTMLInputElement).type.toLowerCase();
    return !['button', 'checkbox', 'radio', 'submit', 'reset'].includes(type);
  }
  return false;
}

function isDisabledControl(el: HTMLElement): boolean {
  if (el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true') return true;
  try {
    if (el.matches(':disabled')) return true;
  } catch {
    // ignore selector engines without :disabled
  }
  const fieldset = el.closest('fieldset[disabled]');
  if (fieldset) {
    const firstLegend = fieldset.querySelector('legend');
    if (!firstLegend || !firstLegend.contains(el)) return true;
  }
  return false;
}

const NATIVE_TABBABLE_TAGS = new Set([
  'BUTTON',
  'INPUT',
  'SELECT',
  'TEXTAREA',
  'A',
  'AREA',
  'SUMMARY',
  'DETAILS',
  'AUDIO',
  'VIDEO',
]);

/**
 * 结合 `tabbable` (`isFocusable`) 与祖先隐藏态遍历，精准过滤 `[hidden]`、`[inert]`、
 * `display: none`、`visibility: hidden` 及折叠 `<details>` 内的不可聚焦节点，
 * 同时兼容 happy-dom / JSDOM 零几何布局单测环境。
 */
function isVisibleFocusgroupCandidate(node: HTMLElement, el: HTMLElement): boolean {
  if (el.closest('[hidden], [inert], [aria-hidden="true"]')) return false;
  const summaryCheckTarget = el.matches('details > summary:first-of-type') ? el.parentElement : el;
  if (summaryCheckTarget?.matches('details:not([open]) *')) return false;

  if (typeof getComputedStyle === 'function') {
    let cur: HTMLElement | null = el;
    while (cur) {
      if (cur.hidden || cur.hasAttribute('hidden') || cur.hasAttribute('inert')) return false;
      const style = getComputedStyle(cur);
      if (
        style.display === 'none' ||
        style.visibility === 'hidden' ||
        style.visibility === 'collapse'
      ) {
        return false;
      }
      if (cur === node) break;
      cur = cur.parentElement;
    }
    if (node.isConnected) {
      let anc: HTMLElement | null = node.parentElement;
      while (anc) {
        if (anc.hidden || anc.hasAttribute('hidden') || anc.hasAttribute('inert')) return false;
        const ancStyle = getComputedStyle(anc);
        if (
          ancStyle.display === 'none' ||
          ancStyle.visibility === 'hidden' ||
          ancStyle.visibility === 'collapse'
        ) {
          return false;
        }
        anc = anc.parentElement;
      }
    }
  }

  const rect = typeof node.getBoundingClientRect === 'function' ? node.getBoundingClientRect() : null;
  const hasRealLayout = Boolean(rect && (rect.width > 0 || rect.height > 0));
  const displayCheck = hasRealLayout ? 'full' : 'none';

  if (el.hasAttribute('tabindex') || NATIVE_TABBABLE_TAGS.has(el.tagName) || el.isContentEditable) {
    return isFocusable(el, { displayCheck });
  }
  return true;
}

function collectItems(node: HTMLElement, selector: string): HTMLElement[] {
  return Array.from(node.querySelectorAll<HTMLElement>(selector)).filter(
    (el) =>
      !el.closest('[focusgroup="none"], [data-focusgroup="none"]') &&
      !isDisabledControl(el) &&
      isVisibleFocusgroupCandidate(node, el),
  );
}

export function computeNextFocusgroupIndex(
  currentIndex: number,
  total: number,
  key: string,
  options: FocusgroupOptions,
  rtl = false,
): number | null {
  if (total <= 0) return null;
  const orientation = options.orientation ?? 'both';
  const wrap = options.wrap !== false;
  const cols = Math.max(1, options.columns ?? 1);

  if (key === 'Home') return 0;
  if (key === 'End') return total - 1;

  let delta: number | null = null;
  const prevInline = rtl ? 'ArrowRight' : 'ArrowLeft';
  const nextInline = rtl ? 'ArrowLeft' : 'ArrowRight';

  if (key === prevInline && (orientation === 'horizontal' || orientation === 'both' || orientation === 'grid')) {
    delta = -1;
  } else if (key === nextInline && (orientation === 'horizontal' || orientation === 'both' || orientation === 'grid')) {
    delta = 1;
  } else if (key === 'ArrowUp' && (orientation === 'vertical' || orientation === 'both' || orientation === 'grid')) {
    delta = orientation === 'grid' ? -cols : -1;
  } else if (key === 'ArrowDown' && (orientation === 'vertical' || orientation === 'both' || orientation === 'grid')) {
    delta = orientation === 'grid' ? cols : 1;
  }

  if (delta === null) return null;
  const candidate = currentIndex + delta;
  if (candidate >= 0 && candidate < total) return candidate;
  if (!wrap) return Math.min(total - 1, Math.max(0, candidate));
  return ((candidate % total) + total) % total;
}

export function focusgroup(
  node: HTMLElement,
  initialOptions: FocusgroupOptions = {},
): { update(next: FocusgroupOptions): void; destroy(): void } {
  let opts: FocusgroupOptions = initialOptions;
  let rememberedEl: HTMLElement | null = null;

  const syncRovingTabindex = (activeEl?: HTMLElement | null): void => {
    if (opts.disabled) return;
    const items = collectItems(node, opts.itemSelector ?? DEFAULT_ITEM_SELECTOR);
    if (items.length === 0) return;
    const memoryTarget = opts.memory !== false && rememberedEl && items.includes(rememberedEl) ? rememberedEl : null;
    const entry =
      (activeEl && items.includes(activeEl) ? activeEl : null) ??
      memoryTarget ??
      items.find((el) => el.hasAttribute('data-focusgroup-start') || el.getAttribute('aria-selected') === 'true') ??
      items[0];
    if (!entry) return;
    for (const item of items) {
      item.setAttribute('tabindex', item === entry ? '0' : '-1');
    }
  };

  const applyAttr = (): void => {
    const attrVal = formatNativeFocusgroupAttr(opts);
    node.setAttribute('data-focusgroup', attrVal);
    if (supportsNativeFocusgroup()) {
      node.setAttribute('focusgroup', attrVal);
    }
    syncRovingTabindex();
  };

  const onFocusIn = (ev: FocusEvent): void => {
    if (opts.disabled) return;
    const items = collectItems(node, opts.itemSelector ?? DEFAULT_ITEM_SELECTOR);
    const target = ev.target instanceof HTMLElement ? ev.target : null;
    const matched = target ? items.find((item) => item === target || item.contains(target)) : undefined;
    if (matched) {
      if (opts.memory !== false) rememberedEl = matched;
      syncRovingTabindex(matched);
    }
  };

  const onKeyDown = (ev: KeyboardEvent): void => {
    if (
      ev.defaultPrevented ||
      ev.altKey ||
      ev.ctrlKey ||
      ev.metaKey ||
      opts.disabled ||
      supportsNativeFocusgroup() ||
      isArrowKeyConflictTarget(ev.target)
    ) {
      return;
    }
    if (ev.target instanceof HTMLElement && isDisabledControl(ev.target)) return;
    const items = collectItems(node, opts.itemSelector ?? DEFAULT_ITEM_SELECTOR);
    if (items.length === 0) return;
    const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const currentIdx = Math.max(
      0,
      items.findIndex((item) => item === active || (active ? item.contains(active) : false)),
    );
    const dir = getComputedStyle(node).direction === 'rtl';
    const nextIdx = computeNextFocusgroupIndex(currentIdx, items.length, ev.key, opts, dir);
    if (nextIdx === null || nextIdx === currentIdx) return;
    const nextEl = items[nextIdx];
    if (!nextEl) return;
    ev.preventDefault();
    syncRovingTabindex(nextEl);
    nextEl.focus();
  };

  applyAttr();
  node.addEventListener('focusin', onFocusIn);
  node.addEventListener('keydown', onKeyDown);

  return {
    update(next: FocusgroupOptions) {
      opts = next;
      applyAttr();
    },
    destroy() {
      node.removeEventListener('focusin', onFocusIn);
      node.removeEventListener('keydown', onKeyDown);
    },
  };
}
