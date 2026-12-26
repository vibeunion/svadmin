import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_VAULT_REDIS_CEPH_KYVERNO_STDLIB_FUNCTIONS,
  admissionWebhookVerdictOpenUI,
  clusterSlotSkewVerdictOpenUI,
  computeCephOsdScrubHealthSummary,
  computeKyvernoAdmissionPolicySummary,
  computeValkeySlotMigrationSummary,
  computeVaultLeaseRenewalSummary,
  evaluateOpenUIComputed,
  generateOpenUIAgentGuide,
  ibanMod97VerdictOpenUI,
  medianAbsoluteDeviationOpenUI,
  midhingeValueOpenUI,
  openuiChatSurfaceCatalog,
  parseOpenUIArbitraryProgram,
  spiffeIdScopeVerdictOpenUI,
  storagePgHealthVerdictOpenUI,
  vaultLeaseVerdictOpenUI,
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

describe('Horizon-52 Lane 2: OpenUI Vault/Valkey/Ceph/Kyverno Widgets (175 Rich / 166 Chat / 187 Total) & 293-Fn Zero-Eval Stdlib', () => {
  it('registers 175 Rich / 166 Chat widgets and 293 unique zero-eval stdlib functions with prototype-pollution immunity', () => {
    const richDefs = createRichSurfaceDefinitions();
    const richCat = createRichSurfaceCatalog();
    expect(richDefs.widgets.length).toBeGreaterThanOrEqual(175);
    expect(richCat.widgets.length).toBeGreaterThanOrEqual(175);
    expect(openuiChatSurfaceCatalog.widgets.length).toBeGreaterThanOrEqual(166);
    expect(BUILTIN_VAULT_REDIS_CEPH_KYVERNO_STDLIB_FUNCTIONS).toHaveLength(8);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(293);

    for (const spec of BUILTIN_VAULT_REDIS_CEPH_KYVERNO_STDLIB_FUNCTIONS) {
      expect(
        ALL_EXTENDED_STDLIB_FUNCTIONS.filter((f) => f.name === spec.name),
        `${spec.name} unique in ALL_EXTENDED_STDLIB_FUNCTIONS`,
      ).toHaveLength(1);
    }

    const guide = generateOpenUIAgentGuide({
      catalog: openuiChatSurfaceCatalog,
    });
    expect(guide.markdown).toContain('VaultLeaseRenewalCard');
    expect(guide.markdown).toContain('ValkeySlotMigrationCard');
    expect(guide.markdown).toContain('CephOsdScrubHealthCard');
    expect(guide.markdown).toContain('KyvernoAdmissionPolicyCard');
    expect(guide.markdown).toContain('@VaultLeaseVerdict');
    expect(guide.markdown).toContain('@MedianAbsoluteDeviation');

    expect(vaultLeaseVerdictOpenUI(12, 3, 0)).toBe('RENEWAL_FAILED_ORPHAN_RISK');
    expect(vaultLeaseVerdictOpenUI(1, 0, 0)).toBe('RENEWING_HEALTHY');

    expect(clusterSlotSkewVerdictOpenUI(120, 45, 92)).toBe('EVICTION_OR_SLOT_SKEW');
    expect(clusterSlotSkewVerdictOpenUI(0, 0, 52)).toBe('SLOTS_BALANCED');

    expect(storagePgHealthVerdictOpenUI(8, 12, 86)).toBe('DEGRADED_SLOW_OPS');
    expect(storagePgHealthVerdictOpenUI(0, 0, 62)).toBe('ACTIVE_CLEAN');

    expect(admissionWebhookVerdictOpenUI(14, 380, 1)).toBe('FAIL_OPEN_OR_TIMEOUT_RISK');
    expect(admissionWebhookVerdictOpenUI(0, 22, 0)).toBe('ENFORCING_COMPLIANT');

    expect(
      spiffeIdScopeVerdictOpenUI('spiffe://prod.internal/ns/pay/sa/api'),
    ).toBe('SCOPED_WORKLOAD_SVID');
    expect(spiffeIdScopeVerdictOpenUI('spiffe://prod.internal')).toBe(
      'ROOT_DOMAIN_UNSCOPED',
    );
    expect(
      spiffeIdScopeVerdictOpenUI('spiffe://prod.internal/ns/__proto__/sa/api'),
    ).toBe('INVALID_SPIFFE_ID');

    expect(ibanMod97VerdictOpenUI('DE89 3704 0044 0532 0130 00')).toBe(
      'MOD97_VERIFIED',
    );
    expect(ibanMod97VerdictOpenUI('DE00 3704 0044 0532 0130 00')).toBe(
      'CHECKSUM_FAILED',
    );

    expect(midhingeValueOpenUI([10, 20, 30, 40, 50], undefined, 2)).toBe(30);
    expect(midhingeValueOpenUI([{ v: 10 }], '__proto__', 2)).toBe(0);
    expect(medianAbsoluteDeviationOpenUI([1, 1, 2, 2, 4, 6, 9], undefined, 2)).toBe(1);
    expect(medianAbsoluteDeviationOpenUI([{ v: 10 }], 'constructor', 2)).toBe(0);

    expect(
      evaluateOpenUIComputed('@VaultLeaseVerdict', [0, 0, 0], {
        data: {},
        params: {},
      }),
    ).toBe('RENEWING_HEALTHY');
    expect(
      evaluateOpenUIComputed('@MidhingeValue', [[10, 20, 30, 40, 50]], {
        data: {},
        params: {},
      }),
    ).toBe(30);
  });

  it('parses OpenUI Lang programs, renders interactive cards with $param & actionParam, and compiles zero-<style> Svelte codegen & IM channels', async () => {
    const catalog = createRichSurfaceCatalog();
    const program = [
      '$vaultId = ""',
      '$vaultAct = ""',
      'v1 = VaultLeaseRenewalCard("vl1", {"title":"Vault Leases","param":"$vaultId","actionLabel":"Rotate","actionParam":"$vaultAct","engines":[{"id":"e1","mountPath":"database/creds/orders","activeLeases":310,"expiringUnder15m":24,"failedRenewals":4,"posture":"renewal-failed-orphan-risk"}]})',
      'k1 = ValkeySlotMigrationCard("vk1", {"title":"Valkey Slots","shards":[{"id":"s1","shardGroup":"shard-01","ownedSlots":6000,"migratingSlots":320,"evictedKeysPerSec":95,"memoryFillPct":92.4,"posture":"eviction-or-slot-skew"}]})',
      'c1 = CephOsdScrubHealthCard("cp1", {"title":"Ceph Scrub","pools":[{"id":"p1","poolName":"rbd-wal","degradedPgs":6,"slowOpsCount":14,"maxOsdFillPct":85.2,"posture":"degraded-slow-ops"}]})',
      'y1 = KyvernoAdmissionPolicyCard("ky1", {"title":"Kyverno Webhook","policies":[{"id":"pol1","policyName":"require-digest","mode":"Enforce","blockedCount":11,"webhookP99Ms":390,"failOpen":true,"posture":"fail-open-or-timeout-risk"}]})',
      'Stack("h52_ops_live", [v1, k1, c1, y1], "Horizon 52 Cloud-Native Storage & Policy", "column")',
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
    expect(svelteOut.svelteCode).toContain('data-surface-widget="vault-lease-renewal-card"');
    expect(svelteOut.svelteCode).toContain('data-surface-widget="valkey-slot-migration-card"');
    expect(svelteOut.svelteCode).toContain('data-surface-widget="ceph-osd-scrub-health-card"');
    expect(svelteOut.svelteCode).toContain('data-surface-widget="kyverno-admission-policy-card"');

    const tg = compileSurfaceToTelegramMessage(parsed.spec, {});
    const dc = compileSurfaceToDiscordComponentsV2(parsed.spec, {});
    const wa = compileSurfaceToWhatsAppInteractive(parsed.spec, {});
    expect(tg.text).toContain('database/creds/orders');
    expect(JSON.stringify(dc)).toContain('Valkey Slots');
    expect(JSON.stringify(wa)).toContain('Kyverno Webhook');

    const onParamChange = vi.fn();
    const view = render(SurfaceRenderer, {
      spec: parsed.spec,
      paramBindings: parsed.paramBindings,
      catalog,
      policy: TEST_POLICY,
      onParamChange,
    });
    await fireEvent.click(view.getByTestId('vault-item-e1'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ vaultId: 'e1' }),
    );
    await fireEvent.click(view.getByTestId('vault-action-btn'));
    expect(onParamChange).toHaveBeenCalledWith(
      expect.objectContaining({ vaultAct: 'e1' }),
    );

    expect(
      computeVaultLeaseRenewalSummary([
        {
          id: 'e1',
          mountPath: 'db/orders',
          activeLeases: 10,
          expiringUnder15m: 3,
          failedRenewals: 1,
          posture: 'renewal-failed-orphan-risk',
        },
      ]).riskEngineCount,
    ).toBe(1);
    expect(
      computeValkeySlotMigrationSummary([
        {
          id: 's1',
          shardGroup: 's1',
          ownedSlots: 5461,
          migratingSlots: 100,
          evictedKeysPerSec: 20,
          memoryFillPct: 91,
          posture: 'eviction-or-slot-skew',
        },
      ]).skewedShardCount,
    ).toBe(1);
    expect(
      computeCephOsdScrubHealthSummary([
        {
          id: 'p1',
          poolName: 'rbd',
          degradedPgs: 4,
          slowOpsCount: 8,
          maxOsdFillPct: 82,
          posture: 'degraded-slow-ops',
        },
      ]).degradedPoolCount,
    ).toBe(1);
    expect(
      computeKyvernoAdmissionPolicySummary([
        {
          id: 'pol1',
          policyName: 'digest',
          mode: 'Enforce',
          blockedCount: 5,
          webhookP99Ms: 350,
          failOpen: true,
          posture: 'fail-open-or-timeout-risk',
        },
      ]).failOpenRiskCount,
    ).toBe(1);
  });
});
