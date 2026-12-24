<script module lang="ts">
  import type { HTMLInputAttributes } from 'svelte/elements';
  export type ModelSelectorInputProps = Omit<HTMLInputAttributes, 'class' | 'oninput' | 'onkeydown' | 'value'> & {
    value?: string;
    class?: string;
    oninput?: (event: Event) => void;
    onkeydown?: (event: KeyboardEvent) => void;
  };
</script>

<script lang="ts">
  import { Search } from '@lucide/svelte';
  import { cn } from '../../utils.js';
  import { useModelSelectorContext } from './context.svelte.js';

  let { value = $bindable<string | undefined>(), class: className = '', oninput, onkeydown, placeholder = 'Search models', ...rest }: ModelSelectorInputProps = $props();
  const context = useModelSelectorContext('ModelSelectorInput');
  let element = $state<HTMLInputElement | null>(null);

  function handleInput(event: Event): void {
    const next = (event.currentTarget as HTMLInputElement).value;
    if (value !== undefined) value = next;
    context.setQuery(next);
    oninput?.(event);
  }

  function handleKeydown(event: KeyboardEvent): void {
    context.handleNavigationKey(event);
    onkeydown?.(event);
  }

  $effect(() => {
    if (value !== undefined && value !== context.query) context.setQuery(value);
  });

  $effect(() => {
    context.setInputElement(element);
    return () => context.setInputElement(null);
  });
</script>

<label class={cn('svadmin-ai-model-selector-input mr-9 flex min-h-11 items-center gap-2 rounded-md border border-input px-3 text-muted-foreground focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring [&_svg]:size-4 [&_svg]:flex-none', className)} data-slot="model-selector-input">
  <Search aria-hidden="true" />
  <input
    bind:this={element}
    {...rest}
    class="min-h-10 w-full min-w-0 border-0 bg-transparent text-[0.8125rem] text-foreground outline-none [font:inherit]"
    type="search"
    value={value ?? context.query}
    {placeholder}
    role="combobox"
    aria-label={rest['aria-label'] ?? placeholder}
    aria-autocomplete="list"
    aria-expanded={context.open}
    aria-controls={context.listId}
    aria-activedescendant={context.activeId}
    oninput={handleInput}
    onkeydown={handleKeydown}
  />
</label>
