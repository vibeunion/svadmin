<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import { fade, fly, scale } from 'svelte/transition';

  export type PageTransitionPreset = 'fade' | 'slide' | 'scale' | 'none';

  interface Props {
    id?: string;
    keepAlive?: boolean;
    activePath: string;
    activePaths?: readonly string[];
    refreshEpochs?: Readonly<Record<string, number>>;
    maxCached?: number;
    pageTransition?: boolean;
    pageTransitionPreset?: PageTransitionPreset;
    renderRoute?: Snippet<[string]> | undefined;
    children: Snippet;
  }

  let {
    id = 'svadmin-main-content',
    keepAlive = false,
    activePath,
    activePaths,
    refreshEpochs = {},
    maxCached = 12,
    pageTransition = true,
    pageTransitionPreset = 'slide',
    renderRoute,
    children,
  }: Props = $props();

  const normalizedActive = $derived(activePath || '/');
  let cachedPaths = $state<string[]>(untrack(() => [activePath || '/']));
  const scrollCache = new Map<string, number>();
  let mainEl = $state<HTMLElement | undefined>();
  const maxScrollEntries = $derived(Math.max(1, maxCached));

  function writeScrollCache(pathKey: string, top: number): void {
    if (scrollCache.has(pathKey)) {
      scrollCache.delete(pathKey);
    }
    scrollCache.set(pathKey, top);
    while (scrollCache.size > maxScrollEntries) {
      const oldest = scrollCache.keys().next().value;
      if (oldest === undefined) break;
      scrollCache.delete(oldest);
    }
  }

  function readScrollCache(pathKey: string): number {
    const existing = scrollCache.get(pathKey);
    if (existing === undefined) return 0;
    scrollCache.delete(pathKey);
    scrollCache.set(pathKey, existing);
    return existing;
  }

  // 同步当前活跃标签集合：保留仍打开的路由实例并按 LRU 上限淘汰最久未访问实例（同步清理 scrollCache）。
  $effect(() => {
    const current = normalizedActive;
    const openSet = activePaths ? new Set(activePaths) : null;
    const limit = maxScrollEntries;
    untrack(() => {
      let next = openSet ? cachedPaths.filter((p) => openSet.has(p) || p === current) : [...cachedPaths];
      // 声明 data-svadmin-keep-alive="release" 的页面在失活时卸载，避免观察者和
      // window 监听在隐藏实例里继续活着；其余路由仍按标签缓存。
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
        // 移至末尾代表最近访问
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
      cachedPaths = next;
    });
  });

  // 滚动位置随路径切换保持与恢复
  $effect(() => {
    const current = normalizedActive;
    const el = mainEl;
    if (!keepAlive || !el) return;
    queueMicrotask(() => {
      if (mainEl === el) {
        el.scrollTop = readScrollCache(current);
      }
    });
    return () => {
      if (el) writeScrollCache(current, el.scrollTop);
    };
  });

  const activeKey = $derived(`${normalizedActive}:${refreshEpochs[normalizedActive] ?? 0}`);
</script>

<main
  bind:this={mainEl}
  {id}
  tabindex="-1"
  data-svadmin-main
  data-svadmin-layout-content
  data-svadmin-keep-alive={keepAlive ? 'true' : undefined}
  class="flex-1 overflow-y-auto bg-muted/30 px-4 py-5 sm:px-5 md:px-7.5 md:py-7"
>
  <div class="mx-auto w-full max-w-[1600px]">
    {#if keepAlive && renderRoute}
      {#each cachedPaths as cachedPath (cachedPath)}
        {@const epoch = refreshEpochs[cachedPath] ?? 0}
        <div
          data-svadmin-keep-alive-pane={cachedPath}
          data-active={cachedPath === normalizedActive ? 'true' : undefined}
          data-transition-preset={pageTransition ? pageTransitionPreset : 'none'}
          hidden={cachedPath !== normalizedActive}
        >
          {#key `${cachedPath}:${epoch}`}
            {@render renderRoute(cachedPath)}
          {/key}
        </div>
      {/each}
    {:else if keepAlive}
      {@const epoch = refreshEpochs[normalizedActive] ?? 0}
      <div
        data-svadmin-keep-alive-pane={normalizedActive}
        data-active="true"
        data-transition-preset={pageTransition ? pageTransitionPreset : 'none'}
      >
        {#key epoch}
          {@render children()}
        {/key}
      </div>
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

<style>
  @keyframes svadmin-pane-fade {
    from { opacity: 0; }
    to { opacity: 1; }
  }
  @keyframes svadmin-pane-slide {
    from { opacity: 0; transform: translateX(12px); }
    to { opacity: 1; transform: translateX(0); }
  }
  @keyframes svadmin-pane-scale {
    from { opacity: 0; transform: scale(0.985); }
    to { opacity: 1; transform: scale(1); }
  }
  [data-svadmin-keep-alive-pane][data-active='true'][data-transition-preset='fade'] {
    animation: svadmin-pane-fade var(--svadmin-motion-fast, 150ms) var(--svadmin-motion-easing, ease-out);
  }
  [data-svadmin-keep-alive-pane][data-active='true'][data-transition-preset='slide'] {
    animation: svadmin-pane-slide var(--svadmin-motion-fast, 150ms) var(--svadmin-motion-easing, ease-out);
  }
  [data-svadmin-keep-alive-pane][data-active='true'][data-transition-preset='scale'] {
    animation: svadmin-pane-scale var(--svadmin-motion-fast, 150ms) var(--svadmin-motion-easing, ease-out);
  }
</style>
