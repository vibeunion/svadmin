<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';
  import type { ChatMessage } from '../../contracts.js';
  import type { ConversationMessageFormatter } from './download.js';

  export type ConversationDownloadProps = Omit<HTMLButtonAttributes, 'children' | 'class' | 'onclick'> & {
    messages: ChatMessage[];
    filename?: string;
    formatMessage?: ConversationMessageFormatter;
    class?: string;
    children?: Snippet;
    ondownload?: (markdown: string) => void;
  };
</script>

<script lang="ts">
  import { Download } from '@lucide/svelte';
  import { cn } from '../../utils.js';
  import { defaultFormatMessage, messagesToMarkdown } from './download.js';

  let {
    messages,
    filename = 'conversation.md',
    formatMessage = defaultFormatMessage,
    class: className = '',
    children,
    ondownload,
    type = 'button',
    disabled = false,
    ...rest
  }: ConversationDownloadProps = $props();

  function download(): void {
    if (disabled || typeof document === 'undefined') return;
    const markdown = messagesToMarkdown(messages, formatMessage);
    ondownload?.(markdown);
    const blob = new Blob([markdown], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }
</script>

<button {...rest} {type} {disabled} class={cn('svadmin-ai-conversation-download inline-flex w-9 h-9 items-center justify-center border border-border rounded-full bg-[var(--background,_transparent)] text-foreground cursor-pointer enabled:hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2', className)} data-slot="conversation-download" aria-label="Download conversation" onclick={download}>
  {#if children}{@render children()}{:else}<Download size={16} aria-hidden="true" />{/if}
</button>
