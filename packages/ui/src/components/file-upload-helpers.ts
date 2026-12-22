import type { UploadHandler, UploadItem } from './file-upload-types.js';
export { uploadFileInChunks } from './file-upload-chunked.js';

export interface CustomRequestOptions {
  file: File;
  filename?: string | undefined;
  headers?: Record<string, string> | undefined;
  withCredentials?: boolean | undefined;
  data?: Record<string, string | Blob> | undefined;
  signal: AbortSignal;
  onProgress: (event: { percent: number }) => void;
  onSuccess: (response?: unknown, file?: File) => void;
  onError: (error: unknown) => void;
}

export type CustomRequestHandler =
  | ((options: CustomRequestOptions) => void)
  | ((options: CustomRequestOptions) => { abort?: () => void } | Promise<unknown> | undefined);

export interface FileSystemEntryLike {
  isFile?: boolean;
  isDirectory?: boolean;
  file?: (
    onSuccess: (file: File) => void,
    onError?: (error: unknown) => void,
  ) => void;
  createReader?: () => {
    readEntries: (
      onSuccess: (entries: FileSystemEntryLike[]) => void,
      onError?: (error: unknown) => void,
    ) => void;
  };
}

interface DataTransferItemWithEntry {
  kind: string;
  webkitGetAsEntry?: () => FileSystemEntryLike | null;
  getAsFile?: () => File | null;
}

async function readEntryFiles(entry: FileSystemEntryLike): Promise<File[]> {
  if (entry.isFile && typeof entry.file === 'function') {
    return new Promise((resolve) => {
      entry.file?.(
        (file) => resolve([file]),
        () => resolve([]),
      );
    });
  }
  if (entry.isDirectory && typeof entry.createReader === 'function') {
    const reader = entry.createReader();
    const collected: File[] = [];
    const readBatch = (): Promise<FileSystemEntryLike[]> =>
      new Promise((resolve) => {
        reader.readEntries(
          (entries) => resolve(entries),
          () => resolve([]),
        );
      });
    while (true) {
      const batch = await readBatch();
      if (batch.length === 0) break;
      for (const child of batch) {
        collected.push(...(await readEntryFiles(child)));
      }
    }
    return collected;
  }
  return [];
}

export async function extractDropFiles(
  dataTransfer: DataTransfer | null | undefined,
  directory: boolean,
): Promise<File[]> {
  if (!dataTransfer) return [];
  if (directory && dataTransfer.items && dataTransfer.items.length > 0) {
    const items = Array.from(dataTransfer.items) as unknown as DataTransferItemWithEntry[];
    const entries = items
      .map((item) => item.webkitGetAsEntry?.() ?? null)
      .filter((entry): entry is FileSystemEntryLike => entry !== null);
    if (entries.length > 0) {
      const files: File[] = [];
      for (const entry of entries) {
        files.push(...(await readEntryFiles(entry)));
      }
      if (files.length > 0) return files;
    }
  }
  return Array.from(dataTransfer.files ?? []);
}

export function createCustomRequestUploadHandler(
  customRequest: CustomRequestHandler,
  config: {
    name?: string | undefined;
    headers?: Record<string, string> | undefined;
    data?: Record<string, string | Blob> | ((file: File) => Record<string, string | Blob>) | undefined;
    withCredentials?: boolean | undefined;
  },
): UploadHandler {
  return (file, session) =>
    new Promise<{ url?: string; uploadId?: string }>((resolve, reject) => {
      let settled = false;
      const resolvedData = typeof config.data === 'function' ? config.data(file) : config.data;
      const result = customRequest({
        file,
        filename: config.name,
        headers: config.headers,
        withCredentials: config.withCredentials,
        data: resolvedData,
        signal: session.signal,
        onProgress: ({ percent }) => {
          session.onProgress(percent);
        },
        onSuccess: (response) => {
          if (settled) return;
          settled = true;
          const rec = response && typeof response === 'object' ? (response as Record<string, unknown>) : undefined;
          resolve({
            ...(typeof rec?.['url'] === 'string' ? { url: rec['url'] } : {}),
            ...(typeof rec?.['uploadId'] === 'string' ? { uploadId: rec['uploadId'] } : {}),
          });
        },
        onError: (err) => {
          if (settled) return;
          settled = true;
          reject(err instanceof Error ? err : new Error(String(err || 'Upload failed.')));
        },
      });
      const abortHandle = result && typeof result === 'object' && 'abort' in result
        ? (result as { abort?: () => void })
        : undefined;
      session.signal.addEventListener('abort', () => {
        abortHandle?.abort?.();
        if (!settled) {
          settled = true;
          reject(new DOMException('Upload aborted', 'AbortError'));
        }
      }, { once: true });
    });
}

