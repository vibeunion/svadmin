<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';

  export interface MessageAttachmentData {
    id: string;
    filename?: string;
    name?: string;
    mediaType?: string;
    url?: string;
  }

  export interface MessageAttachmentProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class'> {
    data: MessageAttachmentData;
    class?: string;
    onRemove?: () => void;
    children?: Snippet;
  }
</script>

<script lang="ts">
  import { Paperclip, X } from '@lucide/svelte';
  import { cn, safeResourceUrl } from '../../utils.js';
  import MessageAttachmentPreview from './MessageAttachmentPreview.svelte';

  let { data, class: className = '', onRemove, children, ...rest }: MessageAttachmentProps = $props();
  const filename = $derived(data.filename ?? data.name ?? '');
  const isImage = $derived(Boolean(data.url && data.mediaType?.startsWith('image/')));
  const safeUrl = $derived(safeResourceUrl(data.url));

  function remove(event: MouseEvent): void {
    event.stopPropagation();
    onRemove?.();
  }
</script>

<div
  {...rest}
  class={cn(
    'svadmin-ai-message-attachment group/msg-att relative size-24 overflow-hidden rounded-lg border border-border bg-muted text-foreground data-[media=file]:flex data-[media=file]:h-9 data-[media=file]:w-auto data-[media=file]:min-w-32 data-[media=file]:max-w-[min(18rem,100%)] data-[media=file]:items-center data-[media=file]:bg-card data-[media=file]:px-2.5 data-[media=file]:py-1.5',
    className,
  )}
  data-slot="message-attachment"
  data-media={isImage ? 'image' : 'file'}
>
  {#if children}
    {@render children()}
  {:else if isImage && safeUrl}
    <MessageAttachmentPreview {data} />
  {:else}
    <div class="svadmin-ai-message-attachment__file flex min-w-0 items-center gap-2 text-[0.78rem] text-muted-foreground" title={filename || 'Attachment'}>
      <Paperclip size={16} aria-hidden="true" />
      <span class="truncate">{filename || 'Attachment'}</span>
    </div>
  {/if}
  {#if onRemove}
    <button class="svadmin-ai-message-attachment__remove absolute top-1.5 right-1.5 inline-flex size-6 cursor-pointer items-center justify-center rounded-full border border-border bg-background/85 text-muted-foreground opacity-0 group-hover/msg-att:opacity-100 hover:text-destructive focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" type="button" aria-label="Remove attachment" title="Remove attachment" onclick={remove}>
      <X size={13} aria-hidden="true" />
    </button>
  {/if}
</div>
