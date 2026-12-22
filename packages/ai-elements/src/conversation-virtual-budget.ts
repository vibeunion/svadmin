/**
 * Forward Variable-Height Conversation Virtualizer (Ctrl+F Safe), 32px User-Scroll-Up
 * Auto-Scroll Lock State Machine, and Live Context Window Token Budget Estimator
 * (`@svadmin/ai-elements` — Horizon-8 `h8-8`).
 */

import type { ChatMessage } from './contracts.js';

export interface VirtualConversationItemSlice<TItem> {
  readonly index: number;
  readonly key: string;
  readonly item: TItem;
  readonly offsetTopPx: number;
  readonly heightPx: number;
}

export interface VirtualConversationWindowResult<TItem> {
  readonly totalHeightPx: number;
  readonly topSpacerPx: number;
  readonly bottomSpacerPx: number;
  readonly startIndex: number;
  readonly endIndex: number;
  readonly visibleItems: readonly VirtualConversationItemSlice<TItem>[];
}

export interface ConversationVirtualizerOptions<TItem> {
  readonly estimatedItemHeightPx?: number;
  readonly overscan?: number;
  readonly gapPx?: number;
  readonly getItemKey?: (item: TItem, index: number) => string;
}

function lowerBoundPrefix(offsets: readonly number[], target: number): number {
  let lo = 0;
  let hi = offsets.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if ((offsets[mid] ?? 0) <= target) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

/**
 * Forward top-to-bottom variable-height virtualizer for 150–500+ turn agent conversations.
 * Avoids `flex-direction: column-reverse` so native browser Find-in-Page (`Ctrl+F`) and text
 * selection order remain strictly chronological.
 */
export function createConversationVirtualWindow<TItem = ChatMessage>(
  options: ConversationVirtualizerOptions<TItem> = {},
) {
  const defaultHeight = Math.max(24, options.estimatedItemHeightPx ?? 112);
  const overscan = Math.max(0, options.overscan ?? 4);
  const gapPx = Math.max(0, options.gapPx ?? 16);
  const keyFn =
    options.getItemKey ??
    ((item: TItem, index: number) => {
      if (item && typeof item === 'object' && 'id' in (item as Record<string, unknown>)) {
        const id = (item as { id?: unknown }).id;
        if (typeof id === 'string' || typeof id === 'number') return String(id);
      }
      return `msg_${index}`;
    });

  const measuredHeights = new Map<string, number>();

  return {
    recordMeasuredHeight(key: string, heightPx: number): boolean {
      if (!Number.isFinite(heightPx) || heightPx <= 0) return false;
      const rounded = Math.round(heightPx);
      const prev = measuredHeights.get(key);
      if (prev !== undefined && Math.abs(prev - rounded) < 1) return false;
      measuredHeights.set(key, rounded);
      return true;
    },
    getMeasuredHeight(key: string): number | undefined {
      return measuredHeights.get(key);
    },
    computeSlice(
      items: readonly TItem[],
      scrollTopPx: number,
      viewportHeightPx: number,
    ): VirtualConversationWindowResult<TItem> {
      const count = items.length;
      if (count === 0) {
        return {
          totalHeightPx: 0,
          topSpacerPx: 0,
          bottomSpacerPx: 0,
          startIndex: 0,
          endIndex: -1,
          visibleItems: [],
        };
      }

      const offsets = new Array<number>(count);
      const heights = new Array<number>(count);
      const keys = new Array<string>(count);
      let cursor = 0;

      for (let i = 0; i < count; i += 1) {
        const item = items[i] as TItem;
        const k = keyFn(item, i);
        const h = measuredHeights.get(k) ?? defaultHeight;
        keys[i] = k;
        offsets[i] = cursor;
        heights[i] = h;
        cursor += h + (i < count - 1 ? gapPx : 0);
      }

      const totalHeightPx = cursor;
      const safeScrollTop = Math.max(0, scrollTopPx);
      const safeViewport = Math.max(1, viewportHeightPx);

      const firstVisible = lowerBoundPrefix(offsets, safeScrollTop);
      const viewportBottom = safeScrollTop + safeViewport;
      let lastVisible = firstVisible;
      while (lastVisible + 1 < count && (offsets[lastVisible + 1] ?? 0) < viewportBottom) {
        lastVisible += 1;
      }

      const startIndex = Math.max(0, firstVisible - overscan);
      const endIndex = Math.min(count - 1, lastVisible + overscan);

      const visibleItems: VirtualConversationItemSlice<TItem>[] = [];
      for (let idx = startIndex; idx <= endIndex; idx += 1) {
        visibleItems.push({
          index: idx,
          key: keys[idx] ?? `msg_${idx}`,
          item: items[idx] as TItem,
          offsetTopPx: offsets[idx] ?? 0,
          heightPx: heights[idx] ?? defaultHeight,
        });
      }

      const topSpacerPx = offsets[startIndex] ?? 0;
      const endBottom = (offsets[endIndex] ?? 0) + (heights[endIndex] ?? defaultHeight);
      const bottomSpacerPx = Math.max(0, totalHeightPx - endBottom);

      return {
        totalHeightPx,
        topSpacerPx,
        bottomSpacerPx,
        startIndex,
        endIndex,
        visibleItems,
      };
    },
    clear(): void {
      measuredHeights.clear();
    },
  };
}

export interface ConversationScrollLockInput {
  readonly scrollTop: number;
  readonly scrollHeight: number;
  readonly clientHeight: number;
  readonly prevScrollTop?: number;
  readonly wheelDeltaY?: number;
  readonly wasPinned?: boolean;
  readonly bottomThresholdPx?: number;
}

export interface ConversationScrollLockVerdict {
  readonly isPinnedToBottom: boolean;
  readonly distanceFromBottomPx: number;
  readonly showJumpToLatestPill: boolean;
}

/**
 * Evaluates smart auto-scroll locking for streaming conversations:
 * - Unlocks immediately when the user scrolls upward (`wheelDeltaY < 0` or `scrollTop < prevScrollTop - 2`);
 * - Re-locks automatically once within `bottomThresholdPx` (default `32px`) of the bottom.
 */
export function evaluateConversationScrollLock(
  input: ConversationScrollLockInput,
): ConversationScrollLockVerdict {
  const threshold = Math.max(4, input.bottomThresholdPx ?? 32);
  const distance = Math.max(0, input.scrollHeight - input.scrollTop - input.clientHeight);

  if (typeof input.wheelDeltaY === 'number' && input.wheelDeltaY < 0) {
    return {
      isPinnedToBottom: false,
      distanceFromBottomPx: distance,
      showJumpToLatestPill: distance > threshold,
    };
  }

  if (
    typeof input.prevScrollTop === 'number' &&
    input.scrollTop < input.prevScrollTop - 2 &&
    distance > threshold
  ) {
    return {
      isPinnedToBottom: false,
      distanceFromBottomPx: distance,
      showJumpToLatestPill: true,
    };
  }

  const isPinned = distance <= threshold;
  return {
    isPinnedToBottom: isPinned,
    distanceFromBottomPx: distance,
    showJumpToLatestPill: !isPinned,
  };
}

export type ContextTokenBudgetStatus = 'normal' | 'warning' | 'critical';

export interface ContextTokenBudgetSnapshot {
  readonly usedTokens: number;
  readonly maxTokens: number;
  readonly remainingTokens: number;
  readonly ratio: number;
  readonly percent: number;
  readonly status: ContextTokenBudgetStatus;
}

export interface EstimateContextTokenBudgetInput {
  readonly draftText?: string;
  readonly systemText?: string;
  readonly historyTexts?: readonly string[];
  readonly attachmentCount?: number;
  readonly tokensPerAttachment?: number;
  readonly maxTokens?: number;
  readonly warningRatio?: number;
  readonly criticalRatio?: number;
  readonly customTokenizer?: (fullText: string) => number;
}

export function estimateTextTokenCount(text: string): number {
  if (!text) return 0;
  let cjkCount = 0;
  let otherCount = 0;
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    if (
      (code >= 0x2e80 && code <= 0x9fff) ||
      (code >= 0xac00 && code <= 0xd7af) ||
      (code >= 0x3040 && code <= 0x30ff)
    ) {
      cjkCount += 1;
    } else {
      otherCount += 1;
    }
  }
  return Math.ceil(cjkCount * 0.65 + otherCount * 0.26);
}

