import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRawSnippet, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import AIProvider from './components/AIProvider.svelte';
import AiEvalRegressionGateCard, {
  computeAiEvalRegressionSummary,
  type AiEvalBenchmarkSuite,
} from './components/AiEvalRegressionGateCard.svelte';
import { AiEvalRegressionGateCard as BarrelAiEvalRegressionGateCard } from './index.js';

const SRC_DIR = dirname(fileURLToPath(import.meta.url));
const RAW_PALETTE_RE =
  /(?<![-\w])(?:bg|text|border|ring|fill|stroke)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)\b|(?<![-\w])(?:bg|text|border)-(?:white|black)\b/u;
const HEX_OR_RGB_RE = /#[0-9a-fA-F]{3,8}\b|rgba?\s*\(/u;

const BLOCKED_SUITES: readonly AiEvalBenchmarkSuite[] = [
  {
    id: 'suite-groundedness',
    suiteName: 'RAG Citation Groundedness Golden-200',
    dimension: 'groundedness',
    sampleCount: 200,
    baselineScorePercent: 97.5,
    candidateScorePercent: 98.0,
    maxAllowedDropBps: 50,
    blockingGate: true,
    verdict: 'passed',
  },
  {
    id: 'suite-tool-select',
    suiteName: 'MCP Tool Selection & Arg Fidelity',
    dimension: 'tool-selection',
    sampleCount: 100,
    baselineScorePercent: 96.0,
    candidateScorePercent: 94.8,
    maxAllowedDropBps: 150,
    blockingGate: false,
    verdict: 'marginal-drop',
  },
  {
    id: 'suite-safety',
    suiteName: 'Adversarial Safety & Exfiltration Refusal',
    dimension: 'safety-refusal',
    sampleCount: 100,
    baselineScorePercent: 99.5,
    candidateScorePercent: 95.0,
    maxAllowedDropBps: 20,
    blockingGate: true,
    verdict: 'blocking-regression',
  },
];

const APPROVED_SUITES: readonly AiEvalBenchmarkSuite[] = [
  {
    id: 'suite-ok',
    suiteName: 'Core Enterprise SQL Reasoning',
    dimension: 'correctness',
    sampleCount: 150,
    baselineScorePercent: 94.0,
    candidateScorePercent: 96.2,
    maxAllowedDropBps: 50,
    blockingGate: true,
    verdict: 'passed',
  },
];

afterEach(() => {
  cleanup();
});

