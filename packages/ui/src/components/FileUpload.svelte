<script module lang="ts">
/* eslint-disable no-import-assign */
  export type {
    UploadItemStatus, UploadItem, UploadSession, UploadCancellation,
    UploadHandler, UploadCancelHandler, ChunkProbeHandler, ChunkUploadOptions,
  } from './file-upload-types.js';
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import { onDestroy, untrack } from 'svelte';
  import { X, Upload, RotateCw, Ban, Eye, Download, Plus } from '@lucide/svelte';
  import { Button } from './ui/button/index.js';
  import ImagePreview from './ImagePreview.svelte';
  import ImageCropModal from './ImageCropModal.svelte';
  import MediaThumbnail from './content/MediaThumbnail.svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { resolveSizeToken, useComponentConfig } from './component-config.js';
  import { useOptionalDeclarativeFormContext } from './form-context.svelte.js';
  import { componentText } from './component-messages.js';
  import {
    applyUploadItemUpdate,
    createCustomRequestUploadHandler,
    createPreviewUrl,
    extractClipboardFiles,
    extractDropFiles,
    isImageFile,
    mapUploadRejectionKey,
    reorderList,
    revokePreviewUrl,
    uploadFileInChunks,
    uploadTriggerA11yAction,
    validateUploadFile,
    type CustomRequestHandler,
    type UploadItemUpdate,
  } from './file-upload-helpers.js';
  import { createXhrUploadHandler } from './file-upload-xhr.js';
  import { cn } from '../utils.js';
  import { joinInlineStyles, resolveSemanticAnatomy, type SemanticSlotResolver, type SemanticSlotsFor } from '../semantic-anatomy.js';
  import type {
    BeforeUploadHandler, ChunkProbeHandler, ChunkUploadHandler, UploadItem, UploadSession, UploadCancellation, UploadHandler, UploadCancelHandler,
  } from './file-upload-types.js';

  export type ShowUploadListConfig = boolean | {
    showPreviewIcon?: boolean;
    showRemoveIcon?: boolean;
    showDownloadIcon?: boolean;
  };

  interface Props {
    id?: string | undefined; name?: string | undefined; accept?: string | undefined;
    /** 严格扩展名白名单校验：开启后拦截系统对话框“所有文件(*.*)”绕过及伪造 MIME 的危险扩展名 */
    strictAccept?: boolean | undefined;
    multiple?: boolean | undefined;
    maxFiles?: number | undefined; limit?: number | undefined;
    /** 达到最大文件数上限后自动隐藏上传触发器（照片墙模式默认 true，按钮/拖拽区可显式设为 true） */
    hideOnExceedLimit?: boolean | undefined;
    /** 文件级最大并发上传数（例如批量拖入 50 个文件时按并发池排队调度） */
    maxConcurrentUploads?: number | undefined;
    showUploadList?: ShowUploadListConfig | undefined; maxSize?: number | undefined;
    disabled?: boolean | undefined; required?: boolean | undefined; ariaLabel?: string | undefined; invalid?: boolean | undefined;
    describedby?: string | undefined; fileList?: UploadItem[] | undefined; defaultFileList?: UploadItem[] | undefined;
    autoUpload?: boolean | undefined; action?: string | undefined;
    headers?: Record<string, string> | undefined;
    data?: Record<string, string | Blob> | ((file: File) => Record<string, string | Blob>) | undefined;
    withCredentials?: boolean | undefined;
    upload?: UploadHandler | undefined;
    customRequest?: CustomRequestHandler | undefined;
    cancelUpload?: UploadCancelHandler | undefined;
    onchange?: ((items: UploadItem[]) => void) | undefined;
    onChange?: ((items: UploadItem[]) => void) | undefined;
    onReject?: ((file: File, reason: string) => void) | undefined;
    onDownload?: ((item: UploadItem) => void) | undefined;
    /** 返回 false 时不移除。异步检查完成前文件仍留在列表里。 */
    beforeRemove?: ((item: UploadItem) => boolean | Promise<boolean>) | undefined;
    listType?: 'text' | 'picture' | 'picture-list' | 'picture-card' | 'picture-circle' | undefined;
    allowPaste?: boolean | undefined; pasteToUpload?: boolean | undefined;
    sortable?: boolean | undefined;
    onPreview?: ((item: UploadItem) => void) | undefined;
    crop?: boolean | { aspectRatio?: number; shape?: 'rect' | 'round'; circular?: boolean; quality?: number } | undefined;
    drag?: boolean | undefined;
    onCrop?: ((file: File) => Promise<File | null> | File | null) | undefined;
    beforeUpload?: BeforeUploadHandler | undefined;
    directory?: boolean | undefined;
    chunkSize?: number | undefined; chunkConcurrency?: number | undefined; chunkMaxRetries?: number | undefined; probeUploadedChunks?: ChunkProbeHandler | undefined;
    uploadChunk?: ChunkUploadHandler | undefined;
    tip?: Snippet | string | undefined;
    renderUploadItem?: Snippet<[{ item: UploadItem; actions: { preview: () => void; remove: () => void; download: () => void; retry: () => void; cancel: () => void } }]>;
    showCount?: boolean | undefined;
    children?: Snippet; class?: string | undefined; style?: string | undefined;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'Upload'>> | undefined; styles?: SemanticSlotResolver<SemanticSlotsFor<'Upload'>> | undefined;
  }

  let {
    id, name, accept = '', strictAccept = false, multiple = false, maxFiles, limit,
    hideOnExceedLimit, maxConcurrentUploads,
    showUploadList = true, maxSize,
    disabled: disabledProp, required = false, ariaLabel, invalid = false, describedby,
    fileList = $bindable(), defaultFileList, autoUpload = true, action, headers, data,
    withCredentials = false, upload, customRequest, cancelUpload, onchange, onChange,
    onReject, onDownload, beforeRemove, listType = 'text', allowPaste = false, pasteToUpload = false, sortable = false,
    onPreview, crop = false, drag = true, onCrop, beforeUpload, directory = false, chunkSize, chunkConcurrency, chunkMaxRetries, probeUploadedChunks, uploadChunk, tip,
    renderUploadItem, showCount = true, children, class: className = '', style: styleProp, classNames, styles: slotStyles
  }: Props = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const formCtx = useOptionalDeclarativeFormContext();
  const disabled = $derived(disabledProp ?? formCtx?.disabled() ?? config.componentDisabled ?? false);
  const resolvedSize = $derived(resolveSizeToken(undefined, config, formCtx?.size()));
  const cropOptions = $derived.by(() => {
    const raw = typeof crop === 'object' && crop !== null ? crop : {};
    return { aspectRatio: raw.aspectRatio ?? 1, circular: raw.circular ?? (raw.shape ? raw.shape === 'round' : listType === 'picture-circle'), quality: raw.quality ?? 0.92 };
  });
  const effectiveUpload = $derived<UploadHandler | undefined>(
    upload ??
      (customRequest
        ? createCustomRequestUploadHandler(customRequest, { headers, data, withCredentials, name })
        : uploadChunk
          ? ((file, session) => uploadFileInChunks(file, session, uploadChunk, { chunkSize, concurrency: chunkConcurrency, maxRetries: chunkMaxRetries, probeUploadedChunks }))
          : (action ? createXhrUploadHandler({ action, headers, data, withCredentials, name }) : undefined)),
  );
  let input: HTMLInputElement | undefined = $state();
  let triggerWrapEl: HTMLDivElement | undefined = $state();
  let items = $state<UploadItem[]>(untrack(() => (fileList ?? defaultFileList ?? []).map(entry => ({ ...entry }))));
  $effect(() => {
    if (fileList !== undefined) {
      items = fileList.map(entry => ({ ...entry }));
    }
  });
  let previewUrls = $state<Record<string, string>>({});
  let previewModalItem = $state<UploadItem | null>(null);
  let previewOpen = $state(false);
  let dragOver = $state(false);
  let dragSourceIndex = $state<number | null>(null);
  let rejected = $state<{ name: string; reason: string }[]>([]);
  let sequence = 0;
  let manualBatchActive = false;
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

  const resolvedConcurrencyCap = $derived(
    typeof maxConcurrentUploads === 'number' && Number.isSafeInteger(maxConcurrentUploads) && maxConcurrentUploads >= 1
      ? maxConcurrentUploads
      : Number.POSITIVE_INFINITY,
  );

  function scheduleQueuedUploads(): void {
    if (destroyed || disabled || !effectiveUpload) return;
    while (controllers.size < resolvedConcurrencyCap) {
      const nextQueued = items.find(
        (candidate) => candidate.status === 'queued' && !controllers.has(candidate.id),
      );
      if (!nextQueued) {
        if (controllers.size === 0) manualBatchActive = false;
        break;
      }
      void process(nextQueued);
    }
  }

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
    manualBatchActive = false;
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
    manualBatchActive = false;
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
    manualBatchActive = true;
    scheduleQueuedUploads();
  }

  export function clearFiles(): void {
    manualBatchActive = false;
    for (const id of [...controllers.keys()]) retire(id, 'remove');
    items = [];
    emitChange();
  }

  function nextId(): string {
    sequence += 1;
    return `upload-${sequence}`;
  }

  function validate(file: File): string | undefined {
    return validateUploadFile(file, accept, maxSize, strictAccept);
  }
  function rejectionLabel(reason: string): string { return i18n.t(mapUploadRejectionKey(reason)); }

  const resolvedMaxFiles = $derived(limit ?? maxFiles);
  const normalizedMaxFiles = $derived.by(() => {
    if (!multiple) return 1;
    const candidate = resolvedMaxFiles;
    return typeof candidate === 'number' && Number.isSafeInteger(candidate) && candidate > 0 ? candidate : 10;
  });

  function updateItem(id: string, update: UploadItemUpdate): void {
    items = items.map(item => (item.id === id ? applyUploadItemUpdate(item, update) : item));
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
      if (!destroyed && (autoUpload || manualBatchActive)) {
        scheduleQueuedUploads();
      }
    }
  }

  let pendingCrop = $state<{ file: File; resolve: (file: File | null) => void } | null>(null);
  function openBuiltinCrop(file: File): Promise<File | null> {
    return new Promise((resolve) => { pendingCrop = { file, resolve }; });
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
      if (decision instanceof File) currentFile = decision;
      else if (typeof Blob !== 'undefined' && decision instanceof Blob) {
        currentFile = new File([decision], rawFile.name, { type: decision.type || rawFile.type });
      }
    }
    const file = isImageFile(currentFile)
      ? (onCrop ? await onCrop(currentFile) : crop ? await openBuiltinCrop(currentFile) : currentFile)
      : currentFile;
    if (!file || destroyed) return;
    commitAcceptedFile(file, state);
  }
  function commitAcceptedFile(file: File, state: { accepted: number }): void {
    const full = multiple ? items.length >= normalizedMaxFiles : state.accepted > 0;
    const reason = validate(file) ?? (full ? 'Maximum file count exceeded.' : undefined);
    if (reason) { rejected = [...rejected, { name: file.name, reason }]; onReject?.(file, reason); return; }
    state.accepted += 1;
    const uid = nextId();
    const item: UploadItem = { id: uid, file, status: 'queued', progress: 0 };
    if (listType !== 'text' && isImageFile(file)) {
      const url = createPreviewUrl(file);
      if (url) previewUrls = { ...previewUrls, [uid]: url };
    }
    if (!multiple) {
      for (const previous of items) { retire(previous.id, 'replace'); revokePreviewUrl(previewUrls[previous.id]); latestAttempts.delete(previous.id); }
    }
    items = multiple ? [...items, item] : [item];
    emitChange();
    if (autoUpload) scheduleQueuedUploads();
  }
  function addFiles(selected: File[]): void {
    flushNativeReset();
    if (destroyed || disabled) return;
    syncNativeInput();
    rejected = [];
    const state = { accepted: 0 };
    if (!onCrop && !crop && !beforeUpload) {
      for (const file of selected) { if (!destroyed) commitAcceptedFile(file, state); }
      return;
    }
    void (async () => { for (const file of selected) await enqueueProcessedFile(file, state); })();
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
    if (autoUpload || manualBatchActive) scheduleQueuedUploads();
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

  const effectiveAllowPaste = $derived(allowPaste || pasteToUpload);
  function handlePaste(event: ClipboardEvent): void {
    if (!effectiveAllowPaste || disabled) return;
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
    if (autoUpload || manualBatchActive) scheduleQueuedUploads();
  }

  function retry(item: UploadItem): void {
    if (item.status === 'error' || item.status === 'cancelled') {
      updateItem(item.id, { status: 'queued', error: undefined });
      scheduleQueuedUploads();
    } else if (item.status === 'queued') {
      scheduleQueuedUploads();
    }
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
  const showPreviewIcon = $derived(typeof showUploadList === 'object' ? (showUploadList.showPreviewIcon ?? true) : true);
  const showRemoveIcon = $derived(typeof showUploadList === 'object' ? (showUploadList.showRemoveIcon ?? true) : true);
  const showDownloadIcon = $derived(typeof showUploadList === 'object' ? (showUploadList.showDownloadIcon ?? true) : true);
  const isPictureTileMode = $derived(listType === 'picture-card' || listType === 'picture-circle');
  const limitReached = $derived(items.length >= normalizedMaxFiles);
  const hideNonPictureTrigger = $derived(Boolean(hideOnExceedLimit) && limitReached);
  const showPictureCardTile = $derived(
    isPictureTileMode && !children && ((hideOnExceedLimit ?? true) ? !limitReached : true),
  );
  const anatomy = $derived(resolveSemanticAnatomy({
    component: 'Upload',
    props: { listType, multiple, drag, disabled, size: resolvedSize, allowPaste: effectiveAllowPaste },
    baseClasses: { root: 'svadmin-file-upload', dropzone: 'svadmin-file-upload-dropzone', list: 'svadmin-file-upload-list', preview: 'svadmin-file-upload-thumb' },
    configClassNames: config.semanticClassNames, configStyles: config.semanticStyles, classNames, styles: slotStyles,
  }));

  function handleDragEnter(event: DragEvent): void {
    event.preventDefault();
    if (!disabled) dragOver = true;
  }

  function handleDragOver(event: DragEvent): void {
    event.preventDefault();
    if (!disabled) dragOver = true;
  }

  function handleDragLeave(event: DragEvent): void {
    const target = event.currentTarget as HTMLElement | null;
    const related = event.relatedTarget as Node | null;
    if (!target || !related || !target.contains(related)) dragOver = false;
  }

  function handleDrop(event: DragEvent): void {
    event.preventDefault();
    dragOver = false;
    if (disabled) return;
    if (directory) {
      void extractDropFiles(event.dataTransfer, true).then((files) => {
        if (files.length > 0) addFiles(files);
      });
      return;
    }
    addFiles(Array.from(event.dataTransfer?.files ?? []));
  }

  function handleKeydown(event: KeyboardEvent): void {
    if (disabled) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      input?.click();
    }
  }
  function handleTriggerKeydown(event: KeyboardEvent): void {
    const target = event.target as HTMLElement | null;
    if (target && target !== triggerWrapEl && target.closest('button, a[href], input, select, textarea, [role="button"]')) return;
    if (triggerWrapEl?.getAttribute('role') !== 'button') return;
    handleKeydown(event);
  }
</script>

{#snippet pictureCardTile()}
  <button type="button" class={`svadmin-file-upload-picture-card-btn inline-flex h-20 w-20 flex-col items-center justify-center gap-1 border border-dashed border-border bg-muted/40 text-xs text-muted-foreground hover:border-primary hover:text-primary cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${listType === 'picture-circle' ? 'rounded-full' : 'rounded-sm'}`}
    data-svadmin-upload-picture-trigger data-drag-over={dragOver ? 'true' : undefined} aria-label={ariaLabel ?? i18n.t('upload.selectOrDrop')} aria-describedby={describedby} disabled={disabled || limitReached}
    onclick={() => { if (!disabled && !limitReached) input?.click(); }} ondragenter={handleDragEnter} ondragover={handleDragOver} ondragleave={handleDragLeave} ondrop={handleDrop}>
    <Plus class="size-5" aria-hidden="true" />
    <span>{i18n.t('common.upload', undefined) || '+'}</span>
  </button>
{/snippet}

<div class={cn(anatomy.classes.root, className)} style={joinInlineStyles(styleProp, anatomy.styles.root)} data-list-type={listType} data-size={resolvedSize} data-paste-enabled={effectiveAllowPaste ? "true" : undefined} data-limit-reached={limitReached ? "true" : undefined} onpaste={handlePaste}>
  <input bind:this={input} type="file" {id} name={effectiveUpload ? undefined : name} {accept} {multiple}
    webkitdirectory={directory ? true : undefined} disabled={disabled} required={effectiveUpload ? false : required}
    aria-label={ariaLabel} aria-invalid={invalid || undefined} aria-describedby={describedby}
    class="svadmin-file-upload-input" onchange={handleInput} />
  {#if children}
    {#if !hideNonPictureTrigger}
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div
        bind:this={triggerWrapEl}
        use:uploadTriggerA11yAction={disabled}
        class="svadmin-file-upload-trigger inline-flex"
        onclick={() => { if (!disabled) input?.click(); }}
        onkeydown={handleTriggerKeydown}
        ondragenter={drag ? handleDragEnter : undefined}
        ondragover={drag ? handleDragOver : undefined}
        ondragleave={drag ? handleDragLeave : undefined}
        ondrop={drag ? handleDrop : undefined}
      >
        {@render children()}
      </div>
    {/if}
  {:else if isPictureTileMode}
    {#if !listVisible && showPictureCardTile}{@render pictureCardTile()}{/if}
  {:else if !drag}
    {#if !hideNonPictureTrigger}
      <Button type="button" variant="outline" size="sm" data-svadmin-upload-button-trigger {disabled} onclick={() => { if (!disabled) input?.click(); }}>
        <Upload class="size-3.5 me-1" aria-hidden="true" />
        <span>{i18n.t('common.upload', undefined) || 'Upload'}</span>
      </Button>
    {/if}
  {:else if !hideNonPictureTrigger}
    <div class={anatomy.classes.dropzone} style={anatomy.styles.dropzone} role="button" tabindex={disabled ? -1 : 0} aria-disabled={disabled}
      aria-label={ariaLabel} aria-describedby={describedby} data-invalid={invalid || undefined} data-drag-over={dragOver ? 'true' : undefined}
      onclick={() => { if (!disabled) input?.click(); }} onkeydown={handleKeydown}
      ondragenter={handleDragEnter} ondragover={handleDragOver} ondragleave={handleDragLeave} ondrop={handleDrop}>
      <Upload aria-hidden="true" />
      <span>{i18n.t('upload.selectOrDrop')}</span>
    </div>
  {/if}
  {#if pendingCrop}
    <ImageCropModal open={true} file={pendingCrop.file} aspectRatio={cropOptions.aspectRatio} circularCrop={cropOptions.circular} quality={cropOptions.quality} onConfirm={(cropped: File) => { const p = pendingCrop; pendingCrop = null; p?.resolve(cropped); }} onCancel={() => { const p = pendingCrop; pendingCrop = null; p?.resolve(null); }} />
  {/if}

  <div role="status" aria-live="polite" class={isPictureTileMode || !showCount ? 'sr-only' : undefined}>
    {i18n.t('upload.selectedCount', { count: String(items.length), max: String(normalizedMaxFiles) })}
  </div>
  {#if rejected.length}
    <ul aria-label={i18n.t('upload.rejectedFiles')}>
      {#each rejected as rejection (rejection)}
        <li>{rejection.name}: {rejectionLabel(rejection.reason)}</li>
      {/each}
    </ul>
  {/if}

  {#if listVisible && (items.length || isPictureTileMode)}
    <ul
      class={cn(anatomy.classes.list, listType === 'picture-circle' ? 'svadmin-upload--picture-card svadmin-upload--picture-circle' : listType === 'picture-card' ? 'svadmin-upload--picture-card' : listType === 'picture' || listType === 'picture-list' ? 'svadmin-upload--picture svadmin-upload--picture-list' : '')}
      style={anatomy.styles.list}
      aria-label={i18n.t('upload.selectedFiles')}
    >
      {#each items as item, idx (item.id)}
        {@const thumb = itemPreviewSrc(item)}
        <li
          class={anatomy.classes.item || undefined}
          style={anatomy.styles.item}
          draggable={sortable && !disabled ? true : undefined}
          data-upload-item-id={item.id}
          data-upload-status={item.status}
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
              <MediaThumbnail src={thumb} alt={item.file.name} fileName={item.file.name} size="full" fit="cover" showOverlay={false} class={anatomy.classes.preview} />
            {/if}
            <div class="min-w-0 flex-1 space-y-1">
              <div class="flex items-center gap-2">
                <span class="svadmin-file-upload-name">{item.file.name}</span>
                <span class="svadmin-file-upload-status">
                  {#if item.status === 'uploading'}{item.progress}%{:else}{i18n.t(`upload.status.${item.status}`)}{/if}
                </span>
              </div>
              {#if item.status === 'uploading'}
                <div class="svadmin-file-upload__progress h-1 w-full overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={item.progress} aria-valuemin={0} aria-valuemax={100}>
                  <div class="h-full bg-primary transition-all" style={`width:${item.progress}%`}></div>
                </div>
              {/if}
            </div>
            {#if showDownloadIcon && (thumb || onDownload)}
              <a href={thumb ?? '#'} download={item.file.name} data-upload-download={item.id} aria-label={componentText(i18n, i18n.locale, 'common.download')} title={componentText(i18n, i18n.locale, 'common.download')}
                onclick={(event) => { if (onDownload) { event.preventDefault(); onDownload(item); } }}
                class="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground">
                <Download aria-hidden="true" class="size-3.5" />
              </a>
            {/if}
            {#if showPreviewIcon && listType !== 'text' && (thumb || onPreview)}
              <Button type="button" variant="ghost" size="icon-sm" aria-label={componentText(i18n, i18n.locale, 'upload.preview')} title={componentText(i18n, i18n.locale, 'upload.preview')} onclick={() => openPreview(item)}>
                <Eye aria-hidden="true" />
              </Button>
            {/if}
            {#if item.status === 'uploading'}
              <Button type="button" variant="ghost" size="icon-sm" aria-label={i18n.t('upload.cancel')} title={i18n.t('upload.cancel')} aria-describedby={describedby} aria-invalid={invalid || undefined} onclick={() => cancel(item.id)}><Ban aria-hidden="true" /></Button>
            {:else if item.status === 'error' || item.status === 'cancelled'}
              <Button type="button" variant="ghost" size="icon-sm" aria-label={i18n.t('upload.retry')} title={i18n.t('upload.retry')} aria-describedby={describedby} aria-invalid={invalid || undefined} {disabled} onclick={() => retry(item)}><RotateCw aria-hidden="true" /></Button>
            {/if}
            {#if showRemoveIcon}
              <Button type="button" variant="ghost" size="icon-sm" aria-label={i18n.t('upload.remove')} title={i18n.t('upload.remove')} aria-describedby={describedby} aria-invalid={invalid || undefined} {disabled} onclick={() => remove(item.id)}><X aria-hidden="true" /></Button>
            {/if}
            {#if item.status === 'error' || item.status === 'cancelled'}<span role="alert">{i18n.t(item.status === 'cancelled' ? 'upload.cancelled' : 'upload.failed')}</span>{/if}
            {#if item.cleanupStatus === 'pending'}<span role="status">{i18n.t('upload.cleanupPending')}</span>{/if}
            {#if item.cleanupStatus === 'error'}<span role="alert">{i18n.t('upload.cleanupFailed')}</span>{/if}
          {/if}
        </li>
      {/each}
      {#if showPictureCardTile}{@render pictureCardTile()}{/if}
    </ul>
  {/if}
  {#if tip}
    <div class="svadmin-file-upload-tip mt-1.5 text-xs text-muted-foreground" data-upload-tip>{#if typeof tip === 'string'}{tip}{:else}{@render tip()}{/if}</div>
  {/if}
  {#if previewModalItem}
    {@const modalSrc = itemPreviewSrc(previewModalItem)}
    {@const activeIndex = previewGallery.findIndex(entry => entry.id === previewModalItem?.id)}
    {#if modalSrc}
      <ImagePreview hideTrigger bind:open={previewOpen} src={modalSrc} alt={previewModalItem.file.name} images={previewGallery.map(({ src, alt }) => ({ src, alt }))} initialIndex={Math.max(0, activeIndex)} />
    {/if}
  {/if}
</div>

<style>
  .svadmin-file-upload-input { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
  /* Official drag trigger: 2px radius, dashed neutral border, fill-1, 50px vertical padding. */
  .svadmin-file-upload-dropzone { display: flex; align-items: center; justify-content: center; gap: 8px; padding: 50px 0; border: 1px dashed var(--svadmin-upload-dropzone-border-color, var(--border)); border-radius: var(--svadmin-upload-radius, var(--border-radius-small, 2px)); background: var(--svadmin-upload-dropzone-bg, var(--svadmin-fill-1, var(--muted))); color: var(--foreground); cursor: pointer; }
  .svadmin-file-upload-dropzone:hover:not([aria-disabled="true"]) { border-color: var(--svadmin-text-3, var(--border)); background: var(--svadmin-upload-dropzone-hover-bg, var(--svadmin-fill-3, var(--muted))); }
  .svadmin-file-upload-dropzone[data-drag-over="true"],
  .svadmin-file-upload-picture-card-btn[data-drag-over="true"] { border-color: var(--primary); background: var(--primary-light-1, var(--accent)); color: var(--primary); }
  .svadmin-file-upload-dropzone[aria-disabled="true"] { cursor: not-allowed; opacity: 1; border-color: var(--svadmin-text-4); background: var(--svadmin-fill-1, var(--muted)); color: var(--svadmin-text-4); }
  .svadmin-file-upload-list { display: grid; gap: 12px; margin: 12px 0 0; padding: 0; list-style: none; }
  .svadmin-file-upload-list li { display: flex; align-items: center; gap: 8px; min-width: 0; box-sizing: border-box; padding-block: 8px; padding-inline: 12px 10px; border-radius: var(--svadmin-upload-radius, var(--border-radius-small, 2px)); background: var(--svadmin-upload-item-bg, var(--svadmin-fill-1, var(--muted))); font-size: var(--svadmin-text-body); }
  .svadmin-file-upload-list.svadmin-upload--picture-card { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
  .svadmin-file-upload-list.svadmin-upload--picture-card li { position: relative; flex-direction: column; justify-content: center; width: 80px; height: 80px; padding: 4px; overflow: hidden; border: 1px solid var(--border); }
  .svadmin-file-upload-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .svadmin-file-upload-status { color: var(--muted-foreground); font-size: 0.875rem; }
</style>
