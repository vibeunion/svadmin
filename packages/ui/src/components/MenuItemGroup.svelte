<script lang="ts">
  import { getContext, type Snippet } from 'svelte';
  import { cn } from '../utils.js';
  import { MENU_CONTEXT_KEY, MENU_DEPTH_KEY, type MenuContextValue } from './Menu.svelte';

  interface Props {
    title?: string | Snippet | undefined;
    label?: string | undefined;
    class?: string | undefined;
    children?: Snippet | undefined;
  }

  let {
    title,
    label,
    class: className = '',
    children,
  }: Props = $props();

  const menuCtx = getContext<MenuContextValue | undefined>(MENU_CONTEXT_KEY);
  const depth = getContext<number | undefined>(MENU_DEPTH_KEY) ?? 0;
  const collapsed = $derived(menuCtx?.collapsed ?? false);
  const resolvedLabel = $derived(typeof title === 'string' ? title : (label ?? ''));
</script>

<li
  class={cn('svadmin-menu__group py-1', className)}
  data-slot="menu-item-group"
  role="group"
  aria-label={resolvedLabel || undefined}
>
  {#if !collapsed && (title || label)}
    <div class="px-3 py-1 text-xs font-medium text-muted-foreground">
      {#if typeof title === 'function'}{@render title()}{:else}{resolvedLabel}{/if}
    </div>
  {/if}
  <ul class="svadmin-menu__list" data-depth={depth}>
    {@render children?.()}
  </ul>
</li>
