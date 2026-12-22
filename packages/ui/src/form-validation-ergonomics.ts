/**
 * Enterprise Form Validation & Scroll-to-Error Ergonomics (`@svadmin/ui`).
 *
 * Provides:
 * - `partitionBlockingAndWarningRules` (`warningOnly: true` non-blocking warnings vs blocking errors)
 * - `createFieldValidationDebouncer` (per-field debounced async validation cancelling stale in-flight runs)
 * - `FormValidateFieldsOptions` (`validateOnly: true` silent preflight validation without UI mutation)
 * - `scrollAndFocusInvalidFormField` (`{ focus?: boolean; offsetTop?: number; behavior?: ScrollBehavior; onRevealRequest?: (fieldKey: string) => void }`)
 *   auto-expanding hidden `<details>` / `[role="tabpanel"][hidden]` containers, compensating for sticky headers, and focusing the first invalid control.
 */

export interface FormValidateFieldsOptions {
  /**
   * When `true`, evaluates all synchronous and async rules (separating `warningOnly: true`
   * rules from blocking errors) and returns `{ valid, values, errors, warnings }` WITHOUT
   * mutating visible field error/warning UI states.
   */
  readonly validateOnly?: boolean | undefined;
}

export interface FormScrollToFirstErrorObject {
  readonly behavior?: ScrollBehavior | undefined;
  readonly block?: ScrollLogicalPosition | undefined;
  readonly inline?: ScrollLogicalPosition | undefined;
  /** Automatically focus the first interactive control inside the invalid field item. Default `true`. */
  readonly focus?: boolean | undefined;
  /** Sticky header offset compensation in pixels when scrolling the window or scroll container. Default `0`. */
  readonly offsetTop?: number | undefined;
  /**
   * Optional hook invoked BEFORE querying/scrolling DOM when validation fails on `fieldKey` —
   * ideal for switching controlled active `Tabs` / `Steps` / `Collapse` panels that hide or unmount inactive fields.
   */
  readonly onRevealRequest?: ((fieldKey: string) => void) | undefined;
}

export type FormScrollToFirstErrorOption =
  | boolean
  | ScrollIntoViewOptions
  | FormScrollToFirstErrorObject;

export function partitionBlockingAndWarningRules<T extends { readonly warningOnly?: boolean | undefined }>(
  rules: readonly T[],
): {
  readonly blockingRules: readonly T[];
  readonly warningRules: readonly T[];
} {
  const blockingRules: T[] = [];
  const warningRules: T[] = [];
  for (const rule of rules) {
    if (rule.warningOnly) warningRules.push(rule);
    else blockingRules.push(rule);
  }
  return { blockingRules, warningRules };
}

export interface FieldValidationDebouncer {
  schedule<T>(fieldKey: string, delayMs: number, task: () => Promise<T> | T): Promise<T | undefined>;
  cancel(fieldKey: string): void;
  clearAll(): void;
}

export function createFieldValidationDebouncer(): FieldValidationDebouncer {
  const timers = new Map<string, { timer: ReturnType<typeof setTimeout>; cancelPrev: () => void }>();

  return {
    schedule<T>(fieldKey: string, delayMs: number, task: () => Promise<T> | T): Promise<T | undefined> {
      const existing = timers.get(fieldKey);
      if (existing) {
        clearTimeout(existing.timer);
        existing.cancelPrev();
        timers.delete(fieldKey);
      }
      if (delayMs <= 0) {
        return Promise.resolve(task());
      }
      return new Promise<T | undefined>((resolve, reject) => {
        const entry = {
          cancelPrev: () => resolve(undefined),
          timer: setTimeout(() => {
            timers.delete(fieldKey);
            Promise.resolve()
              .then(task)
              .then(resolve, reject);
          }, delayMs),
        };
        timers.set(fieldKey, entry);
      });
    },
    cancel(fieldKey: string) {
      const existing = timers.get(fieldKey);
      if (existing) {
        clearTimeout(existing.timer);
        existing.cancelPrev();
        timers.delete(fieldKey);
      }
    },
    clearAll() {
      for (const existing of timers.values()) {
        clearTimeout(existing.timer);
        existing.cancelPrev();
      }
      timers.clear();
    },
  };
}

