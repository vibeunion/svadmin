/**
 * Zero-Thrash Responsive Multi-Tag Overflow Calculator & Single-Observer Action (`@svadmin/ui`).
 *
 * Computes how many tag chips fit inside a dynamic container width (`maxTagCount="responsive"`)
 * using deterministic glyph-width estimation (ASCII vs CJK wide characters) paired with a single
 * container `ResizeObserver`, avoiding O(N) synchronous DOM binary-search reflows in dense forms.
 */

export interface ResponsiveTagMeasureOptions {
  /** Minimum inline space reserved for the trailing text input or trigger chevron (default `96`). */
  readonly reservedTrailingPx?: number;
  /** Inline width reserved for the `+N` overflow badge when tags collapse (default `40`). */
  readonly overflowBadgePx?: number;
  /** Gap between adjacent chips in pixels (default `4`). */
  readonly gapPx?: number;
  /** Base horizontal chrome per chip (padding + optional close button, default `28`). */
  readonly chipChromePx?: number;
  /** Fallback visible count before `ResizeObserver` reports a positive width (default `3`). */
  readonly fallbackCount?: number;
}

const CJK_CHAR_RE = /[\u2E80-\u9FFF\uF900-\uFAFF\uFF00-\uFFEF]/u;

export function estimateTagChipWidthPx(label: string, chipChromePx = 28): number {
  let textPx = 0;
  for (const ch of label) {
    textPx += CJK_CHAR_RE.test(ch) ? 12.5 : 7.2;
  }
  return Math.ceil(chipChromePx + textPx);
}

export function computeResponsiveVisibleTagCount(
  containerWidthPx: number,
  tagLabels: readonly string[],
  options: ResponsiveTagMeasureOptions = {},
): { readonly visibleCount: number; readonly overflowCount: number } {
  const total = tagLabels.length;
  if (total === 0) return { visibleCount: 0, overflowCount: 0 };

  const fallback = Math.min(total, Math.max(1, options.fallbackCount ?? 3));
  if (!Number.isFinite(containerWidthPx) || containerWidthPx <= 0) {
    return { visibleCount: fallback, overflowCount: Math.max(0, total - fallback) };
  }

  const reservedTrailing = options.reservedTrailingPx ?? 96;
  const overflowBadge = options.overflowBadgePx ?? 40;
  const gap = options.gapPx ?? 4;
  const chrome = options.chipChromePx ?? 28;

  const chipWidths = tagLabels.map((lbl) => estimateTagChipWidthPx(lbl, chrome));
  const totalAllPx =
    chipWidths.reduce((acc, w) => acc + w, 0) + Math.max(0, total - 1) * gap + reservedTrailing;

  if (totalAllPx <= containerWidthPx) {
    return { visibleCount: total, overflowCount: 0 };
  }

  const budgetWithBadge = Math.max(0, containerWidthPx - reservedTrailing - overflowBadge - gap);
  let consumed = 0;
  let visibleCount = 0;

  for (let i = 0; i < total; i += 1) {
    const w = chipWidths[i] ?? chrome;
    const step = visibleCount === 0 ? w : w + gap;
    if (consumed + step > budgetWithBadge) {
      break;
    }
    consumed += step;
    visibleCount += 1;
  }

  return {
    visibleCount,
    overflowCount: Math.max(0, total - visibleCount),
  };
}

export function observeContainerInlineWidth(
  node: HTMLElement,
  onWidthChange: (widthPx: number) => void,
): { update(nextCb: (widthPx: number) => void): void; destroy(): void } {
  let callback = onWidthChange;
  let lastWidth = -1;

  const report = (rawWidth: number): void => {
    const rounded = Math.round(rawWidth);
    if (rounded > 0 && Math.abs(rounded - lastWidth) >= 2) {
      lastWidth = rounded;
      callback(rounded);
    }
  };

  if (node.clientWidth > 0) {
    report(node.clientWidth);
  }

  let observer: ResizeObserver | null = null;
  if (typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver((entries) => {
      const entryWidth = entries[0]?.contentRect.width ?? node.clientWidth;
      report(entryWidth);
    });
    observer.observe(node);
  }

  return {
    update(nextCb) {
      callback = nextCb;
    },
    destroy() {
      observer?.disconnect();
      observer = null;
    },
  };
}
