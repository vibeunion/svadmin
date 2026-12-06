export interface TreeNodeLike {
  id?: string | undefined;
  key?: string | number | undefined;
  value?: string | number | undefined;
  label?: string | undefined;
  title?: string | undefined;
  children?: TreeNodeLike[] | undefined;
}

/** 判断 candidateKey 是否为 ancestorKey 本身或其任意子孙节点。 */
export function isDescendantKey<T extends { id?: string | undefined; key?: string | number | undefined; children?: T[] | undefined }>(
  nodes: readonly T[],
  ancestorKey: string,
  candidateKey: string,
): boolean {
  if (ancestorKey === candidateKey) return true;

  function findNode(list: readonly T[]): T | undefined {
    for (const item of list) {
      const key = String(item.id ?? item.key ?? '');
      if (key === ancestorKey) return item;
      if (item.children?.length) {
        const found = findNode(item.children);
        if (found) return found;
      }
    }
    return undefined;
  }

  function containsKey(node: T): boolean {
    const key = String(node.id ?? node.key ?? '');
    if (key === candidateKey) return true;
    return Boolean(node.children?.some(containsKey));
  }

  const root = findNode(nodes);
  return root ? containsKey(root) : false;
}

/** 按关键词或自定义谓词递归过滤树节点，保留命中节点及其祖先链路。 */
export function filterTreeNodes<T extends { label?: string | undefined; title?: string | undefined; children?: T[] | undefined }>(
  nodes: readonly T[],
  query: string,
  matcher?: (node: T, query: string) => boolean,
): T[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...nodes];

  const out: T[] = [];
  for (const node of nodes) {
    const selfMatch = matcher
      ? matcher(node, query)
      : (node.label ?? node.title ?? '').toLowerCase().includes(q);
    const filteredChildren = node.children ? filterTreeNodes(node.children, query, matcher) : undefined;
    if (selfMatch || (filteredChildren && filteredChildren.length > 0)) {
      out.push({
        ...node,
        ...(filteredChildren === undefined ? {} : { children: filteredChildren }),
      });
    }
  }
  return out;
}

export interface TreeFieldNames {
  label?: string | undefined;
  title?: string | undefined;
  value?: string | undefined;
  key?: string | undefined;
  id?: string | undefined;
  children?: string | undefined;
  disabled?: string | undefined;
  isLeaf?: string | undefined;
}

export function remapTreeFieldNames<T extends Record<string, unknown>>(
  nodes: readonly T[],
  fieldNames?: TreeFieldNames,
): T[] {
  if (!fieldNames) return nodes as T[];
  const labelKey = fieldNames.label ?? fieldNames.title;
  const valueKey = fieldNames.value ?? fieldNames.key ?? fieldNames.id;
  const childrenKey = fieldNames.children ?? 'children';
  const disabledKey = fieldNames.disabled ?? 'disabled';
  const isLeafKey = fieldNames.isLeaf ?? 'isLeaf';

  return nodes.map((raw) => {
    const out: Record<string, unknown> = { ...raw };
    if (labelKey && raw[labelKey] !== undefined) {
      out['label'] = String(raw[labelKey]);
      out['title'] = String(raw[labelKey]);
    }
    if (valueKey && raw[valueKey] !== undefined) {
      const val = raw[valueKey];
      out['value'] = val;
      out['key'] = val;
      out['id'] = String(val);
    }
    if (disabledKey && raw[disabledKey] !== undefined) {
      out['disabled'] = Boolean(raw[disabledKey]);
    }
    if (isLeafKey && raw[isLeafKey] !== undefined) {
      out['isLeaf'] = Boolean(raw[isLeafKey]);
    }
    const rawChildren = raw[childrenKey];
    if (Array.isArray(rawChildren)) {
      out['children'] = remapTreeFieldNames(rawChildren as Record<string, unknown>[], fieldNames);
    }
    return out as T;
  });
}

export function collectSubtreeKeys<T extends { id?: string | undefined; key?: string | number | undefined; children?: T[] | undefined }>(
  node: T,
): string[] {
  const key = String(node.id ?? node.key ?? '');
  const children = node.children ?? [];
  return [key, ...children.flatMap(collectSubtreeKeys)];
}

export type CheckedStrategy = 'all' | 'parent' | 'child';

