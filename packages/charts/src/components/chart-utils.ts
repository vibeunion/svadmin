export const CHART_PALETTE = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
] as const;

/** Observe an element's width and invoke callback with positive rounded widths. */
export function observeChartWidth(node: HTMLElement, onResize: (width: number) => void): () => void {
  const initial = Math.round(node.getBoundingClientRect().width);
  if (initial > 0) onResize(initial);
  if (typeof ResizeObserver === 'undefined') return () => {};
  const observer = new ResizeObserver((entries) => {
    const entry = entries[0];
    if (!entry) return;
    const width = Math.round(entry.contentRect.width);
    if (width > 0) onResize(width);
  });
  observer.observe(node);
  return () => observer.disconnect();
}
