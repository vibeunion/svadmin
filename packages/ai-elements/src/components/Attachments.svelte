<script module lang="ts">
  import type { Snippet } from 'svelte';

  export type AttachmentsSemanticSlot = 'root' | 'list' | 'item' | 'trigger' | 'empty';
  export type AttachmentsOverflow = 'scrollX' | 'scrollY' | 'wrap';
  export type AttachmentUploadStatus = 'uploading' | 'done' | 'error';

  export interface AttachmentEntry {
    readonly uid: string;
    readonly name: string;
    readonly size?: number;
    readonly status?: AttachmentUploadStatus;
    readonly percent?: number;
    readonly errorText?: string;
  }

  export interface AttachmentsEmptyPlaceholder {
    readonly title?: string;
    readonly description?: string;
  }

  export interface AttachmentsProps {
    items?: readonly AttachmentEntry[];
    overflow?: AttachmentsOverflow;
    maxCount?: number;
    accept?: string;
    multiple?: boolean;
    disabled?: boolean;
    showUploadTrigger?: boolean;
    placeholder?: AttachmentsEmptyPlaceholder;
    onRemove?: (uid: string, item: AttachmentEntry) => void;
    onAddFiles?: (files: readonly File[]) => void;
    empty?: Snippet;
    classNames?: Partial<Readonly<Record<AttachmentsSemanticSlot, string>>>;
    styles?: Partial<Readonly<Record<AttachmentsSemanticSlot, string>>>;
    class?: string;
    style?: string;
  }
</script>

<script lang="ts">
  import { AlertCircle, FileText, Loader2, Plus, X } from '@lucide/svelte';
  import { resolveAISemanticContext, useAIProviderContext } from '../ai-provider-context.js';
  import { formatFileCardBytes } from '../file-card-helpers.js';
  import { cn } from '../utils.js';

  let {
    items = [],
    overflow = 'scrollX',
    maxCount,
    accept,
    multiple = true,
    disabled = false,
    showUploadTrigger = true,
    placeholder,
    onRemove,
    onAddFiles,
    empty,
    classNames,
    styles,
    class: className = '',
    style,
  }: AttachmentsProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<AttachmentsSemanticSlot>(aiContext, 'Attachments', classNames, styles),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let fileInputEl = $state<HTMLInputElement | null>(null);

  const canUploadMore = $derived(
    !disabled &&
      aiContext.allowAttachments &&
      showUploadTrigger &&
      (maxCount === undefined || items.length < maxCount),
  );

  const listLayoutClass = $derived(
    overflow === 'wrap'
      ? 'flex-wrap overflow-visible'
      : overflow === 'scrollY'
        ? 'max-h-44 flex-col overflow-y-auto'
        : 'flex-nowrap overflow-x-auto',
  );

  function openPicker(): void {
    if (!canUploadMore) return;
    fileInputEl?.click();
  }

  function handleFileChange(event: Event): void {
    const input = event.currentTarget as HTMLInputElement;
    const list = input.files ? Array.from(input.files) : [];
    if (list.length === 0) return;
    const remaining = maxCount !== undefined ? Math.max(0, maxCount - items.length) : list.length;
    const accepted = list.slice(0, remaining);
    if (accepted.length > 0) {
      onAddFiles?.(accepted);
    }
    input.value = '';
  }
</script>

<div
  class={cn('flex w-full min-w-0 flex-col gap-2', semantic.classes['root'], className)}
  style={[semantic.styles['root'], style].filter(Boolean).join('; ') || undefined}
  dir={aiContext.dir}
  data-svadmin-component="Attachments"
  data-slot="attachments-root"
  data-overflow={overflow}
  data-testid="ai-attachments"
