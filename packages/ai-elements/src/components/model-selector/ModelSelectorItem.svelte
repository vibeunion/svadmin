<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';

  export type ModelSelectorItemProps = Omit<HTMLButtonAttributes, 'children' | 'class' | 'onclick' | 'onselect' | 'value'> & {
    value: string;
    text?: string;
    keywords?: string[];
    class?: string;
    children?: Snippet;
    onclick?: (event: MouseEvent) => void;
    onselect?: (value: string) => void;
  };
</script>

<script lang="ts">
  import { untrack } from 'svelte';
  import { cn } from '../../utils.js';
  import { useModelSelectorContext } from './context.svelte.js';

  let {
    value,
    text,
    keywords = [],
    class: className = '',
    children,
    onclick,
    onselect,
    disabled = false,
    type = 'button',
    ...rest
  }: ModelSelectorItemProps = $props();
  const context = useModelSelectorContext('ModelSelectorItem');
  const id = $props.id();
  let element = $state<HTMLButtonElement | null>(null);
  const isDisabled = $derived(Boolean(disabled));
  const searchText = $derived([text ?? element?.textContent ?? '', ...keywords].join(' '));
  const visible = $derived(context.isItemVisible({ value, text: searchText }));

  function select(): void {
    if (isDisabled) return;
    onselect?.(value);
    context.selectValue(value);
  }

  function handleClick(event: MouseEvent): void {
    select();
    onclick?.(event);
  }

  function handleKeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Home' || event.key === 'End' || event.key === 'Escape') {
      context.handleNavigationKey(event);
    }
  }

  $effect(() => {
    const registration = {
      id,
      value,
      disabled: isDisabled,
      text: searchText,
      get element() { return element; },
      select,
    };
    return untrack(() => context.registerItem(registration));
  });
</script>

<button
  bind:this={element}
  {...rest}
  {id}
  {type}
  disabled={isDisabled}
  hidden={!visible}
  class={cn('svadmin-ai-model-selector-item flex w-full min-w-0 items-center gap-2 p-2 border-0 rounded-md bg-transparent text-foreground [font:inherit] text-[length:.8125rem] text-left cursor-pointer enabled:hover:bg-muted disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2', context.activeId === id && 'svadmin-ai-model-selector-item--active bg-muted', className)}
  data-slot="model-selector-item"
  role="option"
  tabindex="-1"
  aria-selected={context.selectedValue === value}
  onclick={handleClick}
  onmouseenter={() => { if (!isDisabled) context.setActiveId(id); }}
  onkeydown={handleKeydown}
>
  {@render children?.()}
</button>
