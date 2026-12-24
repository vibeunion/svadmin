<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { cn } from '../../utils.js';

  type Props = Omit<HTMLAttributes<HTMLSpanElement>, 'class' | 'children'> & { class?: string; children?: Snippet };
  let { class: className = '', children, ...rest }: Props = $props();
</script>

<span {...rest} class={cn('svadmin-ai-snippet-text ps-2 text-muted-foreground [font-family:inherit] text-sm font-normal', className)} data-slot="snippet-text">
  {@render children?.()}
</span>