export function reorderList<T>(items: readonly T[], fromIndex: number, toIndex: number): T[] {
  if (
    fromIndex < 0
    || toIndex < 0
    || fromIndex >= items.length
    || toIndex >= items.length
    || fromIndex === toIndex
  ) {
    return [...items];
  }
  const next = [...items];
  const [moved] = next.splice(fromIndex, 1);
  if (moved !== undefined) {
    next.splice(toIndex, 0, moved);
  }
  return next;
}

export function extractClipboardFiles(dataTransfer: DataTransfer | null | undefined): File[] {
  if (!dataTransfer) return [];
  if (dataTransfer.files && dataTransfer.files.length > 0) {
    return Array.from(dataTransfer.files);
  }
  const out: File[] = [];
  if (dataTransfer.items) {
    for (const item of Array.from(dataTransfer.items)) {
      if (item.kind === 'file') {
        const file = item.getAsFile();
        if (file) out.push(file);
      }
    }
  }
  return out;
}

export function isImageFile(file: File | { type?: string; name?: string }): boolean {
  if (file.type && file.type.startsWith('image/')) return true;
  return Boolean(file.name && /\.(?:png|jpe?g|gif|webp|avif|svg)$/iu.test(file.name));
}

export function createPreviewUrl(file: File): string | undefined {
  if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return undefined;
  try {
    return URL.createObjectURL(file);
  } catch {
    return undefined;
  }
}

export function revokePreviewUrl(url: string | undefined): void {
  if (!url || typeof URL === 'undefined' || typeof URL.revokeObjectURL !== 'function') return;
  if (!url.startsWith('blob:')) return;
  try {
    URL.revokeObjectURL(url);
  } catch {
    // Ignore revoke failures in constrained runtimes.
  }
}

const STRICT_DANGEROUS_EXTENSIONS = new Set([
  '.exe', '.bat', '.cmd', '.com', '.msi', '.scr', '.vbs', '.ps1', '.sh', '.dll', '.jar', '.hta',
]);

const MIME_EXTENSION_WHITELIST: Readonly<Record<string, readonly string[]>> = {
  'image/*': ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.avif', '.svg', '.bmp', '.ico', '.tif', '.tiff', '.heic'],
  'image/png': ['.png'],
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/gif': ['.gif'],
  'image/webp': ['.webp'],
  'image/avif': ['.avif'],
  'image/svg+xml': ['.svg'],
  'audio/*': ['.mp3', '.wav', '.ogg', '.m4a', '.aac', '.flac', '.webm'],
  'video/*': ['.mp4', '.webm', '.mov', '.mkv', '.avi', '.m4v'],
  'text/*': ['.txt', '.csv', '.md', '.log', '.tsv'],
  'text/plain': ['.txt', '.log'],
  'text/csv': ['.csv'],
  'text/markdown': ['.md'],
  'application/pdf': ['.pdf'],
  'application/json': ['.json'],
  'application/zip': ['.zip'],
  'application/msword': ['.doc'],
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
  'application/vnd.ms-excel': ['.xls'],
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
  'application/vnd.ms-powerpoint': ['.ppt'],
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': ['.pptx'],
};

function extractFileExtension(fileName: string): string {
  const clean = fileName.trim().toLowerCase();
  const dot = clean.lastIndexOf('.');
  if (dot <= 0 || dot === clean.length - 1) return '';
  return clean.slice(dot);
}

