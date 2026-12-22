import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import FileCard from './components/FileCard.svelte';
import MermaidCanvas from './components/MermaidCanvas.svelte';
import Sources from './components/Sources.svelte';
import InlineCitationCarousel from './components/inline-citation/InlineCitationCarousel.svelte';
import {
  StreamRequestTimeoutError,
  classifyFileCardExtension,
  createStreamRequest,
  formatFileCardBytes,
  isMermaidSourceComplete,
  renderLightweightMermaidSvg,
} from './index.js';

afterEach(() => {
  cleanup();
});

describe('Horizon-7 P2 — Interactive Streaming MermaidCanvas, Rich FileCard, Resilient StreamRequest & Reactive Citation Cursor Sync', () => {
  it('h7-8: guards incomplete streaming Mermaid fences, prevents stale async render overwrites, zooms/pans, and exports unclipped SVG', async () => {
    // Incomplete streaming fence stays in skeleton state instead of flashing syntax errors
    expect(isMermaidSourceComplete('flowchart LR\n  A[Gateway] -->', true)).toBe(false);
    expect(isMermaidSourceComplete('flowchart LR\n  A[Gateway] --> B[Service]', true)).toBe(true);

    const layout = renderLightweightMermaidSvg('flowchart LR\n  A[Edge Gateway] -->|TLS| B[Policy Engine]\n  B --> C[Audit Store]');
    expect(layout.ok).toBe(true);
    expect(layout.nodeCount).toBe(3);
    expect(layout.edgeCount).toBe(2);
    expect(layout.svg).toContain('Edge Gateway');

    // Out-of-order async customRenderer race test: slow token 1 MUST NOT overwrite fast token 2
    let resolveSlowFirst: ((svg: string) => void) | undefined;
    const customRenderer = vi.fn((src: string, token: number) => {
      if (token === 1) {
        return new Promise<string>((resolve) => {
          resolveSlowFirst = resolve;
        });
      }
      return Promise.resolve(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 160"><text>FRESH_TOKEN_${token}:${src.length}</text></svg>`);
    });

    const exportedPayloads: Array<{ svg: string; width: number; height: number }> = [];
    const { getByTestId, rerender } = render(MermaidCanvas, {
      props: {
        code: 'flowchart TD\n  A[Draft] --> B[Review]',
        customRenderer,
        onExport: (p) => exportedPayloads.push(p),
      },
    });

    await rerender({
      code: 'flowchart TD\n  A[Draft] --> B[Review]\n  B --> C[Published]',
      customRenderer,
      onExport: (p) => exportedPayloads.push(p),
    });

    await waitFor(() => {
      expect(getByTestId('mermaid-diagram-stage').innerHTML).toContain('FRESH_TOKEN_2');
    });

    // Resolve stale token 1 late — stage MUST preserve FRESH_TOKEN_2!
    resolveSlowFirst?.('<svg xmlns="http://www.w3.org/2000/svg"><text>STALE_TOKEN_1</text></svg>');
    await Promise.resolve();
    expect(getByTestId('mermaid-diagram-stage').innerHTML).toContain('FRESH_TOKEN_2');
    expect(getByTestId('mermaid-diagram-stage').innerHTML).not.toContain('STALE_TOKEN_1');

    // Zoom in and verify unclipped SVG export contains no viewport CSS transform clipping
    await fireEvent.click(getByTestId('mermaid-zoom-in'));
    expect(getByTestId('mermaid-zoom-label').textContent).toBe('120%');

    await fireEvent.click(getByTestId('mermaid-export-svg'));
    expect(exportedPayloads).toHaveLength(1);
    expect(exportedPayloads[0]?.svg).not.toContain('scale(');
  });

  it('h7-8: formats FileCard bytes, classifies semantic extensions, and toggles inline code/archive previews', async () => {
    expect(formatFileCardBytes(0)).toBe('0 B');
    expect(formatFileCardBytes(1536)).toBe('1.5 KB');
    expect(formatFileCardBytes(5 * 1024 * 1024)).toBe('5 MB');
    expect(classifyFileCardExtension('schema.sql')).toMatchObject({ category: 'code', badgeLabel: 'SQL' });
    expect(classifyFileCardExtension('bundle.tgz')).toMatchObject({ category: 'archive', badgeLabel: 'TGZ' });

    const { getByTestId, queryByTestId } = render(FileCard, {
      props: {
        name: 'release-bundle.zip',
        bytes: 2048,
        archiveEntries: ['manifest.json', 'tokens.css'],
      },
    });

    expect(getByTestId('file-card-badge').textContent).toBe('ZIP');
    expect(getByTestId('file-card-size').textContent).toBe('2 KB');
    expect(queryByTestId('file-card-preview-body')).toBeNull();

    await fireEvent.click(getByTestId('file-card-preview-toggle'));
    expect(getByTestId('file-card-preview-body').textContent).toContain('manifest.json');
  });

  it('h7-9: enforces streamIdleTimeout watchdog, exponential retry with Last-Event-ID, and fresh TransformStream factory per attempt', async () => {
    const encoder = new TextEncoder();
    const seenLastEventIds: Array<string | undefined> = [];
    let callCount = 0;

    const fakeFetch: typeof fetch = vi.fn(async (_input, init) => {
      callCount += 1;
      const hdrs = (init?.headers ?? {}) as Record<string, string>;
      seenLastEventIds.push(hdrs['Last-Event-ID']);

      if (callCount === 1) {
        // Emit event evt-1 then stall past streamIdleTimeoutMs (40ms)
        const stream = new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(encoder.encode('id: evt-1\ndata: {"step":1}\n\n'));
          },
        });
        return new Response(stream, { status: 200 });
      }

      const resumedStream = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(encoder.encode('id: evt-2\ndata: {"step":2}\n\ndata: [DONE]\n\n'));
          controller.close();
        },
      });
      return new Response(resumedStream, { status: 200 });
    });

    const handle = createStreamRequest({
      url: 'http://localhost/sse',
      fetchImpl: fakeFetch,
      connectTimeoutMs: 250,
      streamIdleTimeoutMs: 35,
      retryTimes: 2,
      retryIntervalMs: 10,
    });

    const frames = await handle.chunks;
    expect(handle.getAttemptCount()).toBe(2);
    expect(seenLastEventIds).toEqual([undefined, 'evt-1']);
    expect(handle.getLastEventId()).toBe('evt-2');
    expect(frames.map((f) => f.data)).toEqual(['{"step":2}']);

    // Reusing a single TransformStream instance across retries throws a deterministic TypeError instead of opaque stream lock crash
    const sharedLockedTransform = new TransformStream<Uint8Array, string>();
    const badHandle = createStreamRequest<string>({
      url: 'http://localhost/sse',
      fetchImpl: vi.fn(async () => {
        const s = new ReadableStream<Uint8Array>({
          start(c) {
            c.enqueue(encoder.encode('chunk'));
          },
        });
        return new Response(s, { status: 200 });
      }),
      streamIdleTimeoutMs: 20,
      retryTimes: 1,
      retryIntervalMs: 5,
      createTransformStream: () => sharedLockedTransform,
    });
    await expect(badHandle.chunks).rejects.toThrow(TypeError);

    // Connect timeout aborts stalled initial handshake cleanly
    const stalledConnect = createStreamRequest({
      url: 'http://localhost/stalled',
      fetchImpl: vi.fn(
        (_url, init) =>
          new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener('abort', () => reject(init.signal?.reason));
          }),
      ),
      connectTimeoutMs: 25,
      retryTimes: 0,
    });
    await expect(stalledConnect.chunks).rejects.toBeInstanceOf(StreamRequestTimeoutError);
  });

  it('h7-9: reactively syncs activeIndex & activeKey across InlineCitationCarousel and Sources on subsequent clicks', async () => {
    const { container, rerender } = render(Sources, {
      props: {
        sources: [
          { id: 'cite-1', title: 'Architecture Spec', url: 'https://example.com/spec' },
          { id: 'cite-2', title: 'Security Audit', url: 'https://example.com/sec' },
        ],
        activeKey: 'cite-1',
      },
    });

    expect(container.querySelector('[data-source-key="cite-1"]')?.getAttribute('data-source-active')).toBe('true');

    await rerender({
      sources: [
        { id: 'cite-1', title: 'Architecture Spec', url: 'https://example.com/spec' },
        { id: 'cite-2', title: 'Security Audit', url: 'https://example.com/sec' },
      ],
      activeKey: 'cite-2',
    });
    expect(container.querySelector('[data-source-key="cite-2"]')?.getAttribute('data-source-active')).toBe('true');
    expect(container.querySelector('[data-source-key="cite-1"]')?.getAttribute('data-source-active')).toBeNull();

    const carouselRender = render(InlineCitationCarousel, {
      props: { activeIndex: 0 },
    });
    expect(carouselRender.container.querySelector('[data-slot="inline-citation-carousel"]')?.getAttribute('data-active-index')).toBe('0');
    await carouselRender.rerender({ activeIndex: 2 });
    expect(carouselRender.container.querySelector('[data-slot="inline-citation-carousel"]')?.getAttribute('data-active-index')).toBe('2');
  });
});
