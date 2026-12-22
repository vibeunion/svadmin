import type { TreeNode as UiTreeNode } from './Tree.svelte';

export interface CascaderOption {
  value?: string | number;
  key?: string | number;
  label?: string;
  title?: string;
  children?: CascaderOption[];
  hasChildren?: boolean;
  disabled?: boolean;
  isLeaf?: boolean;
  [key: string]: unknown;
}

export type CascaderPath = (string | number)[];

export interface CascaderLoadedChildren {
  node: CascaderOption;
  children: CascaderOption[];
}

export interface CascaderSearchLeaf {
  path: CascaderPath;
  labels: string[];
  disabled: boolean;
}

/** 归一化后的节点值：宿主可以用 value 或 key，缺省时退化为空串。 */
export function cascaderNodeValue(option: CascaderOption): string | number {
  return option.value ?? option.key ?? '';
}

/** hasChildren 只表达“是否应展开子列”，不保证 children 已存在（异步懒加载）。 */
export function cascaderHasChildren(option: CascaderOption | undefined): boolean {
  if (!option || option.isLeaf) return false;
  if (option.hasChildren !== undefined) return option.hasChildren;
  if (option.isLeaf === false) return true;
  return Boolean(option.children && option.children.length > 0);
}

/** 路径身份：不同父级下允许出现相同 value，加载状态必须按完整路径隔离。 */
export function cascaderPathId(path: CascaderPath): string {
  return JSON.stringify(path);
}

export function cascaderPathFromId(id: string): CascaderPath {
  return JSON.parse(id) as CascaderPath;
}

export function isSameCascaderPath(left: CascaderPath, right: CascaderPath): boolean {
  return left.length === right.length && left.every((value, index) => Object.is(value, right[index]));
}

export function resolveCascaderOptionsForPath(
  rootOptions: CascaderOption[],
  path: CascaderPath,
): CascaderOption[] {
  const result: CascaderOption[] = [];
  let currentLevel = rootOptions;
  for (const val of path) {
    const found = currentLevel.find((o) => o.value === val);
    if (!found) break;
    result.push(found);
    if (!cascaderHasChildren(found) || !found.children) break;
    currentLevel = found.children;
  }
  return result;
}

export function isCascaderNodeUnavailable(
  rootOptions: CascaderOption[],
  disabled: boolean,
  node: CascaderOption,
  path: CascaderPath,
): boolean {
  if (disabled || node.disabled === true) return true;
  const ancestors = resolveCascaderOptionsForPath(rootOptions, path.slice(0, -1));
  return ancestors.length !== path.length - 1 || ancestors.some((ancestor) => ancestor.disabled);
}

export function mergeCascaderLoadedChildren(
  nodes: CascaderOption[],
  prefix: CascaderPath,
  loadedChildren: ReadonlyMap<string, CascaderLoadedChildren>,
): CascaderOption[] {
  let changed = false;
  const next = nodes.map((node) => {
    const path = [...prefix, cascaderNodeValue(node)];
    const entry = loadedChildren.get(cascaderPathId(path));
    const applyLoaded = node.children === undefined && node.isLeaf !== true && !!entry && entry.node === node;
    const children = applyLoaded ? entry.children : node.children;
    const mergedChildren = children ? mergeCascaderLoadedChildren(children, path, loadedChildren) : undefined;
    if (children === node.children && mergedChildren === children) return node;
    changed = true;
    const { children: _nodeChildren, ...nodeWithoutChildren } = node;
    return {
      ...nodeWithoutChildren,
      ...(mergedChildren !== undefined ? { children: mergedChildren } : {}),
      ...(applyLoaded && entry ? { hasChildren: entry.children.length > 0 } : {}),
    };
  });
  return changed ? next : nodes;
}

export function buildCascaderColumns(
  rootOptions: CascaderOption[],
  activePath: CascaderPath,
): CascaderOption[][] {
  const cols: CascaderOption[][] = [rootOptions];
  let currentOptions = rootOptions;
  for (const val of activePath) {
    const selectedOpt = currentOptions.find((o) => o.value === val);
    if (!selectedOpt || !cascaderHasChildren(selectedOpt)) break;
    cols.push(selectedOpt.children ?? []);
    if (!selectedOpt.children) break;
    currentOptions = selectedOpt.children;
  }
  return cols;
}

