import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { OpenUIDevtools, OpenUIStreamSelfHealPlayground } from './openui-devtools-entry.js';
import type { SurfacePolicy } from './types.js';

afterEach(() => cleanup());

const TEST_POLICY: SurfacePolicy = {
  resources: {},
};

describe('Horizon-12 P2 (h12-10): OpenUI Streaming Self-Heal & Multi-Theme Comparison Playground', () => {
  it('highlights small-model broken-line repair diffs, replays frames, and renders Light/Dark/Mini theme panes', async () => {
    const onApplyHealedDsl = vi.fn();
    const brokenDsl = [
      'root = Surface("ops", "Edge Health", [], [kpi1])',
      "- const kpi1 := StatCard('P99 Latency', '24ms', );",
    ].join('\n');

    render(OpenUIStreamSelfHealPlayground, {
      props: {
        dsl: brokenDsl,
        policy: TEST_POLICY,
        onApplyHealedDsl,
      },
    });

    expect(screen.getByTestId('openui-self-heal-playground')).toBeTruthy();
    const repairsList = screen.getByTestId('openui-selfheal-repairs');
    expect(repairsList.textContent).toContain('L2');
    expect(repairsList.textContent).toContain('single_to_double_quotes');
    expect(repairsList.textContent).toContain('+ kpi1 = StatCard("P99 Latency", "24ms")');

    // Light, Dark, and Mini 24px preview cards render side-by-side
    const matrix = screen.getByTestId('openui-selfheal-theme-matrix');
    expect(matrix.querySelector('[data-theme-preview="light"]')).toBeTruthy();
    expect(matrix.querySelector('[data-theme-preview="dark"]')?.classList.contains('dark')).toBe(true);
    expect(matrix.querySelector('[data-theme-preview="mini"]')?.getAttribute('data-size')).toBe('mini');

    // Commit healed DSL back to host
    await fireEvent.click(screen.getByTestId('openui-selfheal-apply'));
    expect(onApplyHealedDsl).toHaveBeenCalledWith(
      'root = Surface("ops", "Edge Health", [], [kpi1])\nkpi1 = StatCard("P99 Latency", "24ms")',
    );
  });

  it('switches into the Self-Heal & Themes tab directly inside OpenUIDevtools', async () => {
    render(OpenUIDevtools, {
      props: {
        dsl: "root = Surface('demo', 'Demo', [], [m1])\nm1 = StatCard('Users', '1280');",
        policy: TEST_POLICY,
      },
    });

    const selfHealTab = screen.getByTestId('openui-devtools-tab-self-heal');
    await fireEvent.click(selfHealTab);

    await waitFor(() => {
      expect(screen.getByTestId('openui-self-heal-playground')).toBeTruthy();
      expect(screen.getByTestId('openui-selfheal-repairs')).toBeTruthy();
    });
  });
});
