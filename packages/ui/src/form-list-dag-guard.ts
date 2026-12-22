/**
 * Dynamic `FormList` Stable Row-Key Error Remapping, Cross-Field `dependencies` 3-Color DFS
 * Cycle Guard, and Cancellable Async Field Validation Coordinator (`@svadmin/ui` — Horizon-8 `h8-6`).
 */

/**
 * Maintains stable internal row IDs across array drag-reorders, insertions, and removals so
 * validation errors, touched flags, and component local state never stick to stale numeric indices.
 */
export function createStableFormListKeyTracker<T = unknown>(prefix = 'row') {
  const objectKeyMap = new WeakMap<object, string>();
  let primitiveKeys: string[] = [];
  let sequence = 0;

  function allocateKey(): string {
    sequence += 1;
    return `${prefix}_${sequence}`;
  }

  return {
    getKeys(items: readonly T[]): readonly string[] {
      const nextPrimitiveKeys: string[] = [];
      const result: string[] = [];
      for (let i = 0; i < items.length; i += 1) {
        const item = items[i];
        if (item !== null && typeof item === 'object') {
          let key = objectKeyMap.get(item as object);
          if (!key) {
            key = allocateKey();
            objectKeyMap.set(item as object, key);
          }
          result.push(key);
          nextPrimitiveKeys.push(key);
        } else {
          const existing = primitiveKeys[i] ?? allocateKey();
          nextPrimitiveKeys.push(existing);
          result.push(existing);
        }
      }
      primitiveKeys = nextPrimitiveKeys;
      return result;
    },
    notifyMove(fromIndex: number, toIndex: number): void {
      if (
        fromIndex === toIndex ||
        fromIndex < 0 ||
        toIndex < 0 ||
        fromIndex >= primitiveKeys.length ||
        toIndex >= primitiveKeys.length
      ) {
        return;
      }
      const copy = [...primitiveKeys];
      const [moved] = copy.splice(fromIndex, 1);
      if (moved !== undefined) {
        copy.splice(toIndex, 0, moved);
        primitiveKeys = copy;
      }
    },
    notifyRemove(index: number): void {
      if (index >= 0 && index < primitiveKeys.length) {
        primitiveKeys = primitiveKeys.filter((_, idx) => idx !== index);
      }
    },
  };
}

function escapeRegExp(literal: string): string {
  return literal.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');
}

function parseListIndexedPath(
  fullPath: string,
  listName: string,
): { readonly index: number; readonly rest: string; readonly bracketSyntax: boolean } | null {
  const dotRe = new RegExp(`^${escapeRegExp(listName)}\\.(\\d+)(\\.|$)(.*)$`, 'u');
  const dotMatch = dotRe.exec(fullPath);
  if (dotMatch?.[1] !== undefined) {
    const idx = Number(dotMatch[1]);
    const sep = dotMatch[2] ?? '';
    const tail = dotMatch[3] ?? '';
    return { index: idx, rest: `${sep}${tail}`, bracketSyntax: false };
  }

  const bracketRe = new RegExp(`^${escapeRegExp(listName)}\\[(\\d+)\\](.*)$`, 'u');
  const bracketMatch = bracketRe.exec(fullPath);
  if (bracketMatch?.[1] !== undefined) {
    return {
      index: Number(bracketMatch[1]),
      rest: bracketMatch[2] ?? '',
      bracketSyntax: true,
    };
  }
  return null;
}

function formatListIndexedPath(
  listName: string,
  newIndex: number,
  rest: string,
  bracketSyntax: boolean,
): string {
  return bracketSyntax ? `${listName}[${newIndex}]${rest}` : `${listName}.${newIndex}${rest}`;
}

/**
 * Atomically re-indexes field validation error/warning/touched maps (`items.0.price` or `items[0].price`)
 * when an item in `listName` moves from `fromIndex` to `toIndex`.
 */
export function remapIndexedFieldErrorsOnMove<TValue>(
  errorMap: Readonly<Record<string, TValue>>,
  listName: string,
  fromIndex: number,
  toIndex: number,
): Record<string, TValue> {
  if (!listName || fromIndex === toIndex || fromIndex < 0 || toIndex < 0) {
    return { ...errorMap };
  }
  const next: Record<string, TValue> = {};
  for (const [path, val] of Object.entries(errorMap)) {
    const parsed = parseListIndexedPath(path, listName);
    if (!parsed) {
      next[path] = val;
      continue;
    }
    let mappedIdx = parsed.index;
    if (parsed.index === fromIndex) {
      mappedIdx = toIndex;
    } else if (fromIndex < toIndex && parsed.index > fromIndex && parsed.index <= toIndex) {
      mappedIdx = parsed.index - 1;
    } else if (toIndex < fromIndex && parsed.index >= toIndex && parsed.index < fromIndex) {
      mappedIdx = parsed.index + 1;
    }
    next[formatListIndexedPath(listName, mappedIdx, parsed.rest, parsed.bracketSyntax)] = val;
  }
  return next;
}