export function acceptsUploadFile(file: File, accept: string, strictAccept = false): boolean {
  const trimmed = accept.trim();
  const ext = extractFileExtension(file.name);
  const tokens = trimmed
    ? trimmed.split(',').map((token) => token.trim().toLowerCase()).filter(Boolean)
    : [];

  if (strictAccept) {
    const explicitlyAllowedExts = new Set<string>();
    for (const token of tokens) {
      if (token.startsWith('.')) {
        explicitlyAllowedExts.add(token);
      } else {
        const mapped = MIME_EXTENSION_WHITELIST[token];
        if (mapped) {
          for (const item of mapped) explicitlyAllowedExts.add(item);
        }
      }
    }
    if (ext && STRICT_DANGEROUS_EXTENSIONS.has(ext) && !explicitlyAllowedExts.has(ext)) {
      return false;
    }
    if (tokens.length > 0) {
      if (!ext) return false;
      if (explicitlyAllowedExts.size > 0 && !explicitlyAllowedExts.has(ext)) {
        return false;
      }
    }
  }

  if (tokens.length === 0) return true;
  const mime = file.type.toLowerCase();
  return tokens.some((token) =>
    token === '*/*'
    || (mime !== '' && token === mime)
    || (mime !== '' && token.endsWith('/*') && mime.startsWith(token.slice(0, -1)))
    || (token.startsWith('.') && file.name.toLowerCase().endsWith(token)),
  );
}

export function validateUploadFile(
  file: File,
  accept: string,
  maxSize?: number,
  strictAccept = false,
): string | undefined {
  if (!acceptsUploadFile(file, accept, strictAccept)) return 'File type is not accepted.';
  if (maxSize !== undefined && (!Number.isSafeInteger(maxSize) || maxSize < 0 || file.size > maxSize)) {
    return 'File is too large.';
  }
  return undefined;
}

export type UploadItemUpdate = Partial<Omit<UploadItem, 'error' | 'url' | 'uploadId' | 'cleanupStatus'>> & {
  [K in 'error' | 'url' | 'uploadId' | 'cleanupStatus']?: UploadItem[K] | undefined;
};

/** 遵循 exactOptionalPropertyTypes 安全合并上传条目字段，显式传 undefined 时删除对应键。 */
export function applyUploadItemUpdate(item: UploadItem, update: UploadItemUpdate): UploadItem {
  const next: UploadItem = {
    id: update.id ?? item.id,
    file: update.file ?? item.file,
    status: update.status ?? item.status,
    progress: update.progress ?? item.progress,
  };
  const nextError = 'error' in update ? update.error : item.error;
  const nextUrl = 'url' in update ? update.url : item.url;
  const nextUploadId = 'uploadId' in update ? update.uploadId : item.uploadId;
  const nextCleanupStatus = 'cleanupStatus' in update ? update.cleanupStatus : item.cleanupStatus;
  if (nextError !== undefined) next.error = nextError;
  if (nextUrl !== undefined) next.url = nextUrl;
  if (nextUploadId !== undefined) next.uploadId = nextUploadId;
  if (nextCleanupStatus !== undefined) next.cleanupStatus = nextCleanupStatus;
  return next;
}

export function mapUploadRejectionKey(reason: string): string {
  if (reason === 'File type is not accepted.') return 'upload.typeRejected';
  if (reason === 'File is too large.') return 'upload.tooLarge';
  if (reason === 'Maximum file count exceeded.') return 'upload.tooMany';
  return 'upload.failed';
}

function syncUploadTriggerA11y(node: HTMLElement, disabled: boolean): void {
  const interactive = node.querySelector('button, a[href], input, select, textarea, [role="button"]') !== null;
  if (interactive) {
    node.removeAttribute('role');
    node.removeAttribute('tabindex');
    node.removeAttribute('aria-disabled');
    return;
  }
  node.setAttribute('role', 'button');
  node.tabIndex = disabled ? -1 : 0;
  if (disabled) node.setAttribute('aria-disabled', 'true');
  else node.removeAttribute('aria-disabled');
}

/** 仅在自定义触发子节点不含原生交互元素时补充 role="button" 与 tabindex，避免嵌套交互控件。 */
export function uploadTriggerA11yAction(node: HTMLElement, initialDisabled: boolean) {
  let currentDisabled = initialDisabled;
  syncUploadTriggerA11y(node, currentDisabled);
  const observer = new MutationObserver(() => syncUploadTriggerA11y(node, currentDisabled));
  observer.observe(node, { childList: true, subtree: true });
  return {
    update(nextDisabled: boolean) {
      currentDisabled = nextDisabled;
      syncUploadTriggerA11y(node, currentDisabled);
    },
    destroy() {
      observer.disconnect();
    },
  };
}
