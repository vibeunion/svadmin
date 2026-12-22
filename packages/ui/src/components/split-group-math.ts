export interface SplitGroupPaneSpec {
  readonly id: string;
  readonly label?: string | undefined;
  readonly defaultRatio?: number | undefined;
  readonly minRatio?: number | undefined;
  readonly maxRatio?: number | undefined;
  readonly minPx?: number | undefined;
  readonly collapsible?: boolean | undefined;
}

const EPSILON = 1e-9;

function roundRatio(val: number): number {
  return Math.round(val * 1_000_000) / 1_000_000;
}

function at(arr: readonly number[], idx: number, fallback = 0): number {
  return arr[idx] ?? fallback;
}

export function resolveEffectiveMinRatios(
  panes: readonly SplitGroupPaneSpec[],
  containerSizePx?: number,
): number[] {
  if (panes.length === 0) return [];
  const rawMins = panes.map((pane) => {
    const baseMin =
      typeof pane.minRatio === 'number' && Number.isFinite(pane.minRatio)
        ? Math.max(0, pane.minRatio)
        : 0.05;
    if (
      containerSizePx &&
      containerSizePx > 0 &&
      typeof pane.minPx === 'number' &&
      Number.isFinite(pane.minPx) &&
      pane.minPx >= 0
    ) {
      return Math.max(baseMin, pane.minPx / containerSizePx);
    }
    return baseMin;
  });

  const minSum = rawMins.reduce((acc, v) => acc + v, 0);
  if (minSum <= 1 - EPSILON) return rawMins;
  return minSum > 0 ? rawMins.map((v) => (v / minSum) * 0.98) : panes.map(() => 0);
}

export function resolveEffectiveMaxRatios(
  panes: readonly SplitGroupPaneSpec[],
  minRatios: readonly number[],
): number[] {
  return panes.map((pane, idx) => {
    const minR = minRatios[idx] ?? 0;
    const rawMax =
      typeof pane.maxRatio === 'number' && Number.isFinite(pane.maxRatio)
        ? Math.min(1, Math.max(minR, pane.maxRatio))
        : 1;
    return Math.max(minR, rawMax);
  });
}

/**
 * 将任意正权重数组归一化为严格满足 `sum === 1.0` 且遵守 `[minRatio, maxRatio]` 区间约束的比例向量。
 */
export function normalizeSplitRatios(
  weights: readonly number[],
  count: number,
  minRatios?: readonly number[],
  maxRatios?: readonly number[],
): number[] {
  if (count <= 0) return [];
  if (count === 1) return [1];

  const mins = Array.from({ length: count }, (_, i) => {
    const m = minRatios?.[i];
    return typeof m === 'number' && Number.isFinite(m) && m >= 0 ? m : 0;
  });
  const minSum = mins.reduce((a, b) => a + b, 0);
  const safeMins = minSum > 1 ? mins.map((m) => m / minSum) : mins;

  const maxs = Array.from({ length: count }, (_, i) => {
    const mx = maxRatios?.[i];
    const lo = at(safeMins, i);
    return typeof mx === 'number' && Number.isFinite(mx) ? Math.max(lo, Math.min(1, mx)) : 1;
  });

  const sanitized = Array.from({ length: count }, (_, i) => {
    const w = weights[i];
    return typeof w === 'number' && Number.isFinite(w) && w >= 0 ? w : 1 / count;
  });
  const rawTotal = sanitized.reduce((a, b) => a + b, 0);
  const out =
    rawTotal > EPSILON
      ? sanitized.map((w) => w / rawTotal)
      : Array.from({ length: count }, () => 1 / count);

  const locked = new Uint8Array(count);
  for (let pass = 0; pass < count * 2; pass += 1) {
    let changed = false;
    for (let i = 0; i < count; i += 1) {
      if (locked[i]) continue;
      const cur = at(out, i);
      const lo = at(safeMins, i);
      const hi = at(maxs, i, 1);
      if (cur < lo - EPSILON) {
        out[i] = lo;
        locked[i] = 1;
        changed = true;
      } else if (cur > hi + EPSILON) {
        out[i] = hi;
        locked[i] = 1;
        changed = true;
      }
    }
    const lockedSum = out.reduce((acc, v, idx) => (locked[idx] ? acc + v : acc), 0);
    const freeIndices: number[] = [];
    let freeSum = 0;
    for (let i = 0; i < count; i += 1) {
      if (!locked[i]) {
        freeIndices.push(i);
        freeSum += at(out, i);
      }
    }
    if (freeIndices.length === 0) break;
    const remaining = Math.max(0, 1 - lockedSum);
    if (freeSum > EPSILON) {
      for (const idx of freeIndices) {
        out[idx] = (at(out, idx) / freeSum) * remaining;
      }
    } else {
      const share = remaining / freeIndices.length;
      for (const idx of freeIndices) {
        out[idx] = share;
      }
    }
    if (!changed) break;
  }

  const rounded = out.map(roundRatio);
  let sumExceptLast = 0;
  let adjustIdx = count - 1;
  for (let i = count - 1; i >= 0; i -= 1) {
    if (!locked[i]) {
      adjustIdx = i;
      break;
    }
  }
  for (let i = 0; i < count; i += 1) {
    if (i !== adjustIdx) sumExceptLast += at(rounded, i);
  }
  rounded[adjustIdx] = roundRatio(Math.max(0, 1 - sumExceptLast));
  return rounded;
}

