<script lang="ts">
  import type { Snippet } from 'svelte';
  import { cn } from '../utils.js';

  interface Props {
    span?: number;
    rowSpan?: number;
    offset?: number;
    suffix?: boolean;
    class?: string;
    children?: Snippet;
  }

  let { span = 1, rowSpan = 1, offset = 0, suffix = false, class: className = '', children }: Props = $props();
</script>

<div
  class={cn('svadmin-grid-item', className)}
  data-grid-suffix={suffix ? 'true' : undefined}
  style:grid-column={suffix ? `-1 / span ${Math.max(1, span)}` : offset > 0 ? `span ${Math.max(1, span + offset)}` : `span ${Math.max(1, span)}`}
  style:grid-row={`span ${Math.max(1, rowSpan)}`}
>
  {@render children?.()}
</div>

<style>
  .svadmin-grid-item {
    min-width: 0;
  }
</style>