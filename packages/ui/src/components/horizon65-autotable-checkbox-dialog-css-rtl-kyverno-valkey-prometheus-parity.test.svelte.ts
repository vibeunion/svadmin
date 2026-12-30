import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import {
  KyvernoClusterAdmissionPolicyInput,
  ProFormKyvernoClusterAdmissionPolicy,
  ProFormPrometheusRemoteWriteCardinalityRule,
  ProFormValkeyClusterSlotMigrationPolicy,
  PrometheusRemoteWriteCardinalityRuleInput,
  ValkeyClusterSlotMigrationPolicyInput,
  inspectKyvernoClusterAdmissionPolicySpec,
  inspectPrometheusRemoteWriteCardinalityRuleSpec,
  inspectValkeyClusterSlotMigrationPolicySpec,
} from '../pro/index.js';

const currentDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(currentDir, '..', '..', '..', '..');
const MIMIR_TLS = 'https' + '://mimir-distributor-internal/api/v1/push';
const TSDB_HTTP = 'http' + '://cleartext-tsdb-internal:9009/push';

afterEach(() => {
  cleanup();
});

describe('Horizon-65 Lane 1: Badge / Tabs / Command / Pagination / AutoTable / Checkbox / Skeleton Custom CSS Retirement (39 Rules / -8,509 B) & Kyverno/Valkey/Prometheus ProForm Parity', () => {
  it('retires 39 duplicate/bespoke custom CSS rules across inputs-and-dialogs, selection-and-menus, content-and-metrics, and shell-and-panels onto Tailwind CSS v4 utilities and logicalizes dmermaid in ai-components.css', () => {
    const inputsCss = readFileSync(
      join(repoRoot, 'packages/ui/src/styles/anatomy/inputs-and-dialogs.css'),
      'utf8',
    );
    expect(inputsCss).not.toContain('.svadmin-badge--default');
    expect(inputsCss).not.toContain('.svadmin-badge--subtle-pill');
    expect(inputsCss).not.toContain('[data-slot="table-row"]');
    expect(inputsCss).not.toContain('[data-slot="skeleton"]:has(');

    const selectionCss = readFileSync(
      join(repoRoot, 'packages/ui/src/styles/anatomy/selection-and-menus.css'),
      'utf8',
    );
    expect(selectionCss).not.toContain('.svadmin-skeleton {');
    expect(selectionCss).not.toContain('.svadmin-tabs-trigger {');
    expect(selectionCss).not.toContain('.svadmin-tabs-trigger[data-state="active"]');
    expect(selectionCss).not.toContain('.svadmin-command-input {');
    expect(selectionCss).not.toContain('.svadmin-command-item {');
    expect(selectionCss).not.toContain('.svadmin-checkbox[data-size="compact"]');
    expect(selectionCss).not.toContain('.svadmin-checkbox-indicator {');
    expect(selectionCss).not.toContain('.svadmin-checkbox {');

    const contentCss = readFileSync(
      join(repoRoot, 'packages/ui/src/styles/anatomy/content-and-metrics.css'),
      'utf8',
    );
    expect(contentCss).not.toContain('.svadmin-pagination-item:hover:not(:disabled)');
    expect(contentCss).not.toContain('.svadmin-pagination-item:disabled');
    expect(contentCss).not.toContain('.svadmin-pagination-item:focus-visible');
    expect(contentCss).not.toContain(
      '.svadmin-auto-table__desktop [data-sticky-edge="left"]',
    );
    expect(contentCss).not.toMatch(
      /(?<!\[dir="rtl"\] )\.svadmin-auto-table__desktop\[data-scroll-start="true"\]/,
    );

    const shellCss = readFileSync(
      join(repoRoot, 'packages/ui/src/styles/anatomy/shell-and-panels.css'),
      'utf8',
    );
    expect(shellCss).not.toContain('[data-has-ink-bar="true"] { position: relative; }');
    expect(shellCss).not.toContain('[data-tab-position="bottom"] .svadmin-tabs-ink-bar');
    expect(shellCss).not.toContain('[data-tab-position="right"] .svadmin-tabs-ink-bar');

    const aiCompCss = readFileSync(
      join(repoRoot, 'packages/ai-elements/src/styles/ai-components.css'),
      'utf8',
    );
    expect(aiCompCss).not.toContain('left: -9999px');
    expect(aiCompCss).toMatch(/inset-inline-start:\s*-9999px\s*!important/u);

    const recipesSrc = readFileSync(join(currentDir, '..', 'recipes.ts'), 'utf8');
    expect(recipesSrc).toContain('min-h-[var(--svadmin-badge-height,1.25rem)]');
    expect(recipesSrc).toContain('svadmin-badge--subtle-pill rounded-full');

    const tabsTriggerSrc = readFileSync(
      join(currentDir, 'ui/tabs/tabs-trigger.svelte'),
      'utf8',
    );
    expect(tabsTriggerSrc).toContain(
      'data-[state=active]:shadow-[var(--svadmin-shadow-control)]',
    );

    const autoTableDesktopSrc = readFileSync(
      join(currentDir, 'AutoTableDesktopView.svelte'),
      'utf8',
    );
    expect(autoTableDesktopSrc).toContain(
      'data-[scroll-start=true]:[&_[data-sticky-edge=left]]:shadow-',
    );
  });

  it('validates KyvernoClusterAdmissionPolicyInput & ProFormKyvernoClusterAdmissionPolicy Enforce action, Fail-closed webhook timeout, and kube-system deadlock exclusion', async () => {
    const ok = inspectKyvernoClusterAdmissionPolicySpec(
      'policyName=disallow-privileged-containers; validationFailureAction=Enforce; failurePolicy=Fail; webhookTimeoutSeconds=10; excludeSystemNamespaces=true; ruleType=validate',
    );
    expect(ok.valid).toBe(true);
    expect(ok.posture).toBe(
      'enforce-fail-closed-bounded-webhook-system-excluded-hardened',
    );

    const deadlockRisk = inspectKyvernoClusterAdmissionPolicySpec(
      'policyName=verify-all-images; validationFailureAction=Enforce; failurePolicy=Ignore; webhookTimeoutSeconds=28; excludeSystemNamespaces=false; ruleType=verifyImages',
    );
    expect(deadlockRisk.valid).toBe(true);
    expect(deadlockRisk.posture).toBe(
      'fail-open-ignore-or-kube-system-deadlock-risk',
    );

    const polluted = inspectKyvernoClusterAdmissionPolicySpec(
      'policyName=p1; __proto__=1; validationFailureAction=Enforce; failurePolicy=Fail; webhookTimeoutSeconds=10; excludeSystemNamespaces=true; ruleType=validate',
    );
    expect(polluted.valid).toBe(false);

    render(KyvernoClusterAdmissionPolicyInput, {});
    const badge = screen.getByTestId(
      'svadmin-kyverno-admission-posture-badge',
    );
    expect(badge.textContent).toContain('KYVERNO ENFORCE HARDENED');
    await fireEvent.click(
      screen.getByTestId(
        'svadmin-kyverno-admission-preset-Fail-Open Ignore & kube-system Self-Deadlock Risk',
      ),
    );
    expect(badge.textContent).toContain('FAIL-OPEN / DEADLOCK RISK');

    cleanup();
    render(ProFormKyvernoClusterAdmissionPolicy, {
      name: 'kyvernoPolicy',
      label: 'Kyverno Cluster Admission Policy',
      required: true,
    });
    expect(screen.getByText('Kyverno Cluster Admission Policy')).toBeTruthy();
  });

  it('validates ValkeyClusterSlotMigrationPolicyInput & ProFormValkeyClusterSlotMigrationPolicy replica quorum, partial coverage resilience, and non-blocking migration batch size', async () => {
    const ok = inspectValkeyClusterSlotMigrationPolicySpec(
      'cluster=valkey-session-prod; replicasPerMaster=2; minReplicasToWrite=1; clusterRequireFullCoverage=no; migrationBatchKeys=128; nodeTimeoutMs=5000',
    );
    expect(ok.valid).toBe(true);
    expect(ok.posture).toBe(
      'replica-quorum-partial-coverage-bounded-batch-hardened',
    );

    const splitBrain = inspectValkeyClusterSlotMigrationPolicySpec(
      'cluster=valkey-raw-cache; replicasPerMaster=0; minReplicasToWrite=0; clusterRequireFullCoverage=yes; migrationBatchKeys=4096; nodeTimeoutMs=500',
    );
    expect(splitBrain.valid).toBe(true);
    expect(splitBrain.posture).toBe(
      'zero-replica-split-brain-or-blocking-migrate-risk',
    );

    render(ValkeyClusterSlotMigrationPolicyInput, {});
    const badge = screen.getByTestId('svadmin-valkey-slot-posture-badge');
    expect(badge.textContent).toContain('VALKEY CLUSTER HARDENED');
    await fireEvent.click(
      screen.getByTestId(
        'svadmin-valkey-slot-preset-Zero Replica Split-Brain & 4096-Key Blocking Migrate Risk',
      ),
    );
    expect(badge.textContent).toContain('SPLIT-BRAIN / MIGRATE RISK');

    cleanup();
    render(ProFormValkeyClusterSlotMigrationPolicy, {
      name: 'valkeyMigration',
      label: 'Valkey Cluster Slot Migration Policy',
    });
    expect(
      screen.getByText('Valkey Cluster Slot Migration Policy'),
    ).toBeTruthy();
  });

  it('validates PrometheusRemoteWriteCardinalityRuleInput & ProFormPrometheusRemoteWriteCardinalityRule TLS push endpoint, sampleLimit cap, and high-cardinality label drop', async () => {
    const ok = inspectPrometheusRemoteWriteCardinalityRuleSpec(
      `endpoint=${MIMIR_TLS}; sampleLimit=15000; maxShards=24; queueCapacity=10000; dropHighCardinalityLabels=true; seriesChurnLimitPct=10`,
    );
    expect(ok.valid).toBe(true);
    expect(ok.posture).toBe(
      'tls-bounded-samples-relabel-drop-shards-hardened',
    );

    const explosion = inspectPrometheusRemoteWriteCardinalityRuleSpec(
      `endpoint=${TSDB_HTTP}; sampleLimit=0; maxShards=512; queueCapacity=250000; dropHighCardinalityLabels=false; seriesChurnLimitPct=85`,
    );
    expect(explosion.valid).toBe(true);
    expect(explosion.posture).toBe(
      'unbounded-cardinality-explosion-or-cleartext-write-risk',
    );

    render(PrometheusRemoteWriteCardinalityRuleInput, {});
    const badge = screen.getByTestId(
      'svadmin-prometheus-cardinality-posture-badge',
    );
    expect(badge.textContent).toContain('PROM CARDINALITY HARDENED');
    await fireEvent.click(
      screen.getByTestId(
        'svadmin-prometheus-cardinality-preset-Unlimited Sample Explosion & Cleartext Push Risk',
      ),
    );
    expect(badge.textContent).toContain('CARDINALITY / TLS RISK');

    cleanup();
    render(ProFormPrometheusRemoteWriteCardinalityRule, {
      name: 'prometheusCardinality',
      label: 'Prometheus Remote-Write Cardinality Rule',
    });
    expect(
      screen.getByText('Prometheus Remote-Write Cardinality Rule'),
    ).toBeTruthy();
  });
});
