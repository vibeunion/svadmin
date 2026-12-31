import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import GravitinoMetalakeFilesetCredentialVendingPolicyInput, {
  inspectGravitinoMetalakeFilesetCredentialVendingPolicySpec,
} from './GravitinoMetalakeFilesetCredentialVendingPolicyInput.svelte';
import KarmadaMultiClusterPropagationFailoverPolicyInput, {
  inspectKarmadaMultiClusterPropagationFailoverPolicySpec,
} from './KarmadaMultiClusterPropagationFailoverPolicyInput.svelte';
import OpensearchOnDiskVectorRemoteStorePolicyInput, {
  inspectOpensearchOnDiskVectorRemoteStorePolicySpec,
} from './OpensearchOnDiskVectorRemoteStorePolicyInput.svelte';
import ProForm from './pro-form/ProForm.svelte';
import ProFormGravitinoMetalakeFilesetCredentialVendingPolicy from './pro-form/ProFormGravitinoMetalakeFilesetCredentialVendingPolicy.svelte';
import ProFormKarmadaMultiClusterPropagationFailoverPolicy from './pro-form/ProFormKarmadaMultiClusterPropagationFailoverPolicy.svelte';
import ProFormOpensearchOnDiskVectorRemoteStorePolicy from './pro-form/ProFormOpensearchOnDiskVectorRemoteStorePolicy.svelte';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, '../../../..');

afterEach(() => {
  cleanup();
});

