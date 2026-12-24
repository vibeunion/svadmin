<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';

  export type AttachmentPreviewProps = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class'> & {
    fallbackIcon?: Snippet;
    class?: string;
  };
</script>

<script lang="ts">
  import { FileText, Globe, Image as ImageIcon, Music2, Paperclip, Video } from '@lucide/svelte';
  import { cn, safeResourceUrl } from '../../utils.js';
  import { getAttachmentLabel } from './attachments.js';
  import { useAttachmentContext } from './context.svelte.js';

  let { fallbackIcon, class: className = '', ...rest }: AttachmentPreviewProps = $props();
  const context = useAttachmentContext();
  const url = $derived(safeResourceUrl(context.data.url));
  const label = $derived(getAttachmentLabel(context.data));
</script>

<div
  {...rest}
  class={cn(
    'svadmin-ai-attachment-preview flex flex-none items-center justify-center overflow-hidden bg-muted text-muted-foreground data-[variant=grid]:size-full data-[variant=inline]:size-5 data-[variant=inline]:rounded-sm data-[variant=inline]:bg-background data-[variant=list]:size-12 data-[variant=list]:rounded-md [&_img]:size-full [&_img]:object-cover [&_video]:size-full [&_video]:object-cover [&_svg]:size-4 data-[variant=inline]:[&_svg]:size-3',
    className,
  )}
  data-slot="attachment-preview"
  data-variant={context.variant}
>
  {#if context.mediaCategory === 'image' && context.data.type === 'file' && url}
    <img src={url} alt={label} width="96" height="96" />
  {:else if context.mediaCategory === 'video' && context.data.type === 'file' && url}
    <video src={url} muted aria-label={label}></video>
  {:else if fallbackIcon}
    {@render fallbackIcon()}
  {:else if context.mediaCategory === 'audio'}
    <Music2 aria-hidden="true" />
  {:else if context.mediaCategory === 'document'}
    <FileText aria-hidden="true" />
  {:else if context.mediaCategory === 'image'}
    <ImageIcon aria-hidden="true" />
  {:else if context.mediaCategory === 'source'}
    <Globe aria-hidden="true" />
  {:else if context.mediaCategory === 'video'}
    <Video aria-hidden="true" />
  {:else}
    <Paperclip aria-hidden="true" />
  {/if}
</div>
