import type { TreeNode } from './Tree.svelte';

export type TreeDraggableConfig =
  | boolean
  | ((node: TreeNode) => boolean)
  | {
      icon?: boolean | undefined;
      nodeDraggable?: ((node: TreeNode) => boolean) | undefined;
    };

/** -1 = before, 0 = inside, 1 = after */
export type TreeDropPositionNumber = -1 | 0 | 1;

export type TreeDropPositionName = 'before' | 'inside' | 'after';

export interface TreeDragInfo {
  dragId: string;
  dropId: string;
  position: TreeDropPositionName;
  dropPosition: TreeDropPositionNumber;
  dragNode: TreeNode;
  dropNode: TreeNode;
}

export interface TreeDropPositionResult {
  position: TreeDropPositionName;
  dropPosition: TreeDropPositionNumber;
}

export interface TreeHoverExpandController {
  schedule: (
    node: TreeNode,
    isExpanded: boolean,
    canExpand: boolean,
    onExpand: (node: TreeNode) => void,
  ) => void;
  clear: () => void;
}

function treeNodeId(node: TreeNode): string {
  return node.id ?? node.key ?? '';
}

export function toTreeDropPositionNumber(
  position: TreeDropPositionName | TreeDropPositionNumber,
): TreeDropPositionNumber {
  if (position === 'before' || position === -1) return -1;
  if (position === 'after' || position === 1) return 1;
  return 0;
}

export function toTreeDropPositionName(
  position: TreeDropPositionName | TreeDropPositionNumber,
): TreeDropPositionName {
  if (position === 'before' || position === -1) return 'before';
  if (position === 'after' || position === 1) return 'after';
  return 'inside';
}

export function isTreeNodeDraggable(
  draggable: TreeDraggableConfig | undefined,
  node: TreeNode,
  disabled: boolean,
): boolean {
  if (disabled || node.disabled) return false;
  if (typeof draggable === 'boolean') return draggable;
  if (typeof draggable === 'function') return draggable(node);
  if (draggable === undefined) return false;
  return draggable.nodeDraggable ? draggable.nodeDraggable(node) : true;
}

export function isTreeDragHandleVisible(
  draggable: TreeDraggableConfig | undefined,
  node: TreeNode,
  disabled: boolean,
): boolean {
  if (typeof draggable !== 'object' || draggable === null || draggable.icon !== true) return false;
  return isTreeNodeDraggable(draggable, node, disabled);
}

export function computeTreeDropPosition(offsetY: number, height: number): TreeDropPositionResult {
  const safeHeight = height > 0 ? height : 1;
  const ratio = offsetY / safeHeight;
  if (ratio < 0.25) return { position: 'before', dropPosition: -1 };
  if (ratio > 0.75) return { position: 'after', dropPosition: 1 };
  return { position: 'inside', dropPosition: 0 };
}

export function createTreeHoverExpandController(delay = 400): TreeHoverExpandController {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let hoveredId: string | undefined;
  const clear = (): void => {
    if (timer !== undefined) {
      clearTimeout(timer);
      timer = undefined;
    }
    hoveredId = undefined;
  };
  return {
    schedule(node, isExpanded, canExpand, onExpand) {
      const id = treeNodeId(node);
      if (!id || isExpanded || !canExpand) {
        clear();
        return;
      }
      if (timer !== undefined && hoveredId === id) return;
      clear();
      hoveredId = id;
      timer = setTimeout(() => {
        timer = undefined;
        hoveredId = undefined;
        onExpand(node);
      }, delay);
    },
    clear,
  };
}

function findTreeNode(nodes: readonly TreeNode[], id: string): TreeNode | undefined {
  for (const node of nodes) {
    if (treeNodeId(node) === id) return node;
    const nested = node.children ? findTreeNode(node.children, id) : undefined;
    if (nested !== undefined) return nested;
  }
  return undefined;
}

function containsTreeNode(nodes: readonly TreeNode[], id: string): boolean {
  for (const node of nodes) {
    if (treeNodeId(node) === id) return true;
    if (node.children && containsTreeNode(node.children, id)) return true;
  }
  return false;
}

function removeTreeNode(nodes: readonly TreeNode[], id: string): { nodes: TreeNode[]; removed?: TreeNode | undefined } {
  let removed: TreeNode | undefined;
  const next: TreeNode[] = [];
  for (const node of nodes) {
    if (treeNodeId(node) === id) {
      removed = node;
      continue;
    }
    if (node.children) {
      const childResult = removeTreeNode(node.children, id);
      if (childResult.removed !== undefined) {
        removed = childResult.removed;
        next.push({ ...node, children: childResult.nodes });
        continue;
      }
    }
    next.push(node);
  }
  return { nodes: next, ...(removed === undefined ? {} : { removed }) };
}

function insertTreeNode(
  nodes: readonly TreeNode[],
  targetId: string,
  position: TreeDropPositionName,
  dragged: TreeNode,
): { nodes: TreeNode[]; inserted: boolean } {
  let inserted = false;
  const next: TreeNode[] = [];
  for (const node of nodes) {
    if (treeNodeId(node) === targetId) {
      inserted = true;
      if (position === 'inside') next.push({ ...node, children: [...(node.children ?? []), dragged] });
      else if (position === 'before') next.push(dragged, node);
      else next.push(node, dragged);
      continue;
    }
    if (!inserted && node.children) {
      const childResult = insertTreeNode(node.children, targetId, position, dragged);
      if (childResult.inserted) {
        inserted = true;
        next.push({ ...node, children: childResult.nodes });
        continue;
      }
    }
    next.push(node);
  }
  return { nodes: next, inserted };
}

export function moveTreeNode<T extends TreeNode>(
  nodes: readonly T[],
  dragId: string,
  dropId: string,
  position: TreeDropPositionName | TreeDropPositionNumber,
): T[] {
  if (!dragId || !dropId || dragId === dropId) return nodes as T[];
  const dragNode = findTreeNode(nodes, dragId);
  const dropNode = findTreeNode(nodes, dropId);
  if (dragNode === undefined || dropNode === undefined) return nodes as T[];
  if (containsTreeNode(dragNode.children ?? [], dropId)) return nodes as T[];
  const removedResult = removeTreeNode(nodes, dragId);
  if (removedResult.removed === undefined) return nodes as T[];
  const insertedResult = insertTreeNode(
    removedResult.nodes,
    dropId,
    toTreeDropPositionName(position),
    removedResult.removed,
  );
  if (!insertedResult.inserted) return nodes as T[];
  return insertedResult.nodes as T[];
}
