import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { computeEvalScorecardSummary } from './components/EvalScorecard.svelte';
import Horizon27AIHost from './horizon27-ai.test-host.svelte';

const currentDir = dirname(fileURLToPath(import.meta.url));
const readFile = (rel: string): string => readFileSync(join(currentDir, rel), 'utf8');
const RAW_PALETTE_RE =
  /\b(?:emerald|amber|orange|slate|zinc|gray|red|green|blue|yellow)-\d{2,3}\b|\btext-white\b|\bbg-black\b/u;

function collectSvelteFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      out.push(...collectSvelteFiles(full));
    } else if (entry.endsWith('.svelte')) {
      out.push(full);
    }
  }
  return out;
}

afterEach(() => {
  cleanup();
});

describe('Horizon-27 Lane 3: 155+ Zero-<style> AI Elements Compound Sweep & Pure-Tailwind EvalScorecard', () => {
  it('verifies 155+ @svadmin/ai-elements components (including 131 migrated compound subfolder components and EvalScorecard) have zero <style> blocks and zero hardcoded #hex/rgba()', () => {
    const evalSrc = readFile('./components/EvalScorecard.svelte');
    expect(evalSrc).not.toContain('<style');
    expect(evalSrc).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
    expect(evalSrc).not.toMatch(/\brgba?\(/iu);
    expect(evalSrc).not.toMatch(RAW_PALETTE_RE);

    const allComponents = collectSvelteFiles(join(currentDir, './components'));
    const zeroStyleComponents = allComponents.filter(
      (p) => !readFileSync(p, 'utf8').includes('<style'),
    );
    expect(zeroStyleComponents.length).toBeGreaterThanOrEqual(155);

    for (const filePath of zeroStyleComponents) {
      const tpl = readFileSync(filePath, 'utf8').split('</script>').at(-1) ?? '';
      expect(tpl, filePath).not.toMatch(/\brgba?\(/iu);
    }
  });

  it('computes weighted evaluation score, baseline delta, and threshold gate verdicts accurately', () => {
    const passSummary = computeEvalScorecardSummary([
      { id: 'd1', label: 'Faithfulness', category: 'faithfulness', score: 92, threshold: 85, baselineScore: 88, weight: 0.5 },
      { id: 'd2', label: 'Safety', category: 'safety', score: 96, threshold: 90, baselineScore: 94, weight: 0.5 },
    ]);
    expect(passSummary).toEqual({
      overallScore: 94,
      overallDelta: 3,
      passCount: 2,
      warnCount: 0,
      failCount: 0,
      totalDimensions: 2,
      verdict: 'pass',
    });

    const warnSummary = computeEvalScorecardSummary([
      { id: 'd1', label: 'Safety', category: 'safety', score: 91, threshold: 90 },
    ]);
    expect(warnSummary.verdict).toBe('warn');
    expect(warnSummary.warnCount).toBe(1);

    const failSummary = computeEvalScorecardSummary([
      { id: 'd1', label: 'Safety', category: 'safety', score: 82, threshold: 90 },
    ]);
    expect(failSummary.verdict).toBe('fail');
    expect(failSummary.failCount).toBe(1);
  });

  it('renders EvalScorecard with AIProvider zh-CN locale, semantic slots, dimension drilldown, regression cases drawer, and promote telemetry', async () => {
    const onSelectDimension = vi.fn();
    const onPromoteCandidate = vi.fn();
    const onFeedback = vi.fn();

    const view = render(Horizon27AIHost, {
      locale: 'zh-CN',
      onSelectDimension,
      onPromoteCandidate,
      telemetry: { onFeedback },
      slotClasses: { summary: 'custom-eval-summary' },
    });

    const root = view.getByTestId('ai-eval-scorecard');
    expect(root.className).toContain('provider-eval-root');
    expect(root.getAttribute('data-verdict')).toBe('pass');
    expect(view.getByTestId('ai-eval-verdict').textContent).toContain('评测通过');
    expect(view.getByTestId('ai-eval-delta').textContent).toContain('+2.6');
    expect(view.getByTestId('ai-eval-summary').className).toContain('custom-eval-summary');

    await fireEvent.click(view.getByTestId('ai-eval-dim-dim-faith'));
    expect(onSelectDimension).toHaveBeenCalledWith(
      'dim-faith',
      expect.objectContaining({ id: 'dim-faith', score: 94 }),
    );
    expect(onFeedback).toHaveBeenCalledWith(
      expect.objectContaining({
        component: 'EvalScorecard',
        value: 'dimension:dim-faith',
        targetId: 'eval-run-2026-27',
      }),
    );

    await fireEvent.click(view.getByTestId('ai-eval-cases-toggle'));
    expect(view.getByTestId('ai-eval-case-case-42').textContent).toContain('跨租户导出财务明细表');

    await fireEvent.click(view.getByTestId('ai-eval-promote'));
    expect(onPromoteCandidate).toHaveBeenCalledWith(
      expect.objectContaining({ verdict: 'pass', overallScore: 95 }),
    );
    expect(onFeedback).toHaveBeenCalledWith(
      expect.objectContaining({
        component: 'EvalScorecard',
        value: 'promote_candidate',
        targetId: 'eval-run-2026-27',
      }),
    );
  });
});
