import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderExtendedSurfaceWidgetMarkup } from './codegen-extra-widgets.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  computeIstioAmbientHboneWaypointDriftSummary,
  computeKeycloakRealmTokenSessionStormSummary,
  computeLonghornVolumeReplicaRebuildSummary,
  computeTrinoWorkerMemorySpillSkewSummary,
} from './istio-trino-longhorn-keycloak-definitions.js';
import { parseOpenUIArbitraryProgram } from './openui.js';
import { summarizeH65EnterpriseWidget } from './openui-consumer-h65-lines.js';
import {
  gastwirthWeightedLocationValueOpenUI,
  istioAmbientWaypointVerdictOpenUI,
  istioWaypointAuthzPolicyVerdictOpenUI,
  keycloakSessionStormVerdictOpenUI,
  longhornReplicaRebuildVerdictOpenUI,
  longhornVolumePolicyVerdictOpenUI,
  trinoResourceGroupPolicyVerdictOpenUI,
  trinoWorkerSpillSkewVerdictOpenUI,
} from './openui-istio-trino-longhorn-keycloak-stdlib.js';
import { ALL_EXTENDED_STDLIB_FUNCTIONS } from './openui-stdlib-barrel.js';
import { createOpenUIChatRenderCatalog, createRichSurfaceCatalog } from './rich.js';
import type { SurfacePolicy } from './types.js';

const TEST_POLICY: SurfacePolicy = { resources: {} };

afterEach(() => {
  cleanup();
});

