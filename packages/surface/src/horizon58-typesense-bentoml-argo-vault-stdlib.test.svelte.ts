import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_TYPESENSE_BENTOML_ARGO_VAULT_STDLIB_FUNCTIONS,
  argoCanaryAnalysisVerdictOpenUI,
  asyncApiChannelVerdictOpenUI,
  bentoAdaptiveBatchVerdictOpenUI,
  computeArgoRolloutsCanarySummary,
  computeBentoMlAdaptiveBatchSummary,
  computeTypesenseShardMemorySummary,
  computeVaultLeaseRenewalDriftSummary,
  evaluateOpenUIComputed,
  generateOpenUIAgentGuide,
  kyvernoPolicyPostureVerdictOpenUI,
  midhingeLocationValueOpenUI,
  openuiChatSurfaceCatalog,
  parseOpenUIArbitraryProgram,
  pgBouncerPoolSizingVerdictOpenUI,
  typesenseShardMemoryVerdictOpenUI,
  vaultLeaseRenewalVerdictOpenUI,
} from './openui.js';
import {
  compileSurfaceToDiscordComponentsV2,
  compileSurfaceToTelegramMessage,
  compileSurfaceToWhatsAppInteractive,
} from './openui-consumer-channels.js';
import { ALL_EXTENDED_STDLIB_FUNCTIONS } from './openui-stdlib-barrel.js';
import {
  createRichSurfaceCatalog,
  createRichSurfaceDefinitions,
} from './rich.js';
import type { SurfacePolicy } from './types.js';

const TEST_POLICY: SurfacePolicy = { resources: {} };

afterEach(() => {
  cleanup();
});

