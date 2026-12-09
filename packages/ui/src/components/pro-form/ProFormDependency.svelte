<script lang="ts">
  import type { Snippet } from 'svelte';
  import FormDependency, { type FormDependencyAsyncState } from '../FormDependency.svelte';

  interface Props {
    name: string | string[];
    values?: Record<string, unknown> | undefined;
    clearOnChange?: string[] | undefined;
    onClearFields?: ((keys: string[]) => void) | undefined;
    loadOptions?: ((watched: Record<string, unknown>, signal: AbortSignal) => Promise<unknown[]>) | undefined;
    debounce?: number | undefined;
    onDependencyChange?: ((watched: Record<string, unknown>, previous: Record<string, unknown>) => void) | undefined;
    children?: Snippet<[Record<string, unknown>, FormDependencyAsyncState]> | undefined;
  }

  let {
    name,
    values,
    clearOnChange,
    onClearFields,
    loadOptions,
    debounce,
    onDependencyChange,
    children,
  }: Props = $props();
</script>

<FormDependency
  {name}
  {...(values ? { values } : {})}
  {...(clearOnChange ? { clearOnChange } : {})}
  {...(onClearFields ? { onClearFields } : {})}
  {...(loadOptions ? { loadOptions } : {})}
  {...(debounce !== undefined ? { debounce } : {})}
  {...(onDependencyChange ? { onDependencyChange } : {})}
  {...(children ? { children } : {})}
/>
