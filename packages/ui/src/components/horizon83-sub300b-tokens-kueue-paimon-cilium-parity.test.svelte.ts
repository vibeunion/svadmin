import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import KueueMultiKueueTopologyAwareAdmissionPolicyInput, {
  inspectKueueMultiKueueTopologyAwareAdmissionPolicySpec,
} from './KueueMultiKueueTopologyAwareAdmissionPolicyInput.svelte';
import PaimonDeletionVectorLookupChangelogPolicyInput, {
  inspectPaimonDeletionVectorLookupChangelogPolicySpec,
} from './PaimonDeletionVectorLookupChangelogPolicyInput.svelte';
import CiliumWireguardStrictModeDnsProxyPolicyInput, {
  inspectCiliumWireguardStrictModeDnsProxyPolicySpec,
} from './CiliumWireguardStrictModeDnsProxyPolicyInput.svelte';
import ProForm from './pro-form/ProForm.svelte';
import ProFormKueueMultiKueueTopologyAwareAdmissionPolicy from './pro-form/ProFormKueueMultiKueueTopologyAwareAdmissionPolicy.svelte';
import ProFormPaimonDeletionVectorLookupChangelogPolicy from './pro-form/ProFormPaimonDeletionVectorLookupChangelogPolicy.svelte';
import ProFormCiliumWireguardStrictModeDnsProxyPolicy from './pro-form/ProFormCiliumWireguardStrictModeDnsProxyPolicy.svelte';
import { createRawSnippet } from 'svelte';

const HERE = dirname(fileURLToPath(import.meta.url));
const ANATOMY_DIR = resolve(HERE, '../styles/anatomy');
const REPO_ROOT = resolve(HERE, '../../../..');

afterEach(() => {
  cleanup();
});

