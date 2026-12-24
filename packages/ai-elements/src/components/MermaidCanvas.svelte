<script module lang="ts">
  export interface MermaidCanvasExportPayload {
    readonly format: 'svg' | 'png';
    readonly svg: string;
    readonly width: number;
    readonly height: number;
  }

  export interface MermaidCanvasProps {
    readonly code: string;
    readonly title?: string | undefined;
    readonly streaming?: boolean | undefined;
    readonly initialTab?: 'diagram' | 'code' | undefined;
    readonly minZoom?: number | undefined;
    readonly maxZoom?: number | undefined;
    /** Optional async external Mermaid SVG renderer; guarded by monotonic sequence token. */
    readonly customRenderer?: ((code: string, token: number) => Promise<string>) | undefined;
    readonly onExport?: ((payload: MermaidCanvasExportPayload) => void) | undefined;
    readonly class?: string | undefined;
  }
</script>

<script lang="ts">
  import { untrack } from 'svelte';
  import {
    createMonotonicMermaidRenderGate,
    exportUnclippedMermaidSvg,
    isMermaidSourceComplete,
    renderLightweightMermaidSvg,
    type MermaidDiagramLayoutResult,
  } from '../mermaid-canvas-engine.js';
  import { cn } from '../utils.js';

  let {
    code,
    title = 'Diagram',
    streaming = false,
    initialTab = 'diagram',
    minZoom = 0.4,
    maxZoom = 3,
    customRenderer,
    onExport,
    class: className = '',
  }: MermaidCanvasProps = $props();

  let activeTab = $state<'diagram' | 'code'>(untrack(() => initialTab));
  let zoom = $state(1);
  let panX = $state(0);
  let panY = $state(0);
  let dragging = $state(false);
  let dragStart = { x: 0, y: 0, panX: 0, panY: 0 };
  let copied = $state(false);
  let customSvgOverride = $state<string | null>(null);
  let lastAcceptedToken = $state(0);

  const renderGate = createMonotonicMermaidRenderGate();
  const sourceReady = $derived(isMermaidSourceComplete(code, streaming));
  const builtinLayout = $derived<MermaidDiagramLayoutResult>(
    sourceReady
      ? renderLightweightMermaidSvg(code)
      : {
          ok: false,
          kind: 'raw',
          direction: 'TD',
          svg: '',
          intrinsicWidth: 320,
          intrinsicHeight: 140,
          nodeCount: 0,
          edgeCount: 0,
        },
  );

  $effect(() => {
    const src = code;
    const ready = sourceReady;
    const renderer = customRenderer;
    if (!renderer || !ready) {
      customSvgOverride = null;
      return;
    }
    const token = renderGate.nextToken();
    void renderer(src, token)
      .then((svgMarkup) => {
        if (renderGate.isCurrent(token) && svgMarkup.trim().startsWith('<svg')) {
          customSvgOverride = svgMarkup;
          lastAcceptedToken = token;
        }
      })
      .catch(() => {
        // Fall back to deterministic built-in SVG layout when custom renderer fails
      });
  });

  const effectiveSvg = $derived(customSvgOverride ?? builtinLayout.svg);

  function clampZoom(val: number): number {
    return Number(Math.min(maxZoom, Math.max(minZoom, val)).toFixed(2));
  }

  export function zoomIn(): void {
    zoom = clampZoom(zoom + 0.2);
  }

  export function zoomOut(): void {
    zoom = clampZoom(zoom - 0.2);
  }

  export function resetViewport(): void {
    zoom = 1;
    panX = 0;
    panY = 0;
  }

  export function exportSvg(): MermaidCanvasExportPayload {
    const unclipped = exportUnclippedMermaidSvg({
      svg: effectiveSvg,
      intrinsicWidth: builtinLayout.intrinsicWidth,
      intrinsicHeight: builtinLayout.intrinsicHeight,
    });
    const payload: MermaidCanvasExportPayload = {
      format: 'svg',
      svg: unclipped.svg,
      width: unclipped.width,
      height: unclipped.height,
    };
    onExport?.(payload);
    return payload;
  }

  function handleWheel(event: WheelEvent): void {
    if (activeTab !== 'diagram') return;
    event.preventDefault();
    const delta = event.deltaY < 0 ? 0.15 : -0.15;
    zoom = clampZoom(zoom + delta);
  }

  function handlePointerDown(event: PointerEvent): void {
    if (activeTab !== 'diagram' || event.button !== 0) return;
    dragging = true;
    dragStart = { x: event.clientX, y: event.clientY, panX, panY };
  }

  function handlePointerMove(event: PointerEvent): void {
    if (!dragging) return;
    panX = Math.round(dragStart.panX + (event.clientX - dragStart.x));
    panY = Math.round(dragStart.panY + (event.clientY - dragStart.y));
  }

  function handlePointerUp(): void {
    dragging = false;
  }

  async function handleCopyCode(): Promise<void> {
    copied = true;
    try {
      await globalThis.navigator?.clipboard?.writeText(code);
    } catch {
      // Clipboard API unavailable in headless test runner
    }
    setTimeout(() => {
      copied = false;
    }, 1200);
  }
</script>

<section
  class={cn('svadmin-ai svadmin-ai-mermaid my-2 overflow-hidden rounded-[4px] border border-border bg-card', className)}
  data-testid="svadmin-mermaid-canvas"
  data-streaming={streaming ? 'true' : 'false'}
  data-ready={sourceReady ? 'true' : 'false'}
  data-render-token={lastAcceptedToken}
