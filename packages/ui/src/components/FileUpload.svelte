<script module lang="ts">
/* eslint-disable no-import-assign */
  export type {
    UploadItemStatus, UploadItem, UploadSession, UploadCancellation,
    UploadHandler, UploadCancelHandler,
  } from './file-upload-types.js';
</script>

<script lang="ts">
/* eslint-disable svelte/no-unused-svelte-ignore */
  import type { Snippet } from 'svelte';
  import { onDestroy, untrack } from 'svelte';
  import { X, Upload, RotateCw, Ban, Eye, Download, Plus } from '@lucide/svelte';
  import { Button } from './ui/button/index.js';
  import ImagePreview from './ImagePreview.svelte';
  import MediaThumbnail from './content/MediaThumbnail.svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { componentText } from './component-messages.js';
  import { createPreviewUrl, extractClipboardFiles, isImageFile, mapUploadRejectionKey, reorderList, revokePreviewUrl, uploadFileInChunks, validateUploadFile } from './file-upload-helpers.js';
  import { createXhrUploadHandler } from './file-upload-xhr.js';
  import type {
    BeforeUploadHandler, ChunkUploadHandler, UploadItem, UploadSession, UploadCancellation, UploadHandler, UploadCancelHandler,
  } from './file-upload-types.js';

  export type ShowUploadListConfig = boolean | {
    showPreviewIcon?: boolean;
    showRemoveIcon?: boolean;
    showDownloadIcon?: boolean;
  };

  interface Props {
    id?: string | undefined;
    name?: string | undefined;
    accept?: string | undefined;
    multiple?: boolean | undefined;
    maxFiles?: number | undefined;
    limit?: number | undefined;
    showUploadList?: ShowUploadListConfig | undefined;
    maxSize?: number | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    ariaLabel?: string | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    fileList?: UploadItem[] | undefined;
    defaultFileList?: UploadItem[] | undefined;
    autoUpload?: boolean | undefined;
    action?: string | undefined;
    headers?: Record<string, string> | undefined;
    data?: Record<string, string | Blob> | ((file: File) => Record<string, string | Blob>) | undefined;
    withCredentials?: boolean | undefined;
    upload?: UploadHandler | undefined;
    cancelUpload?: UploadCancelHandler | undefined;
    onchange?: ((items: UploadItem[]) => void) | undefined;
    onChange?: ((items: UploadItem[]) => void) | undefined;
    onReject?: ((file: File, reason: string) => void) | undefined;
    onDownload?: ((item: UploadItem) => void) | undefined;
    /** 返回 false 时不移除。异步检查完成前文件仍留在列表里。 */
    beforeRemove?: ((item: UploadItem) => boolean | Promise<boolean>) | undefined;
    listType?: 'text' | 'picture' | 'picture-card' | undefined;
    allowPaste?: boolean | undefined;
    sortable?: boolean | undefined;
    onPreview?: ((item: UploadItem) => void) | undefined;
    onCrop?: ((file: File) => Promise<File | null> | File | null) | undefined;
    beforeUpload?: BeforeUploadHandler | undefined;
    directory?: boolean | undefined;
    chunkSize?: number | undefined;
    uploadChunk?: ChunkUploadHandler | undefined;
    renderUploadItem?: Snippet<[{ item: UploadItem; actions: { preview: () => void; remove: () => void; download: () => void; retry: () => void; cancel: () => void } }]>;
    children?: Snippet;
    class?: string | undefined;
  }

  let {
    id,
    name,
    accept = '',
    multiple = false,
    maxFiles,
    limit,
    showUploadList = true,
    maxSize,
    disabled = false,
    required = false,
    ariaLabel,
    invalid = false,
    describedby,
    fileList = $bindable(),
    defaultFileList,
    autoUpload = true,
    action,
    headers,
    data,
    withCredentials = false,
    upload,
    cancelUpload,
    onchange,
    onChange,
    onReject,
    onDownload,
    beforeRemove,
    listType = 'text',
    allowPaste = false,
    sortable = false,
    onPreview,
    onCrop,
    beforeUpload,
    directory = false,
    chunkSize,
    uploadChunk,
    renderUploadItem,
    children,
    class: className = '',
  }: Props = $props();

  const i18n = useTranslation();
  const effectiveUpload = $derived<UploadHandler | undefined>(
    upload ??
      (uploadChunk
        ? ((file, session) => uploadFileInChunks(file, session, uploadChunk, chunkSize))
        : (action ? createXhrUploadHandler({ action, headers, data, withCredentials, name }) : undefined)),
  );
  let input: HTMLInputElement | undefined = $state();
  let items = $state<UploadItem[]>(untrack(() => (fileList ?? defaultFileList ?? []).map(entry => ({ ...entry }))));
  $effect(() => {
    if (fileList !== undefined) {
      items = fileList.map(entry => ({ ...entry }));
    }
  });
  let previewUrls = $state<Record<string, string>>({});
  let previewModalItem = $state<UploadItem | null>(null);
  let previewOpen = $state(false);
  let dragSourceIndex = $state<number | null>(null);
  let rejected = $state<{ name: string; reason: string }[]>([]);
  let sequence = 0;
  const controllers = new Map<string, AbortController>();
  interface UploadAttempt {
    controller: AbortController;
    upload: NonNullable<Props['upload']>;
    cancelUpload?: Props['cancelUpload'];
    epoch: number;
    file: File;
    idempotencyKey: string;
    uploadId?: string;
    reason?: UploadCancellation['reason'];
    cleanupStarted?: boolean;
    settled?: boolean;
    // 已成功交付给宿主的尝试不可再被回收，即使 notify 期间宿主同步卸载或抛错。
    succeeded?: boolean;
  }
  const attempts = new Map<string, UploadAttempt>();
  const latestAttempts = new Map<string, UploadAttempt>();
  // 失败但已登记 uploadId 的尝试仍可能持有服务端临时会话，需保留到移除/替换/
  // 卸载/作用域替换或用户重试时，再用原尝试捕获的回调回收。
  const pendingCleanup = new Map<string, UploadAttempt>();
  let scopeEpoch = 0;
  let observedUpload = untrack(() => effectiveUpload);
  let destroyed = false;
  let pendingNativeReset: { event: Event; form: HTMLFormElement } | undefined;

  $effect(() => {
    const form = input?.form;
    if (effectiveUpload || !form) return;
    const reset = (event: Event) => {
      flushNativeReset();
      pendingNativeReset = { event, form };
      // 原生事件可能在监听器之间执行微任务，下一任务才读取最终取消状态。
      setTimeout(flushNativeReset, 0);
    };
    form.addEventListener('reset', reset);
    return () => {
      form.removeEventListener('reset', reset);
      if (pendingNativeReset?.form === form) pendingNativeReset = undefined;
    };
  });

  function flushNativeReset(): void {
    const reset = pendingNativeReset;
    if (!reset || reset.event.eventPhase !== Event.NONE) return;
    pendingNativeReset = undefined;
    if (destroyed || effectiveUpload || reset.event.defaultPrevented || input?.form !== reset.form) return;
    items = [];
    rejected = [];
    latestAttempts.clear();
    emitChange();
  }

  $effect.pre(() => {
    if (effectiveUpload === observedUpload) return;
    observedUpload = effectiveUpload;
    scopeEpoch += 1;
    untrack(() => {
      // 已失败的尝试没有 controller，但仍持有临时会话，作用域替换时一并回收。
      for (const id of [...pendingCleanup.keys()]) retire(id, 'scope-change');
      const activeIds = [...controllers.keys()];
      for (const id of activeIds) retire(id, 'scope-change');
      const cancelledIds = new Set(activeIds);
      if (cancelledIds.size > 0) {
        items = items.map(item => cancelledIds.has(item.id) && item.status === 'uploading'
          ? { ...item, status: 'cancelled', error: 'Upload cancelled.' }
          : item);
        emitChange();
      }
    });
  });

  function retire(id: string, reason: UploadCancellation['reason'] = 'cancel'): void {
    const attempt = attempts.get(id) ?? pendingCleanup.get(id);
    const controller = controllers.get(id);
    controllers.delete(id);
    attempts.delete(id);
    pendingCleanup.delete(id);
    if (attempt) attempt.reason = reason;
    controller?.abort();
    if (attempt) cleanupAttempt(id, attempt);
  }

  function cleanupAttempt(id: string, attempt: UploadAttempt): void {
    // 成功附件没有临时会话需要回收；此守卫必须早于 reason 判断，
    // 因为宿主可能在成功通知中同步卸载，retire 会给成功尝试补上 reason。
    if (attempt.succeeded) return;
    if (!attempt.reason || attempt.cleanupStarted) return;
    if (attempt?.uploadId && attempt.cancelUpload) {
      attempt.cleanupStarted = true;
      const publish = (cleanupStatus: NonNullable<UploadItem['cleanupStatus']>) => {
        if (!destroyed && scopeEpoch === attempt.epoch && effectiveUpload === attempt.upload
          && latestAttempts.get(id) === attempt && items.some(item => item.id === id)) {
          updateItem(id, { cleanupStatus });
        }
      };
      publish('pending');
      const cancellation: UploadCancellation = {
        uploadId: attempt.uploadId,
        idempotencyKey: attempt.idempotencyKey,
        reason: attempt.reason,
      };
      const cancel = attempt.cancelUpload;
      void Promise.resolve().then(() => cancel(attempt.file, cancellation))
        .then(() => publish('success'), () => publish('error'));
    }
  }

  onDestroy(() => {
    destroyed = true;
    for (const id of [...new Set([...controllers.keys(), ...pendingCleanup.keys()])]) retire(id, 'unmount');
    for (const url of Object.values(previewUrls)) revokePreviewUrl(url);
    latestAttempts.clear();
  });

  function emitChange(): void {
    syncNativeInput();
    const snapshot = items.map(item => ({ ...item }));
    if (fileList !== undefined) {
      fileList = snapshot;
    }
    onChange?.(snapshot);
    onchange?.(snapshot);
  }

  export function submit(): void {
    if (destroyed || disabled || !effectiveUpload) return;
    for (const item of items) {
      if (item.status === 'queued') {
        void process(item);
      }
    }
  }

  export function clearFiles(): void {
    for (const id of [...controllers.keys()]) retire(id, 'remove');
    items = [];
    emitChange();
  }

  function nextId(): string {
    sequence += 1;
    return `upload-${sequence}`;
  }

  function validate(file: File): string | undefined { return validateUploadFile(file, accept, maxSize); }
  function rejectionLabel(reason: string): string { return i18n.t(mapUploadRejectionKey(reason)); }

  const resolvedMaxFiles = $derived(limit ?? maxFiles);
  const normalizedMaxFiles = $derived.by(() => {
    if (!multiple) return 1;
    const candidate = resolvedMaxFiles;
    return typeof candidate === 'number' && Number.isSafeInteger(candidate) && candidate > 0 ? candidate : 10;
  });

  type UploadItemUpdate = Partial<Omit<UploadItem, 'error' | 'url' | 'uploadId' | 'cleanupStatus'>> & {
    [K in 'error' | 'url' | 'uploadId' | 'cleanupStatus']?: UploadItem[K] | undefined;
  };

  function updateItem(id: string, update: UploadItemUpdate): void {
    items = items.map(item => {
      if (item.id !== id) return item;
      const { error, url, uploadId, cleanupStatus, ...required } = update;
      const next: UploadItem = { ...item, ...required };
      if ('error' in update && error === undefined) delete next.error;
      if ('url' in update && url === undefined) delete next.url;
      if ('uploadId' in update && uploadId === undefined) delete next.uploadId;
      if ('cleanupStatus' in update && cleanupStatus === undefined) delete next.cleanupStatus;
      if (error !== undefined) next.error = error;
      if (url !== undefined) next.url = url;
      if (uploadId !== undefined) next.uploadId = uploadId;
      if (cleanupStatus !== undefined) next.cleanupStatus = cleanupStatus;
      return next;
    });
    emitChange();
  }

  function syncNativeInput(): void {
    if (destroyed || effectiveUpload || !input) return;
    // 原生表单提交与已接收队列保持同源，避免提交被拒绝或已移除的文件。
    const transfer = new DataTransfer();
    for (const item of items) transfer.items.add(item.file);
    input.files = transfer.files;
  }

  async function process(item: UploadItem): Promise<void> {
    if (destroyed || !effectiveUpload || disabled) return;
    if (controllers.has(item.id) || !items.some(candidate => candidate.id === item.id)) return;
    // 重试复用同一 item：先按替换语义回收旧失败尝试的临时会话，避免泄漏。
    if (pendingCleanup.has(item.id)) {
      latestAttempts.delete(item.id);
      retire(item.id, 'replace');
    }
    const controller = new AbortController();
    controllers.set(item.id, controller);
    const attempt: UploadAttempt = {
      controller, upload: effectiveUpload, epoch: scopeEpoch, file: item.file,
      cancelUpload,
      idempotencyKey: crypto.randomUUID(),
    };
    attempts.set(item.id, attempt);
    latestAttempts.set(item.id, attempt);
    // 每次尝试由独立控制器持有；旧回执和 finally 不得影响新尝试。
    const current = () => attempts.get(item.id) === attempt
      && controllers.get(item.id) === controller
      && scopeEpoch === attempt.epoch && effectiveUpload === attempt.upload;
    const updateCurrent = (update: UploadItemUpdate) => {
      if (current() && !controller.signal.aborted) updateItem(item.id, update);
    };
    const register = (uploadId: string) => {
      if (attempt.settled) return;
      if (typeof uploadId !== 'string' || !uploadId.trim() || uploadId.length > 200
        || (attempt.uploadId !== undefined && attempt.uploadId !== uploadId)) throw new Error('Invalid upload session.');
      attempt.uploadId = uploadId;
      updateCurrent({ uploadId });
      cleanupAttempt(item.id, attempt);
    };
    updateItem(item.id, {
      status: 'uploading',
      progress: 0,
      error: undefined,
      uploadId: undefined,
      cleanupStatus: undefined,
    });
    let failed = false;
    try {
      // 宿主回调可以同步卸载或替换组件；通知返回后必须重新确认本次请求仍有效。
      if (destroyed || !current() || controller.signal.aborted) return;
      const result = await attempt.upload(item.file, {
        signal: controller.signal,
        idempotencyKey: attempt.idempotencyKey,
        setUploadId: register,
        onProgress: progress => updateCurrent({
          progress: Number.isFinite(progress) ? Math.max(0, Math.min(100, Math.round(progress))) : 0,
        }),
      });
      if (result?.uploadId !== undefined) register(result.uploadId);
      const uploadId = result?.uploadId ?? attempt.uploadId;
      // 先锁定成功语义，再通知宿主；通知中的同步卸载/抛错不得把成功对象
      // 降级为失败或登记为待回收临时会话。
      attempt.succeeded = true;
      updateCurrent({
        status: 'success',
        progress: 100,
        ...(result?.url === undefined ? {} : { url: result.url }),
        ...(uploadId === undefined ? {} : { uploadId }),
      });
    } catch (error) {
      if (attempt.succeeded) return;
      failed = true;
      if (!current()) return;
      updateItem(item.id, {
        status: controller.signal.aborted ? 'cancelled' : 'error',
        error: controller.signal.aborted ? 'Upload cancelled.' : error instanceof Error ? error.message : 'Upload failed.',
      });
    } finally {
      attempt.settled = true;
      if (current()) {
        controllers.delete(item.id);
        attempts.delete(item.id);
        if (failed && !controller.signal.aborted && attempt.uploadId && attempt.cancelUpload
          && !attempt.cleanupStarted && latestAttempts.get(item.id) === attempt) {
          pendingCleanup.set(item.id, attempt);
        }
      }
    }
  }

  async function enqueueProcessedFile(rawFile: File, state: { accepted: number }): Promise<void> {
    let currentFile: File = rawFile;
    if (beforeUpload) {
      const decision = await beforeUpload(rawFile, items.map(item => item.file));
      if (destroyed || decision === false) {
        rejected = [...rejected, { name: rawFile.name, reason: 'Upload cancelled.' }];
        onReject?.(rawFile, 'Upload cancelled.');
        return;
      }
      if (decision instanceof File) {
        currentFile = decision;
      } else if (typeof Blob !== 'undefined' && decision instanceof Blob) {
        currentFile = new File([decision], rawFile.name, { type: decision.type || rawFile.type });
      }
    }
    const file = onCrop && isImageFile(currentFile) ? await onCrop(currentFile) : currentFile;
    if (!file || destroyed) return;
    const full = multiple ? items.length >= normalizedMaxFiles : state.accepted > 0;
    const reason = validate(file) ?? (full ? 'Maximum file count exceeded.' : undefined);
    if (reason) {
      rejected = [...rejected, { name: file.name, reason }];
      onReject?.(file, reason);
      return;
    }
    state.accepted += 1;
    const id = nextId();
    const item: UploadItem = { id, file, status: 'queued', progress: 0 };
    if (listType !== 'text' && isImageFile(file)) {
      const url = createPreviewUrl(file);
      if (url) previewUrls = { ...previewUrls, [id]: url };
    }
    if (!multiple) {
      for (const previous of items) {
        retire(previous.id, 'replace');
        revokePreviewUrl(previewUrls[previous.id]);
        latestAttempts.delete(previous.id);
      }
    }
    items = multiple ? [...items, item] : [item];
    emitChange();
    if (autoUpload) void process(item);
  }

  function addFiles(selected: File[]): void {
    flushNativeReset();
    if (destroyed || disabled) return;
    syncNativeInput();
    rejected = [];
    const state = { accepted: 0 };
    if (!onCrop && !beforeUpload) {
      for (const file of selected) {
        if (destroyed) return;
        const full = multiple ? items.length >= normalizedMaxFiles : state.accepted > 0;
        const reason = validate(file) ?? (full ? 'Maximum file count exceeded.' : undefined);
        if (reason) {
          rejected = [...rejected, { name: file.name, reason }];
          onReject?.(file, reason);
          continue;
        }
        state.accepted += 1;
        const id = nextId();
        const item: UploadItem = { id, file, status: 'queued', progress: 0 };
        if (listType !== 'text' && isImageFile(file)) {
          const url = createPreviewUrl(file);
          if (url) previewUrls = { ...previewUrls, [id]: url };
        }
        if (!multiple) {
          for (const previous of items) {
            retire(previous.id, 'replace');
            revokePreviewUrl(previewUrls[previous.id]);
            latestAttempts.delete(previous.id);
          }
        }
        items = multiple ? [...items, item] : [item];
        emitChange();
        if (autoUpload) void process(item);
      }
      return;
    }
    void (async () => {
      for (const file of selected) {
        await enqueueProcessedFile(file, state);
      }
    })();
  }

  function handleInput(event: Event): void {
    const target = event.currentTarget;
    if (!(target instanceof HTMLInputElement)) return;
    addFiles(Array.from(target.files ?? []));
    // 异步模式的文件由队列持有，清空输入以允许再次选择同名文件。
    if (effectiveUpload) target.value = '';
  }

  async function remove(id: string): Promise<void> {
    if (disabled) return;
    const item = items.find(entry => entry.id === id);
    if (!item) return;
    if (beforeRemove) {
      const allowed = await beforeRemove(item);
      if (!allowed || disabled || !items.some(entry => entry.id === id)) return;
    }
    retire(id, 'remove');
    revokePreviewUrl(previewUrls[id]);
    previewUrls = Object.fromEntries(Object.entries(previewUrls).filter(([key]) => key !== id));
    latestAttempts.delete(id);
    items = items.filter(entry => entry.id !== id);
    if (input && effectiveUpload) input.value = '';
    emitChange();
  }

  function itemPreviewSrc(item: UploadItem): string | undefined {
    return item.url ?? previewUrls[item.id];
  }

  const previewGallery = $derived(
    items
      .map(entry => {
        const src = itemPreviewSrc(entry);
        return src ? { src, alt: entry.file.name, id: entry.id } : null;
      })
      .filter((entry): entry is { src: string; alt: string; id: string } => entry !== null),
  );

  $effect(() => {
    if (!previewOpen) previewModalItem = null;
  });

  function openPreview(item: UploadItem): void {
    if (onPreview) {
      onPreview(item);
      return;
    }
    previewModalItem = item;
    previewOpen = true;
  }

  function handlePaste(event: ClipboardEvent): void {
    if (!allowPaste || disabled) return;
    const pasted = extractClipboardFiles(event.clipboardData);
    if (pasted.length > 0) {
      event.preventDefault();
      addFiles(pasted);
    }
  }

  function handleSortDrop(targetIndex: number): void {
    if (!sortable || disabled || dragSourceIndex === null || dragSourceIndex === targetIndex) {
      dragSourceIndex = null;
      return;
    }
    items = reorderList(items, dragSourceIndex, targetIndex);
    dragSourceIndex = null;
    emitChange();
  }

  function cancel(id: string): void {
    const controller = controllers.get(id);
    if (!controller) return;
    retire(id, 'cancel');
    updateItem(id, { status: 'cancelled', error: 'Upload cancelled.' });
  }

  function retry(item: UploadItem): void {
    if (item.status === 'error' || item.status === 'cancelled' || item.status === 'queued') void process(item);
  }

  function handleDownload(item: UploadItem): void {
    if (onDownload) {
      onDownload(item);
      return;
    }
    const thumb = itemPreviewSrc(item);
    if (!thumb || typeof document === 'undefined') return;
    const link = document.createElement('a');
    link.href = thumb;
    link.download = item.file.name;
    link.click();
  }

  const listVisible = $derived(showUploadList !== false);
  const showPreviewIcon = $derived(
    typeof showUploadList === 'object' ? (showUploadList.showPreviewIcon ?? true) : true,
  );
  const showRemoveIcon = $derived(
    typeof showUploadList === 'object' ? (showUploadList.showRemoveIcon ?? true) : true,
  );
  const showDownloadIcon = $derived(
    typeof showUploadList === 'object' ? (showUploadList.showDownloadIcon ?? true) : true,
  );

  function handleKeydown(event: KeyboardEvent): void {
    if (disabled) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      input?.click();
    }
  }
