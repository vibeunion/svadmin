import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ProForm from './pro-form/ProForm.svelte';
import ProFormQdrantHnswQuantizationPayloadIndexPolicy from './pro-form/ProFormQdrantHnswQuantizationPayloadIndexPolicy.svelte';
import ProFormRedpandaTieredStorageRackAwarenessPolicy from './pro-form/ProFormRedpandaTieredStorageRackAwarenessPolicy.svelte';
import ProFormTailscaleAclSshSessionRecordingPolicy from './pro-form/ProFormTailscaleAclSshSessionRecordingPolicy.svelte';
import QdrantHnswQuantizationPayloadIndexPolicyInput, {
  inspectQdrantHnswQuantizationPayloadIndexPolicySpec,
} from './QdrantHnswQuantizationPayloadIndexPolicyInput.svelte';
import RedpandaTieredStorageRackAwarenessPolicyInput, {
  inspectRedpandaTieredStorageRackAwarenessPolicySpec,
} from './RedpandaTieredStorageRackAwarenessPolicyInput.svelte';
import TailscaleAclSshSessionRecordingPolicyInput, {
  inspectTailscaleAclSshSessionRecordingPolicySpec,
} from './TailscaleAclSshSessionRecordingPolicyInput.svelte';

const HERE = dirname(fileURLToPath(import.meta.url));
const ANATOMY_DIR = resolve(HERE, '../styles/anatomy');

afterEach(() => {
  cleanup();
});

