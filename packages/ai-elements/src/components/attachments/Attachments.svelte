<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import type { ChatAttachment } from '../../contracts.js';
  import type { AttachmentVariant } from './types.js';

  export type AttachmentsProps = Omit<HTMLAttributes<HTMLElement>, 'children' | 'class' | 'onchange'> & {
    attachments?: ChatAttachment[];
    variant?: AttachmentVariant;
    accept?: string;
    multiple?: boolean;
    disabled?: boolean;
    maxSize?: number;
    label?: string;
    emptyLabel?: string;
    class?: string;
    children?: Snippet;
    onchange?: (attachments: ChatAttachment[]) => void;
    onremove?: (attachment: ChatAttachment, index: number) => void;
  };
</script>

<script lang="ts">
  import { definedOptions } from '@svadmin/core/options';

  import { File as FileIcon, Image as ImageIcon, Paperclip, Trash2, Upload } from '@lucide/svelte';
  import { cn, safeResourceUrl } from '../../utils.js';
  import { provideAttachmentsContext } from './context.svelte.js';

  let {
    attachments = $bindable<ChatAttachment[] | undefined>(),
    variant = 'grid',
    accept,
    multiple = true,
    disabled = false,
    maxSize,
    label = 'Add attachments',
    emptyLabel = 'No files attached',
    class: className = '',
    children,
    onchange,
    onremove,
    ...rest
  }: AttachmentsProps = $props();

  const componentId = $props.id();
  let inputElement = $state<HTMLInputElement | null>(null);
  let errorMessage = $state('');
  const currentAttachments = $derived(attachments ?? []);
  const compoundMode = $derived(attachments === undefined && Boolean(children));
  const objectUrls = new Map<string, string>();

  provideAttachmentsContext({ get variant() { return variant; } });

  function makeId(file: File, index: number): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
    return `${Date.now()}-${index}-${file.name}`;
  }

  function formatSize(size?: number): string {
    if (!size || size < 1024) return size ? `${size} B` : '';
    if (size < 1024 * 1024) return `${Math.round(size / 1024)} KB`;
    return `${(size / (1024 * 1024)).toFixed(1)} MB`;
  }

  function isImage(attachment: ChatAttachment): boolean {
    return attachment.mediaType?.startsWith('image/') === true;
  }

  function chooseFiles(): void {
    if (!disabled) inputElement?.click();
  }

  function handleInput(event: Event): void {
    const input = event.currentTarget as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    errorMessage = '';
    if (files.length === 0) return;

    const accepted: ChatAttachment[] = [];
    for (const [index, file] of files.entries()) {
      if (maxSize !== undefined && file.size > maxSize) {
        errorMessage = `${file.name} exceeds the size limit.`;
        continue;
      }
      const id = makeId(file, index);
      const url = typeof URL !== 'undefined' ? URL.createObjectURL(file) : undefined;
      if (url) objectUrls.set(id, url);
      accepted.push(definedOptions({ id, name: file.name, mediaType: file.type || undefined, size: file.size, url, file }));
    }

    const next = multiple ? [...currentAttachments, ...accepted] : accepted.slice(0, 1);
    attachments = next;
    onchange?.(next);
    input.value = '';
  }

  function removeAttachment(attachment: ChatAttachment, index: number): void {
    const url = objectUrls.get(attachment.id);
    if (url && typeof URL !== 'undefined') URL.revokeObjectURL(url);
    objectUrls.delete(attachment.id);
    const next = currentAttachments.filter((_, itemIndex) => itemIndex !== index);
    attachments = next;
    onremove?.(attachment, index);
    onchange?.(next);
  }

  $effect(() => () => {
    if (typeof URL !== 'undefined') for (const url of objectUrls.values()) URL.revokeObjectURL(url);
    objectUrls.clear();
  });
</script>

