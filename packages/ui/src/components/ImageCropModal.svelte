<script lang="ts">
  import { onDestroy } from 'svelte';
  import { Crop, Grid2X2, RotateCcw, RotateCw, ZoomIn, ZoomOut, X } from '@lucide/svelte';
  import { cn } from '../utils.js';
  import {
    clampCropRotation,
    createCroppedImageFile,
    drawCropPreview,
    renderCroppedImageBlob,
  } from '../image-crop-utils.js';

  export interface ImageCropResult {
    file: File;
    blob: Blob;
  }

  interface Props {
    open?: boolean | undefined;
    file?: File | Blob | null | undefined;
    src?: string | undefined;
    imageUrl?: string | undefined;
    aspectRatio?: number | undefined;
    zoom?: number | undefined;
    rotation?: number | undefined;
    grid?: boolean | undefined;
    circularCrop?: boolean | undefined;
    quality?: number | undefined;
    outputType?: string | undefined;
    outputName?: string | undefined;
    title?: string | undefined;
    confirmLabel?: string | undefined;
    cancelLabel?: string | undefined;
    class?: string | undefined;
    onConfirm?: ((file: File, blob: Blob) => void) | undefined;
    onCrop?: ((file: File) => void) | undefined;
    onCancel?: (() => void) | undefined;
    onClose?: (() => void) | undefined;
  }

  let {
    open = $bindable(true),
    file = null,
    src,
    imageUrl,
    aspectRatio = 1,
    zoom = $bindable(1),
    rotation = $bindable(0),
    grid = true,
    circularCrop = false,
    quality = 0.92,
    outputType = 'image/png',
    outputName,
    title = 'Crop image',
    confirmLabel = 'Apply crop',
    cancelLabel = 'Cancel',
    class: className = '',
    onConfirm,
    onCrop,
    onCancel,
    onClose,
  }: Props = $props();

  const dialogId = $props.id();
  const titleId = `image-crop-title-${dialogId}`;
  let canvasEl = $state<HTMLCanvasElement | null>(null);
  let imageEl = $state<HTMLImageElement | null>(null);
  let sourceFile = $state<File | null>(null);
  let objectUrl = $state('');
  let naturalWidth = $state(0);
  let naturalHeight = $state(0);
  let busy = $state(false);

  const resolvedUrl = $derived(src ?? imageUrl ?? objectUrl);
  const safeAspect = $derived(Number.isFinite(aspectRatio) && aspectRatio > 0 ? aspectRatio : 0);
  const clampedZoom = $derived(Math.min(3, Math.max(1, Number.isFinite(zoom) ? zoom : 1)));

  $effect(() => {
    const nextFile = file ?? null;
    sourceFile = nextFile instanceof File
      ? nextFile
      : nextFile instanceof Blob
        ? new File([nextFile], 'image.png', { type: nextFile.type || outputType })
        : null;
    if (src || imageUrl || !nextFile || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
      if (objectUrl && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(objectUrl);
      objectUrl = '';
      return;
    }
    const nextUrl = URL.createObjectURL(nextFile);
    if (objectUrl && typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(objectUrl);
    objectUrl = nextUrl;
  });

  onDestroy(() => {
    if (objectUrl && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(objectUrl);
  });

  $effect(() => {
    if (typeof document === 'undefined' || !open) return;
    const onKeydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); handleCancel(); }
    };
    document.addEventListener('keydown', onKeydown);
    return () => document.removeEventListener('keydown', onKeydown);
  });

  $effect(() => {
    // Redraw preview whenever transform or source image metadata changes.
    void [resolvedUrl, clampedZoom, rotation, safeAspect, circularCrop, naturalWidth, naturalHeight, canvasEl];
    if (canvasEl) {
      drawCropPreview(canvasEl, {
        image: imageEl, imageWidth: naturalWidth, imageHeight: naturalHeight,
        aspectRatio: safeAspect, zoom: clampedZoom, rotation, circularCrop,
      });
    }
  });

  function rotateBy(delta: number): void {
    rotation = clampCropRotation(rotation + delta);
  }
  function resetTransform(): void {
    zoom = 1;
    rotation = 0;
  }
  function handleImageLoad(): void {
    if (!imageEl) return;
    naturalWidth = imageEl.naturalWidth || imageEl.width || 0;
    naturalHeight = imageEl.naturalHeight || imageEl.height || 0;
  }
  async function handleConfirm(): Promise<void> {
    if (busy) return;
    busy = true;
    try {
      const imgW = imageEl?.naturalWidth || naturalWidth || 0;
      const imgH = imageEl?.naturalHeight || naturalHeight || 0;
      const blob = await renderCroppedImageBlob({
        image: imageEl, imageWidth: imgW, imageHeight: imgH, aspectRatio: safeAspect,
        zoom: clampedZoom, rotation, circularCrop: circularCrop, sourceFile,
        fallbackSource: resolvedUrl, outputType, quality,
      });
      const croppedFile = createCroppedImageFile(blob, sourceFile, outputName, outputType);
      onConfirm?.(croppedFile, blob);
      onCrop?.(croppedFile);
      open = false;
    } finally {
      busy = false;
    }
  }

  function handleCancel(): void {
    if (busy) return;
    onCancel?.();
    onClose?.();
    open = false;
  }
</script>

