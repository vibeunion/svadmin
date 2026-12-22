/**
 * Bidirectional citation anchor synchronization between inline `[n]` citation badges
 * (`data-citation-key`) and source lists / reference drawers.
 */

export interface CitationSourceLike {
  readonly id?: string | undefined;
  readonly url?: string | undefined;
  readonly title?: string | undefined;
}

export interface SourcesAnchorControllerOptions {
  readonly initialActiveKey?: string | undefined;
  readonly sources?: readonly CitationSourceLike[] | (() => readonly CitationSourceLike[]);
  readonly onActiveKeyChange?: ((key: string | undefined) => void) | undefined;
  readonly onOpenChange?: ((open: boolean) => void) | undefined;
}

export interface SourcesAnchorController {
  readonly activeKey: string | undefined;
  readonly open: boolean;
  getActiveKey(): string | undefined;
  getOpen(): boolean;
  setOpen(open: boolean): void;
  setActiveKey(key: string | undefined, options?: { readonly open?: boolean; readonly silent?: boolean }): void;
  clear(): void;
  toggleSource(key: string): void;
  selectByCitation(citationKey: string): string | undefined;
  resolveSourceKey(source: CitationSourceLike, index: number): string;
  resolveSourceIndex(key: string | undefined): number;
  getCitationAliases(activeKey?: string | undefined): ReadonlySet<string>;
  subscribe(listener: (key: string | undefined) => void): () => void;
}

export function resolveSourceKey(source: CitationSourceLike, index: number): string {
  return source.id ?? source.url ?? String(index);
}

function readSources(
  sourceRef: readonly CitationSourceLike[] | (() => readonly CitationSourceLike[]) | undefined,
): readonly CitationSourceLike[] {
  if (!sourceRef) return [];
  return typeof sourceRef === 'function' ? sourceRef() : sourceRef;
}

/** Creates a small state controller coordinating source selection and open state. */
export function createSourcesAnchorController(
  options: SourcesAnchorControllerOptions = {},
): SourcesAnchorController {
  let activeKey: string | undefined = options.initialActiveKey;
  let openState = false;
  const listeners = new Set<(key: string | undefined) => void>();

  function emit(): void {
    for (const listener of listeners) listener(activeKey);
  }

  function resolveSourceIndexInternal(key: string | undefined): number {
    if (key === undefined) return -1;
    const sources = readSources(options.sources);
    const exact = sources.findIndex((source, index) => resolveSourceKey(source, index) === key);
    if (exact >= 0) return exact;
    if (/^\d+$/u.test(key)) {
      const numeric = Number.parseInt(key, 10);
      if (numeric >= 1 && numeric <= sources.length) return numeric - 1;
      if (numeric >= 0 && numeric < sources.length) return numeric;
    }
    return -1;
  }

  function resolveCitationKey(citationKey: string): string | undefined {
    const sources = readSources(options.sources);
    const exact = sources.findIndex((source, index) => resolveSourceKey(source, index) === citationKey);
    if (exact >= 0) return resolveSourceKey(sources[exact] as CitationSourceLike, exact);
    if (/^\d+$/u.test(citationKey)) {
      const numeric = Number.parseInt(citationKey, 10);
      const index = numeric >= 1 && numeric <= sources.length ? numeric - 1 : numeric;
      const source = sources[index];
      if (source) return resolveSourceKey(source, index);
    }
    return undefined;
  }

  function setActiveKey(
    key: string | undefined,
    setOptions?: { readonly open?: boolean; readonly silent?: boolean },
  ): void {
    const changed = key !== activeKey;
    activeKey = key;
    if (setOptions?.open === true && !openState) {
      openState = true;
      options.onOpenChange?.(true);
    } else if (setOptions?.open === false && openState) {
      openState = false;
      options.onOpenChange?.(false);
    }
    if (!setOptions?.silent) options.onActiveKeyChange?.(activeKey);
    if (changed) emit();
  }

  return {
    get activeKey() {
      return activeKey;
    },
    get open() {
      return openState;
    },
    getActiveKey: () => activeKey,
    getOpen: () => openState,
    setOpen(nextOpen: boolean) {
      if (openState === nextOpen) return;
      openState = nextOpen;
      options.onOpenChange?.(nextOpen);
    },
    setActiveKey,
    clear() {
      setActiveKey(undefined);
    },
    toggleSource(key: string) {
      setActiveKey(activeKey === key ? undefined : key, { open: activeKey !== key });
    },
    selectByCitation(citationKey: string) {
      const key = resolveCitationKey(citationKey);
      if (key === undefined) return undefined;
      setActiveKey(key, { open: true });
      return key;
    },
    resolveSourceKey,
    resolveSourceIndex: resolveSourceIndexInternal,
    getCitationAliases(key = activeKey) {
      const aliases = new Set<string>();
      if (key === undefined) return aliases;
      aliases.add(key);
      const index = resolveSourceIndexInternal(key);
      if (index >= 0) {
        aliases.add(String(index + 1));
        const sources = readSources(options.sources);
        const source = sources[index];
        if (source) aliases.add(resolveSourceKey(source, index));
      }
      return aliases;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

/** Applies `data-citation-active="true"` to matching inline citation badges in the DOM. */
export function applyCitationBadgeActiveState(
  root: ParentNode,
  controller: SourcesAnchorController,
  activeKey = controller.getActiveKey(),
): number {
  if (!root || typeof root.querySelectorAll !== 'function') return 0;
  const aliases = controller.getCitationAliases(activeKey);
  const badges = root.querySelectorAll<HTMLElement>('[data-citation-key]');
  let activeCount = 0;
  for (const badge of badges) {
    const key = badge.getAttribute('data-citation-key') ?? '';
    const isActive = key !== '' && aliases.has(key);
    if (isActive) {
      badge.setAttribute('data-citation-active', 'true');
      activeCount += 1;
    } else {
      badge.removeAttribute('data-citation-active');
    }
  }
  return activeCount;
}

/** Finds a citation badge key from a DOM event target, if any. */
export function findCitationKeyFromEvent(event: Event): string | undefined {
  const target = event.target;
  if (!(target instanceof Element)) return undefined;
  const badge = target.closest<HTMLElement>('[data-citation-key]');
  const key = badge?.getAttribute('data-citation-key');
  return key || undefined;
}
