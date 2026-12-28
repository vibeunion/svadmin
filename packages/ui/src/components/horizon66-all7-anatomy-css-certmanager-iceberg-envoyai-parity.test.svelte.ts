import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import {
  CertManagerClusterIssuerPolicyInput,
  EnvoyAiGatewayTokenRateLimitInput,
  IcebergSnapshotCompactionPolicyInput,
  ProFormCertManagerClusterIssuerPolicy,
  ProFormEnvoyAiGatewayTokenRateLimit,
  ProFormIcebergSnapshotCompactionPolicy,
  inspectCertManagerClusterIssuerPolicySpec,
  inspectEnvoyAiGatewayTokenRateLimitSpec,
  inspectIcebergSnapshotCompactionPolicySpec,
} from '../pro/index.js';

const currentDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(currentDir, '..', '..', '..', '..');
const ACME_TLS = 'https' + '://acme-v02.pki-directory.internal/directory';
const ACME_HTTP = 'http' + '://cleartext-acme.internal/directory';

afterEach(() => {
  cleanup();
});

describe('Horizon-66 Lane 1: All-7 UI Anatomy Stylesheets Custom CSS Retirement (37 Rules / -5.1KB) & cert-manager/Iceberg/EnvoyAI ProForm Parity', () => {
  it('retires 37 duplicate/orphaned/bespoke custom CSS rules across all 7 @svadmin/ui anatomy stylesheets onto Tailwind CSS v4 utilities and recipes', () => {
    const selectionCss = readFileSync(
      join(repoRoot, 'packages/ui/src/styles/anatomy/selection-and-menus.css'),
      'utf8',
    );
    expect(selectionCss).not.toContain('.svadmin-title {');
    expect(selectionCss).not.toContain('.svadmin-text[data-type="secondary"]');
    expect(selectionCss).not.toContain(
      '.svadmin-textarea[data-input-state="warning"]',
    );
    expect(selectionCss).not.toContain(
      '.svadmin-dropdown-item[data-inset="true"]',
    );

    const shellCss = readFileSync(
      join(repoRoot, 'packages/ui/src/styles/anatomy/shell-and-panels.css'),
      'utf8',
    );
    expect(shellCss).not.toContain('@keyframes svadmin-dialog-zoom-in');
    expect(shellCss).not.toContain('@keyframes svadmin-popup-fade-in');
    expect(shellCss).not.toContain(
      '.svadmin-app-shell[data-scroll-owner="main"]',
    );
    expect(shellCss).not.toContain('.svadmin-data-panel[data-padding="compact"]');

    const actionsCss = readFileSync(
      join(repoRoot, 'packages/ui/src/styles/anatomy/actions-and-badges.css'),
      'utf8',
    );
    expect(actionsCss).not.toContain(
      '[data-slot="dialog-content"], [data-slot="sheet-content"]',
    );
    expect(actionsCss).not.toContain(
      '[data-slot="popover-content"], [data-slot="dropdown-menu-content"], [data-slot="context-menu-content"]',
    );

    const contentCss = readFileSync(
      join(repoRoot, 'packages/ui/src/styles/anatomy/content-and-metrics.css'),
      'utf8',
    );
    expect(contentCss).not.toContain(
      ':is([data-slot="pagination-previous"], [data-slot="pagination-next"]).svadmin-pagination-item { font-size: 12px; }',
    );
    expect(contentCss).not.toContain(
      '[dir="rtl"] .svadmin-auto-table__desktop[data-scroll-end="true"]',
    );

    const inputsCss = readFileSync(
      join(repoRoot, 'packages/ui/src/styles/anatomy/inputs-and-dialogs.css'),
      'utf8',
    );
    expect(inputsCss).not.toContain('(pointer: coarse)');

    const pickersCss = readFileSync(
      join(
        repoRoot,
        'packages/ui/src/styles/anatomy/pickers-and-navigation.css',
      ),
      'utf8',
    );
    expect(pickersCss).not.toContain('[data-auto-space="true"]');
    expect(pickersCss).not.toContain(
      '[data-slot="input"][aria-invalid="true"], [data-slot="textarea"][aria-invalid="true"]',
    );

    const activityCss = readFileSync(
      join(repoRoot, 'packages/ui/src/styles/anatomy/activity-and-auth.css'),
      'utf8',
    );
    expect(activityCss).not.toContain('.svadmin-page-transition');

    const recipesSrc = readFileSync(join(currentDir, '..', 'recipes.ts'), 'utf8');
    expect(recipesSrc).toContain('data-[auto-space=true]:tracking-[0.3em]');
    expect(recipesSrc).toContain('bg-[var(--primary-light-1)] px-[15px] py-2');
    expect(recipesSrc).toContain('data-[input-state=warning]:bg-[var(--warning-light-1)]');
  });

  it('validates CertManagerClusterIssuerPolicyInput & ProFormCertManagerClusterIssuerPolicy TLS ACME directory, ambient DNS-01 solver, ECDSA key, and CAA check', async () => {
    const ok = inspectCertManagerClusterIssuerPolicySpec(
      `issuerName=letsencrypt-prod-dns01; acmeServer=${ACME_TLS}; solver=dns01-workload-identity; privateKeyAlgorithm=ECDSA-P384; renewBeforeHours=720; enforceCaaCheck=true`,
    );
    expect(ok.valid).toBe(true);
    expect(ok.posture).toBe(
      'tls-acme-dns01-ambient-ecdsa-renew-buffer-hardened',
    );

    const staticRisk = inspectCertManagerClusterIssuerPolicySpec(
      `issuerName=legacy-static-issuer; acmeServer=${ACME_HTTP}; solver=dns01-static-secret; privateKeyAlgorithm=RSA-2048; renewBeforeHours=12; enforceCaaCheck=false`,
    );
    expect(staticRisk.valid).toBe(true);
    expect(staticRisk.posture).toBe(
      'cleartext-directory-static-secret-or-weak-key-risk',
    );

    const polluted = inspectCertManagerClusterIssuerPolicySpec(
      `issuerName=i1; __proto__=1; acmeServer=${ACME_TLS}; solver=dns01-workload-identity; privateKeyAlgorithm=ECDSA-P384; renewBeforeHours=720; enforceCaaCheck=true`,
    );
    expect(polluted.valid).toBe(false);

    render(CertManagerClusterIssuerPolicyInput, {});
    const badge = screen.getByTestId(
      'svadmin-certmanager-issuer-posture-badge',
    );
    expect(badge.textContent).toContain('CERT-MANAGER PKI HARDENED');
    await fireEvent.click(
      screen.getByTestId(
        'svadmin-certmanager-issuer-preset-Cleartext ACME + Static DNS Secret & CAA Disabled Risk',
      ),
    );
    expect(badge.textContent).toContain('STATIC SECRET / ACME RISK');

    cleanup();
    render(ProFormCertManagerClusterIssuerPolicy, {
      name: 'clusterIssuer',
      label: 'cert-manager ClusterIssuer Policy',
      required: true,
    });
    expect(screen.getByText('cert-manager ClusterIssuer Policy')).toBeTruthy();
  });

  it('validates IcebergSnapshotCompactionPolicyInput & ProFormIcebergSnapshotCompactionPolicy 72h orphan retention guard, 512MiB binpack target, and delete threshold', async () => {
    const ok = inspectIcebergSnapshotCompactionPolicySpec(
      'tableIdentifier=lakehouse.billing_events; targetFileSizeMib=512; minSnapshotsToKeep=10; orphanFileRetentionHours=72; deleteFileThreshold=5',
    );
    expect(ok.valid).toBe(true);
    expect(ok.posture).toBe(
      'binpack-512mib-72h-orphan-guard-bounded-deletes-hardened',
    );

    const orphanRisk = inspectIcebergSnapshotCompactionPolicySpec(
      'tableIdentifier=lakehouse.orders_cdc; targetFileSizeMib=16; minSnapshotsToKeep=1; orphanFileRetentionHours=6; deleteFileThreshold=200',
    );
    expect(orphanRisk.valid).toBe(true);
    expect(orphanRisk.posture).toBe(
      'short-orphan-retention-data-loss-or-tiny-files-risk',
    );

    render(IcebergSnapshotCompactionPolicyInput, {});
    const badge = screen.getByTestId(
      'svadmin-iceberg-compaction-posture-badge',
    );
    expect(badge.textContent).toContain('ICEBERG COMPACTION HARDENED');
    await fireEvent.click(
      screen.getByTestId(
        'svadmin-iceberg-compaction-preset-6h Orphan GC In-Flight Writer Corruption & 16MiB Small-File Risk',
      ),
    );
    expect(badge.textContent).toContain('ORPHAN GC / SMALL-FILE RISK');

    cleanup();
    render(ProFormIcebergSnapshotCompactionPolicy, {
      name: 'icebergCompaction',
      label: 'Apache Iceberg Snapshot Compaction Policy',
    });
    expect(
      screen.getByText('Apache Iceberg Snapshot Compaction Policy'),
    ).toBeTruthy();
  });

  it('validates EnvoyAiGatewayTokenRateLimitInput & ProFormEnvoyAiGatewayTokenRateLimit prompt+completion token accounting and active enforcement', async () => {
    const ok = inspectEnvoyAiGatewayTokenRateLimitSpec(
      'routePolicy=enterprise-tenant-tier1; tokensPerMinuteLimit=240000; requestsPerMinuteLimit=300; burstMultiplier=1.5; countPromptAndCompletion=true; shadowMode=false',
    );
    expect(ok.valid).toBe(true);
    expect(ok.posture).toBe(
      'enforced-prompt-completion-tpm-bounded-burst-hardened',
    );

    const floodRisk = inspectEnvoyAiGatewayTokenRateLimitSpec(
      'routePolicy=unbounded-public-proxy; tokensPerMinuteLimit=10000000; requestsPerMinuteLimit=12000; burstMultiplier=8; countPromptAndCompletion=false; shadowMode=false',
    );
    expect(floodRisk.valid).toBe(true);
    expect(floodRisk.posture).toBe(
      'completion-only-prompt-flood-or-unbounded-tpm-risk',
    );

    render(EnvoyAiGatewayTokenRateLimitInput, {});
    const badge = screen.getByTestId(
      'svadmin-envoy-ai-ratelimit-posture-badge',
    );
    expect(badge.textContent).toContain('AI GATEWAY TPM HARDENED');
    await fireEvent.click(
      screen.getByTestId(
        'svadmin-envoy-ai-ratelimit-preset-Completion-Only Prompt-Flood Bypass & 10M TPM Risk',
      ),
    );
    expect(badge.textContent).toContain('PROMPT-FLOOD / TPM RISK');

    cleanup();
    render(ProFormEnvoyAiGatewayTokenRateLimit, {
      name: 'envoyAiRateLimit',
      label: 'Envoy AI Gateway Token Rate-Limit Rule',
    });
    expect(
      screen.getByText('Envoy AI Gateway Token Rate-Limit Rule'),
    ).toBeTruthy();
  });
});
