/**
 * 复杂长表单治理工具集：
 * 1. `computeFormDirtyDiff` — 深度对比表单初始快照与当前草稿，输出用于提交前审计确认的字段级新旧值变更列表；
 * 2. `revealAndFocusFirstInvalidField` — 提交校验失败时，自动向上穿透并展开隐藏的 `<details>`、`Collapse` 折叠分组或激活隐藏的 `Tabs` 页签，
 *    随后平滑滚动并聚焦至首个非法输入控件（含异步 Svelte 5 Tab 微任务挂载焦点重投递）；
 * 3. `ConfirmDirtyDiffOptions` / `resolveConfirmDirtyDiffOptions` — `AutoForm`、`ModalForm` 与 `DrawerForm` 原生提交前脏字段审计配置归一。
 */

export type FormDirtyChangeKind = 'added' | 'modified' | 'cleared';

export interface FormDirtyFieldChange {
  readonly field: string;
  readonly label: string;
  readonly before: unknown;
  readonly after: unknown;
  readonly formattedBefore: string;
  readonly formattedAfter: string;
  readonly kind: FormDirtyChangeKind;
}

export interface ComputeFormDirtyDiffOptions {
  readonly fieldLabels?: Readonly<Record<string, string>>;
  readonly ignoreKeys?: readonly string[];
  readonly emptyPlaceholder?: string;
}

export interface ConfirmDirtyDiffOptions extends ComputeFormDirtyDiffOptions {
  readonly title?: string;
  /** 是否允许在审计弹窗中单字段一键还原（默认 true）。 */
  readonly allowFieldRevert?: boolean;
}

export type ConfirmDirtyDiffProp = boolean | ConfirmDirtyDiffOptions;

export interface ResolvedConfirmDirtyDiffOptions extends ComputeFormDirtyDiffOptions {
  readonly enabled: boolean;
  readonly title?: string;
  readonly allowFieldRevert: boolean;
}

export function resolveConfirmDirtyDiffOptions(
  prop: ConfirmDirtyDiffProp | undefined,
): ResolvedConfirmDirtyDiffOptions {
  if (!prop) {
    return {
      enabled: false,
      allowFieldRevert: true,
    };
  }
  if (prop === true) {
    return {
      enabled: true,
      allowFieldRevert: true,
    };
  }
  return {
    enabled: true,
    ...(prop.title !== undefined ? { title: prop.title } : {}),
    ...(prop.fieldLabels !== undefined ? { fieldLabels: prop.fieldLabels } : {}),
    ...(prop.ignoreKeys !== undefined ? { ignoreKeys: prop.ignoreKeys } : {}),
    ...(prop.emptyPlaceholder !== undefined ? { emptyPlaceholder: prop.emptyPlaceholder } : {}),
    allowFieldRevert: prop.allowFieldRevert !== false,
  };
}

function isEmptyValue(val: unknown): boolean {
  if (val === undefined || val === null || val === '') return true;
  if (Array.isArray(val) && val.length === 0) return true;
  return false;
}

function normalizeComparable(val: unknown): string {
  if (isEmptyValue(val)) return '__EMPTY__';
  if (val instanceof Date) return val.toISOString();
  if (typeof val === 'object') {
    try {
      return JSON.stringify(val, Object.keys(val as Record<string, unknown>).sort());
    } catch {
      return String(val);
    }
  }
  return `${typeof val}:${String(val)}`;
}

export function formatDirtyAuditValue(val: unknown, emptyPlaceholder = '—'): string {
  if (isEmptyValue(val)) return emptyPlaceholder;
  if (val instanceof Date) return val.toISOString().slice(0, 19).replace('T', ' ');
  if (typeof val === 'boolean') return val ? 'true' : 'false';
  if (Array.isArray(val)) return val.map((item) => formatDirtyAuditValue(item, '')).join(', ');
  if (typeof val === 'object') {
    try {
      return JSON.stringify(val);
    } catch {
      return String(val);
    }
  }
  return String(val);
}

/**
 * 对比表单初始值与当前编辑值，返回所有发生实质性变更的字段明细。
 */
