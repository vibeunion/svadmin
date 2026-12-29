import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import LitellmProxyFallbackSpendBudgetPolicyInput, {
  inspectLitellmProxyFallbackSpendBudgetPolicySpec,
} from './LitellmProxyFallbackSpendBudgetPolicyInput.svelte';
import ProForm from './pro-form/ProForm.svelte';
import ProFormLitellmProxyFallbackSpendBudgetPolicy from './pro-form/ProFormLitellmProxyFallbackSpendBudgetPolicy.svelte';
import ProFormSpicedbZanzibarCaveatQuantizationPolicy from './pro-form/ProFormSpicedbZanzibarCaveatQuantizationPolicy.svelte';
import ProFormVictoriaMetricsClusterRetentionDownsamplingPolicy from './pro-form/ProFormVictoriaMetricsClusterRetentionDownsamplingPolicy.svelte';
import SpicedbZanzibarCaveatQuantizationPolicyInput, {
  inspectSpicedbZanzibarCaveatQuantizationPolicySpec,
} from './SpicedbZanzibarCaveatQuantizationPolicyInput.svelte';
import VictoriaMetricsClusterRetentionDownsamplingPolicyInput, {
  inspectVictoriaMetricsClusterRetentionDownsamplingPolicySpec,
} from './VictoriaMetricsClusterRetentionDownsamplingPolicyInput.svelte';

const HERE = dirname(fileURLToPath(import.meta.url));
const ANATOMY_DIR = resolve(HERE, '../styles/anatomy');

afterEach(() => {
  cleanup();
});

function readAnatomy(name: string): string {
  return readFileSync(resolve(ANATOMY_DIR, name), 'utf8');
}

