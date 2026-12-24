<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';

  export type SnippetCopyButtonProps = Omit<HTMLButtonAttributes, 'class' | 'children' | 'oncopy' | 'onerror'> & {
    class?: string;
    timeout?: number;
    children?: Snippet;
    oncopy?: () => void;
    onerror?: (error: Error) => void;
  };
</script>

<script lang="ts">
  import { Check, Copy } from '@lucide/svelte';
  import { cn } from '../../utils.js';
  import { useSnippetContext } from './context.svelte.js';

  let {
    class: className = '',
    timeout = 2000,
    children,
    oncopy,
    onerror,
    type = 'button',
    title = 'Copy',
    disabled = false,
    ...rest
  }: SnippetCopyButtonProps = $props();

  const context = useSnippetContext('SnippetCopyButton');
  let copied = $state(false);
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  async function copyToClipboard(): Promise<void> {
    if (disabled || copied) return;
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
      onerror?.(new Error('Clipboard API not available'));
      return;
    }

    try {
      await navigator.clipboard.writeText(context.code);
      copied = true;
      oncopy?.();
      if (timeoutId) clearTimeout(timeoutId);
      timeoutId = setTimeout(() => { copied = false; }, timeout);
    } catch (error) {
      onerror?.(error instanceof Error ? error : new Error(String(error)));
    }
  }

  $effect(() => () => {
    if (timeoutId) clearTimeout(timeoutId);
  });
</script>

<button
  {...rest}
  {type}
  {disabled}
  class={cn('svadmin-ai-snippet-copy inline-flex w-8 h-8 flex-none items-center justify-center border-0 rounded-md bg-transparent text-muted-foreground cursor-pointer enabled:hover:bg-muted enabled:hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-[1px]', className)}
  data-slot="snippet-copy-button"
  data-copied={copied}
  aria-label={copied ? 'Copied' : 'Copy'}
  {title}
  onclick={copyToClipboard}
>
  {#if children}{@render children()}{:else if copied}<Check size={14} aria-hidden="true" />{:else}<Copy size={14} aria-hidden="true" />{/if}
</button>
