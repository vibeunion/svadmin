<script lang="ts">
  import { Button } from './ui/button/index.js';
  import { RotateCw, RotateCcw, ZoomIn, ZoomOut, Crop } from '@lucide/svelte';
  import { cn } from '../utils.js';

  export interface ImageCropperAspectPreset {
    label: string;
    value: number;
  }

  interface Props {
    imageUrl: string;
    aspectRatio?: number;
    zoom?: number;
    rotation?: number;
    offsetX?: number;
    offsetY?: number;
    minZoom?: number | undefined;
    maxZoom?: number | undefined;
    wheelZoomStep?: number | undefined;
    /** 最大输出长边像素（默认 1600，按原图自然分辨率计算以避免缩略图失真） */
    maxOutputDimension?: number | undefined;
    outputType?: 'image/png' | 'image/jpeg' | 'image/webp' | undefined;
    outputQuality?: number | undefined;
    aspectPresets?: readonly ImageCropperAspectPreset[] | undefined;
    oncrop?: (croppedDataUrl: string) => void;
    oncancel?: () => void;
    class?: string;
  }

  let {
    imageUrl,
    aspectRatio = $bindable(1),
    zoom = $bindable(1),
    rotation = $bindable(0),
    offsetX = $bindable(0),
    offsetY = $bindable(0),
    minZoom = 0.5,
    maxZoom = 4,
    wheelZoomStep = 0.1,
    maxOutputDimension = 1600,
    outputType = 'image/png',
    outputQuality = 0.92,
    aspectPresets,
    oncrop,
    oncancel,
    class: className = '',
  }: Props = $props();

  const OVERLAY_BASE_WIDTH_PX = 192; // Tailwind w-48

  let canvasEl = $state<HTMLCanvasElement | null>(null);
  let viewportEl = $state<HTMLDivElement | null>(null);
  let dragging = $state(false);
  let activePointerId: number | null = null;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragOriginOffsetX = 0;
  let dragOriginOffsetY = 0;

  function clampZoom(next: number): number {
    return Math.min(maxZoom, Math.max(minZoom, Number(next.toFixed(2))));
  }

  function handleRotate() {
    rotation = (rotation + 90) % 360;
  }

  function handleResetTransform() {
    zoom = 1;
    rotation = 0;
    offsetX = 0;
    offsetY = 0;
  }

  function handlePointerDown(event: PointerEvent) {
    if (event.button !== 0) return;
    dragging = true;
    activePointerId = event.pointerId;
    dragStartX = event.clientX;
    dragStartY = event.clientY;
    dragOriginOffsetX = offsetX;
    dragOriginOffsetY = offsetY;
    viewportEl?.setPointerCapture?.(event.pointerId);
  }

  function handlePointerMove(event: PointerEvent) {
    if (!dragging || (activePointerId !== null && event.pointerId !== activePointerId)) return;
    offsetX = Math.round(dragOriginOffsetX + (event.clientX - dragStartX));
    offsetY = Math.round(dragOriginOffsetY + (event.clientY - dragStartY));
  }

  function handlePointerUp(event: PointerEvent) {
    if (!dragging) return;
    if (activePointerId !== null && event.pointerId === activePointerId) {
      viewportEl?.releasePointerCapture?.(event.pointerId);
    }
    dragging = false;
    activePointerId = null;
  }

  function handleWheel(event: WheelEvent) {
    event.preventDefault();
    const delta = event.deltaY < 0 ? wheelZoomStep : -wheelZoomStep;
    zoom = clampZoom(zoom + delta);
  }

  function handleViewportKeydown(event: KeyboardEvent) {
    const step = event.shiftKey ? 10 : 2;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      offsetX -= step;
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      offsetX += step;
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      offsetY -= step;
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      offsetY += step;
    } else if (event.key === '+' || event.key === '=') {
      event.preventDefault();
      zoom = clampZoom(zoom + wheelZoomStep);
    } else if (event.key === '-') {
      event.preventDefault();
      zoom = clampZoom(zoom - wheelZoomStep);
    }
  }

  export function computeCropDimensions(naturalW: number, naturalH: number): { width: number; height: number } {
    const safeAspect = Number.isFinite(aspectRatio) && aspectRatio > 0 ? aspectRatio : 1;
    const cap = Number.isFinite(maxOutputDimension) && maxOutputDimension >= 64 ? maxOutputDimension : 1600;
    const baseLongEdge = naturalW > 0 && naturalH > 0 ? Math.min(cap, Math.max(naturalW, naturalH)) : 300;
    if (safeAspect >= 1) {
      return {
        width: Math.max(1, Math.round(baseLongEdge)),
        height: Math.max(1, Math.round(baseLongEdge / safeAspect)),
      };
    }
    return {
      width: Math.max(1, Math.round(baseLongEdge * safeAspect)),
      height: Math.max(1, Math.round(baseLongEdge)),
    };
  }

  function handleCrop() {
    if (!canvasEl) return;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const ctx = canvasEl?.getContext('2d');
      if (!ctx || !canvasEl) return;

      const safeAspect = Number.isFinite(aspectRatio) && aspectRatio > 0 ? aspectRatio : 1;
      const { width: outW, height: outH } = computeCropDimensions(img.naturalWidth, img.naturalHeight);
      canvasEl.width = outW;
      canvasEl.height = outH;

      const pixelRatioFromViewport = outW / OVERLAY_BASE_WIDTH_PX;
      const natW = img.naturalWidth > 0 ? img.naturalWidth : outW;
      const natH = img.naturalHeight > 0 ? img.naturalHeight : outH;
      const coverScale = Math.max(outW / natW, outH / natH);
      const drawW = natW * coverScale;
      const drawH = natH * coverScale;

      ctx.clearRect(0, 0, outW, outH);
      ctx.save();
      ctx.translate(
        outW / 2 + offsetX * pixelRatioFromViewport,
        outH / 2 + offsetY * pixelRatioFromViewport,
      );
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.scale(zoom, zoom);
      ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();

      const dataUrl = canvasEl.toDataURL(outputType, outputQuality);
      void safeAspect;
      oncrop?.(dataUrl);
    };
    img.src = imageUrl;
  }
