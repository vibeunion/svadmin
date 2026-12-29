import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CiliumTetragonEbpfEnforcementPolicyInput, {
  inspectCiliumTetragonEbpfEnforcementPolicySpec,
} from './CiliumTetragonEbpfEnforcementPolicyInput.svelte';
import CockroachdbMultiRegionSurvivalGoalPolicyInput, {
  inspectCockroachdbMultiRegionSurvivalGoalPolicySpec,
} from './CockroachdbMultiRegionSurvivalGoalPolicyInput.svelte';
import ProForm from './pro-form/ProForm.svelte';
import ProFormCiliumTetragonEbpfEnforcementPolicy from './pro-form/ProFormCiliumTetragonEbpfEnforcementPolicy.svelte';
import ProFormCockroachdbMultiRegionSurvivalGoalPolicy from './pro-form/ProFormCockroachdbMultiRegionSurvivalGoalPolicy.svelte';
import ProFormVllmPagedAttentionKvCachePolicy from './pro-form/ProFormVllmPagedAttentionKvCachePolicy.svelte';
import VllmPagedAttentionKvCachePolicyInput, {
  inspectVllmPagedAttentionKvCachePolicySpec,
} from './VllmPagedAttentionKvCachePolicyInput.svelte';

const HERE = dirname(fileURLToPath(import.meta.url));
const ANATOMY_DIR = resolve(HERE, '../styles/anatomy');

afterEach(() => {
  cleanup();
});

function readAnatomy(name: string): string {
  return readFileSync(resolve(ANATOMY_DIR, name), 'utf8');
}

