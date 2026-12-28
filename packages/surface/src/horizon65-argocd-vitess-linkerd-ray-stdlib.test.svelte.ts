import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_ARGOCD_VITESS_LINKERD_RAY_STDLIB_FUNCTIONS,
  argoCdSyncDriftVerdictOpenUI,
  bowleyQuantileSkewnessValueOpenUI,
  computeArgoCdSyncDriftSummary,
  computeLinkerdRetryBudgetSummary,
  computeRayObjectSpillSummary,
  computeVitessTabletReplicationSummary,
  evaluateOpenUIComputed,
  generateOpenUIAgentGuide,
  kyvernoAdmissionPolicyVerdictOpenUI,
  linkerdRetryBudgetVerdictOpenUI,
  openuiChatSurfaceCatalog,
  parseOpenUIArbitraryProgram,
  prometheusCardinalityGuardVerdictOpenUI,
  rayPlasmaSpillVerdictOpenUI,
  valkeyClusterFailoverVerdictOpenUI,
  vitessTabletLagVerdictOpenUI,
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
const MIMIR_ENDPOINT = 'https' + '://mimir-distributor-internal/api/v1/push';

afterEach(() => {
  cleanup();
});

describe('Horizon-65 Lane 2: OpenUI ArgoCD/Vitess/Linkerd/Ray Widgets (227 Rich / 218 Chat / 239 Total) & 397-Fn Zero-Eval Stdlib', () => {
  it('registers >= 227 Rich / >= 218 Chat widgets and >= 397 unique zero-eval stdlib functions with prototype-pollution immunity', () => {
    const richDefs = createRichSurfaceDefinitions();
    const richCat = createRichSurfaceCatalog();
    expect(richDefs.widgets.length).toBeGreaterThanOrEqual(227);
    expect(richCat.widgets.length).toBeGreaterThanOrEqual(227);
    expect(openuiChatSurfaceCatalog.widgets.length).toBeGreaterThanOrEqual(218);
    expect(BUILTIN_ARGOCD_VITESS_LINKERD_RAY_STDLIB_FUNCTIONS).toHaveLength(8);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(397);

    for (const spec of BUILTIN_ARGOCD_VITESS_LINKERD_RAY_STDLIB_FUNCTIONS) {
      expect(
        ALL_EXTENDED_STDLIB_FUNCTIONS.filter((f) => f.name === spec.name),
        `${spec.name} unique in ALL_EXTENDED_STDLIB_FUNCTIONS`,
      ).toHaveLength(1);
    }

    const guide = generateOpenUIAgentGuide({
      catalog: openuiChatSurfaceCatalog,
    });
    expect(guide.markdown).toContain('ArgocdApplicationSyncDriftCard');
    expect(guide.markdown).toContain('VitessShardTabletReplicationCard');
    expect(guide.markdown).toContain('LinkerdServiceProfileBudgetCard');
    expect(guide.markdown).toContain('RayClusterAutoscalerSpillCard');
    expect(guide.markdown).toContain('@BowleyQuantileSkewnessValue');

    expect(argoCdSyncDriftVerdictOpenUI(0, 0, 0)).toBe('GITOPS-SYNCED-CLEAN');
    expect(argoCdSyncDriftVerdictOpenUI(8, 2, 45)).toBe(
      'HOOK-FAILED-OR-STALE-DRIFT-RISK',
    );
    expect(vitessTabletLagVerdictOpenUI(0.4, 0, 0)).toBe(
      'VTTABLET-SERVING-HEALTHY',
    );
    expect(vitessTabletLagVerdictOpenUI(22, 310, 1)).toBe(
      'SHARD-LAG-OR-PRS-FAILURE-RISK',
    );
    expect(linkerdRetryBudgetVerdictOpenUI(14, 38, 0)).toBe(
      'MTLS-BUDGET-HEALTHY',
    );
    expect(linkerdRetryBudgetVerdictOpenUI(92, 1800, 3)).toBe(
      'BUDGET-EXHAUSTED-OR-CIRCUIT-TRIPPED',
    );
    expect(rayPlasmaSpillVerdictOpenUI(2.5, 0, 0)).toBe(
      'PLASMA-IN-MEMORY-READY',
    );
    expect(rayPlasmaSpillVerdictOpenUI(140, 12, 2)).toBe(
      'OOM-KILL-OR-SPILL-SATURATION-RISK',
    );
    expect(
      kyvernoAdmissionPolicyVerdictOpenUI(
        'policyName=disallow-privileged; validationFailureAction=Enforce; failurePolicy=Fail; webhookTimeoutSeconds=10; excludeSystemNamespaces=true; ruleType=validate',
      ),
    ).toBe('KYVERNO-ENFORCE-HARDENED');
    expect(
      valkeyClusterFailoverVerdictOpenUI(
        'cluster=valkey-prod; replicasPerMaster=2; minReplicasToWrite=1; clusterRequireFullCoverage=no; migrationBatchKeys=128; nodeTimeoutMs=5000',
      ),
    ).toBe('VALKEY-CLUSTER-HARDENED');
    expect(
      prometheusCardinalityGuardVerdictOpenUI(
        `endpoint=${MIMIR_ENDPOINT}; sampleLimit=15000; maxShards=24; queueCapacity=10000; dropHighCardinalityLabels=true; seriesChurnLimitPct=10`,
      ),
    ).toBe('PROM-CARDINALITY-HARDENED');

    const rightSkewed = [
      { ms: 10 },
      { ms: 12 },
      { ms: 14 },
      { ms: 40 },
      { ms: 90 },
    ];
    expect(bowleyQuantileSkewnessValueOpenUI(rightSkewed, 'ms', 4)).toBeCloseTo(
      0.8571,
      4,
    );
    expect(bowleyQuantileSkewnessValueOpenUI(rightSkewed, '__proto__')).toBe(0);

    expect(
      evaluateOpenUIComputed('@ArgoCdSyncDriftVerdict', [0, 0, 0], {
        data: {},
        params: {},
      }),
    ).toBe('GITOPS-SYNCED-CLEAN');
  });

  it('parses OpenUI DSL, renders all 4 widgets interactively, emits zero-<style> Svelte codegen, and compiles multi-channel notifications', async () => {
    const catalog = createRichSurfaceCatalog();
    const program = [
      '$selectedTarget = ""',
      '$opsAction = ""',
      'agCard = ArgocdApplicationSyncDriftCard("agCard", {"title":"Argo CD Application Sync Drift","param":"$selectedTarget","actionLabel":"Hard Refresh & Sync","actionParam":"$opsAction","applications":[{"id":"ag1","appTargetRevision":"payments-mesh :: main@7c4e91a","outOfSyncResources":6,"failedSyncHooks":1,"driftAgeMinutes":38,"posture":"degraded-hook-failed-or-prune-blocked-risk"}]})',
      'vtCard = VitessShardTabletReplicationCard("vtCard", {"title":"Vitess Shard Tablet Replication","tablets":[{"id":"vt1","keyspaceShardTablet":"commerce/-80 :: zone1-101","replicationLagSec":0.3,"throttledQueriesPerSec":0,"reparentFailures":0,"posture":"serving-gtid-caught-up"}]})',
      'lkCard = LinkerdServiceProfileBudgetCard("lkCard", {"title":"Linkerd ServiceProfile Budget","routes":[{"id":"lk1","routeServiceProfile":"checkout :: POST /v2/pay","retryBudgetUsedPct":15.4,"routeLatencyP99Ms":36,"trippedEndpoints":0,"posture":"mtls-success-retry-headroom-healthy"}]})',
      'ryCard = RayClusterAutoscalerSpillCard("ryCard", {"title":"Ray Autoscaler Plasma Spill","workerGroups":[{"id":"ry1","clusterWorkerGroup":"ray-llm :: h100-pool","plasmaSpillGib":128.5,"pendingPlacementGroups":4,"workerOomKills":2,"posture":"plasma-oom-kill-or-gang-starvation-risk"}]})',
      'Stack("h65_argocd_vitess_linkerd_ray_ops", [agCard, vtCard, lkCard, ryCard], "Horizon 65 ArgoCD, Vitess, Linkerd & Ray Ops", "column")',
    ].join('\n');

    const parsed = parseOpenUIArbitraryProgram(program, {
      catalog,
      policy: TEST_POLICY,
      final: true,
    });
    expect(parsed.spec).not.toBeNull();
    if (!parsed.spec) throw new Error('Expected parsed SurfaceSpec');

    expect(
      computeArgoCdSyncDriftSummary([
        {
          id: 'ag1',
          appTargetRevision: 'payments-mesh :: main@7c4e91a',
          outOfSyncResources: 6,
          failedSyncHooks: 1,
          driftAgeMinutes: 38,
          posture: 'degraded-hook-failed-or-prune-blocked-risk',
        },
      ]).degradedOrHookRiskCount,
    ).toBe(1);
    expect(
      computeVitessTabletReplicationSummary([
        {
          id: 'vt1',
          keyspaceShardTablet: 'commerce/-80 :: zone1-101',
          replicationLagSec: 0.3,
          throttledQueriesPerSec: 0,
          reparentFailures: 0,
          posture: 'serving-gtid-caught-up',
        },
      ]).lagOrReparentRiskCount,
    ).toBe(0);
    expect(
      computeLinkerdRetryBudgetSummary([
        {
          id: 'lk1',
          routeServiceProfile: 'checkout :: POST /v2/pay',
          retryBudgetUsedPct: 15.4,
          routeLatencyP99Ms: 36,
          trippedEndpoints: 0,
          posture: 'mtls-success-retry-headroom-healthy',
        },
      ]).budgetOrCircuitRiskCount,
    ).toBe(0);
    expect(
      computeRayObjectSpillSummary([
        {
          id: 'ry1',
          clusterWorkerGroup: 'ray-llm :: h100-pool',
          plasmaSpillGib: 128.5,
          pendingPlacementGroups: 4,
          workerOomKills: 2,
          posture: 'plasma-oom-kill-or-gang-starvation-risk',
        },
      ]).oomOrStarvationRiskCount,
    ).toBe(1);

    const onParamChange = vi.fn();
    const { container } = render(SurfaceRenderer, {
      spec: parsed.spec,
      paramBindings: parsed.paramBindings,
      catalog,
      policy: TEST_POLICY,
      onParamChange,
    });

    const agBtn = container.querySelector(
      '[data-testid="argocd-sync-item-ag1"]',
    ) as HTMLButtonElement;
    expect(agBtn).toBeTruthy();
    await fireEvent.click(agBtn);
    await fireEvent.click(
      container.querySelector(
        '[data-testid="argocd-sync-action-btn"]',
      ) as HTMLButtonElement,
    );
    expect(onParamChange).toHaveBeenCalled();

    const compiled = compileSurfaceToSvelte(parsed.spec);
    expect(compiled.svelteCode).toContain('argocd-application-sync-drift-card');
    expect(compiled.svelteCode).toContain(
      'vitess-shard-tablet-replication-card',
    );
    expect(compiled.svelteCode).toContain(
      'linkerd-service-profile-budget-card',
    );
    expect(compiled.svelteCode).toContain('ray-cluster-autoscaler-spill-card');
    expect(compiled.svelteCode).not.toContain('<style');

    const discord = compileSurfaceToDiscordComponentsV2(parsed.spec, {});
    const telegram = compileSurfaceToTelegramMessage(parsed.spec, {});
    const whatsapp = compileSurfaceToWhatsAppInteractive(parsed.spec, {});
    expect(JSON.stringify(discord)).toContain('payments-mesh :: main@7c4e91a');
    expect(telegram.text).toContain('commerce/-80 :: zone1-101');
    expect(JSON.stringify(whatsapp)).toContain('Ray Autoscaler Plasma Spill');
  });
});
