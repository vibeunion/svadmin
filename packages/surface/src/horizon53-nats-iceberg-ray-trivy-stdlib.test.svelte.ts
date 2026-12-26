import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_NATS_ICEBERG_RAY_TRIVY_STDLIB_FUNCTIONS,
  bowleySkewnessOpenUI,
  computeIcebergCompactionHealthSummary,
  computeNatsJetstreamConsumerLagSummary,
  computeRayClusterActorQuotaSummary,
  computeTrivyImageVulnGateSummary,
  containerVulnGateVerdictOpenUI,
  didMethodVerdictOpenUI,
  evaluateOpenUIComputed,
  generateOpenUIAgentGuide,
  icebergSmallFileVerdictOpenUI,
  jetstreamConsumerVerdictOpenUI,
  k8sQuantityBytesOpenUI,
  openuiChatSurfaceCatalog,
  parseOpenUIArbitraryProgram,
  quartileDispersionCoeffOpenUI,
  rayObjectSpillVerdictOpenUI,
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

describe('Horizon-53 Lane 2: OpenUI NATS/Iceberg/Ray/Trivy Widgets (179 Rich / 170 Chat / 191 Total) & 301-Fn Zero-Eval Stdlib', () => {
  it('registers >= 179 Rich / >= 170 Chat widgets and >= 301 unique zero-eval stdlib functions with prototype-pollution immunity', () => {
    const richDefs = createRichSurfaceDefinitions();
    const richCat = createRichSurfaceCatalog();
    expect(richDefs.widgets.length).toBeGreaterThanOrEqual(179);
    expect(richCat.widgets.length).toBeGreaterThanOrEqual(179);
    expect(openuiChatSurfaceCatalog.widgets.length).toBeGreaterThanOrEqual(170);
    expect(BUILTIN_NATS_ICEBERG_RAY_TRIVY_STDLIB_FUNCTIONS).toHaveLength(8);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(301);

    for (const spec of BUILTIN_NATS_ICEBERG_RAY_TRIVY_STDLIB_FUNCTIONS) {
      expect(
        ALL_EXTENDED_STDLIB_FUNCTIONS.filter((f) => f.name === spec.name),
        `${spec.name} unique in ALL_EXTENDED_STDLIB_FUNCTIONS`,
      ).toHaveLength(1);
    }

    const guide = generateOpenUIAgentGuide({
      catalog: openuiChatSurfaceCatalog,
    });
    expect(guide.markdown).toContain('NatsJetstreamConsumerLagCard');
    expect(guide.markdown).toContain('IcebergCompactionHealthCard');
    expect(guide.markdown).toContain('RayClusterActorQuotaCard');
    expect(guide.markdown).toContain('TrivyImageVulnGateCard');
    expect(guide.markdown).toContain('@JetstreamConsumerVerdict');
    expect(guide.markdown).toContain('@QuartileDispersionCoeff');

    expect(jetstreamConsumerVerdictOpenUI(1900, 150, 2000)).toBe(
      'REDELIVERY_STORM_OR_STALLED',
    );
    expect(jetstreamConsumerVerdictOpenUI(10, 0, 2000)).toBe('DRAINING_NOMINAL');

    expect(icebergSmallFileVerdictOpenUI(60, 800, 120)).toBe(
      'SMALL_FILE_AMPLIFICATION_RISK',
    );
    expect(icebergSmallFileVerdictOpenUI(5, 2, 4)).toBe('COMPACTED_OPTIMAL');

    expect(rayObjectSpillVerdictOpenUI(94, 200, 10)).toBe(
      'OBJECT_SPILL_OR_OOM_RISK',
    );
    expect(rayObjectSpillVerdictOpenUI(40, 0, 0)).toBe('SCHEDULED_HEALTHY');

    expect(containerVulnGateVerdictOpenUI(2, 75, 1)).toBe(
      'KEV_OR_CRITICAL_FIXABLE_BLOCKED',
    );
    expect(containerVulnGateVerdictOpenUI(0, 1.5, 0)).toBe('GATE_PASSED_CLEAN');

    expect(k8sQuantityBytesOpenUI('2Gi')).toBe(2147483648);
    expect(k8sQuantityBytesOpenUI('500m')).toBe(0.5);

    expect(
      didMethodVerdictOpenUI('did:web:trust.corp.example:agents:signer#key-1'),
    ).toBe('VERIFIABLE_ANCHORED_DID');
    expect(didMethodVerdictOpenUI('did:web:localhost%3A8443:dev')).toBe(
      'LOCALHOST_OR_UNPINNED_WEB_RISK',
    );
    expect(didMethodVerdictOpenUI('did:web:__proto__:bad')).toBe('INVALID_DID');

    expect(bowleySkewnessOpenUI([10, 20, 30, 40, 50], undefined, 4)).toBe(0);
    expect(bowleySkewnessOpenUI([{ v: 10 }], '__proto__', 4)).toBe(0);
    expect(
      quartileDispersionCoeffOpenUI([10, 20, 30, 40, 50], undefined, 4),
    ).toBe(0.3333);
    expect(quartileDispersionCoeffOpenUI([{ v: 10 }], 'constructor', 4)).toBe(0);

    expect(
      evaluateOpenUIComputed('@K8sQuantityBytes', ['1Mi'], {
        data: {},
        params: {},
      }),
    ).toBe(1048576);
    expect(
      evaluateOpenUIComputed(
        '@QuartileDispersionCoeff',
        [[10, 20, 30, 40, 50]],
        { data: {}, params: {} },
      ),
    ).toBe(0.3333);
  });

  it('parses OpenUI Lang programs, renders interactive cards with $param & actionParam, and compiles zero-<style> Svelte codegen & IM channels', async () => {
    const catalog = createRichSurfaceCatalog();
    const program = [
      '$natsId = ""',
      '$natsAct = ""',
      'n1 = NatsJetstreamConsumerLagCard("nj1", {"title":"JetStream Consumers","param":"$natsId","actionLabel":"Drain","actionParam":"$natsAct","consumers":[{"id":"c1","streamConsumer":"ORDERS/projector","ackPending":1950,"maxAckPending":2000,"redeliveredCount":320,"posture":"redelivery-storm-or-stalled"}]})',
      'i1 = IcebergCompactionHealthCard("ic1", {"title":"Iceberg Tables","tables":[{"id":"t1","tableName":"finops.gpu_events","smallFileRatioPct":58.2,"deleteFileCount":920,"uncollectedSnapshots":130,"posture":"small-file-amplification-risk"}]})',
      'r1 = RayClusterActorQuotaCard("ry1", {"title":"Ray Actor Pools","pools":[{"id":"p1","actorPool":"vllm-h100","allocatedGpus":32,"pendingGpuTasks":14,"plasmaFillPct":93.1,"spilledMbPerSec":240,"posture":"object-spill-or-oom-risk"}]})',
      't1 = TrivyImageVulnGateCard("tv1", {"title":"Trivy Gate","images":[{"id":"img1","imageRef":"registry.internal/gw:1.31","criticalFixable":2,"maxEpssPct":88.5,"kevMatchedCount":1,"posture":"kev-or-critical-fixable-blocked"}]})',
      'Stack("h53_lake_ai_ops", [n1, i1, r1, t1], "Horizon 53 Streaming, Lakehouse & Ray Ops", "column")',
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
      'data-surface-widget="nats-jetstream-consumer-lag-card"',
    );
    expect(svelteOut.svelteCode).toContain(
      'data-surface-widget="iceberg-compaction-health-card"',
    );
    expect(svelteOut.svelteCode).toContain(
      'data-surface-widget="ray-cluster-actor-quota-card"',
    );
    expect(svelteOut.svelteCode).toContain(
      'data-surface-widget="trivy-image-vuln-gate-card"',
    );

    const tg = compileSurfaceToTelegramMessage(parsed.spec, {});
    const dc = compileSurfaceToDiscordComponentsV2(parsed.spec, {});
    const wa = compileSurfaceToWhatsAppInteractive(parsed.spec, {});
    expect(tg.text).toContain('ORDERS/projector');
    expect(JSON.stringify(dc)).toContain('Iceberg Tables');
    expect(JSON.stringify(wa)).toContain('Trivy Gate');

    const onParamChange = vi.fn();
    const view = render(SurfaceRenderer, {
      spec: parsed.spec,
      paramBindings: parsed.paramBindings,
      catalog,
      policy: TEST_POLICY,
      onParamChange,
    });
    await fireEvent.click(view.getByTestId('nats-item-c1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ natsId: 'c1' }),
    );
    await fireEvent.click(view.getByTestId('nats-action-btn'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ natsAct: 'c1' }),
    );

    expect(
      computeNatsJetstreamConsumerLagSummary([
        {
          id: 'c1',
          streamConsumer: 'ORDERS/p1',
          ackPending: 2000,
          maxAckPending: 2000,
          redeliveredCount: 50,
          posture: 'redelivery-storm-or-stalled',
        },
      ]).stalledConsumerCount,
    ).toBe(1);
    expect(
      computeIcebergCompactionHealthSummary([
        {
          id: 't1',
          tableName: 'tbl',
          smallFileRatioPct: 55,
          deleteFileCount: 600,
          uncollectedSnapshots: 120,
          posture: 'small-file-amplification-risk',
        },
      ]).amplifiedTableCount,
    ).toBe(1);
    expect(
      computeRayClusterActorQuotaSummary([
        {
          id: 'p1',
          actorPool: 'pool',
          allocatedGpus: 8,
          pendingGpuTasks: 4,
          plasmaFillPct: 92,
          spilledMbPerSec: 120,
          posture: 'object-spill-or-oom-risk',
        },
      ]).spillingPoolCount,
    ).toBe(1);
    expect(
      computeTrivyImageVulnGateSummary([
        {
          id: 'img1',
          imageRef: 'app:1',
          criticalFixable: 1,
          maxEpssPct: 80,
          kevMatchedCount: 1,
          posture: 'kev-or-critical-fixable-blocked',
        },
      ]).blockedImageCount,
    ).toBe(1);
  });
});
