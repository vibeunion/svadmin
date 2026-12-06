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

  export interface FormDependencyProps {
    /** Field name or list of field names to observe */
    name: string | string[];
    /** Form values dictionary containing monitored field keys; falls back to AutoForm context when omitted. */
    values?: Record<string, unknown>;
    /** Field keys to automatically clear when watched dependencies change */
    clearOnChange?: string[];
    /** Optional handler when clearOnChange triggers outside AutoForm context */
    onClearFields?: (keys: string[]) => void;
    /** 异步选项加载器：自动处理防抖、AbortSignal 与防竞态 */
    loadOptions?: ((watched: Record<string, unknown>, signal: AbortSignal) => Promise<unknown[]>) | undefined;
    /** 依赖变更后触发异步加载的防抖间隔（毫秒） */
    debounce?: number;
    /** 监听字段发生变化时回调（不含首次挂载） */
    onDependencyChange?: ((watched: Record<string, unknown>, previous: Record<string, unknown>) => void) | undefined;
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
    children,
  }: FormDependencyProps = $props();

  const formContext = useOptionalFormValuesContext();
  const effectiveValues = $derived(values ?? formContext?.values ?? {});

  let watched = $derived.by(() => {
    const names = Array.isArray(name) ? name : [name];
    const subset: Record<string, unknown> = {};
    for (const key of names) {
      subset[key] = effectiveValues[key];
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
          for (const key of clearOnChange) {
            formContext?.setFieldValue?.(key, undefined);
          }
          onClearFields?.(clearOnChange);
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
