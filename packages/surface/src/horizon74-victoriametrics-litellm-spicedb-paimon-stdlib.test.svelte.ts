import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderExtendedSurfaceWidgetMarkup } from './codegen-extra-widgets.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import { summarizeH65EnterpriseWidget } from './openui-consumer-h65-lines.js';
import { createOpenUIFunctionRegistry } from './openui-lang-v1.js';
import { ALL_EXTENDED_STDLIB_FUNCTIONS } from './openui-stdlib-barrel.js';
import {
  litellmFallbackBudgetPolicyVerdictOpenUI,
  litellmRouterCooldownSpendVerdictOpenUI,
  maritzJarrettMedianStdErrorValueOpenUI,
  paimonChangelogCompactionVerdictOpenUI,
  spicedbCaveatQuantizationPolicyVerdictOpenUI,
  spicedbDispatchQuantizationVerdictOpenUI,
  victoriametricsChurnIndexdbVerdictOpenUI,
  victoriametricsRetentionPolicyVerdictOpenUI,
} from './openui-victoriametrics-litellm-spicedb-paimon-stdlib.js';
import { parseOpenUIArbitraryProgram } from './openui.js';
import { createOpenUIChatRenderCatalog, createRichSurfaceCatalog } from './rich.js';
import type { SurfacePolicy } from './types.js';
import {
  computeApachePaimonChangelogCompactionSummary,
  computeLitellmProxyRouterCooldownSpendSummary,
  computeSpicedbDispatchCacheQuantizationSummary,
  computeVictoriametricsVmstorageChurnIndexdbSummary,
} from './victoriametrics-litellm-spicedb-paimon-definitions.js';

const TEST_POLICY: SurfacePolicy = { resources: {} };

afterEach(() => {
  cleanup();
});