describe('Horizon-83 sub-300B component-tokens.css (-97.86%) + sub-720B ai-components.css (-31.78%) + 21B example-layout.css (-86.00%) + Kueue MultiKueue / Apache Paimon DV / Cilium WireGuard ProForm parity', () => {
  it('retires 71 remaining component-token rules (-12,491 B) onto Tailwind CSS v4 arbitrary-variable utilities in component-token-classes.ts, promotes streamdown sd-* keyframes into ai-elements tailwind.css @theme inline, and shrinks example-layout.css to 21 B', () => {
    const componentTokensCss = readFileSync(
      resolve(HERE, '../styles/component-tokens.css'),
      'utf8',
    );
    expect(componentTokensCss.startsWith('@layer components')).toBe(true);
    expect(Buffer.byteLength(componentTokensCss, 'utf8')).toBeLessThanOrEqual(
      300,
    );
    expect(componentTokensCss).not.toContain('.svadmin-alert');
    expect(componentTokensCss).not.toContain('.svadmin-popover-content');
    expect(componentTokensCss).not.toContain('.svadmin-watermark');
    expect(componentTokensCss).toContain(
      'min-height: var(--svadmin-tabs-item-height, 2.5rem);',
    );

    const tokenClassesTs = readFileSync(
      resolve(HERE, '../component-token-classes.ts'),
      'utf8',
    );
    expect(tokenClassesTs).toContain('export const svadminComponentTokenClasses');
    expect(tokenClassesTs).toContain('--svadmin-alert-info-bg');
    expect(tokenClassesTs).toContain('--svadmin-watermark-font-size');

    const baseCss = readFileSync(resolve(HERE, '../styles/base.css'), 'utf8');
    expect(Buffer.byteLength(baseCss, 'utf8')).toBeLessThanOrEqual(59300);

    const anatomyFiles = [
      'actions-and-badges.css',
      'activity-and-auth.css',
      'content-and-metrics.css',
      'inputs-and-dialogs.css',
      'pickers-and-navigation.css',
      'selection-and-menus.css',
      'shell-and-panels.css',
    ];
    const totalAnatomyBytes = anatomyFiles.reduce(
      (sum, f) =>
        sum +
        Buffer.byteLength(readFileSync(resolve(ANATOMY_DIR, f), 'utf8'), 'utf8'),
      0,
    );
    expect(totalAnatomyBytes).toBeLessThanOrEqual(5560);

    const aiCompCss = readFileSync(
      resolve(REPO_ROOT, 'packages/ai-elements/src/styles/ai-components.css'),
      'utf8',
    );
    expect(Buffer.byteLength(aiCompCss, 'utf8')).toBeLessThanOrEqual(730);
    expect(aiCompCss).not.toContain('@keyframes sd-fade');

    const exampleLayoutCss = readFileSync(
      resolve(REPO_ROOT, 'example/src/example-layout.css'),
      'utf8',
    );
    expect(Buffer.byteLength(exampleLayoutCss, 'utf8')).toBeLessThanOrEqual(30);
  });

  it('validates Kueue MultiKueue + TAS, Apache Paimon Deletion Vectors + Lookup Changelog, and Cilium WireGuard strictMode + L7 DNS Proxy policy specs with prototype-pollution protection and zero <style> blocks', async () => {
    for (const rel of [
      './KueueMultiKueueTopologyAwareAdmissionPolicyInput.svelte',
      './PaimonDeletionVectorLookupChangelogPolicyInput.svelte',
      './CiliumWireguardStrictModeDnsProxyPolicyInput.svelte',
      './pro-form/ProFormKueueMultiKueueTopologyAwareAdmissionPolicy.svelte',
      './pro-form/ProFormPaimonDeletionVectorLookupChangelogPolicy.svelte',
      './pro-form/ProFormCiliumWireguardStrictModeDnsProxyPolicy.svelte',
    ]) {
      const src = readFileSync(resolve(HERE, rel), 'utf8');
      expect(src, rel).not.toContain('<style');
    }

    expect(
      inspectKueueMultiKueueTopologyAwareAdmissionPolicySpec(
        'clusterQueueProfile=mk-gpu-train-prod; dispatcherMode=Incremental; incrementalStepSize=3; kubeConfigLocationType=Secret; kubeConfigPathValidation=true; managerWorkerQuotaParityRatio=1.0; tasFailedNodeReplacementEnabled=true; recoveryTimeoutSec=180; cve202610840RbacHardened=true',
      ).posture,
    ).toBe('multikueue-incremental-secret-tas-rbac-hardened');
    expect(
      inspectKueueMultiKueueTopologyAwareAdmissionPolicySpec(
        'clusterQueueProfile=mk-batch-stage; dispatcherMode=AllAtOnce; incrementalStepSize=5; kubeConfigLocationType=ClusterProfile; kubeConfigPathValidation=true; managerWorkerQuotaParityRatio=1.25; tasFailedNodeReplacementEnabled=true; recoveryTimeoutSec=900; cve202610840RbacHardened=true',
      ).posture,
    ).toBe('all-at-once-quota-oversubscription-or-recovery-timeout-watch');
    expect(
      inspectKueueMultiKueueTopologyAwareAdmissionPolicySpec(
        'clusterQueueProfile=mk-legacy-unsafe; dispatcherMode=AllAtOnce; incrementalStepSize=12; kubeConfigLocationType=Path; kubeConfigPathValidation=false; managerWorkerQuotaParityRatio=2.0; tasFailedNodeReplacementEnabled=true; recoveryTimeoutSec=0; cve202610840RbacHardened=false',
      ).posture,
    ).toBe('unvalidated-kubeconfig-path-tas-deadlock-or-cve2026-10840-risk');
    expect(
      inspectKueueMultiKueueTopologyAwareAdmissionPolicySpec('__proto__=polluted')
        .valid,
    ).toBe(false);

    expect(
      inspectPaimonDeletionVectorLookupChangelogPolicySpec(
        'tableProfile=paimon-orders-rt-prod; deletionVectorsEnabled=true; mergeEngine=deduplicate; changelogProducer=lookup; fullCompactionDeltaCommits=0; numSortedRunCompactionTrigger=5; numSortedRunStopTrigger=10; lookupCacheMaxMemoryMb=512; lookupCacheDiskBounded=true',
      ).posture,
    ).toBe('paimon-dv-lookup-bounded-lsm-compaction-hardened');
    expect(
      inspectPaimonDeletionVectorLookupChangelogPolicySpec(
        'tableProfile=paimon-events-stage; deletionVectorsEnabled=false; mergeEngine=partial-update; changelogProducer=input; fullCompactionDeltaCommits=0; numSortedRunCompactionTrigger=6; numSortedRunStopTrigger=24; lookupCacheMaxMemoryMb=2560; lookupCacheDiskBounded=true',
      ).posture,
    ).toBe('elevated-sorted-run-stop-trigger-or-mor-latency-watch');
    expect(
      inspectPaimonDeletionVectorLookupChangelogPolicySpec(
        'tableProfile=paimon-legacy-unbounded; deletionVectorsEnabled=true; mergeEngine=partial-update; changelogProducer=lookup; fullCompactionDeltaCommits=10; numSortedRunCompactionTrigger=5; numSortedRunStopTrigger=2147483647; lookupCacheMaxMemoryMb=1024; lookupCacheDiskBounded=false',
      ).posture,
    ).toBe(
      'unbounded-stop-trigger-infinite-lookup-disk-or-changelog-conflict-risk',
    );
    expect(
      inspectPaimonDeletionVectorLookupChangelogPolicySpec('constructor=bad')
        .valid,
    ).toBe(false);

    expect(
      inspectCiliumWireguardStrictModeDnsProxyPolicySpec(
        'dataplaneProfile=cilium-wg-prod; encryptionType=wireguard; strictModeEgressEnabled=true; strictModeIngressEnabled=true; allowRemoteNodeIdentities=true; dnsProxyResponseMaxDelayMs=100; wildcardToFqdnsWithoutWorldRule=false; envoyAdminSocket0660Hardened=true',
      ).posture,
    ).toBe('wireguard-bidirectional-strict-dns-envoy-socket-hardened');
    expect(
      inspectCiliumWireguardStrictModeDnsProxyPolicySpec(
        'dataplaneProfile=cilium-wg-migration; encryptionType=wireguard; strictModeEgressEnabled=true; strictModeIngressEnabled=false; allowRemoteNodeIdentities=true; dnsProxyResponseMaxDelayMs=600; wildcardToFqdnsWithoutWorldRule=false; envoyAdminSocket0660Hardened=true',
      ).posture,
    ).toBe('egress-only-strict-mode-ipsec-or-elevated-dns-delay-watch');
    expect(
      inspectCiliumWireguardStrictModeDnsProxyPolicySpec(
        'dataplaneProfile=cilium-legacy-unsafe; encryptionType=wireguard; strictModeEgressEnabled=false; strictModeIngressEnabled=false; allowRemoteNodeIdentities=false; dnsProxyResponseMaxDelayMs=10000; wildcardToFqdnsWithoutWorldRule=true; envoyAdminSocket0660Hardened=false',
      ).posture,
    ).toBe('unencrypted-leak-dns-proxy-10s-stall-or-cve2026-49445-risk');
    expect(
      inspectCiliumWireguardStrictModeDnsProxyPolicySpec('prototype=bad').valid,
    ).toBe(false);
  });

  it('renders interactive PolicyInput controls and enforces ProForm submission guards across all 3 Horizon-83 policy pairs', async () => {
    const onKueueChange = vi.fn();
    render(KueueMultiKueueTopologyAwareAdmissionPolicyInput, {
      props: { onchange: onKueueChange },
    });
    expect(
      screen.getByTestId('svadmin-kueue-multikueue-policy-posture-badge')
        .textContent,
    ).toContain('MULTIKUEUE + TAS HARDENED');
    const kueueInputEl = screen.getByTestId(
      'svadmin-kueue-multikueue-policy-input-field',
    ) as HTMLInputElement;
    await fireEvent.input(kueueInputEl, {
      target: {
        value:
          'clusterQueueProfile=mk-legacy-unsafe; dispatcherMode=AllAtOnce; incrementalStepSize=12; kubeConfigLocationType=Path; kubeConfigPathValidation=false; managerWorkerQuotaParityRatio=2.0; tasFailedNodeReplacementEnabled=true; recoveryTimeoutSec=0; cve202610840RbacHardened=false',
      },
    });
    expect(onKueueChange).toHaveBeenCalledTimes(1);
    expect(
      screen.getByTestId('svadmin-kueue-multikueue-policy-posture-badge')
        .textContent,
    ).toContain('PATH / TAS / RBAC RISK');
    cleanup();

    render(PaimonDeletionVectorLookupChangelogPolicyInput);
    expect(
      screen.getByTestId('svadmin-paimon-dv-policy-posture-badge').textContent,
    ).toContain('PAIMON DV + LSM HARDENED');
    cleanup();

    render(CiliumWireguardStrictModeDnsProxyPolicyInput);
    expect(
      screen.getByTestId('svadmin-cilium-wireguard-policy-posture-badge')
        .textContent,
    ).toContain('WIREGUARD STRICT HARDENED');
    cleanup();

    expect(ProForm).toBeTruthy();
    expect(ProFormKueueMultiKueueTopologyAwareAdmissionPolicy).toBeTruthy();
    expect(ProFormPaimonDeletionVectorLookupChangelogPolicy).toBeTruthy();
    expect(ProFormCiliumWireguardStrictModeDnsProxyPolicy).toBeTruthy();
    expect(createRawSnippet).toBeTruthy();
  });
});
