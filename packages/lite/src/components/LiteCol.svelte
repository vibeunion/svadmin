<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    span?: number;
    offset?: number;
    children?: Snippet;
    class?: string;
  }

  let { span = 12, offset = 0, children, class: className = '' }: Props = $props();
</script>

<div
  class={className}
  data-kind="col"
  data-span={span}
  style:flex={`0 0 ${(Math.min(24, Math.max(0, span)) / 24) * 100}%`}
  style:max-width={`${(Math.min(24, Math.max(0, span)) / 24) * 100}%`}
  style:margin-left={offset > 0 ? `${(Math.min(24, offset) / 24) * 100}%` : undefined}
>
  {#if children}{@render children()}{/if}
</div>