{#if open}
  <!-- svelte-ignore a11y_no_static_element_interactions, a11y_click_events_have_key_events -->
  <div
    class="svadmin-image-crop-modal fixed inset-0 z-50 flex items-center justify-center bg-[var(--svadmin-mask,color-mix(in_oklab,var(--foreground)_45%,transparent))] p-4"
    data-svadmin-component="ImageCropModal"
    data-circular={circularCrop ? 'true' : undefined}
    onclick={(event) => { if (event.target === event.currentTarget) handleCancel(); }}
  >
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      tabindex="-1"
      class={cn('w-full max-w-md rounded-md border border-border bg-card p-4 text-sm text-foreground shadow-lg', className)}
      onkeydown={(event) => { if (event.key === 'Escape') { event.stopPropagation(); handleCancel(); } }}
    >
      <div class="mb-3 flex items-center justify-between gap-2">
        <h2 id={titleId} class="flex items-center gap-1.5 text-base font-medium">
          <Crop class="size-4 text-primary" aria-hidden="true" />
          <span>{title}</span>
        </h2>
        <button
          type="button"
          class="inline-flex size-7 items-center justify-center rounded-xs text-muted-foreground hover:text-foreground"
          aria-label="Close crop dialog"
          onclick={handleCancel}
        >
          <X class="size-4" aria-hidden="true" />
        </button>
      </div>

      <div class="mb-3 flex items-center justify-center rounded-sm bg-muted p-2">
        <div class={cn('relative overflow-hidden bg-card', circularCrop && 'rounded-full')} data-crop-stage>
          <canvas
            bind:this={canvasEl}
            class="block max-w-full"
            data-crop-canvas
            aria-label="Crop preview"
          ></canvas>
          {#if grid}
            <div class="pointer-events-none absolute inset-0" data-crop-grid aria-hidden="true">
              <div class="absolute inset-y-0 left-1/3 w-px bg-border/70"></div>
              <div class="absolute inset-y-0 left-2/3 w-px bg-border/70"></div>
              <div class="absolute inset-x-0 top-1/3 h-px bg-border/70"></div>
              <div class="absolute inset-x-0 top-2/3 h-px bg-border/70"></div>
            </div>
          {/if}
          {#if circularCrop}
            <div class="pointer-events-none absolute inset-0 rounded-full ring-2 ring-primary/40" aria-hidden="true"></div>
          {/if}
        </div>
        <img
          bind:this={imageEl}
          src={resolvedUrl || undefined}
          alt=""
          class="hidden"
          crossorigin="anonymous"
          onload={handleImageLoad}
        />
      </div>

      <div class="space-y-3">
        <div class="flex items-center gap-2">
          <button type="button" class="inline-flex size-8 items-center justify-center rounded-xs border border-border text-muted-foreground hover:text-foreground" aria-label="Zoom out" onclick={() => { zoom = Math.max(1, Number((clampedZoom - 0.1).toFixed(2))); }}>
            <ZoomOut class="size-4" aria-hidden="true" />
          </button>
          <label class="flex flex-1 items-center gap-2 text-xs text-muted-foreground">
            <span>Zoom</span>
            <input
              type="range"
              min="1"
              max="3"
              step="0.05"
              value={clampedZoom}
              aria-label="Zoom"
              class="w-full"
              oninput={(event) => { zoom = Number((event.currentTarget as HTMLInputElement).value); }}
            />
            <span class="w-9 text-end tabular-nums">{clampedZoom.toFixed(2)}x</span>
          </label>
          <button type="button" class="inline-flex size-8 items-center justify-center rounded-xs border border-border text-muted-foreground hover:text-foreground" aria-label="Zoom in" onclick={() => { zoom = Math.min(3, Number((clampedZoom + 0.1).toFixed(2))); }}>
            <ZoomIn class="size-4" aria-hidden="true" />
          </button>
        </div>

        <div class="flex items-center gap-2">
          <button type="button" class="inline-flex h-8 items-center gap-1 rounded-xs border border-border px-2 text-xs text-muted-foreground hover:text-foreground" aria-label="Rotate left" onclick={() => rotateBy(-90)}>
            <RotateCcw class="size-3.5" aria-hidden="true" /> -90°
          </button>
          <label class="flex flex-1 items-center gap-2 text-xs text-muted-foreground">
            <span>Rotation</span>
            <input
              type="range"
              min="-180"
              max="180"
              step="1"
              value={rotation}
              aria-label="Rotation"
              class="w-full"
              oninput={(event) => { rotation = Number((event.currentTarget as HTMLInputElement).value); }}
            />
            <span class="w-10 text-end tabular-nums">{Math.round(rotation)}°</span>
          </label>
          <button type="button" class="inline-flex h-8 items-center gap-1 rounded-xs border border-border px-2 text-xs text-muted-foreground hover:text-foreground" aria-label="Rotate right" onclick={() => rotateBy(90)}>
            <RotateCw class="size-3.5" aria-hidden="true" /> +90°
          </button>
        </div>

        <div class="flex items-center justify-between text-xs text-muted-foreground">
          <span class="inline-flex items-center gap-1">
            <Grid2X2 class="size-3.5" aria-hidden="true" />
            {grid ? 'Grid on' : 'Grid off'}
          </span>
          <button type="button" class="rounded-xs px-2 py-1 text-xs text-muted-foreground hover:text-foreground" onclick={resetTransform}>
            Reset
          </button>
        </div>
      </div>

      <div class="mt-4 flex items-center justify-end gap-2">
        <button type="button" class="inline-flex h-8 items-center rounded-xs border border-border px-3 text-sm" onclick={handleCancel}>
          {cancelLabel}
        </button>
        <button
          type="button"
          class="inline-flex h-8 items-center rounded-xs bg-primary px-3 text-sm text-primary-foreground disabled:opacity-60"
          data-crop-confirm
          disabled={busy}
          onclick={() => { void handleConfirm(); }}
        >
          {confirmLabel}
        </button>
      </div>
    </div>
  </div>
{/if}
