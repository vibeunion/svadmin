<script lang="ts">
  import type { Editor } from '@tiptap/core';
  import { ImageIcon, Upload, Link as LinkIcon, RotateCw } from '@lucide/svelte';
  import { t } from '@svadmin/core';
  import {
    EDITOR_LINK_INPUT_CLASS,
    EDITOR_POPOVER_SURFACE_CLASS,
    EDITOR_TOOLBAR_BTN_CLASS,
  } from './ToolbarButton.svelte';

  let { editor, onUpload, onclose }: {
    editor: Editor;
    onUpload?: ((file: File) => Promise<string>) | undefined;
    onclose?: (() => void) | undefined;
  } = $props();

  let mode: 'url' | 'upload' = $state('url');
  let url = $state('');
  let alt = $state('');
  let uploading = $state(false);
  let dragover = $state(false);
  let fileInput: HTMLInputElement | undefined = $state();
  let uploadGeneration = 0;
  let disposed = false;
  let uploadError = $state(false);
  let retryFiles = $state<File[]>([]);

  function invalidateUpload() {
    uploadGeneration++;
  }

  function close() {
    invalidateUpload();
    uploading = false;
    uploadError = false;
    retryFiles = [];
    onclose?.();
  }

  function canCommit(generation: number): boolean {
    return !disposed
      && generation === uploadGeneration
      && !editor.isDestroyed
      && editor.isEditable;
  }

  $effect.pre(() => {
    const instance = editor;
    void onUpload;
    disposed = false;
    uploading = false;
    uploadError = false;
    retryFiles = [];
    const handleDestroy = () => {
      disposed = true;
      invalidateUpload();
    };
    instance.on('destroy', handleDestroy);
    return () => {
      disposed = true;
      invalidateUpload();
      instance.off('destroy', handleDestroy);
    };
  });

  function insertByUrl() {
    if (!url.trim()) return;
    if (disposed || editor.isDestroyed || !editor.isEditable) return;
    editor.chain().focus().setImage({ src: url, ...(alt ? { alt } : {}) }).run();
    url = '';
    alt = '';
    close();
  }

  async function handleFiles(files: FileList | File[] | null) {
    if (!files?.length || !onUpload || uploading || disposed || editor.isDestroyed || !editor.isEditable) return;
    const selectedFiles = Array.from(files).filter(file => file.type.startsWith('image/'));
    if (!selectedFiles.length) return;
    const generation = ++uploadGeneration;
    const upload = onUpload;
    const instance = editor;
    uploadError = false;
    retryFiles = [];
    uploading = true;
    let currentIndex = 0;
    try {
      for (const file of selectedFiles) {
        currentIndex++;
        if (!canCommit(generation)) break;
        const uploadedUrl = await upload(file);
        if (canCommit(generation)) {
          instance.chain().focus().setImage({ src: uploadedUrl, alt: file.name }).run();
        } else {
          break;
        }
      }
    } catch {
      if (canCommit(generation)) {
        uploadError = true;
        retryFiles = selectedFiles.slice(currentIndex - 1);
      }
    } finally {
      if (generation === uploadGeneration && !disposed) {
        uploading = false;
        if (canCommit(generation) && !uploadError) close();
      }
    }
  }

  function retryUpload() {
    const files = retryFiles;
    if (files.length) void handleFiles(files);
  }

  function chooseFiles(event: Event) {
    if (!(event.currentTarget instanceof HTMLInputElement)) return;
    void handleFiles(event.currentTarget.files);
    event.currentTarget.value = '';
  }

  function handleDrop(e: DragEvent) {
    e.preventDefault();
    dragover = false;
    void handleFiles(e.dataTransfer?.files ?? null);
  }

  function handleDragOver(e: DragEvent) {
    e.preventDefault();
    if (uploading) return;
    dragover = true;
  }

  function handleDragLeave() {
    dragover = false;
  }

  function handleDropZoneKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      close();
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (!uploading) fileInput?.click();
    }
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter') {
      e.preventDefault();
      insertByUrl();
    }
    if (e.key === 'Escape') {
      close();
    }
  }
</script>

