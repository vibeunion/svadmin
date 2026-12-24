<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { cn } from '../../utils.js';

  type Props = Omit<HTMLAttributes<HTMLHeadingElement>, 'class' | 'children'> & { class?: string; children?: Snippet };
  let { class: className = '', children, ...rest }: Props = $props();
</script>

<h3 {...rest} class={cn('svadmin-ai-node__title min-w-0 m-0 overflow-hidden text-foreground text-sm font-semibold leading-[1.3] text-ellipsis whitespace-nowrap', className)} data-slot="node-title">
  {@render children?.()}
</h3>
