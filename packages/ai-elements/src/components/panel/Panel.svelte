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
  class={cn('svadmin-ai svadmin-ai-panel', className)}
  data-slot="panel"
  {...rest}
>
  {@render children?.()}
</PanelPrimitive>
