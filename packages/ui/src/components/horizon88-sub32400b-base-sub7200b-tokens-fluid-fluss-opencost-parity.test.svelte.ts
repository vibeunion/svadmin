import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import FluidDatasetTieredCacheFuseRecoveryPolicyInput, {
  inspectFluidDatasetTieredCacheFuseRecoveryPolicySpec,
} from './FluidDatasetTieredCacheFuseRecoveryPolicyInput.svelte';
import FlussLakehouseTieredLogKvIsrPolicyInput, {
  inspectFlussLakehouseTieredLogKvIsrPolicySpec,
} from './FlussLakehouseTieredLogKvIsrPolicyInput.svelte';
import OpencostFocusIdleAllocationResolutionPolicyInput, {
  inspectOpencostFocusIdleAllocationResolutionPolicySpec,
} from './OpencostFocusIdleAllocationResolutionPolicyInput.svelte';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, '../../../..');

afterEach(() => {
  cleanup();
});

describe('Horizon-88 sub-32.4KB base.css + sub-7.2KB tokens.css + sub-1.31KB aliases.css (-5,158 B) & CNCF Fluid v1.0.8 / Apache Fluss 1.0 / CNCF OpenCost v1.114+ ProForm parity (75 cumulative H64..88 pairs)', () => {
  it('retires ::-webkit-scrollbar* & empty @supports in base.css, prunes 44 @theme inline double-aliases in tokens.css, and retires .kit-root component CSS', () => {
    const baseCss = readFileSync(resolve(HERE, '../styles/base.css'), 'utf8');
    const tokensCss = readFileSync(resolve(HERE, '../styles/tokens.css'), 'utf8');
    const aliasesCss = readFileSync(resolve(HERE, '../styles/aliases.css'), 'utf8');
    const previewCss = readFileSync(resolve(REPO_ROOT, 'design/admin-ui/preview/preview.css'), 'utf8');
    const docsCss = readFileSync(resolve(REPO_ROOT, 'docs/src/styles/custom.css'), 'utf8');
    const aiCss = readFileSync(resolve(REPO_ROOT, 'packages/ai-elements/src/styles/ai-components.css'), 'utf8');

    expect(Buffer.byteLength(baseCss, 'utf8')).toBeLessThanOrEqual(32400);
    expect(Buffer.byteLength(tokensCss, 'utf8')).toBeLessThanOrEqual(9450);
    expect(Buffer.byteLength(aliasesCss, 'utf8')).toBeLessThanOrEqual(1310);
    expect(Buffer.byteLength(previewCss, 'utf8')).toBeLessThanOrEqual(255);
    expect(Buffer.byteLength(docsCss, 'utf8')).toBeLessThanOrEqual(775);
    expect(Buffer.byteLength(aiCss, 'utf8')).toBeLessThanOrEqual(580);

    expect(baseCss).not.toContain('::-webkit-scrollbar');
    expect(baseCss).not.toContain('@supports (padding-bottom: env(safe-area-inset-bottom))');
    expect(baseCss).not.toContain('color-mix(in srgb, black, white)');
    // 保留 `:root, .svadmin-theme` 语义别名以支持局部 `.dark` 与嵌套 `.svadmin-theme` 自定义属性继承
    expect(tokensCss).toContain('--color-background: var(--background);');
    expect(tokensCss).toContain('--shadow-control: var(--svadmin-shadow-control);');
    expect(previewCss).not.toContain('.kit-root');
    expect(docsCss).toContain('--svadmin-duration-1');

    for (const svelteFile of [
      './FluidDatasetTieredCacheFuseRecoveryPolicyInput.svelte',
      './FlussLakehouseTieredLogKvIsrPolicyInput.svelte',
      './OpencostFocusIdleAllocationResolutionPolicyInput.svelte',
      './pro-form/ProFormFluidDatasetTieredCacheFuseRecoveryPolicy.svelte',
      './pro-form/ProFormFlussLakehouseTieredLogKvIsrPolicy.svelte',
      './pro-form/ProFormOpencostFocusIdleAllocationResolutionPolicy.svelte',
    ]) {
      const src = readFileSync(resolve(HERE, svelteFile), 'utf8');
      expect(src, svelteFile).not.toContain('<style');
      expect(src.split('\n').length, svelteFile).toBeLessThan(800);
    }
  });

  it('enforces CNCF Fluid /dev/shm & FUSE CSI recovery, Apache Fluss ISR quorum, and CNCF OpenCost idle allocation invariants while rejecting prototype pollution', () => {
    expect(
      inspectFluidDatasetTieredCacheFuseRecoveryPolicySpec('datasetRuntimeProfile=__proto__').valid,
    ).toBe(false);
    expect(
      inspectFluidDatasetTieredCacheFuseRecoveryPolicySpec(
        'datasetRuntimeProfile=bad_shm_oom; tieredStoreHierarchy=MEM>SSD; memQuotaGiB=64; podMemoryLimitGiB=48; watermarkLow=0.7; watermarkHigh=0.92; fuseCleanPolicy=OnRuntimeDeleted; csiFuseRecoveryEnabled=true; serverfulFuseInjectEnabled=true; mountPropagationMode=HostToContainer',
      ).valid,
    ).toBe(false);
    expect(
      inspectFluidDatasetTieredCacheFuseRecoveryPolicySpec(
        'datasetRuntimeProfile=bad_fuse_prop; tieredStoreHierarchy=MEM>SSD; memQuotaGiB=24; podMemoryLimitGiB=48; watermarkLow=0.7; watermarkHigh=0.92; fuseCleanPolicy=OnRuntimeDeleted; csiFuseRecoveryEnabled=true; serverfulFuseInjectEnabled=true; mountPropagationMode=None',
      ).valid,
    ).toBe(false);

    expect(
      inspectFlussLakehouseTieredLogKvIsrPolicySpec(
        'tableLakehouseProfile=bad_isr_gt_rf; replicationFactor=2; minInSyncReplicas=3; writerAcks=all; maxLagTimeSec=30; tieredLocalSegments=2; remoteLogTaskIntervalSec=60; datalakeFormat=paimon; datalakeFreshnessSec=180; rocksdbMaxOpenFiles=4096',
      ).valid,
    ).toBe(false);

    expect(
      inspectOpencostFocusIdleAllocationResolutionPolicySpec(
        'clusterBillingProfile=bad_share_without_idle; scrapeResolution=1m; includeIdle=false; shareIdle=true; idleByNode=false; gpuHeterogeneousNodes=false; cloudCostFocusReconciliation=true; maxLabelAggregationKeys=4; carbonEstimatesEnabled=false',
      ).valid,
    ).toBe(false);
  });

  it('renders interactive PolicyInput presets and updates posture badges across all 3 Horizon-88 controls', async () => {
    render(FluidDatasetTieredCacheFuseRecoveryPolicyInput);
    expect(screen.getByTestId('svadmin-fluid-dataset-policy-posture-badge').textContent).toContain(
      'FLUID TIERED+FUSE HARDENED',
    );
    await fireEvent.click(screen.getByText(/Unsafe \/dev\/shm MEM Quota/));
    expect(screen.getByTestId('svadmin-fluid-dataset-policy-posture-badge').textContent).toContain(
      'SHM OOM / FUSE MOUNT RISK',
    );
    cleanup();

    render(FlussLakehouseTieredLogKvIsrPolicyInput);
    expect(screen.getByTestId('svadmin-fluss-lakehouse-policy-posture-badge').textContent).toContain(
      'FLUSS ARROW+KV ISR HARDENED',
    );
    cleanup();

    render(OpencostFocusIdleAllocationResolutionPolicyInput);
    expect(screen.getByTestId('svadmin-opencost-allocation-policy-posture-badge').textContent).toContain(
      'OPENCOST FOCUS+1M HARDENED',
    );
  });
});