/** 根据选中策略裁剪多选树键列表：all 保留全部，child 仅保留叶子，parent 合并已选祖先的后代。 */
export function filterTreeCheckedKeys<T extends string | number>(
  selectedKeys: readonly T[],
  childrenByKey: ReadonlyMap<T, readonly T[]>,
  parentByKey: ReadonlyMap<T, T>,
  strategy: CheckedStrategy = 'all',
): T[] {
  if (strategy === 'all') return [...selectedKeys];
  if (strategy === 'child') {
    return selectedKeys.filter((key) => {
      const children = childrenByKey.get(key);
      return !children || children.length === 0;
    });
  }
  const selectedSet = new Set(selectedKeys);
  return selectedKeys.filter((key) => {
    let cursor = parentByKey.get(key);
    while (cursor !== undefined) {
      if (selectedSet.has(cursor)) return false;
      cursor = parentByKey.get(cursor);
    }
    return true;
  });
}

export type CascaderNodeMinimal = {
  value?: string | number;
  key?: string | number;
  label?: string;
  title?: string;
  children?: CascaderNodeMinimal[];
  isLeaf?: boolean;
  hasChildren?: boolean;
  disabled?: boolean;
};

export function normalizeCascaderNodes<T extends CascaderNodeMinimal>(nodes: T[]): T[] {
  let changed = false;
  const next = nodes.map((node) => {
    const val = node.value ?? node.key ?? '';
    const needsVal = node.value === undefined && node.key !== undefined;
    const needsLab = node.label === undefined && node.title !== undefined;
    const children = node.children ? normalizeCascaderNodes(node.children as T[]) : undefined;
    if (needsVal || needsLab || (children !== undefined && children !== node.children)) {
      changed = true;
      const nextChildren = children ?? node.children;
      return {
        ...node,
        value: val,
        label: node.label ?? node.title ?? String(val),
        ...(nextChildren === undefined ? {} : { children: nextChildren }),
      } as T;
    }
    return node;
  });
  return changed ? next : nodes;
}

export function filterCascaderCheckedPaths(
  paths: ReadonlyArray<ReadonlyArray<string | number>>,
  options: readonly CascaderNodeMinimal[],
  strategy: CheckedStrategy = 'all',
): Array<Array<string | number>> {
  const copied = paths.map((p) => [...p]);
  if (strategy === 'all') return copied;

  function findOption(path: ReadonlyArray<string | number>): CascaderNodeMinimal | undefined {
    let list: readonly CascaderNodeMinimal[] = options;
    let current: CascaderNodeMinimal | undefined;
    for (const seg of path) {
      current = list.find((item) => Object.is(item.value ?? item.key ?? '', seg));
      if (!current) return undefined;
      list = current.children ?? [];
    }
    return current;
  }

  if (strategy === 'child') {
    return copied.filter((path) => {
      const node = findOption(path);
      return !node?.children || node.children.length === 0;
    });
  }

  // 'parent': collapse sibling leaf paths up to parent when all enabled direct children are present
  const encode = (p: ReadonlyArray<string | number>) => JSON.stringify(p);
  let changed = true;
  let currentPaths = copied;
  while (changed) {
    changed = false;
    const nextSet = new Set(currentPaths.map(encode));
    for (const p of currentPaths) {
      if (p.length <= 1) continue;
      const parentPath = p.slice(0, -1);
      const parentNode = findOption(parentPath);
      const enabledChildren = (parentNode?.children ?? []).filter((c) => !c.disabled);
      if (enabledChildren.length > 0 && enabledChildren.every((c) => nextSet.has(encode([...parentPath, c.value ?? c.key ?? ''])))) {
        for (const c of enabledChildren) nextSet.delete(encode([...parentPath, c.value ?? c.key ?? '']));
        nextSet.add(encode(parentPath));
        changed = true;
      }
    }
    if (changed) {
      currentPaths = Array.from(nextSet).map((raw) => JSON.parse(raw) as Array<string | number>);
    }
  }
  return currentPaths;
}

/** 向下展开已选祖先路径，使内部复选树状态与 parent 策略折叠值同步。 */
export function expandCascaderCheckedPaths(
  paths: ReadonlyArray<ReadonlyArray<string | number>>,
  options: readonly CascaderNodeMinimal[],
): Array<Array<string | number>> {
  const encode = (p: ReadonlyArray<string | number>) => JSON.stringify(p);
  const outMap = new Map<string, Array<string | number>>();
  const addPath = (p: ReadonlyArray<string | number>) => {
    const copy = [...p];
    outMap.set(encode(copy), copy);
  };
  const walkDescendants = (node: CascaderNodeMinimal, basePath: ReadonlyArray<string | number>) => {
    addPath(basePath);
    for (const child of node.children ?? []) {
      if (child.disabled) continue;
      walkDescendants(child, [...basePath, child.value ?? child.key ?? '']);
    }
  };
  for (const path of paths) {
    addPath(path);
    let list: readonly CascaderNodeMinimal[] = options;
    let found: CascaderNodeMinimal | undefined;
    for (const seg of path) {
      found = list.find((item) => Object.is(item.value ?? item.key ?? '', seg));
      if (!found) break;
      list = found.children ?? [];
    }
    if (found && !found.disabled) walkDescendants(found, path);
  }
  return Array.from(outMap.values());
}

