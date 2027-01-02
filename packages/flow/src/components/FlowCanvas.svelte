<script lang="ts" generics="NodeType extends Node = Node, EdgeType extends Edge = Edge">

  import { Background, Controls, MiniMap, SvelteFlow } from '@xyflow/svelte';
  import type { Edge, Node, NodeEvents } from '@xyflow/svelte';
  import type { Snippet } from 'svelte';
  import FlowCanvasBridge from '../internal/FlowCanvasBridge.svelte';
  import { hasNativePromiseWithResolvers } from '../internal/with-promise-resolvers.js';
  import { FLOW_PALETTE_MIME_TYPE, readFlowPaletteItem } from '../flow-dnd.js';
  import { resolveFlowLabels } from '../flow-i18n.js';
  import type { EdgeTypes, FlowCanvasApi, FlowItemDropDetail, NodeTypes, OnConnect } from '../types.js';

  type Props = {
    nodes?: NodeType[];
    edges?: EdgeType[];
    nodeTypes?: NodeTypes;
    edgeTypes?: EdgeTypes;
    fitView?: boolean;
    minZoom?: number;
    maxZoom?: number;
    interactive?: boolean;
    showBackground?: boolean;
    showControls?: boolean;
    showMiniMap?: boolean;
    class?: string | undefined;
    locale?: string | undefined;
    ariaLabel?: string | undefined;
    onconnect?: OnConnect;
    onnodeclick?: NodeEvents<NodeType>['onnodeclick'];
    onitemdrop?: (detail: FlowItemDropDetail) => void;
    onready?: (api: FlowCanvasApi) => void;
    children?: Snippet;
  };

  let {
    nodes = $bindable<NodeType[]>([]),
    edges = $bindable<EdgeType[]>([]),
    nodeTypes,
    edgeTypes,
    fitView = true,
    minZoom,
    maxZoom,
    interactive = true,
    showBackground = true,
    showControls = true,
    showMiniMap = false,
    class: className = '',
    locale,
    ariaLabel,
    onconnect,
    onnodeclick,
    onitemdrop,
    onready,
    children,
  }: Props = $props();

  let canvasApi: FlowCanvasApi | undefined;
  const resolvedAriaLabel = $derived(ariaLabel ?? resolveFlowLabels(locale).canvasAriaLabel);
  const hasNativeWithResolvers = hasNativePromiseWithResolvers();

  function receiveApi(nextApi: FlowCanvasApi) {
    canvasApi = nextApi;
    onready?.(nextApi);
  }

  function allowPaletteDrop(event: DragEvent) {
    if (!event.dataTransfer || !Array.from(event.dataTransfer.types).includes(FLOW_PALETTE_MIME_TYPE)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  }

  function emitPaletteDrop(event: DragEvent) {
    const paletteTemplate = readFlowPaletteItem(event.dataTransfer);
    if (!paletteTemplate || !canvasApi) return;

    event.preventDefault();
    onitemdrop?.({
      template: paletteTemplate,
      position: canvasApi.screenToFlowPosition({ x: event.clientX, y: event.clientY }),
      event,
    });
  }
</script>

<SvelteFlow
  bind:nodes
  bind:edges
  {...(nodeTypes === undefined ? {} : { nodeTypes })}
  {...(edgeTypes === undefined ? {} : { edgeTypes })}
  fitView={fitView && hasNativeWithResolvers}
  {...(minZoom === undefined ? {} : { minZoom })}
  {...(maxZoom === undefined ? {} : { maxZoom })}
  nodesDraggable={interactive}
  nodesConnectable={interactive}
  elementsSelectable={interactive}
  class={['svadmin-flow-canvas min-h-96 [--xy-background-color-default:var(--svadmin-flow-canvas-background,var(--background,Canvas))] [--xy-node-border-default:1px_solid_var(--border,color-mix(in_oklab,CanvasText_14%,Canvas))] dark:[--xy-node-border-default:1px_solid_var(--border,color-mix(in_oklab,CanvasText_24%,Canvas))] [--xy-edge-stroke-default:var(--muted-foreground,color-mix(in_oklab,CanvasText_68%,Canvas))] dark:[--xy-edge-stroke-default:var(--muted-foreground,color-mix(in_oklab,CanvasText_72%,Canvas))] [--xy-edge-stroke-selected-default:var(--svadmin-flow-accent,var(--primary,Highlight))] [--xy-node-background-color-default:var(--card,Canvas)] [--xy-node-color-default:var(--foreground,CanvasText)] [--xy-minimap-background-color-default:var(--card,Canvas)] [--xy-minimap-mask-background-color-default:var(--svadmin-fill-2,color-mix(in_oklab,CanvasText_8%,transparent))] dark:[--xy-minimap-mask-background-color-default:color-mix(in_oklab,Canvas_75%,transparent)] [--xy-controls-button-border-color-default:var(--border,color-mix(in_oklab,CanvasText_14%,Canvas))] dark:[--xy-controls-button-border-color-default:var(--border,color-mix(in_oklab,CanvasText_24%,Canvas))] [--xy-controls-button-background-color-default:var(--svadmin-flow-control-background,var(--card,Canvas))] [--xy-controls-button-color-default:var(--svadmin-flow-control-foreground,var(--foreground,CanvasText))] rounded-lg border border-[var(--svadmin-flow-border,var(--border))] bg-[var(--svadmin-flow-canvas-background,var(--background))] text-start [&_.svelte-flow__controls]:overflow-hidden [&_.svelte-flow__controls]:rounded-md [&_.svelte-flow__controls]:border [&_.svelte-flow__controls]:border-[var(--svadmin-flow-border,var(--border))] [&_.svelte-flow__controls]:shadow-[var(--svadmin-shadow-control)] [&_.svelte-flow__controls-button]:border-b-[var(--svadmin-flow-border,var(--border))] [&_.svelte-flow__controls-button]:bg-[var(--svadmin-flow-control-background,var(--card))] [&_.svelte-flow__controls-button]:text-[var(--svadmin-flow-control-foreground,var(--foreground))] dark:[&_.svelte-flow__node]:border-border dark:[&_.svelte-flow__node]:bg-card dark:[&_.svelte-flow__node]:text-foreground dark:[&_.svelte-flow__minimap]:bg-card dark:[&_.svelte-flow__minimap]:text-foreground dark:[&_.svelte-flow__panel]:bg-card dark:[&_.svelte-flow__panel]:text-foreground dark:[&_.svelte-flow__edge-textbg]:fill-card dark:[&_.svelte-flow__edge-text]:fill-foreground', className]}
  aria-label={resolvedAriaLabel}
  {...(onconnect === undefined ? {} : { onconnect })}
  {...(onnodeclick === undefined ? {} : { onnodeclick })}
  ondragover={allowPaletteDrop}
  ondrop={emitPaletteDrop}
>
  <FlowCanvasBridge onready={receiveApi} initialFitView={fitView && !hasNativeWithResolvers} />
  {#if showBackground}
    <Background />
  {/if}
  {#if showControls}
    <Controls showLock={false} />
  {/if}
  {#if showMiniMap}
    <MiniMap />
  {/if}
  {@render children?.()}
</SvelteFlow>
