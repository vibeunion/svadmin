import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_RAFT_VEX_REBALANCE_KVCACHE_STDLIB_FUNCTIONS,
  computeEtcdRaftQuorumSummary,
  computeGpuKvCacheEvictionSummary,
  computeKafkaConsumerRebalanceSummary,
  computeSupplyChainCveVexSummary,
  consumerRebalanceHealthOpenUI,
  envVarInjectionRiskOpenUI,
  evaluateOpenUIComputed,
  generateOpenUIAgentGuide,
  geometricMeanOpenUI,
  hostnameSecurityRiskOpenUI,
  kvCachePressureVerdictOpenUI,
  openuiChatSurfaceCatalog,
  parseOpenUIArbitraryProgram,
  raftQuorumVerdictOpenUI,
  vexExploitPriorityOpenUI,
  winsorizedMeanOpenUI,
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

describe('Horizon-49 Lane 2: OpenUI Raft/VEX/KafkaRebalance/GpuKvCache Widgets (163 Rich / 154 Chat / 175 Total) & 269-Fn Zero-Eval Stdlib', () => {
  it('registers 163 Rich / 154 Chat widgets and 269 unique zero-eval stdlib functions with prototype-pollution immunity', () => {
    const richDefs = createRichSurfaceDefinitions();
    const richCat = createRichSurfaceCatalog();
    expect(richDefs.widgets.length).toBeGreaterThanOrEqual(163);
    expect(richCat.widgets.length).toBeGreaterThanOrEqual(163);
    expect(openuiChatSurfaceCatalog.widgets.length).toBeGreaterThanOrEqual(154);
    expect(BUILTIN_RAFT_VEX_REBALANCE_KVCACHE_STDLIB_FUNCTIONS).toHaveLength(8);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(269);

    for (const spec of BUILTIN_RAFT_VEX_REBALANCE_KVCACHE_STDLIB_FUNCTIONS) {
      expect(
        ALL_EXTENDED_STDLIB_FUNCTIONS.filter((f) => f.name === spec.name),
        `${spec.name} unique in ALL_EXTENDED_STDLIB_FUNCTIONS`,
      ).toHaveLength(1);
    }

    const guide = generateOpenUIAgentGuide({
      catalog: openuiChatSurfaceCatalog,
    });
    expect(guide.markdown).toContain('EtcdRaftQuorumCard');
    expect(guide.markdown).toContain('SupplyChainCveVexCard');
    expect(guide.markdown).toContain('KafkaConsumerRebalanceCard');
    expect(guide.markdown).toContain('GpuKvCacheEvictionCard');
    expect(guide.markdown).toContain('@RaftQuorumVerdict');
    expect(guide.markdown).toContain('@WinsorizedMean');

    expect(raftQuorumVerdictOpenUI(5, 2, 4, 30)).toBe('QUORUM_LOST');
    expect(raftQuorumVerdictOpenUI(5, 5, 32, 40)).toBe('WAL_DEGRADED');
    expect(raftQuorumVerdictOpenUI(5, 5, 4, 35)).toBe('QUORUM_HEALTHY');

    expect(vexExploitPriorityOpenUI(9.8, 92, true, 'not_affected')).toBe(
      'SUPPRESSED_VEX',
    );
    expect(vexExploitPriorityOpenUI(9.1, 84, true, 'affected')).toBe(
      'P0_IMMEDIATE',
    );

    expect(consumerRebalanceHealthOpenUI(95000, 12, 94)).toBe('REBALANCE_STORM');
    expect(consumerRebalanceHealthOpenUI(120, 0, 22)).toBe('COOPERATIVE_STABLE');

    expect(kvCachePressureVerdictOpenUI(97.5, 16, 30)).toBe(
      'PREEMPTION_THRASHING',
    );
    expect(kvCachePressureVerdictOpenUI(64, 0.2, 82)).toBe('PAGED_OPTIMAL');

    expect(hostnameSecurityRiskOpenUI('*.apps.example.com')).toBe(
      'WILDCARD_SCOPE',
    );
    expect(hostnameSecurityRiskOpenUI('login.xn--fiqs8s.example.net')).toBe(
      'PUNYCODE_IDN_RISK',
    );
    expect(envVarInjectionRiskOpenUI('LD_PRELOAD')).toBe(
      'DANGEROUS_RUNTIME_OVERRIDE',
    );
    expect(envVarInjectionRiskOpenUI('STRIPE_API_KEY')).toBe('SECRET_STORE_REF');

    expect(geometricMeanOpenUI([2, 8], undefined, 2)).toBe(4);
    expect(geometricMeanOpenUI([{ v: 10 }], '__proto__', 2)).toBe(0);
    expect(winsorizedMeanOpenUI([1, 10, 12, 14, 100], 0.2, undefined, 2)).toBe(
      12,
    );
    expect(winsorizedMeanOpenUI([{ v: 10 }], 0.2, 'constructor', 2)).toBe(0);

    expect(
      evaluateOpenUIComputed('@RaftQuorumVerdict', [5, 5, 4, 30], {
        data: {},
        params: {},
      }),
    ).toBe('QUORUM_HEALTHY');
    expect(
      evaluateOpenUIComputed('@GeometricMean', [[4, 9]], {
        data: {},
        params: {},
      }),
    ).toBe(6);
  });

  it('parses OpenUI Lang programs, renders interactive cards with $param & actionParam, and compiles zero-<style> Svelte codegen & IM channels', async () => {
    const catalog = createRichSurfaceCatalog();
    const program = [
      '$raftMember = ""',
      '$raftAct = ""',
      'r1 = EtcdRaftQuorumCard("rq1", {"title":"etcd Raft Quorum","param":"$raftMember","actionLabel":"Defrag","actionParam":"$raftAct","members":[{"id":"m1","memberName":"etcd-ap-1a","role":"leader","walFsyncP99Ms":3.8,"dbSizeUsedMb":1200,"dbQuotaMb":8192,"isHealthy":true,"posture":"voter-healthy"}]})',
      'v1 = SupplyChainCveVexCard("vx1", {"title":"SBOM VEX Triage","findings":[{"id":"f1","cveId":"CVE-2026-21480","packageName":"libcrypto","cvssScore":9.1,"epssPct":84.5,"inKevCatalog":true,"vexStatus":"affected","posture":"exploitable-critical"}]})',
      'c1 = KafkaConsumerRebalanceCard("kc1", {"title":"Kafka Rebalance","groups":[{"id":"g1","groupId":"cg-billing","assignedPartitions":24,"totalLagRecords":180,"rebalances1h":0,"pollUtilizationPct":25,"posture":"cooperative-stable"}]})',
      'k1 = GpuKvCacheEvictionCard("kv1", {"title":"vLLM KV-Cache Pool","pools":[{"id":"p1","poolName":"vllm-h200-east","kvBlocksUsedPct":70,"prefixHitPct":82,"preemptionsPerMin":0.2,"ttftP95Ms":140,"posture":"paged-optimal"}]})',
      'Stack("h49_ops_live", [r1, v1, c1, k1], "Horizon 49 Enterprise Operations", "column")',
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
      'data-surface-widget="etcd-raft-quorum-card"',
    );
    expect(svelteOut.svelteCode).toContain(
      'data-surface-widget="supply-chain-cve-vex-card"',
    );
    expect(svelteOut.svelteCode).toContain(
      'data-surface-widget="kafka-consumer-rebalance-card"',
    );
    expect(svelteOut.svelteCode).toContain(
      'data-surface-widget="gpu-kv-cache-eviction-card"',
    );

    const tg = compileSurfaceToTelegramMessage(parsed.spec, {});
    const dc = compileSurfaceToDiscordComponentsV2(parsed.spec, {});
    const wa = compileSurfaceToWhatsAppInteractive(parsed.spec, {});
    expect(tg.text).toContain('CVE-2026-21480');
    expect(JSON.stringify(dc)).toContain('etcd Raft Quorum');
    expect(JSON.stringify(wa)).toContain('vLLM KV-Cache Pool');

    const onParamChange = vi.fn();
    const view = render(SurfaceRenderer, {
      spec: parsed.spec,
      paramBindings: parsed.paramBindings,
      catalog,
      policy: TEST_POLICY,
      onParamChange,
    });
    await fireEvent.click(view.getByTestId('raft-item-m1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ raftMember: 'm1' }),
    );
    await fireEvent.click(view.getByTestId('raft-action-btn'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ raftAct: 'm1' }),
    );

    expect(
      computeEtcdRaftQuorumSummary([
        {
          id: 'm1',
          memberName: 'etcd-1',
          role: 'leader',
          walFsyncP99Ms: 4,
          dbSizeUsedMb: 4096,
          dbQuotaMb: 8192,
          isHealthy: true,
          posture: 'voter-healthy',
        },
      ]).peakQuotaPct,
    ).toBe(50);
    expect(
      computeSupplyChainCveVexSummary([
        {
          id: 'f1',
          cveId: 'CVE-2026-1',
          packageName: 'pkg',
          cvssScore: 9,
          epssPct: 80,
          inKevCatalog: true,
          vexStatus: 'affected',
          posture: 'exploitable-critical',
        },
      ]).kevCount,
    ).toBe(1);
    expect(
      computeKafkaConsumerRebalanceSummary([
        {
          id: 'g1',
          groupId: 'cg',
          assignedPartitions: 12,
          totalLagRecords: 400,
          rebalances1h: 2,
          pollUtilizationPct: 40,
          posture: 'lag-draining',
        },
      ]).totalLagRecords,
    ).toBe(400);
    expect(
      computeGpuKvCacheEvictionSummary([
        {
          id: 'p1',
          poolName: 'vllm',
          kvBlocksUsedPct: 70,
          prefixHitPct: 85,
          preemptionsPerMin: 1,
          ttftP95Ms: 130,
          posture: 'paged-optimal',
        },
      ]).avgPrefixHitPct,
    ).toBe(85);
  });
});
