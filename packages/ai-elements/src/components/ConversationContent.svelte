<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import type { ChatMessage } from '../contracts.js';

  export type ConversationContentProps<TItem = ChatMessage> = Omit<
    HTMLAttributes<HTMLDivElement>,
    'children' | 'class'
  > & {
    /** Enable forward variable-height virtualization for 150–500+ turn threads (preserves native Ctrl+F order). */
    virtual?: boolean;
    items?: readonly TItem[];
    estimatedItemHeightPx?: number;
    overscan?: number;
    getItemKey?: (item: TItem, index: number) => string;
    renderItem?: Snippet<[{ item: TItem; index: number; key: string }]>;
    class?: string;
    children?: Snippet;
  };
</script>

<script lang="ts" generics="TItem = ChatMessage">
  import { useConversationContext } from '../context.svelte.js';
  import { createConversationVirtualWindow } from '../conversation-virtual-budget.js';
  import { cn } from '../utils.js';

  let {
    virtual = false,
    items,
    estimatedItemHeightPx = 112,
    overscan = 4,
    getItemKey,
    renderItem,
    class: className = '',
    children,
    role = 'log',
    'aria-live': ariaLive,
    'aria-busy': ariaBusy,
    ...rest
  }: ConversationContentProps<TItem> = $props();

  let contentElement = $state<HTMLElement | null>(null);
  let scrollTop = $state(0);
  let viewportHeight = $state(480);
  let heightRevision = $state(0);
  const conversation = useConversationContext();

  // svelte-ignore state_referenced_locally
  const virtualizer = createConversationVirtualWindow<TItem>({
    estimatedItemHeightPx,
    overscan,
    ...(getItemKey ? { getItemKey } : {}),
  });

  const effectiveItems = $derived<readonly TItem[]>(
    items ?? ((conversation.messages as unknown as readonly TItem[]) ?? []),
  );

  const virtualSlice = $derived.by(() => {
    void heightRevision;
    if (!virtual || !renderItem) return null;
    return virtualizer.computeSlice(effectiveItems, scrollTop, viewportHeight);
  });

  function measureRow(node: HTMLElement, rowKey: string) {
    const sync = () => {
      if (virtualizer.recordMeasuredHeight(rowKey, node.getBoundingClientRect().height)) {
        heightRevision += 1;
      }
    };
    sync();
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver === 'function') {
      ro = new ResizeObserver(sync);
      ro.observe(node);
    }
    return {
      destroy() {
        ro?.disconnect();
      },
    };
  }

  $effect(() => {
    conversation.registerContent(contentElement);
    if (contentElement) {
      viewportHeight = contentElement.clientHeight || 480;
    }
    return () => conversation.registerContent(null);
  });
</script>

<div
  {...rest}
  bind:this={contentElement}
  onscroll={(e) => {
    const el = e.currentTarget as HTMLDivElement;
    scrollTop = el.scrollTop;
    viewportHeight = el.clientHeight || 480;
  }}
  class={cn('flex min-h-0 flex-1 flex-col gap-8 overflow-y-auto p-4', className)}
  {role}
  aria-live={ariaLive ?? (conversation.isStreaming ? 'off' : 'polite')}
  aria-busy={ariaBusy ?? conversation.isStreaming}
  data-slot="conversation-content"
  data-virtualized={virtualSlice ? 'true' : undefined}
>
  {#if virtualSlice && renderItem}
    {#if virtualSlice.topSpacerPx > 0}
      <div aria-hidden="true" style:height="{virtualSlice.topSpacerPx}px" style:flex-shrink="0"></div>
    {/if}
    {#each virtualSlice.visibleItems as entry (entry.key)}
      <div use:measureRow={entry.key} data-virtual-turn-index={entry.index}>
        {@render renderItem({ item: entry.item, index: entry.index, key: entry.key })}
      </div>
    {/each}
    {#if virtualSlice.bottomSpacerPx > 0}
      <div aria-hidden="true" style:height="{virtualSlice.bottomSpacerPx}px" style:flex-shrink="0"></div>
    {/if}
  {:else}
    {@render children?.()}
  {/if}
</div>
