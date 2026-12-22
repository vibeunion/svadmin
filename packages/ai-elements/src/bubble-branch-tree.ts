/**
 * Conversation branch tree manager for editable turns and lossless sibling toggling.
 *
 * Every turn stores its own immutable prompt/content and keeps its child edges intact, so
 * forking an edited turn creates a sibling branch under the same parent while the original
 * downstream conversation path remains reachable when switching `< 1 / N >` siblings.
 */

export interface BranchTreeTurn {
  readonly id: string;
  readonly parentId: string | null;
  prompt: string;
  content: string;
  createdAt: number;
  status?: string;
  readonly childIds: string[];
}

export interface BranchTreeSeedTurn {
  readonly id: string;
  readonly parentId?: string | null;
  readonly prompt: string;
  readonly content?: string;
  readonly createdAt?: number;
  readonly status?: string;
}

export interface ConversationBranchTree {
  readonly turns: Map<string, BranchTreeTurn>;
  readonly rootIds: string[];
  activeLeafId: string | null;
  nextSequence: number;
}

export interface BranchSiblingStatus {
  readonly currentIndex: number;
  readonly totalSiblings: number;
  readonly branchIds: readonly string[];
}

export type BranchSwitchDirection = 'next' | 'previous' | number;

function normalizeSeed(
  seed?: readonly BranchTreeSeedTurn[] | { readonly turns?: readonly BranchTreeSeedTurn[]; readonly activeLeafId?: string | null },
): { readonly turns: readonly BranchTreeSeedTurn[]; readonly activeLeafId: string | null | undefined } {
  if (!seed) return { turns: [], activeLeafId: undefined };
  if (Array.isArray(seed)) return { turns: seed as readonly BranchTreeSeedTurn[], activeLeafId: undefined };
  const seedRecord = seed as { readonly turns?: readonly BranchTreeSeedTurn[]; readonly activeLeafId?: string | null };
  return { turns: seedRecord.turns ?? [], activeLeafId: seedRecord.activeLeafId };
}

function resolveDeepestLeaf(tree: ConversationBranchTree, startId: string): string {
  let cursor = startId;
  const guard = new Set<string>();
  while (!guard.has(cursor)) {
    guard.add(cursor);
    const node = tree.turns.get(cursor);
    const children = node?.childIds ?? [];
    if (children.length === 0) return cursor;
    const nextId = children[children.length - 1];
    if (!nextId) return cursor;
    cursor = nextId;
  }
  return cursor;
}

function getSiblingIds(tree: ConversationBranchTree, turnId: string): readonly string[] {
  const node = tree.turns.get(turnId);
  if (!node) return [];
  if (node.parentId === null) return tree.rootIds;
  const parent = tree.turns.get(node.parentId);
  return parent?.childIds ?? [];
}

function getActivePathIds(tree: ConversationBranchTree): readonly string[] {
  const path: string[] = [];
  let cursor = tree.activeLeafId ?? defaultLeafId(tree);
  const guard = new Set<string>();
  while (cursor && !guard.has(cursor)) {
    guard.add(cursor);
    const node = tree.turns.get(cursor);
    if (!node) break;
    path.push(node.id);
    cursor = node.parentId;
  }
  return path.reverse();
}

function defaultLeafId(tree: ConversationBranchTree): string | null {
  const lastRoot = tree.rootIds[tree.rootIds.length - 1];
  if (!lastRoot) return null;
  return resolveDeepestLeaf(tree, lastRoot);
}

/** Creates a mutable branch tree controller from an optional seed list. */
export function createConversationBranchTree(
  seed?: readonly BranchTreeSeedTurn[] | { readonly turns?: readonly BranchTreeSeedTurn[]; readonly activeLeafId?: string | null },
): ConversationBranchTree {
  const normalized = normalizeSeed(seed);
  const tree: ConversationBranchTree = {
    turns: new Map<string, BranchTreeTurn>(),
    rootIds: [],
    activeLeafId: normalized.activeLeafId ?? null,
    nextSequence: 1,
  };

  for (const item of normalized.turns) {
    tree.turns.set(item.id, {
      id: item.id,
      parentId: item.parentId ?? null,
      prompt: item.prompt,
      content: item.content ?? '',
      createdAt: item.createdAt ?? Date.now(),
      ...(item.status !== undefined ? { status: item.status } : {}),
      childIds: [],
    });
  }

  for (const item of normalized.turns) {
    const node = tree.turns.get(item.id);
    if (!node) continue;
    if (node.parentId === null) {
      tree.rootIds.push(node.id);
    } else {
      const parent = tree.turns.get(node.parentId);
      if (parent) parent.childIds.push(node.id);
      else tree.rootIds.push(node.id);
    }
  }

  if (!tree.activeLeafId && tree.rootIds.length > 0) {
    tree.activeLeafId = defaultLeafId(tree);
  }
  return tree;
}

