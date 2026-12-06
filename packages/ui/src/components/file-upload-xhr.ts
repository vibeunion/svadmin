import type { UploadHandler } from './file-upload-types.js';

export interface XhrUploadConfig {
  action: string;
  headers?: Record<string, string> | undefined;
  data?: Record<string, string | Blob> | ((file: File) => Record<string, string | Blob>) | undefined;
  withCredentials?: boolean | undefined;
  name?: string | undefined;
}

export function createXhrUploadHandler(config: XhrUploadConfig): UploadHandler {
  return (file, session) => new Promise<{ url?: string; uploadId?: string } | undefined>((resolve, reject) => {
    if (session.signal.aborted) {
      reject(new DOMException('Upload aborted', 'AbortError'));
      return;
    }
    const xhr = new XMLHttpRequest();
    xhr.open('POST', config.action, true);
    if (config.withCredentials) xhr.withCredentials = true;
    if (config.headers) {
      for (const [k, v] of Object.entries(config.headers)) {
        xhr.setRequestHeader(k, v);
      }
    }

    const abortHandler = () => xhr.abort();
    session.signal.addEventListener('abort', abortHandler, { once: true });

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        session.onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      session.signal.removeEventListener('abort', abortHandler);
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const parsed = xhr.responseText ? (JSON.parse(xhr.responseText) as Record<string, unknown>) : {};
          const out: { url?: string; uploadId?: string } = {};
          const urlVal = parsed['url'];
          const uploadIdVal = parsed['uploadId'];
          if (typeof urlVal === 'string') out.url = urlVal;
          if (typeof uploadIdVal === 'string') out.uploadId = uploadIdVal;
          resolve(out);
        } catch {
          resolve(undefined);
        }
      } else {
        reject(new Error(`HTTP ${xhr.status}`));
      }
    };

    xhr.onerror = () => {
      session.signal.removeEventListener('abort', abortHandler);
      reject(new Error('Network error during upload'));
    };

    xhr.onabort = () => {
      session.signal.removeEventListener('abort', abortHandler);
      reject(new DOMException('Upload aborted', 'AbortError'));
    };

    const formData = new FormData();
    const extraData = typeof config.data === 'function' ? config.data(file) : config.data;
    if (extraData) {
      for (const [k, v] of Object.entries(extraData)) {
        formData.append(k, v);
      }
    }
    formData.append(config.name || 'file', file);
    xhr.send(formData);
  });
}
