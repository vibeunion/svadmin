<script lang="ts">
  import { onDestroy, untrack } from 'svelte';
  import { captureAdminContext, createRouteTabs, type MenuItem } from '@svadmin/core';
  import { matchRoute } from '@svadmin/core/router';
  import { useTranslation } from '@svadmin/core/i18n';
  import { ChevronLeft, ChevronRight, EllipsisVertical, Pin, RotateCw, X, Maximize2, Minimize2 } from '@lucide/svelte';
  import { resolveIcon } from '../icons.js';
  import { componentText } from './component-messages.js';
  import {
    createWorkspaceTabStateAdapter,
    provideWorkspaceTabStateAdapter,
    type WorkspaceTabStateAdapter,
    type WorkspaceTabStateStorage,
  } from './workspace-tab-state.js';

  interface TabRouteDescriptor {
    readonly path: string;
    readonly title?: string;
  }

  interface Props {
    currentPath: string;
    menu?: MenuItem[];
    pageRoutes?: readonly TabRouteDescriptor[] | undefined;
    maxTabs?: number;
    maximized?: boolean;
    tabStorageKey?: string | undefined;
    tabStorage?: 'session' | 'local' | undefined;
    persistTabs?: boolean | undefined;
    tabStateStorage?: WorkspaceTabStateStorage | null | undefined;
    scrollManagedExternally?: boolean | undefined;
    onAdapterReady?: ((adapter: WorkspaceTabStateAdapter | undefined) => void) | undefined;
    canOpenTab?: ((path: string) => boolean) | undefined;
    beforeClose?: ((paths: string[]) => boolean | Promise<boolean>) | undefined;
    onrefresh?: ((path: string) => void) | undefined;
    onclose?: ((closedPaths: string[]) => void) | undefined;
    onTabsChange?: ((paths: string[], keepAlivePaths?: string[]) => void) | undefined;
    onToggleMaximize?: (() => void) | undefined;
  }

  let {
    currentPath,
    menu = [],
    pageRoutes = [],
    maxTabs = 12,
    maximized = false,
    tabStorageKey,
    tabStorage = 'session',
    persistTabs = false,
    tabStateStorage,
    scrollManagedExternally = false,
    onAdapterReady,
    canOpenTab,
    beforeClose,
    onrefresh,
    onclose,
    onTabsChange,
    onToggleMaximize,
  }: Props = $props();

  const adminContext = captureAdminContext();
  const i18n = useTranslation();

  const initialStorageKey = untrack(() => (
    tabStorageKey ?? (persistTabs ? `svadmin:tabs:${String(adminContext.tenant?.tenantId ?? 'default')}` : undefined)
  ));
  const resolvedStateStorage = untrack((): WorkspaceTabStateStorage | null => {
    if (tabStateStorage !== undefined) return tabStateStorage;
    if (!initialStorageKey && !persistTabs) return null;
    if (typeof window === 'undefined') return null;
    try {
      return tabStorage === 'local' ? window.localStorage : window.sessionStorage;
    } catch {
      return null;
    }
  });
  const enableTabStateAdapter = untrack(() => Boolean(initialStorageKey || persistTabs || tabStateStorage !== undefined));
  const workspaceTabAdapter = enableTabStateAdapter
    ? provideWorkspaceTabStateAdapter(
        createWorkspaceTabStateAdapter({
          tenantId: untrack(() => String(adminContext.tenant?.tenantId ?? 'default')),
          storage: resolvedStateStorage,
          ...(initialStorageKey ? { keyPrefix: `${initialStorageKey}:state` } : {}),
        }),
      )
    : undefined;
  const routeTabs = createRouteTabs({
    homePath: '/',
    homeTitle: untrack(() => i18n.t('common.home')),
    maxTabs: untrack(() => maxTabs),
    ...(initialStorageKey ? { storageKey: initialStorageKey } : {}),
    storage: untrack(() => tabStorage),
  });
  untrack(() => onAdapterReady?.(workspaceTabAdapter));
  onDestroy(() => {
    onAdapterReady?.(undefined);
    workspaceTabAdapter?.dispose();
  });
  const tabs = $derived(
    routeTabs.tabs.map((tab) => ({
      path: tab.path,
      label: tab.title,
      icon: tab.icon,
      closable: tab.closable !== false,
      pinned: Boolean(tab.pinned),
      lastAccessed: tab.lastAccessed,
      revision: tab.revision ?? 0,
    })),
  );
  let contextMenu = $state<{ path: string; x: number; y: number } | null>(null);
  let draggedTabPath = $state<string | null>(null);
  let dragOverTabPath = $state<string | null>(null);

  function reorderTabs(sourcePath: string, targetPath: string): void {
    routeTabs.reorder(sourcePath, targetPath);
  }

  function findMenuMeta(targetPath: string, items: MenuItem[]): { label?: string; icon?: string } | undefined {
    for (const item of items) {
      if (item.href === targetPath) {
        return {
          label: item.label ?? i18n.t(`menu.${item.name}`),
          ...(typeof item.icon === 'string' ? { icon: item.icon } : {}),
        };
      }
      if (item.children) {
        const nested = findMenuMeta(targetPath, item.children);
        if (nested) return nested;
      }
    }
    return undefined;
  }

  function resolvePageRouteTitle(targetPath: string): string | undefined {
    const exact = pageRoutes.find((route) => route.path === targetPath);
    if (exact?.title) return exact.title;
    for (const route of pageRoutes) {
      if (route.title && matchRoute(targetPath, [route.path])) {
        return route.title;
      }
    }
    return undefined;
  }

  function resolveTabDescriptor(targetPath: string): { label: string; icon?: string } {
    if (targetPath === '/' || !targetPath) {
      return { label: i18n.t('common.home'), icon: 'dashboard' };
    }
    const menuMeta = findMenuMeta(targetPath, menu);
    if (menuMeta?.label) {
      return {
        label: menuMeta.label,
        ...(menuMeta.icon ? { icon: menuMeta.icon } : {}),
      };
    }
    const pageTitle = resolvePageRouteTitle(targetPath);
    if (pageTitle) return { label: pageTitle };
    const segment = targetPath.replace(/^#/, '').split('/').filter(Boolean)[0];
    if (segment) {
      const resource = adminContext.resources.find((r) => r.name === segment);
      if (resource) {
        return {
          label: resource.label,
          ...(typeof resource.icon === 'string' ? { icon: resource.icon } : { icon: resource.name }),
        };
      }
    }
    return { label: segment ?? targetPath };
  }

  let lastCapturedTabPath = untrack(() => currentPath || '/');
  $effect(() => {
    const normalized = currentPath || '/';
    if (canOpenTab && !canOpenTab(normalized)) return;
    const descriptor = resolveTabDescriptor(normalized);
    untrack(() => {
      if (workspaceTabAdapter && lastCapturedTabPath !== normalized) {
        // KeepAliveViewport 开启时由视口在 DOM 折叠前统一采集 scrollTop/scrollLeft，避免重复或滞后覆盖。
        const keepAliveOwnsScroll = scrollManagedExternally
          || (typeof document !== 'undefined' && Boolean(document.querySelector('[data-svadmin-keep-alive="true"]')));
        const mainEl = !keepAliveOwnsScroll && typeof document !== 'undefined'
          ? document.querySelector<HTMLElement>('[data-svadmin-main]')
          : null;
        workspaceTabAdapter.capture(
          { id: lastCapturedTabPath, path: lastCapturedTabPath },
          {
            query: typeof window !== 'undefined' ? window.location.search.replace(/^\?/, '') : '',
            ...(keepAliveOwnsScroll
              ? {}
              : { scrollTop: mainEl?.scrollTop ?? 0, scrollLeft: mainEl?.scrollLeft ?? 0 }),
          },
        );
        workspaceTabAdapter.restore({ id: normalized, path: normalized });
      }
      lastCapturedTabPath = normalized;
      routeTabs.open({
        path: normalized,
        title: descriptor.label,
        ...(descriptor.icon ? { icon: descriptor.icon } : {}),
        closable: normalized !== '/',
      });
    });
  });

  $effect(() => {
    if (!canOpenTab) return;
    const disallowed = routeTabs.tabs.filter((t) => t.path !== '/' && !canOpenTab(t.path));
    if (disallowed.length === 0) return;
    untrack(() => {
      for (const tab of disallowed) {
        routeTabs.close(tab.path);
        workspaceTabAdapter?.clear({ id: tab.path });
      }
    });
  });

  $effect(() => {
    const paths = tabs.map((t) => t.path);
    const keepAlivePaths = routeTabs.keepAliveKeys;
    onTabsChange?.(paths, keepAlivePaths);
  });

  async function runGuardedClose(
    candidatePredicate: (tab: (typeof tabs)[number], index: number) => boolean,
    apply: () => void,
  ): Promise<void> {
    const closedPaths = tabs.filter((t, i) => candidatePredicate(t, i)).map((t) => t.path);
    if (closedPaths.length === 0) {
      contextMenu = null;
      return;
    }
    if (beforeClose) {
      const allowed = await beforeClose(closedPaths);
      if (!allowed) {
        contextMenu = null;
        return;
      }
    }
    apply();
    for (const closedPath of closedPaths) {
      workspaceTabAdapter?.clear({ id: closedPath });
    }
    contextMenu = null;
    onclose?.(closedPaths);
    const normalizedCurrent = currentPath || '/';
    if (!routeTabs.tabs.some((t) => t.path === normalizedCurrent)) {
      const fallback = routeTabs.activeKey || '/';
      void adminContext.navigate(fallback);
    }
  }

  function closeTab(targetPath: string, event?: MouseEvent): void {
    event?.stopPropagation();
    void runGuardedClose(
      (tab) => tab.path === targetPath && tab.closable && !tab.pinned,
      () => routeTabs.close(targetPath),
    );
  }

  function togglePin(targetPath: string): void {
    routeTabs.togglePin(targetPath);
    contextMenu = null;
  }

  function closeOthers(targetPath: string): void {
    void runGuardedClose(
      (tab) => tab.path !== targetPath && tab.closable && !tab.pinned,
      () => routeTabs.closeOthers(targetPath),
    );
  }

  function closeSide(targetPath: string, side: 'left' | 'right'): void {
    const idx = tabs.findIndex((t) => t.path === targetPath);
    if (idx === -1) return;
    void runGuardedClose(
      (tab, index) => tab.closable && !tab.pinned && (side === 'left' ? index < idx : index > idx),
      () => {
        if (side === 'left') routeTabs.closeLeft(targetPath);
        else routeTabs.closeRight(targetPath);
      },
    );
  }

  function closeAll(): void {
    void runGuardedClose(
      (tab) => tab.closable && !tab.pinned,
      () => routeTabs.closeAll(),
    );
  }

  function openMenuAt(path: string, x: number, y: number): void {
    const menuWidth = 176;
    const menuHeight = 240;
    const maxX = typeof window !== 'undefined' ? Math.max(8, window.innerWidth - menuWidth - 8) : x;
    const maxY = typeof window !== 'undefined' ? Math.max(8, window.innerHeight - menuHeight - 8) : y;
    contextMenu = {
      path,
      x: Math.max(8, Math.min(x, maxX)),
      y: Math.max(8, Math.min(y, maxY)),
    };
  }

  function triggerTabRefresh(targetPath: string): void {
    routeTabs.refresh(targetPath);
    onrefresh?.(targetPath);
  }

  function handleWindowClick(): void {
    if (contextMenu) contextMenu = null;
  }

  const contextTab = $derived(contextMenu ? tabs.find((t) => t.path === contextMenu?.path) : undefined);

  let scrollEl = $state<HTMLDivElement | null>(null);
  let canScrollLeft = $state(false);
  let canScrollRight = $state(false);

  function syncScrollButtons(): void {
    if (!scrollEl) {
      canScrollLeft = false;
      canScrollRight = false;
      return;
    }
    canScrollLeft = scrollEl.scrollLeft > 2;
    canScrollRight = scrollEl.scrollLeft + scrollEl.clientWidth < scrollEl.scrollWidth - 2;
  }

  function scrollTabsBy(delta: number): void {
    scrollEl?.scrollBy?.({ left: delta, behavior: 'smooth' });
    setTimeout(syncScrollButtons, 150);
  }

  $effect(() => {
    void tabs.length;
    syncScrollButtons();
  });

  $effect(() => {
    const active = currentPath || '/';
    void tabs.length;
    const el = scrollEl;
    if (!el) return;
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const activeTabEl = Array.from(el.querySelectorAll<HTMLElement>('[data-tab-path]'))
        .find((node) => node.getAttribute('data-tab-path') === active);
      activeTabEl?.scrollIntoView?.({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
    });
    return () => {
      cancelled = true;
    };
  });

  $effect(() => {
    const el = scrollEl;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => syncScrollButtons());
    observer.observe(el);
    return () => observer.disconnect();
  });
