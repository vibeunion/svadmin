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

  const sub = getContext<{ open: boolean; setOpen: (next: boolean) => void; getSubElement?: () => HTMLElement | null } | undefined>('svadmin-dropdown-sub');
</script>

<button
  type="button"
  role="menuitem"
  {disabled}
  aria-haspopup="menu"
  aria-expanded={sub?.open ?? false}
  data-slot="dropdown-menu-sub-trigger"
  class={cn('svadmin-dropdown-item flex w-full items-center justify-between gap-2', className)}
  onclick={(e: MouseEvent) => {
    e.stopPropagation();
    if (!disabled) sub?.setOpen(!sub.open);
  }}
>
  <span class="flex min-w-0 flex-1 items-center gap-2">{@render children?.()}</span>
  <ChevronRight class="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
</button>
