import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_CILIUM_PGBOUNCER_OTEL_ARGOCD_STDLIB_FUNCTIONS,
  cniPolicyDropVerdictOpenUI,
  computeArgocdGitopsDriftSummary,
  computeCiliumNetworkPolicyDropSummary,
  computeOtelCollectorBackpressureSummary,
  computePgbouncerTransactionPoolSummary,
  evaluateOpenUIComputed,
  generateOpenUIAgentGuide,
  gitopsSyncDriftVerdictOpenUI,
  ociImagePinVerdictOpenUI,
  openuiChatSurfaceCatalog,
  otelBackpressureVerdictOpenUI,
  parseOpenUIArbitraryProgram,
  pgPoolQueueVerdictOpenUI,
  quartileSkewnessOpenUI,
  sshKeyStrengthVerdictOpenUI,
  trimeanValueOpenUI,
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

describe('Horizon-51 Lane 2: OpenUI Cilium/PgBouncer/OTel/ArgoCD Widgets (171 Rich / 162 Chat / 183 Total) & 285-Fn Zero-Eval Stdlib', () => {
  it('registers 171 Rich / 162 Chat widgets and 285 unique zero-eval stdlib functions with prototype-pollution immunity', () => {
    const richDefs = createRichSurfaceDefinitions();
    const richCat = createRichSurfaceCatalog();
    expect(richDefs.widgets.length).toBeGreaterThanOrEqual(171);
    expect(richCat.widgets.length).toBeGreaterThanOrEqual(171);
    expect(openuiChatSurfaceCatalog.widgets.length).toBeGreaterThanOrEqual(162);
    expect(BUILTIN_CILIUM_PGBOUNCER_OTEL_ARGOCD_STDLIB_FUNCTIONS).toHaveLength(8);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(285);

    for (const spec of BUILTIN_CILIUM_PGBOUNCER_OTEL_ARGOCD_STDLIB_FUNCTIONS) {
      expect(
        ALL_EXTENDED_STDLIB_FUNCTIONS.filter((f) => f.name === spec.name),
        `${spec.name} unique in ALL_EXTENDED_STDLIB_FUNCTIONS`,
      ).toHaveLength(1);
    }

    const guide = generateOpenUIAgentGuide({
      catalog: openuiChatSurfaceCatalog,
    });
    expect(guide.markdown).toContain('CiliumNetworkPolicyDropCard');
    expect(guide.markdown).toContain('PgbouncerTransactionPoolCard');
    expect(guide.markdown).toContain('OtelCollectorBackpressureCard');
    expect(guide.markdown).toContain('ArgocdGitopsDriftCard');
    expect(guide.markdown).toContain('@CniPolicyDropVerdict');
    expect(guide.markdown).toContain('@QuartileSkewness');

    expect(cniPolicyDropVerdictOpenUI(120, 800, true)).toBe('POLICY_DENY_SPIKE');
    expect(cniPolicyDropVerdictOpenUI(0, 0, true)).toBe('ENFORCING_ZERO_DROP');

    expect(pgPoolQueueVerdictOpenUI(42, 98, 100, 480)).toBe('SERVER_POOL_EXHAUSTED');
    expect(pgPoolQueueVerdictOpenUI(0, 20, 100, 1)).toBe('POOL_BALANCED');

    expect(otelBackpressureVerdictOpenUI(95, 3.2)).toBe('EXPORTER_DROPPING_SPANS');
    expect(otelBackpressureVerdictOpenUI(18, 0)).toBe('PIPELINE_HEALTHY');

    expect(gitopsSyncDriftVerdictOpenUI(6, 1, false)).toBe('DEGRADED_PRUNE_BLOCKED');
    expect(gitopsSyncDriftVerdictOpenUI(0, 0, true)).toBe('SYNCED_HEALTHY');

    expect(
      ociImagePinVerdictOpenUI(
        'ghcr.io/org/app:1.0.0@sha256:9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
      ),
    ).toBe('DIGEST_PINNED_IMMUTABLE');
    expect(ociImagePinVerdictOpenUI('nginx:latest')).toBe('MUTABLE_FLOATING_RISK');
    expect(sshKeyStrengthVerdictOpenUI('ssh-ed25519 AAAA...')).toBe('MODERN_STRONG_KEY');
    expect(sshKeyStrengthVerdictOpenUI('ssh-dss AAAA...')).toBe('DEPRECATED_WEAK_KEY');

    expect(trimeanValueOpenUI([10, 20, 30, 40, 50], undefined, 2)).toBe(30);
    expect(trimeanValueOpenUI([{ v: 10 }], '__proto__', 2)).toBe(0);
    expect(quartileSkewnessOpenUI([10, 20, 30, 40, 100], undefined, 3)).toBe(0);
    expect(quartileSkewnessOpenUI([10, 12, 15, 40, 90], undefined, 3)).toBeGreaterThan(0);
    expect(quartileSkewnessOpenUI([{ v: 10 }], 'constructor', 3)).toBe(0);

    expect(
      evaluateOpenUIComputed('@CniPolicyDropVerdict', [0, 0], {
        data: {},
        params: {},
      }),
    ).toBe('ENFORCING_ZERO_DROP');
    expect(
      evaluateOpenUIComputed('@TrimeanValue', [[10, 20, 30, 40, 50]], {
        data: {},
        params: {},
      }),
    ).toBe(30);
  });

  it('parses OpenUI Lang programs, renders interactive cards with $param & actionParam, and compiles zero-<style> Svelte codegen & IM channels', async () => {
    const catalog = createRichSurfaceCatalog();
    const program = [
      '$cniId = ""',
      '$cniAct = ""',
      'c1 = CiliumNetworkPolicyDropCard("cn1", {"title":"Cilium Drops","param":"$cniId","actionLabel":"Hubble","actionParam":"$cniAct","policies":[{"id":"p1","policyName":"deny-egress","direction":"egress","droppedPps":88,"auditDeniedCount":610,"posture":"policy-deny-spike"}]})',
      'p1 = PgbouncerTransactionPoolCard("pg1", {"title":"PgBouncer Pool","pools":[{"id":"pl1","databasePool":"orders_rw","clWaiting":30,"svActive":100,"maxPoolSize":100,"maxWaitMs":510,"posture":"server-pool-exhausted"}]})',
      'o1 = OtelCollectorBackpressureCard("ot1", {"title":"OTel Collector","pipelines":[{"id":"pp1","pipelineName":"traces/ch","spansPerSec":52000,"queueFillPct":94,"refusedSpansPct":2.5,"posture":"exporter-dropping-spans"}]})',
      'a1 = ArgocdGitopsDriftCard("ag1", {"title":"ArgoCD Drift","apps":[{"id":"ap1","appName":"prod-mesh","targetRevision":"main@3abd53d","driftedResources":3,"selfHealEnabled":false,"posture":"out-of-sync-drifted"}]})',
      'Stack("h51_ops_live", [c1, p1, o1, a1], "Horizon 51 Cloud-Native Operations", "column")',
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
    expect(svelteOut.svelteCode).toContain('data-surface-widget="cilium-network-policy-drop-card"');
    expect(svelteOut.svelteCode).toContain('data-surface-widget="pgbouncer-transaction-pool-card"');
    expect(svelteOut.svelteCode).toContain('data-surface-widget="otel-collector-backpressure-card"');
    expect(svelteOut.svelteCode).toContain('data-surface-widget="argocd-gitops-drift-card"');

    const tg = compileSurfaceToTelegramMessage(parsed.spec, {});
    const dc = compileSurfaceToDiscordComponentsV2(parsed.spec, {});
    const wa = compileSurfaceToWhatsAppInteractive(parsed.spec, {});
    expect(tg.text).toContain('deny-egress');
    expect(JSON.stringify(dc)).toContain('PgBouncer Pool');
    expect(JSON.stringify(wa)).toContain('ArgoCD Drift');

    const onParamChange = vi.fn();
    const view = render(SurfaceRenderer, {
      spec: parsed.spec,
      paramBindings: parsed.paramBindings,
      catalog,
      policy: TEST_POLICY,
      onParamChange,
    });
    await fireEvent.click(view.getByTestId('cilium-item-p1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ cniId: 'p1' }),
    );
    await fireEvent.click(view.getByTestId('cilium-action-btn'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ cniAct: 'p1' }),
    );

    expect(
      computeCiliumNetworkPolicyDropSummary([
        {
          id: 'p1',
          policyName: 'p1',
          direction: 'egress',
          droppedPps: 12.5,
          auditDeniedCount: 4,
          posture: 'policy-deny-spike',
        },
      ]).spikeCount,
    ).toBe(1);
    expect(
      computePgbouncerTransactionPoolSummary([
        {
          id: 'pl1',
          databasePool: 'orders',
          clWaiting: 10,
          svActive: 100,
          maxPoolSize: 100,
          maxWaitMs: 320,
          posture: 'server-pool-exhausted',
        },
      ]).exhaustedCount,
    ).toBe(1);
    expect(
      computeOtelCollectorBackpressureSummary([
        {
          id: 'pp1',
          pipelineName: 'traces',
          spansPerSec: 1000,
          queueFillPct: 92,
          refusedSpansPct: 1.5,
          posture: 'exporter-dropping-spans',
        },
      ]).droppingCount,
    ).toBe(1);
    expect(
      computeArgocdGitopsDriftSummary([
        {
          id: 'ap1',
          appName: 'mesh',
          targetRevision: 'HEAD',
          driftedResources: 2,
          selfHealEnabled: true,
          posture: 'out-of-sync-drifted',
        },
      ]).driftedAppCount,
    ).toBe(1);
  });
});
