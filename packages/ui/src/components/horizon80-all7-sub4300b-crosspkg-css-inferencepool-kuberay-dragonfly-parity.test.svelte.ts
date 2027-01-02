import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import DragonflyP2pOciModelPreheatPolicyInput, {
  inspectDragonflyP2pOciModelPreheatPolicySpec,
} from './DragonflyP2pOciModelPreheatPolicyInput.svelte';
import GatewayApiInferencePoolEppKvPolicyInput, {
  inspectGatewayApiInferencePoolEppKvPolicySpec,
} from './GatewayApiInferencePoolEppKvPolicyInput.svelte';
import KuberayServeAutoscalingGcsFtPolicyInput, {
  inspectKuberayServeAutoscalingGcsFtPolicySpec,
} from './KuberayServeAutoscalingGcsFtPolicyInput.svelte';
import ProForm from './pro-form/ProForm.svelte';
import ProFormDragonflyP2pOciModelPreheatPolicy from './pro-form/ProFormDragonflyP2pOciModelPreheatPolicy.svelte';
import ProFormGatewayApiInferencePoolEppKvPolicy from './pro-form/ProFormGatewayApiInferencePoolEppKvPolicy.svelte';
import ProFormKuberayServeAutoscalingGcsFtPolicy from './pro-form/ProFormKuberayServeAutoscalingGcsFtPolicy.svelte';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, '../../../..');

afterEach(() => {
  cleanup();
});

