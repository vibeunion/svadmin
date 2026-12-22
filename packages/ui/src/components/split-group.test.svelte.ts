import { render, fireEvent } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import SplitGroup from './SplitGroup.svelte';
import {
  dragSplitSeparator,
  normalizeSplitRatios,
  resolveEffectiveMaxRatios,
  resolveEffectiveMinRatios,
} from './split-group-math.js';

describe('SplitGroup normalized percentage layout & simplex projection (Horizon-9 h9-10)', () => {
  it('normalizes arbitrary weights to sum === 1.0 while enforcing [minRatio, maxRatio] constraints', () => {
    const basic = normalizeSplitRatios([30, 50, 20], 3);
    expect(basic).toEqual([0.3, 0.5, 0.2]);
    expect(basic.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 6);

    const clamped = normalizeSplitRatios([0.01, 0.89, 0.1], 3, [0.15, 0.1, 0.15], [0.5, 0.65, 0.5]);
    expect(clamped[0]).toBeGreaterThanOrEqual(0.15);
    expect(clamped[1]).toBeLessThanOrEqual(0.65);
    expect(clamped[2]).toBeGreaterThanOrEqual(0.15);
    expect(clamped.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 6);
  });

  it('compresses minPx constraints gracefully when narrow container sum exceeds 1.0', () => {
    const panes = [
      { id: 'nav', minPx: 240 },
      { id: 'main', minPx: 360 },
      { id: 'inspector', minPx: 240 },
    ];
    const wideMins = resolveEffectiveMinRatios(panes, 1200);
    expect(wideMins).toEqual([0.2, 0.3, 0.2]);

    const narrowMins = resolveEffectiveMinRatios(panes, 500);
    const narrowSum = narrowMins.reduce((a, b) => a + b, 0);
    expect(narrowSum).toBeLessThan(1);
    const maxs = resolveEffectiveMaxRatios(panes, narrowMins);
    const projected = normalizeSplitRatios([1, 2, 1], 3, narrowMins, maxs);
    expect(projected.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 6);
  });

  it('supports adjacent pair drag and cascade multi-pane push without drifting away from sum === 1.0', () => {
    const direct = dragSplitSeparator({
      ratios: [0.3, 0.25, 0.45],
      gutterIndex: 0,
      deltaRatio: 0.2,
      minRatios: [0.1, 0.15, 0.15],
      cascade: false,
    });
    // Without cascade, pane 1 stops at minRatio=0.15 so pane 0 caps at 0.40
    expect(direct).toEqual([0.4, 0.15, 0.45]);
    expect(direct.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 6);

    const cascaded = dragSplitSeparator({
      ratios: [0.3, 0.25, 0.45],
      gutterIndex: 0,
      deltaRatio: 0.25,
      minRatios: [0.1, 0.15, 0.15],
      cascade: true,
    });
    // With cascade=true, pane 1 shrinks by 0.10 to 0.15 and pane 2 absorbs the remaining 0.15 down to 0.30
    expect(cascaded).toEqual([0.55, 0.15, 0.3]);
    expect(cascaded.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 6);
  });

  it('renders WAI-ARIA separators, handles keyboard resize/reset, and hydrates from sessionStorage', async () => {
    window.sessionStorage.setItem('svadmin:test-split-h9', JSON.stringify([0.25, 0.45, 0.3]));
    const onchange = vi.fn();

    const { container } = render(SplitGroup, {
      panes: [
        { id: 'left', label: 'Navigation', defaultRatio: 0.2, minRatio: 0.1 },
        { id: 'center', label: 'Canvas', defaultRatio: 0.5, minRatio: 0.2 },
        { id: 'right', label: 'Properties', defaultRatio: 0.3, minRatio: 0.1 },
      ],
      storageKey: 'svadmin:test-split-h9',
      persistenceType: 'sessionStorage',
      onchange,
    });

    const root = container.querySelector('[data-svadmin-component="SplitGroup"]') as HTMLElement;
    expect(root.getAttribute('data-pane-count')).toBe('3');
    expect(root.getAttribute('data-ratio-sum')).toBe('1.0000');

    const panes = container.querySelectorAll('[data-split-pane]');
    expect(Number(panes[0]?.getAttribute('data-pane-ratio'))).toBeCloseTo(0.25, 4);

    const separators = container.querySelectorAll('[role="separator"]');
    expect(separators.length).toBe(2);

    await fireEvent.keyDown(separators[0] as HTMLElement, { key: 'ArrowRight', shiftKey: true });
    expect(onchange).toHaveBeenCalled();
    const afterStep = onchange.mock.calls.at(-1)?.[0] as number[];
    expect(afterStep[0]).toBeCloseTo(0.3, 4);
    expect(afterStep[1]).toBeCloseTo(0.4, 4);
    expect(afterStep.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 6);

    await fireEvent.keyDown(separators[0] as HTMLElement, { key: 'Enter' });
    const afterReset = onchange.mock.calls.at(-1)?.[0] as number[];
    expect(afterReset).toEqual([0.2, 0.5, 0.3]);
    window.sessionStorage.removeItem('svadmin:test-split-h9');
  });
});
