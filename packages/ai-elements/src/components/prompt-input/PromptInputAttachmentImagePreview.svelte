<script module lang="ts">
  import type { HTMLAttributes } from 'svelte/elements';
  import type { PromptInputFile } from './context.svelte.js';
  export interface PromptInputAttachmentImagePreviewProps extends Omit<HTMLAttributes<HTMLButtonElement>, 'class'> { data: PromptInputFile; class?: string; }
</script>

<script lang="ts">
  import { X } from '@lucide/svelte';
  import { cn, safeResourceUrl } from '../../utils.js';
  let { data, class: className = '', ...rest }: PromptInputAttachmentImagePreviewProps = $props();
  const src = $derived(safeResourceUrl(data.url));
  const label = $derived(data.filename ?? data.name ?? 'Image attachment');
  let dialog = $state<HTMLDialogElement | null>(null);
  function openPreview(): void { if (typeof dialog?.showModal === 'function') dialog.showModal(); else dialog?.setAttribute('open', ''); }
  function closePreview(): void { if (typeof dialog?.close === 'function') dialog.close(); else dialog?.removeAttribute('open'); }
</script>

<button {...rest} class={cn('block size-full cursor-zoom-in overflow-hidden', className)} type="button" aria-label={`Preview ${label}`} onclick={openPreview}>
  {#if src}<img src={src} alt={label} width="64" height="64" class="size-full object-cover" />{/if}
</button>
{#if src}
  <dialog bind:this={dialog} class="svadmin-ai-prompt-attachment-dialog max-h-[84vh] w-[min(92vw,60rem)] max-w-none rounded-lg border border-border bg-background px-4 pt-10 pb-4 text-foreground backdrop:bg-foreground/45" aria-label={`${label} preview`} onclick={(event) => { if (event.target === dialog) closePreview(); }}>
    <button type="button" class="svadmin-ai-prompt-attachment-dialog__close absolute top-2 right-2 inline-flex size-8 cursor-pointer items-center justify-center rounded-md border border-border bg-background text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" aria-label="Close preview" onclick={closePreview}><X size={18} aria-hidden="true" /></button>
    <img class="block max-h-[calc(84vh-3.5rem)] w-full object-contain" src={src} alt={`${label} preview`} />
  </dialog>
{/if}
