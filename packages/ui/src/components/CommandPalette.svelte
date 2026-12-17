<script lang="ts">
  import { captureAdminContext, getResources, toggleTheme, useAccess, useNavigation, type Action, type MenuItem } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import { Command } from './ui/command/index.js';
  import * as Dialog from './ui/dialog/index.js';
  import { Search, LayoutDashboard, Plus, Sun, FileText, Sparkles, Clock, Trash2, Compass, Loader2 } from '@lucide/svelte';
  import CanAccess from './CanAccess.svelte';
  import {
    evaluateSyncAccess,
    extractMenuSyncAccess,
    resolveCustomRouteAccess,
    type CustomRouteAccessConfig,
    type SyncAccessRequirement,
  } from './custom-route-access.js';

  const i18n = useTranslation();

  export interface CommandPaletteCustomItem {
    id: string;
    title: string;
    description?: string;
    group?: string;
    shortcut?: string;
    keywords?: string[];
    disabled?: boolean;
    handler?: () => void | Promise<void>;
  }

  export interface CommandPaletteRouteItem {
    path: string;
    title?: string;
    access?: CustomRouteAccessConfig | string | readonly string[] | false;
  }

  interface RecentSearchEntry {
    id: string;
    title: string;
    path?: string;
    query?: string;
  }

  interface Props {
    open?: boolean;
    /** 自定义搜索占位提示 */
    placeholder?: string;
    /** 独立模式：不自动渲染默认首页/主题切换等框架级命令，仅展示传入的 menu/pageRoutes/items/onSearch */
    standalone?: boolean;
    /** Callback fired when user selects "Ask AI" with a query string */
    onAskAI?: (query: string) => void;
    /** 可选自定义命令项列表（统一替代独立 OmnibarCommandPalette 的静态命令能力） */
    items?: CommandPaletteCustomItem[];
    /** 可选异步远程实体检索回调（支持防抖与 AbortSignal 取消） */
    onSearch?: (query: string, signal: AbortSignal) => Promise<CommandPaletteCustomItem[]>;
    /** 远程检索防抖毫秒数，默认 180ms */
    searchDebounceMs?: number;
    /** 选中自定义命令项时回调 */
    onSelectItem?: (item: CommandPaletteCustomItem) => void;
    /** 菜单树：自动展平纳入命令面板搜索 */
    menu?: MenuItem[];
    /** 显式注册页面路由：纳入命令面板搜索 */
    pageRoutes?: readonly CommandPaletteRouteItem[];
  }

  let {
    open = $bindable(false),
    placeholder,
    standalone = false,
    onAskAI,
    items = [],
    onSearch,
    searchDebounceMs = 180,
    onSelectItem,
    menu = [],
    pageRoutes = [],
  }: Props = $props();
  const adminContext = captureAdminContext();
  const syncAccess = useAccess();
  const navigation = useNavigation();
  let searchValue = $state('');
  let remoteItems = $state<CommandPaletteCustomItem[]>([]);
  let remoteLoading = $state(false);

  const RECENT_STORAGE_KEY = 'svadmin-command-recent';

  function loadRecentSearches(): RecentSearchEntry[] {
    if (typeof window === 'undefined') return [];
    try {
      const raw = window.sessionStorage.getItem(RECENT_STORAGE_KEY);
      if (!raw) return [];
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed)
        ? parsed.filter((item): item is RecentSearchEntry => Boolean(item && typeof item === 'object' && typeof (item as RecentSearchEntry).title === 'string'))
        : [];
    } catch {
      return [];
    }
  }

  let recentSearches = $state<RecentSearchEntry[]>(loadRecentSearches());

  function saveRecentSearch(entry: RecentSearchEntry): void {
    const next = [entry, ...recentSearches.filter((item) => item.id !== entry.id)].slice(0, 5);
    recentSearches = next;
    if (typeof window !== 'undefined') {
      try { window.sessionStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next)); } catch { /* ignore */ }
    }
  }

  function clearRecentSearches(): void {
    recentSearches = [];
    if (typeof window !== 'undefined') {
      try { window.sessionStorage.removeItem(RECENT_STORAGE_KEY, ); } catch { /* ignore */ }
    }
  }

  $effect(() => {
    const searchFn = onSearch;
    const query = searchValue.trim();
    if (!open || !searchFn || !query) {
      remoteItems = [];
      remoteLoading = false;
      return;
    }
    const abortController = new AbortController();
    remoteLoading = true;
    const timer = setTimeout(() => {
      void searchFn(query, abortController.signal)
        .then((results) => {
          if (!abortController.signal.aborted) {
            remoteItems = Array.isArray(results) ? results : [];
            remoteLoading = false;
          }
        })
        .catch(() => {
          if (!abortController.signal.aborted) {
            remoteItems = [];
            remoteLoading = false;
          }
        });
    }, Math.max(0, searchDebounceMs));

    return () => {
      clearTimeout(timer);
      abortController.abort();
    };
  });

  interface FlatMenuNavEntry extends SyncAccessRequirement {
    id: string;
    title: string;
    href: string;
    breadcrumb: string;
    resource?: string;
    action?: string;
  }

  const resources = $derived(getResources());

  const flatMenuEntries = $derived.by<FlatMenuNavEntry[]>(() => {
    const entries: FlatMenuNavEntry[] = [];
    const seen = new Set<string>(standalone ? [] : ['/']);
    const gatedResourcePaths = adminContext.accessControlProvider
      ? new Set(resources.map((resource) => `/${resource.name}`))
      : null;
    function visit(nodes: readonly MenuItem[], parents: string[]) {
      for (const node of nodes) {
        if (node.meta?.hidden) continue;
        const label = node.label ?? translateOrFallback(`menu.${node.name}`, node.name);
        const nodeSyncAccess = extractMenuSyncAccess(node);
        const nodeResource = typeof node.meta?.resource === 'string' && node.meta.resource.trim().length > 0
          ? node.meta.resource
          : undefined;
        const nodeAction = node.meta?.action ?? 'list';
        const skipDuplicateResource = gatedResourcePaths?.has(node.href ?? '') && !nodeSyncAccess && !nodeResource;
        if (node.href && !seen.has(node.href) && !skipDuplicateResource) {
          seen.add(node.href);
          entries.push({
            id: `menu-${node.name}-${node.href}`,
            title: label,
            href: node.href,
            breadcrumb: parents.join(' / '),
            ...(nodeResource ? { resource: nodeResource, action: nodeAction } : {}),
            ...(nodeSyncAccess ?? {}),
          });
        }
        if (node.children?.length) {
          visit(node.children, [...parents, label]);
        }
      }
    }
    visit(menu, []);
    for (const route of pageRoutes) {
      if (!route.path || route.path.includes(':') || seen.has(route.path)) continue;
      seen.add(route.path);
      const routeAccess = resolveCustomRouteAccess(route, route.path, menu);
      entries.push({
        id: `route-${route.path}`,
        title: route.title ?? route.path,
        href: route.path,
        breadcrumb: '',
        ...(routeAccess?.resource ? { resource: routeAccess.resource, action: routeAccess.action ?? 'list' } : {}),
        ...(routeAccess?.access !== undefined ? { access: routeAccess.access } : {}),
        ...(routeAccess?.accessAll?.length ? { accessAll: routeAccess.accessAll } : {}),
        ...(routeAccess?.accessAny?.length ? { accessAny: routeAccess.accessAny } : {}),
      });
    }
    return entries;
  });

  const hasAI = $derived(
    !!(adminContext.agentProvider || adminContext.chatProvider) && typeof onAskAI === 'function',
  );
  const showNavigationSection = $derived(!standalone || flatMenuEntries.length > 0 || resources.length > 0);
  const showActionsSection = $derived(!standalone || items.length > 0 || resources.some((r) => r.canCreate !== false));

  function close() {
    open = false;
    searchValue = '';
    remoteItems = [];
    remoteLoading = false;
  }

  function localizedFallback(zh: string, en: string): string {
    return i18n.locale.toLowerCase().startsWith('zh') ? zh : en;
  }

  function translateOrFallback(key: string, fallback: string): string {
    const value = i18n.t(key);
    return value && value !== key ? value : fallback;
  }

  function act(fn: () => void, recent?: RecentSearchEntry) {
    if (recent) saveRecentSearch(recent);
    else if (searchValue.trim()) {
      const q = searchValue.trim();
      saveRecentSearch({ id: `q-${q}`, title: q, query: q });
    }
    fn();
    close();
  }

  function askAI() {
    const query = searchValue.trim();
    if (onAskAI && query) {
      saveRecentSearch({ id: `ai-${query}`, title: query, query });
      onAskAI(query);
    }
    close();
  }

  const itemClass = 'relative flex cursor-default gap-2 select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none data-[selected]:bg-accent data-[selected]:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50';
