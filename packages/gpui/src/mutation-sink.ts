/**
 * GPUI 批量 FFI Mutation 接收器与 Linux 无头测试模拟器。
 *
 * 完整对齐 `@gpuix/native` / `gpuix-svelte/renderer` 的 JSON Tuple 协议，
 * 在不依赖 Metal / DirectX 的 Linux CI 环境中验证节点创建、属性更新、
 * 重排插入、递归销毁及文本/属性查询。
 */

export type GpuiMutationTuple =
  | readonly ['createElement', number, string]
  | readonly ['destroyElement', number]
  | readonly ['appendChild', number, number]
  | readonly ['insertBefore', number, number, number]
  | readonly ['setStyle', number, Readonly<Record<string, unknown>>]
  | readonly ['setText', number, string]
  | readonly ['setEventListener', number, string, boolean]
  | readonly ['setRoot', number]
  | readonly ['setKeyboardFocusDim', boolean]
  | readonly ['setCustomProp', number, string, unknown];

export interface GpuiSinkNode {
  readonly id: number;
  readonly tag: string;
  text: string;
  style: Record<string, unknown>;
  customProps: Record<string, unknown>;
  listeners: Set<string>;
  parentId: number | null;
  children: number[];
}

export interface GpuiSerializedNode {
  readonly id: number;
  readonly tag: string;
  readonly text: string;
  readonly style: Readonly<Record<string, unknown>>;
  readonly customProps: Readonly<Record<string, unknown>>;
  readonly listeners: readonly string[];
  readonly children: readonly GpuiSerializedNode[];
}

export interface GpuiWindowSize {
  readonly width: number;
  readonly height: number;
}

export interface GpuiWindowInsets {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly left: number;
}

export interface MemoryGpuiSinkOptions {
  readonly width?: number | undefined;
  readonly height?: number | undefined;
}