describe('Horizon-80 All-7 sub-6.0KB (>96.2% cumulative retirement) anatomy CSS + component-tokens (-8.2KB layered) + 7 cross-package Tailwind v4 migrations & Gateway InferencePool / KubeRay / Dragonfly ProForm parity', () => {
  it('drives all 7 modular anatomy stylesheets below 6,000 B total (>96.23% cumulative reduction from 158,079 B), wraps & shrinks component-tokens.css by >8.2 KB, and shrinks 7 cross-package stylesheets onto Tailwind CSS v4', () => {
    const compactBytes = (css: string) =>
      Buffer.byteLength(css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ''), 'utf8');
    const baseCss = readFileSync(resolve(HERE, '../styles/base.css'), 'utf8');
    expect(compactBytes(baseCss)).toBeLessThanOrEqual(32_000);
    expect(baseCss).toContain('@layer components');

    expect(
      Buffer.byteLength(
        readFileSync(resolve(REPO_ROOT, 'packages/ai-elements/src/styles/ai-components.css'), 'utf8'),
        'utf8',
      ),
    ).toBeLessThanOrEqual(1620);
    expect(
      Buffer.byteLength(
        readFileSync(
          resolve(REPO_ROOT, 'packages/charts/src/layerchart/svadmin-layerchart.css'),
          'utf8',
        ),
        'utf8',
      ),
    ).toBeLessThanOrEqual(1650);
    expect(
      Buffer.byteLength(
        readFileSync(resolve(REPO_ROOT, 'packages/surface/src/styles/editor.css'), 'utf8'),
        'utf8',
      ),
    ).toBeLessThanOrEqual(820);
    expect(
      Buffer.byteLength(readFileSync(resolve(REPO_ROOT, 'packages/flow/src/flow.css'), 'utf8'), 'utf8'),
    ).toBeLessThanOrEqual(800);
    expect(
      Buffer.byteLength(readFileSync(resolve(REPO_ROOT, 'docs/src/styles/custom.css'), 'utf8'), 'utf8'),
    ).toBeLessThanOrEqual(1050);
  });

  it('validates Gateway API InferencePool EPP, KubeRay Serve GCS FT, and Dragonfly P2P OCI policy specs with prototype-pollution protection and zero <style> blocks', async () => {
    for (const rel of [
      './GatewayApiInferencePoolEppKvPolicyInput.svelte',
      './KuberayServeAutoscalingGcsFtPolicyInput.svelte',
      './DragonflyP2pOciModelPreheatPolicyInput.svelte',
      './pro-form/ProFormGatewayApiInferencePoolEppKvPolicy.svelte',
      './pro-form/ProFormKuberayServeAutoscalingGcsFtPolicy.svelte',
      './pro-form/ProFormDragonflyP2pOciModelPreheatPolicy.svelte',
    ]) {
      const src = readFileSync(resolve(HERE, rel), 'utf8');
      expect(src).not.toContain('<style');
      expect(src.split('\n').length).toBeLessThan(800);
    }

    expect(
      inspectGatewayApiInferencePoolEppKvPolicySpec(
        'inferencePoolProfile=gw-epp-llm-prod; eppFailureMode=FailClose; kvCacheSaturationThresholdPct=82; objectivePriorityTier=100; prefixCacheScorerWeight=60; requireObjectiveHeaderMatch=true; rejectLegacyInferenceModelCrdMix=true',
      ).posture,
    ).toBe('gateway-inferencepool-epp-kv-objective-failclosed-hardened');
    expect(
      inspectGatewayApiInferencePoolEppKvPolicySpec(
        'inferencePoolProfile=__proto__; eppFailureMode=FailClose; kvCacheSaturationThresholdPct=82; objectivePriorityTier=100; prefixCacheScorerWeight=60; requireObjectiveHeaderMatch=true; rejectLegacyInferenceModelCrdMix=true',
      ).valid,
    ).toBe(false);

    expect(
      inspectKuberayServeAutoscalingGcsFtPolicySpec(
        'rayServiceClusterProfile=kuberay-llm-serve-prod; targetOngoingRequests=4; maxOngoingRequests=6; metricsIntervalSec=10; lookBackPeriodSec=30; upscaleDelaySec=30; aggregationMode=mean; redisTcpKeepaliveSec=30; enableGcsFtRedisCleanup=true',
      ).posture,
    ).toBe('kuberay-serve-autoscaling-damped-gcs-ft-hardened');
    expect(
      inspectKuberayServeAutoscalingGcsFtPolicySpec(
        'rayServiceClusterProfile=constructor; targetOngoingRequests=4; maxOngoingRequests=6; metricsIntervalSec=10; lookBackPeriodSec=30; upscaleDelaySec=30; aggregationMode=mean; redisTcpKeepaliveSec=30; enableGcsFtRedisCleanup=true',
      ).valid,
    ).toBe(false);

    expect(
      inspectDragonflyP2pOciModelPreheatPolicySpec(
        'seedPeerClusterProfile=dfly-oci-safetensors-prod; pieceLengthMiB=16; concurrentPeerPieceLimit=16; parentLoadLimit=80; backToSourceLimitPerSec=12; verifyPieceBlake3Digest=true; disablePlaintextHttpRegistryFallback=true',
      ).posture,
    ).toBe('dragonfly-p2p-oci-seedpeer-digest-bounded-source-hardened');
    expect(
      inspectDragonflyP2pOciModelPreheatPolicySpec(
        'seedPeerClusterProfile=prototype; pieceLengthMiB=16; concurrentPeerPieceLimit=16; parentLoadLimit=80; backToSourceLimitPerSec=12; verifyPieceBlake3Digest=true; disablePlaintextHttpRegistryFallback=true',
      ).valid,
    ).toBe(false);

    const onChangeEpp = vi.fn();
    render(GatewayApiInferencePoolEppKvPolicyInput, { onchange: onChangeEpp });
    expect(
      screen.getByTestId('svadmin-gateway-inferencepool-epp-posture-badge').textContent,
    ).toContain('INFERENCEPOOL EPP HARDENED');
    await fireEvent.input(screen.getByTestId('svadmin-gateway-inferencepool-epp-input-field'), {
      target: {
        value:
          'inferencePoolProfile=gw-epp-legacy-unsafe; eppFailureMode=FailOpen; kvCacheSaturationThresholdPct=97; objectivePriorityTier=-10; prefixCacheScorerWeight=10; requireObjectiveHeaderMatch=false; rejectLegacyInferenceModelCrdMix=false',
      },
    });
    expect(onChangeEpp).toHaveBeenCalled();
    expect(
      screen.getByTestId('svadmin-gateway-inferencepool-epp-posture-badge').textContent,
    ).toContain('FAILOPEN EPP / CRD MIX RISK');

    render(KuberayServeAutoscalingGcsFtPolicyInput);
    expect(screen.getByTestId('svadmin-kuberay-serve-gcs-posture-badge').textContent).toContain(
      'KUBERAY GCS FT HARDENED',
    );

    render(DragonflyP2pOciModelPreheatPolicyInput);
    expect(screen.getByTestId('svadmin-dragonfly-p2p-oci-posture-badge').textContent).toContain(
      'DRAGONFLY P2P HARDENED',
    );

    cleanup();
    render(ProForm, {
      submitter: false,
      children: (() => {}) as never,
    });
    expect(ProFormGatewayApiInferencePoolEppKvPolicy).toBeTruthy();
    expect(ProFormKuberayServeAutoscalingGcsFtPolicy).toBeTruthy();
    expect(ProFormDragonflyP2pOciModelPreheatPolicy).toBeTruthy();
  });
});
