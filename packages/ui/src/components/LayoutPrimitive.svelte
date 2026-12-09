<script lang="ts">
  import type { Snippet } from 'svelte';
  import { cn } from '../utils.js';

  interface Props {
    hasSider?: boolean;
    class?: string;
    style?: string;
    children?: Snippet;
  }

  let {
    hasSider = false,
    class: className = '',
    style,
    children,
  }: Props = $props();
</script>

<section
  data-svadmin-component="LayoutPrimitive"
  data-has-sider={hasSider ? 'true' : undefined}
  {style}
  class={cn(
    'svadmin-layout-primitive flex min-h-0 min-w-0 flex-1',
    hasSider ? 'flex-row' : 'flex-col',
    className,
  )}
>
  {@render children?.()}
</section>

<style>
  .svadmin-layout-primitive:has(> :global([data-svadmin-component='LayoutSider'])) {
    flex-direction: row;
  }
</style>
