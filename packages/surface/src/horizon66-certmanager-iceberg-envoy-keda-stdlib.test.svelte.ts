import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_CERTMANAGER_ICEBERG_ENVOY_KEDA_STDLIB_FUNCTIONS,
  certmanagerIssuerPolicyVerdictOpenUI,
  certmanagerRenewalVerdictOpenUI,
  computeCertmanagerRenewalDriftSummary,
  computeEnvoyAigatewayTpmSummary,
  computeIcebergDeleteAmplificationSummary,
  computeKedaHpaThrashSummary,
  envoyAiRatelimitPolicyVerdictOpenUI,
  envoyAiTpmThrottleVerdictOpenUI,
  evaluateOpenUIComputed,
  generateOpenUIAgentGuide,
  icebergCompactionSafetyVerdictOpenUI,
  icebergDeleteAmplificationVerdictOpenUI,
  kedaHpaThrashVerdictOpenUI,
  openuiChatSurfaceCatalog,
  parseOpenUIArbitraryProgram,
  yuleKendallSkewnessValueOpenUI,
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
const ACME_DIR = 'https' + '://acme-v02.pki-directory.internal/directory';

afterEach(() => {
  cleanup();
});

describe('Horizon-66 Lane 2: OpenUI cert-manager/Iceberg/EnvoyAI/KEDA Widgets (231 Rich / 222 Chat / 243 Total) & 405-Fn Zero-Eval Stdlib', () => {
  it('registers >= 231 Rich / >= 222 Chat widgets and >= 405 unique zero-eval stdlib functions with prototype-pollution immunity', () => {
    const richDefs = createRichSurfaceDefinitions();
    const richCat = createRichSurfaceCatalog();
    expect(richDefs.widgets.length).toBeGreaterThanOrEqual(231);
    expect(richCat.widgets.length).toBeGreaterThanOrEqual(231);
    expect(openuiChatSurfaceCatalog.widgets.length).toBeGreaterThanOrEqual(222);
    expect(BUILTIN_CERTMANAGER_ICEBERG_ENVOY_KEDA_STDLIB_FUNCTIONS).toHaveLength(
      8,
    );
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(405);

    for (const spec of BUILTIN_CERTMANAGER_ICEBERG_ENVOY_KEDA_STDLIB_FUNCTIONS) {
      expect(
        ALL_EXTENDED_STDLIB_FUNCTIONS.filter((f) => f.name === spec.name),
        `${spec.name} unique in ALL_EXTENDED_STDLIB_FUNCTIONS`,
      ).toHaveLength(1);
    }

    const guide = generateOpenUIAgentGuide({
      catalog: openuiChatSurfaceCatalog,
    });
    expect(guide.markdown).toContain('CertmanagerCertificateRenewalDriftCard');
    expect(guide.markdown).toContain('IcebergManifestDeleteAmplificationCard');
    expect(guide.markdown).toContain('EnvoyAigatewayTenantTpmThrottleCard');
    expect(guide.markdown).toContain('KedaScaledobjectHpaThrashCard');
    expect(guide.markdown).toContain('@YuleKendallSkewnessValue');

    expect(certmanagerRenewalVerdictOpenUI(1480, 0, 0)).toBe(
      'CERT-RENEWAL-HEALTHY',
    );
    expect(certmanagerRenewalVerdictOpenUI(24, 2, 190)).toBe(
      'EXPIRY-IMMINENT-OR-ACME-FAILURE-RISK',
    );
    expect(icebergDeleteAmplificationVerdictOpenUI(2, 6.4, 14.2)).toBe(
      'ICEBERG-MANIFESTS-CLEAN',
    );
    expect(icebergDeleteAmplificationVerdictOpenUI(85, 58, 310)).toBe(
      'DELETE-AMPLIFICATION-OR-SMALL-FILE-RISK',
    );
    expect(envoyAiTpmThrottleVerdictOpenUI(48.5, 0, 4.2)).toBe(
      'AI-TOKEN-BUCKET-HEALTHY',
    );
    expect(envoyAiTpmThrottleVerdictOpenUI(96, 34, 48)).toBe(
      'TPM-EXHAUSTED-OR-429-SHEDDING-RISK',
    );
    expect(kedaHpaThrashVerdictOpenUI(3, 0, 300)).toBe(
      'KEDA-SCALER-STABILIZED',
    );
    expect(kedaHpaThrashVerdictOpenUI(28, 3, 30)).toBe(
      'HPA-FLAPPING-OR-SCALER-ERROR-RISK',
    );
    expect(
      certmanagerIssuerPolicyVerdictOpenUI(
        `issuerName=letsencrypt-prod-dns01; acmeServer=${ACME_DIR}; solver=dns01-workload-identity; privateKeyAlgorithm=ECDSA-P384; renewBeforeHours=720; enforceCaaCheck=true`,
      ),
    ).toBe('CERT-MANAGER-PKI-HARDENED');
    expect(
      icebergCompactionSafetyVerdictOpenUI(
        'tableIdentifier=lakehouse.billing_events; targetFileSizeMib=512; minSnapshotsToKeep=10; orphanFileRetentionHours=72; deleteFileThreshold=5',
      ),
    ).toBe('ICEBERG-COMPACTION-HARDENED');
    expect(
      envoyAiRatelimitPolicyVerdictOpenUI(
        'routePolicy=enterprise-tenant-tier1; tokensPerMinuteLimit=240000; requestsPerMinuteLimit=300; burstMultiplier=1.5; countPromptAndCompletion=true; shadowMode=false',
      ),
    ).toBe('AI-GATEWAY-TPM-HARDENED');

    const tailSkewed = [
      { ms: 8 },
      { ms: 10 },
      { ms: 12 },
      { ms: 14 },
      { ms: 15 },
      { ms: 40 },
      { ms: 110 },
      { ms: 180 },
      { ms: 240 },
    ];
    expect(yuleKendallSkewnessValueOpenUI(tailSkewed, 'ms', 4)).toBeGreaterThan(
      0.5,
    );
    expect(yuleKendallSkewnessValueOpenUI(tailSkewed, '__proto__')).toBe(0);

    expect(
      evaluateOpenUIComputed('@CertmanagerRenewalVerdict', [1480, 0, 0], {
        data: {},
        params: {},
      }),
    ).toBe('CERT-RENEWAL-HEALTHY');
  });

  it('parses OpenUI DSL, renders all 4 widgets interactively, emits zero-<style> Svelte codegen, and compiles multi-channel notifications', async () => {
    const catalog = createRichSurfaceCatalog();
    const program = [
      '$selectedTarget = ""',
      '$opsAction = ""',
      'cmCard = CertmanagerCertificateRenewalDriftCard("cmCard", {"title":"cert-manager Renewal Drift","param":"$selectedTarget","actionLabel":"Force cmctl Renew","actionParam":"$opsAction","certificates":[{"id":"cm1","namespaceCertificateIssuer":"ingress-prod/api-wildcard :: letsencrypt-prod","hoursUntilExpiry":36,"failedAcmeOrders":2,"renewalAttemptAgeMin":195,"posture":"expiry-imminent-or-acme-order-failed-risk"}]})',
      'icCard = IcebergManifestDeleteAmplificationCard("icCard", {"title":"Iceberg Delete Amplification","tables":[{"id":"ic1","catalogNamespaceTable":"glue.lakehouse.billing","equalityDeleteFiles":2,"smallDataFilesPct":5.2,"manifestListSizeMib":12.4,"posture":"compacted-parquet-manifests-clean"}]})',
      'eaCard = EnvoyAigatewayTenantTpmThrottleCard("eaCard", {"title":"Envoy AI Gateway Tenant TPM","tenants":[{"id":"ea1","tenantModelRoute":"tenant-core :: sonnet-tier1","tpmUsedPct":94.8,"throttled429PerMin":26,"promptToCompletionRatio":8.5,"posture":"tpm-quota-exhausted-429-shedding-risk"}]})',
      'kdCard = KedaScaledobjectHpaThrashCard("kdCard", {"title":"KEDA ScaledObject HPA Thrash","scalers":[{"id":"kd1","scaledObjectTrigger":"ocr-worker :: jetstream-lag","scaleEventsLastHour":3,"triggerMetricErrors":0,"cooldownWindowSec":300,"posture":"event-driven-hpa-stabilized-ready"}]})',
      'Stack("h66_certmanager_iceberg_envoy_keda_ops", [cmCard, icCard, eaCard, kdCard], "Horizon 66 cert-manager, Iceberg, Envoy AI & KEDA Ops", "column")',
    ].join('\n');

    const parsed = parseOpenUIArbitraryProgram(program, {
      catalog,
      policy: TEST_POLICY,
      final: true,
    });
    expect(parsed.spec).not.toBeNull();
    if (!parsed.spec) throw new Error('Expected parsed SurfaceSpec');

    expect(
      computeCertmanagerRenewalDriftSummary([
        {
          id: 'cm1',
          namespaceCertificateIssuer:
            'ingress-prod/api-wildcard :: letsencrypt-prod',
          hoursUntilExpiry: 36,
          failedAcmeOrders: 2,
          renewalAttemptAgeMin: 195,
          posture: 'expiry-imminent-or-acme-order-failed-risk',
        },
      ]).expiryOrOrderRiskCount,
    ).toBe(1);
    expect(
      computeIcebergDeleteAmplificationSummary([
        {
          id: 'ic1',
          catalogNamespaceTable: 'glue.lakehouse.billing',
          equalityDeleteFiles: 2,
          smallDataFilesPct: 5.2,
          manifestListSizeMib: 12.4,
          posture: 'compacted-parquet-manifests-clean',
        },
      ]).amplificationRiskCount,
    ).toBe(0);
    expect(
      computeEnvoyAigatewayTpmSummary([
        {
          id: 'ea1',
          tenantModelRoute: 'tenant-core :: sonnet-tier1',
          tpmUsedPct: 94.8,
          throttled429PerMin: 26,
          promptToCompletionRatio: 8.5,
          posture: 'tpm-quota-exhausted-429-shedding-risk',
        },
      ]).sheddingRiskCount,
    ).toBe(1);
    expect(
      computeKedaHpaThrashSummary([
        {
          id: 'kd1',
          scaledObjectTrigger: 'ocr-worker :: jetstream-lag',
          scaleEventsLastHour: 3,
          triggerMetricErrors: 0,
          cooldownWindowSec: 300,
          posture: 'event-driven-hpa-stabilized-ready',
        },
      ]).flappingOrFallbackRiskCount,
    ).toBe(0);

    const onParamChange = vi.fn();
    const { container } = render(SurfaceRenderer, {
      spec: parsed.spec,
      paramBindings: parsed.paramBindings,
      catalog,
      policy: TEST_POLICY,
      onParamChange,
    });

    const cmBtn = container.querySelector(
      '[data-testid="certmanager-renewal-item-cm1"]',
    ) as HTMLButtonElement;
    expect(cmBtn).toBeTruthy();
    await fireEvent.click(cmBtn);
    await fireEvent.click(
      container.querySelector(
        '[data-testid="certmanager-renewal-action-btn"]',
      ) as HTMLButtonElement,
    );
    expect(onParamChange).toHaveBeenCalled();

    const compiled = compileSurfaceToSvelte(parsed.spec);
    expect(compiled.svelteCode).toContain(
      'certmanager-certificate-renewal-drift-card',
    );
    expect(compiled.svelteCode).toContain(
      'iceberg-manifest-delete-amplification-card',
    );
    expect(compiled.svelteCode).toContain(
      'envoy-aigateway-tenant-tpm-throttle-card',
    );
    expect(compiled.svelteCode).toContain('keda-scaledobject-hpa-thrash-card');
    expect(compiled.svelteCode).not.toContain('<style');

    const discord = compileSurfaceToDiscordComponentsV2(parsed.spec, {});
    const telegram = compileSurfaceToTelegramMessage(parsed.spec, {});
    const whatsapp = compileSurfaceToWhatsAppInteractive(parsed.spec, {});
    expect(JSON.stringify(discord)).toContain('ingress-prod/api-wildcard');
    expect(telegram.text).toContain('glue.lakehouse.billing');
    expect(JSON.stringify(whatsapp)).toContain('KEDA ScaledObject HPA Thrash');
  });
});
