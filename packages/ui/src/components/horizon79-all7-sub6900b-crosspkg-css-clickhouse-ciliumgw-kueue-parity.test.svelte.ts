import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CiliumGatewayMtlsExtAuthzPolicyInput, {
  inspectCiliumGatewayMtlsExtAuthzPolicySpec,
} from './CiliumGatewayMtlsExtAuthzPolicyInput.svelte';
import ClickhouseMergetreeTieredTtlZeroCopyPolicyInput, {
  inspectClickhouseMergetreeTieredTtlZeroCopyPolicySpec,
} from './ClickhouseMergetreeTieredTtlZeroCopyPolicyInput.svelte';
import KueueClusterQueueGpuCohortPreemptionPolicyInput, {
  inspectKueueClusterQueueGpuCohortPreemptionPolicySpec,
} from './KueueClusterQueueGpuCohortPreemptionPolicyInput.svelte';
import ProForm from './pro-form/ProForm.svelte';
import ProFormCiliumGatewayMtlsExtAuthzPolicy from './pro-form/ProFormCiliumGatewayMtlsExtAuthzPolicy.svelte';
import ProFormClickhouseMergetreeTieredTtlZeroCopyPolicy from './pro-form/ProFormClickhouseMergetreeTieredTtlZeroCopyPolicy.svelte';
import ProFormKueueClusterQueueGpuCohortPreemptionPolicy from './pro-form/ProFormKueueClusterQueueGpuCohortPreemptionPolicy.svelte';

const HERE = dirname(fileURLToPath(import.meta.url));
const ANATOMY_DIR = resolve(HERE, '../styles/anatomy');
const REPO_ROOT = resolve(HERE, '../../../..');

afterEach(() => {
  cleanup();
});

