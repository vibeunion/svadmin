export interface TreeNodeLike {
  id?: string | undefined;
  key?: string | number | undefined;
  value?: string | number | undefined;
  label?: string | undefined;
  title?: string | undefined;
  disabled?: boolean | undefined;
  isLeaf?: boolean | undefined;
  hasChildren?: boolean | undefined;
  children?: TreeNodeLike[] | undefined;
}

export interface NormalizedTreeNode {
  id: string;
  label: string;
  key?: string | undefined;
  title?: string | undefined;
  disabled?: boolean | undefined;
  isLeaf?: boolean | undefined;
  hasChildren?: boolean | undefined;
  children?: NormalizedTreeNode[] | undefined;
}

export interface VisibleTreeRow {
  node: NormalizedTreeNode;
  depth: number;
  parentId?: string | undefined;
  ancestorLines: boolean[];
  isLast: boolean;
}

/** 归一化树节点 id / label，保留 disabled、isLeaf、hasChildren 等交互元信息。 */
export function normalizeTreeNodes(nodes: readonly TreeNodeLike[]): NormalizedTreeNode[] {
  return nodes.map((raw) => {
    const id = raw.id ?? (raw.key === undefined || raw.key === null ? '' : String(raw.key));
    const label = raw.label ?? raw.title ?? '';
    const children = raw.children === undefined ? undefined : normalizeTreeNodes(raw.children);
    return {
      id,
      label,
      ...(raw.key === undefined ? {} : { key: String(raw.key) }),
      ...(raw.title === undefined ? {} : { title: raw.title }),
      ...(raw.disabled === undefined ? {} : { disabled: raw.disabled }),
      ...(raw.isLeaf === undefined ? {} : { isLeaf: raw.isLeaf }),
      ...(raw.hasChildren === undefined ? {} : { hasChildren: raw.hasChildren }),
      ...(children === undefined ? {} : { children }),
    };
  });
}

export function collectTreeNodeIds(nodes: readonly NormalizedTreeNode[]): string[] {
  return nodes.flatMap((node) => [node.id, ...(node.children ? collectTreeNodeIds(node.children) : [])]);
}

export function buildVisibleTreeRows(
  items: readonly NormalizedTreeNode[],
  expanded: ReadonlySet<string>,
  forceExpand: boolean,
  childrenOf: (node: NormalizedTreeNode) => NormalizedTreeNode[] | undefined,
): VisibleTreeRow[] {
  const out: VisibleTreeRow[] = [];
  const walk = (rows: readonly NormalizedTreeNode[], depth: number, ancestorLines: boolean[], parentId?: string) => {
    rows.forEach((node, idx) => {
      const isLast = idx === rows.length - 1;
      out.push({ node, depth, ancestorLines, isLast, ...(parentId === undefined ? {} : { parentId }) });
      const children = childrenOf(node);
      if (children && (expanded.has(node.id) || forceExpand)) {
        walk(children, depth + 1, [...ancestorLines, !isLast], node.id);
      }
    });
  };
  walk(items, 0, []);
  return out;
}

export interface TreeSimpleModeConfig {
  id?: string | undefined;
  pId?: string | undefined;
  rootPId?: string | number | null | undefined;
}

export type TreeDataSimpleMode = boolean | TreeSimpleModeConfig;

function matchesSimpleRootPId(
  rawPId: unknown,
  rootPId: string | number | null | undefined,
): boolean {
  if (Object.is(rawPId, rootPId)) return true;
  if (rootPId === null || rootPId === undefined) {
    return rawPId === null || rawPId === undefined || rawPId === '';
  }
  if (rawPId === null || rawPId === undefined || rawPId === '') return false;
  return String(rawPId) === String(rootPId);
}

/**
 * 将关系型扁平数组 `{ id, pId, ... }` 在 O(N) 时间内组装为嵌套树结构，内置自环与多跳环路防护。
 */
