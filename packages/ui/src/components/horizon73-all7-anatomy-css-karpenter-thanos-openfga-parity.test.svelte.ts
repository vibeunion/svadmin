import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import KarpenterNodepoolConsolidationPolicyInput, {
  inspectKarpenterNodepoolConsolidationPolicySpec,
} from './KarpenterNodepoolConsolidationPolicyInput.svelte';
import OpenfgaTupleAuthorizationModelPolicyInput, {
  inspectOpenfgaTupleAuthorizationModelPolicySpec,
} from './OpenfgaTupleAuthorizationModelPolicyInput.svelte';
import ProForm from './pro-form/ProForm.svelte';
import ProFormKarpenterNodepoolConsolidationPolicy from './pro-form/ProFormKarpenterNodepoolConsolidationPolicy.svelte';
import ProFormOpenfgaTupleAuthorizationModelPolicy from './pro-form/ProFormOpenfgaTupleAuthorizationModelPolicy.svelte';
import ProFormThanosCompactorDownsamplingRetentionPolicy from './pro-form/ProFormThanosCompactorDownsamplingRetentionPolicy.svelte';
import ThanosCompactorDownsamplingRetentionPolicyInput, {
  inspectThanosCompactorDownsamplingRetentionPolicySpec,
} from './ThanosCompactorDownsamplingRetentionPolicyInput.svelte';

const HERE = dirname(fileURLToPath(import.meta.url));
const ANATOMY_DIR = resolve(HERE, '../styles/anatomy');

afterEach(() => {
  cleanup();
});

function readAnatomy(name: string): string {
  return readFileSync(resolve(ANATOMY_DIR, name), 'utf8');
}

