<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { cn } from '../../utils.js';
  import { useStackTraceContext } from './context.svelte.js';

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class'> {
    class?: string;
    children?: Snippet;
  }

  let { class: className = '', children, onclick, onkeydown, tabindex = 0, ...rest }: Props = $props();
  const stack = useStackTraceContext('StackTraceHeader');

  function toggleFromClick(event: MouseEvent & { currentTarget: EventTarget & HTMLDivElement }): void {
    onclick?.(event);
    if (!event.defaultPrevented) stack.setOpen(!stack.open);
  }

  function toggleFromKeyboard(event: KeyboardEvent & { currentTarget: EventTarget & HTMLDivElement }): void {
    onkeydown?.(event);
    if (event.defaultPrevented || event.target !== event.currentTarget || (event.key !== 'Enter' && event.key !== ' ')) return;
    event.preventDefault();
    stack.setOpen(!stack.open);
  }
</script>

<div
  {...rest}
  role="button"
  {tabindex}
  class={cn('svadmin-ai-stack-part__header flex w-full items-center gap-3 py-[.7rem] px-[.8rem] border-0 bg-transparent text-inherit text-left [font:inherit] cursor-pointer hover:bg-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-[-2px]', className)}
  aria-expanded={stack.open}
  data-slot="stack-trace-header"
  onclick={toggleFromClick}
  onkeydown={toggleFromKeyboard}
>{@render children?.()}</div>
