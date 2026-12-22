<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { cn } from '../../utils.js';
  import { provideInlineCitationCarousel } from './context.svelte.js';

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class'> {
    class?: string;
    children?: Snippet;
    index?: number;
    /** Controlled active item ID or key; dynamically jumps carousel cursor on subsequent clicks. */
    activeKey?: string | undefined;
    /** Explicit external active index cursor synced reactively whenever changed. */
    activeIndex?: number | undefined;
    onindexchange?: (index: number) => void;
  }

  let {
    class: className = '',
    children,
    index = $bindable(0),
    activeKey,
    activeIndex,
    onindexchange,
    onkeydown,
    ...rest
  }: Props = $props();

  let ids = $state<string[]>([]);

  function goTo(next: number): void {
    const upper = ids.length > 0 ? ids.length - 1 : Math.max(0, next);
    const clamped = Math.min(Math.max(0, next), upper);
    if (index === clamped) return;
    index = clamped;
    onindexchange?.(clamped);
  }

  // Reactive sync when external `activeIndex` or `activeKey` changes on subsequent citation clicks
  $effect(() => {
    if (typeof activeIndex === 'number' && Number.isInteger(activeIndex) && activeIndex >= 0) {
      goTo(activeIndex);
    }
  });

  $effect(() => {
    if (activeKey && ids.length > 0) {
      const targetIdx = ids.indexOf(activeKey);
      if (targetIdx >= 0) goTo(targetIdx);
    }
  });

  function register(id: string): () => void {
    if (!ids.includes(id)) ids = [...ids, id];
    return () => {
      const removedIndex = ids.indexOf(id);
      ids = ids.filter((item) => item !== id);
      if (index >= ids.length) goTo(Math.max(0, ids.length - 1));
      else if (removedIndex >= 0 && removedIndex < index) goTo(index - 1);
    };
  }

  provideInlineCitationCarousel({
    get current() {
      return index;
    },
    get count() {
      return ids.length;
    },
    get canPrevious() {
      return index > 0;
    },
    get canNext() {
      return index < ids.length - 1;
    },
    register,
    indexOf: (id) => ids.indexOf(id),
    previous: () => goTo(index - 1),
    next: () => goTo(index + 1),
    goTo,
  });

  function keydown(event: KeyboardEvent & { currentTarget: EventTarget & HTMLDivElement }): void {
    onkeydown?.(event);
    if (event.defaultPrevented) return;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goTo(index - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      goTo(index + 1);
    }
  }
</script>

<div
  {...rest}
  class={cn('w-full', className)}
  role="region"
  aria-roledescription="carousel"
  aria-label={rest['aria-label'] ?? 'Citation sources'}
  data-slot="inline-citation-carousel"
  data-active-index={index}
  data-active-key={activeKey}
  onkeydown={keydown}
>
  {@render children?.()}
</div>