export function computeFormDirtyDiff(
  initialValues: Readonly<Record<string, unknown>> | null | undefined,
  currentValues: Readonly<Record<string, unknown>> | null | undefined,
  options: ComputeFormDirtyDiffOptions = {},
): readonly FormDirtyFieldChange[] {
  const base = initialValues ?? {};
  const curr = currentValues ?? {};
  const ignored = new Set(options.ignoreKeys ?? []);
  const placeholder = options.emptyPlaceholder ?? '—';

  const allKeys: string[] = [];
  const seen = new Set<string>();
  for (const key of [...Object.keys(base), ...Object.keys(curr)]) {
    if (ignored.has(key) || seen.has(key)) continue;
    seen.add(key);
    allKeys.push(key);
  }

  const changes: FormDirtyFieldChange[] = [];
  for (const field of allKeys) {
    const before = base[field];
    const after = curr[field];
    if (normalizeComparable(before) === normalizeComparable(after)) continue;

    const kind: FormDirtyChangeKind = isEmptyValue(before)
      ? 'added'
      : isEmptyValue(after)
        ? 'cleared'
        : 'modified';

    changes.push({
      field,
      label: options.fieldLabels?.[field] ?? field,
      before,
      after,
      formattedBefore: formatDirtyAuditValue(before, placeholder),
      formattedAfter: formatDirtyAuditValue(after, placeholder),
      kind,
    });
  }

  return changes;
}

export interface RevealInvalidFieldOptions {
  readonly invalidSelector?: string;
  readonly smoothScroll?: boolean;
}

export function activateFieldAncestorContainers(target: HTMLElement, boundaryRoot: HTMLElement): number {
  let revealedContainers = 0;
  let cursor: HTMLElement | null = target.parentElement;

  while (cursor && boundaryRoot.contains(cursor)) {
    // 1. 原生 <details> 折叠容器自动展开
    if (typeof HTMLDetailsElement !== 'undefined' && cursor instanceof HTMLDetailsElement && !cursor.open) {
      cursor.open = true;
      cursor.dispatchEvent(new Event('toggle', { bubbles: false }));
      revealedContainers += 1;
    }

    // 2. SVAdmin Collapse 面板（data-state="closed" 且带 id）自动触发对应 aria-controls 展开按钮
    if (
      cursor.id &&
      (cursor.getAttribute('data-state') === 'closed' || cursor.getAttribute('aria-hidden') === 'true') &&
      cursor.getAttribute('role') !== 'tabpanel'
    ) {
      const escapedId = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(cursor.id) : cursor.id;
      const trigger = boundaryRoot.querySelector<HTMLElement>(
        `[aria-controls="${escapedId}"][aria-expanded="false"]`,
      );
      if (trigger) {
        trigger.click();
        revealedContainers += 1;
      }
    }

    // 3. 隐藏的 Tabs 页签（role="tabpanel" 且 hidden / data-state="inactive"）自动激活对应 role="tab"
    if (
      cursor.getAttribute('role') === 'tabpanel' &&
      (cursor.hidden ||
        cursor.getAttribute('data-state') === 'inactive' ||
        cursor.getAttribute('aria-hidden') === 'true')
    ) {
      let tabButton: HTMLElement | null = null;
      if (cursor.id) {
        const escapedId = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(cursor.id) : cursor.id;
        tabButton = boundaryRoot.querySelector<HTMLElement>(`[role="tab"][aria-controls="${escapedId}"]`);
      }
      if (!tabButton) {
        const labelledBy = cursor.getAttribute('aria-labelledby');
        if (labelledBy) {
          const escapedLbl = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(labelledBy) : labelledBy;
          tabButton = boundaryRoot.querySelector<HTMLElement>(`#${escapedLbl}[role="tab"]`);
        }
      }
      if (tabButton) {
        tabButton.click();
        revealedContainers += 1;
      }
    }

    cursor = cursor.parentElement;
  }

  return revealedContainers;
}

/**
 * 扫描容器内首个校验失败的字段控件，自动逐层展开其所在的折叠面板或未激活页签，随后滚动并聚焦至该控件。
 */
export function revealAndFocusFirstInvalidField(
  rootEl: HTMLElement | null | undefined,
  options: RevealInvalidFieldOptions = {},
): { readonly target: HTMLElement | null; readonly revealedContainers: number } {
  if (!rootEl) return { target: null, revealedContainers: 0 };
  const selector =
    options.invalidSelector ??
    '[aria-invalid="true"]:not([disabled]), [data-invalid="true"]:not([disabled])';

  const firstInvalid = rootEl.querySelector<HTMLElement>(selector);
  if (!firstInvalid) return { target: null, revealedContainers: 0 };

  const revealedContainers = activateFieldAncestorContainers(firstInvalid, rootEl);
  const focusable =
    firstInvalid.matches('input, select, textarea, button, [tabindex]')
      ? firstInvalid
      : (firstInvalid.querySelector<HTMLElement>('input, select, textarea, button, [tabindex]') ??
        firstInvalid);

  const applyFocus = () => {
    focusable.scrollIntoView?.({
      behavior: options.smoothScroll ? 'smooth' : 'auto',
      block: 'center',
    });
    focusable.focus?.({ preventScroll: true });
  };

  applyFocus();
  if (revealedContainers > 0) {
    queueMicrotask(() => {
      applyFocus();
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(() => applyFocus());
      }
    });
  }

  return { target: focusable, revealedContainers };
}
