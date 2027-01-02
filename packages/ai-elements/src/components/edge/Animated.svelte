<script lang="ts">
  import { definedOptions } from '@svadmin/core/options';

  import { BaseEdge, getBezierPath, Position, useInternalNode, useSvelteFlowStore } from '@xyflow/svelte';
  import type { InternalNode } from '@xyflow/svelte';
  import type { EdgeProps } from '@xyflow/svelte';

  type Props = EdgeProps & {
    sourceNode?: InternalNode;
    targetNode?: InternalNode;
  };

  let {
    id,
    source,
    target,
    sourceX,
    sourceY,
    targetX,
    targetY,
    markerStart,
    markerEnd,
    style,
    label,
    labelStyle,
    interactionWidth,
    sourceNode: providedSourceNode,
    targetNode: providedTargetNode,
  }: Props = $props();

  // @xyflow/svelte@2.1.0 将 useSvelteFlowStore() 延迟在 $derived 内执行，
  // 须在初始化阶段同步探测上下文，避免无 Provider 时在读取 .current 或后续更新时才抛错。
  let hasFlowContext = false;
  try {
    useSvelteFlowStore();
    hasFlowContext = true;
  } catch {
    hasFlowContext = false;
  }
  const sourceNodeStore = hasFlowContext ? useInternalNode(() => ({ id: source })) : undefined;
  const targetNodeStore = hasFlowContext ? useInternalNode(() => ({ id: target })) : undefined;

  const sourceNode = $derived(providedSourceNode ?? sourceNodeStore?.current);
  const targetNode = $derived(providedTargetNode ?? targetNodeStore?.current);

  function handleCoords(node: InternalNode, position: Position): readonly [number, number] {
    const type = position === Position.Left ? 'target' : 'source';
    const handle = node.internals.handleBounds?.[type]?.find((item) => item.position === position);
    if (!handle) {
      const bounds = node.internals.positionAbsolute;
      return [bounds.x + (position === Position.Right ? (node.measured.width ?? 0) : 0), bounds.y + (position === Position.Bottom ? (node.measured.height ?? 0) : 0)];
    }

    const offsetX = position === Position.Left ? 0 : position === Position.Right ? handle.width : handle.width / 2;
    const offsetY = position === Position.Top ? 0 : position === Position.Bottom ? handle.height : handle.height / 2;
    return [node.internals.positionAbsolute.x + handle.x + offsetX, node.internals.positionAbsolute.y + handle.y + offsetY];
  }

  const edgeGeometry = $derived.by(() => {
    if (sourceNode && targetNode) {
      const [sx, sy] = handleCoords(sourceNode, Position.Right);
      const [tx, ty] = handleCoords(targetNode, Position.Left);
      return getBezierPath({ sourceX: sx, sourceY: sy, sourcePosition: Position.Right, targetX: tx, targetY: ty, targetPosition: Position.Left });
    }
    return getBezierPath({ sourceX, sourceY, sourcePosition: Position.Right, targetX, targetY, targetPosition: Position.Left });
  });
  const path = $derived(edgeGeometry[0]);
  const computedLabelX = $derived(edgeGeometry[1]);
  const computedLabelY = $derived(edgeGeometry[2]);
</script>

<BaseEdge
  {id}
  {path}
  {...definedOptions({ "label": label })}
  labelX={computedLabelX}
  labelY={computedLabelY}
  {...definedOptions({ "labelStyle": labelStyle })}
  {...definedOptions({ "interactionWidth": interactionWidth })}
  {...definedOptions({ markerStart, markerEnd, style })}
  class="stroke-border"
/>

<circle class="svadmin-ai-edge-animated__marker pointer-events-none" fill="var(--primary, currentColor)" r="4">
  <animateMotion class="motion-reduce:hidden" dur="2s" path={path} repeatCount="indefinite" />
</circle>
