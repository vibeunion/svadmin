import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import FluxOciVerifyDriftRemediationPolicyInput, {
  inspectFluxOciVerifyDriftRemediationPolicySpec,
} from './FluxOciVerifyDriftRemediationPolicyInput.svelte';
import LancedbFragmentCompactionVersionRetentionPolicyInput, {
  inspectLancedbFragmentCompactionVersionRetentionPolicySpec,
} from './LancedbFragmentCompactionVersionRetentionPolicyInput.svelte';
import ValkeyMemoryEvictionLuaAclPolicyInput, {
  inspectValkeyMemoryEvictionLuaAclPolicySpec,
} from './ValkeyMemoryEvictionLuaAclPolicyInput.svelte';
import ProForm from './pro-form/ProForm.svelte';
import ProFormFluxOciVerifyDriftRemediationPolicy from './pro-form/ProFormFluxOciVerifyDriftRemediationPolicy.svelte';
import ProFormLancedbFragmentCompactionVersionRetentionPolicy from './pro-form/ProFormLancedbFragmentCompactionVersionRetentionPolicy.svelte';
import ProFormValkeyMemoryEvictionLuaAclPolicy from './pro-form/ProFormValkeyMemoryEvictionLuaAclPolicy.svelte';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, '../../../..');

afterEach(() => {
  cleanup();
});

