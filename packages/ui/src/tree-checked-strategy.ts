/**
 * 统一树形层级勾选归并策略（Tree / TreeSelect / Cascader 共享确定性 all | parent | child 双向算法）。
 */

export type TreeCheckedStrategy = 'all' | 'parent' | 'child';

export interface TreeCheckedStrategyOptions<TNode extends Record<string, unknown> = Record<string, unknown>> {
  getKey?: ((node: TNode) => string | number) | undefined;
  getChildren?: ((node: TNode) => readonly TNode[] | undefined) | undefined;
  isDisabled?: ((node: TNode) => boolean) | undefined;
  keyField?: string | undefined;
  childrenField?: string | undefined;
  disabledField?: string | undefined;
}

function defaultReadKey<TNode extends Record<string, unknown>>(
  node: TNode,
  keyField?: string,
): string | number {
  if (keyField && (typeof node[keyField] === 'string' || typeof node[keyField] === 'number')) {
    return node[keyField] as string | number;
  }
  const candidate = node['value'] ?? node['key'] ?? node['id'];
  if (typeof candidate === 'string' || typeof candidate === 'number') return candidate;
  return '';
}

function defaultReadChildren<TNode extends Record<string, unknown>>(
  node: TNode,
  childrenField = 'children',
): readonly TNode[] | undefined {
  const raw = node[childrenField];
  return Array.isArray(raw) ? (raw as readonly TNode[]) : undefined;
}

function defaultIsDisabled<TNode extends Record<string, unknown>>(
  node: TNode,
  disabledField = 'disabled',
): boolean {
  return Boolean(node[disabledField]);
}

/**
 * 将压缩过的已选键（如 `parent` 策略仅保存的祖先键）向下展开为完整的节点 + 可选子孙键集合。
 */
export function expandTreeCheckedKeys<
  TNode extends Record<string, unknown> = Record<string, unknown>,
  TKey extends string | number = string | number,
>(
  nodes: readonly TNode[],
  checkedKeys: readonly TKey[],
  options?: TreeCheckedStrategyOptions<TNode>,
): TKey[] {
  const getKey = (node: TNode): TKey =>
    (options?.getKey ? options.getKey(node) : defaultReadKey(node, options?.keyField)) as TKey;
  const getChildren = (node: TNode): readonly TNode[] | undefined =>
    options?.getChildren ? options.getChildren(node) : defaultReadChildren(node, options?.childrenField);
  const isDisabled = (node: TNode): boolean =>
    options?.isDisabled ? options.isDisabled(node) : defaultIsDisabled(node, options?.disabledField);

  const inputSet = new Set<TKey>(checkedKeys);
  const expandedSet = new Set<TKey>(checkedKeys);

  const addEnabledDescendants = (node: TNode, inheritedDisabled: boolean): void => {
    const unavailable = inheritedDisabled || isDisabled(node);
    if (unavailable) return;
    expandedSet.add(getKey(node));
    for (const child of getChildren(node) ?? []) {
      addEnabledDescendants(child, unavailable);
    }
  };

  const visitDown = (list: readonly TNode[], inheritedDisabled: boolean): void => {
    for (const node of list) {
      const unavailable = inheritedDisabled || isDisabled(node);
      const key = getKey(node);
      if (!unavailable && inputSet.has(key)) {
        addEnabledDescendants(node, unavailable);
      }
      const children = getChildren(node);
      if (children && children.length > 0) {
        visitDown(children, unavailable);
      }
    }
  };

  visitDown(nodes, false);

  const visitUp = (node: TNode, inheritedDisabled: boolean): boolean => {
    const unavailable = inheritedDisabled || isDisabled(node);
    if (unavailable) return false;
    const key = getKey(node);
    const children = getChildren(node);
    if (!children || children.length === 0) {
      return expandedSet.has(key);
    }
    const enabledChildren = children.filter((child) => !isDisabled(child));
    const childStates = enabledChildren.map((child) => visitUp(child, unavailable));
    if (enabledChildren.length > 0 && childStates.every(Boolean)) {
      expandedSet.add(key);
      return true;
    }
    return expandedSet.has(key);
  };

  for (const root of nodes) {
    visitUp(root, false);
  }

  return Array.from(expandedSet);
}

/**
 * 按 `all` | `parent` | `child` 策略对树形勾选键执行确定性层级归并裁剪。
 */
export function applyTreeCheckedStrategy<
  TNode extends Record<string, unknown> = Record<string, unknown>,
  TKey extends string | number = string | number,
>(
  nodes: readonly TNode[],
  checkedKeys: readonly TKey[],
  strategy: TreeCheckedStrategy = 'all',
  options?: TreeCheckedStrategyOptions<TNode>,
): TKey[] {
  const getKey = (node: TNode): TKey =>
    (options?.getKey ? options.getKey(node) : defaultReadKey(node, options?.keyField)) as TKey;
  const getChildren = (node: TNode): readonly TNode[] | undefined =>
    options?.getChildren ? options.getChildren(node) : defaultReadChildren(node, options?.childrenField);
  const isDisabled = (node: TNode): boolean =>
    options?.isDisabled ? options.isDisabled(node) : defaultIsDisabled(node, options?.disabledField);

  const expandedKeys = expandTreeCheckedKeys(nodes, checkedKeys, options);
  const fullSet = new Set<TKey>(expandedKeys);

  const orderedAll: TKey[] = [];
  const leafKeys: TKey[] = [];
  const parentCollapsed: TKey[] = [];

  const collect = (list: readonly TNode[], ancestorCollapsed: boolean, inheritedDisabled: boolean): void => {
    for (const node of list) {
      const unavailable = inheritedDisabled || isDisabled(node);
      if (unavailable) continue;
      const key = getKey(node);
      const children = getChildren(node);
      const isChecked = fullSet.has(key);
      const hasChildren = Boolean(children && children.length > 0);

      if (isChecked) {
        orderedAll.push(key);
        if (!hasChildren) {
          leafKeys.push(key);
        }
        if (!ancestorCollapsed) {
          parentCollapsed.push(key);
        }
      }

      if (children && children.length > 0) {
        collect(children, ancestorCollapsed || isChecked, unavailable);
      }
    }
  };

  collect(nodes, false, false);

  // 保留树数据中未出现但已传入的孤立外部键
  const knownKeys = new Set<TKey>();
  const indexKnown = (list: readonly TNode[]): void => {
    for (const n of list) {
      knownKeys.add(getKey(n));
      const ch = getChildren(n);
      if (ch) indexKnown(ch);
    }
  };
  indexKnown(nodes);
  const orphanKeys = checkedKeys.filter((k) => !knownKeys.has(k));

  if (strategy === 'all') return [...orderedAll, ...orphanKeys];
  if (strategy === 'child') return [...leafKeys, ...orphanKeys];
  return [...parentCollapsed, ...orphanKeys];
}
