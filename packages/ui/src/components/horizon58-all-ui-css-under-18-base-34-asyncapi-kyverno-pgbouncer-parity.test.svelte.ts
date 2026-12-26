import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import {
  AsyncApiChannelSpecInput,
  KyvernoClusterPolicyInput,
  PgBouncerPoolConfigInput,
  ProFormAsyncApiChannelSpec,
  ProFormKyvernoClusterPolicy,
  ProFormPgBouncerPoolConfig,
  inspectKyvernoClusterPolicySpec,
  inspectPgBouncerPoolConfigSpec,
  parseAsyncApiChannelSpec,
} from '../pro/index.js';

const currentDir = dirname(fileURLToPath(import.meta.url));
const uiSrcDir = join(currentDir, '..');
const uiStylesDir = join(uiSrcDir, 'styles');
const anatomyDir = join(uiStylesDir, 'anatomy');
const repoRoot = join(currentDir, '..', '..', '..', '..');

afterEach(() => {
  cleanup();
});

describe('Horizon-58 Lane 1: base.css <= 34L, 100% (10/10) UI Hand-Authored Non-Token/Base CSS <= 18L, Entry Stylesheet Convergence & AsyncAPI/Kyverno/PgBouncer ProForm Parity', () => {
  it('converges base.css <= 34L, all 10/10 @svadmin/ui non-token/base stylesheets <= 18L (0 #hex, 0 rgb()), migrates audit/evidence/coverage-matrix & inline form rules to Tailwind v4, and slims package tailwind.css entries', () => {
    const baseCss = readFileSync(join(uiStylesDir, 'base.css'), 'utf8');
    expect(baseCss.trimEnd().split('\n').length).toBeLessThanOrEqual(34);

    const auditSrc = readFileSync(
      join(currentDir, 'content', 'AuditSection.svelte'),
      'utf8',
    );
    expect(auditSrc).toContain('[.layout-clean-flat_&]:before:w-1');
    expect(auditSrc).toContain(
      'data-[accent=danger]:[--svadmin-accent-color:var(--destructive)]',
    );

    const evidenceSrc = readFileSync(
      join(currentDir, 'content', 'EvidenceCard.svelte'),
      'utf8',
    );
    expect(evidenceSrc).toContain('[.layout-clean-flat_&]:ps-5');

    const matrixSrc = readFileSync(
      join(currentDir, 'content', 'CoverageMatrix.svelte'),
      'utf8',
    );
    expect(matrixSrc).toContain('[.layout-clean-flat_&]:border-s-4');
    expect(matrixSrc).toContain('[.layout-clean-flat_&]:overflow-x-auto');

    const autoFormSrc = readFileSync(join(currentDir, 'AutoForm.svelte'), 'utf8');
    expect(autoFormSrc).toContain('group/form');
    expect(autoFormSrc).toContain('group-data-[form-layout=inline]/form:flex-wrap');

    for (const rel of [
      join(uiSrcDir, 'tailwind.css'),
      join(uiStylesDir, 'aliases.css'),
      join(uiStylesDir, 'component-tokens.css'),
    ]) {
      const txt = readFileSync(rel, 'utf8');
      expect(txt.trimEnd().split('\n').length).toBeLessThanOrEqual(18);
      expect(txt).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
      expect(txt).not.toMatch(/\brgba?\s*\(/iu);
    }

    const anatomyFiles = readdirSync(anatomyDir).filter((f) =>
      f.endsWith('.css'),
    );
    expect(anatomyFiles.length).toBe(7);
    for (const fn of anatomyFiles) {
      const content = readFileSync(join(anatomyDir, fn), 'utf8');
      expect(
        content.trimEnd().split('\n').length,
        `${fn} should be <= 18L`,
      ).toBeLessThanOrEqual(18);
      expect(content).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
      expect(content).not.toMatch(/\brgba?\s*\(/iu);
    }

    const contentCss = readFileSync(
      join(anatomyDir, 'content-and-metrics.css'),
      'utf8',
    );
    expect(contentCss).not.toContain('[data-svadmin-audit-section]');
    expect(contentCss).not.toContain('[data-svadmin-evidence-card]');
    expect(contentCss).not.toContain('[data-svadmin-coverage-matrix]');
    expect(contentCss).not.toContain('[data-svadmin-form-actions]');

    const activityCss = readFileSync(
      join(anatomyDir, 'activity-and-auth.css'),
      'utf8',
    );
    expect(activityCss).not.toContain('[data-form-layout="inline"]');
    expect(activityCss).not.toContain('[data-svadmin-form-actions]');

    expect(
      readFileSync(join(uiStylesDir, 'anatomy.css'), 'utf8')
        .trimEnd()
        .split('\n').length,
    ).toBeLessThanOrEqual(8);
    expect(
      readFileSync(join(repoRoot, 'packages/flow/src/tailwind.css'), 'utf8')
        .trimEnd()
        .split('\n').length,
    ).toBeLessThanOrEqual(6);
    expect(
      readFileSync(join(repoRoot, 'packages/editor/src/tailwind.css'), 'utf8')
        .trimEnd()
        .split('\n').length,
    ).toBeLessThanOrEqual(7);
  });

  it('validates and renders AsyncApiChannelSpecInput, KyvernoClusterPolicyInput, PgBouncerPoolConfigInput and their ProForm wrappers', async () => {
    expect(
      parseAsyncApiChannelSpec(
        'asyncapi=3.0.0; address=ledger.orders.settled.v1; action=receive; binding=kafka; schema=urn:svadmin:schema:ledger.order.settled:v1',
      ).posture,
    ).toBe('asyncapi-v3-schema-pinned-hardened');
    expect(
      parseAsyncApiChannelSpec(
        'asyncapi=3.0.0; address=ledger.orders.created; action=send; binding=nats; schema=urn:svadmin:schema:order-created',
      ).posture,
    ).toBe('unversioned-payload-or-amqp-default-watch');
    expect(
      parseAsyncApiChannelSpec(
        'asyncapi=2.6.0; address=ledger.orders.*; action=receive; binding=mqtt; schema=urn:svadmin:schema:raw',
      ).posture,
    ).toBe('wildcard-address-or-legacy-v2-risk');
    expect(
      parseAsyncApiChannelSpec(
        'asyncapi=3.0.0; address=__proto__; action=send; binding=kafka',
      ).valid,
    ).toBe(false);

    expect(
      inspectKyvernoClusterPolicySpec(
        'policy=require-non-root-digests; validationFailureAction=Enforce; failurePolicy=Fail; background=true; excludeNamespaces=kube-system',
      ).posture,
    ).toBe('enforce-fail-closed-background-hardened');
    expect(
      inspectKyvernoClusterPolicySpec(
        'policy=disallow-host-namespaces; validationFailureAction=Audit; failurePolicy=Fail; background=false; excludeNamespaces=kube-system',
      ).posture,
    ).toBe('audit-mode-or-background-off-watch');
    expect(
      inspectKyvernoClusterPolicySpec(
        'policy=verify-container-signatures; validationFailureAction=Audit; failurePolicy=Ignore; background=false; excludeNamespaces=*',
      ).posture,
    ).toBe('fail-open-or-wildcard-exclude-risk');
    expect(
      inspectKyvernoClusterPolicySpec(
        'policy=__proto__; validationFailureAction=Enforce; failurePolicy=Fail',
      ).valid,
    ).toBe(false);

    expect(
      inspectPgBouncerPoolConfigSpec(
        'pool_mode=transaction; max_client_conn=2000; default_pool_size=40; max_prepared_statements=200; server_tls_sslmode=verify-full',
      ).posture,
    ).toBe('transaction-pool-prepared-stmt-hardened');
    expect(
      inspectPgBouncerPoolConfigSpec(
        'pool_mode=session; max_client_conn=800; default_pool_size=40; max_prepared_statements=0; server_tls_sslmode=require',
      ).posture,
    ).toBe('session-mode-or-missing-prepared-cache-watch');
    expect(
      inspectPgBouncerPoolConfigSpec(
        'pool_mode=statement; max_client_conn=5000; default_pool_size=450; max_prepared_statements=0; server_tls_sslmode=disable',
      ).posture,
    ).toBe('statement-mode-or-backend-exhaustion-risk');
    expect(inspectPgBouncerPoolConfigSpec('pool_mode=__proto__').valid).toBe(
      false,
    );

    const aaView = render(AsyncApiChannelSpecInput);
    await fireEvent.click(
      screen.getByTestId('svadmin-asyncapi-preset-Wildcard Topic / Legacy v2 Risk'),
    );
    expect(
      screen.getByTestId('svadmin-asyncapi-posture-badge').textContent,
    ).toContain('WILDCARD / V2 RISK');
    aaView.unmount();

    const kyView = render(KyvernoClusterPolicyInput);
    await fireEvent.click(
      screen.getByTestId(
        'svadmin-kyverno-preset-Fail-Open Ignore + Wildcard Exclude Risk',
      ),
    );
    expect(
      screen.getByTestId('svadmin-kyverno-posture-badge').textContent,
    ).toContain('FAIL-OPEN / WILDCARD RISK');
    kyView.unmount();

    const pgView = render(PgBouncerPoolConfigInput);
    await fireEvent.click(
      screen.getByTestId(
        'svadmin-pgbouncer-preset-Statement Mode + Backend Exhaustion Risk',
      ),
    );
    expect(
      screen.getByTestId('svadmin-pgbouncer-posture-badge').textContent,
    ).toContain('STATEMENT / POOL EXHAUSTION');
    pgView.unmount();

    render(ProFormAsyncApiChannelSpec, {
      name: 'asyncApiChannel',
      label: 'AsyncAPI Channel Spec',
    });
    render(ProFormKyvernoClusterPolicy, {
      name: 'kyvernoPolicy',
      label: 'Kyverno ClusterPolicy',
    });
    render(ProFormPgBouncerPoolConfig, {
      name: 'pgBouncerPool',
      label: 'PgBouncer Pool Config',
    });
    expect(screen.getByTestId('svadmin-asyncapi-input-field')).toBeTruthy();
    expect(screen.getByTestId('svadmin-kyverno-input-field')).toBeTruthy();
    expect(screen.getByTestId('svadmin-pgbouncer-input-field')).toBeTruthy();
  });
});