{#if compoundMode}
  <div
    {...rest}
    class={cn(
      'svadmin-ai-attachments-compound flex flex-wrap items-start gap-2 text-foreground',
      variant === 'list' && 'svadmin-ai-attachments-compound--list flex-col',
      variant === 'grid' && 'svadmin-ai-attachments-compound--grid ms-auto w-fit',
      className,
    )}
    data-slot="attachments"
    data-variant={variant}
  >
    {@render children?.()}
  </div>
{:else}
  <section {...rest} class={cn('svadmin-ai-attachments grid gap-3 text-foreground', className)} aria-labelledby={`${componentId}-label`} data-slot="attachments-uploader">
    <div class="svadmin-ai-attachments__header flex items-center justify-between gap-3">
      <h3 id={`${componentId}-label`} class="m-0 text-[0.85rem] font-semibold">{label}</h3>
      <span class="svadmin-ai-attachments__count min-w-[1.35rem] rounded-full bg-muted px-1.5 py-0.5 text-center text-[0.7rem] text-muted-foreground" aria-live="polite">{currentAttachments.length}</span>
    </div>

    <input bind:this={inputElement} class="svadmin-ai-attachments__input sr-only" type="file" {accept} {multiple} {disabled} onchange={handleInput} aria-describedby={`${componentId}-help`} />
    <button class="svadmin-ai-attachments__dropzone grid min-h-20 cursor-pointer justify-items-center gap-1 rounded-lg border border-dashed border-border bg-background p-3 text-[0.8rem] text-muted-foreground [font:inherit] enabled:hover:border-primary enabled:hover:bg-primary/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50" type="button" {disabled} onclick={chooseFiles} aria-label={label} aria-describedby={`${componentId}-help`}>
      <Upload size={17} aria-hidden="true" />
      <span class="font-medium text-foreground">Choose files</span>
      <small id={`${componentId}-help`} class="text-[0.7rem]">{accept ?? 'Any file type'}{#if maxSize} / Up to {formatSize(maxSize)}{/if}</small>
    </button>

    {#if errorMessage}<p class="svadmin-ai-attachments__error m-0 text-xs text-destructive" role="alert">{errorMessage}</p>{/if}

    {#if currentAttachments.length > 0}
      <ul class="svadmin-ai-attachments__list m-0 grid list-none gap-1.5 p-0">
        {#each currentAttachments as attachment, index (attachment.id)}
          {@const previewUrl = safeResourceUrl(attachment.url)}
          <li class="svadmin-ai-attachments__item flex min-w-0 items-center gap-2 rounded-lg border border-border bg-card px-2.5 py-2">
            <span class="svadmin-ai-attachments__preview inline-flex size-8 flex-none items-center justify-center overflow-hidden rounded-lg bg-muted text-muted-foreground [&_img]:size-full [&_img]:object-cover" aria-hidden="true">
              {#if isImage(attachment) && previewUrl}<img src={previewUrl} alt="" />{:else if isImage(attachment)}<ImageIcon size={16} />{:else}<FileIcon size={16} />{/if}
            </span>
            <span class="svadmin-ai-attachments__meta grid min-w-0 flex-1 gap-0.5"><strong class="truncate text-[0.78rem] font-medium" title={attachment.name}>{attachment.name}</strong>{#if attachment.size}<small class="text-[0.7rem] text-muted-foreground">{formatSize(attachment.size)}</small>{/if}</span>
            <button class="svadmin-ai-attachments__remove inline-flex size-[1.9rem] flex-none cursor-pointer items-center justify-center rounded-lg border border-border bg-transparent text-muted-foreground enabled:hover:text-destructive focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50" type="button" aria-label={`Remove ${attachment.name}`} title={`Remove ${attachment.name}`} {disabled} onclick={() => removeAttachment(attachment, index)}><Trash2 size={15} aria-hidden="true" /></button>
          </li>
        {/each}
      </ul>
    {:else}
      <p class="svadmin-ai-attachments__empty m-0 flex items-center justify-center gap-1.5 p-2 text-xs text-muted-foreground"><Paperclip size={14} aria-hidden="true" /> {emptyLabel}</p>
    {/if}

    {#if children}<div class="svadmin-ai-attachments__footer border-t border-border pt-2.5">{@render children()}</div>{/if}
  </section>
{/if}
