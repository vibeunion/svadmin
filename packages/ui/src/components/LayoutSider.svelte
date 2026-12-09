<script lang="ts">
  import { onDestroy, type Snippet } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { componentText } from './component-messages.js';
  import { cn } from '../utils.js';

  const i18n = useTranslation();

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
    width = $bindable(220),
    collapsedWidth = 64,
    minWidth = 140,
    maxWidth = 480,
    collapsible = false,
    breakpoint,
    theme = 'light',
    resizeDirections,
    reverseArrow = false,
    trigger,
    class: className = '',
    children,
    onCollapse,
    onBreakpoint,
    onWidthChange,
  }: {
    collapsed?: boolean;
    width?: number | string;
    collapsedWidth?: number | string;
    minWidth?: number;
    maxWidth?: number;
    collapsible?: boolean;
    breakpoint?: SiderBreakpoint;
    theme?: 'light' | 'dark';
    resizeDirections?: ('left' | 'right')[];
    reverseArrow?: boolean;
    trigger?: Snippet<[{ collapsed: boolean }]>;
    class?: string;
    children?: Snippet;
    onCollapse?: (collapsed: boolean) => void;
    onBreakpoint?: (broken: boolean) => void;
    onWidthChange?: (nextWidth: number) => void;
  } = $props();

  $effect(() => {
    if (!breakpoint || typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const maxW = BREAKPOINT_MAX_WIDTH[breakpoint];
    const mq = window.matchMedia(`(max-width: ${maxW}px)`);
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

  let dragStart: { x: number; width: number; dir: 'left' | 'right' } | null = null;

  function onDragMove(event: PointerEvent): void {
    if (!dragStart) return;
    const delta = dragStart.dir === 'right' ? (event.clientX - dragStart.x) : (dragStart.x - event.clientX);
    const next = Math.min(maxWidth, Math.max(minWidth, dragStart.width + delta));
    width = next;
    onWidthChange?.(next);
  }

  function stopDrag(): void {
    dragStart = null;
    if (typeof window !== 'undefined') {
      window.removeEventListener('pointermove', onDragMove);
      window.removeEventListener('pointerup', stopDrag);
    }
  }

  function startDrag(event: PointerEvent, dir: 'left' | 'right'): void {
    if (collapsed) return;
    const numericWidth = typeof width === 'number' ? width : parseInt(String(width), 10) || 220;
    dragStart = { x: event.clientX, width: numericWidth, dir };
    window.addEventListener('pointermove', onDragMove);
    window.addEventListener('pointerup', stopDrag);
  }

  function handleResizeKeydown(event: KeyboardEvent, dir: 'left' | 'right'): void {
    if (collapsed || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
    event.preventDefault();
    const numericWidth = typeof width === 'number' ? width : parseInt(String(width), 10) || 220;
    const isRtl = typeof getComputedStyle === 'function' && getComputedStyle(event.currentTarget as HTMLElement).direction === 'rtl';
    const step = (event.shiftKey ? 24 : 8) * (event.key === 'ArrowRight' ? 1 : -1) * (dir === 'right' ? 1 : -1) * (isRtl ? -1 : 1);
    const next = Math.min(maxWidth, Math.max(minWidth, numericWidth + step));
    width = next;
    onWidthChange?.(next);
  }

  onDestroy(() => stopDrag());

  const resolvedWidth = $derived(
    collapsed
      ? typeof collapsedWidth === 'number' ? `${collapsedWidth}px` : collapsedWidth
      : typeof width === 'number' ? `${width}px` : width,
  );
  const collapseSymbol = $derived(reverseArrow ? (collapsed ? '«' : '»') : (collapsed ? '»' : '«'));
</script>

<aside
  data-svadmin-component="LayoutSider"
  data-collapsed={collapsed ? 'true' : 'false'}
  data-sider-theme={theme}
  data-breakpoint={breakpoint}
  style={`width:${resolvedWidth};min-width:${resolvedWidth};`}
  class={cn(
    'relative flex shrink-0 flex-col border-e border-border transition-all',
    theme === 'dark' ? 'svadmin-layout-sider--dark' : 'bg-sidebar text-sidebar-foreground',
    className
  )}
>
  <div class="min-h-0 flex-1 overflow-y-auto">{@render children?.()}</div>
  {#if collapsible}
    <button
      type="button"
      aria-label={i18n.t('common.toggleSidebar')}
      aria-expanded={!collapsed}
      class={cn(
        'flex h-9 w-full items-center justify-center border-t text-xs',
        theme === 'dark'
          ? 'border-sidebar-border text-sidebar-foreground hover:bg-sidebar-accent'
          : 'border-border text-muted-foreground hover:bg-accent',
      )}
      onclick={() => {
        collapsed = !collapsed;
        onCollapse?.(collapsed);
      }}
    >
      {#if trigger}
        {@render trigger({ collapsed })}
      {:else}
        {collapseSymbol}
      {/if}
    </button>
  {/if}
  {#if resizeDirections?.includes('left') && !collapsed}
    <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
    <div
      role="separator"
      tabindex="0"
      aria-orientation="vertical"
      aria-label={componentText(i18n, i18n.locale, 'sider.resizeLeft')}
      aria-valuemin={minWidth}
      aria-valuemax={maxWidth}
      aria-valuenow={typeof width === 'number' ? width : parseInt(String(width), 10) || 220}
      data-resize-direction="left"
      class="absolute inset-y-0 start-0 w-1 cursor-ew-resize hover:bg-primary/40 focus-visible:bg-primary focus-visible:outline-2 focus-visible:outline-ring"
      onpointerdown={(event) => startDrag(event, 'left')}
      onkeydown={(event) => handleResizeKeydown(event, 'left')}
    ></div>
  {/if}
  {#if resizeDirections?.includes('right') && !collapsed}
    <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
    <div
      role="separator"
      tabindex="0"
      aria-orientation="vertical"
      aria-label={componentText(i18n, i18n.locale, 'sider.resizeRight')}
      aria-valuemin={minWidth}
      aria-valuemax={maxWidth}
      aria-valuenow={typeof width === 'number' ? width : parseInt(String(width), 10) || 220}
      data-resize-direction="right"
      class="absolute inset-y-0 end-0 w-1 cursor-ew-resize hover:bg-primary/40 focus-visible:bg-primary focus-visible:outline-2 focus-visible:outline-ring"
      onpointerdown={(event) => startDrag(event, 'right')}
      onkeydown={(event) => handleResizeKeydown(event, 'right')}
    ></div>
  {/if}
</aside>

<style>
  .svadmin-layout-sider--dark {
    --sidebar: var(--svadmin-menu-dark-bg);
    --sidebar-foreground: var(--svadmin-menu-dark-fg);
    --sidebar-border: var(--svadmin-menu-dark-border);
    --sidebar-accent: var(--svadmin-menu-dark-hover);
    --sidebar-accent-foreground: var(--color-bg-white);
    --muted-foreground: var(--svadmin-menu-dark-muted);
    background: var(--svadmin-menu-dark-bg);
    color: var(--svadmin-menu-dark-fg);
    border-color: var(--svadmin-menu-dark-border);
  }
</style>