describe('Horizon-73 all-7 anatomy custom CSS sub-35KB retirement & Karpenter / Thanos / OpenFGA ProForm parity', () => {
  it('retires 57 top-level custom CSS blocks (-20,308 B) across all 7/7 @svadmin/ui anatomy stylesheets below 35 KB onto Tailwind CSS v4', () => {
    const actionsCss = readAnatomy('actions-and-badges.css');
    const selectionCss = readAnatomy('selection-and-menus.css');
    const inputsCss = readAnatomy('inputs-and-dialogs.css');
    const contentCss = readAnatomy('content-and-metrics.css');
    const activityCss = readAnatomy('activity-and-auth.css');
    const pickersCss = readAnatomy('pickers-and-navigation.css');
    const shellCss = readAnatomy('shell-and-panels.css');

    expect(actionsCss).not.toContain('.svadmin-textarea-wrapper:focus-within');
    expect(actionsCss).not.toContain('[data-svadmin-button]');
    expect(selectionCss).not.toContain('.svadmin-switch-thumb');
    expect(selectionCss).not.toContain('.svadmin-navigation-link:focus-visible');
    expect(selectionCss).not.toContain('svg.lucide');
    expect(inputsCss).not.toContain('.svadmin-input-wrapper {');
    expect(inputsCss).not.toContain('[data-scroll-start="true"]');
    expect(inputsCss).not.toContain('.svadmin-dialog-dismiss');
    expect(contentCss).not.toContain('.layout-clean-flat [data-svadmin-topbar]');
    expect(contentCss).not.toContain('.layout-clean-flat [data-svadmin-table-toolbar]');
    expect(activityCss).not.toContain('.layout-clean-flat [data-svadmin-demo-credentials]');
    expect(activityCss).not.toContain(
      '.layout-clean-flat[data-theme="default"] [data-svadmin-auth-page] > main > div > section',
    );
    expect(pickersCss).not.toContain(')[data-variant="outlined"]');
    expect(pickersCss).not.toContain(':focus-visible ):not([data-variant="borderless"]');
    expect(shellCss).not.toContain('@keyframes svadmin-spin');
    expect(shellCss).not.toContain('@keyframes svadmin-pulse');

    const totalBytes =
      Buffer.byteLength(actionsCss) +
      Buffer.byteLength(selectionCss) +
      Buffer.byteLength(inputsCss) +
      Buffer.byteLength(contentCss) +
      Buffer.byteLength(activityCss) +
      Buffer.byteLength(pickersCss) +
      Buffer.byteLength(shellCss);
    expect(totalBytes).toBeLessThanOrEqual(35_000);
  });

  it('audits Karpenter NodePool Consolidation, Thanos Compactor Downsampling & OpenFGA Zanzibar Authorization Model specs with prototype safety', () => {
    const karpenterOk = inspectKarpenterNodepoolConsolidationPolicySpec(
      'nodepoolName=gpu-inference-spot; consolidationPolicy=WhenEmptyOrUnderutilized; consolidateAfterSec=30; maxDisruptedNodesPct=10; spotFallbackToOnDemand=true; doNotDisruptPodBudgetEnforced=true',
    );
    expect(karpenterOk.valid).toBe(true);
    expect(karpenterOk.posture).toBe('consolidation-pdb-spot-fallback-hardened');

    const karpenterRisk = inspectKarpenterNodepoolConsolidationPolicySpec(
      'nodepoolName=legacy-unmanaged-pool; consolidationPolicy=Never; consolidateAfterSec=5; maxDisruptedNodesPct=80; spotFallbackToOnDemand=false; doNotDisruptPodBudgetEnforced=false',
    );
    expect(karpenterRisk.posture).toBe('unbounded-churn-or-disabled-consolidation-risk');
    expect(inspectKarpenterNodepoolConsolidationPolicySpec('__proto__=polluted').valid).toBe(false);

    const thanosOk = inspectThanosCompactorDownsamplingRetentionPolicySpec(
      'objstoreBucket=s3://thanos-metrics-prod; retentionRawDays=14; retention5mDays=90; retention1hDays=365; compactionConcurrency=4; verticalCompactionDeduplication=true',
    );
    expect(thanosOk.valid).toBe(true);
    expect(thanosOk.posture).toBe('tiered-downsample-vertical-dedup-hardened');

    const thanosRisk = inspectThanosCompactorDownsamplingRetentionPolicySpec(
      'objstoreBucket=s3://legacy-prometheus-dump; retentionRawDays=180; retention5mDays=90; retention1hDays=365; compactionConcurrency=1; verticalCompactionDeduplication=false',
    );
    expect(thanosRisk.posture).toBe('unbounded-raw-blocks-or-dedup-disabled-risk');
    expect(inspectThanosCompactorDownsamplingRetentionPolicySpec('constructor=bad').valid).toBe(
      false,
    );

    const openfgaOk = inspectOpenfgaTupleAuthorizationModelPolicySpec(
      'storeModelId=fga-ledger-prod/01HV8Z9K4M; resolveNodeLimit=25; resolveNodeBreadthLimit=100; listObjectsDeadlineMs=1500; changelogCacheTtlSec=10; schemaVersion11Pinned=true',
    );
    expect(openfgaOk.valid).toBe(true);
    expect(openfgaOk.posture).toBe('bounded-graph-pinned-schema-hardened');

    const openfgaRisk = inspectOpenfgaTupleAuthorizationModelPolicySpec(
      'storeModelId=fga-legacy-wildcard/latest; resolveNodeLimit=100; resolveNodeBreadthLimit=500; listObjectsDeadlineMs=25000; changelogCacheTtlSec=600; schemaVersion11Pinned=false',
    );
    expect(openfgaRisk.posture).toBe('graph-cycle-amplification-or-unpinned-model-risk');
    expect(inspectOpenfgaTupleAuthorizationModelPolicySpec('prototype=bad').valid).toBe(false);
  });

  it('renders interactive Karpenter, Thanos & OpenFGA controls with zero <style> blocks and registers ProForm wrappers cleanly', async () => {
    for (const rel of [
      './KarpenterNodepoolConsolidationPolicyInput.svelte',
      './ThanosCompactorDownsamplingRetentionPolicyInput.svelte',
      './OpenfgaTupleAuthorizationModelPolicyInput.svelte',
      './pro-form/ProFormKarpenterNodepoolConsolidationPolicy.svelte',
      './pro-form/ProFormThanosCompactorDownsamplingRetentionPolicy.svelte',
      './pro-form/ProFormOpenfgaTupleAuthorizationModelPolicy.svelte',
    ]) {
      expect(readFileSync(resolve(HERE, rel), 'utf8')).not.toContain('<style');
    }

    expect(ProForm).toBeTruthy();
    expect(ProFormKarpenterNodepoolConsolidationPolicy).toBeTruthy();
    expect(ProFormThanosCompactorDownsamplingRetentionPolicy).toBeTruthy();
    expect(ProFormOpenfgaTupleAuthorizationModelPolicy).toBeTruthy();

    const onKarpenterChange = vi.fn();
    render(KarpenterNodepoolConsolidationPolicyInput, { onchange: onKarpenterChange });
    expect(
      screen.getByTestId('svadmin-karpenter-nodepool-consolidation-posture-badge').textContent,
    ).toContain('KARPENTER POOL HARDENED');
    await fireEvent.click(
      screen.getByTestId(
        'svadmin-karpenter-nodepool-consolidation-preset-Unbounded Node Churn / Disabled PDB & Spot-Only Starvation Risk',
      ),
    );
    expect(onKarpenterChange).toHaveBeenCalled();
    expect(
      screen.getByTestId('svadmin-karpenter-nodepool-consolidation-posture-badge').textContent,
    ).toContain('CHURN / PDB BYPASS RISK');

    render(ThanosCompactorDownsamplingRetentionPolicyInput);
    expect(
      screen.getByTestId('svadmin-thanos-compactor-downsampling-posture-badge').textContent,
    ).toContain('THANOS COMPACTOR HARDENED');

    render(OpenfgaTupleAuthorizationModelPolicyInput);
    expect(
      screen.getByTestId('svadmin-openfga-tuple-authorization-model-posture-badge').textContent,
    ).toContain('OPENFGA REBAC HARDENED');
  });
});