describe('Horizon-76 All-7 sub-10KB anatomy CSS retirement & Qdrant / Redpanda / Tailscale ProForm parity', () => {
  it('keeps all 7 modular anatomy stylesheets below 10,000 B total (<10 KB) with zero retired custom selectors or raw overlay keyframes', () => {
    const expectedMax: Record<string, number> = {
      'actions-and-badges.css': 400,
      'activity-and-auth.css': 1710,
      'content-and-metrics.css': 2050,
      'inputs-and-dialogs.css': 1480,
      'pickers-and-navigation.css': 580,
      'selection-and-menus.css': 1140,
      'shell-and-panels.css': 2580,
    };
    let totalBytes = 0;
    for (const [name, cap] of Object.entries(expectedMax)) {
      const content = readFileSync(resolve(ANATOMY_DIR, name), 'utf8');
      const byteLen = Buffer.byteLength(content, 'utf8');
      expect(byteLen).toBeLessThanOrEqual(cap);
      totalBytes += byteLen;
    }
    expect(totalBytes).toBeLessThan(10000);
    expect(totalBytes).toBeLessThanOrEqual(9860);

    const selCss = readFileSync(resolve(ANATOMY_DIR, 'selection-and-menus.css'), 'utf8');
    expect(selCss).not.toContain('@starting-style');
    expect(selCss).not.toContain('--svadmin-shadow-popup');

    const shellCss = readFileSync(resolve(ANATOMY_DIR, 'shell-and-panels.css'), 'utf8');
    expect(shellCss).not.toContain('[data-svadmin-float-button]');
    expect(shellCss).not.toContain('@media (forced-colors: active)');
    expect(shellCss).not.toContain('@keyframes svadmin-overlay-enter');
    expect(shellCss).not.toContain('@keyframes svadmin-dialog-enter');

    const inputsCss = readFileSync(resolve(ANATOMY_DIR, 'inputs-and-dialogs.css'), 'utf8');
    expect(inputsCss).not.toContain('form-item-error-popover');
  });

  it('validates Qdrant, Redpanda, and Tailscale policy specs with prototype-pollution protection and zero <style> blocks', async () => {
    for (const rel of [
      './QdrantHnswQuantizationPayloadIndexPolicyInput.svelte',
      './RedpandaTieredStorageRackAwarenessPolicyInput.svelte',
      './TailscaleAclSshSessionRecordingPolicyInput.svelte',
      './pro-form/ProFormQdrantHnswQuantizationPayloadIndexPolicy.svelte',
      './pro-form/ProFormRedpandaTieredStorageRackAwarenessPolicy.svelte',
      './pro-form/ProFormTailscaleAclSshSessionRecordingPolicy.svelte',
    ]) {
      const src = readFileSync(resolve(HERE, rel), 'utf8');
      expect(src).not.toContain('<style');
    }

    expect(
      inspectQdrantHnswQuantizationPayloadIndexPolicySpec(
        'collectionName=rag_chunks_prod; quantizationMode=scalar_int8; hnswM=16; efConstruct=128; onDiskVectors=true; payloadTenantIndexField=tenant_id; enforceStrictModeMaxSearchLimit=true',
      ).posture,
    ).toBe('hnsw-quantized-tenant-payload-indexed-hardened');
    expect(
      inspectQdrantHnswQuantizationPayloadIndexPolicySpec(
        'collectionName=__proto__; quantizationMode=scalar_int8; hnswM=16; efConstruct=128; onDiskVectors=true; payloadTenantIndexField=tenant_id; enforceStrictModeMaxSearchLimit=true',
      ).valid,
    ).toBe(false);

    expect(
      inspectRedpandaTieredStorageRackAwarenessPolicySpec(
        'topicClusterProfile=rp-payments-ledger-prod; cloudStorageMode=read_write; replicationFactor=3; localCacheMaxPercent=70; uploadLagAlertSec=60; enforceRackAwareness=true; writeCachingMode=false',
      ).posture,
    ).toBe('tiered-storage-rack-quorum-fsync-hardened');
    expect(
      inspectRedpandaTieredStorageRackAwarenessPolicySpec(
        'topicClusterProfile=rp-single-az; cloudStorageMode=local_only; replicationFactor=3; localCacheMaxPercent=92; uploadLagAlertSec=120; enforceRackAwareness=false; writeCachingMode=relaxed',
      ).posture,
    ).toBe('rack-blind-or-relaxed-fsync-data-loss-risk');

    expect(
      inspectTailscaleAclSshSessionRecordingPolicySpec(
        'tailnetRuleName=prod-sre-bastion-ssh; sshAction=check; checkPeriodMinutes=120; recorderFailureMode=fail_closed; requireDevicePostureTag=true; allowRootPrincipal=false',
      ).posture,
    ).toBe('tailscale-ssh-check-failclosed-recorder-hardened');
    expect(
      inspectTailscaleAclSshSessionRecordingPolicySpec(
        'tailnetRuleName=legacy-ssh; sshAction=accept; checkPeriodMinutes=720; recorderFailureMode=fail_open; requireDevicePostureTag=false; allowRootPrincipal=true',
      ).posture,
    ).toBe('failopen-unrecorded-or-unverified-root-ssh-risk');

    const onQdrantChange = vi.fn();
    render(QdrantHnswQuantizationPayloadIndexPolicyInput, { onchange: onQdrantChange });
    const qInput = screen.getByTestId('svadmin-qdrant-hnsw-quantization-input-field');
    await fireEvent.input(qInput, {
      target: {
        value:
          'collectionName=rag_unsafe; quantizationMode=none; hnswM=64; efConstruct=512; onDiskVectors=false; payloadTenantIndexField=tenant_id; enforceStrictModeMaxSearchLimit=false',
      },
    });
    expect(onQdrantChange).toHaveBeenCalledOnce();
    expect(screen.getByTestId('svadmin-qdrant-hnsw-quantization-posture-badge').textContent).toContain(
      'OOM / UNBOUNDED SEARCH RISK',
    );

    render(RedpandaTieredStorageRackAwarenessPolicyInput);
    expect(screen.getByTestId('svadmin-redpanda-tiered-storage-posture-badge').textContent).toContain(
      'REDPANDA TIERED HARDENED',
    );

    render(TailscaleAclSshSessionRecordingPolicyInput);
    expect(screen.getByTestId('svadmin-tailscale-acl-ssh-posture-badge').textContent).toContain(
      'TAILSCALE SSH HARDENED',
    );
  });

  it('mounts ProFormQdrantHnswQuantizationPayloadIndexPolicy, ProFormRedpandaTieredStorageRackAwarenessPolicy, and ProFormTailscaleAclSshSessionRecordingPolicy cleanly', () => {
    expect(ProForm).toBeTruthy();
    render(ProFormQdrantHnswQuantizationPayloadIndexPolicy, {
      name: 'qdrantPolicy',
      label: 'Qdrant HNSW Policy',
      disallowUnboundedRamOrSearchOomRisk: true,
    });
    render(ProFormRedpandaTieredStorageRackAwarenessPolicy, {
      name: 'redpandaPolicy',
      label: 'Redpanda Tiered Storage Policy',
      disallowRackBlindOrRelaxedFsyncRisk: true,
    });
    render(ProFormTailscaleAclSshSessionRecordingPolicy, {
      name: 'tailscalePolicy',
      label: 'Tailscale SSH Policy',
      disallowFailOpenRecorderOrUnverifiedRootRisk: true,
    });
    expect(screen.getByText('Qdrant HNSW Policy')).toBeTruthy();
    expect(screen.getByText('Redpanda Tiered Storage Policy')).toBeTruthy();
    expect(screen.getByText('Tailscale SSH Policy')).toBeTruthy();
  });
});
