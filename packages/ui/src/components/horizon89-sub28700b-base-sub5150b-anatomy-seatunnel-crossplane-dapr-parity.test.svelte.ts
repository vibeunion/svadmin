import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import CrossplaneCompositionFunctionRevisionDriftPolicyInput, {
  inspectCrossplaneCompositionFunctionRevisionDriftPolicySpec,
} from './CrossplaneCompositionFunctionRevisionDriftPolicyInput.svelte';
import DaprActorPlacementWorkflowResiliencyPolicyInput, {
  inspectDaprActorPlacementWorkflowResiliencyPolicySpec,
} from './DaprActorPlacementWorkflowResiliencyPolicyInput.svelte';
import SeatunnelZetaCheckpointCdcBackpressurePolicyInput, {
  inspectSeatunnelZetaCheckpointCdcBackpressurePolicySpec,
} from './SeatunnelZetaCheckpointCdcBackpressurePolicyInput.svelte';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, '../../../..');

afterEach(() => {
  cleanup();
});

describe('Horizon-89 sub-28.7KB base.css + sub-5.15KB 7-module anatomy CSS + sub-1.2KB aliases.css (-4,252 B) & Apache SeaTunnel 2.3.9+ / CNCF Crossplane v1.20+ / CNCF Dapr v1.15+ ProForm parity (78 cumulative H64..89 pairs)', () => {
  it('unifies 23 .dark semantic aliases into aliases.css, consolidates 16 [data-theme] preset derivations in base.css, and retires superseded anatomy/@supports rules', () => {
    const baseCss = readFileSync(resolve(HERE, '../styles/base.css'), 'utf8');
    const aliasesCss = readFileSync(resolve(HERE, '../styles/aliases.css'), 'utf8');
    const docsCss = readFileSync(resolve(REPO_ROOT, 'docs/src/styles/custom.css'), 'utf8');
    const aiCss = readFileSync(resolve(REPO_ROOT, 'packages/ai-elements/src/styles/ai-components.css'), 'utf8');
    const entCss = readFileSync(resolve(REPO_ROOT, 'packages/ui-enterprise/styles/enterprise-components.css'), 'utf8');

    const anatomyFiles = [
      'actions-and-badges.css',
      'activity-and-auth.css',
      'content-and-metrics.css',
      'inputs-and-dialogs.css',
      'pickers-and-navigation.css',
      'selection-and-menus.css',
      'shell-and-panels.css',
    ] as const;
    const anatomyMap = Object.fromEntries(
      anatomyFiles.map((f) => [
        f,
        readFileSync(resolve(HERE, '../styles/anatomy', f), 'utf8'),
      ]),
    ) as Record<(typeof anatomyFiles)[number], string>;
    const totalAnatomyBytes = Object.values(anatomyMap).reduce(
      (acc, txt) => acc + Buffer.byteLength(txt, 'utf8'),
      0,
    );

    expect(Buffer.byteLength(baseCss, 'utf8')).toBeLessThanOrEqual(28700);
    expect(Buffer.byteLength(aliasesCss, 'utf8')).toBeLessThanOrEqual(1200);
    expect(totalAnatomyBytes).toBeLessThanOrEqual(5150);
    expect(1 - totalAnatomyBytes / 158079).toBeGreaterThan(0.967);
    expect(Buffer.byteLength(docsCss, 'utf8')).toBeLessThanOrEqual(762);
    expect(Buffer.byteLength(aiCss, 'utf8')).toBeLessThanOrEqual(560);
    expect(Buffer.byteLength(entCss, 'utf8')).toBeLessThanOrEqual(190);

    expect(aliasesCss).not.toContain('--color-chart-6:');
    expect(aliasesCss).toContain('.dark,.svadmin-theme-dark,[data-color-scheme="dark"]');
    expect(anatomyMap['actions-and-badges.css']).not.toContain('@supports(color:color-mix');
    expect(anatomyMap['content-and-metrics.css']).not.toContain('.svadmin-table-head{');
    expect(anatomyMap['shell-and-panels.css']).not.toContain('.svadmin-data-panel');
    expect(anatomyMap['shell-and-panels.css']).not.toContain('.svadmin-page-header__title');
    expect(anatomyMap['inputs-and-dialogs.css']).not.toContain('.svadmin-table-cell');

    for (const svelteFile of [
      './SeatunnelZetaCheckpointCdcBackpressurePolicyInput.svelte',
      './CrossplaneCompositionFunctionRevisionDriftPolicyInput.svelte',
      './DaprActorPlacementWorkflowResiliencyPolicyInput.svelte',
      './pro-form/ProFormSeatunnelZetaCheckpointCdcBackpressurePolicy.svelte',
      './pro-form/ProFormCrossplaneCompositionFunctionRevisionDriftPolicy.svelte',
      './pro-form/ProFormDaprActorPlacementWorkflowResiliencyPolicy.svelte',
    ]) {
      const src = readFileSync(resolve(HERE, svelteFile), 'utf8');
      expect(src, svelteFile).not.toContain('<style');
      expect(src, svelteFile).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
      expect(src.split('\n').length, svelteFile).toBeLessThan(800);
    }
  });

  it('enforces Apache SeaTunnel Zeta, CNCF Crossplane Pipeline, and CNCF Dapr Placement/Outbox invariants while rejecting prototype pollution', () => {
    expect(
      inspectSeatunnelZetaCheckpointCdcBackpressurePolicySpec('engineJobProfile=__proto__').valid,
    ).toBe(false);
    expect(
      inspectSeatunnelZetaCheckpointCdcBackpressurePolicySpec(
        'engineJobProfile=bad_wait_slot; checkpointIntervalMs=300000; checkpointTimeoutMs=30000; checkpointStoragePlugin=s3; storageNamespace=/seatunnel/ckpt/; maxRetainedCheckpoints=20; dynamicSlotEnabled=true; jobScheduleStrategy=WAIT; exactlyOnceEnabled=true; cdcParallelism=8; serverIdSpanWidth=16; startupMode=initial; stopMode=never',
      ).valid,
    ).toBe(false);
    expect(
      inspectSeatunnelZetaCheckpointCdcBackpressurePolicySpec(
        'engineJobProfile=bad_ns; checkpointIntervalMs=300000; checkpointTimeoutMs=30000; checkpointStoragePlugin=s3; storageNamespace=/seatunnel/ckpt; maxRetainedCheckpoints=20; dynamicSlotEnabled=true; jobScheduleStrategy=REJECT; exactlyOnceEnabled=true; cdcParallelism=8; serverIdSpanWidth=16; startupMode=initial; stopMode=never',
      ).valid,
    ).toBe(false);
    expect(
      inspectSeatunnelZetaCheckpointCdcBackpressurePolicySpec(
        'engineJobProfile=bad_server_id; checkpointIntervalMs=300000; checkpointTimeoutMs=30000; checkpointStoragePlugin=s3; storageNamespace=/seatunnel/ckpt/; maxRetainedCheckpoints=20; dynamicSlotEnabled=true; jobScheduleStrategy=REJECT; exactlyOnceEnabled=true; cdcParallelism=12; serverIdSpanWidth=4; startupMode=initial; stopMode=never',
      ).valid,
    ).toBe(false);

    expect(
      inspectCrossplaneCompositionFunctionRevisionDriftPolicySpec(
        'compositionPipelineProfile=bad_legacy_mix; compositionMode=Pipeline; legacyPatchResourcesCount=2; revisionActivationPolicy=Automatic; managementPolicies=Observe,Create,Update; deletionPolicy=Orphan; hasInitProviderBlock=false; maxReconcileRate=10; kubeClientQps=50; kubeClientBurst=100',
      ).valid,
    ).toBe(false);
    expect(
      inspectCrossplaneCompositionFunctionRevisionDriftPolicySpec(
        'compositionPipelineProfile=orphan_clobber; compositionMode=Pipeline; legacyPatchResourcesCount=0; revisionActivationPolicy=Automatic; managementPolicies=Observe,Create,Update,Delete; deletionPolicy=Orphan; hasInitProviderBlock=false; maxReconcileRate=10; kubeClientQps=50; kubeClientBurst=100',
      ).posture,
    ).toBe('management-delete-overrides-orphan-or-empty-pause-risk');

    expect(
      inspectDaprActorPlacementWorkflowResiliencyPolicySpec(
        'actorTypeProfile=dapr.internal.default.orderwf.workflow; actorIdleTimeoutMin=60; actorScanIntervalSec=30; drainRebalancedActors=true; drainOngoingCallTimeoutSec=4; placementDisseminateTimeoutSec=8; actorsDisseminateTimeoutSec=30; reentrancyEnabled=false; maxStackDepth=32; outboxEnabled=true; stateStoreTransactional=true; outboxProjectionKeyAligned=true; circuitBreakerMaxRequests=1; circuitBreakerTimeoutSec=60',
      ).valid,
    ).toBe(false);
    expect(
      inspectDaprActorPlacementWorkflowResiliencyPolicySpec(
        'actorTypeProfile=OrderSagaActor; actorIdleTimeoutMin=60; actorScanIntervalSec=30; drainRebalancedActors=true; drainOngoingCallTimeoutSec=4; placementDisseminateTimeoutSec=8; actorsDisseminateTimeoutSec=30; reentrancyEnabled=false; maxStackDepth=32; outboxEnabled=true; stateStoreTransactional=false; outboxProjectionKeyAligned=true; circuitBreakerMaxRequests=1; circuitBreakerTimeoutSec=60',
      ).valid,
    ).toBe(false);
  });

  it('renders interactive PolicyInput presets and updates posture badges across all 3 Horizon-89 controls', async () => {
    render(SeatunnelZetaCheckpointCdcBackpressurePolicyInput);
    expect(screen.getByTestId('svadmin-seatunnel-zeta-policy-posture-badge').textContent).toContain(
      'SEATUNNEL ZETA+CDC HARDENED',
    );
    await fireEvent.click(screen.getByText(/Deprecated LocalFile Split-Brain Storage/));
    expect(screen.getByTestId('svadmin-seatunnel-zeta-policy-posture-badge').textContent).toContain(
      'LOCALFILE / CDC BACKPRESSURE RISK',
    );
    cleanup();

    render(CrossplaneCompositionFunctionRevisionDriftPolicyInput);
    expect(
      screen.getByTestId('svadmin-crossplane-composition-policy-posture-badge').textContent,
    ).toContain('CROSSPLANE PIPELINE+ORPHAN HARDENED');
    cleanup();

    render(DaprActorPlacementWorkflowResiliencyPolicyInput);
    expect(
      screen.getByTestId('svadmin-dapr-actor-workflow-policy-posture-badge').textContent,
    ).toContain('DAPR PLACEMENT+OUTBOX HARDENED');
  });
});