describe('Horizon-74 OpenUI 263-Rich / 254-Chat dual-surface widgets & 469-function zero-eval stdlib', () => {
  it('registers 263 rich widgets, 254 chat widgets, and 469 zero-eval stdlib functions including Maritz-Jarrett median standard error', () => {
    const rich = createRichSurfaceCatalog();
    const chat = createOpenUIChatRenderCatalog();
    expect(rich.widgets.length).toBeGreaterThanOrEqual(263);
    expect(chat.widgets.length).toBeGreaterThanOrEqual(254);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(469);

    expect(victoriametricsChurnIndexdbVerdictOpenUI(7.4, 4.1, 2)).toBe(
      'VICTORIAMETRICS-VMSTORAGE-FAST',
    );
    expect(victoriametricsChurnIndexdbVerdictOpenUI(22, 8, 5)).toBe(
      'ELEVATED-CHURN-OR-INDEXDB-MISS-WATCH',
    );
    expect(victoriametricsChurnIndexdbVerdictOpenUI(52, 38, 140)).toBe(
      'HIGH-CARDINALITY-OOM-OR-SLOW-INSERT-RISK',
    );

    expect(litellmRouterCooldownSpendVerdictOpenUI(42.5, 0, 1180)).toBe(
      'LITELLM-ROUTER-SPEND-HEALTHY',
    );
    expect(litellmRouterCooldownSpendVerdictOpenUI(75, 1, 1500)).toBe(
      'BUDGET-BURN-OR-PARTIAL-COOLDOWN-WATCH',
    );
    expect(litellmRouterCooldownSpendVerdictOpenUI(98, 4, 9200)).toBe(
      'BUDGET-EXHAUSTION-OR-COOLDOWN-CASCADE-RISK',
    );

    expect(spicedbDispatchQuantizationVerdictOpenUI(94.8, 4200, 5.6)).toBe(
      'SPICEDB-DISPATCH-ZEDTOKEN-FAST',
    );
    expect(spicedbDispatchQuantizationVerdictOpenUI(76, 12000, 10)).toBe(
      'CACHE-MISS-OR-QUANTIZATION-WINDOW-WATCH',
    );
    expect(spicedbDispatchQuantizationVerdictOpenUI(42, 45000, 190)).toBe(
      'DISPATCH-STORM-OR-NEW-ENEMY-STALENESS-RISK',
    );

    expect(paimonChangelogCompactionVerdictOpenUI(3, 4.5, 6.8)).toBe(
      'PAIMON-LSM-CHANGELOG-FRESH',
    );
    expect(paimonChangelogCompactionVerdictOpenUI(7, 50, 10)).toBe(
      'SORTED-RUN-GROWTH-OR-CHANGELOG-LAG-WATCH',
    );
    expect(paimonChangelogCompactionVerdictOpenUI(16, 240, 52)).toBe(
      'WRITE-STALL-BACKPRESSURE-OR-MANIFEST-BLOAT-RISK',
    );

    expect(
      victoriametricsRetentionPolicyVerdictOpenUI(
        'vmClusterName=vmcluster-telemetry-prod; retentionPeriodMonths=18; downsample5mAfterDays=14; downsample1hAfterDays=90; dedupMinScrapeIntervalSec=15; maxUniqueTimeseriesPerTenant=2000000; denyHighCardinalityLabelDropEnforced=true',
      ),
    ).toBe('VICTORIAMETRICS-HARDENED');
    expect(victoriametricsRetentionPolicyVerdictOpenUI('__proto__=bad')).toBe(
      'INVALID-VICTORIAMETRICS-SPEC',
    );

    expect(
      litellmFallbackBudgetPolicyVerdictOpenUI(
        'routerGroup=frontier-reasoning-tier; routingStrategy=latency-based-routing-v2; maxBudgetUsdPerDay=500; rpmLimitPerKey=1200; cooldownTimeSec=60; numRetriesCap=2; blockPromptCachingCrossTenantLeak=true',
      ),
    ).toBe('LITELLM-ROUTER-HARDENED');

    expect(
      spicedbCaveatQuantizationPolicyVerdictOpenUI(
        'datastoreEngine=cockroachdb; quantizationIntervalSec=5; followerReadDelaySec=4; maxCaveatExpressionBytes=2048; dispatchChunkSize=100; zedTokenFullConsistencyOnWrite=true',
      ),
    ).toBe('SPICEDB-ZANZIBAR-HARDENED');

    // Maritz & Jarrett (1978): zero on constant series, translation invariant & scale equivariant
    expect(maritzJarrettMedianStdErrorValueOpenUI([25, 25, 25, 25, 25])).toBe(0);
    const baseSe = maritzJarrettMedianStdErrorValueOpenUI([10, 20, 30, 40, 50], undefined, 6);
    const scaledSe = maritzJarrettMedianStdErrorValueOpenUI([120, 140, 160, 180, 200], undefined, 6);
    expect(baseSe).toBeGreaterThan(7);
    expect(scaledSe).toBeCloseTo(baseSe * 2, 4);
    // Robust resistance on 9-point sample with extreme outlier 10000 (~379.9) vs classical SD/sqrt(n) > 1100
    const outlierSe = maritzJarrettMedianStdErrorValueOpenUI(
      [{ v: 10 }, { v: 11 }, { v: 12 }, { v: 13 }, { v: 14 }, { v: 15 }, { v: 16 }, { v: 17 }, { v: 10000 }],
      'v',
      4,
    );
    expect(outlierSe).toBeGreaterThan(0.5);
    expect(outlierSe).toBeLessThan(400);
    expect(maritzJarrettMedianStdErrorValueOpenUI([{ v: 1 }, { v: 2 }], '__proto__')).toBe(0);

    const registry = createOpenUIFunctionRegistry(ALL_EXTENDED_STDLIB_FUNCTIONS);
    expect(registry.invoke('@VictoriametricsChurnIndexdbVerdict', [7.4, 4.1, 2])).toEqual({
      ok: true,
      value: 'VICTORIAMETRICS-VMSTORAGE-FAST',
    });
    expect(registry.invoke('@MaritzJarrettMedianStdErrorValue', [[25, 25, 25, 25, 25]])).toEqual({
      ok: true,
      value: 0,
    });
  });

  it('summarizes, code-generates, formats IM channel notifications, and renders OpenUI 1.x programs with $param & actionParam', async () => {
    const clusters = [
      {
        id: 'vm1',
        clusterVmstorageTenantShard: 'vmcluster-telemetry-prod :: tenant-1042',
        dailySeriesChurnPct: 7.4,
        indexdbCacheMissPct: 4.1,
        slowInsertsPerMin: 2,
        posture: 'low-churn-indexdb-cached-fast' as const,
      },
      {
        id: 'vm2',
        clusterVmstorageTenantShard: 'vmcluster-legacy :: unbounded-tenant',
        dailySeriesChurnPct: 68.5,
        indexdbCacheMissPct: 44.2,
        slowInsertsPerMin: 260,
        posture: 'high-cardinality-oom-or-slow-insert-risk' as const,
      },
    ];
    expect(computeVictoriametricsVmstorageChurnIndexdbSummary(clusters).churnOrOomRiskCount).toBe(
      1,
    );
    expect(
      computeLitellmProxyRouterCooldownSpendSummary([
        {
          id: 'll1',
          routerModelGroupTenant: 'unscoped-proxy :: public-key',
          dailySpendBurnPct: 112.4,
          cooldownDeploymentsCount: 4,
          fallbackLatencyP99Ms: 9800,
          posture: 'budget-exhaustion-or-all-deployments-cooled-risk',
        },
      ]).spendOrCooldownRiskCount,
    ).toBe(1);
    expect(
      computeSpicedbDispatchCacheQuantizationSummary([
        {
          id: 'sp1',
          namespaceRelationCaveatRoute: 'folder#admin_unbounded_caveat',
          dispatchCacheHitPct: 38.2,
          quantizationStalenessMs: 48000,
          caveatEvalLatencyP99Ms: 220,
          posture: 'dispatch-storm-or-new-enemy-staleness-risk',
        },
      ]).dispatchOrStalenessRiskCount,
    ).toBe(1);
    expect(
      computeApachePaimonChangelogCompactionSummary([
        {
          id: 'pm1',
          catalogDatabasePaimonTable: 'raw.cdc.uncompacted_paimon',
          lsmSortedRunsCount: 18,
          changelogProducerLagSec: 320,
          smallManifestFilesPct: 61.5,
          posture: 'write-stall-backpressure-or-manifest-bloat-risk',
        },
      ]).stallOrBloatRiskCount,
    ).toBe(1);

    const codegen = renderExtendedSurfaceWidgetMarkup(
      {
        id: 'vm_card',
        type: 'victoriametrics-vmstorage-churn-indexdb-card',
        props: { title: 'VictoriaMetrics Clusters', clusters },
      },
      '  ',
      'VictoriaMetrics Clusters',
    );
    expect(codegen?.join('\n')).toContain(
      'data-surface-widget="victoriametrics-vmstorage-churn-indexdb-card"',
    );
    expect(codegen?.join('\n')).not.toContain('<style');

    const channel = summarizeH65EnterpriseWidget(
      {
        id: 'vm_card',
        type: 'victoriametrics-vmstorage-churn-indexdb-card',
        props: { title: 'VictoriaMetrics Clusters', clusters },
      },
      'VictoriaMetrics Clusters',
    );
    expect(channel?.markdown).toContain('vmcluster-telemetry-prod');

    const catalog = createRichSurfaceCatalog();
    const program = [
      '$selectedVmShard = ""',
      '$vmAction = ""',
      'vmCard = VictoriametricsVmstorageChurnIndexdbCard("vmCard", {"title":"VictoriaMetrics Churn & IndexDB","param":"$selectedVmShard","actionLabel":"Enforce Series Limiter","actionParam":"$vmAction","clusters":[{"id":"vm1","clusterVmstorageTenantShard":"vmcluster-telemetry-prod :: tenant-1042","dailySeriesChurnPct":7.4,"indexdbCacheMissPct":4.1,"slowInsertsPerMin":2,"posture":"low-churn-indexdb-cached-fast"}]})',
      'llCard = LitellmProxyRouterCooldownSpendCard("llCard", {"title":"LiteLLM Router Cooldown & Spend","routers":[{"id":"ll1","routerModelGroupTenant":"frontier-reasoning-tier :: finops","dailySpendBurnPct":42.5,"cooldownDeploymentsCount":0,"fallbackLatencyP99Ms":1180,"posture":"spend-bounded-deployments-healthy"}]})',
      'spCard = SpicedbDispatchCacheQuantizationCard("spCard", {"title":"SpiceDB Dispatch & Quantization","namespaces":[{"id":"sp1","namespaceRelationCaveatRoute":"document#view_with_ip_caveat","dispatchCacheHitPct":94.8,"quantizationStalenessMs":4200,"caveatEvalLatencyP99Ms":5.6,"posture":"high-cache-hit-zedtoken-fenced-fast"}]})',
      'pmCard = ApachePaimonChangelogCompactionCard("pmCard", {"title":"Apache Paimon LSM Compaction","tables":[{"id":"pm1","catalogDatabasePaimonTable":"lakehouse_prod.realtime.orders_paimon","lsmSortedRunsCount":3,"changelogProducerLagSec":4.5,"smallManifestFilesPct":6.8,"posture":"lsm-compacted-lookup-changelog-fresh"}]})',
      'Stack("h74_ops_stack", [vmCard, llCard, spCard, pmCard], "Horizon 74 Ops", "column")',
    ].join('\n');

    const parsed = parseOpenUIArbitraryProgram(program, {
      catalog,
      policy: TEST_POLICY,
      final: true,
    });
    expect(parsed.spec).not.toBeNull();
    if (!parsed.spec) throw new Error('Expected parsed SurfaceSpec');

    const onParamChange = vi.fn();
    render(SurfaceRenderer, {
      spec: parsed.spec,
      paramBindings: parsed.paramBindings,
      catalog,
      policy: TEST_POLICY,
      onParamChange,
    });
    await fireEvent.click(screen.getByText('Enforce Series Limiter'));
    expect(onParamChange).toHaveBeenCalled();
  });
});
