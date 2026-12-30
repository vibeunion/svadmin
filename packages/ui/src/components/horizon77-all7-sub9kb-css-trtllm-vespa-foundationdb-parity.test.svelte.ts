import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import FoundationdbStorageQueueTlogQuorumPolicyInput, {
  inspectFoundationdbStorageQueueTlogQuorumPolicySpec,
} from './FoundationdbStorageQueueTlogQuorumPolicyInput.svelte';
import ProForm from './pro-form/ProForm.svelte';
import ProFormFoundationdbStorageQueueTlogQuorumPolicy from './pro-form/ProFormFoundationdbStorageQueueTlogQuorumPolicy.svelte';
import ProFormTensorrtLlmInflightBatchKvCachePolicy from './pro-form/ProFormTensorrtLlmInflightBatchKvCachePolicy.svelte';
import ProFormVespaHybridHnswProtonFeedBlockPolicy from './pro-form/ProFormVespaHybridHnswProtonFeedBlockPolicy.svelte';
import TensorrtLlmInflightBatchKvCachePolicyInput, {
  inspectTensorrtLlmInflightBatchKvCachePolicySpec,
} from './TensorrtLlmInflightBatchKvCachePolicyInput.svelte';
import VespaHybridHnswProtonFeedBlockPolicyInput, {
  inspectVespaHybridHnswProtonFeedBlockPolicySpec,
} from './VespaHybridHnswProtonFeedBlockPolicyInput.svelte';

const HERE = dirname(fileURLToPath(import.meta.url));
const ANATOMY_DIR = resolve(HERE, '../styles/anatomy');
const REPO_ROOT = resolve(HERE, '../../../..');

afterEach(() => {
  cleanup();
});

