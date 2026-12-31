<script lang="ts">
  import { Button } from './ui/button/index.js';
  import {
    computeAlphaTrimBox,
    computeQuadraticStrokeSegments,
    type SignaturePoint,
    type SignatureStroke,
  } from './signature-pad-helpers.js';

  export interface SignaturePadProps {
    width?: number | undefined;
    height?: number | undefined;
    strokeWidth?: number | undefined;
    strokeColor?: string | undefined;
    watermarkText?: string | undefined;
    signerLabel?: string | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    clearLabel?: string | undefined;
    undoLabel?: string | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
    onchange?: ((strokes: readonly SignatureStroke[]) => void) | undefined;
  }

  let {
    width = 520,
    height = 200,
    strokeWidth = 2.4,
    strokeColor = 'CanvasText',
    watermarkText = '',
    signerLabel = '',
    disabled = false,
    readonly = false,
    clearLabel = '清空重签',
    undoLabel = '撤销上一笔',
    ariaLabel = '手写电子签名画布',
    class: className = '',
    onchange,
  }: SignaturePadProps = $props();

  let canvasEl = $state<HTMLCanvasElement | null>(null);
  let strokes = $state<SignatureStroke[]>([]);
  let activePoints = $state<SignaturePoint[]>([]);
  let drawing = $state(false);

  const interactive = $derived(!disabled && !readonly);
  const hasStrokes = $derived(strokes.length > 0 || activePoints.length > 0);

  function redrawCanvas(
    currentStrokes: readonly SignatureStroke[],
    currentActive: readonly SignaturePoint[],
    targetWidth: number,
    targetHeight: number,
    targetColor: string,
    targetStrokeWidth: number,
  ): void {
    if (!canvasEl) return;
    const dpr = typeof window !== 'undefined' ? Math.max(1, window.devicePixelRatio || 1) : 1;
    if (
      canvasEl.width !== Math.floor(targetWidth * dpr) ||
      canvasEl.height !== Math.floor(targetHeight * dpr)
    ) {
      canvasEl.width = Math.floor(targetWidth * dpr);
      canvasEl.height = Math.floor(targetHeight * dpr);
    }
    const ctx = canvasEl.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, targetWidth, targetHeight);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = targetColor;
    ctx.lineWidth = targetStrokeWidth;

    const allStrokes = currentActive.length > 0 ? [...currentStrokes, currentActive] : currentStrokes;
    for (const stroke of allStrokes) {
      const first = stroke[0];
      if (!first) continue;
      ctx.beginPath();
      ctx.moveTo(first.x, first.y);
      if (stroke.length === 1) {
        ctx.arc(first.x, first.y, targetStrokeWidth / 2, 0, Math.PI * 2);
        ctx.fillStyle = targetColor;
        ctx.fill();
        continue;
      }
      for (const seg of computeQuadraticStrokeSegments(stroke)) {
        ctx.quadraticCurveTo(seg.control.x, seg.control.y, seg.end.x, seg.end.y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  $effect(() => {
    redrawCanvas(strokes, activePoints, width, height, strokeColor, strokeWidth);
  });

  function pointerPoint(event: PointerEvent): SignaturePoint | null {
    if (!canvasEl) return null;
    const rect = canvasEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: ((event.clientX - rect.left) / rect.width) * width,
      y: ((event.clientY - rect.top) / rect.height) * height,
      pressure: event.pressure || 0.5,
    };
  }

  function handlePointerDown(event: PointerEvent): void {
    if (!interactive || event.button !== 0) return;
    const pt = pointerPoint(event);
    if (!pt) return;
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    drawing = true;
    activePoints = [pt];
  }

  function handlePointerMove(event: PointerEvent): void {
    if (!drawing || !interactive) return;
    const pt = pointerPoint(event);
    if (!pt) return;
    activePoints = [...activePoints, pt];
  }

  function finishStroke(): void {
    if (!drawing) return;
    drawing = false;
    if (activePoints.length > 0) {
      strokes = [...strokes, activePoints];
      activePoints = [];
      onchange?.(strokes);
    }
  }

  export function clear(): void {
    strokes = [];
    activePoints = [];
    drawing = false;
    onchange?.(strokes);
  }

  export function undo(): void {
    if (strokes.length === 0) return;
    strokes = strokes.slice(0, -1);
    onchange?.(strokes);
  }

  export function isEmpty(): boolean {
    return strokes.length === 0 && activePoints.length === 0;
  }

  export function exportDataUrl(options?: { trim?: boolean; padding?: number }): string | null {
    if (!canvasEl || isEmpty()) return null;
    if (options?.trim === false) return canvasEl.toDataURL('image/png');
    const ctx = canvasEl.getContext('2d');
    if (!ctx) return canvasEl.toDataURL('image/png');
    const imageData = ctx.getImageData(0, 0, canvasEl.width, canvasEl.height);
    const crop = computeAlphaTrimBox(imageData.data, canvasEl.width, canvasEl.height, options?.padding ?? 12);
    if (!crop || typeof document === 'undefined') return canvasEl.toDataURL('image/png');
    const out = document.createElement('canvas');
    out.width = crop.width;
    out.height = crop.height;
    const outCtx = out.getContext('2d');
    if (!outCtx) return canvasEl.toDataURL('image/png');
    outCtx.drawImage(canvasEl, crop.x, crop.y, crop.width, crop.height, 0, 0, crop.width, crop.height);
    return out.toDataURL('image/png');
  }
</script>

<div
  class={`flex flex-col gap-2 rounded-lg border border-border bg-card p-3 text-card-foreground ${className}`.trim()}
  data-slot="signature-pad"
  data-svadmin-component="SignaturePad"
>
  <div class="relative overflow-hidden rounded-md border border-dashed border-border bg-background">
    {#if watermarkText}
      <div
        class="pointer-events-none absolute inset-0 flex items-center justify-center text-sm tracking-normal text-muted-foreground/35 select-none"
        aria-hidden="true"
      >
        {watermarkText}
      </div>
    {/if}
    <canvas
      bind:this={canvasEl}
      aria-label={ariaLabel}
      class={`block w-full touch-none ${interactive ? 'cursor-crosshair' : 'cursor-not-allowed opacity-60'}`}
      onpointerdown={handlePointerDown}
      onpointermove={handlePointerMove}
      onpointerup={finishStroke}
      onpointercancel={finishStroke}
    ></canvas>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
    <span>{signerLabel || (hasStrokes ? `已记录 ${strokes.length} 笔签名轨迹` : '请在框内手写签名')}</span>
    {#if !readonly}
      <div class="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || strokes.length === 0}
          onclick={undo}
        >
          {undoLabel}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={disabled || !hasStrokes}
          onclick={clear}
        >
          {clearLabel}
        </Button>
      </div>
    {/if}
  </div>
</div>