</script>

<svelte:window onclick={handleWindowClick} onresize={syncScrollButtons} />

<div
  data-svadmin-layout-tabs
  role="tablist"
  aria-label={i18n.t('common.menu')}
  class="relative flex items-center gap-1 border-b border-border/60 bg-card/80 px-2 py-1.5"
>
  {#if canScrollLeft}
    <button
      type="button"
      data-tabbar-scroll="left"
      aria-label={componentText(i18n, i18n.locale, 'tabs.scrollLeft')}
      class="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
      onclick={() => scrollTabsBy(-160)}
    >
      <ChevronLeft class="h-3.5 w-3.5" />
    </button>
  {/if}
  <div
    bind:this={scrollEl}
    onscroll={syncScrollButtons}
    class="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto px-2"
  >
  {#each tabs as tab (tab.path)}
    {@const active = (currentPath || '/') === tab.path}
    {@const TabIcon = tab.icon ? resolveIcon(tab.icon) : undefined}
    <div
      role="tab"
      aria-selected={active}
      tabindex={active ? 0 : -1}
      data-tab-path={tab.path}
      data-tab-pinned={tab.pinned ? 'true' : undefined}
      data-tab-revision={tab.revision}
      data-tab-drag-over={dragOverTabPath === tab.path ? 'true' : undefined}
      draggable="true"
      ondragstart={(e) => {
        draggedTabPath = tab.path;
        e.dataTransfer?.setData('text/plain', tab.path);
      }}
      ondragover={(e) => {
        if (!draggedTabPath) return;
        e.preventDefault();
        dragOverTabPath = tab.path;
      }}
      ondragleave={() => {
        if (dragOverTabPath === tab.path) dragOverTabPath = null;
      }}
      ondrop={(e) => {
        e.preventDefault();
        if (draggedTabPath) reorderTabs(draggedTabPath, tab.path);
        draggedTabPath = null;
        dragOverTabPath = null;
      }}
      ondragend={() => {
        draggedTabPath = null;
        dragOverTabPath = null;
      }}
      class="group inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs transition-colors cursor-pointer {dragOverTabPath === tab.path ? 'ring-1 ring-primary ' : ''}{active ? 'border-primary/30 bg-primary/10 text-primary font-medium' : 'border-transparent bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground'}"
      onmousedown={(e) => { if (e.button === 1) e.preventDefault(); }}
      onclick={() => adminContext.navigate(tab.path)}
      onauxclick={(e) => {
        if (e.button === 1 && tab.closable && !tab.pinned) {
          e.preventDefault();
          closeTab(tab.path, e);
        }
      }}
      oncontextmenu={(e) => {
        e.preventDefault();
        openMenuAt(tab.path, e.clientX, e.clientY);
      }}
      onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); adminContext.navigate(tab.path); } }}
    >
      {#if tab.pinned}
        <Pin class="h-3 w-3 text-primary" aria-hidden="true" />
      {:else if TabIcon}
        <TabIcon class="h-3 w-3 shrink-0 opacity-75" aria-hidden="true" />
      {/if}
      <span class="truncate max-w-36">{tab.label}</span>
      {#if tab.closable && !tab.pinned}
        <button
          type="button"
          class="inline-flex h-4 w-4 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/10 hover:text-foreground"
          aria-label="{i18n.t('common.close')}: {tab.label}"
          onclick={(e) => closeTab(tab.path, e)}
        >
          <X class="h-3 w-3" />
        </button>
      {/if}
    </div>
  {/each}
  </div>
  {#if canScrollRight}
    <button
      type="button"
      data-tabbar-scroll="right"
      aria-label={componentText(i18n, i18n.locale, 'tabs.scrollRight')}
      class="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
      onclick={() => scrollTabsBy(160)}
    >
      <ChevronRight class="h-3.5 w-3.5" />
    </button>
  {/if}

  <div class="ms-auto flex shrink-0 items-center gap-1 ps-2">
    {#if onToggleMaximize}
      <button
        type="button"
        data-svadmin-tab-maximize
        data-maximized={maximized ? 'true' : 'false'}
        class="inline-flex h-6 w-6 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
        aria-label={componentText(i18n, i18n.locale, maximized ? 'tabs.restore' : 'tabs.maximize')}
        onclick={onToggleMaximize}
      >
        {#if maximized}
          <Minimize2 class="h-3.5 w-3.5" />
        {:else}
          <Maximize2 class="h-3.5 w-3.5" />
        {/if}
      </button>
    {/if}
    {#if onrefresh}
      <button
        type="button"
        data-svadmin-tab-refresh
        class="inline-flex h-6 w-6 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
        aria-label={componentText(i18n, i18n.locale, 'tabs.refresh')}
        onclick={() => triggerTabRefresh(currentPath || '/')}
      >
        <RotateCw class="h-3.5 w-3.5" />
      </button>
    {/if}
    <button
      type="button"
      data-svadmin-tab-menu-trigger
      class="inline-flex h-6 w-6 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground"
      aria-label={componentText(i18n, i18n.locale, 'tabs.actions')}
      onclick={(e) => {
        e.stopPropagation();
        const rect = (e.currentTarget as HTMLButtonElement).getBoundingClientRect();
        openMenuAt(currentPath || '/', rect.right - 140, rect.bottom + 4);
      }}
    >
      <EllipsisVertical class="h-3.5 w-3.5" />
    </button>
  </div>

  {#if contextMenu && contextTab}
    <div
      role="menu"
      data-svadmin-tab-context-menu
      style="left: {Math.max(8, contextMenu.x)}px; top: {Math.max(8, contextMenu.y)}px;"
      class="fixed z-50 min-w-36 rounded-md border border-border bg-popover p-1 text-xs text-popover-foreground shadow-md"
      onclick={(e) => e.stopPropagation()}
      onkeydown={(e) => { if (e.key === 'Escape') contextMenu = null; }}
      tabindex="-1"
    >
      {#if onrefresh}
        <button
          type="button"
          role="menuitem"
          class="flex w-full items-center gap-2 rounded px-2 py-1.5 text-start hover:bg-accent"
          onclick={() => { const p = contextTab.path; contextMenu = null; triggerTabRefresh(p); }}
        >
          {componentText(i18n, i18n.locale, 'tabs.refresh')}
        </button>
      {/if}
      <button
        type="button"
        role="menuitem"
        class="flex w-full items-center gap-2 rounded px-2 py-1.5 text-start hover:bg-accent"
        onclick={() => togglePin(contextTab.path)}
      >
        {componentText(i18n, i18n.locale, contextTab.pinned ? 'tabs.unpin' : 'tabs.pin')}
      </button>
      {#if contextTab.closable && !contextTab.pinned}
        <button
          type="button"
          role="menuitem"
          class="flex w-full items-center gap-2 rounded px-2 py-1.5 text-start hover:bg-accent"
          onclick={() => closeTab(contextTab.path)}
        >
          {componentText(i18n, i18n.locale, 'tabs.close')}
        </button>
      {/if}
      <button
        type="button"
        role="menuitem"
        class="flex w-full items-center gap-2 rounded px-2 py-1.5 text-start hover:bg-accent"
        onclick={() => closeOthers(contextTab.path)}
      >
        {componentText(i18n, i18n.locale, 'tabs.closeOthers')}
      </button>
      <button
        type="button"
        role="menuitem"
        class="flex w-full items-center gap-2 rounded px-2 py-1.5 text-start hover:bg-accent"
        onclick={() => closeSide(contextTab.path, 'left')}
      >
        {componentText(i18n, i18n.locale, 'tabs.closeLeft')}
      </button>
      <button
        type="button"
        role="menuitem"
        class="flex w-full items-center gap-2 rounded px-2 py-1.5 text-start hover:bg-accent"
        onclick={() => closeSide(contextTab.path, 'right')}
      >
        {componentText(i18n, i18n.locale, 'tabs.closeRight')}
      </button>
      <button
        type="button"
        role="menuitem"
        class="flex w-full items-center gap-2 rounded px-2 py-1.5 text-start hover:bg-accent"
        onclick={() => closeAll()}
      >
        {componentText(i18n, i18n.locale, 'tabs.closeAll')}
      </button>
    </div>
  {/if}
</div>
