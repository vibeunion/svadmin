<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    gutter?: number;
    align?: 'top' | 'middle' | 'bottom';
    justify?: 'start' | 'end' | 'center' | 'space-between' | 'space-around';
    children?: Snippet;
    class?: string;
  }

  let {
    gutter = 0,
    align = 'top',
    justify = 'start',
    children,
    class: className = '',
  }: Props = $props();

  const alignItems = $derived(align === 'middle' ? 'center' : align === 'bottom' ? 'flex-end' : 'flex-start');
  const justifyContent = $derived(
    justify === 'end' ? 'flex-end'
      : justify === 'center' ? 'center'
      : justify === 'space-between' ? 'space-between'
      : justify === 'space-around' ? 'space-around'
      : 'flex-start',
  );
</script>

<div
  class={className}
  data-kind="row"
  style:display="flex"
  style:flex-wrap="wrap"
  style:align-items={alignItems}
  style:justify-content={justifyContent}
  style:margin-left={gutter > 0 ? `${-gutter / 2}px` : undefined}
  style:margin-right={gutter > 0 ? `${-gutter / 2}px` : undefined}
>
  {#if children}{@render children()}{/if}
</div>