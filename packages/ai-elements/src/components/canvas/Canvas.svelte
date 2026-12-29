<script lang="ts" generics="NodeType extends Node = Node, EdgeType extends Edge = Edge">
  import { Background, SvelteFlow } from '@xyflow/svelte';
  import type { BackgroundProps, Edge, Node, SvelteFlowProps } from '@xyflow/svelte';
  import type { Snippet } from 'svelte';
  import type { ClassValue } from 'svelte/elements';
  import { cn } from '../../utils.js';
  import '@xyflow/svelte/dist/style.css';

  type Props = SvelteFlowProps<NodeType, EdgeType> & {
    children?: Snippet;
    class?: ClassValue;
    background?: BackgroundProps;
  };

  let {
    children,
    nodes = $bindable<NodeType[]>([]),
    edges = $bindable<EdgeType[]>([]),
    viewport = $bindable({ x: 0, y: 0, zoom: 1 }),
    deleteKey = ['Backspace', 'Delete'],
    fitView = true,
    panOnDrag = false,
    panOnScroll = true,
    selectionOnDrag = true,
    zoomOnDoubleClick = false,
    background = {},
    class: className,
    ...rest
  }: Props = $props();
</script>

<SvelteFlow
  bind:nodes
  bind:edges
  bind:viewport
  {deleteKey}
  {fitView}
  {panOnDrag}
  {panOnScroll}
  {selectionOnDrag}
  {zoomOnDoubleClick}
  class={cn('svadmin-ai svadmin-ai-canvas min-w-0 min-h-48 text-foreground', className)}
  data-slot="canvas"
  {...rest}
>
  <Background
    bgColor="var(--sidebar, var(--muted, transparent))"
    patternColor="var(--border, currentColor)"
    {...background}
  />
  {@render children?.()}
</SvelteFlow>
