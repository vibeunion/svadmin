<script lang="ts">
  import { onDestroy } from 'svelte';
  import { Check, CircleAlert, Copy } from '@lucide/svelte';
  import { cn } from '../utils.js';

  interface Props {
    value?: string | number | null | undefined;
    description?: string | undefined;
    label?: string | undefined;
    copiedLabel?: string | undefined;
    errorLabel?: string | undefined;
    title?: string | undefined;
    copiedTitle?: string | undefined;
    errorTitle?: string | undefined;
    disabled?: boolean;
    stopPropagation?: boolean | undefined;
    resetDelayMs?: number | undefined;
    oncopy?: ((value: string) => void) | undefined;
    class?: string | undefined;
  }

  let {
    value,
    description = '内容',
    label = undefined,
    copiedLabel = undefined,
    errorLabel = '复制失败，请检查剪贴板权限。',
    title = undefined,
    copiedTitle = undefined,
    errorTitle = undefined,
    disabled = false,
    stopPropagation = true,
    resetDelayMs = 1500,
    oncopy,
    class: className = '',
  }: Props = $props();

  let copied = $state(false);
  let copying = $state(false);
  let error = $state('');
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  let destroyed = false;

  const rawValue = $derived(value != null && value !== '' ? String(value) : '');
  const accessibleLabel = $derived(label ?? `复制${description}`);
  const copiedFeedback = $derived(copiedLabel ?? `已复制${description}`);
  const buttonTitle = $derived(
    error
      ? (errorTitle ?? error)
      : copied
        ? (copiedTitle ?? copiedFeedback)
        : rawValue
          ? (title ?? accessibleLabel)
          : '没有可复制的内容',
  );
  const isDisabled = $derived(Boolean(disabled || !rawValue || copying));
  const statusText = $derived(error || (copied ? copiedFeedback : ''));

  function clearTimer(): void {
    if (timeoutId) clearTimeout(timeoutId);
    timeoutId = null;
  }

  function scheduleReset(): void {
    clearTimer();
    timeoutId = setTimeout(() => {
      if (!destroyed) {
        copied = false;
        error = '';
      }
      timeoutId = null;
    }, resetDelayMs);
  }

  async function copyValue(): Promise<void> {
    if (isDisabled || !rawValue) return;
    const target = rawValue;
    copying = true;
    copied = false;
    error = '';
    clearTimer();
    try {
      const writeText = globalThis.navigator?.clipboard?.writeText;
      if (!writeText) throw new Error('Clipboard unavailable');
      await writeText.call(globalThis.navigator.clipboard, target);
      if (destroyed) return;
      copied = true;
    } catch {
      if (!destroyed) error = errorLabel;
    } finally {
      if (!destroyed) {
        copying = false;
        scheduleReset();
      }
    }
    if (copied && !destroyed) {
      try {
        oncopy?.(target);
      } catch {
        // Ignore host listener error after clipboard succeeded.
      }
    }
  }

  onDestroy(() => {
    destroyed = true;
    clearTimer();
  });

  function bindCopyButtonClick(node: HTMLButtonElement): { destroy: () => void } {
    const handler = (event: MouseEvent): void => {
      if (stopPropagation) event.stopPropagation();
      void copyValue();
    };
    node.addEventListener('click', handler);
    return {
      destroy() {
        node.removeEventListener('click', handler);
      },
    };
  }
</script>

<span class="svadmin-copy-button-host relative inline-flex shrink-0 items-center">
  <button
    type="button"
    use:bindCopyButtonClick
    class={cn(
      'svadmin-copy-button relative inline-flex size-7 shrink-0 items-center justify-center rounded-[2px] border-0 bg-transparent p-0 transition-colors focus-visible:bg-[var(--svadmin-fill-2,var(--muted))] focus-visible:text-foreground focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50',
      error
        ? 'text-destructive'
        : copied
          ? 'text-primary'
          : 'text-muted-foreground hover:enabled:bg-[var(--svadmin-fill-2,var(--muted))] hover:enabled:text-foreground cursor-pointer',
      className,
    )}
    data-svadmin-copy-button
    data-state={error ? 'error' : copied ? 'copied' : 'idle'}
    disabled={isDisabled}
    aria-label={accessibleLabel}
    title={buttonTitle}
  >
    {#if error}
      <CircleAlert size={14} aria-hidden="true" />
    {:else if copied}
      <Check size={14} aria-hidden="true" />
    {:else}
      <Copy size={14} aria-hidden="true" />
    {/if}
  </button>
  <span class="svadmin-sr-only sr-only" role="status" aria-live="polite">{statusText}</span>
</span>
