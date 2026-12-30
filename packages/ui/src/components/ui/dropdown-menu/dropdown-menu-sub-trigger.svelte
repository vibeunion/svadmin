<script lang="ts">
  import { getContext, type Snippet } from 'svelte';
  import { ChevronRight } from '@lucide/svelte';
  import { cn } from '../../../utils.js';

  let {
    disabled = false,
    class: className = '',
    children,
  }: {
    disabled?: boolean;
    class?: string;
    children?: Snippet;
  } = $props();

  const sub = getContext<{
    open: boolean;
    setOpen: (next: boolean) => void;
    getSubElement?: () => HTMLElement | null;
    getSubContent?: () => HTMLElement | null;
  } | undefined>('svadmin-dropdown-sub');

  function focusFirstChild() {
    const subWrap = sub?.getSubElement?.();
    queueMicrotask(() => {
      const subMenu = sub?.getSubContent?.() ?? subWrap?.querySelector<HTMLElement>('[data-slot="dropdown-menu-sub-content"]');
      const firstItem = subMenu?.querySelector<HTMLElement>(
        '[role="menuitem"]:not([disabled]), [role="menuitemcheckbox"]:not([disabled]), [data-slot="dropdown-menu-item"]:not([disabled]), [data-slot="dropdown-menu-sub-trigger"]:not([disabled])',
      );
      firstItem?.focus();
    });
  }
</script>

<button
  type="button"
  role="menuitem"
  {disabled}
  aria-haspopup="menu"
  aria-expanded={sub?.open ?? false}
  data-slot="dropdown-menu-sub-trigger"
  class={cn('[.layout-clean-flat_&]:hover:bg-[var(--svadmin-dropdown-item-hover-bg,var(--svadmin-select-option-hover-bg,var(--muted)))] [.layout-clean-flat_&]:focus:bg-[var(--svadmin-dropdown-item-hover-bg,var(--svadmin-select-option-hover-bg,var(--muted)))] svadmin-dropdown-item relative flex min-h-9 w-full cursor-pointer select-none items-center justify-between gap-2 rounded-none border-0 bg-transparent px-3 text-start text-[length:var(--svadmin-text-body)] leading-9 text-foreground outline-none transition-colors duration-100 hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground focus:bg-[var(--svadmin-fill-2,var(--muted))] focus:text-foreground [.layout-clean-flat[data-theme=default]_&]:hover:bg-muted [.layout-clean-flat[data-theme=default]_&]:hover:text-foreground [.layout-clean-flat[data-theme=default]_&]:focus:bg-muted [.layout-clean-flat[data-theme=default]_&]:focus:text-foreground disabled:pointer-events-none disabled:text-[var(--svadmin-text-4)] disabled:opacity-100 data-[inset=true]:ps-8 data-[selected=true]:bg-transparent data-[selected=true]:font-medium data-[selected=true]:text-foreground [&_svg]:size-4 [&_svg]:shrink-0 [&_svg.lucide]:stroke-[length:var(--svadmin-icon-stroke-width,1.6)]', className)}
  onclick={(e: MouseEvent) => {
    e.stopPropagation();
    if (disabled) return;
    const next = !(sub?.open ?? false);
    sub?.setOpen(next);
    if (next && e.detail === 0) focusFirstChild();
  }}
  onkeydown={(e: KeyboardEvent) => {
    if (disabled) return;
    const isRtl = typeof getComputedStyle === 'function' && getComputedStyle(e.currentTarget as HTMLElement).direction === 'rtl';
    const openKey = isRtl ? 'ArrowLeft' : 'ArrowRight';
    if (e.key === openKey) {
      e.preventDefault();
      e.stopPropagation();
      sub?.setOpen(true);
      focusFirstChild();
    }
  }}
>
  <span class="flex min-w-0 flex-1 items-center gap-2">{@render children?.()}</span>
  <ChevronRight class="h-3.5 w-3.5 text-muted-foreground rtl:rotate-180" aria-hidden="true" />
</button>
