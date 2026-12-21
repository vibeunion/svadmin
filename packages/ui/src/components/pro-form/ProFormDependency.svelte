<script lang="ts">
  import type { Snippet } from 'svelte';
  import FormDependency, { type FormDependencyAsyncState } from '../FormDependency.svelte';
  import type { ProFormFieldName } from './pro-form-context.svelte.js';

  interface Props {
    name: ProFormFieldName | readonly ProFormFieldName[];
    values?: Record<string, unknown> | undefined;
    clearOnChange?: readonly ProFormFieldName[] | undefined;
    onClearFields?: ((keys: string[]) => void) | undefined;
    loadOptions?: ((watched: Record<string, unknown>, signal: AbortSignal) => Promise<unknown[]>) | undefined;
    debounce?: number | undefined;
    onDependencyChange?: ((watched: Record<string, unknown>, previous: Record<string, unknown>) => void) | undefined;
    /** 在 `ProFormList` 行内设为 `true` 时跨出行作用域监听顶层表单字段 */
    ignoreFormListField?: boolean | undefined;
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
    ignoreFormListField,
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
  {...(ignoreFormListField !== undefined ? { ignoreFormListField } : {})}
  {...(children ? { children } : {})}
/>