/**
 * Forks an edited turn into a new sibling under the same parent and activates the new branch.
 * The original turn and its complete downstream child chain stay untouched for lossless toggling.
 */
export function forkTurnOnEdit(
  tree: ConversationBranchTree,
  turnId: string,
  editedPrompt: string,
  contentOrOptions?: string | { readonly content?: string; readonly createdAt?: number; readonly status?: string },
): BranchTreeTurn {
  const original = tree.turns.get(turnId);
  if (!original) {
    throw new Error(`Cannot fork unknown turn: ${turnId}`);
  }

  const parentId = original.parentId;
  const siblings = parentId === null ? tree.rootIds : (tree.turns.get(parentId)?.childIds ?? []);
  let forkId = `${turnId}-branch-${tree.nextSequence}`;
  while (tree.turns.has(forkId)) {
    tree.nextSequence += 1;
    forkId = `${turnId}-branch-${tree.nextSequence}`;
  }
  tree.nextSequence += 1;

  const options = typeof contentOrOptions === 'string'
    ? { content: contentOrOptions }
    : (contentOrOptions ?? {});

  const fork: BranchTreeTurn = {
    id: forkId,
    parentId,
    prompt: editedPrompt,
    content: options.content ?? '',
    createdAt: options.createdAt ?? Date.now(),
    ...(options.status !== undefined ? { status: options.status } : {}),
    childIds: [],
  };
  tree.turns.set(forkId, fork);

  const originalIndex = siblings.indexOf(turnId);
  if (parentId === null) {
    if (originalIndex >= 0) tree.rootIds.splice(originalIndex + 1, 0, forkId);
    else tree.rootIds.push(forkId);
  } else {
    const parent = tree.turns.get(parentId);
    if (parent) {
      if (originalIndex >= 0) parent.childIds.splice(originalIndex + 1, 0, forkId);
      else parent.childIds.push(forkId);
    }
  }

  tree.activeLeafId = resolveDeepestLeaf(tree, forkId);
  return fork;
}

/**
 * Returns sibling navigation status for a turn group.
 * `currentIndex` reflects whichever sibling lies on the active root-to-leaf path.
 */
export function getBranchSiblingStatus(
  tree: ConversationBranchTree,
  turnId: string,
): BranchSiblingStatus {
  const branchIds = getSiblingIds(tree, turnId);
  if (branchIds.length === 0) {
    return { currentIndex: -1, totalSiblings: 0, branchIds: [] };
  }
  const activePath = new Set(getActivePathIds(tree));
  const activeSiblingId = branchIds.find((id) => activePath.has(id));
  const currentIndex = activeSiblingId === undefined ? branchIds.indexOf(turnId) : branchIds.indexOf(activeSiblingId);
  return {
    currentIndex: currentIndex < 0 ? 0 : currentIndex,
    totalSiblings: branchIds.length,
    branchIds: [...branchIds],
  };
}

/**
 * Switches the active path to a sibling branch (`next`, `previous`, or numeric delta)
 * while preserving each branch's downstream turns. Returns the new active turn id.
 */
export function switchBranchSibling(
  tree: ConversationBranchTree,
  turnId: string,
  direction: BranchSwitchDirection = 'next',
): string | null {
  const branchIds = getSiblingIds(tree, turnId);
  if (branchIds.length === 0) return null;
  const status = getBranchSiblingStatus(tree, turnId);
  const delta = direction === 'next' ? 1 : direction === 'previous' ? -1 : direction;
  const nextIndex = ((status.currentIndex + delta) % branchIds.length + branchIds.length) % branchIds.length;
  const targetId = branchIds[nextIndex];
  if (!targetId) return null;
  tree.activeLeafId = resolveDeepestLeaf(tree, targetId);
  return tree.activeLeafId;
}

/** Switches directly to a known sibling id and activates its deepest preserved descendant. */
export function selectBranchSibling(
  tree: ConversationBranchTree,
  turnId: string,
  targetBranchId: string,
): string | null {
  const branchIds = getSiblingIds(tree, turnId);
  if (!branchIds.includes(targetBranchId)) return null;
  tree.activeLeafId = resolveDeepestLeaf(tree, targetBranchId);
  return tree.activeLeafId;
}

/** Returns the active transcript ordered from root turn to active leaf. */
export function getActiveBranchTranscript(tree: ConversationBranchTree): readonly BranchTreeTurn[] {
  const ids = getActivePathIds(tree);
  const transcript: BranchTreeTurn[] = [];
  for (const id of ids) {
    const node = tree.turns.get(id);
    if (node) transcript.push(node);
  }
  return transcript;
}

/** Returns all direct children of a given turn id (or roots when `turnId` is null). */
export function getChildTurnIds(tree: ConversationBranchTree, turnId: string | null): readonly string[] {
  if (turnId === null) return [...tree.rootIds];
  return [...(tree.turns.get(turnId)?.childIds ?? [])];
}