export function buildTreeFromSimpleMode<T extends Record<string, unknown>>(
  flatRows: readonly T[],
  config?: TreeDataSimpleMode,
): T[] {
  if (!config || flatRows.length === 0) return [...flatRows];
  // 若传入数据已包含非空嵌套 children 且无 pId 字段，保持原样透传避免破坏已有嵌套树。
  const idField = typeof config === 'object' && config.id ? config.id : 'id';
  const pIdField = typeof config === 'object' && config.pId ? config.pId : 'pId';
  const hasExplicitRoot =
    typeof config === 'object' && 'rootPId' in config && config.rootPId !== undefined;
  const rootPId = typeof config === 'object' ? config.rootPId : undefined;

  const hasAnyPIdField = flatRows.some((row) => pIdField in row);
  const hasNestedChildren = flatRows.some(
    (row) => Array.isArray(row['children']) && (row['children'] as unknown[]).length > 0,
  );
  if (!hasAnyPIdField && hasNestedChildren) {
    return [...flatRows];
  }

  const n = flatRows.length;
  const clones: Array<Record<string, unknown>> = new Array(n);
  const exactIndex = new Map<string, number>();
  const stringIndex = new Map<string, number>();

  for (let i = 0; i < n; i += 1) {
    const raw = flatRows[i];
    if (!raw) continue;
    const rawId = raw[idField] ?? raw['id'] ?? raw['key'] ?? raw['value'] ?? i;
    const clone: Record<string, unknown> = { ...raw };
    delete clone['children'];
    if (clone['id'] === undefined && rawId !== undefined) {
      clone['id'] = String(rawId);
    }
    if (clone['key'] === undefined && (rawId !== undefined && (typeof rawId === 'string' || typeof rawId === 'number'))) {
      clone['key'] = rawId;
    }
    if (clone['value'] === undefined && (rawId !== undefined && (typeof rawId === 'string' || typeof rawId === 'number'))) {
      clone['value'] = rawId;
    }
    if (clone['label'] === undefined && clone['title'] !== undefined) {
      clone['label'] = String(clone['title']);
    }
    clones[i] = clone;

    const typedKey = `${typeof rawId}:${String(rawId)}`;
    if (!exactIndex.has(typedKey)) exactIndex.set(typedKey, i);
    const strKey = String(rawId);
    if (!stringIndex.has(strKey)) stringIndex.set(strKey, i);
  }

  const parentIndices = new Int32Array(n).fill(-1);
  for (let i = 0; i < n; i += 1) {
    const raw = flatRows[i];
    if (!raw) continue;
    const rawPId = raw[pIdField];
    if (hasExplicitRoot && matchesSimpleRootPId(rawPId, rootPId)) {
      parentIndices[i] = -1;
      continue;
    }
    if (rawPId === null || rawPId === undefined || rawPId === '') {
      parentIndices[i] = -1;
      continue;
    }
    const pIdx =
      exactIndex.get(`${typeof rawPId}:${String(rawPId)}`) ??
      stringIndex.get(String(rawPId)) ??
      -1;
    parentIndices[i] = pIdx === i ? -1 : pIdx;
  }

  // O(N) 环路检测：确保任何父链不会回到自身
  const visitState = new Uint8Array(n); // 0 = unvisited, 1 = visiting, 2 = verified acyclic
  for (let i = 0; i < n; i += 1) {
    if (visitState[i] === 2) continue;
    let cursor = i;
    while (cursor !== -1 && visitState[cursor] === 0) {
      visitState[cursor] = 1;
      const next = parentIndices[cursor] ?? -1;
      if (next !== -1 && visitState[next] === 1) {
        // 斩断环路边，使其回退为根节点
        parentIndices[cursor] = -1;
        break;
      }
      cursor = next;
    }
    cursor = i;
    while (cursor !== -1 && visitState[cursor] === 1) {
      visitState[cursor] = 2;
      cursor = parentIndices[cursor] ?? -1;
    }
  }

  const roots: T[] = [];
  for (let i = 0; i < n; i += 1) {
    const pIdx = parentIndices[i] ?? -1;
    const raw = flatRows[i];
    const nodeClone = clones[i];
    if (!raw || !nodeClone) continue;
    const rawPId = raw[pIdField];
    if (pIdx !== -1) {
      const parent = clones[pIdx];
      if (parent) {
        let children = parent['children'] as Record<string, unknown>[] | undefined;
        if (!children) {
          children = [];
          parent['children'] = children;
        }
        children.push(nodeClone);
      }
    } else if (!hasExplicitRoot || matchesSimpleRootPId(rawPId, rootPId)) {
      roots.push(clones[i] as T);
    }
  }

  return roots;
}

/** 收集所有包含命中后代节点的祖先键值，用于异步或本地搜索路径自动展开。 */
export function collectMatchedTreeAncestorKeys<
  T extends {
    value?: string | number | undefined;
    key?: string | number | undefined;
    id?: string | undefined;
    label?: string | undefined;
    title?: string | undefined;
    children?: T[] | undefined;
  },
>(
  nodes: readonly T[],
  query: string,
  matcher?: (node: T, query: string) => boolean,
): Array<string | number> {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const ancestors: Array<string | number> = [];
  const seen = new Set<string | number>();

  function walk(list: readonly T[]): boolean {
    let anyMatched = false;
    for (const node of list) {
      const selfMatch = matcher
        ? matcher(node, query)
        : (node.label ?? node.title ?? '').toLowerCase().includes(q);
      const childMatch = node.children?.length ? walk(node.children) : false;
      if (childMatch) {
        const nodeKey = node.value ?? node.key ?? node.id;
        if (nodeKey !== undefined && !seen.has(nodeKey)) {
          seen.add(nodeKey);
          ancestors.push(nodeKey);
        }
      }
      if (selfMatch || childMatch) anyMatched = true;
    }
    return anyMatched;
  }

  walk(nodes);
  return ancestors;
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
      if (parentKey !== undefined && parentKey !== key) parentByKey.set(key, parentKey);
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
