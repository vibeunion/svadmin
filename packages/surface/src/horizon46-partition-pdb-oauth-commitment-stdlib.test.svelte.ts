import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_PARTITION_PDB_COMMITMENT_STDLIB_FUNCTIONS,
  commitmentCoverageGradeOpenUI,
  computeFinopsCommitmentCoverageSummary,
  computeK8sPdbEvictionReadinessSummary,
  computeKafkaPartitionSkewSummary,
  computeOauthTokenScopeAuditSummary,
  evaluateOpenUIComputed,
  generateOpenUIAgentGuide,
  groupGeometricMeanOpenUI,
  oauthScopeRiskOpenUI,
  openuiChatSurfaceCatalog,
  parseOpenUIArbitraryProgram,
  partitionSkewVerdictOpenUI,
  pdbDrainVerdictOpenUI,
  portRangeClassOpenUI,
  regexSafetyVerdictOpenUI,
  theilEntropyIndexOpenUI,
} from './openui.js';
import {
  compileSurfaceToDiscordComponentsV2,
  compileSurfaceToTelegramMessage,
  compileSurfaceToWhatsAppInteractive,
} from './openui-consumer-channels.js';
import { ALL_EXTENDED_STDLIB_FUNCTIONS } from './openui-stdlib-barrel.js';
import { createRichSurfaceCatalog, createRichSurfaceDefinitions } from './rich.js';
import type { SurfacePolicy, SurfaceSpec } from './types.js';

const SRC_DIR = dirname(fileURLToPath(import.meta.url));
const TEST_POLICY: SurfacePolicy = { resources: {} };
const RAW_PALETTE_RE =
  /(?<![-\w])(?:bg|text|border|ring|fill|stroke)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)\b|(?<![-\w])(?:bg|text|border)-(?:white|black)\b/u;
const HEX_OR_RGB_RE = /(?<!&)#[0-9a-fA-F]{3,8}\b|rgba?\s*\(/u;

afterEach(() => {
  cleanup();
});

