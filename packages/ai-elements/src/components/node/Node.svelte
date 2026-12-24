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
  class={cn('svadmin-ai svadmin-ai-node relative grid h-auto gap-0 overflow-visible', className)}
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
