<script lang="ts">
  import type { Snippet } from 'svelte';
  import { useAIProviderContext } from '../ai-provider-context.js';
  import { cn } from '../utils.js';

  interface Props {
    readonly accept?: string;
    readonly maxCount?: number;
    readonly maxSizeBytes?: number;
    readonly disabled?: boolean;
    readonly getDropContainer?: () => HTMLElement | null;
    readonly onDropFiles: (files: File[]) => void;
    readonly title?: string;
    readonly hint?: string;
    readonly class?: string;
    readonly style?: string;
    readonly children?: Snippet;
  }

  let {
    accept,
    maxCount,
    maxSizeBytes,
    disabled = false,
    getDropContainer,
    onDropFiles,
    title,
    hint,
    class: className = '',
    style: rootStyle,
    children,
  }: Props = $props();

  const aiContext = useAIProviderContext();
  const copy = $derived(aiContext.messages.dropZone);
  let dragActive = $state(false);
  let dragDepth = 0;
  let rootEl = $state<HTMLElement | null>(null);

  function matchesAccept(file: File, expression: string | undefined): boolean {
    const raw = expression?.trim();
    if (!raw) return true;
    const tokens = raw
      .split(',')
      .map((token) => token.trim().toLowerCase())
      .filter((token) => token.length > 0);
    if (tokens.length === 0) return true;
    const name = file.name.toLowerCase();
    const mime = (file.type || '').toLowerCase();
    return tokens.some((token) => {
      if (token.startsWith('.')) return name.endsWith(token);
      if (token.endsWith('/*')) return mime.startsWith(token.slice(0, -1));
      return mime === token;
    });
  }

  function filterDroppedFiles(files: readonly File[]): File[] {
    let result = files.filter((file) => matchesAccept(file, accept));
    if (maxSizeBytes !== undefined) {
      const limit = Math.max(0, maxSizeBytes);
      result = result.filter((file) => file.size <= limit);
    }
    if (maxCount !== undefined) {
      const limit = Math.max(0, Math.trunc(maxCount));
      result = result.slice(0, limit);
    }
    return result;
  }

  function handleDragEnter(event: DragEvent): void {
    if (disabled) return;
    event.preventDefault();
    dragDepth += 1;
    dragActive = true;
  }

  function handleDragOver(event: DragEvent): void {
    if (disabled) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
    dragActive = true;
  }

  function handleDragLeave(event: DragEvent): void {
    if (disabled) return;
    event.preventDefault();
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) dragActive = false;
  }

  function handleDrop(event: DragEvent): void {
    if (disabled) return;
    event.preventDefault();
    dragDepth = 0;
    dragActive = false;
    const files = Array.from(event.dataTransfer?.files ?? []);
    const accepted = filterDroppedFiles(files);
    if (accepted.length > 0) onDropFiles(accepted);
  }

  $effect(() => {
    if (!getDropContainer || disabled) return;
    const container = getDropContainer();
    if (!container) return;
    const onEnter = (event: Event): void => handleDragEnter(event as DragEvent);
    const onOver = (event: Event): void => handleDragOver(event as DragEvent);
    const onLeave = (event: Event): void => handleDragLeave(event as DragEvent);
    const onDrop = (event: Event): void => handleDrop(event as DragEvent);
    container.addEventListener('dragenter', onEnter);
    container.addEventListener('dragover', onOver);
    container.addEventListener('dragleave', onLeave);
    container.addEventListener('drop', onDrop);
    return () => {
      container.removeEventListener('dragenter', onEnter);
      container.removeEventListener('dragover', onOver);
      container.removeEventListener('dragleave', onLeave);
      container.removeEventListener('drop', onDrop);
    };
  });
</script>

<div
  bind:this={rootEl}
  class={cn('svadmin-ai-dropzone', dragActive && 'is-drag-active', className)}
  style={rootStyle}
  data-svadmin-component="AttachmentsDropZone"
  data-testid="attachments-drop-zone"
  role="region"
  aria-label="File drop zone"
  data-drag-active={dragActive ? 'true' : undefined}
  ondragenter={getDropContainer ? undefined : handleDragEnter}
  ondragover={getDropContainer ? undefined : handleDragOver}
  ondragleave={getDropContainer ? undefined : handleDragLeave}
  ondrop={getDropContainer ? undefined : handleDrop}
>
  {@render children?.()}
  {#if dragActive}
    <div
      class={cn('svadmin-ai-dropzone__mask', Boolean(getDropContainer) && 'is-fixed')}
      data-testid="attachments-drop-mask"
      role="status"
      aria-live="polite"
    >
      <strong class="svadmin-ai-dropzone__title">{title ?? copy.title}</strong>
      <span class="svadmin-ai-dropzone__hint">{hint ?? copy.hint}</span>
    </div>
  {/if}
</div>

<style>
  .svadmin-ai-dropzone {
    position: relative;
  }
  .svadmin-ai-dropzone__mask {
    position: absolute;
    inset: 0;
    z-index: 30;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.25rem;
    padding: 0.75rem;
    border: 2px dashed var(--primary);
    border-radius: 0.75rem;
    background: color-mix(in oklch, var(--primary) 12%, transparent);
    color: var(--primary);
    font-size: 0.75rem;
    text-align: center;
    pointer-events: none;
  }
  .svadmin-ai-dropzone__mask.is-fixed {
    position: fixed;
  }
  .svadmin-ai-dropzone__title {
    font-size: 0.8125rem;
    font-weight: 600;
  }
  .svadmin-ai-dropzone__hint {
    color: var(--muted-foreground);
    font-size: 0.6875rem;
  }
</style>