describe('Horizon-75 all-7 anatomy custom CSS sub-15KB (>90% cumulative) retirement & vLLM / CockroachDB / Tetragon ProForm parity', () => {
  it('retires 18 redundant custom CSS rules & raw @keyframes (-3,437 B) across all 7/7 @svadmin/ui anatomy stylesheets below 15 KB onto Tailwind CSS v4', () => {
    const actionsCss = readAnatomy('actions-and-badges.css');
    const activityCss = readAnatomy('activity-and-auth.css');
    const contentCss = readAnatomy('content-and-metrics.css');
    const inputsCss = readAnatomy('inputs-and-dialogs.css');
    const pickersCss = readAnatomy('pickers-and-navigation.css');
    const selectionCss = readAnatomy('selection-and-menus.css');
    const shellCss = readAnatomy('shell-and-panels.css');

    expect(actionsCss).not.toContain('[data-slot="input"]:focus-visible');
    expect(activityCss).not.toContain('min-height: 7rem;');
    expect(activityCss).not.toContain('transition: all 100ms cubic-bezier(0, 0, 1, 1);');
    expect(contentCss).not.toContain('.sidebar-menu-item-active::before');
    expect(contentCss).not.toContain('width: min(100%, var(--svadmin-content-width));');
    expect(inputsCss).not.toContain('.svadmin-sidebar-content-expanded, .svadmin-sidebar-content-collapsed { min-width: 0; }');
    expect(inputsCss).not.toContain('max-width: min(var(--svadmin-modal-width, 520px)');
    expect(pickersCss).not.toContain('.svadmin-date-range-trigger');
    expect(selectionCss).not.toContain('.svadmin-checkbox {');
    expect(selectionCss).not.toContain('data:image/svg+xml');
    expect(shellCss).not.toContain('@keyframes svadmin-skeleton-shimmer');
    expect(shellCss).not.toContain('@keyframes svadmin-input-loading');
    expect(shellCss).not.toContain('@keyframes svadmin-submenu-expand');
    expect(shellCss).not.toContain('grid-template-rows: auto minmax(0, 1fr) auto;');

    const totalBytes =
      Buffer.byteLength(actionsCss) +
      Buffer.byteLength(activityCss) +
      Buffer.byteLength(contentCss) +
      Buffer.byteLength(inputsCss) +
      Buffer.byteLength(pickersCss) +
      Buffer.byteLength(selectionCss) +
      Buffer.byteLength(shellCss);
    expect(totalBytes).toBeLessThanOrEqual(15_000);
  });

  it('audits vLLM PagedAttention KV-cache, CockroachDB multi-region survival-goal & Cilium Tetragon eBPF enforcement specs with prototype safety', () => {
    const vllmOk = inspectVllmPagedAttentionKvCachePolicySpec(
      'engineProfile=vllm-deepseek-r1-prod; kvCacheDtype=fp8_e4m3; gpuMemoryUtilizationPct=90; blockSizeTokens=16; maxNumBatchedTokens=16384; prefixCachingHashAlgo=sha256; enforceTenantLoraIsolation=true',
    );
    expect(vllmOk.valid).toBe(true);
    expect(vllmOk.posture).toBe('paged-kvcache-sha256-tenant-isolated-hardened');

    const vllmRisk = inspectVllmPagedAttentionKvCachePolicySpec(
      'engineProfile=vllm-shared-unisolated; kvCacheDtype=auto; gpuMemoryUtilizationPct=98; blockSizeTokens=16; maxNumBatchedTokens=98304; prefixCachingHashAlgo=builtin; enforceTenantLoraIsolation=false',
    );
    expect(vllmRisk.posture).toBe('kv-preemption-thrash-or-cross-tenant-prefix-bleed-risk');
    expect(inspectVllmPagedAttentionKvCachePolicySpec('__proto__=polluted').valid).toBe(false);

    const crdbOk = inspectCockroachdbMultiRegionSurvivalGoalPolicySpec(
      'databaseName=ledger_global_prod; survivalGoal=region; numRegions=3; replicationFactor=5; closedTimestampTargetMs=3000; followerReadStalenessSec=5; requireSuperRegionDataDomicile=true',
    );
    expect(crdbOk.valid).toBe(true);
    expect(crdbOk.posture).toBe('region-survival-domicile-closedts-hardened');

    const crdbRisk = inspectCockroachdbMultiRegionSurvivalGoalPolicySpec(
      'databaseName=payments_unpinned_legacy; survivalGoal=region; numRegions=2; replicationFactor=3; closedTimestampTargetMs=30000; followerReadStalenessSec=60; requireSuperRegionDataDomicile=false',
    );
    expect(crdbRisk.posture).toBe('quorum-loss-under-region-failure-or-domicile-leak-risk');
    expect(inspectCockroachdbMultiRegionSurvivalGoalPolicySpec('constructor=bad').valid).toBe(false);

    const tetragonOk = inspectCiliumTetragonEbpfEnforcementPolicySpec(
      'tracingPolicyName=tp-priv-esc-kprobe-prod; enforcementAction=Sigkill; ringBufferSizeMb=64; sigkillRateLimitPerMin=60; kprobeBinaryAllowlistCount=12; enforceNamespacePodSelector=true',
    );
    expect(tetragonOk.valid).toBe(true);
    expect(tetragonOk.posture).toBe('kprobe-sigkill-ringbuf-scoped-hardened');

    const tetragonRisk = inspectCiliumTetragonEbpfEnforcementPolicySpec(
      'tracingPolicyName=tp-unscoped-global-kill; enforcementAction=Sigkill; ringBufferSizeMb=4; sigkillRateLimitPerMin=5000; kprobeBinaryAllowlistCount=128; enforceNamespacePodSelector=false',
    );
    expect(tetragonRisk.posture).toBe('unscoped-cluster-sigkill-storm-or-ringbuf-drop-risk');
    expect(inspectCiliumTetragonEbpfEnforcementPolicySpec('prototype=bad').valid).toBe(false);
  });

  it('renders interactive vLLM, CockroachDB & Cilium Tetragon controls with zero <style> blocks and registers ProForm wrappers cleanly', async () => {
    for (const rel of [
      './VllmPagedAttentionKvCachePolicyInput.svelte',
      './CockroachdbMultiRegionSurvivalGoalPolicyInput.svelte',
      './CiliumTetragonEbpfEnforcementPolicyInput.svelte',
      './pro-form/ProFormVllmPagedAttentionKvCachePolicy.svelte',
      './pro-form/ProFormCockroachdbMultiRegionSurvivalGoalPolicy.svelte',
      './pro-form/ProFormCiliumTetragonEbpfEnforcementPolicy.svelte',
    ]) {
      expect(readFileSync(resolve(HERE, rel), 'utf8')).not.toContain('<style');
    }

    expect(ProForm).toBeTruthy();
    expect(ProFormVllmPagedAttentionKvCachePolicy).toBeTruthy();
    expect(ProFormCockroachdbMultiRegionSurvivalGoalPolicy).toBeTruthy();
    expect(ProFormCiliumTetragonEbpfEnforcementPolicy).toBeTruthy();

    const onVllmChange = vi.fn();
    render(VllmPagedAttentionKvCachePolicyInput, { onchange: onVllmChange });
    expect(screen.getByTestId('svadmin-vllm-paged-attention-posture-badge').textContent).toContain(
      'VLLM KVCACHE HARDENED',
    );
    await fireEvent.click(
      screen.getByTestId(
        'svadmin-vllm-paged-attention-preset-98% VRAM Preemption Thrash & Cross-Tenant Prefix Bleed Risk',
      ),
    );
    expect(onVllmChange).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('svadmin-vllm-paged-attention-posture-badge').textContent).toContain(
      'PREEMPTION / PREFIX RISK',
    );

    const onCrdbChange = vi.fn();
    render(CockroachdbMultiRegionSurvivalGoalPolicyInput, { onchange: onCrdbChange });
    expect(screen.getByTestId('svadmin-cockroachdb-survival-posture-badge').textContent).toContain(
      'CRDB SURVIVAL HARDENED',
    );
    await fireEvent.click(
      screen.getByTestId('svadmin-cockroachdb-survival-preset-ZONE Survival & 8s Closed-Timestamp Watch'),
    );
    expect(onCrdbChange).toHaveBeenCalledTimes(1);

    const onTetragonChange = vi.fn();
    render(CiliumTetragonEbpfEnforcementPolicyInput, { onchange: onTetragonChange });
    expect(screen.getByTestId('svadmin-tetragon-ebpf-posture-badge').textContent).toContain(
      'TETRAGON EBPF HARDENED',
    );
    await fireEvent.click(
      screen.getByTestId(
        'svadmin-tetragon-ebpf-preset-Unscoped Cluster-Wide Sigkill Storm & 4MB RingBuf Drop Risk',
      ),
    );
    expect(onTetragonChange).toHaveBeenCalledTimes(1);
  });
});
