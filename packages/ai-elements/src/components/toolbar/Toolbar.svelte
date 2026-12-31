<script lang="ts">
  import { NodeToolbar, Position } from '@xyflow/svelte';
  import type { NodeToolbarProps } from '@xyflow/svelte';
  import type { Snippet } from 'svelte';
  import type { ClassValue } from 'svelte/elements';
  import { cn } from '../../utils.js';

  type Props = Omit<NodeToolbarProps, 'class'> & { class?: ClassValue; children?: Snippet };
  let { position = Position.Bottom, class: className, children, ...rest }: Props = $props();
</script>

<NodeToolbar
  {position}
  class={cn(
    'svadmin-ai min-w-0 flex items-center gap-1 rounded-md border border-border bg-background p-1.5 text-foreground',
    className,
  )}
  data-slot="toolbar"
  {...rest}
>
  {@render children?.()}
</NodeToolbar>
