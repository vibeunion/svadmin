<script lang="ts">
  import type { Snippet } from 'svelte';
  import { untrack } from 'svelte';
  import { ChevronDown } from '@lucide/svelte';
  import { cn } from '../utils.js';
  import { gridRowStyle, type ProFormColProps, type ProFormRowProps } from './auto-form-pro-utils.js';

  interface Props {
    title?: string | undefined;
    subTitle?: string | undefined;
    grid?: boolean | undefined;
    rowProps?: ProFormRowProps | undefined;
    colProps?: ProFormColProps | undefined;
    collapsible?: boolean | undefined;
    defaultCollapsed?: boolean | undefined;
    extra?: Snippet | undefined;
    children?: Snippet | undefined;
    class?: string | undefined;
  }

  let {
    title,
    subTitle,
    grid = false,
    rowProps,
    colProps,
    collapsible = false,
    defaultCollapsed = false,
    extra,
    children,
    class: className = '',
  }: Props = $props();

  let collapsed = $state(untrack(() => defaultCollapsed));
  const rowStyle = $derived(gridRowStyle(rowProps));
  const defaultSpan = $derived(colProps?.span);
</script>

<fieldset
  class={cn('svadmin-pro-form-group rounded-md border border-border/60 bg-card p-4', className)}
  data-svadmin-component="ProFormGroup"
  data-grid={grid ? 'true' : undefined}
  data-collapsed={collapsed ? 'true' : undefined}
  data-col-span={defaultSpan}
>
  {#if title || extra || collapsible}
    <div class="mb-3 flex items-center justify-between gap-2 border-b border-border/40 pb-2">
      <div class="flex min-w-0 items-center gap-2">
        {#if collapsible}
          <button
            type="button"
            class="inline-flex h-5 w-5 items-center justify-center rounded text-muted-foreground hover:bg-muted"
            aria-expanded={!collapsed}
            aria-label={title ?? 'Toggle group'}
            onclick={() => { collapsed = !collapsed; }}
          >
            <ChevronDown class={cn('h-3.5 w-3.5 transition-transform', collapsed && '-rotate-90')} />
          </button>
        {/if}
        {#if title}
          <legend class="text-sm font-medium text-foreground">{title}</legend>
        {/if}
        {#if subTitle}
          <span class="text-xs text-muted-foreground">{subTitle}</span>
        {/if}
      </div>
      {#if extra}
        <div class="flex items-center gap-2">{@render extra()}</div>
      {/if}
    </div>
  {/if}
  {#if !collapsed}
    <div
      class={cn(grid ? 'grid grid-cols-24 gap-4' : 'grid grid-cols-1 gap-4')}
      style={rowStyle}
    >
      {@render children?.()}
    </div>
  {/if}
</fieldset>
