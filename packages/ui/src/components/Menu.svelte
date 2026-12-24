<script module lang="ts">
  export interface MenuEntry {
    id: string;
    label: string;
    type?: 'item' | 'group' | 'divider' | 'itemGroup' | undefined;
    href?: string | undefined;
    disabled?: boolean | undefined;
    badge?: string | number | undefined;
    children?: MenuEntry[] | undefined;
  }

  export interface MenuContextValue {
    readonly selected: string | undefined;
    readonly openKeys: string[];
    readonly collapsed: boolean;
    readonly mode: 'vertical' | 'horizontal' | 'pop' | 'popButton';
    readonly theme: 'light' | 'dark';
    readonly isPopupMode: boolean;
    readonly levelIndent: number;
    isOpen: (id: string) => boolean;
    setOpen: (id: string, open: boolean, disabled?: boolean, hasChildren?: boolean) => void;
    toggle: (id: string, disabled?: boolean, hasChildren?: boolean) => void;
    select: (id: string, entry?: MenuEntry, hasChildren?: boolean) => void;
    handleKeydown: (event: KeyboardEvent, id: string, hasChildren?: boolean, disabled?: boolean) => void;
    registerSubMenu?: (id: string, parentId?: string) => () => void;
    getListClass: (depth: number, parentOpen?: boolean) => string;
    getItemClass: () => string;
    getLinkClass: (isSelected: boolean, isDisabled: boolean, depth?: number) => string;
    getLabelClass: (depth?: number) => string;
    getBadgeClass: (depth?: number) => string;
    getChevronClass: (isOpen: boolean, depth?: number) => string;
    readonly iconBaseClass: string;
    readonly tooltipBaseClass: string;
    readonly hoverOpenDelay?: number;
    readonly hoverCloseDelay?: number;
    readonly anatomy?: import('../semantic-anatomy.js').ResolvedSemanticAnatomy<import('../semantic-anatomy.js').SemanticSlotsFor<'Menu'>> | undefined;
  }

  export const MENU_CONTEXT_KEY = Symbol('svadmin-menu-context');
  export const MENU_DEPTH_KEY = Symbol('svadmin-menu-depth');
  export const MENU_PARENT_ID_KEY = Symbol('svadmin-menu-parent-id');
</script>

