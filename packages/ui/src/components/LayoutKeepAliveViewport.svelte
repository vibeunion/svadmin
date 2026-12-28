<script lang="ts">
  import { setContext, untrack, type Snippet } from 'svelte';
  import { fade, fly, scale } from 'svelte/transition';
  import { cn } from '../utils.js';
  import { provideKeepAliveContext } from './keep-alive-context.svelte.js';
  import {
    useOptionalWorkspaceTabStateAdapter,
    type WorkspaceTabStateAdapter,
  } from './workspace-tab-state.js';

  export type PageTransitionPreset = 'fade' | 'slide' | 'scale' | 'none';

  interface Props {
    id?: string;
    keepAlive?: boolean;
    unfixedLayout?: boolean;
    flushHeader?: boolean;
    activePath: string;
    activePaths?: readonly string[];
    refreshEpochs?: Readonly<Record<string, number>>;
    maxCached?: number;
    pageTransition?: boolean;
    pageTransitionPreset?: PageTransitionPreset;
    tabStateAdapter?: WorkspaceTabStateAdapter | undefined;
    renderRoute?: Snippet<[string]> | undefined;
    children: Snippet;
  }

  let {
    id = 'svadmin-main-content',
    keepAlive = false,
    unfixedLayout = false,
    flushHeader = false,
    activePath,
    activePaths,
    refreshEpochs = {},
    maxCached = 12,
    pageTransition = true,
    pageTransitionPreset = 'slide',
    tabStateAdapter,
    renderRoute,
    children,
  }: Props = $props();

  const normalizedActive = $derived(activePath || '/');
  const contextTabAdapter = useOptionalWorkspaceTabStateAdapter();
  const resolvedTabAdapter = $derived(tabStateAdapter ?? contextTabAdapter);
  const keepAliveCtrl = provideKeepAliveContext({
    getActivePath: () => normalizedActive,
    getTabStateAdapter: () => resolvedTabAdapter,
  });
  let cachedPaths = $state<string[]>(untrack(() => [activePath || '/']));
  const scrollCache = new Map<string, { top: number; left: number }>();
  let mainEl = $state<HTMLElement | undefined>();
  const maxScrollEntries = $derived(Math.max(1, maxCached));

  function writeScrollCache(pathKey: string, top: number, left = 0): void {
    if (scrollCache.has(pathKey)) {
      scrollCache.delete(pathKey);
    }
    scrollCache.set(pathKey, { top, left });
    while (scrollCache.size > maxScrollEntries) {
      const oldest = scrollCache.keys().next().value;
      if (oldest === undefined) break;
      scrollCache.delete(oldest);
    }
  }

  function readScrollCache(pathKey: string): { top: number; left: number } {
    const existing = scrollCache.get(pathKey);
    if (existing !== undefined) {
      scrollCache.delete(pathKey);
      scrollCache.set(pathKey, existing);
      return existing;
    }
    const restored = resolvedTabAdapter?.restore({ id: pathKey, path: pathKey });
    return { top: restored?.scrollTop ?? 0, left: restored?.scrollLeft ?? 0 };
  }

  $effect(() => {
    const current = normalizedActive;
    const openSet = activePaths ? new Set(activePaths) : null;
    const limit = maxScrollEntries;
    untrack(() => {
      let next = openSet ? cachedPaths.filter((p) => openSet.has(p) || p === current) : [...cachedPaths];
      const host = mainEl;
      if (host) {
        next = next.filter((path) => {
          if (path === current) return true;
          const pane = host.querySelector(`[data-svadmin-keep-alive-pane="${CSS.escape(path)}"]`);
          return pane?.querySelector('[data-svadmin-keep-alive="release"]') == null;
        });
      }
      if (!next.includes(current)) {
        next = [...next, current];
      } else {
        next = [...next.filter((p) => p !== current), current];
      }
      if (next.length > limit) {
        next = next.slice(-limit);
      }
      const nextSet = new Set(next);
      for (const cachedKey of Array.from(scrollCache.keys())) {
        if (!nextSet.has(cachedKey)) {
          scrollCache.delete(cachedKey);
        }
      }
      for (const prevPath of cachedPaths) {
        if (!nextSet.has(prevPath)) {
          keepAliveCtrl.evictPane(prevPath);
        }
      }
      cachedPaths = next;
    });
  });

  let previousActivePath = untrack(() => activePath || '/');
  let previousUnfixed = untrack(() => unfixedLayout);
  let suppressScrollCapture = false;

  function readActiveScrollOffsets(useWindow: boolean): { top: number; left: number } {
    if (useWindow && typeof window !== 'undefined') {
      return {
        top: window.scrollY || document.documentElement?.scrollTop || 0,
        left: window.scrollX || document.documentElement?.scrollLeft || 0,
      };
    }
    return { top: mainEl?.scrollTop ?? 0, left: mainEl?.scrollLeft ?? 0 };
  }

  function handleContainerScroll(): void {
    if (!keepAlive || unfixedLayout || suppressScrollCapture || !mainEl) return;
    writeScrollCache(normalizedActive, mainEl.scrollTop, mainEl.scrollLeft);
  }

  function handleWindowScroll(): void {
    if (!keepAlive || !unfixedLayout || suppressScrollCapture || typeof window === 'undefined') return;
    const pos = readActiveScrollOffsets(true);
    writeScrollCache(normalizedActive, pos.top, pos.left);
  }

  $effect.pre(() => {
    const next = normalizedActive;
    const nextUnfixed = unfixedLayout;
    if (!keepAlive) {
      previousActivePath = next;
      previousUnfixed = nextUnfixed;
      suppressScrollCapture = false;
      return;
    }
    if (next !== previousActivePath) {
      suppressScrollCapture = true;
      const pos = readActiveScrollOffsets(previousUnfixed);
      writeScrollCache(previousActivePath, pos.top, pos.left);
      resolvedTabAdapter?.capture(
        { id: previousActivePath, path: previousActivePath },
        { scrollTop: pos.top, scrollLeft: pos.left },
      );
      keepAliveCtrl.notifyTransition(previousActivePath, next);
      previousActivePath = next;
      previousUnfixed = nextUnfixed;
    }
  });

  let hasHandledInitialScroll = false;

  $effect(() => {
    const current = normalizedActive;
    const useWindow = unfixedLayout;
    const el = mainEl;
    if (!keepAlive || (!useWindow && !el)) {
      suppressScrollCapture = false;
      return;
    }
    const targetPos = readScrollCache(current);
    const isInitialMount = !hasHandledInitialScroll;
    hasHandledInitialScroll = true;
    if (isInitialMount && targetPos.top === 0 && targetPos.left === 0) {
      suppressScrollCapture = false;
      return;
    }
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      if (useWindow && typeof window !== 'undefined') {
        window.scrollTo?.(targetPos.left, targetPos.top);
      } else if (el && mainEl === el) {
        el.scrollTop = targetPos.top;
        el.scrollLeft = targetPos.left;
      }
      suppressScrollCapture = false;
    });
    return () => {
      cancelled = true;
    };
  });

  const activeKey = $derived(`${normalizedActive}:${refreshEpochs[normalizedActive] ?? 0}`);
  const activeTransitionClass = $derived(
    !pageTransition || pageTransitionPreset === 'none'
      ? ''
      : pageTransitionPreset === 'fade'
        ? 'animate-sv-pane-fade motion-reduce:animate-none'
        : pageTransitionPreset === 'scale'
          ? 'animate-sv-pane-scale motion-reduce:animate-none'
          : 'animate-sv-pane-slide motion-reduce:animate-none',
  );
  setContext('svadmin-viewport-flush', () => flushHeader);

  function markRenderingPane(panePath: string): true {
    keepAliveCtrl.setRenderingPanePath(panePath);
    return true;
  }