>
  <input
    bind:this={fileInputEl}
    type="file"
    class="sr-only"
    {accept}
    {multiple}
    disabled={!canUploadMore}
    data-testid="ai-attachments-input"
    onchange={handleFileChange}
  />

  {#if items.length === 0 && (placeholder || empty)}
    <button
      type="button"
      disabled={!canUploadMore}
      class={cn(
        'flex w-full flex-col items-center justify-center gap-1 rounded-md border border-dashed border-border bg-[var(--svadmin-fill-1,var(--muted))]/40 px-4 py-4 text-center transition-colors',
        canUploadMore ? 'hover:border-primary/60 hover:bg-[var(--svadmin-fill-2)] cursor-pointer' : 'cursor-default opacity-60',
        semantic.classes['empty'],
      )}
      style={semantic.styles['empty']}
      data-slot="attachments-empty"
      data-testid="ai-attachments-empty"
      onclick={openPicker}
    >
      {#if empty}
        {@render empty()}
      {:else}
        <span class="text-xs font-medium text-foreground">
          {placeholder?.title ?? (isZh ? '点击添加附件' : 'Click to attach files')}
        </span>
        {#if placeholder?.description}
          <span class="text-[11px] text-muted-foreground">{placeholder.description}</span>
        {/if}
      {/if}
    </button>
  {:else}
    <div
      class={cn('flex min-w-0 items-center gap-2 py-0.5', listLayoutClass, semantic.classes['list'])}
      style={semantic.styles['list']}
      role="list"
      data-slot="attachments-list"
    >
      {#each items as item (item.uid)}
        {@const isError = item.status === 'error'}
        {@const isUploading = item.status === 'uploading'}
        {@const pct = typeof item.percent === 'number' ? Math.max(0, Math.min(100, Math.round(item.percent))) : 0}
        <div
          role="listitem"
          class={cn(
            'group/att relative flex min-w-[176px] max-w-[240px] shrink-0 flex-col gap-1 rounded-[4px] border px-2.5 py-2 text-xs transition-colors',
            overflow === 'scrollY' && 'max-w-none w-full',
            isError
              ? 'border-destructive/50 bg-[var(--danger-light-1,color-mix(in_oklab,var(--destructive)_10%,transparent))] text-destructive'
              : 'border-border bg-card text-foreground hover:bg-[var(--svadmin-fill-1,var(--muted))]/40',
            semantic.classes['item'],
          )}
          style={semantic.styles['item']}
          data-slot="attachments-item"
          data-status={item.status ?? 'done'}
          data-testid="ai-attachment-item-{item.uid}"
        >
          <div class="flex items-center justify-between gap-2">
            <span class="flex min-w-0 flex-1 items-center gap-1.5">
              {#if isUploading}
                <Loader2 class="size-3.5 shrink-0 animate-spin text-primary" aria-hidden="true" />
              {:else if isError}
                <AlertCircle class="size-3.5 shrink-0 text-destructive" aria-hidden="true" />
              {:else}
                <FileText class="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
              {/if}
              <span class="truncate font-medium">{item.name}</span>
            </span>
            {#if !disabled && onRemove}
              <button
                type="button"
                aria-label={isZh ? `移除 ${item.name}` : `Remove ${item.name}`}
                data-testid="ai-attachment-remove-{item.uid}"
                class="inline-flex size-4 shrink-0 items-center justify-center rounded-full border-0 bg-transparent p-0 text-muted-foreground transition-colors hover:bg-[var(--svadmin-fill-2)] hover:text-foreground cursor-pointer"
                onclick={() => onRemove(item.uid, item)}
              >
                <X class="size-3" aria-hidden="true" />
              </button>
            {/if}
          </div>

          <div class="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
            {#if isError && item.errorText}
              <span class="truncate text-destructive">{item.errorText}</span>
            {:else if typeof item.size === 'number'}
              <span class="tabular-nums">{formatFileCardBytes(item.size)}</span>
            {:else}
              <span>{isUploading ? (isZh ? '上传中…' : 'Uploading…') : (isZh ? '已就绪' : 'Ready')}</span>
            {/if}
            {#if isUploading}
              <span class="tabular-nums">{pct}%</span>
            {/if}
          </div>

          {#if isUploading}
            <div
              class="h-1 w-full overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div class="h-full rounded-full bg-primary transition-all duration-150" style="width: {pct}%"></div>
            </div>
          {/if}
        </div>
      {/each}

      {#if canUploadMore}
        <button
          type="button"
          aria-label={aiContext.messages.sender.attach}
          data-slot="attachments-trigger"
          data-testid="ai-attachments-trigger"
          class={cn(
            'inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-[4px] border border-dashed border-border bg-[var(--svadmin-fill-1,var(--muted))]/30 text-muted-foreground transition-colors hover:border-primary/60 hover:bg-[var(--svadmin-fill-2)] hover:text-foreground cursor-pointer',
            semantic.classes['trigger'],
          )}
          style={semantic.styles['trigger']}
          onclick={openPicker}
        >
          <Plus class="size-4" aria-hidden="true" />
        </button>
      {/if}
    </div>
  {/if}
</div>