<script lang="ts">
  import { onDestroy, onMount, setContext, tick, untrack, type Snippet } from 'svelte';
  import { autoUpdate, computePosition, flip, offset, shift } from '@floating-ui/dom';
  import { ChevronDown } from '@lucide/svelte';
  import { isRtlDirection, resolveSizeToken, useComponentConfig } from './component-config.js';
  import { cn } from '../utils.js';
  import {
    joinInlineStyles,
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '../semantic-anatomy.js';

  interface Props {
    items?: MenuEntry[];
    mode?: 'vertical' | 'horizontal' | 'pop' | 'popButton';
    theme?: 'light' | 'dark';
    accordion?: boolean;
    selected?: string;
    openKeys?: string[];
    collapsed?: boolean;
    levelIndent?: number;
    maxVisibleItems?: number;
    ellipsis?: boolean;
    autoScrollIntoView?: boolean;
    autoOpen?: boolean;
    autoOpenSelected?: boolean;
    hoverOpenDelay?: number;
    hoverCloseDelay?: number;
    label?: string;
    class?: string;
    style?: string | undefined;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'Menu'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'Menu'>> | undefined;
    icon?: Snippet<[MenuEntry]>;
    children?: Snippet;
    onselect?: (item: MenuEntry) => void;
    onopenchange?: (keys: string[]) => void;
  }

  let nav = $state<HTMLElement | null>(null);

  let {
    items = [],
    mode = 'vertical',
    theme = 'light',
    accordion = false,
    selected = $bindable(),
    openKeys = $bindable([]),
    collapsed = false,
    levelIndent = 16,
    maxVisibleItems,
    ellipsis = false,
    autoScrollIntoView = false,
    autoOpen = false,
    autoOpenSelected = false,
    hoverOpenDelay = 90,
    hoverCloseDelay = 140,
    label = 'Menu',
    class: className = '',
    style: styleProp,
    classNames,
    styles: slotStyles,
    icon,
    children,
    onselect,
    onopenchange,
  }: Props = $props();

  const config = useComponentConfig();
  const resolvedSize = $derived(resolveSizeToken(undefined, config));
  const anatomy = $derived(
    resolveSemanticAnatomy({
      component: 'Menu',
      props: { mode, theme, collapsed, accordion, size: resolvedSize },
      baseClasses: {
        root: 'svadmin-menu',
        list: 'svadmin-menu__list',
        item: 'svadmin-menu__item',
        icon: 'svadmin-menu__icon',
        label: 'svadmin-menu__label',
        submenu: 'svadmin-menu__list',
      },
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles: slotStyles,
    }),
  );
  let measuredVisibleCount = $state<number | undefined>(undefined);
  const cachedItemWidths = new Map<string, number>();
  const hoverTimers = new Map<string, ReturnType<typeof setTimeout>>();
  const subMenuParentMap = new Map<string, string | undefined>();

  onDestroy(() => {
    for (const timer of hoverTimers.values()) clearTimeout(timer);
    hoverTimers.clear();
  });

  function collectParentIds(nodes: MenuEntry[]): string[] {
    const out: string[] = [];
    for (const node of nodes) {
      if (node.children?.length) {
        out.push(node.id, ...collectParentIds(node.children));
      }
    }
    return out;
  }

  function findAncestorIds(nodes: MenuEntry[], targetId: string, chain: string[] = []): string[] | null {
    for (const node of nodes) {
      if (node.id === targetId) return chain;
      if (node.children?.length) {
        const found = findAncestorIds(node.children, targetId, [...chain, node.id]);
        if (found) return found;
      }
    }
    return null;
  }

  let didAutoOpen = false;
  $effect.pre(() => {
    if (autoOpen && !didAutoOpen && !isPopupMode && items.length > 0) {
      didAutoOpen = true;
      const allParents = collectParentIds(items);
      if (allParents.length > 0) {
        openKeys = Array.from(new Set([...untrack(() => openKeys), ...allParents]));
      }
    }
  });

  $effect(() => {
    if (!autoOpenSelected || !selected || isPopupMode) return;
    const ancestors = findAncestorIds(items, selected);
    if (!ancestors || ancestors.length === 0) return;
    const current = untrack(() => openKeys);
    if (ancestors.every((id) => current.includes(id))) return;
    openKeys = accordion ? ancestors : Array.from(new Set([...current, ...ancestors]));
  });

  const isPopupMode = $derived(collapsed || mode === 'pop' || mode === 'popButton');
  const isDarkTheme = $derived(theme === 'dark');
  const resolvedVisibleLimit = $derived(maxVisibleItems ?? (ellipsis ? measuredVisibleCount : undefined));
  const effectiveItems = $derived.by((): MenuEntry[] => {
    if (mode !== 'horizontal' || resolvedVisibleLimit === undefined || items.length <= resolvedVisibleLimit) return items;
    const head = items.slice(0, Math.max(1, resolvedVisibleLimit));
    const tail = items.slice(Math.max(1, resolvedVisibleLimit));
    return [...head, { id: '__svadmin_menu_overflow__', label: '···', children: tail }];
  });

  const iconBaseClass = 'inline-flex flex-none';
  const tooltipBaseClass =
    'svadmin-menu__tooltip pointer-events-none absolute start-[calc(100%+var(--svadmin-space-2))] top-1/2 z-40 hidden -translate-y-1/2 rounded-sm border border-border bg-popover px-2 py-1 text-sv-caption whitespace-nowrap text-popover-foreground shadow-overlay group-hover/menuitem:block group-focus-within/menuitem:block';

  function getListClass(depth: number, parentOpen = true): string {
    if (depth === 0) {
      return cn(
        'm-0 grid list-none gap-sv-1 p-0',
        mode === 'horizontal' && 'grid-flow-col auto-cols-max',
      );
    }
    if (isPopupMode) {
      return cn(
        'fixed z-[var(--svadmin-z-index-popup,1050)] m-0 min-w-48 list-none gap-sv-1 rounded-md border p-sv-1 shadow-overlay',
        isDarkTheme
          ? 'border-[color-mix(in_srgb,white_12%,transparent)] bg-[var(--svadmin-menu-dark-bg,var(--color-menu-dark-bg))]'
          : 'border-border bg-card',
        parentOpen ? 'grid' : 'hidden group-focus-within/menuitem:grid',
      );
    }
    if (mode === 'horizontal') {
      return cn(
        'fixed z-[var(--svadmin-z-index-popup,1050)] m-0 grid min-w-48 list-none gap-sv-1 rounded-md border p-sv-1 shadow-[var(--shadow-lg,0_12px_30px_color-mix(in_srgb,var(--foreground)_16%,transparent))]',
        isDarkTheme
          ? 'border-[color-mix(in_srgb,white_12%,transparent)] bg-[var(--svadmin-menu-dark-bg,var(--color-menu-dark-bg))]'
          : 'border-border bg-card',
      );
    }
    return 'm-0 mt-sv-1 grid list-none gap-sv-1 p-0';
  }

  function getItemClass(): string {
    return cn(
      'group/menuitem min-w-0',
      (isPopupMode || mode === 'horizontal') && 'relative',
    );
  }

  function getLinkClass(isSelected: boolean, isDisabled: boolean, depth = 0): string {
    const isCollapsedRoot = collapsed && depth === 0;
    const isPopButtonRoot = mode === 'popButton' && depth === 0;
    return cn(
      'svadmin-menu__link flex min-h-10 w-full items-center gap-sv-2 rounded-sm border-0 bg-transparent text-start text-sv-body no-underline focus-visible:outline-[length:var(--svadmin-focus-width)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] focus-visible:outline-[color-mix(in_oklch,var(--ring)_48%,transparent)]',
      isCollapsedRoot ? 'justify-center px-0' : 'justify-start px-sv-3',
      isPopButtonRoot && 'min-w-10 rounded-full border border-border bg-card px-sv-3 shadow-overlay',
      isDisabled
        ? 'cursor-not-allowed opacity-100 text-[var(--svadmin-text-4)]'
        : isDarkTheme
          ? isSelected
            ? 'cursor-pointer bg-primary font-medium text-primary-foreground'
            : 'cursor-pointer text-[var(--svadmin-menu-dark-fg,var(--color-menu-dark-fg,oklch(0.78_0.008_265)))] hover:bg-[var(--svadmin-menu-dark-hover-bg,color-mix(in_srgb,white_8%,transparent))] hover:text-[var(--svadmin-menu-dark-active-fg,oklch(0.98_0_0))]'
          : isSelected
            ? 'cursor-pointer bg-[var(--svadmin-fill-2,var(--muted))] font-medium text-primary'
            : 'cursor-pointer text-muted-foreground hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground',
    );
  }

  function getLabelClass(depth = 0): string {
    if (collapsed && depth === 0) return 'hidden';
    return 'min-w-0 truncate';
  }

  function getBadgeClass(depth = 0): string {
    if (collapsed && depth === 0) return 'svadmin-menu__badge hidden';
    return 'svadmin-menu__badge ms-auto rounded-full bg-muted px-sv-2 text-sv-caption text-muted-foreground';
  }

  function getChevronClass(openState: boolean, depth = 0): string {
    if (collapsed && depth === 0) return 'svadmin-menu__chevron hidden';
    return cn(
      'svadmin-menu__chevron ms-auto inline-flex transition-transform duration-150 motion-reduce:transition-none',
      openState && 'rotate-180',
    );
  }

  function measureOverflow(): void {
    if (!nav || mode !== 'horizontal' || !ellipsis || maxVisibleItems !== undefined) {
      measuredVisibleCount = undefined;
      return;
    }
    const listEl = nav.querySelector<HTMLElement>(':scope > .svadmin-menu__list');
    if (!listEl) return;
    const maxWidth = nav.clientWidth;
    if (maxWidth <= 0) return;
    const childrenNodes = Array.from(listEl.children) as HTMLElement[];
    for (const child of childrenNodes) {
      const entryId = child.getAttribute('data-menu-entry-id');
      if (!entryId || entryId === '__svadmin_menu_overflow__') continue;
      const w = child.getBoundingClientRect().width || child.offsetWidth;
      if (w > 0) cachedItemWidths.set(entryId, w);
    }
    const widths = items.map((entry) => cachedItemWidths.get(entry.id) ?? 80);
    const totalWidth = widths.reduce((sum, w) => sum + w, 0);
    if (totalWidth <= maxWidth) {
      measuredVisibleCount = undefined;
      return;
    }
    let accWidth = 56;
    let fitCount = 0;
    for (const w of widths) {
      if (accWidth + w <= maxWidth || fitCount === 0) {
        accWidth += w;
        fitCount += 1;
      } else {
        break;
      }
    }
    measuredVisibleCount = fitCount < items.length ? fitCount : undefined;
  }

  onMount(() => {
    if (typeof ResizeObserver === 'undefined' || !nav) return;
    measureOverflow();
    const ro = new ResizeObserver(() => measureOverflow());
    ro.observe(nav);
    return () => ro.disconnect();
  });

  $effect(() => {
    void [items, ellipsis, mode, maxVisibleItems];
    void tick().then(() => measureOverflow());
  });

  $effect(() => {
    const useFloating = isPopupMode || mode === 'horizontal';
    void openKeys;
    if (!useFloating || !nav || typeof window === 'undefined') return;
    const cleanups: Array<() => void> = [];
    const openFlyouts = Array.from(
      nav.querySelectorAll<HTMLElement>('.svadmin-menu__item[data-open="true"] > .svadmin-menu__list[data-depth]:not([data-depth="0"])'),
    );
    for (const flyout of openFlyouts) {
      const anchor = flyout.parentElement;
      if (!anchor) continue;
      const depth = Number(flyout.getAttribute('data-depth') ?? '1');
      const rtlFlyout = isRtlDirection(nav, config.direction);
      const placement = mode === 'horizontal' && depth === 1 ? 'bottom-start' : (rtlFlyout ? 'left-start' : 'right-start');
      const update = async () => {
        const res = await computePosition(anchor, flyout, {
          placement,
          strategy: 'fixed',
          middleware: [offset(4), flip({ padding: 8 }), shift({ padding: 8 })],
        });
        flyout.style.position = 'fixed';
        flyout.style.left = `${res.x}px`;
        flyout.style.top = `${res.y}px`;
      };
      cleanups.push(autoUpdate(anchor, flyout, () => { void update(); }));
    }
    return () => {
      for (const stop of cleanups) stop();
    };
  });

  $effect(() => {
    if (!autoScrollIntoView || !nav || !selected) return;
    const activeEl = nav.querySelector<HTMLElement>('.svadmin-menu__link[data-selected="true"]');
    activeEl?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  });

  function getAncestorChain(id: string): string[] {
    const fromItems = findAncestorIds(items, id);
    if (fromItems) return fromItems;
    const chain: string[] = [];
    const seen = new Set<string>();
    let cur = subMenuParentMap.get(id);
    while (cur !== undefined && !seen.has(cur)) {
      seen.add(cur);
      chain.unshift(cur);
      cur = subMenuParentMap.get(cur);
    }
    return chain;
  }

  function isOpenById(id: string): boolean {
    return openKeys.includes(id);
  }

  function setOpenById(id: string, open: boolean, disabled = false, hasChildren = true): void {
    if (disabled) return;
    if (!hasChildren || isOpenById(id) === open) return;
    let next: string[];
    if (open) {
      if (accordion) {
        const ancestors = getAncestorChain(id);
        next = Array.from(new Set([...ancestors, id]));
      } else {
        next = [...openKeys, id];
      }
    } else {
      next = openKeys.filter((key) => key !== id);
    }
    openKeys = next;
    onopenchange?.(next);
  }

  function toggleById(id: string, disabled = false, hasChildren = true): void {
    setOpenById(id, !isOpenById(id), disabled, hasChildren);
  }

  function isOpen(item: MenuEntry): boolean {
    return isOpenById(item.id);
  }

  function setOpen(item: MenuEntry, open: boolean): void {
    setOpenById(item.id, open, Boolean(item.disabled), Boolean(item.children?.length));
  }

  function clearHoverTimer(id: string): void {
    const existing = hoverTimers.get(id);
    if (existing) {
      clearTimeout(existing);
      hoverTimers.delete(id);
    }
  }

  function scheduleFlyoutOpen(item: MenuEntry): void {
    if ((!isPopupMode && mode !== 'horizontal') || item.disabled || !item.children?.length) return;
    clearHoverTimer(item.id);
    if (hoverOpenDelay <= 0) {
      setOpen(item, true);
      return;
    }
    hoverTimers.set(item.id, setTimeout(() => {
      hoverTimers.delete(item.id);
      setOpen(item, true);
    }, hoverOpenDelay));
  }

  function closeFlyout(event: PointerEvent | FocusEvent, item: MenuEntry): void {
    if ((!isPopupMode && mode !== 'horizontal') || !(event.currentTarget instanceof HTMLElement)) return;
    const owner = event.currentTarget;
    if (event.relatedTarget instanceof Node && owner.contains(event.relatedTarget)) return;
    if (event.type === 'pointerleave' && owner.contains(document.activeElement)) return;
    if (event.type === 'focusout' && owner.matches(':hover')) return;
    clearHoverTimer(item.id);
    if (event.type === 'focusout' || hoverCloseDelay <= 0) {
      setOpen(item, false);
      return;
    }
    hoverTimers.set(item.id, setTimeout(() => {
      hoverTimers.delete(item.id);
      setOpen(item, false);
    }, hoverCloseDelay));
  }

  function selectById(id: string, entry?: MenuEntry, hasChildren = false): void {
    if (entry?.disabled) return;
    if (hasChildren || entry?.children?.length) {
      toggleById(id, Boolean(entry?.disabled), true);
      return;
    }
    selected = id;
    onselect?.(entry ?? { id, label: id });
  }

  function select(item: MenuEntry): void {
    selectById(item.id, item, Boolean(item.children?.length));
  }

  function links(): HTMLElement[] {
    if (!nav) return [];
    return [...nav.querySelectorAll<HTMLElement>('.svadmin-menu__link:not([disabled]):not([data-disabled="true"]):not([aria-disabled="true"])')]
      .filter((link) => {
        for (let node: HTMLElement | null = link; node && node !== nav; node = node.parentElement) {
          if (node.classList.contains('hidden') || getComputedStyle(node).display === 'none') return false;
        }
        return true;
      });
  }

  function handleKeydownById(event: KeyboardEvent, id: string, hasChildren = false, disabled = false): void {
    const activeEl = document.activeElement as HTMLElement | null;
    const isRootHorizontal = mode === 'horizontal' && activeEl?.closest('.svadmin-menu__list')?.getAttribute('data-depth') === '0';

    if (event.key === 'Escape') {
      const nested = activeEl?.closest('.svadmin-menu__list[data-depth]:not([data-depth="0"])');
      const parentLi = nested?.parentElement;
      const parentLink = parentLi?.querySelector<HTMLElement>(':scope > .svadmin-menu__link');
      if (nested && parentLink) {
        event.preventDefault();
        openKeys = openKeys.filter((k) => k !== id);
        onopenchange?.(openKeys);
        parentLink.focus();
      } else if (openKeys.length > 0 && isPopupMode) {
        event.preventDefault();
        openKeys = [];
        onopenchange?.([]);
      }
      return;
    }

    const isRtl = isRtlDirection(nav, config.direction);
    if (isRootHorizontal) {
      const rootLinks = nav
        ? [...nav.querySelectorAll<HTMLElement>(':scope > .svadmin-menu__list > .svadmin-menu__item > .svadmin-menu__link:not([disabled]):not([data-disabled="true"]):not([aria-disabled="true"])')]
        : [];
      const rootIdx = activeEl ? rootLinks.indexOf(activeEl) : -1;
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        if (rootLinks.length === 0) return;
        event.preventDefault();
        const delta = event.key === 'ArrowRight' ? (isRtl ? -1 : 1) : (isRtl ? 1 : -1);
        const next = rootIdx < 0 ? 0 : (rootIdx + delta + rootLinks.length) % rootLinks.length;
        rootLinks[next]?.focus();
        return;
      }
      if (event.key === 'Home' || event.key === 'End') {
        if (rootLinks.length === 0) return;
        event.preventDefault();
        (event.key === 'Home' ? rootLinks[0] : rootLinks[rootLinks.length - 1])?.focus();
        return;
      }
      if (event.key === 'ArrowDown' && hasChildren && activeEl) {
        event.preventDefault();
        setOpenById(id, true, disabled, hasChildren);
        void tick().then(() => {
          const nested = activeEl.closest('li')?.querySelector<HTMLElement>(':scope > .svadmin-menu__list');
          nested?.querySelector<HTMLElement>('.svadmin-menu__link:not([disabled]):not([data-disabled="true"])')?.focus();
        });
        return;
      }
      if (event.key === 'ArrowUp' && hasChildren) {
        event.preventDefault();
        setOpenById(id, false, disabled, hasChildren);
        return;
      }
    }

    const allLinks = links();
    if (allLinks.length === 0) return;
    const currentIndex = allLinks.indexOf(activeEl as HTMLElement);
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const delta = event.key === 'ArrowDown' ? 1 : -1;
      const next = currentIndex < 0 ? 0 : (currentIndex + delta + allLinks.length) % allLinks.length;
      allLinks[next]?.focus();
      return;
    }
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      (event.key === 'Home' ? allLinks[0] : allLinks[allLinks.length - 1])?.focus();
      return;
    }
    const openKey = isRtl ? 'ArrowLeft' : 'ArrowRight';
    const closeKey = isRtl ? 'ArrowRight' : 'ArrowLeft';
    if (event.key === openKey && activeEl) {
      const expanded = activeEl.getAttribute('aria-expanded');
      if (expanded === 'false') {
        event.preventDefault();
        setOpenById(id, true, disabled, hasChildren);
        void tick().then(() => {
          const nested = activeEl.closest('li')?.querySelector<HTMLElement>(':scope > .svadmin-menu__list');
          nested?.querySelector<HTMLElement>('.svadmin-menu__link:not([disabled]):not([data-disabled="true"])')?.focus();
        });
      } else if (expanded === 'true') {
        const nested = activeEl.closest('li')?.querySelector<HTMLElement>(':scope > .svadmin-menu__list');
        const child = nested?.querySelector<HTMLElement>('.svadmin-menu__link:not([disabled]):not([data-disabled="true"])');
        if (child) {
          event.preventDefault();
          child.focus();
        }
      }
      return;
    }
    if (event.key === closeKey && activeEl) {
      const nested = activeEl.closest('.svadmin-menu__list[data-depth]:not([data-depth="0"])');
      const parent = nested?.parentElement?.querySelector<HTMLElement>(':scope > .svadmin-menu__link');
      if (parent) {
        event.preventDefault();
        parent.focus();
      }
    }
  }

  $effect(() => {
    if (!isPopupMode || openKeys.length === 0 || typeof document === 'undefined') return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (nav && !nav.contains(event.target as Node)) {
        openKeys = [];
        onopenchange?.([]);
      }
    };
    document.addEventListener('click', handleOutsideClick, true);
    return () => document.removeEventListener('click', handleOutsideClick, true);
  });

  function onkeydown(event: KeyboardEvent, item: MenuEntry): void {
    handleKeydownById(event, item.id, Boolean(item.children?.length), Boolean(item.disabled));
  }

  setContext<MenuContextValue>(MENU_CONTEXT_KEY, {
    get selected() { return selected; },
    get openKeys() { return openKeys; },
    get collapsed() { return collapsed; },
    get mode() { return mode; },
    get theme() { return theme; },
    get isPopupMode() { return isPopupMode; },
    get levelIndent() { return levelIndent; },
    get hoverOpenDelay() { return hoverOpenDelay; },
    get hoverCloseDelay() { return hoverCloseDelay; },
    get anatomy() { return anatomy; },
    isOpen: isOpenById,
    setOpen: setOpenById,
    toggle: toggleById,
    select: selectById,
    handleKeydown: handleKeydownById,
    getListClass,
    getItemClass,
    getLinkClass,
    getLabelClass,
    getBadgeClass,
    getChevronClass,
    iconBaseClass,
    tooltipBaseClass,
    registerSubMenu: (id: string, parentId?: string) => {
      subMenuParentMap.set(id, parentId);
      return () => {
        if (subMenuParentMap.get(id) === parentId) subMenuParentMap.delete(id);
      };
    },
  });
  setContext(MENU_DEPTH_KEY, 0);
