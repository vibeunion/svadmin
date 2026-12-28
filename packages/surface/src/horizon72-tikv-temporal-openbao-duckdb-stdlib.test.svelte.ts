import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderExtendedSurfaceWidgetMarkup } from './codegen-extra-widgets.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import { summarizeH65EnterpriseWidget } from './openui-consumer-h65-lines.js';
import { createOpenUIFunctionRegistry } from './openui-lang-v1.js';
import { ALL_EXTENDED_STDLIB_FUNCTIONS } from './openui-stdlib-barrel.js';
import {
  duckdbSpillBufferVerdictOpenUI,
  openbaoKmsAutounsealLeaseVerdictOpenUI,
  openbaoTransitSealPolicyVerdictOpenUI,
  rousseeuwCrouxQnScaleValueOpenUI,
  temporalHistoryShardStickyVerdictOpenUI,
  temporalShardHistoryPolicyVerdictOpenUI,
  tikvRaftstoreCoprocessorVerdictOpenUI,
  tikvRaftstoreSplitPolicyVerdictOpenUI,
} from './openui-tikv-temporal-openbao-duckdb-stdlib.js';
import { parseOpenUIArbitraryProgram } from './openui.js';
import { createOpenUIChatRenderCatalog, createRichSurfaceCatalog } from './rich.js';
import {
  computeDuckdbMotherduckSpillMemorySummary,
  computeOpenbaoKmsAutounsealLeaseSummary,
  computeTemporalHistoryShardStickySummary,
  computeTikvRaftstoreCoprocessorSplitSummary,
} from './tikv-temporal-openbao-duckdb-definitions.js';
import type { SurfacePolicy } from './types.js';

const TEST_POLICY: SurfacePolicy = { resources: {} };

afterEach(() => {
  cleanup();
});