/**
 * Atomically shifts field validation error keys down by 1 and drops deleted-row entries
 * when `removedIndex` is removed from `listName`.
 */
export function remapIndexedFieldErrorsOnRemove<TValue>(
  errorMap: Readonly<Record<string, TValue>>,
  listName: string,
  removedIndex: number,
): Record<string, TValue> {
  if (!listName || removedIndex < 0) return { ...errorMap };
  const next: Record<string, TValue> = {};
  for (const [path, val] of Object.entries(errorMap)) {
    const parsed = parseListIndexedPath(path, listName);
    if (!parsed) {
      next[path] = val;
      continue;
    }
    if (parsed.index === removedIndex) continue;
    const mappedIdx = parsed.index > removedIndex ? parsed.index - 1 : parsed.index;
    next[formatListIndexedPath(listName, mappedIdx, parsed.rest, parsed.bracketSyntax)] = val;
  }
  return next;
}

export interface FormDependencyCycleReport {
  readonly hasCycle: boolean;
  readonly cyclePaths: readonly (readonly string[])[];
  readonly topologicalOrder: readonly string[];
}

/**
 * O(V + E) 3-color DFS cycle detector & topological sorter for cross-field `dependencies` graphs.
 * Prevents mutual dependencies (`A -> B -> A`) from triggering infinite reactive re-validation loops.
 */
export function detectFormDependencyCycles(
  dependencyGraph: Readonly<Record<string, readonly string[]>>,
): FormDependencyCycleReport {
  // 0 = unvisited, 1 = visiting (in active DFS stack), 2 = visited
  const color = new Map<string, 0 | 1 | 2>();
  const stack: string[] = [];
  const cyclePaths: Array<readonly string[]> = [];
  const topologicalOrder: string[] = [];

  const nodes = new Set<string>(Object.keys(dependencyGraph));
  for (const deps of Object.values(dependencyGraph)) {
    for (const d of deps) nodes.add(d);
  }

  function dfs(node: string): void {
    color.set(node, 1);
    stack.push(node);
    const neighbors = dependencyGraph[node] ?? [];
    for (const dep of neighbors) {
      const depState = color.get(dep) ?? 0;
      if (depState === 1) {
        const cycleStart = stack.indexOf(dep);
        cyclePaths.push([...stack.slice(Math.max(0, cycleStart)), dep]);
      } else if (depState === 0) {
        dfs(dep);
      }
    }
    stack.pop();
    color.set(node, 2);
    topologicalOrder.push(node);
  }

  for (const node of nodes) {
    if ((color.get(node) ?? 0) === 0) {
      dfs(node);
    }
  }

  return {
    hasCycle: cyclePaths.length > 0,
    cyclePaths,
    topologicalOrder,
  };
}

export interface AsyncFieldValidationOutcome<TResult> {
  readonly stale: boolean;
  readonly result?: TResult;
}

/**
 * Coordinates per-field async validators using monotonic generation tokens + `AbortController`
 * so slow earlier network validations cancel immediately and can never overwrite newer field states.
 */
export function createAsyncValidationCoordinator() {
  const activeByField = new Map<string, { generation: number; controller: AbortController }>();

  return {
    async runFieldValidation<TResult>(
      fieldPath: string,
      validator: (signal: AbortSignal) => Promise<TResult>,
    ): Promise<AsyncFieldValidationOutcome<TResult>> {
      const prev = activeByField.get(fieldPath);
      prev?.controller.abort();
      const generation = (prev?.generation ?? 0) + 1;
      const controller = new AbortController();
      activeByField.set(fieldPath, { generation, controller });

      try {
        const result = await validator(controller.signal);
        const current = activeByField.get(fieldPath);
        if (!current || current.generation !== generation || controller.signal.aborted) {
          return { stale: true };
        }
        return { stale: false, result };
      } catch (err) {
        const current = activeByField.get(fieldPath);
        if (!current || current.generation !== generation || controller.signal.aborted) {
          return { stale: true };
        }
        throw err;
      }
    },
    cancelField(fieldPath: string): void {
      const entry = activeByField.get(fieldPath);
      if (entry) {
        entry.controller.abort();
        activeByField.delete(fieldPath);
      }
    },
    cancelAll(): void {
      for (const entry of activeByField.values()) {
        entry.controller.abort();
      }
      activeByField.clear();
    },
  };
}
