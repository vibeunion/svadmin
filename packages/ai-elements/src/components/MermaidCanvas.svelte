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
  class={cn('svadmin-ai svadmin-ai-mermaid', className)}
  data-testid="svadmin-mermaid-canvas"
  data-streaming={streaming ? 'true' : 'false'}
  data-ready={sourceReady ? 'true' : 'false'}
  data-render-token={lastAcceptedToken}
>
  <header class="svadmin-ai-mermaid__toolbar">
    <div class="svadmin-ai-mermaid__tabs" role="tablist" aria-label="{title} view mode">
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === 'diagram'}
        class="svadmin-ai-mermaid__tab"
        class:is-active={activeTab === 'diagram'}
        data-testid="mermaid-tab-diagram"
        onclick={() => { activeTab = 'diagram'; }}
      >Diagram</button>
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === 'code'}
        class="svadmin-ai-mermaid__tab"
        class:is-active={activeTab === 'code'}
        data-testid="mermaid-tab-code"
        onclick={() => { activeTab = 'code'; }}
      >Code</button>
    </div>

    <div class="svadmin-ai-mermaid__actions">
      {#if activeTab === 'diagram' && sourceReady}
        <button type="button" class="svadmin-ai-mermaid__btn" aria-label="Zoom out" data-testid="mermaid-zoom-out" onclick={zoomOut}>−</button>
        <span class="svadmin-ai-mermaid__zoom" data-testid="mermaid-zoom-label">{Math.round(zoom * 100)}%</span>
        <button type="button" class="svadmin-ai-mermaid__btn" aria-label="Zoom in" data-testid="mermaid-zoom-in" onclick={zoomIn}>+</button>
        <button type="button" class="svadmin-ai-mermaid__btn" data-testid="mermaid-zoom-reset" onclick={resetViewport}>Reset</button>
        <button type="button" class="svadmin-ai-mermaid__btn" data-testid="mermaid-export-svg" onclick={exportSvg}>Export SVG</button>
      {/if}
      <button type="button" class="svadmin-ai-mermaid__btn" data-testid="mermaid-copy-code" onclick={() => void handleCopyCode()}>
        {copied ? 'Copied' : 'Copy'}
      </button>
    </div>
  </header>

  {#if activeTab === 'code'}
    <pre class="svadmin-ai-mermaid__code" data-testid="mermaid-code-view"><code>{code}</code></pre>
  {:else if !sourceReady}
    <div class="svadmin-ai-mermaid__skeleton" role="status" aria-busy="true" data-testid="mermaid-streaming-skeleton">
      <div class="svadmin-ai-mermaid__skel-bar" style="width:72%;"></div>
      <div class="svadmin-ai-mermaid__skel-bar" style="width:54%;"></div>
      <span class="svadmin-ai-mermaid__skel-caption">Synthesizing diagram topology…</span>
    </div>
  {:else if effectiveSvg}
    <div
      class="svadmin-ai-mermaid__viewport"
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
        class="svadmin-ai-mermaid__stage"
        data-testid="mermaid-diagram-stage"
        style="transform: translate({panX}px, {panY}px) scale({zoom});"
      >
        <!-- Built-in or host-verified SVG markup (XML-escaped labels) -->
        <!-- eslint-disable-next-line svelte/no-at-html-tags -->
        {@html effectiveSvg}
      </div>
    </div>
  {:else}
    <pre class="svadmin-ai-mermaid__code" data-testid="mermaid-fallback-code"><code>{code}</code></pre>
  {/if}
</section>

<style>
  .svadmin-ai-mermaid { border: 1px solid var(--border); border-radius: 0.5rem; background: var(--card); overflow: hidden; margin: 0.5rem 0; }
  .svadmin-ai-mermaid__toolbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem; padding: 0.375rem 0.625rem; border-bottom: 1px solid var(--border); background: var(--muted, rgba(127, 127, 127, 0.08)); font-size: 0.75rem; }
  .svadmin-ai-mermaid__tabs, .svadmin-ai-mermaid__actions { display: inline-flex; align-items: center; gap: 0.25rem; }
  .svadmin-ai-mermaid__tab, .svadmin-ai-mermaid__btn { padding: 0.1875rem 0.5rem; border: 1px solid var(--border); border-radius: 0.25rem; background: var(--card); color: var(--foreground); font-size: 0.6875rem; cursor: pointer; }
  .svadmin-ai-mermaid__tab.is-active { border-color: var(--primary); color: var(--primary); font-weight: 600; }
  .svadmin-ai-mermaid__zoom { min-width: 2.75rem; text-align: center; font-family: ui-monospace, monospace; font-size: 0.6875rem; color: var(--muted-foreground); }
  .svadmin-ai-mermaid__viewport { position: relative; min-height: 11rem; max-height: 26rem; overflow: hidden; cursor: grab; display: grid; place-items: center; padding: 0.75rem; }
  .svadmin-ai-mermaid__viewport:active { cursor: grabbing; }
  .svadmin-ai-mermaid__stage { transform-origin: center center; transition: transform 60ms linear; }
  .svadmin-ai-mermaid__code { margin: 0; padding: 0.75rem; font-family: ui-monospace, monospace; font-size: 0.75rem; overflow-x: auto; color: var(--foreground); }
  .svadmin-ai-mermaid__skeleton { display: flex; flex-direction: column; gap: 0.45rem; padding: 1rem; }
  .svadmin-ai-mermaid__skel-bar { height: 0.875rem; border-radius: 0.25rem; background: var(--muted, rgba(127, 127, 127, 0.16)); }
  .svadmin-ai-mermaid__skel-caption { font-size: 0.75rem; color: var(--muted-foreground); }
</style>
