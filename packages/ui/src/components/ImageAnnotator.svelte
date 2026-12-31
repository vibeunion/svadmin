<script lang="ts">
  import { Button } from './ui/button/index.js';
  import { Input } from './ui/input/index.js';
  import {
    clampUnitCoord,
    createNormalizedAnnotationShape,
    type ImageAnnotationShape,
    type ImageAnnotationTool,
  } from './image-annotator-helpers.js';

  export interface ImageAnnotatorProps {
    src: string;
    alt?: string | undefined;
    annotations?: ImageAnnotationShape[];
    defaultTool?: ImageAnnotationTool | undefined;
    scaleLabel?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    class?: string | undefined;
    onchange?: ((next: ImageAnnotationShape[]) => void) | undefined;
  }

  let {
    src,
    alt = '待标注试验证据图谱',
    annotations = $bindable<ImageAnnotationShape[]>([]),
    defaultTool = 'arrow',
    scaleLabel = $bindable('100 μm'),
    readonly = false,
    disabled = false,
    class: className = '',
    onchange,
  }: ImageAnnotatorProps = $props();

  const markerId = $props.id();
  let tool = $derived<ImageAnnotationTool>(defaultTool);
  let redoStack = $state<ImageAnnotationShape[]>([]);
  let stageEl = $state<HTMLDivElement | null>(null);
  let draftStart = $state<{ x: number; y: number } | null>(null);
  let draftCurrent = $state<{ x: number; y: number } | null>(null);
  let seq = 0;

  const interactive = $derived(!readonly && !disabled);

  const tools: readonly { id: ImageAnnotationTool; label: string }[] = [
    { id: 'arrow', label: '箭头指示' },
    { id: 'rect', label: 'ROI 框选' },
    { id: 'callout', label: '序号标点' },
    { id: 'scalebar', label: '标尺线' },
  ];

  function toUnitPoint(event: PointerEvent): { x: number; y: number } | null {
    if (!stageEl) return null;
    const rect = stageEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: clampUnitCoord((event.clientX - rect.left) / rect.width),
      y: clampUnitCoord((event.clientY - rect.top) / rect.height),
    };
  }

  function handlePointerDown(event: PointerEvent): void {
    if (!interactive || event.button !== 0) return;
    const pt = toUnitPoint(event);
    if (!pt) return;
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    if (tool === 'callout') {
      const nextShape = createNormalizedAnnotationShape({
        id: `ann-${Date.now()}-${(seq += 1)}`,
        kind: 'callout',
        x1: pt.x,
        y1: pt.y,
        x2: pt.x,
        y2: pt.y,
        existing: annotations,
      });
      annotations = [...annotations, nextShape];
      redoStack = [];
      onchange?.(annotations);
      return;
    }
    draftStart = pt;
    draftCurrent = pt;
  }

  function handlePointerMove(event: PointerEvent): void {
    if (!draftStart || !interactive) return;
    const pt = toUnitPoint(event);
    if (pt) draftCurrent = pt;
  }

  function handlePointerUp(): void {
    if (!draftStart || !draftCurrent) return;
    const dx = Math.abs(draftCurrent.x - draftStart.x);
    const dy = Math.abs(draftCurrent.y - draftStart.y);
    if (dx > 0.01 || dy > 0.01) {
      const nextShape = createNormalizedAnnotationShape({
        id: `ann-${Date.now()}-${(seq += 1)}`,
        kind: tool,
        x1: draftStart.x,
        y1: draftStart.y,
        x2: draftCurrent.x,
        y2: draftCurrent.y,
        existing: annotations,
        scaleLabel,
      });
      annotations = [...annotations, nextShape];
      redoStack = [];
      onchange?.(annotations);
    }
    draftStart = null;
    draftCurrent = null;
  }

  export function undo(): void {
    const last = annotations.at(-1);
    if (!last) return;
    annotations = annotations.slice(0, -1);
    redoStack = [...redoStack, last];
    onchange?.(annotations);
  }

  export function redo(): void {
    const restored = redoStack.at(-1);
    if (!restored) return;
    redoStack = redoStack.slice(0, -1);
    annotations = [...annotations, restored];
    onchange?.(annotations);
  }

  export function clearAll(): void {
    annotations = [];
    redoStack = [];
    onchange?.(annotations);
  }
</script>

<div
  class={`flex flex-col gap-3 rounded-lg border border-border bg-card p-3 text-card-foreground ${className}`.trim()}
  data-slot="image-annotator"
  data-svadmin-component="ImageAnnotator"
