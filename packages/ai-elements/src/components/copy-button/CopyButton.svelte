<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';

  export type CopyStatus = 'idle' | 'success' | 'failure';
  export type CopyButtonProps = Omit<HTMLButtonAttributes, 'children' | 'class' | 'oncopy' | 'onerror'> & {
    text: string;
    timeout?: number;
    class?: string;
    icon?: Snippet;
    children?: Snippet;
    oncopy?: (status: Exclude<CopyStatus, 'idle'>) => void;
    onerror?: (error: Error) => void;
  };
</script>

<script lang="ts">
  import { Check, Copy, X } from '@lucide/svelte';
  import { cn } from '../../utils.js';

  let {
    text,
    timeout = 2000,
    class: className = '',
    icon,
    children,
    oncopy,
    onerror,
    type = 'button',
    disabled = false,
    ...rest
  }: CopyButtonProps = $props();

  let status = $state<CopyStatus>('idle');
  let resetTimer: ReturnType<typeof setTimeout> | undefined;

  function resetLater(): void {
    if (resetTimer) clearTimeout(resetTimer);
    resetTimer = setTimeout(() => { status = 'idle'; }, timeout);
  }

  async function copy(): Promise<void> {
    if (disabled || status === 'success') return;
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
      const error = new Error('Clipboard API not available');
      status = 'failure';
      onerror?.(error);
      oncopy?.('failure');
      resetLater();
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      status = 'success';
      oncopy?.('success');
    } catch (error) {
      status = 'failure';
      onerror?.(error instanceof Error ? error : new Error(String(error)));
      oncopy?.('failure');
    }
    resetLater();
  }

  $effect(() => () => {
    if (resetTimer) clearTimeout(resetTimer);
  });
</script>

<button
  {...rest}
  {type}
  {disabled}
  class={cn('svadmin-ai-copy-button inline-flex min-h-8 items-center justify-center gap-2 border-0 rounded-md py-1.5 px-2.5 bg-transparent text-muted-foreground [font:inherit] cursor-pointer enabled:hover:bg-muted enabled:hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-[1px] data-[status=success]:text-[var(--success,_currentColor)] data-[status=failure]:text-destructive', className)}
  data-status={status}
  data-slot="copy-button"
  aria-label={status === 'success' ? 'Copied' : status === 'failure' ? 'Failed to copy' : 'Copy'}
  onclick={copy}
>
  {#if status === 'success'}<Check size={14} aria-hidden="true" />
  {:else if status === 'failure'}<X size={14} aria-hidden="true" />
  {:else if icon}{@render icon()}
  {:else}<Copy size={14} aria-hidden="true" />{/if}
  {@render children?.()}
</button>
