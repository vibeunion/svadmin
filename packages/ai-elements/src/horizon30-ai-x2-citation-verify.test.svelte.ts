import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  computeCitationVerificationSummary,
  type CitationClaimEntry,
} from './components/CitationVerificationCard.svelte';
import Horizon30AiTestHost from './horizon30-ai.test-host.svelte';

const currentDir = dirname(fileURLToPath(import.meta.url));
const RAW_PALETTE_RE =
  /\b(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b|\btext-white\b|\bbg-black\b/u;

const ENGINE_STYLE_WHITELIST = new Set([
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
    } else if (entry.endsWith('.svelte') && !entry.includes('.test')) {
      out.push(full);
    }
  }
  return out;
}

afterEach(() => {
  cleanup();
});

describe('Horizon-30 Lane 3: @svadmin/ai-elements Zero-Palette & Non-Engine Zero-<style> Governance + CitationVerificationCard', () => {
  it('enforces 100% zero raw Tailwind palettes across ALL 471 src/**/*.svelte files and zero <style> outside the 12 engine bridges', () => {
    const allSvelte = collectSvelteFiles(currentDir);
    expect(allSvelte.length).toBeGreaterThanOrEqual(471);

    const styleBearers: string[] = [];
    for (const filePath of allSvelte) {
      const src = readFileSync(filePath, 'utf8');
      const base = filePath.split('/').at(-1) ?? '';
      if (src.includes('<style')) {
        styleBearers.push(base);
      }
      const withoutVars = src.replace(/--[A-Za-z0-9_-]+/gu, '');
      expect(withoutVars, filePath).not.toMatch(RAW_PALETTE_RE);
    }

    for (const bearer of styleBearers) {
      expect(ENGINE_STYLE_WHITELIST.has(bearer), `Unexpected <style> in ${bearer}`).toBe(true);
    }
    expect(styleBearers.length).toBeLessThanOrEqual(12);
    expect(
      readFileSync(join(currentDir, './components/CitationVerificationCard.svelte'), 'utf8'),
    ).not.toContain('<style');
  });

  it('computes grounding score % and overall hallucination-risk / caution / grounded verdicts accurately', () => {
    const mixed: readonly CitationClaimEntry[] = [
      { id: '1', claimText: 'A', verdict: 'supported' },
      { id: '2', claimText: 'B', verdict: 'partial' },
      { id: '3', claimText: 'C', verdict: 'contradicted' },
    ];
    expect(computeCitationVerificationSummary(mixed)).toEqual({
      totalClaims: 3,
      supportedCount: 1,
      partialCount: 1,
      contradictedCount: 1,
      unverifiedCount: 0,
      groundingScorePercent: 50,
      overallStatus: 'hallucination-risk',
    });

    const grounded: readonly CitationClaimEntry[] = [
      { id: '1', claimText: 'A', verdict: 'supported' },
      { id: '2', claimText: 'B', verdict: 'supported' },
    ];
    expect(computeCitationVerificationSummary(grounded).overallStatus).toBe('grounded');
    expect(computeCitationVerificationSummary(grounded).groundingScorePercent).toBe(100);
  });

  it('renders CitationVerificationCard with AIProvider zh-CN locale, filters claims by verdict, expands verbatim evidence, flags contradicted claims, and emits telemetry', async () => {
    const onFeedback = vi.fn();
    const onSourceClick = vi.fn();
    const onInspectSource = vi.fn();
    const onFlagClaim = vi.fn();
    const onReverify = vi.fn();

    const view = render(Horizon30AiTestHost, {
      onFeedback,
      onSourceClick,
      onInspectSource,
      onFlagClaim,
      onReverify,
    });

    const root = view.getByTestId('ai-citation-verification-card');
    expect(root.className).toContain('test-citation-verify-slot-root');
    expect(root.getAttribute('data-status')).toBe('hallucination-risk');
    expect(view.getByTestId('ai-citation-status-badge').textContent).toContain('50%');

    await fireEvent.click(view.getByTestId('ai-citation-filter-contradicted'));
    expect(view.queryByTestId('ai-citation-claim-c1')).toBeNull();
    expect(view.getByTestId('ai-citation-claim-c2')).toBeTruthy();

    await fireEvent.click(view.getByTestId('ai-citation-expand-c2'));
    expect(view.getByTestId('ai-citation-evidence-c2').textContent).toContain(
      'legacy_tax_code remains nullable',
    );

    await fireEvent.click(view.getByTestId('ai-citation-flag-c2'));
    expect(onFlagClaim).toHaveBeenCalledTimes(1);
    expect(onFeedback).toHaveBeenCalledWith({
      component: 'CitationVerificationCard',
      value: 'flag:c2',
      targetId: 'ver_turn_30',
    });

    await fireEvent.click(view.getByTestId('ai-citation-filter-all'));
    await fireEvent.click(view.getByTestId('ai-citation-inspect-c1'));
    expect(onInspectSource).toHaveBeenCalledTimes(1);
    expect(onSourceClick).toHaveBeenCalledWith({
      component: 'CitationVerificationCard',
      sourceKey: 'doc_sre_01',
      title: 'Tokyo Canary Telemetry Report',
      url: '/docs/reports/sre-01',
    });

    await fireEvent.click(view.getByTestId('ai-citation-reverify'));
    expect(onReverify).toHaveBeenCalledTimes(1);
    expect(onFeedback).toHaveBeenCalledWith({
      component: 'CitationVerificationCard',
      value: 'reverify',
      targetId: 'ver_turn_30',
    });
  });
});
