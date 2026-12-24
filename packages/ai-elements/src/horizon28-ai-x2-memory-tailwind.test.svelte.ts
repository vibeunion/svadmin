import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { computeMemoryContextSummary } from './components/MemoryContextCard.svelte';
import Horizon28AIHost from './horizon28-ai.test-host.svelte';

const currentDir = dirname(fileURLToPath(import.meta.url));
const readFile = (rel: string): string => readFileSync(join(currentDir, rel), 'utf8');
const RAW_PALETTE_RE =
  /\b(?:emerald|amber|orange|slate|zinc|gray|red|green|blue|yellow)-\d{2,3}\b|\btext-white\b|\bbg-black\b/u;

const ALLOWED_ENGINE_STYLE_FILES = new Set([
  'Canvas.svelte',
  'CodeBlockLine.svelte',
  'Connection.svelte',
  'Controls.svelte',
  'Animated.svelte',
  'Temporary.svelte',
  'Node.svelte',
  'Panel.svelte',
  'Shimmer.svelte',
  'TerminalContent.svelte',
  'TerminalStatus.svelte',
  'Toolbar.svelte',
]);

function collectSvelteFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      out.push(...collectSvelteFiles(full));
    } else if (entry.endsWith('.svelte') && !entry.includes('.test-host.')) {
      out.push(full);
    }
  }
  return out;
}

afterEach(() => {
  cleanup();
});

describe('Horizon-28 Lane 3: Complete Non-Engine AI Elements Zero-<style> Closure (205+ Components) & Pure-Tailwind MemoryContextCard', () => {
  it('enforces zero <style> across every non-engine @svadmin/ai-elements component (retaining strictly <= 12 XYFlow/Shiki/keyframe bridges) and zero raw palettes on MemoryContextCard', () => {
    const memSrc = readFile('./components/MemoryContextCard.svelte');
    expect(memSrc).not.toContain('<style');
    expect(memSrc).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
    expect(memSrc).not.toMatch(/\brgba?\(/iu);
    expect(memSrc).not.toMatch(RAW_PALETTE_RE);

    const allProdComponents = collectSvelteFiles(join(currentDir, './components'));
    const withStyle = allProdComponents.filter((p) =>
      readFileSync(p, 'utf8').includes('<style'),
    );
    const zeroStyle = allProdComponents.filter(
      (p) => !readFileSync(p, 'utf8').includes('<style'),
    );

    expect(zeroStyle.length).toBeGreaterThanOrEqual(205);
    expect(withStyle.map((p) => basename(p)).sort()).toEqual(
      [...ALLOWED_ENGINE_STYLE_FILES].sort(),
    );

    for (const filePath of zeroStyle) {
      const tpl = readFileSync(filePath, 'utf8').split('</script>').at(-1) ?? '';
      expect(tpl, filePath).not.toMatch(/\brgba?\(/iu);
    }
  });

  it('computes memory scope counts, pinned count, stale count, and normalized average confidence accurately', () => {
    const summary = computeMemoryContextSummary([
      {
        id: 'm1',
        key: 'workflows/tw',
        summary: 'Tailwind v4',
        scope: 'procedural',
        state: 'updated',
        confidence: 0.9,
        pinned: true,
      },
      {
        id: 'm2',
        key: 'workspace/old',
        summary: 'Old cache',
        scope: 'workspace',
        state: 'stale',
        confidence: 70,
        pinned: false,
      },
    ]);
    expect(summary).toEqual({
      totalCount: 2,
      pinnedCount: 1,
      staleCount: 1,
      mutatedCount: 1,
      avgConfidencePercent: 80,
      scopeCounts: {
        profile: 0,
        episodic: 0,
        procedural: 1,
        workspace: 1,
      },
    });
  });

  it('renders MemoryContextCard with AIProvider zh-CN locale, semantic slots, scope filtering, pin/forget HITL controls, and telemetry', async () => {
    const onSelectMemory = vi.fn();
    const onTogglePin = vi.fn();
    const onForgetMemory = vi.fn();
    const onClearStale = vi.fn();
    const onFeedback = vi.fn();

    const view = render(Horizon28AIHost, {
      locale: 'zh-CN',
      onSelectMemory,
      onTogglePin,
      onForgetMemory,
      onClearStale,
      telemetry: { onFeedback },
      slotClasses: { summary: 'custom-memory-summary' },
    });

    const root = view.getByTestId('ai-memory-context-card');
    expect(root.className).toContain('provider-memory-root');
    expect(view.getByTestId('ai-memory-count-badge').textContent).toContain('3 条记忆');
    expect(view.getByTestId('ai-memory-summary').className).toContain('custom-memory-summary');
    expect(view.getByTestId('ai-memory-pinned-count').textContent).toContain('已置顶 1');

    await fireEvent.click(view.getByTestId('ai-memory-select-mem-1'));
    expect(onSelectMemory).toHaveBeenCalledWith(
      'mem-1',
      expect.objectContaining({ key: 'workflows/tailwind_v4' }),
    );
    expect(onFeedback).toHaveBeenCalledWith(
      expect.objectContaining({
        component: 'MemoryContextCard',
        value: 'select:mem-1',
        targetId: 'mem-session-2026-28',
      }),
    );

    await fireEvent.click(view.getByTestId('ai-memory-pin-mem-2'));
    expect(onTogglePin).toHaveBeenCalledWith('mem-2', true);

    await fireEvent.click(view.getByTestId('ai-memory-forget-mem-3'));
    expect(onForgetMemory).toHaveBeenCalledWith('mem-3');

    await fireEvent.click(view.getByTestId('ai-memory-clear-stale'));
    expect(onClearStale).toHaveBeenCalledWith(['mem-3']);

    await fireEvent.click(view.getByTestId('ai-memory-scope-procedural'));
    expect(view.queryByTestId('ai-memory-item-mem-1')).not.toBeNull();
    expect(view.queryByTestId('ai-memory-item-mem-2')).toBeNull();
  });
});