</script>

<div class={`svadmin-file-upload ${className}`} data-list-type={listType} onpaste={handlePaste}>
  <input bind:this={input} type="file" {id} name={effectiveUpload ? undefined : name} {accept} {multiple}
    webkitdirectory={directory ? true : undefined} disabled={disabled} required={effectiveUpload ? false : required}
    aria-label={ariaLabel} aria-invalid={invalid || undefined} aria-describedby={describedby}
    class="svadmin-file-upload-input" onchange={handleInput} />
  {#if children}
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div
      class="svadmin-file-upload-trigger inline-flex"
      role="button"
      tabindex={disabled ? -1 : 0}
      aria-disabled={disabled || undefined}
      onclick={() => { if (!disabled) input?.click(); }}
      onkeydown={handleKeydown}
    >
      {@render children()}
    </div>
  {:else if listType === 'picture-card'}
    <button type="button" class="svadmin-file-upload-picture-card-btn inline-flex h-24 w-24 flex-col items-center justify-center gap-1 rounded-sm border border-dashed border-border bg-muted/40 text-xs text-muted-foreground hover:border-primary hover:text-primary cursor-pointer"
      data-svadmin-upload-picture-trigger aria-label={ariaLabel ?? i18n.t('upload.selectOrDrop')} aria-describedby={describedby} {disabled}
      onclick={() => { if (!disabled) input?.click(); }} ondragover={(e) => e.preventDefault()}
      ondrop={(e) => { e.preventDefault(); addFiles(Array.from(e.dataTransfer?.files ?? [])); }}>
      <Plus class="size-5" aria-hidden="true" />
      <span>{i18n.t('common.upload', undefined) || '+'}</span>
    </button>
  {:else}
    <div class="svadmin-file-upload-dropzone" role="button" tabindex={disabled ? -1 : 0} aria-disabled={disabled}
      aria-label={ariaLabel} aria-describedby={describedby} data-invalid={invalid || undefined}
      onclick={() => { if (!disabled) input?.click(); }} onkeydown={handleKeydown}
      ondragover={(e) => e.preventDefault()} ondrop={(e) => { e.preventDefault(); addFiles(Array.from(e.dataTransfer?.files ?? [])); }}>
      <Upload aria-hidden="true" />
      <span>{i18n.t('upload.selectOrDrop')}</span>
    </div>
  {/if}

  <div role="status" aria-live="polite">
    {i18n.t('upload.selectedCount', { count: String(items.length), max: String(normalizedMaxFiles) })}
  </div>
  {#if rejected.length}
    <ul aria-label={i18n.t('upload.rejectedFiles')}>
      {#each rejected as rejection (rejection)}
        <li>{rejection.name}: {rejectionLabel(rejection.reason)}</li>
      {/each}
    </ul>
  {/if}

  {#if listVisible && items.length}
    <ul
      class={`svadmin-file-upload-list ${listType === 'picture-card' ? 'svadmin-upload--picture-card' : listType === 'picture' ? 'svadmin-upload--picture' : ''}`}
      aria-label={i18n.t('upload.selectedFiles')}
    >
      {#each items as item, idx (item.id)}
        {@const thumb = itemPreviewSrc(item)}
        <li
          draggable={sortable && !disabled ? true : undefined}
          data-upload-item-id={item.id}
          ondragstart={() => { if (sortable && !disabled) dragSourceIndex = idx; }}
          ondragover={(event) => { if (sortable && !disabled) event.preventDefault(); }}
          ondrop={(event) => { if (sortable && !disabled) { event.preventDefault(); handleSortDrop(idx); } }}
        >
          {#if renderUploadItem}
            {@render renderUploadItem({
              item,
              actions: {
                preview: () => openPreview(item),
                remove: () => void remove(item.id),
                download: () => handleDownload(item),
                retry: () => retry(item),
                cancel: () => cancel(item.id),
              },
            })}
          {:else}
            {#if listType !== 'text' && thumb}
              <MediaThumbnail
                src={thumb}
                alt={item.file.name}
                fileName={item.file.name}
                size="full"
                fit="cover"
                showOverlay={false}
                class="svadmin-file-upload-thumb"
              />
            {/if}
            <div class="min-w-0 flex-1 space-y-1">
              <div class="flex items-center gap-2">
                <span class="svadmin-file-upload-name">{item.file.name}</span>
                <span class="svadmin-file-upload-status">
                  {#if item.status === 'uploading'}{item.progress}%{:else}{i18n.t(`upload.status.${item.status}`)}{/if}
                </span>
              </div>
              {#if item.status === 'uploading'}
                <div
                  class="svadmin-file-upload__progress h-1 w-full overflow-hidden rounded-full bg-muted"
                  role="progressbar"
                  aria-valuenow={item.progress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div class="h-full bg-primary transition-all" style={`width:${item.progress}%`}></div>
                </div>
              {/if}
            </div>
            {#if showDownloadIcon && (thumb || onDownload)}
              <a
                href={thumb ?? '#'}
                download={item.file.name}
                data-upload-download={item.id}
                aria-label={componentText(i18n, i18n.locale, 'common.download')}
                title={componentText(i18n, i18n.locale, 'common.download')}
                onclick={(event) => {
                  if (onDownload) {
                    event.preventDefault();
                    onDownload(item);
                  }
                }}
                class="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              >
                <Download aria-hidden="true" class="size-3.5" />
              </a>
            {/if}
            {#if showPreviewIcon && listType !== 'text' && (thumb || onPreview)}
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={componentText(i18n, i18n.locale, 'upload.preview')}
                title={componentText(i18n, i18n.locale, 'upload.preview')}
                onclick={() => openPreview(item)}
              >
                <Eye aria-hidden="true" />
              </Button>
            {/if}
            {#if item.status === 'uploading'}
              <Button type="button" variant="ghost" size="icon-sm" aria-label={i18n.t('upload.cancel')} title={i18n.t('upload.cancel')} aria-describedby={describedby} aria-invalid={invalid || undefined} onclick={() => cancel(item.id)}>
                <Ban aria-hidden="true" />
              </Button>
            {:else if item.status === 'error' || item.status === 'cancelled'}
              <Button type="button" variant="ghost" size="icon-sm" aria-label={i18n.t('upload.retry')} title={i18n.t('upload.retry')} aria-describedby={describedby} aria-invalid={invalid || undefined} {disabled} onclick={() => retry(item)}>
                <RotateCw aria-hidden="true" />
              </Button>
            {/if}
            {#if showRemoveIcon}
              <Button type="button" variant="ghost" size="icon-sm" aria-label={i18n.t('upload.remove')} title={i18n.t('upload.remove')} aria-describedby={describedby} aria-invalid={invalid || undefined} {disabled} onclick={() => remove(item.id)}>
                <X aria-hidden="true" />
              </Button>
            {/if}
            {#if item.status === 'error' || item.status === 'cancelled'}<span role="alert">{i18n.t(item.status === 'cancelled' ? 'upload.cancelled' : 'upload.failed')}</span>{/if}
            {#if item.cleanupStatus === 'pending'}<span role="status">{i18n.t('upload.cleanupPending')}</span>{/if}
            {#if item.cleanupStatus === 'error'}<span role="alert">{i18n.t('upload.cleanupFailed')}</span>{/if}
          {/if}
        </li>
      {/each}
    </ul>
  {/if}

  {#if previewModalItem}
    {@const modalSrc = itemPreviewSrc(previewModalItem)}
    {@const activeIndex = previewGallery.findIndex(entry => entry.id === previewModalItem?.id)}
    {#if modalSrc}
      <ImagePreview
        hideTrigger
        bind:open={previewOpen}
        src={modalSrc}
        alt={previewModalItem.file.name}
        images={previewGallery.map(({ src, alt }) => ({ src, alt }))}
        initialIndex={Math.max(0, activeIndex)}
      />
    {/if}
  {/if}
</div>

<style>
  .svadmin-file-upload-input { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
  /* Official drag trigger: 2px radius, dashed neutral border, fill-1, 50px vertical padding. */
  .svadmin-file-upload-dropzone { display: flex; align-items: center; justify-content: center; gap: 8px; padding: 50px 0; border: 1px dashed var(--border); border-radius: 2px; background: var(--svadmin-fill-1, var(--muted)); color: var(--foreground); cursor: pointer; }
  .svadmin-file-upload-dropzone:hover:not([aria-disabled="true"]) { border-color: var(--svadmin-text-3, var(--border)); background: var(--svadmin-fill-3, var(--muted)); }
  .svadmin-file-upload-dropzone[aria-disabled="true"] { cursor: not-allowed; opacity: 1; border-color: var(--svadmin-text-4); background: var(--svadmin-fill-1, var(--muted)); color: var(--svadmin-text-4); }
  .svadmin-file-upload-list { display: grid; gap: 12px; margin: 12px 0 0; padding: 0; list-style: none; }
  .svadmin-file-upload-list li { display: flex; align-items: center; gap: 8px; min-width: 0; box-sizing: border-box; padding: 8px 10px 8px 12px; border-radius: 2px; background: var(--svadmin-fill-1, var(--muted)); font-size: var(--svadmin-text-body); }
  .svadmin-file-upload-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .svadmin-file-upload-status { color: var(--muted-foreground); font-size: 0.875rem; }
</style>
