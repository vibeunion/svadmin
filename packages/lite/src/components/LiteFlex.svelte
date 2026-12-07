<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    direction?: 'row' | 'column';
    align?: 'start' | 'center' | 'end' | 'stretch';
    justify?: 'start' | 'center' | 'end' | 'between' | 'around';
    gap?: number;
    children?: Snippet;
    class?: string;
  }

  let {
    direction = 'row',
    align = 'stretch',
    justify = 'start',
    gap = 0,
    children,
    class: className = '',
  }: Props = $props();

  const alignItems = $derived(align === 'center' ? 'center' : align === 'end' ? 'flex-end' : align === 'stretch' ? 'stretch' : 'flex-start');
  const justifyContent = $derived(
    justify === 'center' ? 'center' : justify === 'end' ? 'flex-end' : justify === 'between' ? 'space-between' : justify === 'around' ? 'space-around' : 'flex-start',
  );
</script>

<div
  class={className}
  data-kind="flex"
  style:display="flex"
  style:flex-direction={direction}
  style:align-items={alignItems}
  style:justify-content={justifyContent}
  style:margin-right={gap > 0 && direction === 'row' ? `${-gap}px` : undefined}
>
  {#if children}{@render children()}{/if}
</div>