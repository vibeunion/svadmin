export function collectQueryFilterItemElements(host: HTMLElement): HTMLElement[] {
  let elements = Array.from(host.children).filter(
    (node): node is HTMLElement => node instanceof HTMLElement && node.tagName !== 'STYLE',
  );
  while (
    elements.length === 1
    && (elements[0]?.tagName === 'DIV' || elements[0]?.tagName === 'FIELDSET')
    && !elements[0].hasAttribute('data-svadmin-pro-field')
    && !elements[0].hasAttribute('data-svadmin-field')
    && !elements[0].classList.contains('svadmin-auto-table__filter-item')
    && elements[0].children.length > 0
  ) {
    if (!elements[0].style.display) elements[0].style.display = 'contents';
    elements = Array.from(elements[0].children).filter(
      (node): node is HTMLElement => node instanceof HTMLElement && node.tagName !== 'STYLE',
    );
  }
  return elements;
}

export function restoreQueryFilterDetachedOverflow(
  detachedOverflow: Array<{ el: HTMLElement; parent: HTMLElement; index: number }>,
): void {
  if (detachedOverflow.length === 0) return;
  const sorted = [...detachedOverflow].sort((a, b) => a.index - b.index);
  detachedOverflow.length = 0;
  for (const entry of sorted) {
    if (!entry.parent.isConnected) continue;
    entry.el.removeAttribute('data-qf-hidden');
    entry.el.removeAttribute('hidden');
    if (entry.el.style.display === 'none') entry.el.style.display = '';
    const refNode = entry.parent.children[entry.index] ?? null;
    entry.parent.insertBefore(entry.el, refNode);
  }
}
