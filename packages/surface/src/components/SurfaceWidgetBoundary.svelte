<script lang="ts">
  import type { Snippet } from 'svelte';
  import { untrack } from 'svelte';
  import { resolveIntrinsicWidgetMinHeight } from '../openui-render-isolation.js';

  export interface SurfaceWidgetBoundaryErrorEvent {
    readonly widgetId: string;
    readonly widgetType: string;
    readonly message: string;
  }

  const GLOBAL_CLEANUP_THROW_SET = new WeakSet<object>();

  /**
   * Marks an exception thrown during a destroyed child widget's `$effect` cleanup so
   * `<SurfaceWidgetBoundary>` resets cleanly on microtask instead of blaming the incoming widget.
   */
  export function markDestroyedWidgetCleanupError<T extends object>(err: T): T {
    GLOBAL_CLEANUP_THROW_SET.add(err);
    return err;
  }

  interface Props {
    widgetId: string;
    widgetType: string;
    astHash?: string;
    isStreaming?: boolean;
    reserveMinHeight?: boolean;
    onWidgetError?: (event: SurfaceWidgetBoundaryErrorEvent) => void;
    children: Snippet;
  }

  let {
    widgetId,
    widgetType,
    astHash,
    isStreaming = false,
    reserveMinHeight = true,
    onWidgetError,
    children,
  }: Props = $props();

  let retryEpoch = $state(0);
  let lastErrorMessage = $state<string | null>(null);
  let errorAstHash = $state<string | undefined>(undefined);
  let resetBoundaryRef: (() => void) | null = null;
  let prevStreaming = untrack(() => isStreaming);

  const minHeightPx = $derived(reserveMinHeight ? resolveIntrinsicWidgetMinHeight(widgetType) : 0);

  // Recover transient mid-stream errors ONLY when the AST hash actually changed; retain persistent errors across stream end
  $effect(() => {
    const activeStream = isStreaming;
    const currentHash = astHash;
    if (lastErrorMessage !== null) {
      const astRepaired =
        currentHash !== undefined && errorAstHash !== undefined && currentHash !== errorAstHash;
      if (astRepaired || (prevStreaming && !activeStream && currentHash === undefined)) {
        untrack(() => {
          lastErrorMessage = null;
          errorAstHash = undefined;
          retryEpoch += 1;
          resetBoundaryRef?.();
        });
      } else if (prevStreaming && !activeStream && currentHash !== undefined && currentHash === errorAstHash) {
        const msg = lastErrorMessage;
        untrack(() => {
          onWidgetError?.({ widgetId, widgetType, message: msg });
        });
      }
    }
    prevStreaming = activeStream;
  });

  function formatErrorMessage(error: unknown): string {
    if (error instanceof Error && error.message.trim()) {
      return error.message.trim().slice(0, 180);
    }
    return typeof error === 'string' && error.trim()
      ? error.trim().slice(0, 180)
      : 'Widget render failed';
  }

  function handleBoundaryError(error: unknown, reset: () => void): void {
    resetBoundaryRef = reset;
    if (error && typeof error === 'object' && GLOBAL_CLEANUP_THROW_SET.has(error)) {
      queueMicrotask(() => reset());
      return;
    }
    const msg = formatErrorMessage(error);
    lastErrorMessage = msg;
    errorAstHash = untrack(() => astHash);
    if (!untrack(() => isStreaming)) {
      onWidgetError?.({ widgetId, widgetType, message: msg });
    }
  }

  function retryWidget(): void {
    lastErrorMessage = null;
    errorAstHash = undefined;
    retryEpoch += 1;
    resetBoundaryRef?.();
  }
</script>

<div
  class="surface-boundary-shell"
  style:min-height={minHeightPx > 0 ? `${minHeightPx}px` : undefined}
  data-surface-boundary={widgetId}
  data-surface-min-height={minHeightPx > 0 ? String(minHeightPx) : undefined}
>
  {#key `${widgetId}:${widgetType}:${retryEpoch}`}
    <svelte:boundary onerror={handleBoundaryError}>
      {@render children()}
      {#snippet failed(error, reset)}
        {#if isStreaming}
          <div
            class="surface-boundary-streaming-placeholder"
            role="status"
            aria-busy="true"
            data-testid="surface-boundary-streaming-{widgetId}"
          >
            <div class="surface-boundary-shimmer-title"></div>
            <div class="surface-boundary-shimmer-body"></div>
          </div>
        {:else}
          <div
            class="surface-boundary-fallback"
            role="alert"
            data-surface-widget-error={widgetId}
            data-testid="surface-widget-error-{widgetId}"
          >
            <div class="surface-boundary-fallback__head">
              <strong class="surface-boundary-fallback__title">{widgetId} ({widgetType})</strong>
              <button
                type="button"
                class="surface-boundary-fallback__retry"
                onclick={() => {
                  resetBoundaryRef = reset;
                  retryWidget();
                }}
              >Retry</button>
            </div>
            <p class="surface-boundary-fallback__msg">{lastErrorMessage ?? formatErrorMessage(error)}</p>
          </div>
        {/if}
      {/snippet}
    </svelte:boundary>
  {/key}
</div>

<style>
  .surface-boundary-shell {
    width: 100%;
    min-width: 0;
    box-sizing: border-box;
  }
  .surface-boundary-streaming-placeholder,
  .surface-boundary-fallback {
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 0.5rem;
    min-height: inherit;
    padding: 0.875rem 1rem;
    border-radius: 0.5rem;
    background: var(--card);
    box-sizing: border-box;
  }
  .surface-boundary-streaming-placeholder {
    border: 1px dashed var(--border);
  }
  .surface-boundary-shimmer-title,
  .surface-boundary-shimmer-body {
    border-radius: 0.25rem;
    background: var(--muted, rgba(127, 127, 127, 0.14));
  }
  .surface-boundary-shimmer-title {
    width: 36%;
    height: 0.875rem;
  }
  .surface-boundary-shimmer-body {
    width: 78%;
    height: 1.5rem;
  }
  .surface-boundary-fallback {
    border: 1px solid var(--destructive);
    color: var(--foreground);
  }
  .surface-boundary-fallback__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
  }
  .surface-boundary-fallback__title {
    font-size: 0.8125rem;
    color: var(--destructive);
  }
  .surface-boundary-fallback__retry {
    border: 1px solid var(--border);
    border-radius: 0.375rem;
    background: var(--background);
    color: var(--foreground);
    padding: 0.1875rem 0.625rem;
    font-size: 0.75rem;
    font-weight: 500;
    cursor: pointer;
  }
  .surface-boundary-fallback__msg {
    margin: 0;
    font-size: 0.75rem;
    color: var(--muted-foreground);
    word-break: break-word;
  }
  @media (forced-colors: active) {
    .surface-boundary-fallback,
    .surface-boundary-streaming-placeholder {
      border: 1px solid CanvasText;
    }
    .surface-boundary-fallback__retry {
      border: 1px solid ButtonText;
    }
  }
</style>