describe('Horizon-74 all-7 anatomy custom CSS sub-18KB retirement & VictoriaMetrics / LiteLLM / SpiceDB ProForm parity', () => {
  it('retires 31 custom CSS rules & duplicate @keyframes (-16,502 B) across all 7/7 @svadmin/ui anatomy stylesheets below 18 KB onto Tailwind CSS v4', () => {
    const actionsCss = readAnatomy('actions-and-badges.css');
    const selectionCss = readAnatomy('selection-and-menus.css');
    const inputsCss = readAnatomy('inputs-and-dialogs.css');
    const contentCss = readAnatomy('content-and-metrics.css');
    const activityCss = readAnatomy('activity-and-auth.css');
    const pickersCss = readAnatomy('pickers-and-navigation.css');
    const shellCss = readAnatomy('shell-and-panels.css');

    expect(actionsCss).not.toContain('outline-offset: var(--svadmin-focus-offset)');
    expect(selectionCss).not.toContain(':is(.svadmin-popover-content, .svadmin-dropdown-content');
    expect(inputsCss).not.toContain('[data-svadmin-form-field]');
    expect(inputsCss).not.toContain('dialog.svadmin-dialog-content');
    expect(contentCss).not.toContain('letter-spacing: 0; text-transform: none;');
    expect(activityCss).not.toContain('[data-svadmin-table-row][data-state="selected"]');
    expect(activityCss).not.toContain('.svadmin-top-navigation__item.is-active');
    expect(pickersCss).not.toContain('.svadmin-color-picker__trigger');
    expect(pickersCss).not.toContain('.svadmin-tags-input');
    expect(shellCss).not.toContain('@keyframes svadmin-page-enter');
    expect(shellCss).not.toContain('@keyframes svadmin-tooltip-enter');
    expect(shellCss).not.toContain('.sidebar-menu-item-active svg');

    const totalBytes =
      Buffer.byteLength(actionsCss) +
      Buffer.byteLength(selectionCss) +
      Buffer.byteLength(inputsCss) +
      Buffer.byteLength(contentCss) +
      Buffer.byteLength(activityCss) +
      Buffer.byteLength(pickersCss) +
      Buffer.byteLength(shellCss);
    expect(totalBytes).toBeLessThanOrEqual(18_500);
  });

  it('audits VictoriaMetrics vmstorage retention, LiteLLM router spend/cooldown & SpiceDB Zanzibar caveat/quantization specs with prototype safety', () => {
    const vmOk = inspectVictoriaMetricsClusterRetentionDownsamplingPolicySpec(
      'vmClusterName=vmcluster-telemetry-prod; retentionPeriodMonths=18; downsample5mAfterDays=14; downsample1hAfterDays=90; dedupMinScrapeIntervalSec=15; maxUniqueTimeseriesPerTenant=2000000; denyHighCardinalityLabelDropEnforced=true',
    );
    expect(vmOk.valid).toBe(true);
    expect(vmOk.posture).toBe('tiered-retention-dedup-cardinality-hardened');

    const vmRisk = inspectVictoriaMetricsClusterRetentionDownsamplingPolicySpec(
      'vmClusterName=vmcluster-legacy-unbounded; retentionPeriodMonths=60; downsample5mAfterDays=180; downsample1hAfterDays=60; dedupMinScrapeIntervalSec=0; maxUniqueTimeseriesPerTenant=50000000; denyHighCardinalityLabelDropEnforced=false',
    );
    expect(vmRisk.posture).toBe('cardinality-oom-or-disabled-dedup-downsample-risk');
    expect(inspectVictoriaMetricsClusterRetentionDownsamplingPolicySpec('__proto__=polluted').valid).toBe(
      false,
    );

    const litellmOk = inspectLitellmProxyFallbackSpendBudgetPolicySpec(
      'routerGroup=frontier-reasoning-tier; routingStrategy=latency-based-routing-v2; maxBudgetUsdPerDay=500; rpmLimitPerKey=1200; cooldownTimeSec=60; numRetriesCap=2; blockPromptCachingCrossTenantLeak=true',
    );
    expect(litellmOk.valid).toBe(true);
    expect(litellmOk.posture).toBe('bounded-spend-cooldown-tenant-cache-hardened');

    const litellmRisk = inspectLitellmProxyFallbackSpendBudgetPolicySpec(
      'routerGroup=unscoped-public-proxy; routingStrategy=simple-shuffle; maxBudgetUsdPerDay=250000; rpmLimitPerKey=250000; cooldownTimeSec=2; numRetriesCap=8; blockPromptCachingCrossTenantLeak=false',
    );
    expect(litellmRisk.posture).toBe('runaway-spend-retry-storm-or-cache-bleed-risk');
    expect(inspectLitellmProxyFallbackSpendBudgetPolicySpec('constructor=bad').valid).toBe(false);

    const spicedbOk = inspectSpicedbZanzibarCaveatQuantizationPolicySpec(
      'datastoreEngine=cockroachdb; quantizationIntervalSec=5; followerReadDelaySec=4; maxCaveatExpressionBytes=2048; dispatchChunkSize=100; zedTokenFullConsistencyOnWrite=true',
    );
    expect(spicedbOk.valid).toBe(true);
    expect(spicedbOk.posture).toBe('quantized-zedtoken-bounded-caveat-hardened');

    const spicedbRisk = inspectSpicedbZanzibarCaveatQuantizationPolicySpec(
      'datastoreEngine=mysql; quantizationIntervalSec=120; followerReadDelaySec=60; maxCaveatExpressionBytes=65536; dispatchChunkSize=800; zedTokenFullConsistencyOnWrite=false',
    );
    expect(spicedbRisk.posture).toBe('new-enemy-stale-zedtoken-or-caveat-dos-risk');
    expect(inspectSpicedbZanzibarCaveatQuantizationPolicySpec('prototype=bad').valid).toBe(false);
  });

  it('renders interactive VictoriaMetrics, LiteLLM & SpiceDB controls with zero <style> blocks and registers ProForm wrappers cleanly', async () => {
    for (const rel of [
      './VictoriaMetricsClusterRetentionDownsamplingPolicyInput.svelte',
      './LitellmProxyFallbackSpendBudgetPolicyInput.svelte',
      './SpicedbZanzibarCaveatQuantizationPolicyInput.svelte',
      './pro-form/ProFormVictoriaMetricsClusterRetentionDownsamplingPolicy.svelte',
      './pro-form/ProFormLitellmProxyFallbackSpendBudgetPolicy.svelte',
      './pro-form/ProFormSpicedbZanzibarCaveatQuantizationPolicy.svelte',
    ]) {
      expect(readFileSync(resolve(HERE, rel), 'utf8')).not.toContain('<style');
    }

    expect(ProForm).toBeTruthy();
    expect(ProFormVictoriaMetricsClusterRetentionDownsamplingPolicy).toBeTruthy();
    expect(ProFormLitellmProxyFallbackSpendBudgetPolicy).toBeTruthy();
    expect(ProFormSpicedbZanzibarCaveatQuantizationPolicy).toBeTruthy();

    const onVmChange = vi.fn();
    render(VictoriaMetricsClusterRetentionDownsamplingPolicyInput, { onchange: onVmChange });
    expect(
      screen.getByTestId('svadmin-victoriametrics-cluster-retention-posture-badge').textContent,
    ).toContain('VICTORIAMETRICS HARDENED');
    await fireEvent.click(
      screen.getByTestId(
        'svadmin-victoriametrics-cluster-retention-preset-Unbounded Cardinality OOM / Inverted Downsample & Zero Dedup Risk',
      ),
    );
    expect(onVmChange).toHaveBeenCalled();
    expect(
      screen.getByTestId('svadmin-victoriametrics-cluster-retention-posture-badge').textContent,
    ).toContain('CARDINALITY / DEDUP RISK');

    render(LitellmProxyFallbackSpendBudgetPolicyInput);
    expect(
      screen.getByTestId('svadmin-litellm-proxy-fallback-spend-posture-badge').textContent,
    ).toContain('LITELLM ROUTER HARDENED');

    render(SpicedbZanzibarCaveatQuantizationPolicyInput);
    expect(
      screen.getByTestId('svadmin-spicedb-zanzibar-caveat-posture-badge').textContent,
    ).toContain('SPICEDB ZANZIBAR HARDENED');
  });
});