function buildSampleSpec(catalogVersion: string): SurfaceSpec {
  return {
    schemaVersion: 'surface/v1',
    catalogVersion,
    surfaceId: 'h46_partition_pdb_oauth_commitment',
    title: 'Horizon-46 Partition Skew, K8s PDB Readiness, OAuth Scope Audit & FinOps Commitments',
    layout: { type: 'grid', columns: 12, gap: 'md' },
    dataSources: [],
    widgets: [
      {
        id: 'skw1',
        type: 'kafka-partition-skew-card',
        placement: { columnSpan: 6 },
        props: {
          title: 'Event Stream Partition Skew & ISR Lag Audit',
          param: '$selectedSkewTopicId',
          actionLabel: 'Rebalance Hot Partitions',
          actionParam: '$rebalancePartitionsAction',
          topics: [
            {
              id: 'top-ledger',
              topicName: 'settlement.ledger_commits.v3',
              partitionCount: 32,
              maxPartitionLag: 18400,
              medianPartitionLag: 320,
              underReplicatedPartitions: 0,
              posture: 'hot-partition-skew',
            },
            {
              id: 'top-audit',
              topicName: 'security.audit_trail.v2',
              partitionCount: 16,
              maxPartitionLag: 140,
              medianPartitionLag: 115,
              underReplicatedPartitions: 0,
              posture: 'balanced',
            },
          ],
        },
      },
      {
        id: 'pdb1',
        type: 'k8s-pdb-eviction-readiness-card',
        placement: { columnSpan: 6 },
        props: {
          title: 'Kubernetes PDB Node-Drain & Eviction Readiness',
          param: '$selectedPdbWorkloadId',
          actionLabel: 'Unblock Node Drain',
          actionParam: '$unblockPdbDrainAction',
          budgets: [
            {
              id: 'pdb-zk',
              workloadName: 'consensus-quorum-statefulset',
              namespace: 'prod-control-plane',
              desiredHealthy: 3,
              currentHealthy: 3,
              disruptionsAllowed: 0,
              status: 'eviction-blocked',
            },
            {
              id: 'pdb-api',
              workloadName: 'gateway-envoy-ingress',
              namespace: 'prod-edge',
              desiredHealthy: 6,
              currentHealthy: 8,
              disruptionsAllowed: 2,
              status: 'drain-safe',
            },
          ],
        },
      },
      {
        id: 'oau1',
        type: 'oauth-token-scope-audit-card',
        placement: { columnSpan: 6 },
        props: {
          title: 'OAuth 2.1 Token TTL, Rotation & Wildcard Scope Audit',
          param: '$selectedOauthClientId',
          actionLabel: 'Revoke Wildcard Tokens',
          actionParam: '$revokeOverscopedTokensAction',
          clients: [
            {
              id: 'cli-legacy',
              clientName: 'legacy-ci-deploy-bot',
              grantType: 'client_credentials',
              ttlHours: 720,
              refreshTokenRotated: false,
              wildcardScopeCount: 2,
              risk: 'wildcard-exposed',
            },
            {
              id: 'cli-billing',
              clientName: 'billing-webhook-worker',
              grantType: 'jwt-bearer',
              ttlHours: 1,
              refreshTokenRotated: true,
              wildcardScopeCount: 0,
              risk: 'scoped-short-lived',
            },
          ],
        },
      },
      {
        id: 'cmt1',
        type: 'finops-commitment-coverage-card',
        placement: { columnSpan: 6 },
        props: {
          title: 'FinOps Savings Plan & Reserved Instance Coverage',
          currency: '$',
          param: '$selectedCommitmentPoolId',
          actionLabel: 'Rebalance Commitments',
          actionParam: '$rebalanceCommitmentsAction',
          pools: [
            {
              id: 'pool-gpu',
              poolLabel: 'APAC Inference H100 Pool',
              committedSpendUsd: 42000,
              totalEligibleSpendUsd: 46500,
              unusedWasteUsd: 380,
              grade: 'optimal',
            },
            {
              id: 'pool-spark',
              poolLabel: 'EU Batch Spark Memory Nodes',
              committedSpendUsd: 12000,
              totalEligibleSpendUsd: 31000,
              unusedWasteUsd: 0,
              grade: 'under-hedged',
            },
          ],
        },
      },
    ],
  };
}

