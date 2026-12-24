<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { cn } from '../../utils.js';

  type Props = Omit<HTMLAttributes<HTMLElement>, 'class' | 'children'> & { class?: string; children?: Snippet };
  let { class: className = '', children, ...rest }: Props = $props();
</script>

<footer {...rest} class={cn('svadmin-ai-node__footer flex min-w-0 items-center gap-2 p-3 border-t border-border rounded-[0_0_min(var(--radius,_0.5rem),_0.5rem)_min(var(--radius,_0.5rem),_0.5rem)] bg-secondary', className)} data-slot="node-footer">
  {@render children?.()}
</footer>
