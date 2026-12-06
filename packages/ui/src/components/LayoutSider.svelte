<script lang="ts">
  import type { Snippet } from 'svelte';
  import { cn } from '../utils.js';

  type SiderBreakpoint = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl';
  const BREAKPOINT_MAX_WIDTH: Record<SiderBreakpoint, number> = {
    xs: 480,
    sm: 576,
    md: 768,
    lg: 992,
    xl: 1200,
    xxl: 1600,
  };

  let {
    collapsed = $bindable(false),
    width = 220,
    collapsedWidth = 64,
    collapsible = false,
    breakpoint,
    theme = 'light',
    class: className = '',
    children,
    onCollapse,
    onBreakpoint,
  }: {
    collapsed?: boolean;
    width?: number | string;
    collapsedWidth?: number | string;
    collapsible?: boolean;
    breakpoint?: SiderBreakpoint;
    theme?: 'light' | 'dark';
    class?: string;
    children?: Snippet;
    onCollapse?: (collapsed: boolean) => void;
    onBreakpoint?: (broken: boolean) => void;
  } = $props();

  $effect(() => {
    if (!breakpoint || typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const maxWidth = BREAKPOINT_MAX_WIDTH[breakpoint];
    const mq = window.matchMedia(`(max-width: ${maxWidth}px)`);
    const sync = (matches: boolean) => {
      collapsed = matches;
      onBreakpoint?.(matches);
      onCollapse?.(matches);
    };
    sync(mq.matches);
    const handler = (event: MediaQueryListEvent) => sync(event.matches);
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', handler);
      return () => mq.removeEventListener('change', handler);
    }
    mq.addListener?.(handler);
    return () => mq.removeListener?.(handler);
  });

  const resolvedWidth = $derived(
    collapsed
      ? typeof collapsedWidth === 'number' ? `${collapsedWidth}px` : collapsedWidth
      : typeof width === 'number' ? `${width}px` : width,
  );
</script>

<aside
  data-svadmin-component="LayoutSider"
  data-collapsed={collapsed ? 'true' : 'false'}
  data-theme={theme}
  data-breakpoint={breakpoint}
  style={`width:${resolvedWidth};min-width:${resolvedWidth};`}
  class={cn(
    'flex shrink-0 flex-col border-e border-border transition-all',
    theme === 'dark' ? 'bg-foreground text-background' : 'bg-sidebar text-sidebar-foreground',
    className
  )}
>
  <div class="min-h-0 flex-1 overflow-y-auto">{@render children?.()}</div>
  {#if collapsible}
    <button
      type="button"
      class="flex h-9 w-full items-center justify-center border-t border-border text-xs text-muted-foreground hover:bg-accent"
      onclick={() => {
        collapsed = !collapsed;
        onCollapse?.(collapsed);
      }}
    >
      {collapsed ? '»' : '«'}
    </button>
  {/if}
</aside>
