<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { cn } from '../../utils.js';
  interface Props extends Omit<HTMLAttributes<HTMLUListElement>, 'children' | 'class'> { class?: string; children?: Snippet; }
  let { class: className = '', children, ...rest }: Props = $props();
</script>
<ul {...rest} class={cn('svadmin-ai-queue-part__list grid max-h-[18rem] overflow-auto gap-[.2rem] m-0 p-1 list-none', className)} data-slot="queue-list">{@render children?.()}</ul>
