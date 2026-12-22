/**
 * Advanced Enterprise Upload Primitives: Clipboard Screenshot Paste, Recursive Directory Drop,
 * and Pausable/Resumable Chunked Upload Task Controller (`@svadmin/ui` — Horizon-7 `h7-7`).
 */

export interface DirectoryDroppedFile {
  readonly file: File;
  readonly relativePath: string;
}

interface WebkitEntryLike {
  readonly isFile?: boolean;
  readonly isDirectory?: boolean;
  readonly name?: string;
  readonly fullPath?: string;
  readonly file?: (onOk: (f: File) => void, onErr?: (err: unknown) => void) => void;
  readonly createReader?: () => {
    readEntries: (onOk: (entries: WebkitEntryLike[]) => void, onErr?: (err: unknown) => void) => void;
  };
}

/**
 * Extracts pasted `File` items (including unnamed clipboard screenshots normalized with
 * deterministic timestamp filenames) from a `ClipboardEvent.clipboardData` payload.
 */
export function extractClipboardUploadFiles(
  clipboardData: DataTransfer | null | undefined,
  options?: { readonly fallbackFilenamePrefix?: string | undefined; readonly nowMs?: number | undefined },
): File[] {
  if (!clipboardData) return [];
  const prefix = options?.fallbackFilenamePrefix ?? 'pasted-image';
  const stamp = options?.nowMs ?? Date.now();
  const collected: File[] = [];
  const seen = new Set<string>();

  const pushFile = (rawFile: File, idx: number): void => {
    const ext = rawFile.type.includes('/') ? rawFile.type.split('/')[1]?.replace(/[^a-z0-9]/giu, '') || 'png' : 'bin';
    const needsRename = !rawFile.name || rawFile.name === 'image.png' || rawFile.name === 'blob';
    const finalFile =
      needsRename && typeof File !== 'undefined'
        ? new File([rawFile], `${prefix}-${stamp}-${idx}.${ext}`, {
            type: rawFile.type || 'application/octet-stream',
            lastModified: rawFile.lastModified || stamp,
          })
        : rawFile;
    const dedupKey = `${finalFile.name}:${finalFile.size}:${finalFile.type}`;
    if (!seen.has(dedupKey)) {
      seen.add(dedupKey);
      collected.push(finalFile);
    }
  };

  if (clipboardData.items) {
    let idx = 0;
    for (const item of Array.from(clipboardData.items)) {
      if (item.kind === 'file') {
        const f = item.getAsFile();
        if (f) pushFile(f, idx++);
      }
    }
  }
  if (collected.length === 0 && clipboardData.files) {
    Array.from(clipboardData.files).forEach((f, i) => pushFile(f, i));
  }
  return collected;
}

async function traverseEntryTree(entry: WebkitEntryLike, parentPath: string): Promise<DirectoryDroppedFile[]> {
  const cleanName = (entry.name ?? '').replace(/^\/+|\/+$/gu, '');
  const currentPath = parentPath ? `${parentPath}/${cleanName}` : cleanName;

  if (entry.isFile && typeof entry.file === 'function') {
    return new Promise((resolve) => {
      entry.file?.(
        (f) => resolve([{ file: f, relativePath: currentPath || f.name }]),
        () => resolve([]),
      );
    });
  }

  if (entry.isDirectory && typeof entry.createReader === 'function') {
    const reader = entry.createReader();
    const out: DirectoryDroppedFile[] = [];
    while (true) {
      const batch = await new Promise<WebkitEntryLike[]>((resolve) => {
        reader.readEntries(
          (entries) => resolve(entries),
          () => resolve([]),
        );
      });
      if (batch.length === 0) break;
      for (const child of batch) {
        out.push(...(await traverseEntryTree(child, currentPath)));
      }
    }
    return out;
  }
  return [];
}

/**
 * Recursively traverses dropped folders via `webkitGetAsEntry()` (handling multi-batch
 * `DirectoryReader.readEntries()` > 100 entries) and preserves each file's POSIX `relativePath`.
 */
export async function extractDroppedDirectoryFiles(
  dataTransfer: DataTransfer | null | undefined,
): Promise<DirectoryDroppedFile[]> {
  if (!dataTransfer) return [];
  const entries: WebkitEntryLike[] = [];
  if (dataTransfer.items) {
    for (const item of Array.from(dataTransfer.items)) {
      const withEntry = item as DataTransferItem & { webkitGetAsEntry?: () => WebkitEntryLike | null };
      const entry = withEntry.webkitGetAsEntry?.();
      if (entry) entries.push(entry);
    }
  }
  if (entries.length > 0) {
    const nested: DirectoryDroppedFile[] = [];
    for (const entry of entries) {
      nested.push(...(await traverseEntryTree(entry, '')));
    }
    return nested;
  }
  return Array.from(dataTransfer.files ?? []).map((file) => ({
    file,
    relativePath: file.webkitRelativePath || file.name,
  }));
}

export type ChunkedUploadTaskStatus = 'idle' | 'uploading' | 'paused' | 'completed' | 'aborted' | 'error';

export interface ChunkedUploadProgressSnapshot {
  readonly status: ChunkedUploadTaskStatus;
  readonly uploadedChunks: number;
  readonly totalChunks: number;
  readonly uploadedBytes: number;
  readonly totalBytes: number;
  readonly percent: number;
}

