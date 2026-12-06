<script lang="ts">
  import type { Snippet } from 'svelte';
  import { cn } from '../utils.js';

  export interface ProCardGroupProps {
    title?: string | Snippet;
    extra?: Snippet;
    gutter?: number | [number, number];
    direction?: 'row' | 'column';
    split?: 'vertical' | 'horizontal';
    ghost?: boolean;
    bordered?: boolean;
    class?: string;
    children?: Snippet;
  }

  let {
    title,
    extra,
    gutter = 16,
    direction = 'row',
    split,
    ghost = false,
    bordered = true,
    class: className = '',
    children,
  }: ProCardGroupProps = $props();

  const gapStyle = $derived.by(() => {
    const [gx, gy] = Array.isArray(gutter) ? gutter : [gutter, gutter];
    return `gap: ${gy}px ${gx}px;`;
  });
</script>

<section
  data-svadmin-component="ProCardGroup"
  data-direction={direction}
  data-ghost={ghost}
  class={cn(
    'flex flex-col',
    !ghost && 'rounded-[4px] bg-card text-card-foreground',
    !ghost && bordered && 'border border-border shadow-xs',
    className
  )}
>
  {#if title || extra}
    <header class="flex items-center justify-between gap-3 border-b border-border/60 px-4 py-3">
      <div class="text-sm font-semibold text-foreground min-w-0">
        {#if typeof title === 'function'}
          {@render title()}
        {:else if title}
          {title}
        {/if}
      </div>
      {#if extra}
        <div class="flex items-center gap-2 text-xs text-muted-foreground">
          {@render extra()}
        </div>
      {/if}
    </header>
  {/if}
  <div
    class={cn(
      !ghost && 'p-4',
      direction === 'column' ? 'flex flex-col' : 'grid grid-cols-1 md:grid-cols-24',
      split === 'vertical' && 'divide-x divide-border',
      split === 'horizontal' && 'divide-y divide-border'
    )}
    style={gapStyle}
  >
    {#if children}
      {@render children()}
    {/if}
  </div>
</section>