>
  {#if !readonly}
    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
      <div class="flex flex-wrap items-center gap-1.5" role="toolbar" aria-label="图谱标注工具栏">
        {#each tools as item (item.id)}
          <Button
            type="button"
            size="sm"
            variant={tool === item.id ? 'default' : 'outline'}
            {disabled}
            onclick={() => {
              tool = item.id;
            }}
          >
            {item.label}
          </Button>
        {/each}
        {#if tool === 'scalebar'}
          <Input
            aria-label="标尺刻度文案"
            class="h-8 w-28 text-xs"
            bind:value={scaleLabel}
            {disabled}
            placeholder="例如 100 μm"
          />
        {/if}
      </div>
      <div class="flex items-center gap-1.5">
        <Button type="button" size="sm" variant="outline" disabled={disabled || annotations.length === 0} onclick={undo}>
          撤销
        </Button>
        <Button type="button" size="sm" variant="outline" disabled={disabled || redoStack.length === 0} onclick={redo}>
          重做
        </Button>
        <Button type="button" size="sm" variant="ghost" disabled={disabled || annotations.length === 0} onclick={clearAll}>
          清空标注
        </Button>
      </div>
    </div>
  {/if}

  <div
    bind:this={stageEl}
    role="application"
    aria-label="图谱矢量标注画布"
    class={`relative overflow-hidden rounded-md border border-border bg-muted/30 select-none ${
      interactive ? 'cursor-crosshair' : 'cursor-default'
    }`}
    onpointerdown={handlePointerDown}
    onpointermove={handlePointerMove}
    onpointerup={handlePointerUp}
    onpointercancel={handlePointerUp}
  >
    <img {src} {alt} class="block h-auto max-h-[640px] w-full object-contain pointer-events-none" draggable="false" />
    <svg
      viewBox="0 0 1000 1000"
      preserveAspectRatio="none"
      class="pointer-events-none absolute inset-0 h-full w-full"
      aria-label="证据矢量标注图层"
    >
      <defs>
        <marker
          id={markerId}
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M 0 1 L 10 5 L 0 9 z" class="fill-destructive" />
        </marker>
      </defs>

      {#each annotations as shape (shape.id)}
        {#if shape.kind === 'arrow'}
          <line
            x1={shape.x1 * 1000}
            y1={shape.y1 * 1000}
            x2={shape.x2 * 1000}
            y2={shape.y2 * 1000}
            class="stroke-destructive"
            stroke-width="4"
            marker-end={`url(#${markerId})`}
          />
        {:else if shape.kind === 'rect'}
          <rect
            x={shape.x1 * 1000}
            y={shape.y1 * 1000}
            width={(shape.x2 - shape.x1) * 1000}
            height={(shape.y2 - shape.y1) * 1000}
            fill="none"
            class="stroke-destructive"
            stroke-width="4"
          />
        {:else if shape.kind === 'callout'}
          <circle cx={shape.x1 * 1000} cy={shape.y1 * 1000} r="18" class="fill-destructive" />
          <text
            x={shape.x1 * 1000}
            y={shape.y1 * 1000 + 6}
            text-anchor="middle"
            font-size="18"
            font-weight="700"
            class="fill-destructive-foreground"
          >
            {shape.calloutNo ?? 1}
          </text>
        {:else if shape.kind === 'scalebar'}
          <line
            x1={shape.x1 * 1000}
            y1={shape.y1 * 1000}
            x2={shape.x2 * 1000}
            y2={shape.y1 * 1000}
            class="stroke-primary"
            stroke-width="6"
          />
          <text
            x={((shape.x1 + shape.x2) / 2) * 1000}
            y={Math.max(24, shape.y1 * 1000 - 12)}
            text-anchor="middle"
            font-size="22"
            font-weight="700"
            class="fill-primary"
          >
            {shape.label || '100 μm'}
          </text>
        {/if}
      {/each}

      {#if draftStart && draftCurrent}
        {#if tool === 'rect'}
          <rect
            x={Math.min(draftStart.x, draftCurrent.x) * 1000}
            y={Math.min(draftStart.y, draftCurrent.y) * 1000}
            width={Math.abs(draftCurrent.x - draftStart.x) * 1000}
            height={Math.abs(draftCurrent.y - draftStart.y) * 1000}
            fill="none"
            stroke-dasharray="8 6"
            class="stroke-primary"
            stroke-width="3"
          />
        {:else}
          <line
            x1={draftStart.x * 1000}
            y1={draftStart.y * 1000}
            x2={draftCurrent.x * 1000}
            y2={(tool === 'scalebar' ? draftStart.y : draftCurrent.y) * 1000}
            stroke-dasharray="8 6"
            class="stroke-primary"
            stroke-width="3"
          />
        {/if}
      {/if}
    </svg>
  </div>
</div>
