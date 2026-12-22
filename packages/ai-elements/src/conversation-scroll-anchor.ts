/**
 * Upward History Prepend 0px `scrollHeight` Delta Anchor Compensation, Stream `smooth -> instant`
 * Scroll Behavior Downgrade, and Dual-MIME (`text/html` + `text/plain`) Rich Clipboard Helper
 * (`@svadmin/ai-elements` — Horizon-10 `h10-9`).
 */

export interface PrependScrollAnchorInput {
  readonly prevFirstKey: string | null;
  readonly nextFirstKey: string | null;
  readonly prevCount: number;
  readonly nextCount: number;
  readonly prevScrollTop: number;
  readonly prevScrollHeight: number;
  readonly nextScrollHeight: number;
  readonly wasPinnedToBottom: boolean;
}

export interface PrependScrollAnchorResult {
  readonly didPrepend: boolean;
  readonly deltaHeightPx: number;
  readonly compensatedScrollTop: number;
}

/**
 * Computes exact `scrollHeight` delta anchor compensation when older conversation turns are
 * prepended at the top of the message list, maintaining 0px visual jump for users reading history.
 */
export function computePrependScrollAnchorCompensation(
  input: PrependScrollAnchorInput,
): PrependScrollAnchorResult {
  const isPrepended =
    input.prevCount > 0 &&
    input.nextCount > input.prevCount &&
    input.prevFirstKey !== null &&
    input.nextFirstKey !== null &&
    input.prevFirstKey !== input.nextFirstKey;

  if (!isPrepended || input.wasPinnedToBottom) {
    return {
      didPrepend: false,
      deltaHeightPx: 0,
      compensatedScrollTop: Math.max(0, input.prevScrollTop),
    };
  }

  const deltaHeightPx = Math.max(0, input.nextScrollHeight - input.prevScrollHeight);
  return {
    didPrepend: true,
    deltaHeightPx,
    compensatedScrollTop: Math.max(0, input.prevScrollTop + deltaHeightPx),
  };
}

export type ConversationScrollMode = 'smooth' | 'instant' | 'auto';

export interface ResolveScrollBehaviorInput {
  readonly requestedBehavior?: ConversationScrollMode;
  readonly isStreaming: boolean;
  readonly prefersReducedMotion?: boolean;
}

/**
 * Automatically downgrades `'smooth'` scrolling to `'instant'` during active 60 tok/s streaming
 * or when `prefers-reduced-motion: reduce` is active, preventing browser smooth-scroll queue lag.
 */
export function resolveConversationScrollBehavior(
  input: ResolveScrollBehaviorInput,
): ConversationScrollMode {
  const reduced =
    input.prefersReducedMotion ??
    (typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false);
  if (input.isStreaming || reduced) {
    return 'instant';
  }
  return input.requestedBehavior ?? 'smooth';
}

export type MessageFeedbackValue = 'like' | 'dislike' | null;
export type MessageAudioPlaybackState = 'idle' | 'loading' | 'playing';

export interface MessageActionSubItem {
  readonly key: string;
  readonly label: string;
  readonly danger?: boolean;
  readonly disabled?: boolean;
  readonly onClick?: (key: string) => void;
}

export interface DualMimeCopyResult {
  readonly ok: boolean;
  readonly mimeTypes: readonly string[];
}

/**
 * Copies rich assistant output using dual-MIME `ClipboardItem` (`text/html` + `text/plain`) so
 * tables/lists paste cleanly into rich documents while plain editors receive clean Markdown/text.
 */
export async function copyRichMessageToClipboard(
  plainText: string,
  htmlContent?: string,
): Promise<DualMimeCopyResult> {
  const nav = globalThis.navigator;
  if (!nav?.clipboard) {
    return { ok: false, mimeTypes: [] };
  }

  if (
    htmlContent &&
    htmlContent.trim().length > 0 &&
    typeof nav.clipboard.write === 'function' &&
    typeof globalThis.ClipboardItem === 'function' &&
    typeof Blob === 'function'
  ) {
    try {
      const item = new globalThis.ClipboardItem({
        'text/plain': new Blob([plainText], { type: 'text/plain' }),
        'text/html': new Blob([htmlContent], { type: 'text/html' }),
      });
      await nav.clipboard.write([item]);
      return { ok: true, mimeTypes: ['text/plain', 'text/html'] };
    } catch {
      // Fall back to writeText below when ClipboardItem is restricted
    }
  }

  if (typeof nav.clipboard.writeText === 'function') {
    try {
      await nav.clipboard.writeText(plainText);
      return { ok: true, mimeTypes: ['text/plain'] };
    } catch {
      return { ok: false, mimeTypes: [] };
    }
  }

  return { ok: false, mimeTypes: [] };
}