</script>

<svelte:window onscroll={handleWindowScroll} />

<main
  bind:this={mainEl}
  {id}
  tabindex="-1"
  data-svadmin-main
  data-svadmin-layout-content
  data-svadmin-keep-alive={keepAlive ? 'true' : undefined}
  data-svadmin-flush-header={flushHeader ? 'true' : undefined}
  onscroll={handleContainerScroll}
  class={cn('flex-1 overflow-y-auto bg-muted/30 in-[:is(.svadmin-compact-density,[data-svadmin-density=compact])]:text-[length:var(--svadmin-text-label)] in-data-[svadmin-navigation=top]:pt-[var(--svadmin-space-4)]', flushHeader ? 'p-0' : 'px-4 py-5 sm:px-5 md:px-7.5 md:py-7')}
>
  <div class={cn('mx-auto w-full [.layout-clean-flat_&]:min-h-17', !flushHeader && 'max-w-[1600px]')}>
    {#if keepAlive && renderRoute}
      {#each cachedPaths as cachedPath (cachedPath)}
        {@const epoch = refreshEpochs[cachedPath] ?? 0}
        {@const isActivePane = cachedPath === normalizedActive}
        {#if markRenderingPane(cachedPath)}
          <div
            class={isActivePane ? activeTransitionClass : undefined}
            data-svadmin-keep-alive-pane={cachedPath}
            data-active={isActivePane ? 'true' : undefined}
            data-transition-preset={pageTransition ? pageTransitionPreset : 'none'}
            hidden={!isActivePane}
          >
            {#key `${cachedPath}:${epoch}`}
              {@render renderRoute(cachedPath)}
            {/key}
          </div>
        {/if}
      {/each}
    {:else if keepAlive}
      {@const epoch = refreshEpochs[normalizedActive] ?? 0}
      {#if markRenderingPane(normalizedActive)}
        <div
          class={activeTransitionClass || undefined}
          data-svadmin-keep-alive-pane={normalizedActive}
          data-active="true"
          data-transition-preset={pageTransition ? pageTransitionPreset : 'none'}
        >
          {#key epoch}
            {@render children()}
          {/key}
        </div>
      {/if}
    {:else}
      {#key activeKey}
        {#if pageTransition && pageTransitionPreset !== 'none'}
          {#if pageTransitionPreset === 'fade'}
            <div in:fade={{ duration: 150 }}>{@render children()}</div>
          {:else if pageTransitionPreset === 'scale'}
            <div in:scale={{ start: 0.98, duration: 150 }}>{@render children()}</div>
          {:else}
            <div in:fly={{ x: 20, duration: 150 }}>{@render children()}</div>
          {/if}
        {:else}
          <div>
            {@render children()}
          </div>
        {/if}
      {/key}
    {/if}
  </div>
</main>
