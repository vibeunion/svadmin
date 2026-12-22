<script module lang="ts">
  export interface FormDependencyAsyncState {
    options: unknown[];
    loading: boolean;
    error: Error | null;
    reload: () => void;
  }
</script>

<script lang="ts">
  import { untrack, type Snippet } from 'svelte';

  import { useOptionalFormValuesContext } from './form-values-context.js';
  import {
    getProFormPathValue,
    normalizeProFormFieldName,
    setProFormPathValue,
    useOptionalProFormContext,
    writeProFormValue,
    type ProFormFieldName,
  } from './pro-form/pro-form-context.svelte.js';

  export interface FormDependencyProps {
    /** Field name, nested NamePath, or list of NamePaths to observe */
    name: ProFormFieldName | readonly ProFormFieldName[];
    /** Form values dictionary containing monitored field keys; falls back to AutoForm context when omitted. */
    values?: Record<string, unknown>;
    /** Field keys to automatically clear when watched dependencies change */
    clearOnChange?: readonly ProFormFieldName[];
    /** Optional handler when clearOnChange triggers outside AutoForm context */
    onClearFields?: (keys: string[]) => void;
    /** 异步选项加载器：自动处理防抖、AbortSignal 与防竞态 */
    loadOptions?: ((watched: Record<string, unknown>, signal: AbortSignal) => Promise<unknown[]>) | undefined;
    /** 依赖变更后触发异步加载的防抖间隔（毫秒） */
    debounce?: number;
    /** 监听字段发生变化时回调（不含首次挂载） */
    onDependencyChange?: ((watched: Record<string, unknown>, previous: Record<string, unknown>) => void) | undefined;
    /** 在 `ProFormList` 行作用域内是否忽略行级局部上下文、直接监听顶层全局表单字段（默认 `false`） */
    ignoreFormListField?: boolean | undefined;
    /** Render snippet invoked with the watched subset of values and optional async state */
    children?: Snippet<[Record<string, unknown>, FormDependencyAsyncState]>;
  }

  let {
    name,
    values,
    clearOnChange,
    onClearFields,
    loadOptions,
    debounce = 0,
    onDependencyChange,
    ignoreFormListField = false,
    children,
  }: FormDependencyProps = $props();

  const formContext = useOptionalFormValuesContext();
  const proFormContext = useOptionalProFormContext();
  const effectiveValues = $derived(
    values
      ?? (ignoreFormListField
        ? (proFormContext?.rootValues ?? proFormContext?.values ?? formContext?.values)
        : (formContext?.values ?? proFormContext?.values))
      ?? {},
  );

  function resolveNamePaths(
    raw: ProFormFieldName | readonly ProFormFieldName[],
    root: Record<string, unknown>,
  ): ProFormFieldName[] {
    if (!Array.isArray(raw)) return [raw as ProFormFieldName];
    if (raw.length === 0) return [];
    if (raw.some((item) => Array.isArray(item))) {
      return [...(raw as readonly ProFormFieldName[])];
    }
    const flat = raw as readonly (string | number)[];
    if (flat.some((item) => typeof item === 'number')) {
      return [flat];
    }
    if (flat.length > 1) {
      const first = String(flat[0] ?? '');
      const second = String(flat[1] ?? '');
      const firstVal = root[first];
      if (
        firstVal !== null
        && typeof firstVal === 'object'
        && !Object.prototype.hasOwnProperty.call(root, second)
      ) {
        return [flat];
      }
    }
    return flat.map(String);
  }

  let watched = $derived.by(() => {
    const names = resolveNamePaths(name, effectiveValues);
    let subset: Record<string, unknown> = {};
    for (const entry of names) {
      const val = getProFormPathValue(effectiveValues, entry);
      if (Array.isArray(entry)) {
        subset = setProFormPathValue(subset, entry, val);
      } else {
        subset[String(entry)] = val;
      }
    }
    return subset;
  });

  const watchedSignature = $derived(JSON.stringify(watched));

  let options = $state<unknown[]>([]);
  let loading = $state(false);
  let error = $state<Error | null>(null);

  let previousWatched: Record<string, unknown> | undefined;
  let fetchEpoch = 0;
  let activeController: AbortController | null = null;
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;

  async function runLoad(
    snapshot: Record<string, unknown>,
    loader: NonNullable<FormDependencyProps['loadOptions']>,
  ): Promise<void> {
    activeController?.abort();
    const controller = new AbortController();
    activeController = controller;
    const epoch = ++fetchEpoch;
    loading = true;
    error = null;
    try {
      const result = await loader(snapshot, controller.signal);
      if (epoch === fetchEpoch && !controller.signal.aborted) {
        options = Array.isArray(result) ? result : [];
      }
    } catch (cause) {
      if (epoch === fetchEpoch && !controller.signal.aborted) {
        error = cause instanceof Error ? cause : new Error(String(cause));
      }
    } finally {
      if (epoch === fetchEpoch) {
        loading = false;
      }
    }
  }

  function reload(): void {
    if (loadOptions) void runLoad({ ...watched }, loadOptions);
  }

  $effect(() => {
    void watchedSignature;
    const snapshot = untrack(() => ({ ...watched }));
    const prev = previousWatched;
    previousWatched = snapshot;

    if (prev !== undefined) {
      untrack(() => {
        onDependencyChange?.(snapshot, prev);
        if (clearOnChange?.length) {
          const clearedKeys: string[] = [];
          for (const target of clearOnChange) {
            const normalized = normalizeProFormFieldName(target) ?? '';
            if (normalized) clearedKeys.push(normalized);
            if (proFormContext) {
              writeProFormValue(proFormContext, target, undefined);
            } else if (normalized) {
              formContext?.setFieldValue?.(normalized, undefined);
            }
          }
          onClearFields?.(clearedKeys);
        }
      });
    }

    const loader = loadOptions;
    if (!loader) {
      options = [];
      loading = false;
      error = null;
      return;
    }

    if (debounceTimer) clearTimeout(debounceTimer);
    if (debounce > 0) {
      debounceTimer = setTimeout(() => {
        debounceTimer = null;
        void runLoad(snapshot, loader);
      }, debounce);
    } else {
      void runLoad(snapshot, loader);
    }

    return () => {
      if (debounceTimer) {
        clearTimeout(debounceTimer);
        debounceTimer = null;
      }
      activeController?.abort();
    };
  });
</script>

<div
  data-svadmin-component="FormDependency"
  data-loading={loading ? 'true' : undefined}
  class="svadmin-form-dependency contents"
>
  {#if children}
    {@render children(watched, { options, loading, error, reload })}
  {/if}
</div>
