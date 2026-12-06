import type { ChunkUploadHandler, UploadSession } from './file-upload-types.js';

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

export async function uploadFileInChunks(
  file: File,
  session: UploadSession,
  uploadChunk: ChunkUploadHandler,
  chunkSize = 1024 * 1024,
): Promise<{ url?: string; uploadId?: string } | undefined> {
  const safeSize = Math.max(1024, Math.floor(chunkSize));
  const totalChunks = Math.max(1, Math.ceil(file.size / safeSize));
  let activeUploadId: string | undefined;
  let lastUrl: string | undefined;

  for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex += 1) {
    if (session.signal.aborted) {
      throw new DOMException('Upload aborted', 'AbortError');
    }
    const start = chunkIndex * safeSize;
    const end = Math.min(file.size, start + safeSize);
    const chunk = file.slice(start, end, file.type);
    const receipt = await uploadChunk({
      file,
      chunk,
      chunkIndex,
      totalChunks,
      signal: session.signal,
      ...(activeUploadId !== undefined ? { uploadId: activeUploadId } : {}),
    });
    if (receipt?.uploadId) {
      activeUploadId = receipt.uploadId;
      session.setUploadId(activeUploadId);
    }
    if (receipt?.url) {
      lastUrl = receipt.url;
    }
    session.onProgress(Math.round(((chunkIndex + 1) / totalChunks) * 100));
  }

  return {
    ...(lastUrl !== undefined ? { url: lastUrl } : {}),
    ...(activeUploadId !== undefined ? { uploadId: activeUploadId } : {}),
  };
}

export function acceptsUploadFile(file: File, accept: string): boolean {
  if (!accept.trim()) return true;
  return accept.split(',').map((token) => token.trim().toLowerCase()).some((token) =>
    token === file.type.toLowerCase()
    || (token.endsWith('/*') && file.type.toLowerCase().startsWith(token.slice(0, -1)))
    || (token.startsWith('.') && file.name.toLowerCase().endsWith(token)),
  );
}

export function validateUploadFile(file: File, accept: string, maxSize?: number): string | undefined {
  if (!acceptsUploadFile(file, accept)) return 'File type is not accepted.';
  if (maxSize !== undefined && (!Number.isSafeInteger(maxSize) || maxSize < 0 || file.size > maxSize)) {
    return 'File is too large.';
  }
  return undefined;
}

export function mapUploadRejectionKey(reason: string): string {
  if (reason === 'File type is not accepted.') return 'upload.typeRejected';
  if (reason === 'File is too large.') return 'upload.tooLarge';
  if (reason === 'Maximum file count exceeded.') return 'upload.tooMany';
  return 'upload.failed';
}
