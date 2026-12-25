import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRawSnippet, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import AIProvider from './components/AIProvider.svelte';
import FineTuningJobCard, {
  computeFineTuningJobSummary,
  type FineTuningCheckpointEntry,
} from './components/FineTuningJobCard.svelte';

const SRC_DIR = dirname(fileURLToPath(import.meta.url));
const RAW_PALETTE_RE =
  /\b(?:bg|text|border|ring|fill|stroke)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)\b/u;
const HEX_OR_RGB_RE = /#[0-9a-fA-F]{3,8}\b|rgba?\s*\(/u;

const SAMPLE_CHECKPOINTS: readonly FineTuningCheckpointEntry[] = [
  {
    id: 'ckpt-200',
    stepLabel: 'step-200',
    epoch: 1,
    trainLoss: 0.82,
    valLoss: 0.84,
    evalAccuracyPercent: 84.5,
  },
  {
    id: 'ckpt-400',
    stepLabel: 'step-400',
    epoch: 2,
    trainLoss: 0.54,
    valLoss: 0.56,
    evalAccuracyPercent: 91.2,
    isBest: true,
  },
  {
    id: 'ckpt-600',
    stepLabel: 'step-600',
    epoch: 3,
    trainLoss: 0.31,
    valLoss: 0.69,
    evalAccuracyPercent: 88.0,
    flaggedOverfit: true,
  },
];

afterEach(() => {
  cleanup();
});

describe('Horizon-40 Wave 3: Zero-<style> Pure-Tailwind FineTuningJobCard', () => {
  it('enforces zero-<style>, zero raw palette, zero hex/rgb, and <= 800L on FineTuningJobCard.svelte', () => {
    const src = readFileSync(resolve(SRC_DIR, 'components/FineTuningJobCard.svelte'), 'utf8');
    expect(src.split('\n').length).toBeLessThanOrEqual(800);
    expect(src).not.toContain('<style');
    expect(src).not.toMatch(RAW_PALETTE_RE);
    expect(src).not.toMatch(HEX_OR_RGB_RE);
  });

  it('computes deterministic epoch progress, overfitting generalization gap, gradient spike alerts, and best checkpoint ID', () => {
    const summary = computeFineTuningJobSummary({
      status: 'training',
      currentEpoch: 3,
      totalEpochs: 4,
      trainLoss: 0.31,
      valLoss: 0.69,
      gradNorm: 5.8,
      checkpoints: SAMPLE_CHECKPOINTS,
    });
    expect(summary).toEqual({
      status: 'training',
      epochProgressPercent: 75,
      generalizationGap: 0.38,
      overfitWarning: true,
      gradSpikeWarning: true,
      totalCheckpoints: 3,
      bestCheckpointId: 'ckpt-400',
      minValLoss: 0.56,
      flaggedCheckpointCount: 1,
    });
  });

  it('renders interactive checkpoint filters, early-stop/deploy actions, and zh-CN AIProvider telemetry', async () => {
    const onDeployAdapter = vi.fn();
    const onStopTraining = vi.fn();
    const onExportCheckpoint = vi.fn();
    const onInspectCheckpoint = vi.fn();

    const view = render(FineTuningJobCard, {
      props: {
        jobId: 'ft-qwen3-ops',
        title: 'Qwen3-32B SQL & Runbook LoRA SFT',
        baseModel: 'qwen3-32b-instruct',
        method: 'qlora-4bit',
        adapterRank: 64,
        status: 'training',
        currentEpoch: 3,
        totalEpochs: 4,
        trainLoss: 0.31,
        valLoss: 0.69,
        gradNorm: 6.1,
        checkpoints: SAMPLE_CHECKPOINTS,
        onDeployAdapter,
        onStopTraining,
        onExportCheckpoint,
        onInspectCheckpoint,
      },
    });

    expect(view.getByTestId('ai-fine-tuning-overfit-badge')).toBeTruthy();
    expect(view.getByTestId('ai-fine-tuning-grad-badge')).toBeTruthy();

    await fireEvent.click(view.getByTestId('ai-fine-tuning-filter-best'));
    expect(view.queryByTestId('ai-fine-tuning-ckpt-ckpt-400')).toBeTruthy();
    expect(view.queryByTestId('ai-fine-tuning-ckpt-ckpt-600')).toBeNull();

    await fireEvent.click(view.getByTestId('ai-fine-tuning-inspect-ckpt-400'));
    expect(onInspectCheckpoint).toHaveBeenCalledWith('ckpt-400', 'ft-qwen3-ops');

    await fireEvent.click(view.getByTestId('ai-fine-tuning-export-ckpt-400'));
    expect(onExportCheckpoint).toHaveBeenCalledWith('ckpt-400', 'ft-qwen3-ops');

    await fireEvent.click(view.getByTestId('ai-fine-tuning-stop-btn'));
    expect(onStopTraining).toHaveBeenCalledWith('ft-qwen3-ops');

    await fireEvent.click(view.getByTestId('ai-fine-tuning-deploy-btn'));
    expect(onDeployAdapter).toHaveBeenCalledWith('ft-qwen3-ops', 'ckpt-400');
    view.unmount();

    const onFeedback = vi.fn();
    const host = document.createElement('div');
    document.body.appendChild(host);
    const inst = mount(AIProvider, {
      target: host,
      props: {
        locale: 'zh-CN',
        dir: 'rtl',
        telemetry: { onFeedback },
        children: createRawSnippet(() => ({
          render: () => '<div id="ft-inner"></div>',
          setup: (el) => {
            const card = mount(FineTuningJobCard, {
              target: el,
              props: {
                jobId: 'ft-zh-1',
                title: '运维知识蒸馏微调',
                status: 'completed',
                currentEpoch: 4,
                totalEpochs: 4,
                trainLoss: 0.42,
                valLoss: 0.45,
                checkpoints: SAMPLE_CHECKPOINTS,
                onDeployAdapter: () => {},
              },
            });
            return () => {
              void unmount(card);
            };
          },
        })),
      },
    });
    expect(host.textContent).toContain('微调完成');
    expect(host.querySelector('[data-testid="ai-fine-tuning-job-card"]')?.getAttribute('dir')).toBe('rtl');
    const deployBtn = host.querySelector('[data-testid="ai-fine-tuning-deploy-btn"]') as HTMLButtonElement;
    await fireEvent.click(deployBtn);
    expect(onFeedback).toHaveBeenCalledWith(
      expect.objectContaining({
        component: 'FineTuningJobCard',
        value: 'fine_tuning_deploy_adapter',
        targetId: 'ft-zh-1',
      }),
    );
    await unmount(inst);
    host.remove();
  });
});
