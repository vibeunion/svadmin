/** FileUpload 的共享队列与回调契约；单独文件便于非 Svelte 单元静态检查。 */
export type UploadItemStatus = 'queued' | 'uploading' | 'success' | 'error' | 'cancelled';

export interface UploadItem {
  id: string;
  file: File;
  status: UploadItemStatus;
  progress: number;
  url?: string;
  error?: string;
  uploadId?: string;
  cleanupStatus?: 'pending' | 'success' | 'error';
}

export interface UploadSession {
  signal: AbortSignal;
  idempotencyKey: string;
  setUploadId: (uploadId: string) => void;
  onProgress: (progress: number) => void;
}

export interface UploadCancellation {
  uploadId: string;
  idempotencyKey: string;
  reason: 'cancel' | 'remove' | 'replace' | 'scope-change' | 'unmount';
}

export interface UploadHandler {
  (file: File, session: UploadSession):
    Promise<{ url?: string; uploadId?: string } | undefined> | Promise<void>;
}

export type BeforeUploadResult = boolean | File | Blob;

export interface BeforeUploadHandler {
  (file: File, fileList: File[]): BeforeUploadResult | Promise<BeforeUploadResult>;
}

export interface ChunkUploadPayload {
  file: File;
  chunk: Blob;
  chunkIndex: number;
  totalChunks: number;
  offsetBytes?: number | undefined;
  chunkBytes?: number | undefined;
  uploadId?: string;
  signal: AbortSignal;
}

export interface ChunkUploadHandler {
  (payload: ChunkUploadPayload):
    Promise<{ url?: string; uploadId?: string } | undefined> | Promise<void>;
}

export interface ChunkProbePayload {
  readonly file: File;
  readonly chunkSize: number;
  readonly totalChunks: number;
  readonly idempotencyKey: string;
  readonly signal: AbortSignal;
}

export interface ChunkProbeResult {
  readonly uploadId?: string | undefined;
  readonly uploadedChunks?: readonly number[] | undefined;
  readonly complete?: boolean | undefined;
  readonly url?: string | undefined;
}

export interface ChunkProbeHandler {
  (payload: ChunkProbePayload): Promise<ChunkProbeResult | undefined> | ChunkProbeResult | undefined;
}

export interface ChunkUploadOptions {
  readonly chunkSize?: number | undefined;
  readonly concurrency?: number | undefined;
  readonly maxRetries?: number | undefined;
  readonly retryDelayMs?: number | undefined;
  readonly initialUploadId?: string | undefined;
  readonly probeUploadedChunks?: ChunkProbeHandler | undefined;
}

export interface UploadCancelHandler {
  (file: File, cancellation: UploadCancellation): Promise<void>;
}