</script>

<Dialog.Dialog bind:open>
  <Dialog.DialogContent class="overflow-hidden p-0 sm:max-w-[560px]">
    <Dialog.DialogTitle class="sr-only">{i18n.t('common.search')}</Dialog.DialogTitle>
    <Command.Root class="flex h-full w-full flex-col overflow-hidden rounded-md bg-popover text-popover-foreground [&_[data-command-group-heading]]:text-muted-foreground [&_[data-command-group-heading]]:px-2 [&_[data-command-group-heading]]:py-1.5 [&_[data-command-group-heading]]:text-xs [&_[data-command-group-heading]]:font-semibold [&_[data-command-group-heading]]:uppercase [&_[data-command-group-heading]]:tracking-wider">
      <div class="flex items-center border-b ps-3 pe-12" data-cmdk-input-wrapper="">
        {#if remoteLoading}
          <Loader2 class="me-2 h-4 w-4 shrink-0 animate-spin opacity-60" aria-hidden="true" />
        {:else}
          <Search class="me-2 h-4 w-4 shrink-0 opacity-50" />
        {/if}
        <Command.Input
          bind:value={searchValue}
          placeholder={placeholder ?? (hasAI
            ? translateOrFallback('commandPalette.searchOrAsk', localizedFallback('搜索命令或询问 AI…', 'Search commands or ask AI…'))
            : i18n.t('common.search'))}
          class="flex h-11 w-full rounded-md bg-transparent py-3 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50"
        />
        <kbd class="ms-2 shrink-0 text-[10px] font-mono font-medium text-muted-foreground bg-muted px-1.5 py-0.5 rounded border border-border">ESC</kbd>
      </div>
      <Command.List class="max-h-[320px] overflow-y-auto overflow-x-hidden p-1">
        <Command.Empty class="py-6 text-center text-sm text-muted-foreground">
          {#if remoteLoading}
            {localizedFallback('正在检索…', 'Searching…')}
          {:else if hasAI && searchValue.trim()}
            <button
              class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary/10 text-primary hover:bg-primary/20 transition-colors cursor-pointer text-sm font-medium"
              onclick={askAI}
            >
              <Sparkles class="h-3.5 w-3.5" />
              {translateOrFallback('commandPalette.askAI', localizedFallback('询问 AI', 'Ask AI'))}: "{searchValue.trim()}"
            </button>
          {:else}
            {i18n.t('common.noData')}
          {/if}
        </Command.Empty>

        {#if remoteItems.length > 0}
          <Command.Group heading={localizedFallback('搜索结果', 'Search Results')}>
            {#each remoteItems as remoteItem (remoteItem.id)}
              <Command.Item
                value={`${remoteItem.id} ${remoteItem.title} ${remoteItem.description ?? ''} ${(remoteItem.keywords ?? []).join(' ')} ${searchValue}`}
                disabled={remoteItem.disabled ?? false}
                onSelect={() => act(() => {
                  onSelectItem?.(remoteItem);
                  void remoteItem.handler?.();
                }, { id: remoteItem.id, title: remoteItem.title })}
                class={itemClass}
              >
                <Search class="h-4 w-4 text-muted-foreground" />
                <span class="truncate">{remoteItem.title}</span>
                {#if remoteItem.description}
                  <span class="text-xs text-muted-foreground truncate ms-1">{remoteItem.description}</span>
                {/if}
                {#if remoteItem.shortcut}
                  <kbd class="ms-auto shrink-0 text-[10px] font-mono text-muted-foreground bg-muted px-1.5 py-0.5 rounded border border-border">{remoteItem.shortcut}</kbd>
                {/if}
              </Command.Item>
            {/each}
          </Command.Group>
          <Command.Separator class="mx-1 my-1 h-px bg-border" />
        {/if}

        <!-- AI -->
        {#if hasAI && searchValue.trim()}
          <Command.Group heading="AI">
            <Command.Item
              value={"ask-ai-" + searchValue}
              onSelect={askAI}
              class={itemClass}
            >
              <Sparkles class="h-4 w-4 text-primary" />
              <span class="text-primary font-medium">{translateOrFallback('commandPalette.askAI', localizedFallback('询问 AI', 'Ask AI'))}</span>
              <span class="text-muted-foreground truncate ms-1">"{searchValue.trim()}"</span>
            </Command.Item>
          </Command.Group>
          <Command.Separator class="mx-1 my-1 h-px bg-border" />
        {/if}

        <!-- Recent Searches -->
        {#if !searchValue.trim() && recentSearches.length > 0}
          <Command.Group heading={localizedFallback('最近搜索', 'Recent')}>
            {#each recentSearches as recent (recent.id)}
              <Command.Item
                value={`recent-${recent.id}-${recent.title}`}
                onSelect={() => {
                  const targetPath = recent.path;
                  if (targetPath) {
                    act(() => adminContext.navigate(targetPath), recent);
                  } else if (recent.query) {
                    searchValue = recent.query;
                  }
                }}
                class={itemClass}
              >
                <Clock class="h-4 w-4 text-muted-foreground" />
                <span class="truncate">{recent.title}</span>
                {#if recent.path}
                  <span class="ms-auto text-xs text-muted-foreground">{recent.path}</span>
                {/if}
              </Command.Item>
            {/each}
            <Command.Item value="clear-recent-searches" onSelect={clearRecentSearches} class={itemClass}>
              <Trash2 class="h-4 w-4 text-muted-foreground" />
              <span class="text-muted-foreground">{localizedFallback('清空最近记录', 'Clear recent')}</span>
            </Command.Item>
          </Command.Group>
          <Command.Separator class="mx-1 my-1 h-px bg-border" />
        {/if}

        <!-- Navigation -->
        {#if showNavigationSection}
          <Command.Group heading={i18n.t('common.home')}>
            {#if !standalone}
              <Command.Item
                value="home"
                onSelect={() => act(() => adminContext.navigate('/'), { id: 'nav-home', title: i18n.t('common.home'), path: '/' })}
                class={itemClass}
              >
                <LayoutDashboard class="h-4 w-4 text-muted-foreground" />
                {i18n.t('common.home')}
              </Command.Item>
            {/if}
            {#each flatMenuEntries as entry (entry.id)}
              {#if evaluateSyncAccess(syncAccess, entry)}
                {#snippet flatNavCommandItem()}
                  <Command.Item
                    value={`${entry.title} ${entry.href} ${entry.breadcrumb}`}
                    onSelect={() => act(() => {
                      if (/^https?:\/\//i.test(entry.href)) {
                        if (typeof window !== 'undefined') window.open(entry.href, '_blank', 'noopener,noreferrer');
                      } else {
                        void adminContext.navigate(entry.href);
                      }
                    }, { id: entry.id, title: entry.title, path: entry.href })}
                    class={itemClass}
                  >
                    <Compass class="h-4 w-4 text-muted-foreground" />
                    <span class="truncate">{entry.title}</span>
                    {#if entry.breadcrumb}
                      <span class="ms-auto truncate text-xs text-muted-foreground">{entry.breadcrumb}</span>
                    {/if}
                  </Command.Item>
                {/snippet}
                {#if adminContext.accessControlProvider && entry.resource}
                  <CanAccess resource={entry.resource} action={(entry.action ?? 'list') as Action}>
                    {@render flatNavCommandItem()}
                  </CanAccess>
                {:else}
                  {@render flatNavCommandItem()}
                {/if}
              {/if}
            {/each}
            {#each resources as r, _i (_i)}
              {@const resSync = r as typeof r & SyncAccessRequirement}
              {#if evaluateSyncAccess(syncAccess, resSync)}
                {#if adminContext.accessControlProvider}
                  <CanAccess resource={r.name} action="list">
                    <Command.Item
                      value={`${r.name} ${r.label}`}
                      onSelect={() => act(() => navigation.list(r.name), { id: `res-${r.name}`, title: r.label, path: `/${r.name}` })}
                      class={itemClass}
                    >
                      <FileText class="h-4 w-4 text-muted-foreground" />
                      {r.label}
                    </Command.Item>
                  </CanAccess>
                {:else}
                  <Command.Item
                    value={`${r.name} ${r.label}`}
                    onSelect={() => act(() => navigation.list(r.name), { id: `res-${r.name}`, title: r.label, path: `/${r.name}` })}
                    class={itemClass}
                  >
                    <FileText class="h-4 w-4 text-muted-foreground" />
                    {r.label}
                  </Command.Item>
                {/if}
              {/if}
            {/each}
          </Command.Group>
        {/if}

        {#if showNavigationSection && showActionsSection}
          <Command.Separator class="mx-1 my-1 h-px bg-border" />
        {/if}

        <!-- Actions -->
        {#if showActionsSection}
          <Command.Group heading={i18n.t('common.actions')}>
            {#each resources as r, _i (_i)}
              {#if r.canCreate !== false}
                {#if adminContext.accessControlProvider}
                  <CanAccess resource={r.name} action="create">
                    <Command.Item value={`${"create-" + r.name} ${r.label}`} onSelect={() => act(() => navigation.create(r.name))} class={itemClass}>
                      <Plus class="h-4 w-4 text-muted-foreground" />
                      {i18n.t('common.create')} {r.label}
                    </Command.Item>
                  </CanAccess>
                {:else}
                  <Command.Item value={`${"create-" + r.name} ${r.label}`} onSelect={() => act(() => navigation.create(r.name))} class={itemClass}>
                    <Plus class="h-4 w-4 text-muted-foreground" />
                    {i18n.t('common.create')} {r.label}
                  </Command.Item>
                {/if}
              {/if}
            {/each}
            {#if !standalone}
              <Command.Item
                value="toggle-theme"
                onSelect={() => act(() => toggleTheme())}
                class={itemClass}
              >
                <Sun class="h-4 w-4 text-muted-foreground" />
                {i18n.t('common.toggleTheme')}
              </Command.Item>
            {/if}
            {#each items as item (item.id)}
              <Command.Item
                value={`${item.id} ${item.title} ${item.description ?? ''} ${(item.keywords ?? []).join(' ')}`}
                disabled={item.disabled ?? false}
                onSelect={() => act(() => {
                  onSelectItem?.(item);
                  void item.handler?.();
                })}
                class={itemClass}
              >
                <Search class="h-4 w-4 text-muted-foreground" />
                <span class="truncate">{item.title}</span>
                {#if item.description}
                  <span class="text-xs text-muted-foreground truncate ms-1">{item.description}</span>
                {/if}
                {#if item.shortcut}
                  <kbd class="ms-auto shrink-0 text-[10px] font-mono text-muted-foreground bg-muted px-1.5 py-0.5 rounded border border-border">{item.shortcut}</kbd>
                {/if}
              </Command.Item>
            {/each}
          </Command.Group>
        {/if}
      </Command.List>
    </Command.Root>
  </Dialog.DialogContent>
</Dialog.Dialog>