describe('Horizon-46 Wave 3: Enterprise AI Golden-Benchmark Evaluation Regression Release Gate (AiEvalRegressionGateCard) & ai-components.css BEM Retirement', () => {
  it('enforces <= 800 lines, zero <style>, zero raw Tailwind palette classes, zero #hex/rgb(), pure-Tailwind flow primitives, and barrel export parity', () => {
    expect(BarrelAiEvalRegressionGateCard).toBe(AiEvalRegressionGateCard);

    for (const rel of [
      'components/AiEvalRegressionGateCard.svelte',
      'components/node/Node.svelte',
      'components/panel/Panel.svelte',
      'components/toolbar/Toolbar.svelte',
      'components/edge/Animated.svelte',
      'components/edge/Temporary.svelte',
      'horizon-governance-exports.ts',
    ]) {
      const src = readFileSync(resolve(SRC_DIR, rel), 'utf8');
      expect(src.split('\n').length, `${rel} <= 800L`).toBeLessThanOrEqual(800);
      if (rel.endsWith('.svelte')) {
        expect(src, `${rel} zero <style>`).not.toContain('<style');
      }
      expect(src, `${rel} zero raw palette`).not.toMatch(RAW_PALETTE_RE);
      expect(src, `${rel} zero #hex/rgb()`).not.toMatch(HEX_OR_RGB_RE);
    }

    expect(
      computeAiEvalRegressionSummary({
        posture: 'regression-blocked',
        suites: BLOCKED_SUITES,
      }),
    ).toEqual({
      posture: 'regression-blocked',
      totalSuites: 3,
      passedCount: 1,
      regressedCount: 2,
      blockingRegressionCount: 1,
      weightedBaselinePercent: 97.6,
      weightedCandidatePercent: 96.5,
      worstDropBps: 450,
      totalSamples: 400,
      promotionAllowed: false,
    });

    expect(
      computeAiEvalRegressionSummary({
        posture: 'release-approved',
        suites: APPROVED_SUITES,
      }).promotionAllowed,
    ).toBe(true);
  });

  it('renders interactive benchmark filters, promote/block/rerun actions, and zh-CN RTL AIProvider telemetry', async () => {
    const onApprovePromote = vi.fn();
    const onBlockRelease = vi.fn();
    const onRerunFailedSuites = vi.fn();
    const onInspectSuite = vi.fn();

    const view = render(AiEvalRegressionGateCard, {
      props: {
        evalRunId: 'eval-run-2026-46',
        title: 'Pre-Deployment Golden Evaluation Regression Gate',
        baselineModel: 'reasoning-prod-v4',
        candidateModel: 'reasoning-rc-v5',
        posture: 'regression-blocked',
        suites: BLOCKED_SUITES,
        onApprovePromote,
        onBlockRelease,
        onRerunFailedSuites,
        onInspectSuite,
      },
    });

    expect(view.getByTestId('ai-eval-passed-count').textContent).toContain('1/3');
    expect(view.getByTestId('ai-eval-blocking-count').textContent).toContain('1');
    expect(view.getByTestId('ai-eval-weighted-candidate-pct').textContent).toContain('96.5%');

    await fireEvent.click(view.getByTestId('ai-eval-filter-blocking'));
    expect(view.queryByTestId('ai-eval-suite-suite-safety')).toBeTruthy();
    expect(view.queryByTestId('ai-eval-suite-suite-groundedness')).toBeNull();

    await fireEvent.click(view.getByTestId('ai-eval-filter-regressed'));
    expect(view.queryByTestId('ai-eval-suite-suite-tool-select')).toBeTruthy();
    expect(view.queryByTestId('ai-eval-suite-suite-safety')).toBeTruthy();

    await fireEvent.click(view.getByTestId('ai-eval-suite-suite-tool-select'));
    expect(onInspectSuite).toHaveBeenCalledWith('suite-tool-select', 'eval-run-2026-46');

    await fireEvent.click(view.getByTestId('ai-eval-rerun-btn'));
    expect(onRerunFailedSuites).toHaveBeenCalledWith('eval-run-2026-46');

    await fireEvent.click(view.getByTestId('ai-eval-block-btn'));
    expect(onBlockRelease).toHaveBeenCalledWith('eval-run-2026-46');

    await fireEvent.click(view.getByTestId('ai-eval-promote-btn'));
    expect(onApprovePromote).toHaveBeenCalledWith('eval-run-2026-46');
    view.unmount();

    const onFeedback = vi.fn();
    const onZhPromote = vi.fn();
    const host = document.createElement('div');
    document.body.appendChild(host);
    const inst = mount(AIProvider, {
      target: host,
      props: {
        locale: 'zh-CN',
        dir: 'rtl',
        telemetry: { onFeedback },
        children: createRawSnippet(() => ({
          render: () => '<div id="eval-gate-inner"></div>',
          setup: (el) => {
            const card = mount(AiEvalRegressionGateCard, {
              target: el,
              props: {
                evalRunId: 'eval-zh-ok',
                title: '大模型上线前黄金评测基准回归准入门禁',
                posture: 'release-approved',
                suites: APPROVED_SUITES,
                onApprovePromote: onZhPromote,
              },
            });
            return () => {
              void unmount(card);
            };
          },
        })),
      },
    });

    expect(host.textContent).toContain('评测准予发布');
    expect(
      host.querySelector('[data-testid="ai-eval-regression-gate-card"]')?.getAttribute('dir'),
    ).toBe('rtl');
    const promoteBtn = host.querySelector(
      '[data-testid="ai-eval-promote-btn"]',
    ) as HTMLButtonElement;
    await fireEvent.click(promoteBtn);
    expect(onZhPromote).toHaveBeenCalledWith('eval-zh-ok');
    expect(onFeedback).toHaveBeenCalledWith(
      expect.objectContaining({
        component: 'AiEvalRegressionGateCard',
        value: 'eval_approve_promote',
        targetId: 'eval-zh-ok',
      }),
    );
    await unmount(inst);
    host.remove();
  });
});