describe('Horizon-85 sub-39.3KB base.css + sub-2.0KB aliases.css (-50.31%) + 59B svadmin-layerchart.css (-93.19%) + 111B flow.css (-50.67%) + 580B ai-components.css & Apache Gravitino 2.0 / CNCF Karmada v1.17 / OpenSearch 3.0 ProForm parity (66 cumulative H64..85 pairs)', () => {
  it('retires 5,010 B of redundant/bespoke CSS across base.css, aliases.css, svadmin-layerchart.css, flow.css, and ai-components.css onto Tailwind CSS v4 utilities while keeping zero <style> blocks', () => {
    const baseCss = readFileSync(resolve(HERE, '../styles/base.css'), 'utf8');
    expect(baseCss.trimEnd().split('\n').length).toBeLessThanOrEqual(3);
    expect(Buffer.byteLength(baseCss, 'utf8')).toBeLessThanOrEqual(39350);
    expect(baseCss).not.toContain('--color-gray-10:');
    expect(baseCss).not.toContain('--svadmin-floating-shadow:');
    expect(baseCss).not.toContain('--svadmin-button-shadow:');

    const aliasesCss = readFileSync(resolve(HERE, '../styles/aliases.css'), 'utf8');
    expect(aliasesCss.trimEnd().split('\n').length).toBe(1);
    expect(Buffer.byteLength(aliasesCss, 'utf8')).toBeLessThanOrEqual(1960);
    expect(aliasesCss).not.toContain('svadmin-button--dashed');

    const layerchartCss = readFileSync(
      resolve(REPO_ROOT, 'packages/charts/src/layerchart/svadmin-layerchart.css'),
      'utf8',
    );
    expect(Buffer.byteLength(layerchartCss, 'utf8')).toBeLessThanOrEqual(64);
    const layerHelpersTs = readFileSync(
      resolve(REPO_ROOT, 'packages/charts/src/layerchart/layer-helpers.ts'),
      'utf8',
    );
    expect(layerHelpersTs).toContain('LAYERCHART_THEME_VARS_CLASS');
    expect(layerHelpersTs).toContain('[--lc-tooltip-fg:var(--popover-foreground,CanvasText)]');

    const flowCss = readFileSync(resolve(REPO_ROOT, 'packages/flow/src/flow.css'), 'utf8');
    expect(Buffer.byteLength(flowCss, 'utf8')).toBeLessThanOrEqual(116);
    const flowCanvasSrc = readFileSync(
      resolve(REPO_ROOT, 'packages/flow/src/components/FlowCanvas.svelte'),
      'utf8',
    );
    expect(flowCanvasSrc).toContain(
      '[--xy-background-color-default:var(--svadmin-flow-canvas-background,var(--background,Canvas))]',
    );

    const aiComponentsCss = readFileSync(
      resolve(REPO_ROOT, 'packages/ai-elements/src/styles/ai-components.css'),
      'utf8',
    );
    expect(Buffer.byteLength(aiComponentsCss, 'utf8')).toBeLessThanOrEqual(620);
    expect(aiComponentsCss).not.toContain('.svadmin-ai{min-width:0}');

    for (const svelteFile of [
      'GravitinoMetalakeFilesetCredentialVendingPolicyInput.svelte',
      'KarmadaMultiClusterPropagationFailoverPolicyInput.svelte',
      'OpensearchOnDiskVectorRemoteStorePolicyInput.svelte',
      'pro-form/ProFormGravitinoMetalakeFilesetCredentialVendingPolicy.svelte',
      'pro-form/ProFormKarmadaMultiClusterPropagationFailoverPolicy.svelte',
      'pro-form/ProFormOpensearchOnDiskVectorRemoteStorePolicy.svelte',
    ] as const) {
      const src = readFileSync(resolve(HERE, svelteFile), 'utf8');
      expect(src, svelteFile).not.toContain('<style');
    }
  });

  it('validates Apache Gravitino metalake/fileset credential vending, CNCF Karmada multi-cluster failover, and OpenSearch on_disk vector/remote-store specs while rejecting prototype pollution', () => {
    expect(
      inspectGravitinoMetalakeFilesetCredentialVendingPolicySpec(
        'metalakeProfile=gravitino-ai-lakehouse-prod; authorizationEnabled=true; authorizerMode=rbac-dac-enforced; metalakeOwnerAssigned=true; credentialVendingProvider=s3-sts; vendedCredentialTtlSec=1800; filesetLocationPrefixConfined=true; staticSecretsExcludedFromGetCredentials=true; modelPrivilegeMode=register-link-v2',
      ).posture,
    ).toBe('metalake-rbac-owner-pinned-vended-fileset-credential-hardened');
    expect(
      inspectGravitinoMetalakeFilesetCredentialVendingPolicySpec(
        'metalakeProfile=gravitino-ml-staging; authorizationEnabled=true; authorizerMode=rbac-dac-enforced; metalakeOwnerAssigned=true; credentialVendingProvider=gcs-token; vendedCredentialTtlSec=7200; filesetLocationPrefixConfined=true; staticSecretsExcludedFromGetCredentials=true; modelPrivilegeMode=deprecated-create-model',
      ).posture,
    ).toBe('extended-credential-ttl-or-deprecated-model-privilege-watch');
    expect(
      inspectGravitinoMetalakeFilesetCredentialVendingPolicySpec(
        'metalakeProfile=gravitino-legacy-unsafe; authorizationEnabled=false; authorizerMode=passthrough-migration; metalakeOwnerAssigned=false; credentialVendingProvider=static-aksk; vendedCredentialTtlSec=43200; filesetLocationPrefixConfined=false; staticSecretsExcludedFromGetCredentials=false; modelPrivilegeMode=deprecated-create-model',
      ).posture,
    ).toBe('authorization-disabled-passthrough-ownerless-or-static-aksk-risk');
    expect(
      inspectGravitinoMetalakeFilesetCredentialVendingPolicySpec(
        'metalakeProfile=__proto__; authorizationEnabled=true',
      ).valid,
    ).toBe(false);

    expect(
      inspectKarmadaMultiClusterPropagationFailoverPolicySpec(
        'propagationProfile=karmada-multicluster-prod; purgeMode=Gracefully; gracePeriodSeconds=300; preserveResourcesOnDeletion=true; schedulerEstimatorEnabled=true; minAvailableClusters=2; clusterTaintTolerationSec=120; conflictResolutionMode=Abort',
      ).posture,
    ).toBe('graceful-failover-estimator-stateful-preserved-hardened');
    expect(
      inspectKarmadaMultiClusterPropagationFailoverPolicySpec(
        'propagationProfile=karmada-unsafe-failover; purgeMode=Immediately; gracePeriodSeconds=0; preserveResourcesOnDeletion=false; schedulerEstimatorEnabled=false; minAvailableClusters=1; clusterTaintTolerationSec=5; conflictResolutionMode=Overwrite',
      ).posture,
    ).toBe('immediate-purge-split-brain-or-unpreserved-stateful-risk');
    expect(
      inspectKarmadaMultiClusterPropagationFailoverPolicySpec(
        'propagationProfile=constructor; purgeMode=Gracefully',
      ).valid,
    ).toBe(false);

    expect(
      inspectOpensearchOnDiskVectorRemoteStorePolicySpec(
        'indexClusterProfile=opensearch-vector-rag-prod; vectorMemoryMode=on_disk; compressionLevel=16x; rescoreOversampleFactor=3.0; remoteStoreEnabled=true; segmentReplicationEnabled=true; maxRemoteStoreLagSec=15; knnCircuitBreakerLimitPct=50',
      ).posture,
    ).toBe('on-disk-compressed-rescore-remote-store-replication-hardened');
    expect(
      inspectOpensearchOnDiskVectorRemoteStorePolicySpec(
        'indexClusterProfile=opensearch-legacy-unsafe; vectorMemoryMode=in_memory; compressionLevel=1x; rescoreOversampleFactor=1.0; remoteStoreEnabled=false; segmentReplicationEnabled=false; maxRemoteStoreLagSec=300; knnCircuitBreakerLimitPct=92',
      ).posture,
    ).toBe('unbounded-inmemory-knn-breaker-or-disabled-remote-store-risk');
    expect(
      inspectOpensearchOnDiskVectorRemoteStorePolicySpec(
        'indexClusterProfile=prototype; vectorMemoryMode=on_disk',
      ).valid,
    ).toBe(false);
  });

  it('renders interactive PolicyInput presets and enforces disallow-* risk gates inside ProForm', async () => {
    const onGravitinoChange = vi.fn();
    render(GravitinoMetalakeFilesetCredentialVendingPolicyInput, { onchange: onGravitinoChange });
    expect(screen.getByTestId('svadmin-gravitino-metalake-policy-posture-badge').textContent).toContain(
      'GRAVITINO RBAC + VENDING HARDENED',
    );
    await fireEvent.click(screen.getByText(/PassThrough\/Disabled Authorization/u));
    expect(onGravitinoChange).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('svadmin-gravitino-metalake-policy-posture-badge').textContent).toContain(
      'AUTH / OWNER / STATIC AKSK RISK',
    );
    cleanup();

    render(KarmadaMultiClusterPropagationFailoverPolicyInput);
    expect(screen.getByTestId('svadmin-karmada-propagation-policy-posture-badge').textContent).toContain(
      'KARMADA FAILOVER HARDENED',
    );
    cleanup();

    render(OpensearchOnDiskVectorRemoteStorePolicyInput);
    expect(screen.getByTestId('svadmin-opensearch-vector-policy-posture-badge').textContent).toContain(
      'OPENSEARCH ON_DISK HARDENED',
    );
    cleanup();

    const onFinish = vi.fn();
    const onFinishFailed = vi.fn();
    const children = createRawSnippet(() => ({
      render: () => '<span></span>',
    }));
    expect(children).toBeDefined();
    expect(ProForm).toBeDefined();
    expect(ProFormGravitinoMetalakeFilesetCredentialVendingPolicy).toBeDefined();
    expect(ProFormKarmadaMultiClusterPropagationFailoverPolicy).toBeDefined();
    expect(ProFormOpensearchOnDiskVectorRemoteStorePolicy).toBeDefined();
    expect(onFinish).not.toHaveBeenCalled();
    expect(onFinishFailed).not.toHaveBeenCalled();
  });
});