export function toCascaderTreeNode(path: CascaderPath, option: CascaderOption): UiTreeNode {
  const nodePath = [...path, cascaderNodeValue(option)];
  const children = option.children?.map((child) => toCascaderTreeNode(nodePath, child));
  return {
    id: cascaderPathId(nodePath),
    label: option.label ?? String(cascaderNodeValue(option)),
    ...(children === undefined ? {} : { children }),
    ...(option.disabled === true ? { disabled: true } : {}),
    ...(option.isLeaf === true ? { isLeaf: true } : {}),
    ...(cascaderHasChildren(option) && children === undefined ? { hasChildren: true } : {}),
  };
}

export function collectCascaderSearchExpandedKeys(items: UiTreeNode[]): string[] {
  const ids: string[] = [];
  const walk = (nodes: UiTreeNode[]) => {
    for (const node of nodes) {
      if (node.children?.length && node.id !== undefined) {
        ids.push(node.id);
        walk(node.children);
      }
    }
  };
  walk(items);
  return ids;
}

export function collectCascaderSearchLeaves(
  rootOptions: CascaderOption[],
  searchTerm: string,
  separator: string,
): CascaderSearchLeaf[] {
  const leaves: CascaderSearchLeaf[] = [];
  const walk = (items: CascaderOption[], prefix: CascaderPath, labels: string[]) => {
    for (const item of items) {
      const path = [...prefix, cascaderNodeValue(item)];
      const nextLabels = [...labels, item.label ?? String(cascaderNodeValue(item))];
      if (!cascaderHasChildren(item)) leaves.push({ path, labels: nextLabels, disabled: item.disabled === true });
      else if (item.children) walk(item.children, path, nextLabels);
    }
  };
  walk(rootOptions, [], []);
  const term = searchTerm.trim().toLowerCase();
  return leaves.filter((leaf) => !term || leaf.labels.join(separator).toLowerCase().includes(term));
}

export function computeCascaderOptionCheckState(
  option: CascaderOption,
  path: CascaderPath,
  expandedCheckedPathIds: ReadonlySet<string>,
  checkStrictly: boolean,
): 'checked' | 'half' | 'none' {
  const id = cascaderPathId(path);
  if (checkStrictly || !option.children?.length) {
    return expandedCheckedPathIds.has(id) ? 'checked' : 'none';
  }
  const enabledChildren = option.children.filter((child) => !child.disabled);
  if (enabledChildren.length === 0) {
    return expandedCheckedPathIds.has(id) ? 'checked' : 'none';
  }
  const states = enabledChildren.map((child) =>
    computeCascaderOptionCheckState(child, [...path, cascaderNodeValue(child)], expandedCheckedPathIds, checkStrictly),
  );
  if (states.every((s) => s === 'checked')) return 'checked';
  if (states.some((s) => s !== 'none')) return 'half';
  return expandedCheckedPathIds.has(id) ? 'checked' : 'none';
}

export function collectCascaderSubtreePaths(option: CascaderOption, basePath: CascaderPath): CascaderPath[] {
  const result: CascaderPath[] = [basePath];
  for (const child of option.children ?? []) {
    if (child.disabled) continue;
    result.push(...collectCascaderSubtreePaths(child, [...basePath, cascaderNodeValue(child)]));
  }
  return result;
}

export function computeNextCascadedPathIds(
  rootOptions: CascaderOption[],
  option: CascaderOption,
  path: CascaderPath,
  expandedCheckedPathIds: ReadonlySet<string>,
): string[] {
  const nextSet = new Set(expandedCheckedPathIds);
  const currentState = computeCascaderOptionCheckState(option, path, expandedCheckedPathIds, false);
  const subtree = collectCascaderSubtreePaths(option, path);
  if (currentState === 'checked') {
    for (const subPath of subtree) nextSet.delete(cascaderPathId(subPath));
    for (let len = path.length - 1; len >= 1; len -= 1) {
      nextSet.delete(cascaderPathId(path.slice(0, len)));
    }
  } else {
    for (const subPath of subtree) nextSet.add(cascaderPathId(subPath));
    nextSet.add(cascaderPathId(path));
    for (let len = path.length - 1; len >= 1; len -= 1) {
      const ancestorPath = path.slice(0, len);
      const ancestorNode = resolveCascaderOptionsForPath(rootOptions, ancestorPath).at(-1);
      const enabledChildren = (ancestorNode?.children ?? []).filter((c) => !c.disabled);
      if (
        enabledChildren.length > 0 &&
        enabledChildren.every((c) => nextSet.has(cascaderPathId([...ancestorPath, cascaderNodeValue(c)])))
      ) {
        nextSet.add(cascaderPathId(ancestorPath));
      }
    }
  }
  return Array.from(nextSet);
}