/**
 * Computes real-time context window budget utilization with `75%` (`warning`) and `90%` (`critical`)
 * thresholds so enterprise operators see context pressure before prompt truncation occurs.
 */
export function estimateContextTokenBudget(
  input: EstimateContextTokenBudgetInput,
): ContextTokenBudgetSnapshot {
  const maxTokens = Math.max(256, input.maxTokens ?? 128_000);
  const warningRatio = input.warningRatio ?? 0.75;
  const criticalRatio = input.criticalRatio ?? 0.9;
  const segments = [
    input.systemText ?? '',
    ...(input.historyTexts ?? []),
    input.draftText ?? '',
  ].filter(Boolean);
  const combined = segments.join('\n');
  const textTokens = input.customTokenizer
    ? Math.max(0, Math.round(input.customTokenizer(combined)))
    : estimateTextTokenCount(combined);
  const attachmentTokens = Math.max(0, input.attachmentCount ?? 0) * Math.max(0, input.tokensPerAttachment ?? 280);
  const usedTokens = textTokens + attachmentTokens;
  const ratio = Number(Math.min(1, usedTokens / maxTokens).toFixed(4));
  const status: ContextTokenBudgetStatus =
    ratio >= criticalRatio ? 'critical' : ratio >= warningRatio ? 'warning' : 'normal';

  return {
    usedTokens,
    maxTokens,
    remainingTokens: Math.max(0, maxTokens - usedTokens),
    ratio,
    percent: Math.min(100, Math.round(ratio * 100)),
    status,
  };
}
