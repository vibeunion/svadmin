<script lang="ts">
  import { getContext, type Snippet } from 'svelte';
  import { cn } from '../../../utils.js';

  let {
    portal = false,
    class: className = '',
    children,
  }: {
    portal?: boolean;
    class?: string;
    children?: Snippet;
  } = $props();

  const sub = getContext<{ open: boolean; setOpen: (next: boolean) => void; getSubElement?: () => HTMLElement | null } | undefined>('svadmin-dropdown-sub');
  const setRootOpen = getContext<((next: boolean) => void) | undefined>('svadmin-dropdown-set-open');
  let subMenuEl = $state<HTMLDivElement | null>(null);
  let flipLeft = $state(false);

  function getDirectItems(container: HTMLElement): HTMLElement[] {
    return Array.from(
      container.querySelectorAll<HTMLElement>(
        '[role="menuitem"]:not([disabled]), [role="menuitemcheckbox"]:not([disabled]), [data-slot="dropdown-menu-item"]:not([disabled]), [data-slot="dropdown-menu-sub-trigger"]:not([disabled])',
      ),
    ).filter((el) => el.closest('[role="menu"]') === container);
  }

  function handleKeydown(e: KeyboardEvent) {
    if (!subMenuEl) return;
    const items = getDirectItems(subMenuEl);
    const active = document.activeElement as HTMLElement | null;
    const idx = active ? items.indexOf(active) : -1;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      e.stopPropagation();
      if (items.length > 0) items[(idx + 1) % items.length]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      e.stopPropagation();
      if (items.length > 0) items[(idx - 1 + items.length) % items.length]?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      e.stopPropagation();
      items[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      e.stopPropagation();
      items[items.length - 1]?.focus();
    } else if (e.key === 'ArrowRight' && active?.dataset['slot'] === 'dropdown-menu-sub-trigger') {
      e.preventDefault();
      e.stopPropagation();
      active.click();
      const nestedWrap = active.closest('[data-slot="dropdown-menu-sub"]');
      queueMicrotask(() => {
        const nested = nestedWrap?.querySelector<HTMLElement>('[data-slot="dropdown-menu-sub-content"]');
        if (nested) getDirectItems(nested)[0]?.focus();
      });
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      e.stopPropagation();
      sub?.setOpen(false);
      sub?.getSubElement?.()?.querySelector<HTMLElement>(':scope > [data-slot="dropdown-menu-sub-trigger"]')?.focus();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      sub?.setOpen(false);
      setRootOpen?.(false);
    }
  }

  function positionSubLayer(node: HTMLElement) {
    if (typeof window === 'undefined') return;
    const parentSub = sub?.getSubElement?.();
    if (portal && typeof document !== 'undefined' && parentSub) {
      document.body.appendChild(node);
      const rect = parentSub.getBoundingClientRect();
      const width = node.offsetWidth || 160;
      const height = node.offsetHeight || 120;
      const left = rect.right + 4 + width > window.innerWidth - 8
        ? Math.max(8, rect.left - width - 4)
        : rect.right + 4;
      const top = Math.min(rect.top, Math.max(8, window.innerHeight - height - 8));
      node.style.position = 'fixed';
      node.style.left = `${Math.round(left)}px`;
      node.style.top = `${Math.round(top)}px`;
      node.style.margin = '0';
      return {
        destroy() {
          node.remove();
        },
      };
    }
    const rect = node.getBoundingClientRect();
    flipLeft = rect.right > window.innerWidth - 8;
  }
</script>

{#if sub?.open}
  <div
    bind:this={subMenuEl}
    use:positionSubLayer
    role="menu"
    tabindex="-1"
    data-slot="dropdown-menu-sub-content"
    class={cn(
      'absolute top-0 z-50 min-w-40 rounded-md border border-border bg-popover p-1 text-popover-foreground shadow-md',
      !portal && (flipLeft ? 'end-full me-1' : 'start-full ms-1'),
      className,
    )}
    onkeydown={handleKeydown}
  >
    {@render children?.()}
  </div>
{/if}
