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

  // 同步当前活跃标签集合：保留仍打开的路由实例并按 LRU 上限淘汰最久未访问实例。
  $effect(() => {
    const current = normalizedActive;
    const openSet = activePaths ? new Set(activePaths) : null;
    untrack(() => {
      let next = openSet ? cachedPaths.filter((p) => openSet.has(p) || p === current) : [...cachedPaths];
      if (!next.includes(current)) {
        next = [...next, current];
      } else {
        // 移至末尾代表最近访问
        next = [...next.filter((p) => p !== current), current];
      }
      if (next.length > maxCached) {
        next = next.slice(-maxCached);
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
        el.scrollTop = scrollCache.get(current) ?? 0;
      }
    });
    return () => {
      if (el) scrollCache.set(current, el.scrollTop);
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
          hidden={cachedPath !== normalizedActive}
        >
          {#key `${cachedPath}:${epoch}`}
            {@render renderRoute(cachedPath)}
          {/key}
        </div>
      {/each}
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
