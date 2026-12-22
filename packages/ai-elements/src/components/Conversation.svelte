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

  function scrollToBottom(): void {
    const element = contentElement;
    if (!element) return;
    isAtBottom = true;
    if (typeof element.scrollTo === 'function') element.scrollTo({ top: element.scrollHeight, behavior: 'smooth' });
    else element.scrollTop = element.scrollHeight;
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

  $effect(() => {
    void messages;
    void isStreaming;
    queueMicrotask(() => {
      const element = contentElement;
      if (element && isAtBottom) {
        if (typeof element.scrollTo === 'function') element.scrollTo({ top: element.scrollHeight });
        else element.scrollTop = element.scrollHeight;
        lastScrollTop = element.scrollTop;
      }
      updateScrollState();
    });
  });
</script>

<section
  {...rest}
  class={cn('svadmin-ai svadmin-ai__surface relative flex min-h-0 flex-col overflow-hidden', className)}
  aria-label={ariaLabel}
  data-slot="conversation"
  data-pinned-to-bottom={isAtBottom ? 'true' : 'false'}
>
  {@render children?.()}
</section>

<svelte:window onresize={updateScrollState} />
