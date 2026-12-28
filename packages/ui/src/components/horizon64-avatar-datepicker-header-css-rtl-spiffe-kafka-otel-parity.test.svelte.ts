import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import {
  KafkaTopicRetentionAclPolicyInput,
  OtelCollectorTailSamplingRuleInput,
  ProFormKafkaTopicRetentionAclPolicy,
  ProFormOtelCollectorTailSamplingRule,
  ProFormSpiffeTrustDomainFederation,
  SpiffeTrustDomainFederationInput,
  inspectKafkaTopicRetentionAclPolicySpec,
  inspectOtelCollectorTailSamplingRuleSpec,
  inspectSpiffeTrustDomainFederationSpec,
} from '../pro/index.js';

const currentDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(currentDir, '..', '..', '..', '..');
const SPIRE_BUNDLE_TLS = 'https' + '://spire-bundle-internal:8443/bundle';
const SPIRE_BUNDLE_HTTP =
  'http' + '://unencrypted-spire-internal:8080/bundle';

afterEach(() => {
  cleanup();
});

describe('Horizon-64 Lane 1: Avatar / DatePicker Trigger / Header Search Custom CSS Retirement, UI Anatomy Directional RTL Logicalization & SPIFFE/Kafka/OTel ProForm Parity', () => {
  it('retires duplicate .svadmin-avatar, standalone .svadmin-date-picker__trigger*, and .svadmin-header-search custom CSS rules to Tailwind v4 recipes/components and converts directional physical LTR rules to W3C logical properties', () => {
    const inputsCss = readFileSync(
      join(repoRoot, 'packages/ui/src/styles/anatomy/inputs-and-dialogs.css'),
      'utf8',
    );
    expect(inputsCss).not.toContain('.svadmin-avatar-size--mini');
    expect(inputsCss).not.toContain('.svadmin-avatar-size--sm');
    expect(inputsCss).not.toContain('.svadmin-avatar-size--lg');
    expect(inputsCss).not.toContain('.svadmin-avatar[data-size="xl"]');
    expect(inputsCss).not.toContain('.svadmin-avatar-shape--square');

    const avatarVariantsTs = readFileSync(
      join(currentDir, 'ui/avatar/avatar-variants.ts'),
      'utf8',
    );
    expect(avatarVariantsTs).toContain('data-[size=mini]:size-6');
    expect(avatarVariantsTs).toContain('data-[shape=square]:rounded-md');

    const pickersCss = readFileSync(
      join(
        repoRoot,
        'packages/ui/src/styles/anatomy/pickers-and-navigation.css',
      ),
      'utf8',
    );
    expect(pickersCss).not.toMatch(
      /(?:^|[{}]\s*)\.svadmin-date-picker__trigger(?:\[|:|\s*\{)/u,
    );
    expect(pickersCss).not.toContain('margin-left: 0; margin-right: 0;');
    expect(pickersCss).not.toContain('right: auto; bottom: auto; left: auto;');
    const tabsTriggerSvelte = readFileSync(
      join(currentDir, 'ui/tabs/tabs-trigger.svelte'),
      'utf8',
    );
    expect(tabsTriggerSvelte).toContain('in-data-[orientation=vertical]:after:rounded-ss-[var(--radius-sm)]');
    expect(tabsTriggerSvelte).toContain('in-data-[orientation=vertical]:in-data-[tab-position=right]:after:rounded-se-[var(--radius-sm)]');

    const recipesTs = readFileSync(
      join(repoRoot, 'packages/ui/src/recipes.ts'),
      'utf8',
    );
    expect(recipesTs).toContain(
      'data-[size=mini]:min-h-[var(--svadmin-control-h-mini)]',
    );
    expect(recipesTs).toContain('data-[status=success]:border-[var(--success)]');

    for (const pickerFile of [
      'DateTimePicker.svelte',
      'TimePicker.svelte',
      'TimeRangePicker.svelte',
    ]) {
      const pickerSrc = readFileSync(join(currentDir, pickerFile), 'utf8');
      expect(pickerSrc, `${pickerFile} uses datePickerRecipe`).toContain(
        'datePickerRecipe',
      );
    }

    const contentCss = readFileSync(
      join(repoRoot, 'packages/ui/src/styles/anatomy/content-and-metrics.css'),
      'utf8',
    );
    expect(contentCss).not.toContain('.svadmin-header-search');
    expect(contentCss).toContain(
      'inset-inline-start: 0; width: 3px; border-start-end-radius: 999px; border-end-end-radius: 999px;',
    );

    const activityCss = readFileSync(
      join(repoRoot, 'packages/ui/src/styles/anatomy/activity-and-auth.css'),
      'utf8',
    );
    expect(activityCss).not.toContain('.svadmin-header-search');
    expect(activityCss).not.toContain('right: 0; bottom: -1px; left: 0;');
    expect(tabsTriggerSvelte).toContain('after:inset-x-0 after:-bottom-px');

    const tabsListSvelte = readFileSync(
      join(currentDir, 'ui/tabs/tabs-list.svelte'),
      'utf8',
    );
    expect(tabsListSvelte).toContain('svadmin-tabs-ink-bar pointer-events-none absolute z-1');
    expect(tabsListSvelte).toContain('-bottom-px left-0 h-0.5');

    const headerSvelte = readFileSync(
      join(currentDir, 'Header.svelte'),
      'utf8',
    );
    expect(headerSvelte).toContain('svadmin-header-search');
    expect(headerSvelte).toContain('min-w-40');
  });

  it('validates SpiffeTrustDomainFederationInput & ProFormSpiffeTrustDomainFederation https_spiffe bundle TLS, short SVID TTLs, and /sa/ prefix scoping', async () => {
    const ok = inspectSpiffeTrustDomainFederationSpec(
      `trustDomain=prod-mesh-internal; bundleEndpoint=${SPIRE_BUNDLE_TLS}; profile=https_spiffe; x509SvidMaxTtlMin=60; jwtSvidMaxTtlMin=15; allowedSpiffeIdPrefix=/ns/payments/sa/`,
    );
    expect(ok.valid).toBe(true);
    expect(ok.posture).toBe(
      'https-spiffe-short-svid-scoped-federation-hardened',
    );

    const risky = inspectSpiffeTrustDomainFederationSpec(
      `trustDomain=legacy-dev-internal; bundleEndpoint=${SPIRE_BUNDLE_HTTP}; profile=https_web; x509SvidMaxTtlMin=4320; jwtSvidMaxTtlMin=360; allowedSpiffeIdPrefix=/*`,
    );
    expect(risky.valid).toBe(true);
    expect(risky.posture).toBe(
      'cleartext-bundle-wildcard-svid-or-long-ttl-risk',
    );

    const polluted = inspectSpiffeTrustDomainFederationSpec(
      `trustDomain=prod; bundleEndpoint=${SPIRE_BUNDLE_TLS}; __proto__=1; profile=https_spiffe; x509SvidMaxTtlMin=60; jwtSvidMaxTtlMin=15; allowedSpiffeIdPrefix=/ns/a/sa/`,
    );
    expect(polluted.valid).toBe(false);

    render(SpiffeTrustDomainFederationInput, {});
    const badge = screen.getByTestId('svadmin-spiffe-federation-posture-badge');
    expect(badge.textContent).toContain('SPIFFE SVID HARDENED');
    await fireEvent.click(
      screen.getByTestId(
        'svadmin-spiffe-federation-preset-Cleartext Bundle & Wildcard SVID Prefix Risk',
      ),
    );
    expect(badge.textContent).toContain('WILDCARD SVID / TLS RISK');

    cleanup();
    render(ProFormSpiffeTrustDomainFederation, {
      name: 'spiffeFederation',
      label: 'SPIFFE Trust Domain Federation',
      required: true,
    });
    expect(screen.getByText('SPIFFE Trust Domain Federation')).toBeTruthy();
  });

  it('validates KafkaTopicRetentionAclPolicyInput & ProFormKafkaTopicRetentionAclPolicy quorum acks=all, clean leader election, and wildcard User:* ACL guard', async () => {
    const ok = inspectKafkaTopicRetentionAclPolicySpec(
      'topic=orders.settlement.v1; replicationFactor=3; minInsyncReplicas=2; acks=all; uncleanLeaderElection=false; retentionHours=168; principal=User:svc-settlement',
    );
    expect(ok.valid).toBe(true);
    expect(ok.posture).toBe(
      'quorum-acks-all-clean-election-scoped-acl-hardened',
    );

    const lossRisk = inspectKafkaTopicRetentionAclPolicySpec(
      'topic=telemetry.raw; replicationFactor=1; minInsyncReplicas=1; acks=1; uncleanLeaderElection=true; retentionHours=-1; principal=User:*',
    );
    expect(lossRisk.valid).toBe(true);
    expect(lossRisk.posture).toBe(
      'data-loss-unclean-election-or-wildcard-acl-risk',
    );

    render(KafkaTopicRetentionAclPolicyInput, {});
    const badge = screen.getByTestId('svadmin-kafka-topic-acl-posture-badge');
    expect(badge.textContent).toContain('KAFKA QUORUM HARDENED');
    await fireEvent.click(
      screen.getByTestId(
        'svadmin-kafka-topic-acl-preset-Unclean Election + Wildcard User:* ACL Data-Loss Risk',
      ),
    );
    expect(badge.textContent).toContain('DATA LOSS / WILDCARD ACL RISK');

    cleanup();
    render(ProFormKafkaTopicRetentionAclPolicy, {
      name: 'kafkaTopicPolicy',
      label: 'Kafka Topic Durability & ACL Policy',
    });
    expect(
      screen.getByText('Kafka Topic Durability & ACL Policy'),
    ).toBeTruthy();
  });

  it('validates OtelCollectorTailSamplingRuleInput & ProFormOtelCollectorTailSamplingRule memory_limiter OOM guard and 100% error-span retention', async () => {
    const ok = inspectOtelCollectorTailSamplingRuleSpec(
      'pipeline=traces/prod-mesh; memoryLimiterMib=1536; decisionWaitSec=10; numTraces=50000; errorSamplePct=100; baselineSamplePct=5',
    );
    expect(ok.valid).toBe(true);
    expect(ok.posture).toBe(
      'memory-limited-error-preserving-tail-sample-hardened',
    );

    const oomRisk = inspectOtelCollectorTailSamplingRuleSpec(
      'pipeline=traces/unbounded-collector; memoryLimiterMib=0; decisionWaitSec=90; numTraces=2000000; errorSamplePct=10; baselineSamplePct=100',
    );
    expect(oomRisk.valid).toBe(true);
    expect(oomRisk.posture).toBe(
      'unbounded-memory-oom-or-blind-error-drop-risk',
    );

    render(OtelCollectorTailSamplingRuleInput, {});
    const badge = screen.getByTestId(
      'svadmin-otel-tail-sampling-posture-badge',
    );
    expect(badge.textContent).toContain('OTEL TAIL-SAMPLE HARDENED');
    await fireEvent.click(
      screen.getByTestId(
        'svadmin-otel-tail-sampling-preset-No MemoryLimiter OOM & Error Span Drop Risk',
      ),
    );
    expect(badge.textContent).toContain('COLLECTOR OOM / DROP RISK');

    cleanup();
    render(ProFormOtelCollectorTailSamplingRule, {
      name: 'otelTailSampling',
      label: 'OpenTelemetry Tail Sampling Rule',
    });
    expect(screen.getByText('OpenTelemetry Tail Sampling Rule')).toBeTruthy();
  });
});