describe('Horizon-72 OpenUI 255-Rich / 246-Chat dual-surface widgets & 453-function zero-eval stdlib', () => {
  it('registers 255 rich widgets, 246 chat widgets, and 453 zero-eval stdlib functions including Rousseeuw-Croux Qn scale', () => {
    const rich = createRichSurfaceCatalog();
    const chat = createOpenUIChatRenderCatalog();
    expect(rich.widgets.length).toBeGreaterThanOrEqual(255);
    expect(chat.widgets.length).toBeGreaterThanOrEqual(246);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(453);

    expect(tikvRaftstoreCoprocessorVerdictOpenUI(18.4, 42.5, 3)).toBe(
      'TIKV-RAFTSTORE-COPROCESSOR-BALANCED',
    );
    expect(tikvRaftstoreCoprocessorVerdictOpenUI(72, 400, 4)).toBe(
      'LARGE-REGION-OR-COPROCESSOR-SCAN-WATCH',
    );
    expect(tikvRaftstoreCoprocessorVerdictOpenUI(210, 6200, 80)).toBe(
      'HEARTBEAT-STORM-OR-COMPACTION-STALL-RISK',
    );

    expect(temporalHistoryShardStickyVerdictOpenUI(2480, 1.8, 0.4)).toBe(
      'TEMPORAL-HISTORY-SHARDS-HEALTHY',
    );
    expect(temporalHistoryShardStickyVerdictOpenUI(14000, 4, 1)).toBe(
      'EVENT-GROWTH-OR-STICKY-EVICTION-WATCH',
    );
    expect(temporalHistoryShardStickyVerdictOpenUI(42000, 28, 18)).toBe(
      'HISTORY-BLOB-LIMIT-OR-SHARD-LOCK-RISK',
    );

    expect(openbaoKmsAutounsealLeaseVerdictOpenUI(12, 45, 0)).toBe('OPENBAO-KMS-TRANSIT-CLEAN');
    expect(openbaoKmsAutounsealLeaseVerdictOpenUI(40, 200, 0)).toBe(
      'KEK-ROTATION-OR-LEASE-BURST-WATCH',
    );
    expect(openbaoKmsAutounsealLeaseVerdictOpenUI(15, 100, 2)).toBe(
      'SEAL-DEGRADED-OR-AUDIT-DROP-RISK',
    );

    expect(duckdbSpillBufferVerdictOpenUI(54.2, 0.8, 0)).toBe('DUCKDB-VECTORIZED-IN-MEMORY-FAST');
    expect(duckdbSpillBufferVerdictOpenUI(80, 10, 1)).toBe('SSD-TEMP-SPILL-OR-HTTPFS-WATCH');
    expect(duckdbSpillBufferVerdictOpenUI(95, 72, 24)).toBe('OOM-EVICTION-OR-SPILL-THRASH-RISK');

    expect(
      tikvRaftstoreSplitPolicyVerdictOpenUI(
        'keyspaceCluster=tidb-ledger-prod; regionSplitSizeMb=96; raftStoreThreads=4; hibernateRegions=true; coprocessorReadTimeoutMs=5000; flowControlHardPendingCompactionGb=256',
      ),
    ).toBe('TIKV-RAFTSTORE-HARDENED');
    expect(tikvRaftstoreSplitPolicyVerdictOpenUI('__proto__=bad')).toBe('INVALID-TIKV-SPEC');

    expect(
      temporalShardHistoryPolicyVerdictOpenUI(
        'namespacePool=payments-saga-prod; numHistoryShards=4096; maxHistoryEvents=10000; retentionDays=30; stickyScheduleToStartTimeoutSec=5; continueAsNewEnforced=true',
      ),
    ).toBe('TEMPORAL-SHARD-HARDENED');

    expect(
      openbaoTransitSealPolicyVerdictOpenUI(
        'mountRealm=transit/ledger-kek-prod; sealMode=kms-hsm; keyRotationDays=30; maxLeaseTtlHours=12; minDecryptionVersionPinned=true; auditDeviceFailClosed=true',
      ),
    ).toBe('OPENBAO-KMS-HARDENED');

    // Rousseeuw & Croux (1993) Qn on [1, 2, 3, 4, 5]: h=3, k=3rd pairwise diff of [1,1,1,1,2,2,2,3,3,4] => 1 * 2.21914 => 2.2191
    expect(rousseeuwCrouxQnScaleValueOpenUI([1, 2, 3, 4, 5])).toBe(2.2191);
    // 50%-breakdown resistance against gross outlier 1000 => sorted diffs [1,1,1,2,2,3,996,997,998,999] => 3rd diff is still 1 => 2.2191
    expect(
      rousseeuwCrouxQnScaleValueOpenUI(
        [{ v: 1 }, { v: 2 }, { v: 3 }, { v: 4 }, { v: 1000 }],
        'v',
        4,
      ),
    ).toBe(2.2191);
    expect(rousseeuwCrouxQnScaleValueOpenUI([{ v: 1 }], '__proto__')).toBe(0);

    const registry = createOpenUIFunctionRegistry(ALL_EXTENDED_STDLIB_FUNCTIONS);
    expect(registry.invoke('@TikvRaftstoreCoprocessorVerdict', [18.4, 42.5, 3])).toEqual({
      ok: true,
      value: 'TIKV-RAFTSTORE-COPROCESSOR-BALANCED',
    });
    expect(registry.invoke('@RousseeuwCrouxQnScaleValue', [[1, 2, 3, 4, 1000]])).toEqual({
      ok: true,
      value: 2.2191,
    });
  });

  it('summarizes, code-generates, formats IM channel notifications, and renders OpenUI 1.x programs with $param & actionParam', async () => {
    const stores = [
      {
        id: 's1',
        clusterStoreKeyspace: 'tidb-ledger-prod :: tikv-01 (96MB)',
        pendingCompactionGib: 18.4,
        coprocessorReadP99Ms: 42.5,
        unhibernatedHotRegionsCount: 3,
        posture: 'raftstore-hibernate-coprocessor-balanced' as const,
      },
      {
        id: 's2',
        clusterStoreKeyspace: 'legacy-kv :: tikv-09 (512MB)',
        pendingCompactionGib: 224.0,
        coprocessorReadP99Ms: 7400,
        unhibernatedHotRegionsCount: 92,
        posture: 'heartbeat-storm-or-compaction-stall-risk' as const,
      },
    ];
    expect(computeTikvRaftstoreCoprocessorSplitSummary(stores).stallOrHotspotRiskCount).toBe(1);
    expect(
      computeTemporalHistoryShardStickySummary([
        {
          id: 'n1',
          namespaceTaskQueueShardPool: 'legacy-wf :: 256 shards',
          maxEventHistoryLen: 44000,
          shardLockContentionPct: 31.5,
          stickyCacheTimeoutRatePct: 19.2,
          posture: 'history-blob-limit-or-shard-lock-risk',
        },
      ]).historyOrShardRiskCount,
    ).toBe(1);
    expect(
      computeOpenbaoKmsAutounsealLeaseSummary([
        {
          id: 'r1',
          clusterMountTransitRealm: 'openbao-legacy :: transit/shared',
          kekRotationAgeDays: 140,
          expiringLeasesBacklogCount: 6400,
          auditSinkDropsCount: 3,
          posture: 'seal-degraded-or-audit-drop-block-risk',
        },
      ]).sealOrAuditRiskCount,
    ).toBe(1);
    expect(
      computeDuckdbMotherduckSpillMemorySummary([
        {
          id: 'd1',
          ducklingCatalogDatabaseAttach: 'adhoc-bi :: md:clickstream_raw',
          bufferPoolUsedPct: 96.4,
          tempSpillGib: 84.5,
          parquetHttpfsRetriesPerMin: 28,
          posture: 'oom-buffer-eviction-or-spill-thrash-risk',
        },
      ]).spillOrOomRiskCount,
    ).toBe(1);

    const codegen = renderExtendedSurfaceWidgetMarkup(
      {
        id: 'tikv_card',
        type: 'tikv-raftstore-coprocessor-split-card',
        props: { title: 'TiKV Raftstore', stores },
      },
      '  ',
      'TiKV Raftstore',
    );
    expect(codegen?.join('\n')).toContain(
      'data-surface-widget="tikv-raftstore-coprocessor-split-card"',
    );
    expect(codegen?.join('\n')).not.toContain('<style');

    const channel = summarizeH65EnterpriseWidget(
      {
        id: 'tikv_card',
        type: 'tikv-raftstore-coprocessor-split-card',
        props: { title: 'TiKV Raftstore', stores },
      },
      'TiKV Raftstore',
    );
    expect(channel?.markdown).toContain('tidb-ledger-prod');

    const catalog = createRichSurfaceCatalog();
    const program = [
      '$selectedStore = ""',
      '$tikvAction = ""',
      'tikvCard = TikvRaftstoreCoprocessorSplitCard("tikvCard", {"title":"TiKV Raftstore Coprocessor","param":"$selectedStore","actionLabel":"Hibernate Idle Regions","actionParam":"$tikvAction","stores":[{"id":"s1","clusterStoreKeyspace":"tidb-ledger-prod :: tikv-01 (96MB)","pendingCompactionGib":18.4,"coprocessorReadP99Ms":42.5,"unhibernatedHotRegionsCount":3,"posture":"raftstore-hibernate-coprocessor-balanced"}]})',
      'tempCard = TemporalHistoryShardStickyCard("tempCard", {"title":"Temporal History Shards","namespaces":[{"id":"n1","namespaceTaskQueueShardPool":"payments-saga-prod :: 4096 shards","maxEventHistoryLen":2480,"shardLockContentionPct":1.8,"stickyCacheTimeoutRatePct":0.4,"posture":"sharded-history-bounded-sticky-warm"}]})',
      'baoCard = OpenbaoKmsAutounsealLeaseCard("baoCard", {"title":"OpenBao KMS Auto-Unseal","realms":[{"id":"r1","clusterMountTransitRealm":"openbao-prod :: transit/ledger-kek","kekRotationAgeDays":12,"expiringLeasesBacklogCount":45,"auditSinkDropsCount":0,"posture":"kms-unsealed-kek-fresh-audit-clean"}]})',
      'duckCard = DuckdbMotherduckSpillMemoryCard("duckCard", {"title":"DuckDB Buffer & Spill","engines":[{"id":"d1","ducklingCatalogDatabaseAttach":"finops-lakehouse :: md:billing_2026","bufferPoolUsedPct":54.2,"tempSpillGib":0.8,"parquetHttpfsRetriesPerMin":0,"posture":"vectorized-in-memory-zero-spill-fast"}]})',
      'Stack("h72_ops_stack", [tikvCard, tempCard, baoCard, duckCard], "Horizon 72 Ops", "column")',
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
    await fireEvent.click(screen.getByText('Hibernate Idle Regions'));
    expect(onParamChange).toHaveBeenCalled();
  });
});
