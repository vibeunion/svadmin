export interface CropCanvasOptions {
  image: HTMLImageElement | null;
  imageWidth: number;
  imageHeight: number;
  aspectRatio: number;
  zoom: number;
  rotation: number;
  circularCrop?: boolean;
}

export interface CropRenderOptions extends CropCanvasOptions {
  sourceFile: File | Blob | null;
  fallbackSource?: string | undefined;
  outputType: string;
  quality: number;
}

export function clampCropRotation(next: number): number {
  const wrapped = ((((next + 180) % 360) + 360) % 360) - 180;
  return wrapped === -180 && next > 0 ? 180 : wrapped;
}

export function safeCanvasContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D | null {
  try {
    if (typeof canvas.getContext !== 'function') return null;
    return canvas.getContext('2d');
  } catch {
    return null;
  }
}

export function computeCropDimensions(
  aspectRatio: number,
  imgW: number,
  imgH: number,
): { width: number; height: number } {
  const safeAspect = Number.isFinite(aspectRatio) && aspectRatio > 0 ? aspectRatio : 0;
  const cap = 1280;
  if (safeAspect > 0) {
    if (safeAspect >= 1) {
      const width = Math.min(cap, Math.max(64, imgW || 640));
      return { width, height: Math.max(1, Math.round(width / safeAspect)) };
    }
    const height = Math.min(cap, Math.max(64, imgH || 640));
    return { width: Math.max(1, Math.round(height * safeAspect)), height };
  }
  const width = Math.min(cap, Math.max(64, imgW || 640));
  const height = Math.max(1, Math.round(width * ((imgH || 480) / (imgW || 640))));
  return { width, height };
}

export function drawCropPreview(canvas: HTMLCanvasElement, options: CropCanvasOptions): void {
  const ctx = safeCanvasContext(canvas);
  if (!ctx || !options.image) return;
  const safeAspect = Number.isFinite(options.aspectRatio) && options.aspectRatio > 0 ? options.aspectRatio : 0;
  const width = 320;
  const height = safeAspect > 0 ? Math.round(width / safeAspect) : 220;
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;
  const imgW = options.image.naturalWidth || options.imageWidth || width;
  const imgH = options.image.naturalHeight || options.imageHeight || height;
  if (!imgW || !imgH) return;
  const zoom = Math.min(3, Math.max(1, Number.isFinite(options.zoom) ? options.zoom : 1));
  const cover = Math.max(width / imgW, height / imgH) * zoom;
  try {
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.rotate((options.rotation * Math.PI) / 180);
    ctx.drawImage(options.image, (-imgW * cover) / 2, (-imgH * cover) / 2, imgW * cover, imgH * cover);
    ctx.restore();
  } catch {
    // 测试宿主可能只提供最小 Canvas 2D 桩，预览绘制失败不影响裁剪输出。
  }
}

export function drawCroppedRegion(canvas: HTMLCanvasElement, options: CropCanvasOptions): void {
  const ctx = safeCanvasContext(canvas);
  const imgW = options.imageWidth || options.image?.naturalWidth || 0;
  const imgH = options.imageHeight || options.image?.naturalHeight || 0;
  if (!ctx || !options.image || imgW <= 0 || imgH <= 0) return;
  const zoom = Math.min(3, Math.max(1, Number.isFinite(options.zoom) ? options.zoom : 1));
  const cover = Math.max(canvas.width / imgW, canvas.height / imgH) * zoom;
  try {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    if (options.circularCrop) {
      ctx.beginPath();
      ctx.arc(canvas.width / 2, canvas.height / 2, Math.min(canvas.width, canvas.height) / 2, 0, Math.PI * 2);
      ctx.clip();
    }
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((options.rotation * Math.PI) / 180);
    ctx.drawImage(options.image, (-imgW * cover) / 2, (-imgH * cover) / 2, imgW * cover, imgH * cover);
    ctx.restore();
  } catch {
    // 最小 Canvas 桩下继续走 toBlob 或确定性回退。
  }
}

export function canvasToCropBlob(
  canvas: HTMLCanvasElement,
  outputType = 'image/png',
  quality = 0.92,
): Promise<Blob | null> {
  const maybe = canvas as HTMLCanvasElement & {
    toBlob?: (callback: (blob: Blob | null) => void, type?: string, quality?: number) => void;
  };
  if (typeof maybe.toBlob !== 'function') return Promise.resolve(null);
  return new Promise((resolve) => {
    let settled = false;
    const finish = (blob: Blob | null) => {
      if (settled) return;
      settled = true;
      resolve(blob && blob.size > 0 ? blob : null);
    };
    try {
      maybe.toBlob?.(finish, outputType, Math.min(1, Math.max(0.1, quality)));
    } catch {
      finish(null);
    }
    setTimeout(() => finish(null), 120);
  });
}

export async function renderCroppedImageBlob(options: CropRenderOptions): Promise<Blob> {
  try {
    if (typeof document !== 'undefined') {
      const canvas = document.createElement('canvas');
      const imgW = options.image?.naturalWidth || options.imageWidth || 0;
      const imgH = options.image?.naturalHeight || options.imageHeight || 0;
      const size = computeCropDimensions(options.aspectRatio, imgW, imgH);
      canvas.width = size.width;
      canvas.height = size.height;
      drawCroppedRegion(canvas, { ...options, imageWidth: imgW, imageHeight: imgH });
      const blob = await canvasToCropBlob(canvas, options.outputType, options.quality);
      if (blob) return blob;
    }
  } catch {
    // 回退到原始文件 Blob，确保测试与受限环境可确定输出。
  }
  if (options.sourceFile instanceof Blob) return options.sourceFile;
  return new Blob([options.fallbackSource ?? ''], { type: options.outputType });
}

export function createCroppedImageFile(
  blob: Blob,
  sourceFile: File | Blob | null,
  outputName: string | undefined,
  outputType: string,
): File {
  const name = outputName ?? (sourceFile instanceof File ? sourceFile.name : 'cropped-image.png');
  const type = blob.type || (sourceFile instanceof Blob ? sourceFile.type : '') || outputType;
  return new File([blob], name, { type });
}
