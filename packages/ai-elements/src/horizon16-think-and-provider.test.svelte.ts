import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  hasPendingStreamingThinkPrefix,
  splitStreamingThinkSegments,
} from './think-stream-parser.js';
import ThinkBlock from './components/ThinkBlock.svelte';
import Horizon16ProviderHost from './horizon16-provider.test-host.svelte';

afterEach(() => {
  cleanup();
});

describe('Horizon-16 Lane 3: streaming <think> blocks & full AIProvider context closure', () => {
  it('parses closed, unclosed, multi-block, partial-prefix, and fenced-code <think> segments without backtracking', () => {
    expect(splitStreamingThinkSegments('Intro <think>step 1</think> Conclusion')).toEqual([
      { kind: 'text', content: 'Intro ' },
      { kind: 'think', content: 'step 1', closed: true, tagName: 'think' },
      { kind: 'text', content: ' Conclusion' },
    ]);

    expect(splitStreamingThinkSegments('<THINKING>deep plan', { streaming: true })).toEqual([
      { kind: 'think', content: 'deep plan', closed: false, tagName: 'thinking' },
    ]);

    // Trailing partial opening/closing tags suppressed while streaming
    expect(splitStreamingThinkSegments('Hello <thi', { streaming: true })).toEqual([
      { kind: 'text', content: 'Hello ' },
    ]);
    expect(hasPendingStreamingThinkPrefix('Hello <thi')).toBe(true);

    expect(splitStreamingThinkSegments('<think>reasoning</thi', { streaming: true })).toEqual([
      { kind: 'think', content: 'reasoning', closed: false, tagName: 'think' },
    ]);
    expect(hasPendingStreamingThinkPrefix('<think>reasoning</thi')).toBe(true);

    // Fenced code blocks are never swallowed as reasoning blocks
    const fenced = 'Example:\n```xml\n<think>literal example</think>\n```\nDone.';
    expect(splitStreamingThinkSegments(fenced)).toEqual([
      { kind: 'text', content: fenced },
    ]);
  });

  it('auto-expands ThinkBlock while streaming and auto-collapses when </think> closes', async () => {
    const onToggle = vi.fn();
    const view = render(ThinkBlock, {
      content: 'Evaluating optimal query plan',
      streaming: true,
      locale: 'zh-CN',
      onToggle,
    });

    const block = view.getByTestId('think-block');
    expect(block.getAttribute('data-state')).toBe('streaming');
    expect(block.getAttribute('data-open')).toBe('true');
    expect(view.getByTestId('think-block-label').textContent).toBe('深度思考中...');
    expect(view.getByTestId('think-block-content').textContent).toContain('Evaluating optimal query plan');

    await view.rerender({
      content: 'Evaluating optimal query plan',
      streaming: false,
      locale: 'zh-CN',
      onToggle,
    });

    await waitFor(() => {
      expect(block.getAttribute('data-state')).toBe('complete');
      expect(block.getAttribute('data-open')).toBe('false');
      expect(view.getByTestId('think-block-label').textContent).toBe('已深度思考');
    });

    await fireEvent.click(view.getByTestId('think-block-trigger'));
    expect(block.getAttribute('data-open')).toBe('true');
    expect(onToggle).toHaveBeenCalledWith(true);
  });

  it('propagates AIProvider locale, dir, classPrefix, pricingConfig, and telemetry across core AI components', async () => {
    const onThinkToggle = vi.fn();
    const onBranchChange = vi.fn();

    const view = render(Horizon16ProviderHost, {
      locale: 'zh-CN',
      dir: 'rtl',
      classPrefix: 'customai',
      pricingConfig: { 'gpt-4o': { inputPerMillion: 2.5, outputPerMillion: 10 } },
      telemetryHooks: { onThinkToggle, onBranchChange },
      responseContent: '<think>Chain of thought</think>Visible markdown answer',
      streaming: false,
    });

    // ThinkBlock inside Response inherits zh-CN, rtl, customai prefix, and telemetry
    const thinkBlock = view.getByTestId('think-block');
    expect(thinkBlock.getAttribute('dir')).toBe('rtl');
    expect(thinkBlock.getAttribute('data-locale')).toBe('zh');
    expect(thinkBlock.className).toContain('customai-ai-think-block');
    expect(thinkBlock.getAttribute('data-open')).toBe('false');

    await fireEvent.click(view.getByTestId('think-block-trigger'));
    expect(onThinkToggle).toHaveBeenCalledTimes(1);

    // InferenceMetricsBar auto-calculates cost ($0.0075 for 1k in @ $2.5/M + 500 out @ $10/M) from AIProvider.pricingConfig
    const metricsBar = view.getByTestId('inference-metrics-bar');
    expect(metricsBar.getAttribute('dir')).toBe('rtl');
    expect(metricsBar.getAttribute('data-pricing-configured')).toBe('true');
    expect(view.getByTestId('inference-metric-cost').textContent).toContain('$0.0075');
  });
});