export interface DragSplitSeparatorOptions {
  readonly ratios: readonly number[];
  readonly gutterIndex: number;
  readonly deltaRatio: number;
  readonly minRatios?: readonly number[] | undefined;
  readonly maxRatios?: readonly number[] | undefined;
  /** 开启后，当相邻面板触达最小宽度时继续向同侧后续面板级联推挤 */
  readonly cascade?: boolean | undefined;
}

/**
 * 拖动第 `gutterIndex` 条分隔线移动 `deltaRatio`（归一化比例增量），严格维持全局 `sum === 1.0`。
 */
export function dragSplitSeparator(options: DragSplitSeparatorOptions): number[] {
  const { ratios, gutterIndex, deltaRatio, minRatios, maxRatios, cascade = false } = options;
  const count = ratios.length;
  if (count < 2 || gutterIndex < 0 || gutterIndex >= count - 1 || !Number.isFinite(deltaRatio)) {
    return normalizeSplitRatios(ratios, count, minRatios, maxRatios);
  }
  if (Math.abs(deltaRatio) <= EPSILON) {
    return [...ratios];
  }

  const next = [...ratios];
  const mins = Array.from({ length: count }, (_, i) => Math.max(0, minRatios?.[i] ?? 0));
  const maxs = Array.from({ length: count }, (_, i) =>
    Math.max(at(mins, i), Math.min(1, maxRatios?.[i] ?? 1)),
  );

  if (!cascade) {
    const leftIdx = gutterIndex;
    const rightIdx = gutterIndex + 1;
    const pairSum = at(next, leftIdx) + at(next, rightIdx);
    const minLeft = Math.max(at(mins, leftIdx), pairSum - at(maxs, rightIdx, 1));
    const maxLeft = Math.min(at(maxs, leftIdx, 1), pairSum - at(mins, rightIdx));
    const clampedLeft = Math.max(minLeft, Math.min(maxLeft, at(next, leftIdx) + deltaRatio));
    next[leftIdx] = roundRatio(clampedLeft);
    next[rightIdx] = roundRatio(Math.max(0, pairSum - at(next, leftIdx)));
    return next;
  }

  if (deltaRatio > 0) {
    let growRoom = 0;
    for (let i = gutterIndex; i >= 0; i -= 1) {
      growRoom += Math.max(0, at(maxs, i, 1) - at(next, i));
    }
    let shrinkRoom = 0;
    for (let j = gutterIndex + 1; j < count; j += 1) {
      shrinkRoom += Math.max(0, at(next, j) - at(mins, j));
    }
    const actualDelta = Math.min(deltaRatio, growRoom, shrinkRoom);
    let toGrow = actualDelta;
    for (let i = gutterIndex; i >= 0 && toGrow > EPSILON; i -= 1) {
      const cap = Math.max(0, at(maxs, i, 1) - at(next, i));
      const step = Math.min(cap, toGrow);
      next[i] = at(next, i) + step;
      toGrow -= step;
    }
    let toShrink = actualDelta;
    for (let j = gutterIndex + 1; j < count && toShrink > EPSILON; j += 1) {
      const cap = Math.max(0, at(next, j) - at(mins, j));
      const step = Math.min(cap, toShrink);
      next[j] = at(next, j) - step;
      toShrink -= step;
    }
  } else {
    const absDelta = -deltaRatio;
    let shrinkLeftRoom = 0;
    for (let i = gutterIndex; i >= 0; i -= 1) {
      shrinkLeftRoom += Math.max(0, at(next, i) - at(mins, i));
    }
    let growRightRoom = 0;
    for (let j = gutterIndex + 1; j < count; j += 1) {
      growRightRoom += Math.max(0, at(maxs, j, 1) - at(next, j));
    }
    const actualDelta = Math.min(absDelta, shrinkLeftRoom, growRightRoom);
    let toShrink = actualDelta;
    for (let i = gutterIndex; i >= 0 && toShrink > EPSILON; i -= 1) {
      const cap = Math.max(0, at(next, i) - at(mins, i));
      const step = Math.min(cap, toShrink);
      next[i] = at(next, i) - step;
      toShrink -= step;
    }
    let toGrow = actualDelta;
    for (let j = gutterIndex + 1; j < count && toGrow > EPSILON; j += 1) {
      const cap = Math.max(0, at(maxs, j, 1) - at(next, j));
      const step = Math.min(cap, toGrow);
      next[j] = at(next, j) + step;
      toGrow -= step;
    }
  }

  return normalizeSplitRatios(next, count, mins, maxs);
}
