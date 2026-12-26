import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_EBPF_JWKS_CLICKHOUSE_TEMPORAL_STDLIB_FUNCTIONS,
  computeClickhouseMergePartSummary,
  computeEbpfProbeOverheadSummary,
  computeOidcJwkKeysetRotationSummary,
  computeTemporalWorkflowDlqSummary,
  ebpfOverheadVerdictOpenUI,
  evaluateOpenUIComputed,
  generateOpenUIAgentGuide,
  jwksRotationVerdictOpenUI,
  jwtAlgSecurityVerdictOpenUI,
  macAddressClassOpenUI,
  mergeTreePartsVerdictOpenUI,
  midrangeValueOpenUI,
  openuiChatSurfaceCatalog,
  parseOpenUIArbitraryProgram,
  rootMeanSquareOpenUI,
  workflowReplayVerdictOpenUI,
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

describe('Horizon-50 Milestone Lane 2: OpenUI eBPF/JWKS/ClickHouse/Temporal Widgets (167 Rich / 158 Chat / 179 Total) & 277-Fn Zero-Eval Stdlib', () => {
  it('registers 167 Rich / 158 Chat widgets and 277 unique zero-eval stdlib functions with prototype-pollution immunity', () => {
    const richDefs = createRichSurfaceDefinitions();
    const richCat = createRichSurfaceCatalog();
    expect(richDefs.widgets.length).toBeGreaterThanOrEqual(167);
    expect(richCat.widgets.length).toBeGreaterThanOrEqual(167);
    expect(openuiChatSurfaceCatalog.widgets.length).toBeGreaterThanOrEqual(158);
    expect(BUILTIN_EBPF_JWKS_CLICKHOUSE_TEMPORAL_STDLIB_FUNCTIONS).toHaveLength(8);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(277);

    for (const spec of BUILTIN_EBPF_JWKS_CLICKHOUSE_TEMPORAL_STDLIB_FUNCTIONS) {
      expect(
        ALL_EXTENDED_STDLIB_FUNCTIONS.filter((f) => f.name === spec.name),
        `${spec.name} unique in ALL_EXTENDED_STDLIB_FUNCTIONS`,
      ).toHaveLength(1);
    }

    const guide = generateOpenUIAgentGuide({
      catalog: openuiChatSurfaceCatalog,
    });
    expect(guide.markdown).toContain('EbpfProbeOverheadCard');
    expect(guide.markdown).toContain('OidcJwkKeysetRotationCard');
    expect(guide.markdown).toContain('ClickhouseMergePartCard');
    expect(guide.markdown).toContain('TemporalWorkflowDlqCard');
    expect(guide.markdown).toContain('@EbpfOverheadVerdict');
    expect(guide.markdown).toContain('@MidrangeValue');

    expect(ebpfOverheadVerdictOpenUI(6.4, 12.5)).toBe('CPU_BUDGET_BREACH');
    expect(ebpfOverheadVerdictOpenUI(0.7, 0)).toBe('JIT_NOMINAL');

    expect(jwksRotationVerdictOpenUI(95, 90, false)).toBe('NO_STANDBY_OVERDUE');
    expect(jwksRotationVerdictOpenUI(30, 90, true)).toBe('DUAL_KEY_HEALTHY');

    expect(mergeTreePartsVerdictOpenUI(290, 300, 12000)).toBe('INSERT_THROTTLED');
    expect(mergeTreePartsVerdictOpenUI(24, 300, 100)).toBe('COMPACTION_OPTIMAL');

    expect(workflowReplayVerdictOpenUI(10, 4, 12)).toBe('NONDET_REPLAY_POISON');
    expect(workflowReplayVerdictOpenUI(0, 0, 0)).toBe('DETERMINISTIC_CLEAN');

    expect(macAddressClassOpenUI('52:54:00:AB:CD:EF')).toBe('UNICAST_LOCAL_ADMIN');
    expect(macAddressClassOpenUI('FF:FF:FF:FF:FF:FF')).toBe('BROADCAST_ALL');
    expect(jwtAlgSecurityVerdictOpenUI('ES256')).toBe('ASYMMETRIC_STRONG');
    expect(jwtAlgSecurityVerdictOpenUI('none')).toBe('ALG_NONE_CRITICAL');

    expect(rootMeanSquareOpenUI([3, 3, 3], undefined, 2)).toBe(3);
    expect(rootMeanSquareOpenUI([{ v: 10 }], '__proto__', 2)).toBe(0);
    expect(midrangeValueOpenUI([10, 20, 50], undefined, 2)).toBe(30);
    expect(midrangeValueOpenUI([{ v: 10 }], 'constructor', 2)).toBe(0);

    expect(
      evaluateOpenUIComputed('@EbpfOverheadVerdict', [0.5, 0], {
        data: {},
        params: {},
      }),
    ).toBe('JIT_NOMINAL');
    expect(
      evaluateOpenUIComputed('@MidrangeValue', [[4, 16]], {
        data: {},
        params: {},
      }),
    ).toBe(10);
  });

  it('parses OpenUI Lang programs, renders interactive cards with $param & actionParam, and compiles zero-<style> Svelte codegen & IM channels', async () => {
    const catalog = createRichSurfaceCatalog();
    const program = [
      '$ebpfId = ""',
      '$ebpfAct = ""',
      'e1 = EbpfProbeOverheadCard("eb1", {"title":"eBPF Telemetry","param":"$ebpfId","actionLabel":"Throttle","actionParam":"$ebpfAct","probes":[{"id":"p1","probeName":"xdp_syn_guard","hookPoint":"xdp/eth0","cpuOverheadPct":0.8,"ringbufDropPct":0,"verifiedInstructions":4100,"posture":"jit-nominal"}]})',
      'j1 = OidcJwkKeysetRotationCard("jk1", {"title":"OIDC JWKS","keys":[{"id":"k1","kid":"es256-q4","alg":"ES256","stage":"active-signing","ageDays":40,"maxAgeDays":90,"posture":"dual-key-healthy"}]})',
      'c1 = ClickhouseMergePartCard("ch1", {"title":"MergeTree Parts","tables":[{"id":"t1","tableName":"otel.traces","activeParts":292,"throttleThresholdParts":300,"mergeBacklogMb":9400,"posture":"insert-throttled"}]})',
      'w1 = TemporalWorkflowDlqCard("tw1", {"title":"Temporal DLQ","queues":[{"id":"q1","taskQueue":"tq-orders","stuckWorkflows":4,"nonDetErrors":2,"dlqTasks":5,"posture":"nondet-replay-poison"}]})',
      'Stack("h50_ops_live", [e1, j1, c1, w1], "Horizon 50 Enterprise Operations", "column")',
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
    expect(svelteOut.svelteCode).toContain('data-surface-widget="ebpf-probe-overhead-card"');
    expect(svelteOut.svelteCode).toContain('data-surface-widget="oidc-jwk-keyset-rotation-card"');
    expect(svelteOut.svelteCode).toContain('data-surface-widget="clickhouse-merge-part-card"');
    expect(svelteOut.svelteCode).toContain('data-surface-widget="temporal-workflow-dlq-card"');

    const tg = compileSurfaceToTelegramMessage(parsed.spec, {});
    const dc = compileSurfaceToDiscordComponentsV2(parsed.spec, {});
    const wa = compileSurfaceToWhatsAppInteractive(parsed.spec, {});
    expect(tg.text).toContain('xdp_syn_guard');
    expect(JSON.stringify(dc)).toContain('OIDC JWKS');
    expect(JSON.stringify(wa)).toContain('Temporal DLQ');

    const onParamChange = vi.fn();
    const view = render(SurfaceRenderer, {
      spec: parsed.spec,
      paramBindings: parsed.paramBindings,
      catalog,
      policy: TEST_POLICY,
      onParamChange,
    });
    await fireEvent.click(view.getByTestId('ebpf-item-p1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ ebpfId: 'p1' }),
    );
    await fireEvent.click(view.getByTestId('ebpf-action-btn'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ ebpfAct: 'p1' }),
    );

    expect(
      computeEbpfProbeOverheadSummary([
        {
          id: 'p1',
          probeName: 'xdp',
          hookPoint: 'xdp/eth0',
          cpuOverheadPct: 1.5,
          ringbufDropPct: 0,
          verifiedInstructions: 2000,
          posture: 'jit-nominal',
        },
      ]).totalCpuPct,
    ).toBe(1.5);
    expect(
      computeOidcJwkKeysetRotationSummary([
        {
          id: 'k1',
          kid: 'k1',
          alg: 'ES256',
          stage: 'next-standby',
          ageDays: 1,
          maxAgeDays: 90,
          posture: 'dual-key-healthy',
        },
      ]).hasStandbyKey,
    ).toBe(true);
    expect(
      computeClickhouseMergePartSummary([
        {
          id: 't1',
          tableName: 'traces',
          activeParts: 310,
          throttleThresholdParts: 300,
          mergeBacklogMb: 500,
          posture: 'insert-throttled',
        },
      ]).throttledCount,
    ).toBe(1);
    expect(
      computeTemporalWorkflowDlqSummary([
        {
          id: 'q1',
          taskQueue: 'tq',
          stuckWorkflows: 3,
          nonDetErrors: 1,
          dlqTasks: 2,
          posture: 'nondet-replay-poison',
        },
      ]).poisonQueueCount,
    ).toBe(1);
  });
});
