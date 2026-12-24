<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { cn } from '../../utils.js';
  interface Props extends Omit<HTMLAttributes<HTMLElement>, 'children' | 'class'> { class?: string; children?: Snippet; }
  let { class: className = '', children, ...rest }: Props = $props();
</script>
<header {...rest} class={cn('svadmin-ai-plan-part__header flex items-start justify-between gap-3 border-b border-border p-4', className)} data-slot="plan-header">{@render children?.()}</header>