/** 构建父子键值映射供 filterTreeCheckedKeys 使用。 */
export function buildTreeKeyMaps<N, K extends string | number>(
  nodes: readonly N[],
  getKey: (node: N) => K,
  getChildren: (node: N) => readonly N[] | undefined,
): { childrenByKey: Map<K, K[]>; parentByKey: Map<K, K> } {
  const childrenByKey = new Map<K, K[]>();
  const parentByKey = new Map<K, K>();
  const visit = (items: readonly N[], parentKey: K | undefined) => {
    for (const node of items) {
      const key = getKey(node);
      if (parentKey !== undefined) parentByKey.set(key, parentKey);
      const children = getChildren(node);
      if (children?.length) {
        childrenByKey.set(key, children.map(getKey));
        visit(children, key);
      }
    }
  };
  visit(nodes, undefined);
  return { childrenByKey, parentByKey };
}

/** 按策略从当前已选叶子集合生成受控键数组。 */
export function computeTreeCheckedKeys<N, K extends string | number>(
  selectedLeaves: ReadonlySet<K>,
  nodes: readonly N[],
  getKey: (node: N) => K,
  getChildren: (node: N) => readonly N[] | undefined,
  isDisabled: (node: N) => boolean,
  hasUnloaded: (node: N) => boolean,
  strategy: CheckedStrategy,
): K[] {
  const { childrenByKey, parentByKey } = buildTreeKeyMaps(nodes, getKey, getChildren);
  const checkedNodes: K[] = [];
  const collectLeaves = (node: N): K[] => {
    if (isDisabled(node)) return [];
    const children = getChildren(node);
    if (!children?.length) return [getKey(node)];
    return children.flatMap(collectLeaves);
  };
  const visit = (items: readonly N[]) => {
    for (const node of items) {
      if (isDisabled(node)) continue;
      const key = getKey(node);
      const children = getChildren(node);
      if (!children?.length) {
        if (selectedLeaves.has(key)) checkedNodes.push(key);
      } else {
        const leaves = collectLeaves(node);
        if (leaves.length > 0 && !hasUnloaded(node) && leaves.every((leaf) => selectedLeaves.has(leaf))) {
          checkedNodes.push(key);
        }
        visit(children);
      }
    }
  };
  visit(nodes);
  return filterTreeCheckedKeys(checkedNodes, childrenByKey, parentByKey, strategy);
}

/** 展开受控选值数组中的所有叶子键（支持 parent/all 回填策略向下映射）。 */
export function expandSelectedTreeLeaves<N, K extends string | number>(
  selectedValues: readonly K[],
  optionMap: ReadonlyMap<K, N>,
  hasChildren: (node: N) => boolean,
  getSelectableLeaves: (node: N) => N[],
  getKey: (node: N) => K,
): Set<K> {
  const leaves = new Set<K>();
  for (const v of selectedValues) {
    const node = optionMap.get(v);
    if (node && hasChildren(node)) {
      for (const leaf of getSelectableLeaves(node)) leaves.add(getKey(leaf));
    } else {
      leaves.add(v);
    }
  }
  return leaves;
}

/** 从叶子集合计算下一步受控键数组（保留 child 顺序兼容性）。 */
export function resolveTreeCheckedValue<N, K extends string | number>(
  nextLeafSet: ReadonlySet<K>,
  orderedPreserve: readonly K[],
  nodes: readonly N[],
  optionMap: ReadonlyMap<K, N>,
  hasChildren: (node: N) => boolean,
  getKey: (node: N) => K,
  getChildren: (node: N) => readonly N[] | undefined,
  isDisabled: (node: N) => boolean,
  hasUnloaded: (node: N) => boolean,
  strategy: CheckedStrategy,
): K[] {
  if (strategy === 'child') {
    return [
      ...orderedPreserve.filter((k) => { const n = optionMap.get(k); return !(n && hasChildren(n)) && nextLeafSet.has(k); }),
      ...[...nextLeafSet].filter((k) => !orderedPreserve.includes(k)),
    ];
  }
  return computeTreeCheckedKeys(nextLeafSet, nodes, getKey, getChildren, isDisabled, hasUnloaded, strategy);
}
