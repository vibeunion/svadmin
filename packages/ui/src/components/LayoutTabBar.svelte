<script lang="ts">
  import { untrack } from 'svelte';
  import { captureAdminContext, type MenuItem } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import { ChevronLeft, ChevronRight, EllipsisVertical, Pin, RotateCw, X, Maximize2, Minimize2 } from '@lucide/svelte';
  import { componentText } from './component-messages.js';

  interface TabEntry {
    path: string;
    label: string;
    closable: boolean;
    pinned: boolean;
    lastAccessed: number;
  }

  interface Props {
    currentPath: string;
    menu?: MenuItem[];
    maxTabs?: number;
    maximized?: boolean;
    beforeClose?: ((paths: string[]) => boolean | Promise<boolean>) | undefined;
    onrefresh?: ((path: string) => void) | undefined;
    onclose?: ((closedPaths: string[]) => void) | undefined;
    onTabsChange?: ((paths: string[]) => void) | undefined;
    onToggleMaximize?: (() => void) | undefined;
  }

  let {
    currentPath,
    menu = [],
    maxTabs = 12,
    maximized = false,
    beforeClose,
    onrefresh,
    onclose,
    onTabsChange,
    onToggleMaximize,
  }: Props = $props();

  const adminContext = captureAdminContext();
  const i18n = useTranslation();

  let accessTick = 0;
  let tabs = $state<TabEntry[]>([
    { path: '/', label: i18n.t('common.home'), closable: false, pinned: true, lastAccessed: 1 },
  ]);
  let contextMenu = $state<{ path: string; x: number; y: number } | null>(null);
  let draggedTabPath = $state<string | null>(null);
  let dragOverTabPath = $state<string | null>(null);

  function reorderTabs(sourcePath: string, targetPath: string): void {
    if (sourcePath === targetPath) return;
    const fromIdx = tabs.findIndex((t) => t.path === sourcePath);
    const toIdx = tabs.findIndex((t) => t.path === targetPath);
    if (fromIdx === -1 || toIdx === -1) return;
    const next = [...tabs];
    const [moved] = next.splice(fromIdx, 1);
    if (!moved) return;
    next.splice(toIdx, 0, moved);
    tabs = next;
  }

  function findLabel(targetPath: string, items: MenuItem[]): string | undefined {
    for (const item of items) {
      if (item.href === targetPath) return item.label ?? i18n.t(`menu.${item.name}`);
      if (item.children) {
        const nested = findLabel(targetPath, item.children);
        if (nested) return nested;
      }
    }
    return undefined;
  }

  function resolveTabLabel(targetPath: string): string {
    if (targetPath === '/' || !targetPath) return i18n.t('common.home');
    const menuLabel = findLabel(targetPath, menu);
    if (menuLabel) return menuLabel;
    const segment = targetPath.replace(/^#/, '').split('/').filter(Boolean)[0];
    if (segment) {
      const resource = adminContext.resources.find((r) => r.name === segment);
      if (resource) return resource.label;
    }
    return segment ?? targetPath;
  }

  function enforceMaxTabs(entries: TabEntry[], activePath: string): TabEntry[] {
    if (entries.length <= maxTabs) return entries;
    const pinnedEntries = entries.filter((t) => t.pinned || !t.closable || t.path === activePath);
    const evictable = entries
      .filter((t) => !t.pinned && t.closable && t.path !== activePath)
      .sort((a, b) => a.lastAccessed - b.lastAccessed);
    const remainingBudget = Math.max(0, maxTabs - pinnedEntries.length);
    const keepSet = new Set([
      ...pinnedEntries.map((t) => t.path),
      ...evictable.slice(-remainingBudget).map((t) => t.path),
    ]);
    return entries.filter((t) => keepSet.has(t.path));
  }

  $effect(() => {
    const normalized = currentPath || '/';
    const label = resolveTabLabel(normalized);
    untrack(() => {
      accessTick += 1;
      const exists = tabs.find((tab) => tab.path === normalized);
      if (exists) {
        tabs = tabs.map((tab) =>
          tab.path === normalized
            ? { ...tab, ...(tab.label !== label ? { label } : {}), lastAccessed: accessTick }
            : tab,
        );
        return;
      }
      const next = enforceMaxTabs(
        [...tabs, { path: normalized, label, closable: normalized !== '/', pinned: false, lastAccessed: accessTick }],
        normalized,
      );
      tabs = next;
    });
  });

  $effect(() => {
    const paths = tabs.map((t) => t.path);
    onTabsChange?.(paths);
  });

  async function applyCloseFilter(keepPredicate: (tab: TabEntry, index: number) => boolean): Promise<void> {
    const closedPaths = tabs.filter((t, i) => !keepPredicate(t, i)).map((t) => t.path);
    if (closedPaths.length === 0) return;
    if (beforeClose) {
      const allowed = await beforeClose(closedPaths);
      if (!allowed) {
        contextMenu = null;
        return;
      }
    }
    const next = tabs.filter((t, i) => keepPredicate(t, i));
    tabs = next;
    contextMenu = null;
    onclose?.(closedPaths);
    const normalizedCurrent = currentPath || '/';
    if (!next.some((t) => t.path === normalizedCurrent)) {
      const fallback = next[next.length - 1]?.path ?? '/';
      void adminContext.navigate(fallback);
    }
  }

  function closeTab(targetPath: string, event?: MouseEvent): void {
    event?.stopPropagation();
    void applyCloseFilter((tab) => tab.path !== targetPath || !tab.closable || tab.pinned);
  }

  function togglePin(targetPath: string): void {
    tabs = tabs.map((tab) => (tab.path === targetPath ? { ...tab, pinned: !tab.pinned } : tab));
    contextMenu = null;
  }

  function closeOthers(targetPath: string): void {
    void applyCloseFilter((tab) => tab.path === targetPath || tab.pinned || !tab.closable);
  }

  function closeSide(targetPath: string, side: 'left' | 'right'): void {
    const idx = tabs.findIndex((t) => t.path === targetPath);
    if (idx === -1) return;
    void applyCloseFilter((tab, index) => {
      if (tab.pinned || !tab.closable || index === idx) return true;
      return side === 'left' ? index > idx : index < idx;
    });
  }

  function closeAll(): void {
    void applyCloseFilter((tab) => tab.pinned || !tab.closable);
  }

  function openMenuAt(path: string, x: number, y: number): void {
    contextMenu = { path, x, y };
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
</script>

<svelte:window onclick={handleWindowClick} onresize={syncScrollButtons} />

<div
  data-svadmin-layout-tabs
  role="tablist"
  aria-label={i18n.t('common.menu')}
  class="relative flex items-center gap-1 border-b border-border/60 bg-background px-2 py-1.5"
>
  {#if canScrollLeft}
    <button
      type="button"
      data-tabbar-scroll="left"
      aria-label="Scroll tabs left"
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
    <div
      role="tab"
      aria-selected={active}
      tabindex={active ? 0 : -1}
      data-tab-path={tab.path}
      data-tab-pinned={tab.pinned ? 'true' : undefined}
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
      class="group inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md border px-2.5 text-xs transition-colors cursor-pointer {dragOverTabPath === tab.path ? 'ring-1 ring-primary ' : ''}{active ? 'border-primary/40 bg-accent text-accent-foreground font-medium' : 'border-transparent text-muted-foreground hover:bg-muted hover:text-foreground'}"
      onclick={() => adminContext.navigate(tab.path)}
      oncontextmenu={(e) => {
        e.preventDefault();
        openMenuAt(tab.path, e.clientX, e.clientY);
      }}
      onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); adminContext.navigate(tab.path); } }}
    >
      {#if tab.pinned}
        <Pin class="h-3 w-3 text-primary" aria-hidden="true" />
      {/if}
      <span class="truncate max-w-36">{tab.label}</span>
      {#if tab.closable && !tab.pinned}
        <button
          type="button"
          class="inline-flex h-4 w-4 items-center justify-center rounded-sm text-muted-foreground hover:bg-background/80 hover:text-foreground"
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
      aria-label="Scroll tabs right"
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
        aria-label={maximized ? 'Restore layout' : 'Maximize content'}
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
        onclick={() => onrefresh?.(currentPath || '/')}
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
          onclick={() => { const p = contextTab.path; contextMenu = null; onrefresh?.(p); }}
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
