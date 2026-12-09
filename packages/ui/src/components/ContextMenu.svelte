<script lang="ts">
  import { onMount, onDestroy, tick, type Snippet } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import PopupPortal from './ui/popup-portal.svelte';
  import { hasComponentConfig, isRtlDirection, useComponentConfig } from './component-config.js';
  import { componentText, resolveComponentLocale } from './component-messages.js';
  import { cn } from '../utils.js';

  export interface ContextMenuItem {
    key: string;
    label: string;
    icon?: string | Snippet;
    shortcut?: string;
    disabled?: boolean;
    danger?: boolean;
    divider?: boolean;
    children?: ContextMenuItem[];
    onclick?: (item: ContextMenuItem) => void;
  }

  export interface ContextMenuProps {
    items: ContextMenuItem[];
    disabled?: boolean;
    portal?: boolean;
    openDelay?: number;
    closeDelay?: number;
    class?: string;
    onselect?: (item: ContextMenuItem) => void;
    children?: Snippet;
  }

  let {
    items = [],
    disabled: disabledProp,
    portal = true,
    openDelay = 80,
    closeDelay = 120,
    class: className = '',
    onselect,
    children,
  }: ContextMenuProps = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const configActive = hasComponentConfig();
  const effectiveDisabled = $derived(disabledProp ?? config.componentDisabled);
  const effectiveLocale = $derived(
    resolveComponentLocale({
      configLocale: configActive ? config.locale : undefined,
      i18nLocale: i18n.locale,
    }),
  );
  const containerAriaLabel = $derived(
    componentText(i18n, effectiveLocale, 'contextMenu.containerAria', config.localeMessages),
  );

  let isOpen = $state(false);
  let menuX = $state(0);
  let menuY = $state(0);
  let activeSubmenuPath = $state<string[]>([]);
  let hoverOpenTimer: ReturnType<typeof setTimeout> | null = null;
  let hoverCloseTimer: ReturnType<typeof setTimeout> | null = null;

  let containerEl = $state<HTMLDivElement | null>(null);
  let menuEl = $state<HTMLDivElement | null>(null);

  function clearHoverTimers() {
    if (hoverOpenTimer) { clearTimeout(hoverOpenTimer); hoverOpenTimer = null; }
    if (hoverCloseTimer) { clearTimeout(hoverCloseTimer); hoverCloseTimer = null; }
  }

  function closeMenu() {
    clearHoverTimers();
    isOpen = false;
    activeSubmenuPath = [];
  }

  function setSubmenuAtDepth(depth: number, key: string | null) {
    const next = activeSubmenuPath.slice(0, depth);
    if (key) next[depth] = key;
    activeSubmenuPath = next;
  }

  function scheduleSubmenuOpen(depth: number, key: string) {
    if (hoverCloseTimer) { clearTimeout(hoverCloseTimer); hoverCloseTimer = null; }
    if (hoverOpenTimer) { clearTimeout(hoverOpenTimer); hoverOpenTimer = null; }
    if (activeSubmenuPath[depth] === key) return;
    if (openDelay <= 0) {
      setSubmenuAtDepth(depth, key);
      return;
    }
    hoverOpenTimer = setTimeout(() => {
      hoverOpenTimer = null;
      setSubmenuAtDepth(depth, key);
    }, openDelay);
  }

  function scheduleSubmenuClose(depth: number) {
    if (hoverOpenTimer) { clearTimeout(hoverOpenTimer); hoverOpenTimer = null; }
    if (hoverCloseTimer) { clearTimeout(hoverCloseTimer); hoverCloseTimer = null; }
    if (closeDelay <= 0) {
      setSubmenuAtDepth(depth, null);
      return;
    }
    hoverCloseTimer = setTimeout(() => {
      hoverCloseTimer = null;
      setSubmenuAtDepth(depth, null);
    }, closeDelay);
  }

  function handleContextMenu(e: MouseEvent) {
    if (effectiveDisabled || items.length === 0) return;
    e.preventDefault();
    e.stopPropagation();

    clearHoverTimers();
    activeSubmenuPath = [];
    const clientX = e.clientX;
    const clientY = e.clientY;

    const estimatedWidth = 190;
    const estimatedHeight = items.length * 36;
    const winW = typeof window !== 'undefined' ? window.innerWidth : 1024;
    const winH = typeof window !== 'undefined' ? window.innerHeight : 768;

    let posX = clientX;
    let posY = clientY;

    if (clientX + estimatedWidth > winW - 8) {
      posX = Math.max(8, clientX - estimatedWidth);
    }
    if (clientY + estimatedHeight > winH - 8) {
      posY = Math.max(8, clientY - estimatedHeight);
    }

    menuX = posX;
    menuY = posY;
    isOpen = true;
    void tick().then(() => {
      const first = menuEl?.querySelector<HTMLElement>('[role="menuitem"]:not([disabled])');
      first?.focus();
    });
  }

  function handleItemClick(item: ContextMenuItem, depth: number, e: MouseEvent) {
    if (item.disabled || item.divider) return;
    if (item.children && item.children.length > 0) {
      e.stopPropagation();
      const isCurrentlyOpen = activeSubmenuPath[depth] === item.key;
      setSubmenuAtDepth(depth, isCurrentlyOpen ? null : item.key);
      return;
    }

    e.stopPropagation();
    item.onclick?.(item);
    onselect?.(item);
    closeMenu();
  }

  function getDirectMenuButtons(menuNode: HTMLElement | null): HTMLButtonElement[] {
    if (!menuNode) return [];
    return Array.from(menuNode.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not([disabled])'))
      .filter((btn) => btn.closest('[role="menu"]') === menuNode);
  }

  function handleMenuKeydown(e: KeyboardEvent, depth: number, parentSubTrigger?: HTMLElement | null) {
    const currentMenu = e.currentTarget as HTMLElement;
    const buttons = getDirectMenuButtons(currentMenu);
    const active = document.activeElement as HTMLButtonElement | null;
    const idx = active ? buttons.indexOf(active) : -1;
    const rtl = isRtlDirection(currentMenu, config.direction);
    const openSubKey = rtl ? 'ArrowLeft' : 'ArrowRight';
    const closeSubKey = rtl ? 'ArrowRight' : 'ArrowLeft';

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      e.stopPropagation();
      if (buttons.length > 0) buttons[(idx + 1) % buttons.length]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      e.stopPropagation();
      if (buttons.length > 0) buttons[(idx - 1 + buttons.length) % buttons.length]?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      e.stopPropagation();
      buttons[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      e.stopPropagation();
      buttons[buttons.length - 1]?.focus();
    } else if (e.key === openSubKey && active?.dataset['contextMenuHasChildren'] === 'true') {
      e.preventDefault();
      e.stopPropagation();
      const key = active.dataset['contextMenuKey'];
      if (key) {
        setSubmenuAtDepth(depth, key);
        void tick().then(() => {
          const subMenu = active.closest('[role="none"]')?.querySelector<HTMLElement>(`:scope > [role="menu"]`);
          getDirectMenuButtons(subMenu ?? null)[0]?.focus();
        });
      }
    } else if (e.key === closeSubKey && depth > 0) {
      e.preventDefault();
      e.stopPropagation();
      setSubmenuAtDepth(depth - 1, null);
      const triggerEl = parentSubTrigger ?? currentMenu.parentElement?.querySelector<HTMLElement>(':scope > [role="menuitem"]');
      triggerEl?.focus();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeMenu();
    }
  }

  function handleGlobalClick(e: MouseEvent) {
    if (!isOpen) return;
    if (menuEl && !menuEl.contains(e.target as Node)) {
      closeMenu();
    }
  }

  function handleGlobalKeyDown(e: KeyboardEvent) {
    if (!isOpen) return;
    if (e.key === 'Escape') {
      closeMenu();
    }
  }

  function handleGlobalScroll() {
    if (isOpen) {
      closeMenu();
    }
  }

  onMount(() => {
    if (typeof window !== 'undefined') {
      window.addEventListener('click', handleGlobalClick);
      window.addEventListener('keydown', handleGlobalKeyDown);
      window.addEventListener('scroll', handleGlobalScroll, true);
    }
  });

  onDestroy(() => {
    clearHoverTimers();
    if (typeof window !== 'undefined') {
      window.removeEventListener('click', handleGlobalClick);
      window.removeEventListener('keydown', handleGlobalKeyDown);
      window.removeEventListener('scroll', handleGlobalScroll, true);
    }
  });
</script>

{#snippet renderMenuItems(list: ContextMenuItem[], depth: number)}
  {#each list as item (item.key)}
    {#if item.divider}
      <div class="-mx-1 my-1 h-px bg-border" role="separator"></div>
    {:else}
      {@const hasChildren = Boolean(item.children && item.children.length > 0)}
      <div
        class="relative"
        role="none"
        onmouseenter={() => {
          if (hasChildren) scheduleSubmenuOpen(depth, item.key);
          else if (activeSubmenuPath[depth]) scheduleSubmenuClose(depth);
        }}
        onmouseleave={() => {
          if (hasChildren && activeSubmenuPath[depth] === item.key) scheduleSubmenuClose(depth);
        }}
      >
        <button
          type="button"
          role="menuitem"
          data-context-menu-key={item.key}
          data-context-menu-has-children={hasChildren ? 'true' : undefined}
          disabled={item.disabled}
          aria-disabled={item.disabled}
          aria-haspopup={hasChildren ? 'menu' : undefined}
          aria-expanded={hasChildren ? activeSubmenuPath[depth] === item.key : undefined}
          class={cn(
            'flex w-full cursor-default select-none items-center rounded-sm px-2.5 py-1.5 text-sm outline-none transition-colors text-start',
            item.disabled
              ? 'svadmin-context-menu-item--disabled pointer-events-none'
              : item.danger
                ? 'text-destructive hover:bg-destructive/10 focus:bg-destructive/10'
                : 'hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground'
          )}
          onclick={(e) => handleItemClick(item, depth, e)}
        >
          {#if item.icon}
            <span class="me-2 inline-flex h-4 w-4 shrink-0 items-center justify-center">
              {#if typeof item.icon === 'string'}
                <span class="text-xs">{item.icon}</span>
              {:else}
                {@render item.icon()}
              {/if}
            </span>
          {/if}

          <span class="flex-1 truncate">{item.label}</span>

          {#if item.shortcut}
            <span class="ms-auto ps-3 font-mono text-xs text-muted-foreground">
              {item.shortcut}
            </span>
          {/if}

          {#if hasChildren}
            <svg
              class="ms-auto h-3.5 w-3.5 shrink-0 text-muted-foreground rtl:rotate-180"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="m9 18 6-6-6-6" />
            </svg>
          {/if}
        </button>

        {#if hasChildren && item.children && activeSubmenuPath[depth] === item.key}
          <div
            class="absolute start-full top-0 ms-1 min-w-[160px] rounded-md border border-border bg-popover p-1 text-popover-foreground shadow-md outline-none animate-in fade-in-80 zoom-in-95"
            role="menu"
            tabindex="-1"
            onkeydown={(e) => handleMenuKeydown(e, depth + 1)}
          >
            {@render renderMenuItems(item.children, depth + 1)}
          </div>
        {/if}
      </div>
    {/if}
  {/each}
{/snippet}

<!-- Outer wrapper capturing right-click context menu -->
<div
  bind:this={containerEl}
  oncontextmenu={handleContextMenu}
  class={cn('contents', className)}
  data-svadmin-component="ContextMenu"
  role="region"
  aria-label={containerAriaLabel}
>
  {@render children?.()}
</div>

{#snippet contextMenuPopup()}
  <div
    bind:this={menuEl}
    class="fixed z-50 min-w-[180px] rounded-md border border-border bg-popover p-1 text-popover-foreground shadow-md outline-none animate-in fade-in-80 zoom-in-95"
    style:left="{menuX}px"
    style:top="{menuY}px"
    style:z-index={configActive ? (Number.isFinite(config.zIndex) ? config.zIndex + 50 : 1050) : 'var(--svadmin-z-index-popup, 1050)'}
    data-svadmin-context-menu-popup="true"
    role="menu"
    tabindex="-1"
    onkeydown={(e) => handleMenuKeydown(e, 0)}
  >
    {@render renderMenuItems(items, 0)}
  </div>
{/snippet}

{#if isOpen}
  {#if portal}
    <PopupPortal anchor={containerEl}>
      {@render contextMenuPopup()}
    </PopupPortal>
  {:else}
    {@render contextMenuPopup()}
  {/if}
{/if}
