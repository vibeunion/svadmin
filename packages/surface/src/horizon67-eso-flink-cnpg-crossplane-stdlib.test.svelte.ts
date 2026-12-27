import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_ESO_FLINK_CNPG_CROSSPLANE_STDLIB_FUNCTIONS,
  cnpgClusterPolicyVerdictOpenUI,
  cnpgWalQuorumVerdictOpenUI,
  computeCnpgWalArchiveQuorumSummary,
  computeCrossplaneCompositionDriftSummary,
  computeExternalSecretsSyncDriftSummary,
  computeFlinkRocksdbSavepointBarrierSummary,
  crossplaneCompositionDriftVerdictOpenUI,
  evaluateOpenUIComputed,
  externalSecretsStorePolicyVerdictOpenUI,
  externalSecretsSyncVerdictOpenUI,
  flinkCheckpointBackpressureVerdictOpenUI,
  flinkCheckpointPolicyVerdictOpenUI,
  generateOpenUIAgentGuide,
  moorsOctileKurtosisExcessValueOpenUI,
  openuiChatSurfaceCatalog,
  parseOpenUIArbitraryProgram,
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
const VAULT_TLS = 'https' + '://vault.security.internal:8200';

afterEach(() => {
  cleanup();
});

describe('Horizon-67 Lane 2: OpenUI ESO/Flink/CNPG/Crossplane Widgets (235 Rich / 226 Chat / 247 Total) & 413-Fn Zero-Eval Stdlib', () => {
  it('registers >= 235 Rich / >= 226 Chat widgets and >= 413 unique zero-eval stdlib functions with prototype-pollution immunity', () => {
    const richDefs = createRichSurfaceDefinitions();
    const richCat = createRichSurfaceCatalog();
    expect(richDefs.widgets.length).toBeGreaterThanOrEqual(235);
    expect(richCat.widgets.length).toBeGreaterThanOrEqual(235);
    expect(openuiChatSurfaceCatalog.widgets.length).toBeGreaterThanOrEqual(226);
    expect(BUILTIN_ESO_FLINK_CNPG_CROSSPLANE_STDLIB_FUNCTIONS).toHaveLength(8);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(413);

    for (const spec of BUILTIN_ESO_FLINK_CNPG_CROSSPLANE_STDLIB_FUNCTIONS) {
      expect(
        ALL_EXTENDED_STDLIB_FUNCTIONS.filter((f) => f.name === spec.name),
        `${spec.name} unique in ALL_EXTENDED_STDLIB_FUNCTIONS`,
      ).toHaveLength(1);
    }

    const guide = generateOpenUIAgentGuide({
      catalog: openuiChatSurfaceCatalog,
    });
    expect(guide.markdown).toContain('ExternalSecretsSyncDriftCard');
    expect(guide.markdown).toContain('FlinkRocksdbSavepointBarrierCard');
    expect(guide.markdown).toContain('CnpgWalArchiveQuorumCard');
    expect(guide.markdown).toContain('CrossplaneCompositionDriftCard');

    expect(externalSecretsSyncVerdictOpenUI(4, 0, 0)).toBe(
      'ESO-SECRET-SYNC-FRESH',
    );
    expect(externalSecretsSyncVerdictOpenUI(150, 3, 9)).toBe(
      'SECRET-SYNC-FAILURE-OR-STALE-RISK',
    );
    expect(flinkCheckpointBackpressureVerdictOpenUI(12, 0, 18)).toBe(
      'FLINK-CHECKPOINTS-ALIGNED',
    );
    expect(flinkCheckpointBackpressureVerdictOpenUI(88, 2, 210)).toBe(
      'CHECKPOINT-TIMEOUT-OR-BACKPRESSURE-RISK',
    );
    expect(cnpgWalQuorumVerdictOpenUI(2, 1.5, 1)).toBe(
      'CNPG-QUORUM-ARCHIVED-HEALTHY',
    );
    expect(cnpgWalQuorumVerdictOpenUI(96, 128, 0)).toBe(
      'QUORUM-LOST-OR-WAL-STALLED-RISK',
    );
    expect(crossplaneCompositionDriftVerdictOpenUI(0, 0, 4)).toBe(
      'CROSSPLANE-COMPOSITION-SYNCED',
    );
    expect(crossplaneCompositionDriftVerdictOpenUI(3, 2, 45)).toBe(
      'MANAGED-RESOURCE-DRIFT-OR-API-RISK',
    );
    expect(
      externalSecretsStorePolicyVerdictOpenUI(
        `storeName=vault-prod; providerUrl=${VAULT_TLS}; authMode=workload-identity-jwt; refreshIntervalSec=300; enforceNamespaceAllowlist=true; caVerification=cabundle-pinned`,
      ),
    ).toBe('ESO-STORE-HARDENED');
    expect(
      flinkCheckpointPolicyVerdictOpenUI(
        'jobPipeline=fraud-stream; mode=EXACTLY_ONCE; checkpointIntervalSec=60; minPauseSec=30; incrementalRocksDb=true; unalignedCheckpoints=true; retainOnCancel=true',
      ),
    ).toBe('FLINK-STATE-HARDENED');
    expect(
      cnpgClusterPolicyVerdictOpenUI(
        'clusterName=pg-ledger; instances=3; minSyncReplicas=1; maxSyncReplicas=1; walArchiveTls=true; failFastReplicationSlots=true',
      ),
    ).toBe('CNPG-QUORUM-HARDENED');

    const rows = [
      { latencyMs: 10 },
      { latencyMs: 12 },
      { latencyMs: 14 },
      { latencyMs: 16 },
      { latencyMs: 18 },
      { latencyMs: 20 },
      { latencyMs: 22 },
      { latencyMs: 60 },
    ];
    expect(
      typeof moorsOctileKurtosisExcessValueOpenUI(rows, 'latencyMs', 4),
    ).toBe('number');
    expect(
      moorsOctileKurtosisExcessValueOpenUI(rows, '__proto__', 4),
    ).toBe(0);

    expect(
      evaluateOpenUIComputed('@ExternalSecretsSyncVerdict', [5, 0, 0], {
        data: {},
        params: {},
      }),
    ).toBe('ESO-SECRET-SYNC-FRESH');
  });

  it('parses OpenUI DSL, renders all 4 widgets interactively, emits zero-<style> Svelte codegen, and compiles multi-channel notifications', async () => {
    const catalog = createRichSurfaceCatalog();
    const program = [
      '$selectedTarget = ""',
      '$opsAction = ""',
      'esoCard = ExternalSecretsSyncDriftCard("esoCard", {"title":"External Secrets Sync Drift","param":"$selectedTarget","actionLabel":"Force ESO Reconcile","actionParam":"$opsAction","secrets":[{"id":"es1","namespaceSecretStore":"sec-prod/db-creds :: vault-prod","staleSecretAgeMin":145,"failedSyncAttempts":2,"provider429PerMin":6,"posture":"secret-sync-error-or-auth-expired-risk"}]})',
      'flCard = FlinkRocksdbSavepointBarrierCard("flCard", {"title":"Flink Checkpoint Backpressure","pipelines":[{"id":"fl1","jobOperatorPipeline":"fraud-enrich :: keyed-window","backpressureRatioPct":12.4,"failedCheckpoints":0,"stateSizeGib":24.5,"posture":"exactly-once-barriers-aligned-healthy"}]})',
      'pgCard = CnpgWalArchiveQuorumCard("pgCard", {"title":"CloudNativePG WAL Quorum","clusters":[{"id":"pg1","clusterPrimaryStandby":"pg-ledger-1 -> pg-ledger-2","walArchiveBacklogFiles":84,"replayLagMb":142,"syncStandbysReady":0,"posture":"quorum-degraded-or-archive-stalled-risk"}]})',
      'xpCard = CrossplaneCompositionDriftCard("xpCard", {"title":"Crossplane Composition Drift","compositions":[{"id":"xp1","claimCompositionTarget":"rds-prod :: xpostgresqlinstances.aws","driftedManagedResources":0,"providerApiErrors":0,"reconcileAgeMin":3,"posture":"composition-synced-managed-ready"}]})',
      'Stack("h67_eso_flink_cnpg_crossplane_ops", [esoCard, flCard, pgCard, xpCard], "Horizon 67 ESO, Flink, CloudNativePG & Crossplane Ops", "column")',
    ].join('\n');

    const parsed = parseOpenUIArbitraryProgram(program, {
      catalog,
      policy: TEST_POLICY,
      final: true,
    });
    expect(parsed.spec).not.toBeNull();
    if (!parsed.spec) throw new Error('Expected parsed SurfaceSpec');

    expect(
      computeExternalSecretsSyncDriftSummary([
        {
          id: 'es1',
          namespaceSecretStore: 'sec-prod/db-creds :: vault-prod',
          staleSecretAgeMin: 145,
          failedSyncAttempts: 2,
          provider429PerMin: 6,
          posture: 'secret-sync-error-or-auth-expired-risk',
        },
      ]).syncRiskCount,
    ).toBe(1);
    expect(
      computeFlinkRocksdbSavepointBarrierSummary([
        {
          id: 'fl1',
          jobOperatorPipeline: 'fraud-enrich :: keyed-window',
          backpressureRatioPct: 12.4,
          failedCheckpoints: 0,
          stateSizeGib: 24.5,
          posture: 'exactly-once-barriers-aligned-healthy',
        },
      ]).stalledRiskCount,
    ).toBe(0);
    expect(
      computeCnpgWalArchiveQuorumSummary([
        {
          id: 'pg1',
          clusterPrimaryStandby: 'pg-ledger-1 -> pg-ledger-2',
          walArchiveBacklogFiles: 84,
          replayLagMb: 142,
          syncStandbysReady: 0,
          posture: 'quorum-degraded-or-archive-stalled-risk',
        },
      ]).quorumOrArchiveRiskCount,
    ).toBe(1);
    expect(
      computeCrossplaneCompositionDriftSummary([
        {
          id: 'xp1',
          claimCompositionTarget: 'rds-prod :: xpostgresqlinstances.aws',
          driftedManagedResources: 0,
          providerApiErrors: 0,
          reconcileAgeMin: 3,
          posture: 'composition-synced-managed-ready',
        },
      ]).driftOrErrorRiskCount,
    ).toBe(0);

    const onParamChange = vi.fn();
    render(SurfaceRenderer, {
      spec: parsed.spec,
      paramBindings: parsed.paramBindings,
      catalog,
      policy: TEST_POLICY,
      onParamChange,
    });

    await fireEvent.click(
      screen.getByText('sec-prod/db-creds :: vault-prod'),
    );
    await fireEvent.click(screen.getByText('Force ESO Reconcile'));
    expect(onParamChange).toHaveBeenCalled();

    const compiled = compileSurfaceToSvelte(parsed.spec);
    expect(compiled.svelteCode).toContain('external-secrets-sync-drift-card');
    expect(compiled.svelteCode).toContain(
      'flink-rocksdb-savepoint-barrier-card',
    );
    expect(compiled.svelteCode).toContain('cnpg-wal-archive-quorum-card');
    expect(compiled.svelteCode).toContain(
      'crossplane-composition-drift-card',
    );
    expect(compiled.svelteCode).not.toContain('<style');

    const discord = compileSurfaceToDiscordComponentsV2(parsed.spec, {});
    const telegram = compileSurfaceToTelegramMessage(parsed.spec, {});
    const whatsapp = compileSurfaceToWhatsAppInteractive(parsed.spec, {});
    expect(JSON.stringify(discord)).toContain('sec-prod/db-creds');
    expect(telegram.text).toContain('fraud-enrich');
    expect(JSON.stringify(whatsapp)).toContain('Crossplane Composition Drift');
  });
});
