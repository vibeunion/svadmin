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
  class="surface-boundary-shell box-border w-full min-w-0"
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
            class="surface-boundary-streaming-placeholder box-border flex min-h-inherit flex-col justify-center gap-2 rounded-[4px] border border-dashed border-border bg-card px-4 py-3.5 forced-colors:border-[CanvasText]"
            role="status"
            aria-busy="true"
            data-testid="surface-boundary-streaming-{widgetId}"
          >
            <div class="surface-boundary-shimmer-title h-3.5 w-[36%] rounded-[2px] bg-muted"></div>
            <div class="surface-boundary-shimmer-body h-6 w-[78%] rounded-[2px] bg-muted"></div>
          </div>
        {:else}
          <div
            class="surface-boundary-fallback box-border flex min-h-inherit flex-col justify-center gap-2 rounded-[4px] border border-destructive bg-card px-4 py-3.5 text-foreground forced-colors:border-[CanvasText]"
            role="alert"
            data-surface-widget-error={widgetId}
            data-testid="surface-widget-error-{widgetId}"
          >
            <div class="surface-boundary-fallback__head flex items-center justify-between gap-2">
              <strong class="surface-boundary-fallback__title text-[13px] text-destructive">{widgetId} ({widgetType})</strong>
              <button
                type="button"
                class="surface-boundary-fallback__retry cursor-pointer rounded-[2px] border border-border bg-background px-2.5 py-0.5 text-xs font-medium text-foreground hover:bg-muted forced-colors:border-[ButtonText]"
                onclick={() => {
                  resetBoundaryRef = reset;
                  retryWidget();
                }}
              >Retry</button>
            </div>
            <p class="surface-boundary-fallback__msg m-0 text-xs break-words text-muted-foreground">{lastErrorMessage ?? formatErrorMessage(error)}</p>
          </div>
        {/if}
      {/snippet}
    </svelte:boundary>
  {/key}
</div>
