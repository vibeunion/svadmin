/**
 * Unified Table Capability Resolver & Single-Delegate Zero-Observer Cell Overflow Tooltip.
 *
 * 1. Converges table feature flags (`virtual`, `editable`, `tree`, `grouped`, `summary`,
 *    pinned columns) into one deterministic execution plan for `AutoTable` / `DataTable`.
 * 2. Replaces per-cell `ResizeObserver` / per-cell tooltip wrapper mounts with a single
 *    table-level event delegate (`use:tableOverflowDelegate`) that measures `scrollWidth`
 *    lazily on hover/focus and drives one shared top-layer tooltip element.
 */

export interface UnifiedTableCapabilityInput {
  readonly rowCount?: number;
  readonly virtual?: boolean | 'auto';
  readonly autoVirtualRowThreshold?: number;
  readonly editable?: boolean;
  readonly tree?: boolean;
  readonly grouped?: boolean;
  readonly summary?: boolean;
  readonly pinnedLeftCount?: number;
  readonly pinnedRightCount?: number;
  readonly delegatedEllipsis?: boolean;
}

export interface UnifiedTableExecutionPlan {
  readonly useVirtualRows: boolean;
  readonly useTreeModel: boolean;
  readonly useGroupHeaders: boolean;
  readonly useInlineEditor: boolean;
  readonly useSummaryFooter: boolean;
  readonly hasPinnedColumns: boolean;
  readonly useDelegatedOverflowTooltip: boolean;
  readonly keyboardFocusMode: 'grid' | 'row';
}

export function resolveUnifiedTableCapabilities(
  input: UnifiedTableCapabilityInput = {},
): UnifiedTableExecutionPlan {
  const threshold = Math.max(50, input.autoVirtualRowThreshold ?? 200);
  const rowCount = Math.max(0, input.rowCount ?? 0);
  const useVirtualRows =
    input.virtual === true || (input.virtual !== false && rowCount >= threshold);
  const hasPinnedColumns = (input.pinnedLeftCount ?? 0) > 0 || (input.pinnedRightCount ?? 0) > 0;
  const useInlineEditor = input.editable === true;

  return {
    useVirtualRows,
    useTreeModel: input.tree === true,
    useGroupHeaders: input.grouped === true,
    useInlineEditor,
    useSummaryFooter: input.summary === true,
    hasPinnedColumns,
    useDelegatedOverflowTooltip: input.delegatedEllipsis !== false,
    keyboardFocusMode: useInlineEditor || useVirtualRows ? 'grid' : 'row',
  };
}

export interface TableOverflowDelegateOptions {
  readonly cellSelector?: string;
  readonly maxTooltipWidthPx?: number;
  readonly gapPx?: number;
  readonly disabled?: boolean;
}

const DEFAULT_ELLIPSIS_SELECTOR = '[data-ellipsis-cell], [data-slot="table-cell-ellipsis"], .truncate';

export function isElementTextTruncated(el: HTMLElement): boolean {
  return el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1;
}

export function tableOverflowDelegate(
  node: HTMLElement,
  initialOptions: TableOverflowDelegateOptions = {},
): { update(next: TableOverflowDelegateOptions): void; destroy(): void } {
  let opts = initialOptions;
  let tooltipEl: HTMLDivElement | null = null;
  let activeCell: HTMLElement | null = null;

  const ensureTooltip = (): HTMLDivElement => {
    if (tooltipEl) return tooltipEl;
    const el = document.createElement('div');
    el.setAttribute('role', 'tooltip');
    el.setAttribute('data-slot', 'table-delegated-overflow-tooltip');
    if ('popover' in el) {
      el.setAttribute('popover', 'manual');
    }
    el.style.position = 'fixed';
    el.style.margin = '0';
    el.style.pointerEvents = 'none';
    el.style.zIndex = 'var(--svadmin-z-index-popup, 1060)';
    el.style.maxWidth = `${opts.maxTooltipWidthPx ?? 360}px`;
    el.style.padding = '4px 8px';
    el.style.borderRadius = 'var(--radius, 6px)';
    el.style.border = '1px solid var(--border, #e2e8f0)';
    el.style.background = 'var(--popover, #0f172a)';
    el.style.color = 'var(--popover-foreground, #f8fafc)';
    el.style.fontSize = '12px';
    el.style.lineHeight = '1.4';
    el.style.wordBreak = 'break-word';
    el.style.boxShadow = '0 6px 18px -4px rgb(0 0 0 / 0.18)';
    el.style.display = 'none';
    document.body.appendChild(el);
    tooltipEl = el;
    return el;
  };

  const hideTooltip = (): void => {
    activeCell = null;
    if (!tooltipEl) return;
    const pop = tooltipEl as HTMLDivElement & { hidePopover?: () => void };
    try {
      pop.hidePopover?.();
    } catch {
      // Ignore InvalidStateError when not currently open in top layer
    }
    tooltipEl.style.display = 'none';
  };

  const showForCell = (cell: HTMLElement): void => {
    const text = (cell.getAttribute('data-overflow-text') ?? cell.textContent ?? '').trim();
    if (!text || !isElementTextTruncated(cell)) {
      hideTooltip();
      return;
    }
    activeCell = cell;
    const tip = ensureTooltip();
    tip.textContent = text;
    tip.style.maxWidth = `${opts.maxTooltipWidthPx ?? 360}px`;
    tip.style.display = 'block';

    const rect = cell.getBoundingClientRect();
    const gap = opts.gapPx ?? 6;
    const top = Math.max(8, rect.top - (tip.offsetHeight || 28) - gap);
    const left = Math.max(8, Math.min(window.innerWidth - (opts.maxTooltipWidthPx ?? 360) - 8, rect.left));
    tip.style.top = `${top}px`;
    tip.style.left = `${left}px`;

    const pop = tip as HTMLDivElement & { showPopover?: () => void };
    try {
      pop.showPopover?.();
    } catch {
      // Fallback to fixed z-index positioning when already open or unsupported
    }
  };

  const resolveCandidate = (target: EventTarget | null): HTMLElement | null => {
    if (opts.disabled || !(target instanceof HTMLElement)) return null;
    const matched = target.closest<HTMLElement>(opts.cellSelector ?? DEFAULT_ELLIPSIS_SELECTOR);
    return matched && node.contains(matched) ? matched : null;
  };

  const onEnter = (ev: Event): void => {
    const cell = resolveCandidate(ev.target);
    if (!cell) return;
    if (cell !== activeCell) showForCell(cell);
  };

  const onLeave = (ev: Event): void => {
    if (!activeCell) return;
    const related = (ev as MouseEvent | FocusEvent).relatedTarget;
    if (related instanceof Node && activeCell.contains(related)) return;
    hideTooltip();
  };

  node.addEventListener('pointerover', onEnter);
  node.addEventListener('pointerout', onLeave);
  node.addEventListener('focusin', onEnter);
  node.addEventListener('focusout', onLeave);

  return {
    update(next: TableOverflowDelegateOptions) {
      opts = next;
      if (opts.disabled) hideTooltip();
    },
    destroy() {
      node.removeEventListener('pointerover', onEnter);
      node.removeEventListener('pointerout', onLeave);
      node.removeEventListener('focusin', onEnter);
      node.removeEventListener('focusout', onLeave);
      hideTooltip();
      tooltipEl?.remove();
      tooltipEl = null;
    },
  };
}
