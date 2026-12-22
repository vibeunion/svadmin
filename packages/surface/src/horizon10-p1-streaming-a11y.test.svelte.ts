import { createRawSnippet, flushSync, mount, unmount } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import SurfaceWidgetBoundary from './components/SurfaceWidgetBoundary.svelte';
import {
  computeSurfaceWidgetAstHash,
  createThrottledSurfaceAriaLiveAnnouncer,
  gateStreamingInlineSvg,
} from './openui.js';

describe('Horizon-10 P1: Persistent AST-Hash Error Retention, SVG Stream Gate & Throttled Aria-Live (h10-8)', () => {
  it('retains persistent widget render errors when isStreaming flips true -> false with unchanged astHash, and recovers only when astHash changes', () => {
    const host = document.createElement('div');
    document.body.appendChild(host);
    const errorSpy = vi.fn();

    let shouldThrow = true;
    const stateProps = $state({
      isStreaming: true,
      astHash: computeSurfaceWidgetAstHash('kpi-card', { value: 'broken' }),
    });

    const throwingChild = createRawSnippet(() => ({
      render: () => {
        if (shouldThrow) {
          throw new Error('Invalid series payload');
        }
        return '<div data-recovered="true">Recovered Widget</div>';
      },
    }));

    const wrapperSnippet = createRawSnippet(() => ({
      render: () => '<div></div>',
      setup: (el) => {
        const inner = mount(SurfaceWidgetBoundary, {
          target: el,
          get props() {
            return {
              widgetId: 'w-err',
              widgetType: 'kpi-card',
              astHash: stateProps.astHash,
              isStreaming: stateProps.isStreaming,
              onWidgetError: errorSpy,
              children: throwingChild,
            };
          },
        });
        return () => {
          void unmount(inner);
        };
      },
    }));

    const mounted = wrapperSnippet;
    expect(mounted).toBeDefined();
    const boundary = mount(SurfaceWidgetBoundary, {
      target: host,
      props: {
        widgetId: 'w-err',
        widgetType: 'kpi-card',
        get astHash() {
          return stateProps.astHash;
        },
        get isStreaming() {
          return stateProps.isStreaming;
        },
        onWidgetError: errorSpy,
        children: throwingChild,
      },
    });
    flushSync();

    // During streaming, renders dashed streaming placeholder instead of red alert
    expect(host.querySelector('[data-testid="surface-boundary-streaming-w-err"]')).not.toBeNull();
    expect(errorSpy).not.toHaveBeenCalled();

    // Flip isStreaming -> false WITHOUT changing astHash: error MUST be retained and reported!
    stateProps.isStreaming = false;
    flushSync();

    const alertCard = host.querySelector('[data-testid="surface-widget-error-w-err"]');
    expect(alertCard).not.toBeNull();
    expect(alertCard?.textContent).toContain('Invalid series payload');
    expect(errorSpy).toHaveBeenCalledWith({
      widgetId: 'w-err',
      widgetType: 'kpi-card',
      message: 'Invalid series payload',
    });

    // Now simulate an AST patch fixing the props -> astHash changes -> auto-recovers!
    shouldThrow = false;
    stateProps.astHash = computeSurfaceWidgetAstHash('kpi-card', { value: 42 });
    flushSync();

    expect(host.querySelector('[data-recovered="true"]')?.textContent).toBe('Recovered Widget');

    void unmount(boundary);
    host.remove();
  });

  it('holds back incomplete inline <svg> fragments until viewBox and </svg> arrive, and throttles aria-live updates to >= 1500ms', () => {
    const halfSvg = '<p>Chart:</p><svg viewBox="0 0 100 40"><path d="M0 10 L50';
    const gatedHalf = gateStreamingInlineSvg(halfSvg, true);
    expect(gatedHalf.readyToRender).toBe(false);
    expect(gatedHalf.heldBackSvgCount).toBe(1);
    expect(gatedHalf.safeMarkup).toContain('data-surface-svg-pending="true"');

    const noViewBoxSvg = '<svg><circle cx="5" cy="5" r="4"/></svg>';
    expect(gateStreamingInlineSvg(noViewBoxSvg, true).readyToRender).toBe(false);

    const completeSvg = '<svg viewBox="0 0 100 40"><path d="M0 10 L50 20"/></svg>';
    const gatedFull = gateStreamingInlineSvg(completeSvg, true);
    expect(gatedFull.readyToRender).toBe(true);
    expect(gatedFull.safeMarkup).toBe(completeSvg);

    let clock = 10_000;
    const announced: string[] = [];
    const announcer = createThrottledSurfaceAriaLiveAnnouncer({
      throttleMs: 1500,
      now: () => clock,
      onAnnounce: (msg) => announced.push(msg),
    });

    announcer.notifyProgress({ title: 'Sales Ops', completedWidgetCount: 1, isStreaming: true });
    expect(announced.length).toBe(1);

    // 300ms later at 60 tok/s: throttled (no immediate spam)
    clock += 300;
    announcer.notifyProgress({ title: 'Sales Ops', completedWidgetCount: 3, isStreaming: true });
    expect(announced.length).toBe(1);

    // Stream completes: guaranteed final polite summary
    clock += 400;
    announcer.notifyProgress({ title: 'Sales Ops', completedWidgetCount: 5, isStreaming: false });
    expect(announced.at(-1)).toBe('Sales Ops ready with 5 components.');
    announcer.dispose();
  });
});
