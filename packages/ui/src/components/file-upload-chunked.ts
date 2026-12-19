import type {
  ChunkProbeHandler,
  ChunkUploadHandler,
  ChunkUploadOptions,
  UploadSession,
} from './file-upload-types.js';

/**
 * 分片断点续传与并发上传调度器。
 *
 * 特性：
 * 1. `probeUploadedChunks`: 上传前探测服务端已落盘分片索引与已有 `uploadId`，跳过已成功分片实现断点续传；
 * 2. `concurrency`: 受控并发工作协程（默认 `1`，可配 `2..8` 加速大文件吞吐）；
 * 3. `maxRetries`: 单分片瞬时网络失败指数退避重试，遇到 `AbortSignal` 立即中止；
 * 4. 字节级单调递增进度汇总（跳过分片的字节立即计入已完成基线）。
 */
export async function uploadFileInChunks(
  file: File,
  session: UploadSession,
  uploadChunk: ChunkUploadHandler,
  chunkSizeOrOptions: number | ChunkUploadOptions = 1024 * 1024,
): Promise<{ url?: string; uploadId?: string } | undefined> {
  const opts: ChunkUploadOptions =
    typeof chunkSizeOrOptions === 'number'
      ? { chunkSize: chunkSizeOrOptions }
      : chunkSizeOrOptions;

  const safeSize = Math.max(1024, Math.floor(opts.chunkSize ?? 1024 * 1024));
  const concurrency = Math.max(1, Math.min(16, Math.floor(opts.concurrency ?? 1)));
  const maxRetries = Math.max(0, Math.min(5, Math.floor(opts.maxRetries ?? 0)));
  const retryDelayMs = Math.max(0, Math.floor(opts.retryDelayMs ?? 120));
  const totalChunks = Math.max(1, Math.ceil(file.size / safeSize));

  if (session.signal.aborted) {
    throw new DOMException('Upload aborted', 'AbortError');
  }

  let activeUploadId: string | undefined = opts.initialUploadId;
  let lastUrl: string | undefined;
  const skippedSet = new Set<number>();

  const probe: ChunkProbeHandler | undefined = opts.probeUploadedChunks;
  if (probe) {
    const probeResult = await probe({
      file,
      chunkSize: safeSize,
      totalChunks,
      idempotencyKey: session.idempotencyKey,
      signal: session.signal,
    });
    if (session.signal.aborted) {
      throw new DOMException('Upload aborted', 'AbortError');
    }
    if (probeResult?.uploadId) {
      activeUploadId = probeResult.uploadId;
      session.setUploadId(activeUploadId);
    }
    if (probeResult?.url) {
      lastUrl = probeResult.url;
    }
    for (const idx of probeResult?.uploadedChunks ?? []) {
      if (Number.isInteger(idx) && idx >= 0 && idx < totalChunks) {
        skippedSet.add(idx);
      }
    }
    if (probeResult?.complete && skippedSet.size >= totalChunks) {
      session.onProgress(100);
      return {
        ...(lastUrl !== undefined ? { url: lastUrl } : {}),
        ...(activeUploadId !== undefined ? { uploadId: activeUploadId } : {}),
      };
    }
  } else if (activeUploadId !== undefined) {
    session.setUploadId(activeUploadId);
  }

  const chunkByteSize = (index: number): number => {
    if (file.size === 0) return 0;
    const start = index * safeSize;
    const end = Math.min(file.size, start + safeSize);
    return Math.max(0, end - start);
  };

  let completedChunks = skippedSet.size;
  let completedBytes = 0;
  for (const idx of skippedSet) {
    completedBytes += chunkByteSize(idx);
  }
  let highestProgress = 0;

  const reportProgress = (): void => {
    const rawPct =
      file.size > 0
        ? Math.round((completedBytes / file.size) * 100)
        : Math.round((completedChunks / totalChunks) * 100);
    const bounded = Math.max(highestProgress, Math.min(100, rawPct));
    highestProgress = bounded;
    session.onProgress(bounded);
  };

  if (completedChunks > 0) {
    reportProgress();
  }

  const pendingQueue: number[] = [];
  for (let i = 0; i < totalChunks; i += 1) {
    if (!skippedSet.has(i)) {
      pendingQueue.push(i);
    }
  }

  if (pendingQueue.length === 0) {
    session.onProgress(100);
    return {
      ...(lastUrl !== undefined ? { url: lastUrl } : {}),
      ...(activeUploadId !== undefined ? { uploadId: activeUploadId } : {}),
    };
  }

  const sleepWithAbort = (ms: number): Promise<void> =>
    new Promise((resolve, reject) => {
      if (session.signal.aborted) {
        reject(new DOMException('Upload aborted', 'AbortError'));
        return;
      }
      if (ms <= 0) {
        resolve();
        return;
      }
      const timer = setTimeout(() => {
        session.signal.removeEventListener('abort', onAbort);
        resolve();
      }, ms);
      function onAbort(): void {
        clearTimeout(timer);
        reject(new DOMException('Upload aborted', 'AbortError'));
      }
      session.signal.addEventListener('abort', onAbort, { once: true });
    });

  const runOneChunk = async (chunkIndex: number): Promise<void> => {
    const start = chunkIndex * safeSize;
    const end = Math.min(file.size, start + safeSize);
    const chunk = file.slice(start, end, file.type);

    let attempt = 0;
    while (true) {
      if (session.signal.aborted) {
        throw new DOMException('Upload aborted', 'AbortError');
      }
      try {
        const receipt = await uploadChunk({
          file,
          chunk,
          chunkIndex,
          totalChunks,
          offsetBytes: start,
          chunkBytes: Math.max(0, end - start),
          signal: session.signal,
          ...(activeUploadId !== undefined ? { uploadId: activeUploadId } : {}),
        });
        if (receipt?.uploadId && activeUploadId === undefined) {
          activeUploadId = receipt.uploadId;
          session.setUploadId(activeUploadId);
        } else if (receipt?.uploadId && receipt.uploadId === activeUploadId) {
          session.setUploadId(activeUploadId);
        }
        if (receipt?.url) {
          lastUrl = receipt.url;
        }
        completedChunks += 1;
        completedBytes += chunkByteSize(chunkIndex);
        reportProgress();
        return;
      } catch (err) {
        if (session.signal.aborted || (err instanceof DOMException && err.name === 'AbortError')) {
          throw new DOMException('Upload aborted', 'AbortError');
        }
        if (attempt >= maxRetries) {
          throw err;
        }
        attempt += 1;
        await sleepWithAbort(retryDelayMs * 2 ** (attempt - 1));
      }
    }
  };

  // 若尚无 activeUploadId 且并发度 > 1，先串行完成首个待传分片以建立服务端会话 uploadId，再扇出并发工作协程。
  let cursor = 0;
  if (concurrency > 1 && activeUploadId === undefined && pendingQueue.length > 1) {
    const firstChunk = pendingQueue[0];
    if (firstChunk !== undefined) {
      cursor = 1;
      await runOneChunk(firstChunk);
    }
  }

  let fatalError: unknown = null;
  const workerCount = Math.min(concurrency, Math.max(1, pendingQueue.length - cursor));
  const workers = Array.from({ length: workerCount }, async () => {
    while (fatalError === null) {
      if (session.signal.aborted) {
        fatalError = new DOMException('Upload aborted', 'AbortError');
        return;
      }
      const nextIdx = pendingQueue[cursor];
      if (nextIdx === undefined) return;
      cursor += 1;
      try {
        await runOneChunk(nextIdx);
      } catch (err) {
        if (fatalError === null) {
          fatalError = err;
        }
        return;
      }
    }
  });

  await Promise.all(workers);
  if (fatalError !== null) {
    throw fatalError;
  }

  return {
    ...(lastUrl !== undefined ? { url: lastUrl } : {}),
    ...(activeUploadId !== undefined ? { uploadId: activeUploadId } : {}),
  };
}
