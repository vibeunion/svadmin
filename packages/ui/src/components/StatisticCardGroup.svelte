<script lang="ts">
  import type { Snippet } from 'svelte';
  import { cn } from '../utils.js';

  export interface StatisticCardGroupProps {
    title?: string | undefined;
    direction?: 'row' | 'column';
    bordered?: boolean;
    divided?: boolean;
    extra?: Snippet;
    children?: Snippet;
    class?: string;
  }

  let {
    title,
    direction = 'row',
    bordered = true,
    divided = true,
    extra,
    children,
    class: className = '',
  }: StatisticCardGroupProps = $props();
</script>

<section
  class={cn(
    'svadmin-statistic-card-group rounded-lg bg-card text-card-foreground',
    bordered && 'border border-border',
    divided && 'svadmin-statistic-card-group--divided',
    direction === 'column' ? 'svadmin-statistic-card-group--column' : 'svadmin-statistic-card-group--row',
    className,
  )}
  data-svadmin-component="StatisticCardGroup"
  data-slot="statistic-card-group"
  data-direction={direction}
  data-divided={divided ? 'true' : undefined}
>
  {#if title || extra}
    <header class="flex items-center justify-between gap-2 border-b border-border/60 px-4 py-3">
      {#if title}
        <h3 class="text-sm font-semibold text-foreground">{title}</h3>
      {/if}
      {#if extra}
        <div class="ms-auto flex items-center gap-2">{@render extra()}</div>
      {/if}
    </header>
  {/if}
  <div
    class={cn(
      'svadmin-statistic-card-group__body grid',
      direction === 'column'
        ? cn('grid-cols-1', divided && 'divide-y divide-border')
        : cn(
            'grid-cols-1 md:auto-cols-fr md:grid-flow-col',
            divided && 'divide-y divide-border md:divide-x md:divide-y-0',
          ),
    )}
  >
    {#if children}
      {@render children()}
    {/if}
  </div>
</section>