export interface ChunkedUploadTaskOptions {
  readonly file: Blob;
  readonly fileId?: string | undefined;
  readonly chunkSizeBytes?: number | undefined;
  readonly maxRetries?: number | undefined;
  readonly retryBaseDelayMs?: number | undefined;
  readonly probeUploadedChunks?: ((fileId: string, totalChunks: number) => Promise<readonly number[]>) | undefined;
  readonly uploadChunk: (params: {
    readonly fileId: string;
    readonly chunkIndex: number;
    readonly totalChunks: number;
    readonly chunk: Blob;
    readonly signal: AbortSignal;
  }) => Promise<void>;
  readonly completeUpload?: ((fileId: string, totalChunks: number) => Promise<{ url?: string } | undefined>) | undefined;
  readonly onProgress?: ((snapshot: ChunkedUploadProgressSnapshot) => void) | undefined;
}

export interface ChunkedUploadTaskController {
  readonly fileId: string;
  readonly totalChunks: number;
  start(): Promise<ChunkedUploadProgressSnapshot>;
  pause(): void;
  resume(): Promise<ChunkedUploadProgressSnapshot>;
  abort(): void;
  getState(): ChunkedUploadProgressSnapshot;
}

/**
 * Resumable, pausable, and abortable chunked file upload task controller with server-probed
 * instant resume (`probeUploadedChunks`) and per-chunk exponential retry backoff.
 */
export function createChunkedUploadTask(options: ChunkedUploadTaskOptions): ChunkedUploadTaskController {
  const chunkSize = Math.max(1024, options.chunkSizeBytes ?? 2 * 1024 * 1024);
  const totalBytes = options.file.size;
  const totalChunks = Math.max(1, Math.ceil(totalBytes / chunkSize));
  const maxRetries = Math.max(0, options.maxRetries ?? 2);
  const retryBaseDelayMs = Math.max(1, options.retryBaseDelayMs ?? 30);
  const fileId = options.fileId ?? `upload_${totalBytes}_${totalChunks}`;

  const completedSet = new Set<number>();
  let status: ChunkedUploadTaskStatus = 'idle';
  let activeAbort: AbortController | null = null;
  let probed = false;

  const snapshot = (): ChunkedUploadProgressSnapshot => {
    let uploadedBytes = 0;
    for (const idx of completedSet) {
      const start = idx * chunkSize;
      const end = Math.min(totalBytes, start + chunkSize);
      uploadedBytes += Math.max(0, end - start);
    }
    const percent = totalBytes === 0 ? 100 : Math.min(100, Math.round((uploadedBytes / totalBytes) * 100));
    return {
      status,
      uploadedChunks: completedSet.size,
      totalChunks,
      uploadedBytes,
      totalBytes,
      percent,
    };
  };

  const emit = (): ChunkedUploadProgressSnapshot => {
    const snap = snapshot();
    options.onProgress?.(snap);
    return snap;
  };

  async function runLoop(): Promise<ChunkedUploadProgressSnapshot> {
    if (status === 'aborted' || status === 'completed') return snapshot();
    status = 'uploading';
    activeAbort = new AbortController();
    const signal = activeAbort.signal;
    emit();

    try {
      if (!probed && options.probeUploadedChunks) {
        const remoteDone = await options.probeUploadedChunks(fileId, totalChunks);
        for (const idx of remoteDone) {
          if (Number.isInteger(idx) && idx >= 0 && idx < totalChunks) completedSet.add(idx);
        }
        probed = true;
        emit();
      }

      for (let i = 0; i < totalChunks; i += 1) {
        if (status !== 'uploading' || signal.aborted) return emit();
        if (completedSet.has(i)) continue;

        const start = i * chunkSize;
        const end = Math.min(totalBytes, start + chunkSize);
        const chunkBlob = options.file.slice(start, end);

        let attempt = 0;
        while (true) {
          try {
            await options.uploadChunk({
              fileId,
              chunkIndex: i,
              totalChunks,
              chunk: chunkBlob,
              signal,
            });
            completedSet.add(i);
            emit();
            break;
          } catch (err) {
            if (status !== 'uploading' || signal.aborted) return emit();
            if (attempt >= maxRetries) {
              status = 'error';
              emit();
              throw err;
            }
            const backoffMs = retryBaseDelayMs * 2 ** attempt;
            attempt += 1;
            await new Promise((r) => setTimeout(r, backoffMs));
          }
        }
      }

      if (options.completeUpload) {
        await options.completeUpload(fileId, totalChunks);
      }
      status = 'completed';
      return emit();
    } finally {
      activeAbort = null;
    }
  }

  return {
    fileId,
    totalChunks,
    start: () => runLoop(),
    pause() {
      if (status === 'uploading') {
        status = 'paused';
        activeAbort?.abort();
        emit();
      }
    },
    resume() {
      if (status === 'paused' || status === 'error' || status === 'idle') {
        return runLoop();
      }
      return Promise.resolve(snapshot());
    },
    abort() {
      status = 'aborted';
      activeAbort?.abort();
      emit();
    },
    getState: snapshot,
  };
}