describe('Horizon-79 All-7 sub-6.9KB (>95.6% cumulative retirement) anatomy CSS + cross-package Enterprise/Surface/Editor/Flow Tailwind v4 migration & ClickHouse / Cilium Gateway / Kueue ProForm parity', () => {
  it('drives all 7 modular anatomy stylesheets below 6,900 B total (>95.6% cumulative reduction from 158,079 B) and retires cross-package custom CSS across enterprise-components.css, surface styles/editor, editor.css & flow.css', () => {
    const expectedMax: Record<string, number> = {
      'actions-and-badges.css': 360,
      'activity-and-auth.css': 650,
      'content-and-metrics.css': 1562,
      'inputs-and-dialogs.css': 1305,
      'pickers-and-navigation.css': 492,
      'selection-and-menus.css': 608,
      'shell-and-panels.css': 1932,
    };
    let totalBytes = 0;
    for (const [name, cap] of Object.entries(expectedMax)) {
      const content = readFileSync(resolve(ANATOMY_DIR, name), 'utf8');
      const byteLen = Buffer.byteLength(content, 'utf8');
      expect(byteLen, name).toBeLessThanOrEqual(cap);
      totalBytes += byteLen;
    }
    expect(totalBytes).toBeLessThan(6900);
    expect(1 - totalBytes / 158079).toBeGreaterThan(0.956);

    const shellCss = readFileSync(resolve(ANATOMY_DIR, 'shell-and-panels.css'), 'utf8');
    expect(shellCss).not.toContain('svadmin-skeleton-pulse');
    expect(readFileSync(resolve(HERE, './ui/skeleton/skeleton.svelte'), 'utf8')).toContain(
      'animate-sv-skeleton-pulse',
    );

    const activityCss = readFileSync(resolve(ANATOMY_DIR, 'activity-and-auth.css'), 'utf8');
    expect(activityCss).not.toContain('data-svadmin-skip-link');
    expect(activityCss).not.toContain('--svadmin-nav-afg');
    expect(readFileSync(resolve(HERE, './Layout.svelte'), 'utf8')).toContain(
      '-translate-y-[calc(100%+var(--svadmin-space-4))]',
    );

    const enterpriseCss = readFileSync(
      resolve(REPO_ROOT, 'packages/ui-enterprise/styles/enterprise-components.css'),
      'utf8',
    );
    expect(Buffer.byteLength(enterpriseCss, 'utf8')).toBeLessThanOrEqual(240);
    expect(enterpriseCss).not.toContain('table-header-group');
    expect(
      readFileSync(
        resolve(REPO_ROOT, 'packages/ui-enterprise/src/components/PrintableReportLayout.svelte'),
        'utf8',
      ),
    ).toContain('print:[&_thead]:table-header-group');

    const surfaceCss = readFileSync(resolve(REPO_ROOT, 'packages/surface/src/styles.css'), 'utf8');
    expect(Buffer.byteLength(surfaceCss, 'utf8')).toBeLessThanOrEqual(1100);

    const surfaceEditorCss = readFileSync(
      resolve(REPO_ROOT, 'packages/surface/src/styles/editor.css'),
      'utf8',
    );
    expect(Buffer.byteLength(surfaceEditorCss, 'utf8')).toBeLessThanOrEqual(1300);
    expect(surfaceEditorCss).not.toContain('--svsurface-colors-background');

    const editorCss = readFileSync(
      resolve(REPO_ROOT, 'packages/editor/src/styles/editor.css'),
      'utf8',
    );
    expect(Buffer.byteLength(editorCss, 'utf8')).toBeLessThanOrEqual(480);

    const flowCss = readFileSync(resolve(REPO_ROOT, 'packages/flow/src/flow.css'), 'utf8');
    expect(Buffer.byteLength(flowCss, 'utf8')).toBeLessThanOrEqual(1230);
  });

  it('validates ClickHouse MergeTree tiered TTL, Cilium Gateway mTLS ExtAuthz, and Kueue ClusterQueue GPU cohort policy specs with prototype-pollution protection and zero <style> blocks', async () => {
    for (const rel of [
      './ClickhouseMergetreeTieredTtlZeroCopyPolicyInput.svelte',
      './CiliumGatewayMtlsExtAuthzPolicyInput.svelte',
      './KueueClusterQueueGpuCohortPreemptionPolicyInput.svelte',
      './pro-form/ProFormClickhouseMergetreeTieredTtlZeroCopyPolicy.svelte',
      './pro-form/ProFormCiliumGatewayMtlsExtAuthzPolicy.svelte',
      './pro-form/ProFormKueueClusterQueueGpuCohortPreemptionPolicy.svelte',
    ]) {
      const src = readFileSync(resolve(HERE, rel), 'utf8');
      expect(src).not.toContain('<style');
      expect(src.split('\n').length).toBeLessThan(800);
    }

    expect(
      inspectClickhouseMergetreeTieredTtlZeroCopyPolicySpec(
        'clusterStoragePolicy=ch-otel-nvme-s3-prod; engineFamily=replicated_mergetree; hotNvmeMoveFactor=0.15; keeperSessionTimeoutMs=30000; maxBackgroundMerges=16; allowRemoteFsZeroCopyReplication=false; enforceTenantRowPolicy=true',
      ).posture,
    ).toBe('clickhouse-mergetree-tiered-ttl-keeper-no-zerocopy-hardened');
    expect(
      inspectClickhouseMergetreeTieredTtlZeroCopyPolicySpec(
        'clusterStoragePolicy=__proto__; engineFamily=replicated_mergetree; hotNvmeMoveFactor=0.15; keeperSessionTimeoutMs=30000; maxBackgroundMerges=16; allowRemoteFsZeroCopyReplication=false; enforceTenantRowPolicy=true',
      ).valid,
    ).toBe(false);

    expect(
      inspectCiliumGatewayMtlsExtAuthzPolicySpec(
        'gatewayListenerProfile=cilium-gw-ai-ingress-prod; clientTlsMode=strict_spiffe_mtls; extAuthzTimeoutMs=250; maxHttp2RapidResetPerMin=120; failureModeAllow=false; sanitizeXfccHeader=true',
      ).posture,
    ).toBe('cilium-gateway-spiffe-mtls-failclosed-extauthz-hardened');
    expect(
      inspectCiliumGatewayMtlsExtAuthzPolicySpec(
        'gatewayListenerProfile=constructor; clientTlsMode=strict_spiffe_mtls; extAuthzTimeoutMs=250; maxHttp2RapidResetPerMin=120; failureModeAllow=false; sanitizeXfccHeader=true',
      ).valid,
    ).toBe(false);

    expect(
      inspectKueueClusterQueueGpuCohortPreemptionPolicySpec(
        'clusterQueueCohort=kueue-h200-training-prod; reclaimWithinCohort=LowerPriority; maxBorrowingLimitPct=40; waitForPodsReadyTimeoutSec=300; fairSharingWeight=100; requireTopologyAwareTasDomain=true',
      ).posture,
    ).toBe('kueue-tas-gang-fairshare-bounded-borrowing-hardened');
    expect(
      inspectKueueClusterQueueGpuCohortPreemptionPolicySpec(
        'clusterQueueCohort=prototype; reclaimWithinCohort=LowerPriority; maxBorrowingLimitPct=40; waitForPodsReadyTimeoutSec=300; fairSharingWeight=100; requireTopologyAwareTasDomain=true',
      ).valid,
    ).toBe(false);

    const onChangeCh = vi.fn();
    render(ClickhouseMergetreeTieredTtlZeroCopyPolicyInput, { onchange: onChangeCh });
    expect(screen.getByTestId('svadmin-clickhouse-mergetree-ttl-posture-badge').textContent).toContain(
      'CLICKHOUSE TIERED HARDENED',
    );
    await fireEvent.input(screen.getByTestId('svadmin-clickhouse-mergetree-ttl-input-field'), {
      target: {
        value:
          'clusterStoragePolicy=ch-legacy-unsafe; engineFamily=replicated_mergetree; hotNvmeMoveFactor=0.02; keeperSessionTimeoutMs=8000; maxBackgroundMerges=64; allowRemoteFsZeroCopyReplication=true; enforceTenantRowPolicy=false',
      },
    });
    expect(onChangeCh).toHaveBeenCalled();
    expect(screen.getByTestId('svadmin-clickhouse-mergetree-ttl-posture-badge').textContent).toContain(
      'ZERO-COPY / ROW POLICY RISK',
    );

    render(CiliumGatewayMtlsExtAuthzPolicyInput);
    expect(screen.getByTestId('svadmin-cilium-gateway-mtls-posture-badge').textContent).toContain(
      'CILIUM GATEWAY HARDENED',
    );

    render(KueueClusterQueueGpuCohortPreemptionPolicyInput);
    expect(screen.getByTestId('svadmin-kueue-gpu-cohort-posture-badge').textContent).toContain(
      'KUEUE GPU COHORT HARDENED',
    );

    cleanup();
    render(ProForm, {
      submitter: false,
      children: (() => {}) as never,
    });
    expect(ProFormClickhouseMergetreeTieredTtlZeroCopyPolicy).toBeTruthy();
    expect(ProFormCiliumGatewayMtlsExtAuthzPolicy).toBeTruthy();
    expect(ProFormKueueClusterQueueGpuCohortPreemptionPolicy).toBeTruthy();
  });
});
