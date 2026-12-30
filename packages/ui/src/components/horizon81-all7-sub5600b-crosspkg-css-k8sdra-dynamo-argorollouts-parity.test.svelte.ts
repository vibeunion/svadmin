import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ArgoRolloutsCanaryAnalysisGatePolicyInput, {
  inspectArgoRolloutsCanaryAnalysisGatePolicySpec,
} from './ArgoRolloutsCanaryAnalysisGatePolicyInput.svelte';
import K8sDraDeviceClassGpuPartitionPolicyInput, {
  inspectK8sDraDeviceClassGpuPartitionPolicySpec,
} from './K8sDraDeviceClassGpuPartitionPolicyInput.svelte';
import NvidiaDynamoDisaggregatedKvRouterPolicyInput, {
  inspectNvidiaDynamoDisaggregatedKvRouterPolicySpec,
} from './NvidiaDynamoDisaggregatedKvRouterPolicyInput.svelte';
import ProForm from './pro-form/ProForm.svelte';
import ProFormArgoRolloutsCanaryAnalysisGatePolicy from './pro-form/ProFormArgoRolloutsCanaryAnalysisGatePolicy.svelte';
import ProFormK8sDraDeviceClassGpuPartitionPolicy from './pro-form/ProFormK8sDraDeviceClassGpuPartitionPolicy.svelte';
import ProFormNvidiaDynamoDisaggregatedKvRouterPolicy from './pro-form/ProFormNvidiaDynamoDisaggregatedKvRouterPolicy.svelte';

const HERE = dirname(fileURLToPath(import.meta.url));
const ANATOMY_DIR = resolve(HERE, '../styles/anatomy');
const REPO_ROOT = resolve(HERE, '../../../..');

afterEach(() => {
  cleanup();
});

