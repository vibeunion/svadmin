<script lang="ts">
  import type { Snippet } from 'svelte';
  import { cn } from '../utils.js';

  export interface ListItemProps {
    actions?: Snippet;
    extra?: Snippet;
    actionLayout?: 'horizontal' | 'vertical';
    hoverable?: boolean;
    selected?: boolean;
    density?: 'compact' | 'default' | 'loose';
    disabled?: boolean;
    class?: string;
    children?: Snippet;
  }

  let {
    actions,
    extra,
    actionLayout = 'horizontal',
    hoverable = false,
    selected = false,
    density = 'default',
    disabled = false,
    class: className = '',
    children,
  }: ListItemProps = $props();

  const densityClass = $derived(
    density === 'compact'
      ? 'px-3 py-2'
      : density === 'loose'
        ? 'px-5 py-4'
        : 'px-4 py-3',
  );
</script>

<li
  class={cn(
    'svadmin-list-item flex list-none items-start justify-between gap-4 border-b border-border transition-colors last:border-b-0',
    densityClass,
    actionLayout === 'vertical' && 'svadmin-list-item--vertical flex-col',
    hoverable && !disabled && 'hover:bg-[var(--svadmin-fill-1,var(--muted))]/50',
    selected && 'bg-primary/8',
    disabled && 'svadmin-list-item--disabled pointer-events-none opacity-55',
    className,
  )}
  data-svadmin-component="ListItem"
  data-action-layout={actionLayout}
  data-density={density}
  data-hoverable={hoverable ? 'true' : undefined}
  data-selected={selected ? 'true' : undefined}
  data-disabled={disabled ? 'true' : undefined}
>
  <div class="svadmin-list-item__main flex min-w-0 flex-1 items-center justify-between gap-4">
    <div class="svadmin-list-item__body min-w-0 flex-1">
      {@render children?.()}
    </div>
    {#if actions && actionLayout === 'horizontal'}
      <div class="svadmin-list-item__actions inline-flex shrink-0 items-center gap-2">
        {@render actions()}
      </div>
    {/if}
  </div>
  {#if actions && actionLayout === 'vertical'}
    <div class="svadmin-list-item__actions svadmin-list-item__actions--vertical mt-2 inline-flex shrink-0 items-center gap-2">
      {@render actions()}
    </div>
  {/if}
  {#if extra}
    <div class="svadmin-list-item__extra shrink-0">
      {@render extra()}
    </div>
  {/if}
</li>