describe('Horizon-68 Istio Ambient, Trino, Longhorn & Keycloak OpenUI Surface widgets & 421-fn stdlib', () => {
  it('registers 239 Rich & 230 Chat Surface widgets and 421 zero-eval extended stdlib functions', () => {
    const rich = createRichSurfaceCatalog();
    const chat = createOpenUIChatRenderCatalog();
    expect(rich.widgets.length).toBeGreaterThanOrEqual(239);
    expect(chat.widgets.length).toBeGreaterThanOrEqual(230);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(421);

    for (const wt of [
      'istio-ambient-hbone-waypoint-drift-card',
      'trino-worker-memory-spill-skew-card',
      'longhorn-volume-replica-rebuild-card',
      'keycloak-realm-token-session-storm-card',
    ]) {
      expect(rich.widgets.some((w) => w.type === wt)).toBe(true);
      expect(chat.widgets.some((w) => w.type === wt)).toBe(true);
    }
  });

  it('evaluates all 8 zero-eval stdlib helpers including prototype-safe Gastwirth (1966) three-quantile location', () => {
    expect(istioAmbientWaypointVerdictOpenUI(0, 1, 2)).toBe('ISTIO-AMBIENT-HBONE-SYNCED');
    expect(istioAmbientWaypointVerdictOpenUI(1, 5, 10)).toBe('ZTUNNEL-XDS-OR-AUTHZ-WATCH');
    expect(istioAmbientWaypointVerdictOpenUI(8, 60, 75)).toBe('HBONE-HANDSHAKE-OR-WAYPOINT-DRIFT-RISK');

    expect(trinoWorkerSpillSkewVerdictOpenUI(52, 0.5, 8)).toBe('TRINO-WORKERS-BALANCED');
    expect(trinoWorkerSpillSkewVerdictOpenUI(80, 6, 20)).toBe('JOIN-SKEW-OR-SPILL-WATCH');
    expect(trinoWorkerSpillSkewVerdictOpenUI(94, 30, 180)).toBe('WORKER-OOM-OR-QUEUE-STARVATION-RISK');

    expect(longhornReplicaRebuildVerdictOpenUI(3, 100, 12)).toBe('LONGHORN-REPLICAS-HEALTHY');
    expect(longhornReplicaRebuildVerdictOpenUI(2, 65, 20)).toBe('REPLICA-REBUILD-OR-SNAP-WATCH');
    expect(longhornReplicaRebuildVerdictOpenUI(1, 0, 10)).toBe('VOLUME-DEGRADED-OR-SINGLE-REPLICA-RISK');

    expect(keycloakSessionStormVerdictOpenUI(50, 2, 42)).toBe('KEYCLOAK-REALM-BALANCED');
    expect(keycloakSessionStormVerdictOpenUI(450, 20, 78)).toBe('REFRESH-BURST-OR-CACHE-WATCH');
    expect(keycloakSessionStormVerdictOpenUI(1400, 95, 93)).toBe('CREDENTIAL-STUFFING-OR-CACHE-OOM-RISK');

    expect(
      istioWaypointAuthzPolicyVerdictOpenUI(
        'policyName=pay-authz; targetRefKind=Gateway; hboneMtlsMode=STRICT; principalSpiffePrefix=spiffe://m/ns/pay/sa/; allowedMethods=GET,POST; explicitDenyPrecedence=true',
      ),
    ).toBe('ISTIO-AMBIENT-HARDENED');
    expect(
      trinoResourceGroupPolicyVerdictOpenUI(
        'groupName=bi; softMemoryLimitPct=75; hardConcurrencyLimit=24; maxQueuedQueries=120; queryMaxMemoryPerNodeGb=16; encryptedDiskSpill=true',
      ),
    ).toBe('TRINO-GROUP-HARDENED');
    expect(
      longhornVolumePolicyVerdictOpenUI(
        'storageClassName=lh-ha; numberOfReplicas=3; dataLocality=best-effort; replicaZoneAntiAffinity=true; snapshotMaxCount=32; recurringBackupEnabled=true',
      ),
    ).toBe('LONGHORN-HA-HARDENED');

    const records = [{ latencyMs: 10 }, { latencyMs: 20 }, { latencyMs: 30 }, { latencyMs: 40 }, { latencyMs: 500 }];
    expect(gastwirthWeightedLocationValueOpenUI(records, 'latencyMs', 4)).toBe(30);
    expect(gastwirthWeightedLocationValueOpenUI(records, '__proto__', 4)).toBe(0);
  });

  it('parses OpenUI DSL, computes summaries, emits zero-<style> codegen & channel lines, and dispatches interactive $param events', async () => {
    const waypoints = [
      {
        id: 'w1',
        namespaceWaypointService: 'checkout/payments-waypoint :: HBONE:15008',
        hboneHandshakeFailuresPerMin: 0,
        waypointAuthzDeniesPerMin: 0.4,
        xdsConfigSyncLagSec: 1.2,
        posture: 'hbone-mtls-waypoint-authz-synced' as const,
      },
      {
        id: 'w2',
        namespaceWaypointService: 'orders/legacy-waypoint :: HBONE:15008',
        hboneHandshakeFailuresPerMin: 9.5,
        waypointAuthzDeniesPerMin: 42,
        xdsConfigSyncLagSec: 75,
        posture: 'waypoint-authz-deny-or-hbone-handshake-risk' as const,
      },
    ];
    expect(computeIstioAmbientHboneWaypointDriftSummary(waypoints).hboneOrAuthzRiskCount).toBe(1);
    expect(
      computeTrinoWorkerMemorySpillSkewSummary([
        {
          id: 'p1',
          resourceGroupCatalogPool: 'bi-prod',
          workerMemoryUsedPct: 92,
          diskSpillGibPerMin: 4.5,
          queuedQueries: 12,
          posture: 'worker-oom-or-queued-starvation-risk',
        },
      ]).oomOrQueueRiskCount,
    ).toBe(1);
    expect(
      computeLonghornVolumeReplicaRebuildSummary([
        {
          id: 'v1',
          namespacePvcVolume: 'db/pvc-0',
          healthyReplicas: 1,
          rebuildProgressPct: 35,
          snapshotChainCount: 14,
          posture: 'volume-degraded-or-faulted-replica-risk',
        },
      ]).degradedOrFaultedRiskCount,
    ).toBe(1);
    expect(
      computeKeycloakRealmTokenSessionStormSummary([
        {
          id: 'k1',
          realmClientFlow: 'sso :: web',
          tokenRefreshPerSec: 120,
          failedGrantPerMin: 80,
          sessionCacheUsedPct: 65,
          posture: 'credential-stuffing-or-token-storm-risk',
        },
      ]).stormOrStuffingRiskCount,
    ).toBe(1);

    const codegen = renderExtendedSurfaceWidgetMarkup(
      {
        id: 'ist_card',
        type: 'istio-ambient-hbone-waypoint-drift-card',
        props: { title: 'Istio Mesh', waypoints },
      },
      '  ',
      'Istio Mesh',
    );
    expect(codegen?.join('\n')).toContain('data-surface-widget="istio-ambient-hbone-waypoint-drift-card"');

    const channel = summarizeH65EnterpriseWidget(
      {
        id: 'ist_card',
        type: 'istio-ambient-hbone-waypoint-drift-card',
        props: { title: 'Istio Mesh', waypoints },
      },
      'Istio Mesh',
    );
    expect(channel?.markdown).toContain('checkout/payments-waypoint');

    const catalog = createRichSurfaceCatalog();
    const program = [
      '$selectedWaypoint = ""',
      '$meshAction = ""',
      'istCard = IstioAmbientHboneWaypointDriftCard("istCard", {"title":"Istio Ambient Waypoints","param":"$selectedWaypoint","actionLabel":"Resync Waypoint xDS","actionParam":"$meshAction","waypoints":[{"id":"w1","namespaceWaypointService":"checkout/payments-waypoint :: HBONE:15008","hboneHandshakeFailuresPerMin":0,"waypointAuthzDeniesPerMin":0.4,"xdsConfigSyncLagSec":1.2,"posture":"hbone-mtls-waypoint-authz-synced"}]})',
      'trnCard = TrinoWorkerMemorySpillSkewCard("trnCard", {"title":"Trino Worker Spill Skew","pools":[{"id":"p1","resourceGroupCatalogPool":"bi-prod :: iceberg","workerMemoryUsedPct":64,"diskSpillGibPerMin":0.5,"queuedQueries":4,"posture":"memory-balanced-zero-oom-healthy"}]})',
      'lhCard = LonghornVolumeReplicaRebuildCard("lhCard", {"title":"Longhorn Replica Rebuild","volumes":[{"id":"v1","namespacePvcVolume":"db/pvc-0","healthyReplicas":3,"rebuildProgressPct":100,"snapshotChainCount":8,"posture":"three-replicas-healthy-backup-fresh"}]})',
      'kcCard = KeycloakRealmTokenSessionStormCard("kcCard", {"title":"Keycloak Realm Session Storm","realms":[{"id":"k1","realmClientFlow":"sso :: console","tokenRefreshPerSec":40,"failedGrantPerMin":1,"sessionCacheUsedPct":45,"posture":"infinispan-sessions-balanced-jwks-fresh"}]})',
      'Stack("h68_ops_stack", [istCard, trnCard, lhCard, kcCard], "Horizon 68 Ops", "column")',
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
    await fireEvent.click(screen.getByText('Resync Waypoint xDS'));
    expect(onParamChange).toHaveBeenCalled();
  });
});
