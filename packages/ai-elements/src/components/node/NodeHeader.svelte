<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { cn } from '../../utils.js';

  type Props = Omit<HTMLAttributes<HTMLElement>, 'class' | 'children'> & { class?: string; children?: Snippet };
  let { class: className = '', children, ...rest }: Props = $props();
</script>

<header {...rest} class={cn('svadmin-ai-node__header grid gap-0.5 min-w-0 p-3 border-b border-border rounded-[min(var(--radius,_0.5rem),_0.5rem)_min(var(--radius,_0.5rem),_0.5rem)_0_0] bg-secondary', className)} data-slot="node-header">
  {@render children?.()}
</header>