</script>

<div
  class={cn('rounded-md border border-border bg-card p-4 shadow-xs space-y-4 text-xs', className)}
  data-svadmin-component="ImageCropper"
>
  <div class="flex items-center justify-between gap-2 pb-2 border-b border-border/60">
    <h4 class="font-semibold text-foreground flex items-center gap-1.5">
      <Crop class="h-4 w-4 text-primary" />
      Image Cropper
    </h4>
    {#if aspectPresets && aspectPresets.length > 0}
      <div class="flex items-center gap-1" role="group" aria-label="Aspect ratio presets">
        {#each aspectPresets as preset (preset.label)}
          <button
            type="button"
            data-crop-aspect={preset.label}
            aria-pressed={Math.abs(aspectRatio - preset.value) < 0.001}
            class={cn(
              'rounded px-1.5 py-0.5 text-[11px] border transition-colors cursor-pointer',
              Math.abs(aspectRatio - preset.value) < 0.001
                ? 'border-primary bg-primary/10 text-primary font-medium'
                : 'border-border text-muted-foreground hover:text-foreground',
            )}
            onclick={() => { aspectRatio = preset.value; }}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>

  <!-- Interactive Drag-Pan & Wheel-Zoom Crop Viewport -->
  <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
  <div
    bind:this={viewportEl}
    role="application"
    tabindex="0"
    aria-label="Crop viewport: drag to pan, scroll wheel to zoom, arrow keys to nudge"
    data-crop-viewport
    data-dragging={dragging ? 'true' : undefined}
    data-offset-x={offsetX}
    data-offset-y={offsetY}
    data-zoom={zoom}
    onpointerdown={handlePointerDown}
    onpointermove={handlePointerMove}
    onpointerup={handlePointerUp}
    onpointercancel={handlePointerUp}
    onwheel={handleWheel}
    ondblclick={handleResetTransform}
    onkeydown={handleViewportKeydown}
    class={cn(
      'relative flex items-center justify-center h-64 w-full rounded-lg bg-muted/40 border border-border/60 overflow-hidden select-none touch-none outline-none focus-visible:ring-2 focus-visible:ring-ring',
      dragging ? 'cursor-grabbing' : 'cursor-grab',
    )}
  >
    <div
      data-crop-transform-layer
      style="transform: translate3d({offsetX}px, {offsetY}px, 0) scale({zoom}) rotate({rotation}deg); transition: {dragging ? 'none' : 'transform 120ms ease'};"
      class="max-h-56 max-w-56 flex items-center justify-center"
    >
      <img src={imageUrl} alt="Crop Preview" draggable="false" class="object-contain max-h-56 max-w-56 rounded pointer-events-none" />
    </div>

    <!-- Aspect Ratio Overlay Grid -->
    <div
      style="aspect-ratio: {aspectRatio};"
      class="pointer-events-none absolute max-h-56 w-48 rounded border-2 border-primary/80 shadow-[0_0_0_9999px_var(--svadmin-mask,color-mix(in_oklab,CanvasText_45%,transparent))]"
    ></div>
  </div>

  <!-- Controls Bar -->
  <div class="flex flex-wrap items-center justify-between gap-3 pt-2">
    <div class="flex items-center gap-1.5">
      <Button
        type="button"
        variant="outline"
        size="sm"
        class="h-7 text-xs gap-1"
        aria-label="Zoom out"
        onclick={() => { zoom = clampZoom(zoom - wheelZoomStep); }}
      >
        <ZoomOut class="h-3 w-3" />
      </Button>
      <span class="tabular-nums font-mono text-[11px] text-muted-foreground w-10 text-center">{Math.round(zoom * 100)}%</span>
      <Button
        type="button"
        variant="outline"
        size="sm"
        class="h-7 text-xs gap-1"
        aria-label="Zoom in"
        onclick={() => { zoom = clampZoom(zoom + wheelZoomStep); }}
      >
        <ZoomIn class="h-3 w-3" />
      </Button>

      <Button type="button" variant="outline" size="sm" class="h-7 text-xs gap-1 ms-1" onclick={handleRotate}>
        <RotateCw class="h-3 w-3" />
        Rotate
      </Button>

      <Button
        type="button"
        variant="ghost"
        size="sm"
        class="h-7 text-xs gap-1"
        aria-label="Reset crop transform"
        data-crop-reset
        onclick={handleResetTransform}
      >
        <RotateCcw class="h-3 w-3" />
      </Button>
    </div>

    <div class="flex items-center gap-2">
      {#if oncancel}
        <Button type="button" variant="outline" size="sm" class="h-7 text-xs" onclick={oncancel}>Cancel</Button>
      {/if}
      <Button type="button" size="sm" class="h-7 text-xs gap-1" onclick={handleCrop}>
        Apply Crop
      </Button>
    </div>
  </div>

  <!-- Hidden Working Canvas -->
  <canvas bind:this={canvasEl} class="hidden"></canvas>
</div>
