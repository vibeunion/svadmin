<script module lang="ts">
  export interface TableDropdownMenuItem {
    readonly key: string;
    readonly name: string;
    readonly danger?: boolean | undefined;
    readonly disabled?: boolean | undefined;
    readonly copyable?: boolean | undefined;
    readonly copyText?: string | undefined;
    readonly divider?: boolean | undefined;
  }

  export interface TableDropdownProps {
    menus: readonly TableDropdownMenuItem[];
    triggerLabel?: string | undefined;
    ariaLabel?: string | undefined;
    disabled?: boolean | undefined;
    align?: 'start' | 'end' | undefined;
    class?: string | undefined;
    onSelect?: ((key: string, item: TableDropdownMenuItem) => void) | undefined;
    onCopy?: ((text: string, item: TableDropdownMenuItem) => void) | undefined;
  }
</script>

<script lang="ts">
  import { MoreHorizontal } from '@lucide/svelte';
  import { cn } from '../utils.js';

  let {
    menus = [],
    triggerLabel,
    ariaLabel = 'More actions',
    disabled = false,
    align = 'end',
    class: className = '',
    onSelect,
    onCopy,
  }: TableDropdownProps = $props();

  let open = $state(false);
  let rootEl = $state<HTMLDivElement | null>(null);
  let triggerEl = $state<HTMLButtonElement | null>(null);
  let menuEl = $state<HTMLDivElement | null>(null);
  const menuId = $props.id();

  function getEnabledMenuButtons(): HTMLButtonElement[] {
    if (!menuEl) return [];
    return [...menuEl.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)')];
  }

  function closeMenu(returnFocus = false): void {
    open = false;
    if (returnFocus) triggerEl?.focus();
  }

  function openMenu(focusTarget: 'first' | 'last' = 'first'): void {
    if (disabled || menus.length === 0) return;
    open = true;
    queueMicrotask(() => {
      const items = getEnabledMenuButtons();
      if (items.length === 0) return;
      (focusTarget === 'last' ? items[items.length - 1] : items[0])?.focus();
    });
  }

  function handleMenuKeydown(event: KeyboardEvent): void {
    const items = getEnabledMenuButtons();
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      closeMenu(true);
      return;
    }
    if (items.length === 0) return;
    const active = document.activeElement as HTMLButtonElement | null;
    const idx = active ? items.indexOf(active) : -1;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      items[(idx + 1 + items.length) % items.length]?.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      items[(idx - 1 + items.length) % items.length]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      items[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      items[items.length - 1]?.focus();
    }
  }

  function handleDocumentPointerDown(event: PointerEvent): void {
    if (!open || !rootEl) return;
    if (event.target instanceof Node && !rootEl.contains(event.target)) {
      closeMenu(false);
    }
  }

  async function selectItem(item: TableDropdownMenuItem): Promise<void> {
    if (item.disabled) return;
    if (item.copyable) {
      const textToCopy = item.copyText ?? item.name;
      try {
        await navigator.clipboard?.writeText(textToCopy);
      } catch {
        // Clipboard API may be unavailable in non-secure test contexts.
      }
      onCopy?.(textToCopy, item);
    }
    onSelect?.(item.key, item);
    closeMenu(true);
  }
</script>

<svelte:document onpointerdown={handleDocumentPointerDown} />

<div
  bind:this={rootEl}
  data-svadmin-component="TableDropdown"
  class={cn('relative inline-flex items-center', className)}
>
  <button
    bind:this={triggerEl}
    type="button"
    {disabled}
    aria-label={ariaLabel}
    aria-haspopup="menu"
    aria-expanded={open}
    aria-controls={open ? menuId : undefined}
    class={cn(
      'inline-flex h-7 items-center justify-center gap-1 rounded-[var(--radius-sm)] border border-transparent bg-transparent px-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
      !triggerLabel && 'w-7 px-0',
    )}
    onclick={() => (open ? closeMenu(false) : openMenu('first'))}
    onkeydown={(e) => {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openMenu('first');
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        openMenu('last');
      }
    }}
  >
    {#if triggerLabel}
      <span>{triggerLabel}</span>
    {/if}
    <MoreHorizontal class="size-4 shrink-0" aria-hidden="true" />
  </button>

  {#if open}
    <div
      bind:this={menuEl}
      id={menuId}
      role="menu"
      aria-label={ariaLabel}
      tabindex="-1"
      class={cn(
        'absolute top-full z-50 mt-1 min-w-36 rounded-[var(--radius-md)] border border-border bg-popover p-1 text-popover-foreground shadow-overlay',
        align === 'end' ? 'end-0' : 'start-0',
      )}
      onkeydown={handleMenuKeydown}
    >
      {#each menus as item, index (item.key)}
        {#if item.divider && index > 0}
          <div role="separator" class="my-1 border-t border-border"></div>
        {/if}
        <button
          type="button"
          role="menuitem"
          data-table-dropdown-item={item.key}
          disabled={item.disabled}
          class={cn(
            'flex w-full cursor-pointer items-center justify-between gap-2 rounded-[var(--radius-sm)] px-2.5 py-1.5 text-start text-xs transition-colors focus-visible:bg-accent focus-visible:text-accent-foreground focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50',
            item.danger
              ? 'text-destructive hover:bg-destructive/10 focus-visible:bg-destructive/10 focus-visible:text-destructive'
              : 'text-foreground hover:bg-muted',
          )}
          onclick={() => void selectItem(item)}
        >
          <span class="truncate">{item.name}</span>
          {#if item.copyable}
            <span class="font-mono text-[10px] text-muted-foreground">Copy</span>
          {/if}
        </button>
      {/each}
    </div>
  {/if}
</div>
