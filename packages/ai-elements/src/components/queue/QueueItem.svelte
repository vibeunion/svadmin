<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLLiAttributes } from 'svelte/elements';
  import { cn } from '../../utils.js';
  interface Props extends Omit<HTMLLiAttributes, 'children' | 'class'> { class?: string; children?: Snippet; }
  let { class: className = '', children, ...rest }: Props = $props();
</script>
<li {...rest} class={cn('svadmin-ai-queue-part__item flex min-w-0 flex-col gap-1 rounded-lg py-[.45rem] px-[.6rem] text-[length:.82rem] hover:bg-muted', className)} data-slot="queue-item">{@render children?.()}</li>
