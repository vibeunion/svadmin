<script lang="ts">
  import { Panel as PanelPrimitive } from '@xyflow/svelte';
  import type { PanelProps } from '@xyflow/svelte';
  import type { Snippet } from 'svelte';
  import type { ClassValue } from 'svelte/elements';
  import { cn } from '../../utils.js';

  type Props = Omit<PanelProps, 'class'> & { class?: ClassValue; children?: Snippet };
  let { position = 'top-right', class: className, children, ...rest }: Props = $props();
</script>

<PanelPrimitive
  {position}
  class={cn(
    'svadmin-ai min-w-0 m-4 flex items-center gap-1 overflow-hidden rounded-lg border border-border bg-card p-1 text-card-foreground',
    className,
  )}
  data-slot="panel"
  {...rest}
>
  {@render children?.()}
</PanelPrimitive>