describe('Horizon-58 Lane 2: OpenUI Typesense/BentoML/ArgoRollouts/Vault Widgets (199 Rich / 190 Chat / 211 Total) & 341-Fn Zero-Eval Stdlib', () => {
  it('registers >= 199 Rich / >= 190 Chat widgets and >= 341 unique zero-eval stdlib functions with prototype-pollution immunity', () => {
    const richDefs = createRichSurfaceDefinitions();
    const richCat = createRichSurfaceCatalog();
    expect(richDefs.widgets.length).toBeGreaterThanOrEqual(199);
    expect(richCat.widgets.length).toBeGreaterThanOrEqual(199);
    expect(openuiChatSurfaceCatalog.widgets.length).toBeGreaterThanOrEqual(190);
    expect(BUILTIN_TYPESENSE_BENTOML_ARGO_VAULT_STDLIB_FUNCTIONS).toHaveLength(
      8,
    );
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(341);

    for (const spec of BUILTIN_TYPESENSE_BENTOML_ARGO_VAULT_STDLIB_FUNCTIONS) {
      expect(
        ALL_EXTENDED_STDLIB_FUNCTIONS.filter((f) => f.name === spec.name),
        `${spec.name} unique in ALL_EXTENDED_STDLIB_FUNCTIONS`,
      ).toHaveLength(1);
    }

    const guide = generateOpenUIAgentGuide({
      catalog: openuiChatSurfaceCatalog,
    });
    expect(guide.markdown).toContain('TypesenseShardMemoryDriftCard');
    expect(guide.markdown).toContain('BentomlAdaptiveBatchLatencyCard');
    expect(guide.markdown).toContain('ArgoRolloutsCanaryAnalysisCard');
    expect(guide.markdown).toContain('VaultLeaseRenewalDriftCard');
    expect(guide.markdown).toContain('@TypesenseShardMemoryVerdict');
    expect(guide.markdown).toContain('@MidhingeLocationValue');

    expect(typesenseShardMemoryVerdictOpenUI(52, 2, 10)).toBe(
      'RAM_INDEX_HEADROOM_HEALTHY',
    );
    expect(typesenseShardMemoryVerdictOpenUI(92, 30, 1400)).toBe(
      'WRITE_PAUSE_OOM_BACKPRESSURE_RISK',
    );

    expect(bentoAdaptiveBatchVerdictOpenUI(16, 24, 0)).toBe(
      'ADAPTIVE_WINDOW_OPTIMAL',
    );
    expect(bentoAdaptiveBatchVerdictOpenUI(125, 32, 9)).toBe(
      'CORK_TIMEOUT_SHEDDING_RISK',
    );

    expect(argoCanaryAnalysisVerdictOpenUI(0, 0.05, 25)).toBe(
      'CANARY_ANALYSIS_SLO_VERIFIED',
    );
    expect(argoCanaryAnalysisVerdictOpenUI(2, 1.85, 25)).toBe(
      'ERROR_BUDGET_ABORT_ROLLBACK_RISK',
    );

    expect(vaultLeaseRenewalVerdictOpenUI(1800, 0, true)).toBe(
      'DYNAMIC_LEASE_AUTO_RENEWED',
    );
    expect(vaultLeaseRenewalVerdictOpenUI(30, 65, false)).toBe(
      'REVOCATION_QUEUE_OR_EXPIRED_LEASE_RISK',
    );

    expect(
      asyncApiChannelVerdictOpenUI(
        'asyncapi=3.0.0; address=ledger.orders.settled.v1; action=receive; binding=kafka; schema=urn:svadmin:schema:order:v1',
      ),
    ).toBe('ASYNCAPI_V3_SCHEMA_PINNED_HARDENED');
    expect(
      asyncApiChannelVerdictOpenUI(
        'asyncapi=2.6.0; address=ledger.orders.*; action=receive; binding=mqtt; schema=urn:svadmin:schema:raw',
      ),
    ).toBe('WILDCARD_ADDRESS_OR_LEGACY_V2_RISK');

    expect(
      kyvernoPolicyPostureVerdictOpenUI(
        'policy=require-non-root; validationFailureAction=Enforce; failurePolicy=Fail; background=true; excludeNamespaces=kube-system',
      ),
    ).toBe('ENFORCE_FAIL_CLOSED_BACKGROUND_HARDENED');
    expect(
      kyvernoPolicyPostureVerdictOpenUI(
        'policy=verify-images; validationFailureAction=Audit; failurePolicy=Ignore; background=false; excludeNamespaces=*',
      ),
    ).toBe('FAIL_OPEN_OR_WILDCARD_EXCLUDE_RISK');

    expect(
      pgBouncerPoolSizingVerdictOpenUI(
        'pool_mode=transaction; max_client_conn=2000; default_pool_size=40; max_prepared_statements=200; server_tls_sslmode=verify-full',
      ),
    ).toBe('TRANSACTION_POOL_PREPARED_STMT_HARDENED');
    expect(
      pgBouncerPoolSizingVerdictOpenUI(
        'pool_mode=statement; max_client_conn=5000; default_pool_size=400; max_prepared_statements=0; server_tls_sslmode=disable',
      ),
    ).toBe('STATEMENT_MODE_OR_BACKEND_EXHAUSTION_RISK');

    expect(midhingeLocationValueOpenUI([10, 20, 30, 40, 100], undefined, 2)).toBe(
      30,
    );
    expect(midhingeLocationValueOpenUI([{ v: 10 }], '__proto__', 4)).toBe(0);

    expect(
      evaluateOpenUIComputed(
        '@MidhingeLocationValue',
        [[10, 20, 30, 40, 100]],
        { data: {}, params: {} },
      ),
    ).toBe(30);
  });

  it('parses OpenUI Lang programs, renders interactive cards with $param & actionParam, and compiles zero-<style> Svelte codegen & IM channels', async () => {
    const catalog = createRichSurfaceCatalog();
    const program = [
      '$tsShard = ""',
      '$tsAct = ""',
      'ts1 = TypesenseShardMemoryDriftCard("ts1", {"title":"Typesense Memory Shards","param":"$tsShard","actionLabel":"Compact","actionParam":"$tsAct","shards":[{"id":"tsh1","collectionShard":"catalog_v6/shard-01","ramUsedPct":93.2,"queuedWriteBatches":44,"raftPeerLagDocs":1620,"posture":"write-pause-oom-backpressure-risk"}]})',
      'bm1 = BentomlAdaptiveBatchLatencyCard("bm1", {"title":"BentoML Batch Runners","runners":[{"id":"br1","runnerService":"reranker-colbert/runner-2","p99BatchWaitMs":132.5,"effectiveBatchSize":32,"shedRequestsPerMin":14,"posture":"cork-timeout-shedding-risk"}]})',
      'ar1 = ArgoRolloutsCanaryAnalysisCard("ar1", {"title":"Argo Canary Rollouts","rollouts":[{"id":"ro1","rolloutName":"payments-settlement-api","canaryWeightPct":30,"failedAnalysisRuns":2,"errorRateDeltaPct":2.15,"posture":"error-budget-abort-rollback-risk"}]})',
      'vl1 = VaultLeaseRenewalDriftCard("vl1", {"title":"Vault Dynamic Leases","mounts":[{"id":"vm1","secretEngineMount":"database/creds/pg-core","remainingTtlSec":42,"pendingRevocations":58,"renewalJitterOk":false,"posture":"revocation-queue-or-expired-lease-risk"}]})',
      'Stack("h58_typesense_bento_argo_vault_ops", [ts1, bm1, ar1, vl1], "Horizon 58 Typesense, BentoML, Argo & Vault Ops", "column")',
    ].join('\n');

    const parsed = parseOpenUIArbitraryProgram(program, {
      catalog,
      policy: TEST_POLICY,
      final: true,
    });
    expect(parsed.spec).not.toBeNull();
    if (!parsed.spec) throw new Error('Expected parsed SurfaceSpec');

    const svelteOut = compileSurfaceToSvelte(parsed.spec);
    expect(svelteOut.svelteCode).not.toContain('<style');
    expect(svelteOut.svelteCode).toContain(
      'data-surface-widget="typesense-shard-memory-drift-card"',
    );
    expect(svelteOut.svelteCode).toContain(
      'data-surface-widget="bentoml-adaptive-batch-latency-card"',
    );
    expect(svelteOut.svelteCode).toContain(
      'data-surface-widget="argo-rollouts-canary-analysis-card"',
    );
    expect(svelteOut.svelteCode).toContain(
      'data-surface-widget="vault-lease-renewal-drift-card"',
    );

    const tg = compileSurfaceToTelegramMessage(parsed.spec, {});
    const dc = compileSurfaceToDiscordComponentsV2(parsed.spec, {});
    const wa = compileSurfaceToWhatsAppInteractive(parsed.spec, {});
    expect(tg.text).toContain('catalog_v6/shard-01');
    expect(JSON.stringify(dc)).toContain('BentoML Batch Runners');
    expect(JSON.stringify(wa)).toContain('Vault Dynamic Leases');

    const onParamChange = vi.fn();
    const view = render(SurfaceRenderer, {
      spec: parsed.spec,
      paramBindings: parsed.paramBindings,
      catalog,
      policy: TEST_POLICY,
      onParamChange,
    });
    await fireEvent.click(view.getByTestId('typesense-item-tsh1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ tsShard: 'tsh1' }),
    );
    await fireEvent.click(view.getByTestId('typesense-action-btn'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ tsAct: 'tsh1' }),
    );

    expect(
      computeTypesenseShardMemorySummary([
        {
          id: 'tsh1',
          collectionShard: 'sh',
          ramUsedPct: 93,
          queuedWriteBatches: 40,
          raftPeerLagDocs: 1500,
          posture: 'write-pause-oom-backpressure-risk',
        },
      ]).pressuredShardCount,
    ).toBe(1);
    expect(
      computeBentoMlAdaptiveBatchSummary([
        {
          id: 'br1',
          runnerService: 'rn',
          p99BatchWaitMs: 130,
          effectiveBatchSize: 32,
          shedRequestsPerMin: 10,
          posture: 'cork-timeout-shedding-risk',
        },
      ]).sheddingRunnerCount,
    ).toBe(1);
    expect(
      computeArgoRolloutsCanarySummary([
        {
          id: 'ro1',
          rolloutName: 'ro',
          canaryWeightPct: 30,
          failedAnalysisRuns: 2,
          errorRateDeltaPct: 2.1,
          posture: 'error-budget-abort-rollback-risk',
        },
      ]).pausedOrAbortedCount,
    ).toBe(1);
    expect(
      computeVaultLeaseRenewalDriftSummary([
        {
          id: 'vm1',
          secretEngineMount: 'db',
          remainingTtlSec: 45,
          pendingRevocations: 60,
          renewalJitterOk: false,
          posture: 'revocation-queue-or-expired-lease-risk',
        },
      ]).riskMountCount,
    ).toBe(1);
  });
});
