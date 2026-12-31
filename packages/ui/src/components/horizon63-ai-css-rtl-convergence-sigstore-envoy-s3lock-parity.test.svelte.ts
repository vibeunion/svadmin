import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import {
  EnvoyCircuitBreakerOutlierInput,
  ProFormEnvoyCircuitBreakerOutlier,
  ProFormS3ObjectLockLifecycleRule,
  ProFormSigstoreCosignVerificationPolicy,
  S3ObjectLockLifecycleRuleInput,
  SigstoreCosignVerificationPolicyInput,
  inspectEnvoyCircuitBreakerOutlierSpec,
  inspectS3ObjectLockLifecycleRuleSpec,
  inspectSigstoreCosignVerificationPolicySpec,
} from '../pro/index.js';

const currentDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(currentDir, '..', '..', '..', '..');
const FULCIO_OIDC = 'https' + '://oidc-issuer-internal';
const WORKFLOW_SUBJ =
  '^' + 'https' + '://ci-pipelines-internal/release@refs/tags/v.*';
const INSECURE_OIDC = 'http' + '://cleartext-dex-internal';

afterEach(() => {
  cleanup();
});

describe('Horizon-63 Lane 1: AI Markdown/Math Custom CSS Retirement, RTL Logicalization (8/8 Entry <= 3L, 15/15 Sibling <= 2L, 3/3 Scaffold <= 2L) & Sigstore/Envoy/S3Lock ProForm Parity', () => {
  it('retires dead/bespoke AI markdown & math CSS to Tailwind v4 utilities, converts physical LTR rules to logical properties, and converges 8/8 entries <= 3L, 15/15 siblings <= 2L (10/15 == 1L), and 3/3 scaffolds <= 2L', () => {
    const aiCompCss = readFileSync(
      join(repoRoot, 'packages/ai-elements/src/styles/ai-components.css'),
      'utf8',
    );
    expect(aiCompCss.trimEnd().split('\n').length).toBe(1);
    expect(aiCompCss).not.toContain('data-ai-code-block-wrapper');
    expect(aiCompCss).not.toContain('data-ai-copy');
    expect(aiCompCss).not.toContain('.svadmin-ai__markdown');
    expect(aiCompCss).not.toContain('padding-left:');
    expect(aiCompCss).not.toContain('text-align: right');
    expect(aiCompCss).toMatch(/padding-inline-start:\s*3rem/u);
    expect(aiCompCss).toMatch(/inset-inline-start:\s*0;/u);
    expect(aiCompCss).toMatch(/text-align:\s*end/u);
    expect(aiCompCss).toContain('.sd-line-numbers{counter-reset:sd-line;line-height:1lh}');
    expect(aiCompCss).not.toContain('.svadmin-ai{min-width:0}');

    const aiCss = readFileSync(
      join(repoRoot, 'packages/ai-elements/src/ai.css'),
      'utf8',
    );
    expect(aiCss.trimEnd().split('\n').length).toBeLessThanOrEqual(2);
    expect(aiCss).not.toContain('.svadmin-math-block');
    expect(aiCss).not.toContain('border-left:');

    const stabilizerTs = readFileSync(
      join(repoRoot, 'packages/ai-elements/src/markdown-stream-stabilizer.ts'),
      'utf8',
    );
    expect(stabilizerTs).toContain('border-s-2 border-primary');
    expect(stabilizerTs).toContain('font-serif text-foreground');

    const responseSvelte = readFileSync(
      join(repoRoot, 'packages/ai-elements/src/components/Response.svelte'),
      'utf8',
    );
    expect(responseSvelte).toContain('AI_MARKDOWN_CLASSES');
    expect(responseSvelte).toContain('[&_:not(pre)>code]:bg-muted');

    const docsCss = readFileSync(
      join(repoRoot, 'docs/src/styles/custom.css'),
      'utf8',
    );
    expect(docsCss.trimEnd().split('\n').length).toBeLessThanOrEqual(2);
    expect(docsCss).not.toContain('text-align: left');
    expect(docsCss).toMatch(/text-align:\s*start/u);

    const filterToolbarSvelte = readFileSync(
      join(currentDir, 'content/FilterToolbar.svelte'),
      'utf8',
    );
    expect(filterToolbarSvelte).toMatch(
      /svadmin-filter-toolbar__search-icon[^"\n]*pointer-events-none absolute top-1\/2 start-\[var\(--svadmin-space-3\)\]/u,
    );

    const entryRels = [
      'example/src/app.css',
      'packages/ai-elements/src/tailwind.css',
      'packages/ui-enterprise/src/tailwind.css',
      'packages/surface/src/tailwind.css',
      'packages/charts/src/tailwind.css',
      'packages/dock/src/tailwind.css',
      'packages/editor/src/tailwind.css',
      'packages/flow/src/tailwind.css',
    ];
    let entryUnderTwo = 0;
    for (const entryRel of entryRels) {
      const lc = readFileSync(join(repoRoot, entryRel), 'utf8')
        .trimEnd()
        .split('\n').length;
      expect(lc, `${entryRel} <= 3L`).toBeLessThanOrEqual(3);
      if (lc <= 2) entryUnderTwo += 1;
    }
    expect(entryUnderTwo).toBeGreaterThanOrEqual(7);

    const siblingRels = [
      'design/admin-ui/preview/motion.css',
      'design/admin-ui/preview/preview.css',
      'design/admin-ui/preview/scroll.css',
      'docs/src/styles/custom.css',
      'packages/ai-elements/src/ai.css',
      'packages/ai-elements/src/styles/ai-components.css',
      'packages/charts/src/layerchart/svadmin-layerchart.css',
      'packages/editor/src/styles/editor.css',
      'packages/flow/src/flow.css',
      'packages/surface/evidence/app.css',
      'packages/surface/src/styles.css',
      'packages/surface/src/styles/editor.css',
      'packages/surface/src/styles/layered.css',
      'packages/ui-enterprise/styles/enterprise-components.css',
      'packages/ui-enterprise/styles/tailwind.css',
    ];
    let siblingOneLine = 0;
    for (const sibRel of siblingRels) {
      const lc = readFileSync(join(repoRoot, sibRel), 'utf8')
        .trimEnd()
        .split('\n').length;
      expect(lc, `${sibRel} <= 2L`).toBeLessThanOrEqual(2);
      if (lc === 1) siblingOneLine += 1;
    }
    expect(siblingOneLine).toBeGreaterThanOrEqual(10);

    for (const scafRel of [
      'packages/create-svadmin/template/src/app.css',
      'packages/create-svadmin/blueprints/customer-workspace/src/app.css',
      'packages/create-svadmin/blueprints/product-workspace/src/app.css',
    ]) {
      const lc = readFileSync(join(repoRoot, scafRel), 'utf8')
        .trimEnd()
        .split('\n').length;
      expect(lc, `${scafRel} <= 2L`).toBeLessThanOrEqual(2);
    }
  });

  it('validates SigstoreCosignVerificationPolicyInput & ProFormSigstoreCosignVerificationPolicy digest pinning, Rekor tlog=enforce, and SLSA v1.0 attestation', async () => {
    const ok = inspectSigstoreCosignVerificationPolicySpec(
      `imagePattern=registry-prod/*@sha256:*; oidcIssuer=${FULCIO_OIDC}; subjectRegExp=${WORKFLOW_SUBJ}; rekorTlog=enforce; slsaPredicate=slsa-v1.0`,
    );
    expect(ok.valid).toBe(true);
    expect(ok.posture).toBe('keyless-fulcio-rekor-slsa-digest-hardened');

    const risky = inspectSigstoreCosignVerificationPolicySpec(
      `imagePattern=registry-dev/*:latest; oidcIssuer=${INSECURE_OIDC}; subjectRegExp=.*; rekorTlog=skip; slsaPredicate=optional`,
    );
    expect(risky.valid).toBe(true);
    expect(risky.posture).toBe(
      'mutable-tag-tlog-skipped-or-cleartext-issuer-risk',
    );

    const polluted = inspectSigstoreCosignVerificationPolicySpec(
      `imagePattern=registry/*@sha256:*; oidcIssuer=${FULCIO_OIDC}; __proto__=1; subjectRegExp=^x; rekorTlog=enforce; slsaPredicate=slsa-v1.0`,
    );
    expect(polluted.valid).toBe(false);

    render(SigstoreCosignVerificationPolicyInput, {});
    const badge = screen.getByTestId('svadmin-cosign-policy-posture-badge');
    expect(badge.textContent).toContain('COSIGN SLSA HARDENED');
    await fireEvent.click(
      screen.getByTestId(
        'svadmin-cosign-policy-preset-Mutable :latest Tag & Rekor Skipped Risk',
      ),
    );
    expect(badge.textContent).toContain('MUTABLE TAG / TLOG RISK');

    cleanup();
    render(ProFormSigstoreCosignVerificationPolicy, {
      name: 'cosignPolicy',
      label: 'Sigstore Cosign Verification Policy',
      required: true,
    });
    expect(
      screen.getByText('Sigstore Cosign Verification Policy'),
    ).toBeTruthy();
  });

  it('validates EnvoyCircuitBreakerOutlierInput & ProFormEnvoyCircuitBreakerOutlier retry-amplification and 100% ejection blackout guard', async () => {
    const ok = inspectEnvoyCircuitBreakerOutlierSpec(
      'cluster=checkout-grpc-v2; maxConnections=2048; maxPendingRequests=512; maxRetries=3; consecutive5xx=5; maxEjectionPercent=30',
    );
    expect(ok.valid).toBe(true);
    expect(ok.posture).toBe('bounded-retries-panic-safe-ejection-hardened');

    const storm = inspectEnvoyCircuitBreakerOutlierSpec(
      'cluster=legacy-billing; maxConnections=65535; maxPendingRequests=32768; maxRetries=64; consecutive5xx=1; maxEjectionPercent=100',
    );
    expect(storm.valid).toBe(true);
    expect(storm.posture).toBe(
      'retry-amplification-or-total-blackout-ejection-risk',
    );

    render(EnvoyCircuitBreakerOutlierInput, {});
    const badge = screen.getByTestId('svadmin-envoy-cb-posture-badge');
    expect(badge.textContent).toContain('ENVOY CB HARDENED');
    await fireEvent.click(
      screen.getByTestId(
        'svadmin-envoy-cb-preset-Retry Amplification Storm & 100% Blackout Risk',
      ),
    );
    expect(badge.textContent).toContain('RETRY / BLACKOUT RISK');

    cleanup();
    render(ProFormEnvoyCircuitBreakerOutlier, {
      name: 'envoyCircuit',
      label: 'Envoy Circuit Breaker & Outlier Policy',
    });
    expect(
      screen.getByText('Envoy Circuit Breaker & Outlier Policy'),
    ).toBeTruthy();
  });

  it('validates S3ObjectLockLifecycleRuleInput & ProFormS3ObjectLockLifecycleRule SEC 17a-4 WORM COMPLIANCE retention and multipart cleanup', async () => {
    const ok = inspectS3ObjectLockLifecycleRuleSpec(
      'bucket=audit-ledger-worm-prod; lockMode=COMPLIANCE; retentionDays=365; noncurrentExpireDays=730; abortMultipartDays=7',
    );
    expect(ok.valid).toBe(true);
    expect(ok.posture).toBe(
      'worm-compliance-retention-multipart-clean-hardened',
    );

    const unlocked = inspectS3ObjectLockLifecycleRuleSpec(
      'bucket=raw-uploads-unprotected; lockMode=NONE; retentionDays=0; noncurrentExpireDays=0; abortMultipartDays=0',
    );
    expect(unlocked.valid).toBe(true);
    expect(unlocked.posture).toBe(
      'unlocked-or-orphan-multipart-storage-leak-risk',
    );

    render(S3ObjectLockLifecycleRuleInput, {});
    const badge = screen.getByTestId('svadmin-s3-lock-posture-badge');
    expect(badge.textContent).toContain('WORM COMPLIANCE HARDENED');
    await fireEvent.click(
      screen.getByTestId(
        'svadmin-s3-lock-preset-Unlocked WORM & Orphan Multipart Leak Risk',
      ),
    );
    expect(badge.textContent).toContain('UNLOCKED / MULTIPART RISK');

    cleanup();
    render(ProFormS3ObjectLockLifecycleRule, {
      name: 's3WormLock',
      label: 'S3 WORM Object Lock & Lifecycle Rule',
    });
    expect(
      screen.getByText('S3 WORM Object Lock & Lifecycle Rule'),
    ).toBeTruthy();
  });
});