describe('Horizon-46 Wave 2: OpenUI KafkaPartitionSkewCard, K8sPdbEvictionReadinessCard, OauthTokenScopeAuditCard, FinopsCommitmentCoverageCard & 245-Function Zero-Eval Stdlib', () => {
  it('enforces <= 800 lines, zero <style>, zero raw Tailwind palette classes, and zero #hex/rgb() across Horizon-46 surface files', () => {
    for (const rel of [
      'partition-pdb-oauth-commitment-definitions.ts',
      'components/PartitionPdbOauthCommitmentSurfaceWidget.svelte',
      'codegen-partition-pdb-oauth-commitment-widgets.ts',
      'openui-partition-pdb-oauth-commitment-stdlib.ts',
      'openui-consumer-late-lines.ts',
    ]) {
      const src = readFileSync(resolve(SRC_DIR, rel), 'utf8');
      expect(src.split('\n').length, `${rel} <= 800 lines`).toBeLessThanOrEqual(800);
      if (rel.endsWith('.svelte')) {
        expect(src, `${rel} zero <style>`).not.toContain('<style');
      }
      expect(src, `${rel} zero raw palette`).not.toMatch(RAW_PALETTE_RE);
      expect(src, `${rel} zero #hex/rgb()`).not.toMatch(HEX_OR_RGB_RE);
    }
  });

  it('registers 151+ Rich widgets, 142+ Chat widgets, 245+ zero-eval stdlib functions, zero-<style> codegen, and multi-channel IM summaries', () => {
    const richDefs = createRichSurfaceDefinitions();
    expect(richDefs.widgets.length).toBeGreaterThanOrEqual(151);
    expect(openuiChatSurfaceCatalog.widgets.length).toBeGreaterThanOrEqual(142);
    expect(BUILTIN_PARTITION_PDB_COMMITMENT_STDLIB_FUNCTIONS).toHaveLength(8);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(245);

    for (const spec of BUILTIN_PARTITION_PDB_COMMITMENT_STDLIB_FUNCTIONS) {
      expect(
        ALL_EXTENDED_STDLIB_FUNCTIONS.filter((f) => f.name === spec.name),
        `${spec.name} unique in ALL_EXTENDED_STDLIB_FUNCTIONS`,
      ).toHaveLength(1);
    }

    const guide = generateOpenUIAgentGuide({ catalog: openuiChatSurfaceCatalog });
    expect(guide.markdown).toContain('KafkaPartitionSkewCard');
    expect(guide.markdown).toContain('K8sPdbEvictionReadinessCard');
    expect(guide.markdown).toContain('OauthTokenScopeAuditCard');
    expect(guide.markdown).toContain('FinopsCommitmentCoverageCard');
    expect(guide.markdown).toContain('@PartitionSkewVerdict');
    expect(guide.markdown).toContain('@TheilEntropyIndex');

    const spec = buildSampleSpec(richDefs.version);
    const svelteOut = compileSurfaceToSvelte(spec);
    expect(svelteOut.svelteCode).not.toContain('<style');
    expect(svelteOut.svelteCode).toContain('data-surface-widget="kafka-partition-skew-card"');
    expect(svelteOut.svelteCode).toContain('data-surface-widget="k8s-pdb-eviction-readiness-card"');
    expect(svelteOut.svelteCode).toContain('data-surface-widget="oauth-token-scope-audit-card"');
    expect(svelteOut.svelteCode).toContain('data-surface-widget="finops-commitment-coverage-card"');

    const tg = compileSurfaceToTelegramMessage(spec, {});
    expect(tg.text).toContain('settlement.ledger_commits.v3');
    expect(tg.text).toContain('consensus-quorum-statefulset');
    expect(tg.text).toContain('legacy-ci-deploy-bot');
    expect(tg.text).toContain('APAC Inference H100 Pool');

    const dc = compileSurfaceToDiscordComponentsV2(spec, {});
    expect(JSON.stringify(dc)).toContain('Event Stream Partition Skew');
    const wa = compileSurfaceToWhatsAppInteractive(spec, {});
    expect(JSON.stringify(wa)).toContain('FinOps Savings Plan');
  });

  it('evaluates all 8 zero-eval prototype-safe Horizon-46 stdlib functions accurately', () => {
    expect(partitionSkewVerdictOpenUI(18400, 320, 0)).toBe('HOT_PARTITION_SKEW');
    expect(partitionSkewVerdictOpenUI(400, 300, 2)).toBe('UNDER_REPLICATED_CRITICAL');
    expect(partitionSkewVerdictOpenUI(140, 115, 0)).toBe('BALANCED');

    expect(pdbDrainVerdictOpenUI(0, 3, 3)).toBe('EVICTION_BLOCKED');
    expect(pdbDrainVerdictOpenUI(1, 3, 4)).toBe('SINGLE_POD_MARGIN');
    expect(pdbDrainVerdictOpenUI(2, 6, 8)).toBe('DRAIN_SAFE');

    expect(oauthScopeRiskOpenUI(1, true, 0)).toBe('SHORT_LIVED_SCOPED');
    expect(oauthScopeRiskOpenUI(48, false, 0)).toBe('ROTATION_RECOMMENDED');
    expect(oauthScopeRiskOpenUI(720, false, 2)).toBe('WILDCARD_HIGH_RISK');

    expect(commitmentCoverageGradeOpenUI(42000, 46500, 380)).toBe('OPTIMAL_COMMITTED');
    expect(commitmentCoverageGradeOpenUI(12000, 31000, 0)).toBe('UNDER_HEDGED');
    expect(commitmentCoverageGradeOpenUI(20000, 22000, 4000)).toBe('OVER_COMMITTED_WASTE');

    expect(portRangeClassOpenUI(443)).toBe('WELL_KNOWN_PRIVILEGED');
    expect(portRangeClassOpenUI('8080-8090')).toBe('REGISTERED_SERVICE');
    expect(portRangeClassOpenUI('50000-50100')).toBe('EPHEMERAL_DYNAMIC');
    expect(portRangeClassOpenUI('80-8080')).toBe('MIXED_PORT_SPAN');
    expect(portRangeClassOpenUI('99999')).toBe('INVALID_PORT_RANGE');

    expect(regexSafetyVerdictOpenUI('^/v[1-9]/tenants/[a-z0-9-]+$')).toBe('SAFE_LINEAR');
    expect(regexSafetyVerdictOpenUI('^(a+)+$')).toBe('NESTED_QUANTIFIER_REDOS');
    expect(regexSafetyVerdictOpenUI('[unclosed')).toBe('INVALID_REGEX');

    const ratioRows = [
      { cluster: 'ap', mult: 2 },
      { cluster: 'ap', mult: 8 },
      { cluster: 'eu', mult: 9 },
      { cluster: '__proto__', mult: 999 },
    ];
    expect(groupGeometricMeanOpenUI(ratioRows, 'cluster', 'mult', 1)).toEqual({
      ap: 4,
      eu: 9,
    });

    expect(theilEntropyIndexOpenUI([{ lag: 100 }, { lag: 100 }, { lag: 100 }], 'lag', 4)).toBe(0);
    expect(theilEntropyIndexOpenUI([{ lag: 0 }, { lag: 200 }], 'lag', 4)).toBeCloseTo(
      Math.log(2),
      3,
    );

    const evaluated = evaluateOpenUIComputed('@PartitionSkewVerdict', [18400, 320, 0], {
      data: {},
      params: {},
    });
    expect(evaluated).toBe('HOT_PARTITION_SKEW');
  });

  it('computes widget summaries and dispatches dual $param + actionParam events in SurfaceRenderer', async () => {
    expect(
      computeKafkaPartitionSkewSummary([
        {
          id: 't1',
          topicName: 'ledger.v3',
          partitionCount: 16,
          maxPartitionLag: 12000,
          medianPartitionLag: 300,
          underReplicatedPartitions: 1,
          posture: 'urp-critical',
        },
      ]),
    ).toEqual({
      totalTopics: 1,
      skewedOrUrpCount: 1,
      totalUnderReplicated: 1,
      peakSkewRatio: 40,
    });

    expect(
      computeK8sPdbEvictionReadinessSummary([
        {
          id: 'b1',
          workloadName: 'zk-quorum',
          namespace: 'control',
          desiredHealthy: 3,
          currentHealthy: 3,
          disruptionsAllowed: 0,
          status: 'eviction-blocked',
        },
        {
          id: 'b2',
          workloadName: 'envoy',
          namespace: 'edge',
          desiredHealthy: 4,
          currentHealthy: 6,
          disruptionsAllowed: 2,
          status: 'drain-safe',
        },
      ]),
    ).toEqual({
      totalBudgets: 2,
      blockedDrainCount: 1,
      drainSafeCount: 1,
      totalDisruptionsAllowed: 2,
    });

    expect(
      computeOauthTokenScopeAuditSummary([
        {
          id: 'c1',
          clientName: 'ci-bot',
          grantType: 'client_credentials',
          ttlHours: 240,
          refreshTokenRotated: false,
          wildcardScopeCount: 2,
          risk: 'wildcard-exposed',
        },
      ]),
    ).toEqual({
      totalClients: 1,
      wildcardExposedCount: 1,
      rotationCompliantCount: 0,
      maxTtlHours: 240,
    });

    expect(
      computeFinopsCommitmentCoverageSummary([
        {
          id: 'p1',
          poolLabel: 'gpu',
          committedSpendUsd: 40000,
          totalEligibleSpendUsd: 50000,
          unusedWasteUsd: 500,
          grade: 'optimal',
        },
      ]),
    ).toEqual({
      totalPools: 1,
      aggregateCoveragePercent: 80,
      totalCommittedUsd: 40000,
      totalUnusedWasteUsd: 500,
    });

    const catalog = createRichSurfaceCatalog();
    const program = [
      '$selectedSkewTopicId = ""',
      '$rebalancePartitionsAction = ""',
      '$selectedPdbWorkloadId = ""',
      '$unblockPdbDrainAction = ""',
      '$selectedOauthClientId = ""',
      '$revokeOverscopedTokensAction = ""',
      '$selectedCommitmentPoolId = ""',
      '$rebalanceCommitmentsAction = ""',
      'k1 = KafkaPartitionSkewCard("skw1", {"title":"Stream Skew","param":"$selectedSkewTopicId","actionLabel":"Rebalance","actionParam":"$rebalancePartitionsAction","topics":[{"id":"top-1","topicName":"ledger.v3","partitionCount":32,"maxPartitionLag":18000,"medianPartitionLag":300,"underReplicatedPartitions":0,"posture":"hot-partition-skew"}]})',
      'p1 = K8sPdbEvictionReadinessCard("pdb1", {"title":"PDB Drain","param":"$selectedPdbWorkloadId","actionLabel":"Unblock","actionParam":"$unblockPdbDrainAction","budgets":[{"id":"pdb-1","workloadName":"zk-quorum","namespace":"prod","desiredHealthy":3,"currentHealthy":3,"disruptionsAllowed":0,"status":"eviction-blocked"}]})',
      'o1 = OauthTokenScopeAuditCard("oau1", {"title":"OAuth Scope","param":"$selectedOauthClientId","actionLabel":"Revoke","actionParam":"$revokeOverscopedTokensAction","clients":[{"id":"cli-1","clientName":"ci-bot","grantType":"client_credentials","ttlHours":720,"refreshTokenRotated":false,"wildcardScopeCount":2,"risk":"wildcard-exposed"}]})',
      'c1 = FinopsCommitmentCoverageCard("cmt1", {"title":"Commitments","param":"$selectedCommitmentPoolId","actionLabel":"Optimize","actionParam":"$rebalanceCommitmentsAction","pools":[{"id":"pool-1","poolLabel":"APAC GPU","committedSpendUsd":40000,"totalEligibleSpendUsd":50000,"unusedWasteUsd":250,"grade":"optimal"}]})',
      'Stack("h46_ops_live", [k1, p1, o1, c1], "Horizon 46 Enterprise Operations", "column")',
    ].join('\n');

    const parsed = parseOpenUIArbitraryProgram(program, {
      catalog,
      policy: TEST_POLICY,
      final: true,
    });
    expect(parsed.spec).not.toBeNull();
    if (!parsed.spec) throw new Error('Expected parsed SurfaceSpec');

    const onParamChange = vi.fn();
    const view = render(SurfaceRenderer, {
      spec: parsed.spec,
      paramBindings: parsed.paramBindings,
      catalog,
      policy: TEST_POLICY,
      onParamChange,
    });

    await fireEvent.click(view.getByTestId('surface-skew-row-skw1-top-1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedSkewTopicId: 'top-1' }),
    );
    await fireEvent.click(view.getByTestId('surface-skew-action-skw1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ rebalancePartitionsAction: 'rebalance_hot_kafka_partitions' }),
    );

    await fireEvent.click(view.getByTestId('surface-pdb-row-pdb1-pdb-1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedPdbWorkloadId: 'pdb-1' }),
    );
    await fireEvent.click(view.getByTestId('surface-pdb-action-pdb1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ unblockPdbDrainAction: 'unblock_k8s_pdb_node_drain' }),
    );

    await fireEvent.click(view.getByTestId('surface-oauth-row-oau1-cli-1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedOauthClientId: 'cli-1' }),
    );
    await fireEvent.click(view.getByTestId('surface-oauth-action-oau1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ revokeOverscopedTokensAction: 'revoke_overscoped_oauth_tokens' }),
    );

    await fireEvent.click(view.getByTestId('surface-commit-row-cmt1-pool-1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ selectedCommitmentPoolId: 'pool-1' }),
    );
    await fireEvent.click(view.getByTestId('surface-commit-action-cmt1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ rebalanceCommitmentsAction: 'rebalance_finops_commitments' }),
    );
  });
});
