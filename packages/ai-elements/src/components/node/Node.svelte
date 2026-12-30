<script lang="ts">
  import { Handle, Position } from '@xyflow/svelte';
  import type { Snippet } from 'svelte';
  import type { ClassValue, HTMLAttributes } from 'svelte/elements';
  import { cn } from '../../utils.js';

  export interface NodeHandles {
    target?: boolean;
    source?: boolean;
  }

  export type NodeComponentProps = Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'children'> & {
    handles?: NodeHandles;
    class?: ClassValue;
    children?: Snippet;
    data?: Record<string, unknown>;
    id?: string;
    type?: string;
  };

  let {
    handles = {},
    class: className,
    children,
    ...rest
  }: NodeComponentProps = $props();
</script>

<div
  {...rest}
  class={cn(
    'svadmin-ai min-w-0 svadmin-ai-node relative grid h-auto w-[min(20rem,100%)] min-w-48 gap-0 overflow-visible rounded-lg border border-border bg-card text-card-foreground shadow-2xs [&_.svelte-flow__handle]:!size-2.5 [&_.svelte-flow__handle]:!border-2 [&_.svelte-flow__handle]:!border-background [&_.svelte-flow__handle]:!bg-primary',
    className,
  )}
  data-slot="node"
>
  {#if handles.target}
    <Handle type="target" position={Position.Left} />
  {/if}
  {#if handles.source}
    <Handle type="source" position={Position.Right} />
  {/if}
  {@render children?.()}
</div>
