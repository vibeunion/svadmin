<script lang="ts">
  import type { Editor } from '@tiptap/core';
  import { ImageIcon, Upload, Link as LinkIcon, RotateCw } from '@lucide/svelte';
  import { t } from '@svadmin/core';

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
    handleFiles(e.dataTransfer?.files ?? null);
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

<div class="svadmin-color-picker svadmin-color-picker--image">
  <div class="svadmin-editor-tabs-row">
    <button
      type="button"
      class="svadmin-toolbar-btn svadmin-toolbar-btn--pill"
      data-active={mode === 'url'}
      disabled={uploading}
      onclick={() => { mode = 'url'; }}
    >
      <LinkIcon class="svadmin-icon-xs" />
      URL
    </button>
    {#if onUpload}
      <button
        type="button"
        class="svadmin-toolbar-btn svadmin-toolbar-btn--pill"
        data-active={mode === 'upload'}
        disabled={uploading}
        onclick={() => { mode = 'upload'; }}
      >
        <Upload class="svadmin-icon-xs" />
        Upload
      </button>
    {/if}
  </div>

  {#if mode === 'url'}
    <div class="svadmin-editor-stack">
      <input
        class="svadmin-link-input svadmin-link-input--full"
        type="url"
        placeholder={t('editor.image.url')}
        bind:value={url}
        onkeydown={handleKeydown}
      />
      <input
        class="svadmin-link-input svadmin-link-input--full"
        type="text"
        placeholder="Alt (optional)"
        bind:value={alt}
        onkeydown={handleKeydown}
      />
      <button
        type="button"
        class="svadmin-toolbar-btn svadmin-toolbar-btn--primary-wide"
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
      class="svadmin-editor-dropzone"
      data-dragover={dragover ? 'true' : undefined}
      ondrop={handleDrop}
      ondragover={handleDragOver}
      ondragleave={handleDragLeave}
      onkeydown={handleDropZoneKeydown}
      onclick={() => { if (!uploading) fileInput?.click(); }}
    >
      {#if uploading}
        <div class="svadmin-editor-muted-note">{t('editor.image.uploading')}</div>
      {:else}
        <ImageIcon class="svadmin-editor-dropzone-icon" />
        <div class="svadmin-editor-muted-note">
          {t('editor.image.upload')}
        </div>
      {/if}
    </div>
    {#if uploadError}
      <div role="alert" class="svadmin-editor-upload-alert">
        <span>{t('common.error')}</span>
        <button type="button" class="svadmin-toolbar-btn svadmin-toolbar-btn--compact" onclick={retryUpload} disabled={uploading || !retryFiles.length}>
          <RotateCw aria-hidden="true" class="svadmin-icon-xs" />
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
      class="svadmin-editor-sr-file"
      onchange={chooseFiles}
    />
  {/if}
</div>