</script>

{#snippet renderItems(nodes: MenuEntry[], depth: number)}
  <ul
    class={cn(
      depth > 0 ? cn('svadmin-menu__list', anatomy.classes.submenu) : anatomy.classes.list,
      getListClass(depth, true),
    )}
    data-depth={depth}
    style={joinInlineStyles(depth > 0 && mode === 'vertical' && !isPopupMode ? `padding-inline-start:${levelIndent}px;` : undefined, depth > 0 ? anatomy.styles.submenu : anatomy.styles.list)}
  >
    {#each nodes as item (item.id)}
      {#if item.type === 'divider'}
        <li class="my-1 border-t border-border/70" role="separator"></li>
      {:else if item.type === 'group' || item.type === 'itemGroup'}
        <li class="svadmin-menu__group py-1" data-menu-entry-id={item.id} role="group" aria-label={item.label}>
          {#if !collapsed}
            <div class="px-3 py-1 text-xs font-medium text-muted-foreground">{item.label}</div>
          {/if}
          {#if item.children?.length}
            {@render renderItems(item.children, depth)}
          {/if}
        </li>
      {:else}
        {@const itemOpen = isOpen(item)}
        <li
          class={cn(anatomy.classes.item, getItemClass())}
          style={anatomy.styles.item}
          data-menu-entry-id={item.id}
          data-open={itemOpen ? 'true' : undefined}
          onpointerenter={() => scheduleFlyoutOpen(item)}
          onpointerleave={(event) => closeFlyout(event, item)}
          onfocusin={() => { if (isPopupMode) setOpen(item, true); }}
          onfocusout={(event) => closeFlyout(event, item)}
        >
          {#if item.href && !item.children?.length}
            <a
              class={getLinkClass(selected === item.id, Boolean(item.disabled), depth)}
              data-selected={selected === item.id ? 'true' : undefined}
              data-disabled={item.disabled ? 'true' : undefined}
              aria-current={selected === item.id ? 'page' : undefined}
              aria-label={isPopupMode ? item.label : undefined}
              title={isPopupMode ? item.label : undefined}
              href={item.href}
              onclick={() => select(item)}
              onkeydown={(event) => onkeydown(event, item)}
            >
              {#if icon}<span class={cn(anatomy.classes.icon, iconBaseClass)} style={anatomy.styles.icon}>{@render icon(item)}</span>{/if}
              <span class={cn(anatomy.classes.label, getLabelClass(depth))} style={anatomy.styles.label}>{item.label}</span>
              {#if item.badge !== undefined}<span class={getBadgeClass(depth)}>{item.badge}</span>{/if}
            </a>
          {:else}
            <button
              type="button"
              class={getLinkClass(selected === item.id, Boolean(item.disabled), depth)}
              data-selected={selected === item.id ? 'true' : undefined}
              data-disabled={item.disabled ? 'true' : undefined}
              aria-expanded={item.children?.length ? itemOpen : undefined}
              aria-label={isPopupMode ? item.label : undefined}
              title={isPopupMode ? item.label : undefined}
              disabled={item.disabled}
              onclick={() => select(item)}
              onkeydown={(event) => onkeydown(event, item)}
            >
              {#if icon}<span class={cn(anatomy.classes.icon, iconBaseClass)} style={anatomy.styles.icon}>{@render icon(item)}</span>{/if}
              <span class={cn(anatomy.classes.label, getLabelClass(depth))} style={anatomy.styles.label}>{item.label}</span>
              {#if item.badge !== undefined}<span class={getBadgeClass(depth)}>{item.badge}</span>{/if}
              {#if item.children?.length}<span class={getChevronClass(itemOpen, depth)}><ChevronDown size={14} aria-hidden="true" /></span>{/if}
            </button>
          {/if}
          {#if collapsed && depth === 0 && !item.children?.length}
            <span class={tooltipBaseClass} role="tooltip">{item.label}</span>
          {/if}
          {#if item.children?.length && itemOpen}
            {@render renderItems(item.children, depth + 1)}
          {/if}
        </li>
      {/if}
    {/each}
  </ul>
{/snippet}

<nav
  bind:this={nav}
  class={cn(
    anatomy.classes.root,
    'min-w-0',
    isDarkTheme
      ? 'svadmin-menu--dark bg-[var(--svadmin-menu-dark-bg,var(--color-menu-dark-bg))] text-[var(--svadmin-menu-dark-fg,var(--color-menu-dark-fg,oklch(0.92_0.004_265)))]'
      : 'text-foreground',
    className,
  )}
  style={joinInlineStyles(styleProp, anatomy.styles.root)}
  data-svadmin-component="Menu"
  data-mode={mode}
  data-menu-theme={theme}
  data-size={resolvedSize}
  data-collapsed={collapsed ? 'true' : 'false'}
  data-pop-button={mode === 'popButton' ? 'true' : undefined}
  data-accordion={accordion ? 'true' : undefined}
  aria-label={label}
>
  {#if effectiveItems.length > 0}
    {@render renderItems(effectiveItems, 0)}
  {/if}
  {#if children}
    <ul class={cn(anatomy.classes.list, getListClass(0, true))} style={anatomy.styles.list} data-depth="0">
      {@render children()}
    </ul>
  {/if}
</nav>