<div class="{EDITOR_POPOVER_SURFACE_CLASS} svadmin-color-picker--image min-w-[300px]">
  <div class="svadmin-editor-tabs-row mb-2 flex gap-0.5">
    <button
      type="button"
      class="{EDITOR_TOOLBAR_BTN_CLASS} svadmin-toolbar-btn--pill w-auto gap-1 px-2.5 text-xs [&_svg]:h-3 [&_svg]:w-3"
      data-active={mode === 'url'}
      disabled={uploading}
      onclick={() => { mode = 'url'; }}
    >
      <LinkIcon />
      URL
    </button>
    {#if onUpload}
      <button
        type="button"
        class="{EDITOR_TOOLBAR_BTN_CLASS} svadmin-toolbar-btn--pill w-auto gap-1 px-2.5 text-xs [&_svg]:h-3 [&_svg]:w-3"
        data-active={mode === 'upload'}
        disabled={uploading}
        onclick={() => { mode = 'upload'; }}
      >
        <Upload />
        Upload
      </button>
    {/if}
  </div>

  {#if mode === 'url'}
    <div class="svadmin-editor-stack flex flex-col gap-1.5">
      <input
        class="{EDITOR_LINK_INPUT_CLASS} svadmin-link-input--full w-full min-w-0"
        type="url"
        placeholder={t('editor.image.url')}
        bind:value={url}
        onkeydown={handleKeydown}
      />
      <input
        class="{EDITOR_LINK_INPUT_CLASS} svadmin-link-input--full w-full min-w-0"
        type="text"
        placeholder="Alt (optional)"
        bind:value={alt}
        onkeydown={handleKeydown}
      />
      <button
        type="button"
        class="{EDITOR_TOOLBAR_BTN_CLASS} svadmin-toolbar-btn--primary-wide h-[34px] w-full bg-primary/12 text-[13px] font-medium text-[var(--editor-primary,var(--primary))] hover:bg-primary/20"
        onclick={insertByUrl}
        disabled={!url.trim()}
      >
        {t('editor.image.apply') || t('editor.link.apply')}
      </button>
    </div>
  {:else}
    <div
      role="button"
      tabindex={uploading ? -1 : 0}
      aria-disabled={uploading}
      aria-busy={uploading}
      aria-label={t('editor.image.upload')}
      class="svadmin-editor-dropzone cursor-pointer rounded-lg border-2 border-dashed border-[var(--editor-border,var(--border))] bg-transparent p-6 text-center transition-colors duration-150 ease-out data-[dragover=true]:border-[var(--editor-primary,var(--primary))] data-[dragover=true]:bg-primary/8"
      data-dragover={dragover ? 'true' : undefined}
      ondrop={handleDrop}
      ondragover={handleDragOver}
      ondragleave={handleDragLeave}
      onkeydown={handleDropZoneKeydown}
      onclick={() => { if (!uploading) fileInput?.click(); }}
    >
      {#if uploading}
        <div class="svadmin-editor-muted-note text-[13px] text-[var(--editor-muted,var(--muted-foreground))]">{t('editor.image.uploading')}</div>
      {:else}
        <ImageIcon class="svadmin-editor-dropzone-icon mx-auto mb-2 h-6 w-6 text-[var(--editor-muted,var(--muted-foreground))]" />
        <div class="svadmin-editor-muted-note text-[13px] text-[var(--editor-muted,var(--muted-foreground))]">
          {t('editor.image.upload')}
        </div>
      {/if}
    </div>
    {#if uploadError}
      <div role="alert" class="svadmin-editor-upload-alert mt-2 flex flex-wrap items-center justify-between gap-2 text-[13px] text-destructive">
        <span>{t('common.error')}</span>
        <button
          type="button"
          class="{EDITOR_TOOLBAR_BTN_CLASS} svadmin-toolbar-btn--compact w-auto gap-1 px-2 text-[11px] [&_svg]:h-3 [&_svg]:w-3"
          onclick={retryUpload}
          disabled={uploading || !retryFiles.length}
        >
          <RotateCw aria-hidden="true" />
          {t('common.retry')}
        </button>
      </div>
    {/if}
    <input
      bind:this={fileInput}
      type="file"
      accept="image/*"
      multiple
      disabled={uploading}
      class="svadmin-editor-sr-file hidden"
      onchange={chooseFiles}
    />
  {/if}
</div>