describe('Horizon-81 All-7 sub-5.6KB (>96.48% cumulative retirement) anatomy CSS + component-tokens (-6.2KB to <22.5KB) + 8 cross-package Tailwind v4 migrations & K8s DRA / NVIDIA Dynamo / Argo Rollouts ProForm parity', () => {
  it('drives all 7 modular anatomy stylesheets below 5,600 B total (>96.48% cumulative reduction from 158,079 B), shrinks component-tokens.css below 22,500 B, and shrinks 8 cross-package stylesheets onto Tailwind CSS v4', () => {
    const expectedMax: Record<string, number> = {
      'actions-and-badges.css': 358,
      'activity-and-auth.css': 510,
      'content-and-metrics.css': 1460,
      'inputs-and-dialogs.css': 1272,
      'pickers-and-navigation.css': 472,
      'selection-and-menus.css': 576,
      'shell-and-panels.css': 930,
    };
    let totalBytes = 0;
    for (const [name, cap] of Object.entries(expectedMax)) {
      const content = readFileSync(resolve(ANATOMY_DIR, name), 'utf8');
      const byteLen = Buffer.byteLength(content, 'utf8');
      expect(byteLen, name).toBeLessThanOrEqual(cap);
      totalBytes += byteLen;
    }
    expect(totalBytes).toBeLessThan(5600);
    expect(1 - totalBytes / 158079).toBeGreaterThan(0.9648);

    const componentTokensCss = readFileSync(resolve(HERE, '../styles/component-tokens.css'), 'utf8');
    expect(componentTokensCss.startsWith('@layer components')).toBe(true);
    expect(Buffer.byteLength(componentTokensCss, 'utf8')).toBeLessThanOrEqual(22500);
    expect(componentTokensCss).not.toContain('svadmin-wave-pulse');

    const aliasesCss = readFileSync(resolve(HERE, '../styles/aliases.css'), 'utf8');
    expect(Buffer.byteLength(aliasesCss, 'utf8')).toBeLessThanOrEqual(4300);

    expect(
      Buffer.byteLength(
        readFileSync(resolve(REPO_ROOT, 'packages/ai-elements/src/styles/ai-components.css'), 'utf8'),
        'utf8',
      ),
    ).toBeLessThanOrEqual(1230);
    expect(
      Buffer.byteLength(
        readFileSync(
          resolve(REPO_ROOT, 'packages/charts/src/layerchart/svadmin-layerchart.css'),
          'utf8',
        ),
        'utf8',
      ),
    ).toBeLessThanOrEqual(900);
    expect(
      Buffer.byteLength(
        readFileSync(resolve(REPO_ROOT, 'packages/surface/src/styles/editor.css'), 'utf8'),
        'utf8',
      ),
    ).toBeLessThanOrEqual(400);
    expect(
      Buffer.byteLength(
        readFileSync(resolve(REPO_ROOT, 'packages/surface/src/styles.css'), 'utf8'),
        'utf8',
      ),
    ).toBeLessThanOrEqual(810);
    expect(
      Buffer.byteLength(
        readFileSync(resolve(REPO_ROOT, 'packages/surface/src/styles/layered.css'), 'utf8'),
        'utf8',
      ),
    ).toBeLessThanOrEqual(830);
    expect(
      Buffer.byteLength(readFileSync(resolve(REPO_ROOT, 'packages/flow/src/flow.css'), 'utf8'), 'utf8'),
    ).toBeLessThanOrEqual(260);
    expect(
      Buffer.byteLength(
        readFileSync(resolve(REPO_ROOT, 'packages/editor/src/styles/editor.css'), 'utf8'),
        'utf8',
      ),
    ).toBeLessThanOrEqual(290);
    expect(
      Buffer.byteLength(readFileSync(resolve(REPO_ROOT, 'docs/src/styles/custom.css'), 'utf8'), 'utf8'),
    ).toBeLessThanOrEqual(830);
  });

  it('validates Kubernetes DRA DeviceClass, NVIDIA Dynamo KV Router, and Argo Rollouts Canary Analysis policy specs with prototype-pollution protection and zero <style> blocks', async () => {
    for (const rel of [
      './K8sDraDeviceClassGpuPartitionPolicyInput.svelte',
      './NvidiaDynamoDisaggregatedKvRouterPolicyInput.svelte',
      './ArgoRolloutsCanaryAnalysisGatePolicyInput.svelte',
      './pro-form/ProFormK8sDraDeviceClassGpuPartitionPolicy.svelte',
      './pro-form/ProFormNvidiaDynamoDisaggregatedKvRouterPolicy.svelte',
      './pro-form/ProFormArgoRolloutsCanaryAnalysisGatePolicy.svelte',
    ]) {
      const src = readFileSync(resolve(HERE, rel), 'utf8');
      expect(src).not.toContain('<style');
      expect(src.split('\n').length).toBeLessThan(800);
    }

    expect(
      inspectK8sDraDeviceClassGpuPartitionPolicySpec(
        'deviceClassProfile=gpu-nvidia-h200-dra-prod; allocationMode=ExactCount; sharingStrategy=None; mpsActiveThreadPct=100; bindingTimeoutSec=60; adminAccess=false; disableLegacyDevicePluginCoexistence=true',
      ).posture,
    ).toBe('k8s-dra-deviceclass-exactcount-isolated-hardened');
    expect(
      inspectK8sDraDeviceClassGpuPartitionPolicySpec(
        'deviceClassProfile=__proto__; allocationMode=ExactCount; sharingStrategy=None; mpsActiveThreadPct=100; bindingTimeoutSec=60; adminAccess=false; disableLegacyDevicePluginCoexistence=true',
      ).valid,
    ).toBe(false);
    expect(
      inspectK8sDraDeviceClassGpuPartitionPolicySpec(
        'deviceClassProfile=gpu-nvidia-legacy-unsafe; allocationMode=All; sharingStrategy=TimeSlicing; mpsActiveThreadPct=100; bindingTimeoutSec=600; adminAccess=true; disableLegacyDevicePluginCoexistence=false',
      ).posture,
    ).toBe('legacy-deviceplugin-conflict-adminaccess-or-all-mode-starvation-risk');

    expect(
      inspectNvidiaDynamoDisaggregatedKvRouterPolicySpec(
        'routerProfile=dynamo-pd-deepseek-v3-prod; nixlTransportBackend=ucx_rdma; kvOverlapScoreCredit=1.0; routerQueueThreshold=16; kvTransferTimeoutMs=30000; predictedTtlSec=5; disableAssumeKvReuseOnDecode=true',
      ).posture,
    ).toBe('dynamo-nixl-rdma-kv-router-no-decode-reuse-hardened');
    expect(
      inspectNvidiaDynamoDisaggregatedKvRouterPolicySpec(
        'routerProfile=dynamo-pd-fallback-unsafe; nixlTransportBackend=tcp_fallback; kvOverlapScoreCredit=0.0; routerQueueThreshold=60; kvTransferTimeoutMs=110000; predictedTtlSec=0; disableAssumeKvReuseOnDecode=false',
      ).posture,
    ).toBe('tcp-fallback-or-decode-kv-reuse-undercount-risk');

    expect(
      inspectArgoRolloutsCanaryAnalysisGatePolicySpec(
        'rolloutAnalysisProfile=argo-canary-gateway-slo-prod; metricProvider=prometheus; failureLimit=1; inconclusiveLimit=2; consecutiveSuccessLimit=3; sharedSecretMode=LabelFilter; guardNanInfEmptyResult=true',
      ).posture,
    ).toBe('argo-rollouts-canary-label-secret-nan-guarded-hardened');
    expect(
      inspectArgoRolloutsCanaryAnalysisGatePolicySpec(
        'rolloutAnalysisProfile=argo-canary-shared-unsafe; metricProvider=web; failureLimit=-1; inconclusiveLimit=0; consecutiveSuccessLimit=0; sharedSecretMode=AllSecrets; guardNanInfEmptyResult=false',
      ).posture,
    ).toBe('allsecrets-exfiltration-unguarded-nan-or-disabled-rollback-risk');

    const onDra = vi.fn();
    render(K8sDraDeviceClassGpuPartitionPolicyInput, { onchange: onDra });
    await fireEvent.input(screen.getByTestId('svadmin-k8s-dra-deviceclass-input-field'), {
      target: {
        value:
          'deviceClassProfile=gpu-nvidia-l40s-mps-stage; allocationMode=ExactCount; sharingStrategy=MPS; mpsActiveThreadPct=50; bindingTimeoutSec=300; adminAccess=false; disableLegacyDevicePluginCoexistence=true',
      },
    });
    expect(onDra).toHaveBeenCalledTimes(1);

    render(NvidiaDynamoDisaggregatedKvRouterPolicyInput, {});
    expect(
      screen.getByTestId('svadmin-nvidia-dynamo-kv-router-posture-badge').textContent,
    ).toContain('DYNAMO NIXL HARDENED');

    render(ArgoRolloutsCanaryAnalysisGatePolicyInput, {});
    expect(
      screen.getByTestId('svadmin-argo-rollouts-analysis-posture-badge').textContent,
    ).toContain('ARGO CANARY HARDENED');
  });

  it('mounts ProFormK8sDraDeviceClassGpuPartitionPolicy, ProFormNvidiaDynamoDisaggregatedKvRouterPolicy, and ProFormArgoRolloutsCanaryAnalysisGatePolicy cleanly', () => {
    render(ProForm, {
      submitter: false,
      initialValues: {
        draPolicy:
          'deviceClassProfile=gpu-nvidia-h200-dra-prod; allocationMode=ExactCount; sharingStrategy=None; mpsActiveThreadPct=100; bindingTimeoutSec=60; adminAccess=false; disableLegacyDevicePluginCoexistence=true',
      },
    });
    render(ProFormK8sDraDeviceClassGpuPartitionPolicy, {
      name: 'draPolicy',
      label: 'Kubernetes DRA DeviceClass Policy',
      disallowLegacyDevicePluginConflictOrAdminAccessRisk: true,
    });
    render(ProFormNvidiaDynamoDisaggregatedKvRouterPolicy, {
      name: 'dynamoPolicy',
      label: 'NVIDIA Dynamo Disaggregated KV Router Policy',
      disallowTcpFallbackOrDecodeKvReuseUndercountRisk: true,
    });
    render(ProFormArgoRolloutsCanaryAnalysisGatePolicy, {
      name: 'argoPolicy',
      label: 'Argo Rollouts Canary Analysis Gate Policy',
      disallowAllSecretsExfiltrationOrUnguardedNanRisk: true,
    });
    expect(screen.getByText('Kubernetes DRA DeviceClass Policy')).toBeTruthy();
    expect(screen.getByText('NVIDIA Dynamo Disaggregated KV Router Policy')).toBeTruthy();
    expect(screen.getByText('Argo Rollouts Canary Analysis Gate Policy')).toBeTruthy();
  });
});