>
  <header class="svadmin-ai-mermaid__toolbar flex flex-wrap items-center justify-between gap-2 border-b border-border bg-[var(--svadmin-fill-1,var(--muted))] px-2.5 py-1.5 text-xs">
    <div class="svadmin-ai-mermaid__tabs inline-flex items-center gap-1" role="tablist" aria-label="{title} view mode">
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === 'diagram'}
        class={cn(
          'svadmin-ai-mermaid__tab cursor-pointer rounded-[2px] border bg-card px-2 py-0.5 text-[11px] transition-colors',
          activeTab === 'diagram' ? 'is-active border-primary font-semibold text-primary' : 'border-border text-foreground hover:bg-muted',
        )}
        data-testid="mermaid-tab-diagram"
        onclick={() => { activeTab = 'diagram'; }}
      >Diagram</button>
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === 'code'}
        class={cn(
          'svadmin-ai-mermaid__tab cursor-pointer rounded-[2px] border bg-card px-2 py-0.5 text-[11px] transition-colors',
          activeTab === 'code' ? 'is-active border-primary font-semibold text-primary' : 'border-border text-foreground hover:bg-muted',
        )}
        data-testid="mermaid-tab-code"
        onclick={() => { activeTab = 'code'; }}
      >Code</button>
    </div>

    <div class="svadmin-ai-mermaid__actions inline-flex items-center gap-1">
      {#if activeTab === 'diagram' && sourceReady}
        <button type="button" class="svadmin-ai-mermaid__btn cursor-pointer rounded-[2px] border border-border bg-card px-2 py-0.5 text-[11px] text-foreground hover:bg-muted" aria-label="Zoom out" data-testid="mermaid-zoom-out" onclick={zoomOut}>−</button>
        <span class="svadmin-ai-mermaid__zoom min-w-11 text-center font-mono text-[11px] tabular-nums text-muted-foreground" data-testid="mermaid-zoom-label">{Math.round(zoom * 100)}%</span>
        <button type="button" class="svadmin-ai-mermaid__btn cursor-pointer rounded-[2px] border border-border bg-card px-2 py-0.5 text-[11px] text-foreground hover:bg-muted" aria-label="Zoom in" data-testid="mermaid-zoom-in" onclick={zoomIn}>+</button>
        <button type="button" class="svadmin-ai-mermaid__btn cursor-pointer rounded-[2px] border border-border bg-card px-2 py-0.5 text-[11px] text-foreground hover:bg-muted" data-testid="mermaid-zoom-reset" onclick={resetViewport}>Reset</button>
        <button type="button" class="svadmin-ai-mermaid__btn cursor-pointer rounded-[2px] border border-border bg-card px-2 py-0.5 text-[11px] text-foreground hover:bg-muted" data-testid="mermaid-export-svg" onclick={exportSvg}>Export SVG</button>
      {/if}
      <button type="button" class="svadmin-ai-mermaid__btn cursor-pointer rounded-[2px] border border-border bg-card px-2 py-0.5 text-[11px] text-foreground hover:bg-muted" data-testid="mermaid-copy-code" onclick={() => void handleCopyCode()}>
        {copied ? 'Copied' : 'Copy'}
      </button>
    </div>
  </header>

  {#if activeTab === 'code'}
    <pre class="svadmin-ai-mermaid__code m-0 overflow-x-auto p-3 font-mono text-xs text-foreground" data-testid="mermaid-code-view"><code>{code}</code></pre>
  {:else if !sourceReady}
    <div class="svadmin-ai-mermaid__skeleton flex flex-col gap-2 p-4" role="status" aria-busy="true" data-testid="mermaid-streaming-skeleton">
      <div class="svadmin-ai-mermaid__skel-bar h-3.5 animate-pulse rounded-[2px] bg-muted" style="width:72%;"></div>
      <div class="svadmin-ai-mermaid__skel-bar h-3.5 animate-pulse rounded-[2px] bg-muted" style="width:54%;"></div>
      <span class="svadmin-ai-mermaid__skel-caption text-xs text-muted-foreground">Synthesizing diagram topology…</span>
    </div>
  {:else if effectiveSvg}
    <div
      class="svadmin-ai-mermaid__viewport relative grid max-h-[26rem] min-h-44 cursor-grab place-items-center overflow-hidden p-3 active:cursor-grabbing"
      role="img"
      aria-label={title}
      data-testid="mermaid-diagram-viewport"
      onwheel={handleWheel}
      onpointerdown={handlePointerDown}
      onpointermove={handlePointerMove}
      onpointerup={handlePointerUp}
      onpointercancel={handlePointerUp}
    >
      <div
        class="svadmin-ai-mermaid__stage origin-center transition-transform duration-75 ease-linear"
        data-testid="mermaid-diagram-stage"
        style="transform: translate({panX}px, {panY}px) scale({zoom});"
      >
        <!-- Built-in or host-verified SVG markup (XML-escaped labels) -->
        <!-- eslint-disable-next-line svelte/no-at-html-tags -->
        {@html effectiveSvg}
      </div>
    </div>
  {:else}
    <pre class="svadmin-ai-mermaid__code m-0 overflow-x-auto p-3 font-mono text-xs text-foreground" data-testid="mermaid-fallback-code"><code>{code}</code></pre>
  {/if}
</section>