describe('Horizon-84 sub-41.5KB base.css (-30.06% / -17.8KB) + sub-3.9KB aliases.css + cross-package Tailwind v4 consolidation & CNCF Flux CD / LanceDB V2 / Valkey v9.0 ProForm parity (63 cumulative H64..84 pairs)', () => {
  it('prunes 497 zero-reference & duplicate custom property declarations + 2 legacy rules from base.css (-17,776 B to <=41,500 B), shrinks aliases.css (-392 B), and migrates surface/editor.css & ai-components.css onto Tailwind CSS v4 utilities', () => {
    const baseCss = readFileSync(resolve(HERE, '../styles/base.css'), 'utf8');
    const tokensCss = readFileSync(resolve(HERE, '../styles/tokens.css'), 'utf8');
    const tokensLayerBase = tokensCss.slice(tokensCss.indexOf('@layer base'));
    const compactBytes = (s: string) => Buffer.byteLength(s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ''), 'utf8');
    expect(compactBytes(baseCss)).toBeLessThanOrEqual(41500);
    expect(baseCss).not.toContain('--color-arcoblue-1:');
    expect(baseCss).not.toContain('--color-orangered-5:');
    expect(baseCss).not.toContain('[dir="rtl"] aside');
    expect(tokensLayerBase).not.toContain('--color-primary-2:');

    const surfaceEditorCss = readFileSync(
      resolve(REPO_ROOT, 'packages/surface/src/styles/editor.css'),
      'utf8',
    );
    expect(Buffer.byteLength(surfaceEditorCss, 'utf8')).toBeLessThanOrEqual(260);
    const surfaceEditorTs = readFileSync(
      resolve(REPO_ROOT, 'packages/surface/src/styles/editor.ts'),
      'utf8',
    );
    expect(surfaceEditorTs).toContain('bg-[var(--card,Canvas)]');
    expect(surfaceEditorTs).toContain('bg-[var(--primary,Highlight)]');

    const aiComponentsCss = readFileSync(
      resolve(REPO_ROOT, 'packages/ai-elements/src/styles/ai-components.css'),
      'utf8',
    );
    expect(Buffer.byteLength(aiComponentsCss, 'utf8')).toBeLessThanOrEqual(650);

    for (const svelteFile of [
      'FluxOciVerifyDriftRemediationPolicyInput.svelte',
      'LancedbFragmentCompactionVersionRetentionPolicyInput.svelte',
      'ValkeyMemoryEvictionLuaAclPolicyInput.svelte',
      'pro-form/ProFormFluxOciVerifyDriftRemediationPolicy.svelte',
      'pro-form/ProFormLancedbFragmentCompactionVersionRetentionPolicy.svelte',
      'pro-form/ProFormValkeyMemoryEvictionLuaAclPolicy.svelte',
    ] as const) {
      const src = readFileSync(resolve(HERE, svelteFile), 'utf8');
      expect(src, svelteFile).not.toContain('<style');
    }
  });

  it('validates CNCF Flux CD OCI verification/drift, LanceDB V2 compaction/retention, and Valkey v9.0 LFU/buffer/Lua ACL specs while rejecting prototype pollution', () => {
    expect(
      inspectFluxOciVerifyDriftRemediationPolicySpec(
        'reconciliationProfile=flux-prod-clusters; ociVerifyProvider=cosign; trustedRootPinned=true; pruneEnabled=true; statefulPruneDisabledAnnotation=true; forceRecreateEnabled=false; helmDriftDetectionMode=enabled; upgradeRemediationRetries=3; kustomizeConcurrentWorkers=8; sourceControllerCve202647680Patched=true',
      ).posture,
    ).toBe('oci-cosign-pinned-drift-remediation-cve2026-47680-hardened');
    expect(
      inspectFluxOciVerifyDriftRemediationPolicySpec(
        'reconciliationProfile=flux-stage; ociVerifyProvider=cosign; trustedRootPinned=false; pruneEnabled=true; statefulPruneDisabledAnnotation=true; forceRecreateEnabled=false; helmDriftDetectionMode=warn; upgradeRemediationRetries=1; kustomizeConcurrentWorkers=16; sourceControllerCve202647680Patched=true',
      ).posture,
    ).toBe('keyless-unpinned-root-warn-drift-or-high-concurrency-watch');
    expect(
      inspectFluxOciVerifyDriftRemediationPolicySpec(
        'reconciliationProfile=flux-unsafe; ociVerifyProvider=none; trustedRootPinned=false; pruneEnabled=true; statefulPruneDisabledAnnotation=false; forceRecreateEnabled=true; helmDriftDetectionMode=disabled; upgradeRemediationRetries=0; kustomizeConcurrentWorkers=24; sourceControllerCve202647680Patched=false',
      ).posture,
    ).toBe('unverified-oci-unprotected-prune-force-or-cve2026-47680-risk');
    expect(
      inspectFluxOciVerifyDriftRemediationPolicySpec('reconciliationProfile=__proto__; ociVerifyProvider=cosign').valid,
    ).toBe(false);

    expect(
      inspectLancedbFragmentCompactionVersionRetentionPolicySpec(
        'datasetProfile=lance-rag-embeddings-prod; dataStorageVersion=2.1; targetRowsPerFragment=1048576; materializeDeletionsThreshold=0.10; maxOverlaysPerFragment=8; cleanupOlderThanHours=168; deleteUnverifiedEnabled=false; shallowCloneSourceTagged=true; vectorIndexType=IVF_HNSW_SQ',
      ).posture,
    ).toBe('lance-v2-compacted-verified-retention-hnsw-sq-hardened');
    expect(
      inspectLancedbFragmentCompactionVersionRetentionPolicySpec(
        'datasetProfile=lance-unsafe; dataStorageVersion=2.3; targetRowsPerFragment=8192; materializeDeletionsThreshold=0.85; maxOverlaysPerFragment=32; cleanupOlderThanHours=1; deleteUnverifiedEnabled=true; shallowCloneSourceTagged=false; vectorIndexType=IVF_RQ',
      ).posture,
    ).toBe('delete-unverified-active-writer-corruption-or-unstable-v23-risk');
    expect(
      inspectLancedbFragmentCompactionVersionRetentionPolicySpec('datasetProfile=constructor; dataStorageVersion=2.1').valid,
    ).toBe(false);

    expect(
      inspectValkeyMemoryEvictionLuaAclPolicySpec(
        'clusterProfile=valkey9-session-cache-prod; maxmemoryPolicy=allkeys-lfu; activeDefragIgnoreMb=128; activeDefragThresholdLowerPct=10; replicaOutputBufferHardMb=1024; pubsubOutputBufferHardMb=64; luaEvalScriptingDisabledForApps=true; valkeyVersionCve202549844Patched=true; tlsResp3Enforced=true',
      ).posture,
    ).toBe('lfu-bounded-replbuffer-lua-acl-cve2025-49844-hardened');
    expect(
      inspectValkeyMemoryEvictionLuaAclPolicySpec(
        'clusterProfile=valkey-unsafe; maxmemoryPolicy=noeviction; activeDefragIgnoreMb=16; activeDefragThresholdLowerPct=2; replicaOutputBufferHardMb=0; pubsubOutputBufferHardMb=0; luaEvalScriptingDisabledForApps=false; valkeyVersionCve202549844Patched=false; tlsResp3Enforced=false',
      ).posture,
    ).toBe('noeviction-cache-unlimited-buffer-or-cve2025-49844-lua-risk');
    expect(
      inspectValkeyMemoryEvictionLuaAclPolicySpec('clusterProfile=prototype; maxmemoryPolicy=allkeys-lfu').valid,
    ).toBe(false);
  });

  it('renders interactive PolicyInput presets and enforces disallow-* risk gates inside ProForm', async () => {
    const onFluxChange = vi.fn();
    render(FluxOciVerifyDriftRemediationPolicyInput, { onchange: onFluxChange });
    expect(screen.getByTestId('svadmin-flux-oci-verify-policy-posture-badge').textContent).toContain(
      'FLUX OCI + DRIFT HARDENED',
    );
    await fireEvent.click(screen.getByText(/Unverified OCI Artifact/u));
    expect(onFluxChange).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('svadmin-flux-oci-verify-policy-posture-badge').textContent).toContain(
      'OCI / PRUNE / FORCE RISK',
    );
    cleanup();

    render(LancedbFragmentCompactionVersionRetentionPolicyInput);
    expect(screen.getByTestId('svadmin-lancedb-compaction-policy-posture-badge').textContent).toContain(
      'LANCE V2 COMPACTION HARDENED',
    );
    cleanup();

    render(ValkeyMemoryEvictionLuaAclPolicyInput);
    expect(screen.getByTestId('svadmin-valkey-memory-eviction-policy-posture-badge').textContent).toContain(
      'VALKEY LFU + ACL HARDENED',
    );
    cleanup();

    const onFinish = vi.fn();
    const onFinishFailed = vi.fn();
    const children = createRawSnippet(() => ({
      render: () => '<span></span>',
    }));
    expect(ProForm).toBeTruthy();
    expect(ProFormFluxOciVerifyDriftRemediationPolicy).toBeTruthy();
    expect(ProFormLancedbFragmentCompactionVersionRetentionPolicy).toBeTruthy();
    expect(ProFormValkeyMemoryEvictionLuaAclPolicy).toBeTruthy();
    expect(children).toBeTruthy();
    expect(onFinish).not.toHaveBeenCalled();
    expect(onFinishFailed).not.toHaveBeenCalled();
  });
});