export interface MemoryGpuiSink {
  readonly nodes: ReadonlyMap<number, GpuiSinkNode>;
  readonly rootId: number | null;
  readonly focusedId: number | null;
  readonly windowTitle: string;
  readonly keyboardFocusDim: boolean;
  readonly batchCount: number;
  readonly appliedMutations: number;
  applyBatch(json: string): number[];
  getWindowSize(): GpuiWindowSize;
  getWindowInsets(): GpuiWindowInsets;
  setWindowTitle(title: string): void;
  focusElement(id: number): void;
  getFocusedElementId(): number | null;
  tick(): boolean;
  setWindowSize(width: number, height: number): void;
  close(): void;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isMutationTuple(value: unknown): value is GpuiMutationTuple {
  return Array.isArray(value) && typeof value[0] === 'string';
}

function detachFromParent(nodes: Map<number, GpuiSinkNode>, child: GpuiSinkNode): void {
  if (child.parentId === null) return;
  const parent = nodes.get(child.parentId);
  if (parent) {
    parent.children = parent.children.filter((candidate) => candidate !== child.id);
  }
  child.parentId = null;
}

function collectSubtreeIds(nodes: Map<number, GpuiSinkNode>, id: number, out: number[]): void {
  const node = nodes.get(id);
  if (!node) return;
  for (const childId of node.children) {
    collectSubtreeIds(nodes, childId, out);
  }
  out.push(id);
}

function isAncestor(nodes: Map<number, GpuiSinkNode>, ancestorId: number, targetId: number): boolean {
  let cursor = nodes.get(targetId);
  while (cursor && cursor.parentId !== null) {
    if (cursor.parentId === ancestorId) return true;
    cursor = nodes.get(cursor.parentId);
  }
  return false;
}

/**
 * 创建内存态 GPUI Mutation Sink，兼容 `gpuix-svelte/renderer` 的 `set_native()` 契约。
 */
export function createMemoryGpuiSink(options: MemoryGpuiSinkOptions = {}): MemoryGpuiSink {
  const nodeMap = new Map<number, GpuiSinkNode>();
  let width = options.width ?? 1200;
  let height = options.height ?? 760;
  let rootId: number | null = null;
  let focusedId: number | null = null;
  let windowTitle = '';
  let keyboardFocusDim = false;
  let batchCount = 0;
  let appliedMutations = 0;
  let alive = true;

  const ensureNode = (id: number): GpuiSinkNode | undefined => nodeMap.get(id);

  return {
    get nodes(): ReadonlyMap<number, GpuiSinkNode> {
      return nodeMap;
    },
    get rootId(): number | null {
      return rootId;
    },
    get focusedId(): number | null {
      return focusedId;
    },
    get windowTitle(): string {
      return windowTitle;
    },
    get keyboardFocusDim(): boolean {
      return keyboardFocusDim;
    },
    get batchCount(): number {
      return batchCount;
    },
    get appliedMutations(): number {
      return appliedMutations;
    },
    applyBatch(json: string): number[] {
      if (!alive) return [];
      const parsed: unknown = JSON.parse(json);
      if (!Array.isArray(parsed)) {
        throw new Error('GPUI mutation batch must be a JSON array');
      }
      const destroyed: number[] = [];
      batchCount += 1;

      for (const rawOp of parsed) {
        if (!isMutationTuple(rawOp)) continue;
        const op = rawOp[0];
        appliedMutations += 1;

        switch (op) {
          case 'createElement': {
            const id = rawOp[1];
            const tag = rawOp[2];
            if (typeof id === 'number' && typeof tag === 'string') {
              const existing = nodeMap.get(id);
              if (existing) {
                detachFromParent(nodeMap, existing);
                const oldChildren: number[] = [];
                for (const childId of existing.children) {
                  collectSubtreeIds(nodeMap, childId, oldChildren);
                }
                for (const deadId of oldChildren) {
                  nodeMap.delete(deadId);
                  if (rootId === deadId) rootId = null;
                  if (focusedId === deadId) focusedId = null;
                }
              }
              nodeMap.set(id, {
                id,
                tag,
                text: '',
                style: {},
                customProps: {},
                listeners: new Set<string>(),
                parentId: null,
                children: [],
              });
            }
            break;
          }
          case 'destroyElement': {
            const id = rawOp[1];
            if (typeof id !== 'number') break;
            const target = ensureNode(id);
            if (!target) break;
            detachFromParent(nodeMap, target);
            const subtreeIds: number[] = [];
            collectSubtreeIds(nodeMap, id, subtreeIds);
            for (const deadId of subtreeIds) {
              nodeMap.delete(deadId);
              destroyed.push(deadId);
              if (rootId === deadId) rootId = null;
              if (focusedId === deadId) focusedId = null;
            }
            break;
          }
          case 'appendChild': {
            const parentId = rawOp[1];
            const childId = rawOp[2];
            const parent = typeof parentId === 'number' ? ensureNode(parentId) : undefined;
            const child = typeof childId === 'number' ? ensureNode(childId) : undefined;
            if (!parent || !child || parent.id === child.id || isAncestor(nodeMap, child.id, parent.id)) break;
            detachFromParent(nodeMap, child);
            parent.children.push(child.id);
            child.parentId = parent.id;
            break;
          }
          case 'insertBefore': {
            const parentId = rawOp[1];
            const childId = rawOp[2];
            const beforeId = rawOp[3];
            const parent = typeof parentId === 'number' ? ensureNode(parentId) : undefined;
            const child = typeof childId === 'number' ? ensureNode(childId) : undefined;
            if (!parent || !child || parent.id === child.id || isAncestor(nodeMap, child.id, parent.id)) break;
            detachFromParent(nodeMap, child);
            const index = typeof beforeId === 'number' ? parent.children.indexOf(beforeId) : -1;
            if (index >= 0) {
              parent.children.splice(index, 0, child.id);
            } else {
              parent.children.push(child.id);
            }
            child.parentId = parent.id;
            break;
          }
          case 'setStyle': {
            const id = rawOp[1];
            const style = rawOp[2];
            const target = typeof id === 'number' ? ensureNode(id) : undefined;
            if (target && isPlainObject(style)) {
              target.style = { ...style };
            }
            break;
          }
          case 'setText': {
            const id = rawOp[1];
            const text = rawOp[2];
            const target = typeof id === 'number' ? ensureNode(id) : undefined;
            if (target && typeof text === 'string') {
              target.text = text;
            }
            break;
          }
          case 'setEventListener': {
            const id = rawOp[1];
            const eventName = rawOp[2];
            const enabled = rawOp[3];
            const target = typeof id === 'number' ? ensureNode(id) : undefined;
            if (target && typeof eventName === 'string' && typeof enabled === 'boolean') {
              if (enabled) target.listeners.add(eventName);
              else target.listeners.delete(eventName);
            }
            break;
          }
          case 'setRoot': {
            const id = rawOp[1];
            if (typeof id === 'number') {
              rootId = id;
            }
            break;
          }
          case 'setKeyboardFocusDim': {
            if (typeof rawOp[1] === 'boolean') {
              keyboardFocusDim = rawOp[1];
            }
            break;
          }
          case 'setCustomProp': {
            const id = rawOp[1];
            const key = rawOp[2];
            const value = rawOp[3];
            const target = typeof id === 'number' ? ensureNode(id) : undefined;
            if (
              target &&
              typeof key === 'string' &&
              key !== '__proto__' &&
              key !== 'prototype' &&
              key !== 'constructor'
            ) {
              target.customProps[key] = value;
            }
            break;
          }
          default:
            break;
        }
      }

      return destroyed;
    },
    getWindowSize(): GpuiWindowSize {
      return { width, height };
    },
    getWindowInsets(): GpuiWindowInsets {
      return { top: 0, right: 0, bottom: 0, left: 0 };
    },
    setWindowTitle(title: string): void {
      windowTitle = title;
    },
    focusElement(id: number): void {
      if (nodeMap.has(id)) {
        focusedId = id;
      }
    },
    getFocusedElementId(): number | null {
      return focusedId;
    },
    tick(): boolean {
      return alive;
    },
    setWindowSize(nextWidth: number, nextHeight: number): void {
      width = nextWidth;
      height = nextHeight;
    },
    close(): void {
      alive = false;
    },
  };
}

function walkSubtree(
  sink: MemoryGpuiSink,
  id: number | null,
  visitor: (node: GpuiSinkNode) => void,
): void {
  if (id === null) return;
  const node = sink.nodes.get(id);
  if (!node) return;
  visitor(node);
  for (const childId of node.children) {
    walkSubtree(sink, childId, visitor);
  }
}

/**
 * 按先序遍历收集根节点下全部非空文本节点内容。
 */
export function dumpSinkText(sink: MemoryGpuiSink): string[] {
  const texts: string[] = [];
  walkSubtree(sink, sink.rootId, (node) => {
    if (node.text.length > 0) {
      texts.push(node.text);
    }
  });
  return texts;
}

/**
 * 按 FFI `setCustomProp` 写入的原生自定义属性（如 `value`、`placeholder`、`src`）查询节点。
 * 注意：在 `gpuix-svelte@0.6.0` 中，任意 `data-svadmin-*` 属性保留在 JS ShadowNode.attrs
 * 与 DOM 节点上，不会自动作为 `setCustomProp` 转发到原生层。
 */
export function findSinkNodesByProp(
  sink: MemoryGpuiSink,
  key: string,
  value: unknown,
): GpuiSinkNode[] {
  const matches: GpuiSinkNode[] = [];
  walkSubtree(sink, sink.rootId, (node) => {
    if (Object.hasOwn(node.customProps, key) && node.customProps[key] === value) {
      matches.push(node);
    }
  });
  return matches;
}

/**
 * 按元素标签名查询节点。
 */
export function findSinkNodesByTag(sink: MemoryGpuiSink, tag: string): GpuiSinkNode[] {
  const matches: GpuiSinkNode[] = [];
  walkSubtree(sink, sink.rootId, (node) => {
    if (node.tag === tag) {
      matches.push(node);
    }
  });
  return matches;
}

function serializeNode(sink: MemoryGpuiSink, id: number): GpuiSerializedNode | null {
  const node = sink.nodes.get(id);
  if (!node) return null;
  const children: GpuiSerializedNode[] = [];
  for (const childId of node.children) {
    const child = serializeNode(sink, childId);
    if (child) children.push(child);
  }
  return {
    id: node.id,
    tag: node.tag,
    text: node.text,
    style: { ...node.style },
    customProps: { ...node.customProps },
    listeners: [...node.listeners].sort(),
    children,
  };
}

/**
 * 序列化当前根节点子树，便于快照断言与诊断输出。
 */
export function serializeSinkTree(sink: MemoryGpuiSink): GpuiSerializedNode | null {
  if (sink.rootId === null) return null;
  return serializeNode(sink, sink.rootId);
}
