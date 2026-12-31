<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import type { ChatMessage } from '../contracts.js';

  export type ConversationProps = Omit<HTMLAttributes<HTMLElement>, 'children' | 'class'> & {
    messages?: ChatMessage[];
    isStreaming?: boolean;
    /** Pixel distance from bottom within which auto-scroll stays pinned (default 32px). */
    bottomThresholdPx?: number;
    class?: string;
    children?: Snippet;
  };
</script>

<script lang="ts">
  import { untrack } from 'svelte';
  import { provideConversationContext } from '../context.svelte.js';
  import {
    computePrependScrollAnchorCompensation,
    resolveConversationScrollBehavior,
    type ConversationScrollMode,
  } from '../conversation-scroll-anchor.js';
  import { evaluateConversationScrollLock } from '../conversation-virtual-budget.js';
  import { cn } from '../utils.js';

  let {
    messages = [],
    isStreaming = false,
    bottomThresholdPx = 32,
    class: className = '',
    children,
    'aria-label': ariaLabel = 'Conversation',
    ...rest
  }: ConversationProps = $props();
  let contentElement = $state<HTMLElement | null>(null);
  let isAtBottom = $state(true);
  let lastScrollTop = 0;

  let preSnapshot = {
    firstKey: null as string | null,
    count: 0,
    scrollTop: 0,
    scrollHeight: 0,
  };

  function firstMessageKey(list: readonly ChatMessage[]): string | null {
    const first = list[0];
    if (!first) return null;
    const rec = first as unknown as Record<string, unknown>;
    return typeof rec['id'] === 'string' ? rec['id'] : JSON.stringify(first).slice(0, 64);
  }

  function scrollToBottom(requestedBehavior: ConversationScrollMode = 'smooth'): void {
    const element = contentElement;
    if (!element) return;
    isAtBottom = true;
    const behavior = resolveConversationScrollBehavior({
      requestedBehavior,
      isStreaming,
    });
    if (typeof element.scrollTo === 'function') {
      element.scrollTo({ top: element.scrollHeight, behavior });
    } else {
      element.scrollTop = element.scrollHeight;
    }
    lastScrollTop = element.scrollTop;
  }

  function updateScrollState(): void {
    const element = contentElement;
    if (!element) return;
    const verdict = evaluateConversationScrollLock({
      scrollTop: element.scrollTop,
      scrollHeight: element.scrollHeight,
      clientHeight: element.clientHeight,
      prevScrollTop: lastScrollTop,
      wasPinned: isAtBottom,
      bottomThresholdPx,
    });
    lastScrollTop = element.scrollTop;
    isAtBottom = verdict.isPinnedToBottom;
  }

  function handleWheelUnlock(event: WheelEvent): void {
    const element = contentElement;
    if (!element || event.deltaY >= 0) return;
    const verdict = evaluateConversationScrollLock({
      scrollTop: element.scrollTop,
      scrollHeight: element.scrollHeight,
      clientHeight: element.clientHeight,
      wheelDeltaY: event.deltaY,
      wasPinned: isAtBottom,
      bottomThresholdPx,
    });
    isAtBottom = verdict.isPinnedToBottom;
  }

  function registerContent(element: HTMLElement | null): void {
    untrack(() => {
      contentElement?.removeEventListener('scroll', updateScrollState);
      contentElement?.removeEventListener('wheel', handleWheelUnlock);
      contentElement = element;
      lastScrollTop = element?.scrollTop ?? 0;
      preSnapshot = {
        firstKey: firstMessageKey(messages),
        count: messages.length,
        scrollTop: element?.scrollTop ?? 0,
        scrollHeight: element?.scrollHeight ?? 0,
      };
      contentElement?.addEventListener('scroll', updateScrollState, { passive: true });
      contentElement?.addEventListener('wheel', handleWheelUnlock, { passive: true });
      updateScrollState();
    });
  }

  provideConversationContext({
    get messages() { return messages; },
    get isStreaming() { return isStreaming; },
    get isAtBottom() { return isAtBottom; },
    scrollToBottom,
    registerContent,
  });

  $effect.pre(() => {
    void messages.length;
    void messages[0];
    const el = untrack(() => contentElement);
    if (el) {
      preSnapshot = {
        ...preSnapshot,
        scrollTop: el.scrollTop,
        scrollHeight: el.scrollHeight,
      };
    }
  });

  $effect(() => {
    const nextCount = messages.length;
    const nextFirstKey = firstMessageKey(messages);
    const activeStream = isStreaming;
    queueMicrotask(() => {
      const element = contentElement;
      if (element) {
        const comp = computePrependScrollAnchorCompensation({
          prevFirstKey: preSnapshot.firstKey,
          nextFirstKey,
          prevCount: preSnapshot.count,
          nextCount,
          prevScrollTop: preSnapshot.scrollTop,
          prevScrollHeight: preSnapshot.scrollHeight,
          nextScrollHeight: element.scrollHeight,
          wasPinnedToBottom: isAtBottom,
        });
        if (comp.didPrepend) {
          element.scrollTop = comp.compensatedScrollTop;
          lastScrollTop = element.scrollTop;
        } else if (isAtBottom) {
          const behavior = resolveConversationScrollBehavior({
            requestedBehavior: 'instant',
            isStreaming: activeStream,
          });
          if (typeof element.scrollTo === 'function') {
            element.scrollTo({ top: element.scrollHeight, behavior });
          } else {
            element.scrollTop = element.scrollHeight;
          }
          lastScrollTop = element.scrollTop;
        }
      }
      preSnapshot = {
        firstKey: nextFirstKey,
        count: nextCount,
        scrollTop: element?.scrollTop ?? 0,
        scrollHeight: element?.scrollHeight ?? 0,
      };
      updateScrollState();
    });
  });
</script>

<section
  {...rest}
  class={cn('svadmin-ai min-w-0 rounded-lg border border-border bg-card text-card-foreground relative flex min-h-0 flex-col overflow-hidden', className)}
  aria-label={ariaLabel}
  data-slot="conversation"
  data-pinned-to-bottom={isAtBottom ? 'true' : 'false'}
>
  {@render children?.()}
</section>

<svelte:window onresize={updateScrollState} />