const FOCUSABLE_FIELD_CONTROL_SELECTOR = [
  'input:not([type="hidden"]):not(:disabled)',
  'textarea:not(:disabled)',
  'select:not([disabled])',
  '[role="combobox"]:not([aria-disabled="true"])',
  'button:not(:disabled)',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

function escapeSelectorAttr(raw: string): string {
  return typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
    ? CSS.escape(raw)
    : raw.replace(/(["\\])/gu, '\\$1');
}

function findFieldElement(formEl: HTMLElement, keys: readonly string[]): { key: string; el: HTMLElement } | null {
  for (const key of keys) {
    if (!key) continue;
    const escaped = escapeSelectorAttr(key);
    const el =
      formEl.querySelector<HTMLElement>(`[data-field="${escaped}"]`) ??
      formEl.querySelector<HTMLElement>(`[data-form-field="${escaped}"]`);
    if (el) return { key, el };
  }
  return null;
}

/**
 * Auto-expands any collapsed native `<details>` ancestors or hidden `[role="tabpanel"]` containers
 * wrapping `fieldEl` so subsequent `scrollIntoView` and `.focus()` succeed cleanly.
 */
function revealCollapsedAncestors(rootEl: HTMLElement, fieldEl: HTMLElement): void {
  let cursor: HTMLElement | null = fieldEl.parentElement;
  while (cursor && cursor !== rootEl.parentElement) {
    if (cursor.tagName === 'DETAILS' && !(cursor as HTMLDetailsElement).open) {
      (cursor as HTMLDetailsElement).open = true;
    }
    if (
      cursor.getAttribute('role') === 'tabpanel' &&
      (cursor.hidden || cursor.getAttribute('data-state') === 'inactive' || cursor.style.display === 'none')
    ) {
      const panelId = cursor.id;
      const labelledBy = cursor.getAttribute('aria-labelledby');
      const ownerDoc = rootEl.ownerDocument;
      const tabBtn =
        (labelledBy ? ownerDoc.getElementById(labelledBy) : null) ??
        (panelId
          ? rootEl.querySelector<HTMLElement>(`[role="tab"][aria-controls="${escapeSelectorAttr(panelId)}"]`)
          : null);
      if (tabBtn) {
        tabBtn.click();
      }
      cursor.hidden = false;
    }
    if (cursor.getAttribute('data-collapsed') === 'true') {
      const toggleBtn = cursor.querySelector<HTMLElement>('[aria-expanded="false"]');
      toggleBtn?.click();
    }
    cursor = cursor.parentElement;
  }
}

/**
 * Scrolls the first matching `[data-field="<key>"]` or `[data-form-field="<key>"]` element
 * into view with optional `onRevealRequest` container expansion, sticky-header `offsetTop` compensation,
 * and focuses its primary input control.
 */
export function scrollAndFocusInvalidFormField(
  formEl: HTMLElement | null | undefined,
  fieldKeyOrKeys: string | readonly string[],
  option: FormScrollToFirstErrorOption | undefined,
): boolean {
  if (!formEl || !option) return false;
  const keys = typeof fieldKeyOrKeys === 'string' ? [fieldKeyOrKeys] : fieldKeyOrKeys;
  const optsObj: FormScrollToFirstErrorObject =
    typeof option === 'object' && option !== null
      ? (option as FormScrollToFirstErrorObject)
      : { behavior: 'smooth', block: 'center', focus: true };

  if (optsObj.onRevealRequest && keys[0]) {
    optsObj.onRevealRequest(keys[0]);
  }

  const found = findFieldElement(formEl, keys);
  if (!found) return false;

  revealCollapsedAncestors(formEl, found.el);

  const behavior = optsObj.behavior ?? 'smooth';
  const offsetTop =
    typeof optsObj.offsetTop === 'number' && Number.isFinite(optsObj.offsetTop) ? optsObj.offsetTop : 0;

  if (offsetTop > 0 && typeof window !== 'undefined') {
    const rect = found.el.getBoundingClientRect();
    const targetY = Math.max(0, window.scrollY + rect.top - offsetTop);
    window.scrollTo?.({ top: targetY, behavior });
  } else {
    found.el.scrollIntoView?.({
      behavior,
      block: optsObj.block ?? 'center',
      ...(optsObj.inline ? { inline: optsObj.inline } : {}),
    });
  }

  if (optsObj.focus !== false) {
    const control = found.el.querySelector<HTMLElement>(FOCUSABLE_FIELD_CONTROL_SELECTOR) ?? found.el;
    try {
      control.focus({ preventScroll: true });
    } catch {
      // Ignore focus errors in non-DOM test hosts
    }
  }
  return true;
}