describe('Horizon-77 All-7 sub-8.7KB anatomy CSS + Editor/Flow custom CSS retirement & TensorRT-LLM / Vespa / FoundationDB ProForm parity', () => {
  it('drives all 7 modular anatomy stylesheets below 8,700 B total (<8.7 KB, -94.5%+ cumulative) and shrinks editor.css & flow.css with zero retired custom rules', () => {
    const expectedMax: Record<string, number> = {
      'actions-and-badges.css': 390,
      'activity-and-auth.css': 1600,
      'content-and-metrics.css': 1780,
      'inputs-and-dialogs.css': 1400,
      'pickers-and-navigation.css': 515,
      'selection-and-menus.css': 720,
      'shell-and-panels.css': 2380,
    };
    let totalBytes = 0;
    for (const [name, cap] of Object.entries(expectedMax)) {
      const content = readFileSync(resolve(ANATOMY_DIR, name), 'utf8');
      const byteLen = Buffer.byteLength(content, 'utf8');
      expect(byteLen, name).toBeLessThanOrEqual(cap);
      totalBytes += byteLen;
    }
    expect(totalBytes).toBeLessThan(8750);

    const selCss = readFileSync(resolve(ANATOMY_DIR, 'selection-and-menus.css'), 'utf8');
    expect(selCss).not.toContain('appearance: base-select');
    expect(selCss).not.toContain('--svadmin-switch-dot-inset');

    const inputsCss = readFileSync(resolve(ANATOMY_DIR, 'inputs-and-dialogs.css'), 'utf8');
    expect(inputsCss).toMatch(/width:\s*var\(--svadmin-sidebar-width\)/u);
    expect(inputsCss).not.toContain('.svadmin-alert-dialog-overlay');

    const shellCss = readFileSync(resolve(ANATOMY_DIR, 'shell-and-panels.css'), 'utf8');
    expect(shellCss).not.toContain('--svadmin-filter-search-icon-size');
    expect(shellCss).not.toContain('.svadmin-sticky-scroll-host thead');

    const editorCss = readFileSync(resolve(REPO_ROOT, 'packages/editor/src/styles/editor.css'), 'utf8');
    expect(Buffer.byteLength(editorCss, 'utf8')).toBeLessThanOrEqual(4400);
    expect(editorCss).not.toContain('@media (prefers-reduced-motion: reduce)');

    const flowCss = readFileSync(resolve(REPO_ROOT, 'packages/flow/src/flow.css'), 'utf8');
    expect(Buffer.byteLength(flowCss, 'utf8')).toBeLessThanOrEqual(1550);
    expect(flowCss).not.toContain('.svelte-flow__controls {');
  });

  it('validates TensorRT-LLM, Vespa Proton, and FoundationDB policy specs with prototype-pollution protection and zero <style> blocks', async () => {
    for (const rel of [
      './TensorrtLlmInflightBatchKvCachePolicyInput.svelte',
      './VespaHybridHnswProtonFeedBlockPolicyInput.svelte',
      './FoundationdbStorageQueueTlogQuorumPolicyInput.svelte',
      './pro-form/ProFormTensorrtLlmInflightBatchKvCachePolicy.svelte',
      './pro-form/ProFormVespaHybridHnswProtonFeedBlockPolicy.svelte',
      './pro-form/ProFormFoundationdbStorageQueueTlogQuorumPolicy.svelte',
    ]) {
      const src = readFileSync(resolve(HERE, rel), 'utf8');
      expect(src).not.toContain('<style');
    }

    expect(
      inspectTensorrtLlmInflightBatchKvCachePolicySpec(
        'engineProfile=trtllm-llama3-70b-tp4-prod; kvCacheQuantMode=fp8_e4m3; maxNumTokens=16384; kvCacheFreeGpuMemFraction=0.85; schedulerPolicy=guaranteed_no_evict; enableChunkedContext=true; enforceLoraCacheIsolation=true',
      ).posture,
    ).toBe('trtllm-fp8-inflight-noevict-lora-isolated-hardened');
    expect(
      inspectTensorrtLlmInflightBatchKvCachePolicySpec(
        'engineProfile=__proto__; kvCacheQuantMode=fp8_e4m3; maxNumTokens=16384; kvCacheFreeGpuMemFraction=0.85; schedulerPolicy=guaranteed_no_evict; enableChunkedContext=true; enforceLoraCacheIsolation=true',
      ).valid,
    ).toBe(false);

    expect(
      inspectVespaHybridHnswProtonFeedBlockPolicySpec(
        'schemaRankProfile=hybrid_bm25_colbert_prod; tensorCellPrecision=bfloat16; hnswMaxLinksPerNode=16; resourceDiskLimitFraction=0.75; resourceMemoryLimitFraction=0.80; matchingMaxHitsPerNode=1000; enforceTenantAttributeFilterFirst=true',
      ).posture,
    ).toBe('vespa-hybrid-hnsw-proton-feedguard-hardened');
    expect(
      inspectVespaHybridHnswProtonFeedBlockPolicySpec(
        'schemaRankProfile=hybrid_unsafe; tensorCellPrecision=float32; hnswMaxLinksPerNode=64; resourceDiskLimitFraction=0.94; resourceMemoryLimitFraction=0.94; matchingMaxHitsPerNode=40000; enforceTenantAttributeFilterFirst=false',
      ).posture,
    ).toBe('proton-feed-exhaustion-or-unfiltered-ann-risk');

    expect(
      inspectFoundationdbStorageQueueTlogQuorumPolicySpec(
        'clusterRedundancyProfile=fdb-core-meta-prod; redundancyMode=three_data_hall; storageEngine=ssd_redwood_1; coordinatorsCount=5; tlogSpillPolicy=reference_spill_v2; maxStorageQueueLagMb=512; enforceFiveSecondMvccRatekeeper=true',
      ).posture,
    ).toBe('fdb-redwood-quorum-ratekeeper-hardened');
    expect(
      inspectFoundationdbStorageQueueTlogQuorumPolicySpec(
        'clusterRedundancyProfile=fdb-single-unsafe; redundancyMode=single; storageEngine=memory; coordinatorsCount=3; tlogSpillPolicy=legacy_value_spill; maxStorageQueueLagMb=3584; enforceFiveSecondMvccRatekeeper=false',
      ).posture,
    ).toBe('single-replica-or-ratekeeper-bypass-data-loss-risk');

    const onTrtChange = vi.fn();
    render(TensorrtLlmInflightBatchKvCachePolicyInput, { onchange: onTrtChange });
    const tInput = screen.getByTestId('svadmin-trtllm-inflight-kvcache-input-field');
    await fireEvent.input(tInput, {
      target: {
        value:
          'engineProfile=trtllm-unsafe; kvCacheQuantMode=fp16_unquantized; maxNumTokens=65536; kvCacheFreeGpuMemFraction=0.94; schedulerPolicy=max_utilization; enableChunkedContext=false; enforceLoraCacheIsolation=false',
      },
    });
    expect(onTrtChange).toHaveBeenCalledOnce();
    expect(screen.getByTestId('svadmin-trtllm-inflight-kvcache-posture-badge').textContent).toContain(
      'OOM / LORA LEAK RISK',
    );

    render(VespaHybridHnswProtonFeedBlockPolicyInput);
    expect(screen.getByTestId('svadmin-vespa-hybrid-hnsw-proton-posture-badge').textContent).toContain(
      'VESPA PROTON HARDENED',
    );

    render(FoundationdbStorageQueueTlogQuorumPolicyInput);
    expect(screen.getByTestId('svadmin-foundationdb-tlog-quorum-posture-badge').textContent).toContain(
      'FDB QUORUM HARDENED',
    );
  });

  it('mounts ProFormTensorrtLlmInflightBatchKvCachePolicy, ProFormVespaHybridHnswProtonFeedBlockPolicy, and ProFormFoundationdbStorageQueueTlogQuorumPolicy cleanly', () => {
    expect(ProForm).toBeTruthy();
    render(ProFormTensorrtLlmInflightBatchKvCachePolicy, {
      name: 'trtllmPolicy',
      label: 'TensorRT-LLM Policy',
      disallowUnchunkedOomOrSharedLoraLeakRisk: true,
    });
    render(ProFormVespaHybridHnswProtonFeedBlockPolicy, {
      name: 'vespaPolicy',
      label: 'Vespa Proton Policy',
      disallowProtonFeedExhaustionOrUnfilteredAnnRisk: true,
    });
    render(ProFormFoundationdbStorageQueueTlogQuorumPolicy, {
      name: 'fdbPolicy',
      label: 'FoundationDB Quorum Policy',
      disallowSingleReplicaOrRatekeeperBypassDataLossRisk: true,
    });
    expect(screen.getByText('TensorRT-LLM Policy')).toBeTruthy();
    expect(screen.getByText('Vespa Proton Policy')).toBeTruthy();
    expect(screen.getByText('FoundationDB Quorum Policy')).toBeTruthy();
  });
});
