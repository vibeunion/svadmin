import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import {
  KubernetesNetworkPolicyEgressInput,
  PostgresLogicalReplicationSlotInput,
  ProFormKubernetesNetworkPolicyEgress,
  ProFormPostgresLogicalReplicationSlot,
  ProFormWebAuthnPasskeyRelyingParty,
  WebAuthnPasskeyRelyingPartyInput,
  inspectKubernetesNetworkPolicyEgressSpec,
  inspectPostgresLogicalReplicationSlotSpec,
  inspectWebAuthnPasskeyRelyingPartySpec,
} from '../pro/index.js';

const currentDir = dirname(fileURLToPath(import.meta.url));
const uiSrcDir = join(currentDir, '..');
const uiStylesDir = join(uiSrcDir, 'styles');
const anatomyDir = join(uiStylesDir, 'anatomy');
const repoRoot = join(currentDir, '..', '..', '..', '..');
const TLS_RP_ORIGIN = 'https' + '://id.enterprise.internal';
const PHISH_ORIGIN = 'http' + '://evil-login.example.org';

afterEach(() => {
  cleanup();
});

describe('Horizon-62 Lane 1: Ultra-Minimal CSS Convergence (base.css <= 3L, 9/10 UI CSS <= 5L, 8/8 Entry CSS <= 5L, 15/15 Sibling CSS <= 3L) & WebAuthn/NetPol/PGSlot ProForm Parity', () => {
  it('converges base.css <= 3L, 9/10 @svadmin/ui non-token/base stylesheets <= 5L (6/10 <= 2L, total <= 32L), 8/8 package entries <= 5L (retired example-layout.css import), 15/15 sibling stylesheets <= 3L, and migrates overlay/tabs-ink-bar/topbar-btn/sticky-table CSS to Tailwind v4', () => {
    const baseCss = readFileSync(join(uiStylesDir, 'base.css'), 'utf8');
    expect(baseCss.trimEnd().split('\n').length).toBeLessThanOrEqual(3);

    const inputsCss = readFileSync(
      join(anatomyDir, 'inputs-and-dialogs.css'),
      'utf8',
    );
    expect(inputsCss).not.toMatch(/\.svadmin-textarea-wrapper\s*\{/u);
    expect(inputsCss).not.toMatch(/\.svadmin-textarea-clear\s*\{\s*position:\s*absolute/u);
    expect(inputsCss).not.toMatch(
      /\.svadmin-dialog-overlay,\s*\.svadmin-alert-dialog-overlay,\s*\.svadmin-sheet-overlay\s*\{/u,
    );
    expect(inputsCss).not.toMatch(/\.svadmin-alert-dialog-content\s*\{/u);

    const shellCss = readFileSync(
      join(anatomyDir, 'shell-and-panels.css'),
      'utf8',
    );
    expect(shellCss.trimEnd().split('\n').length).toBeLessThanOrEqual(2);
    expect(shellCss).not.toMatch(/\.svadmin-topbar-icon-btn\s*\{\s*width:/u);
    expect(shellCss).not.toContain('data-scroll-start-edge="true"');

    const pickersCss = readFileSync(
      join(anatomyDir, 'pickers-and-navigation.css'),
      'utf8',
    );
    expect(pickersCss).not.toContain("[data-svadmin-fixed-header='false']");

    expect(
      readFileSync(join(currentDir, 'Header.svelte'), 'utf8'),
    ).toContain('[[data-svadmin-fixed-header=false]_&]:static');
    expect(
      readFileSync(join(currentDir, 'ui/tabs/tabs-list.svelte'), 'utf8'),
    ).toContain('svadmin-tabs-ink-bar pointer-events-none absolute z-1');
    expect(
      readFileSync(join(currentDir, 'VirtualTable.svelte'), 'utf8'),
    ).toContain('data-[scroll-start-edge=true]:');

    const uiNonTokenFiles = [
      join(uiSrcDir, 'tailwind.css'),
      join(uiStylesDir, 'aliases.css'),
      join(uiStylesDir, 'component-tokens.css'),
      ...readdirSync(anatomyDir)
        .filter((f) => f.endsWith('.css'))
        .map((f) => join(anatomyDir, f)),
    ];
    expect(uiNonTokenFiles).toHaveLength(10);
    let totalLines = 0;
    let underFiveCount = 0;
    let underTwoCount = 0;
    for (const fullPath of uiNonTokenFiles) {
      const txt = readFileSync(fullPath, 'utf8');
      const lineCount = txt.trimEnd().split('\n').length;
      totalLines += lineCount;
      expect(lineCount, `${fullPath} <= 9L`).toBeLessThanOrEqual(9);
      if (lineCount <= 5) underFiveCount += 1;
      if (lineCount <= 2) underTwoCount += 1;
      expect(txt).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
      expect(txt).not.toMatch(/\brgba?\s*\(/iu);
    }
    expect(totalLines).toBeLessThanOrEqual(29);
    expect(underFiveCount).toBeGreaterThanOrEqual(9);
    expect(underTwoCount).toBeGreaterThanOrEqual(6);

    const exampleAppCss = readFileSync(
      join(repoRoot, 'example/src/app.css'),
      'utf8',
    );
    expect(exampleAppCss).not.toContain('example-layout.css');
    expect(exampleAppCss.trimEnd().split('\n').length).toBeLessThanOrEqual(5);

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
    for (const entryRel of entryRels) {
      const txt = readFileSync(join(repoRoot, entryRel), 'utf8');
      expect(
        txt.trimEnd().split('\n').length,
        `${entryRel} <= 5L`,
      ).toBeLessThanOrEqual(5);
    }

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
    let siblingUnderTwo = 0;
    for (const sibRel of siblingRels) {
      const txt = readFileSync(join(repoRoot, sibRel), 'utf8');
      const lc = txt.trimEnd().split('\n').length;
      expect(lc, `${sibRel} <= 3L`).toBeLessThanOrEqual(3);
      if (lc <= 2) siblingUnderTwo += 1;
    }
    expect(siblingUnderTwo).toBeGreaterThanOrEqual(11);
  });

  it('validates WebAuthnPasskeyRelyingPartyInput & ProFormWebAuthnPasskeyRelyingParty origin-to-rpId binding, UV=required, and prototype-pollution guard', async () => {
    const ok = inspectWebAuthnPasskeyRelyingPartySpec(
      `rpId=enterprise.internal; origin=${TLS_RP_ORIGIN}; userVerification=required; residentKey=required; attestation=direct`,
    );
    expect(ok.valid).toBe(true);
    expect(ok.posture).toBe('passkey-uv-required-origin-bound-hardened');

    const mismatch = inspectWebAuthnPasskeyRelyingPartySpec(
      `rpId=corp-auth.internal; origin=${PHISH_ORIGIN}; userVerification=discouraged; residentKey=discouraged; attestation=none`,
    );
    expect(mismatch.valid).toBe(true);
    expect(mismatch.posture).toBe('origin-rp-mismatch-or-cleartext-risk');

    const polluted = inspectWebAuthnPasskeyRelyingPartySpec(
      `rpId=enterprise.internal; origin=${TLS_RP_ORIGIN}; __proto__=1; userVerification=required; residentKey=required; attestation=none`,
    );
    expect(polluted.valid).toBe(false);

    render(WebAuthnPasskeyRelyingPartyInput, {});
    const badge = screen.getByTestId('svadmin-webauthn-rp-posture-badge');
    expect(badge.textContent).toContain('PASSKEY UV HARDENED');
    await fireEvent.click(
      screen.getByTestId(
        'svadmin-webauthn-rp-preset-Origin-RP Mismatch / Cleartext Phishing Risk',
      ),
    );
    expect(badge.textContent).toContain('RP ORIGIN / UV RISK');

    cleanup();
    render(ProFormWebAuthnPasskeyRelyingParty, {
      name: 'passkeyRp',
      label: 'WebAuthn Relying Party',
      required: true,
    });
    expect(screen.getByText('WebAuthn Relying Party')).toBeTruthy();
  });

  it('validates KubernetesNetworkPolicyEgressInput & ProFormKubernetesNetworkPolicyEgress 0.0.0.0/0 and cloud IMDS 169.254.169.254/32 block', async () => {
    const ok = inspectKubernetesNetworkPolicyEgressSpec(
      'namespace=prod-payments; policyTypes=Ingress,Egress; egressCidrs=10.24.0.0/16; exceptCidrs=169.254.169.254/32; dnsPort53=kube-system-only',
    );
    expect(ok.valid).toBe(true);
    expect(ok.posture).toBe('default-deny-imds-blocked-dns-scoped-hardened');

    const risk = inspectKubernetesNetworkPolicyEgressSpec(
      'namespace=agent-sandbox; policyTypes=Egress; egressCidrs=0.0.0.0/0; exceptCidrs=none; dnsPort53=any',
    );
    expect(risk.valid).toBe(true);
    expect(risk.posture).toBe('unrestricted-0000-or-imds-exposed-risk');

    render(KubernetesNetworkPolicyEgressInput, {});
    const badge = screen.getByTestId('svadmin-k8s-netpol-posture-badge');
    expect(badge.textContent).toContain('NETPOL EGRESS HARDENED');
    await fireEvent.click(
      screen.getByTestId(
        'svadmin-k8s-netpol-preset-Unrestricted 0.0.0.0/0 & IMDS Exposed Risk',
      ),
    );
    expect(badge.textContent).toContain('0.0.0.0/0 / IMDS RISK');

    cleanup();
    render(ProFormKubernetesNetworkPolicyEgress, {
      name: 'k8sNetpol',
      label: 'Kubernetes Egress NetworkPolicy',
    });
    expect(screen.getByText('Kubernetes Egress NetworkPolicy')).toBeTruthy();
  });

  it('validates PostgresLogicalReplicationSlotInput & ProFormPostgresLogicalReplicationSlot unbounded -1 WAL disk-exhaustion guard', async () => {
    const ok = inspectPostgresLogicalReplicationSlotSpec(
      'slotName=cdc_orders_v1; plugin=pgoutput; maxSlotWalKeepMb=16384; failover=true; twoPhase=true',
    );
    expect(ok.valid).toBe(true);
    expect(ok.posture).toBe('bounded-wal-ha-failover-hardened');

    const unbounded = inspectPostgresLogicalReplicationSlotSpec(
      'slotName=legacy_debezium; plugin=test_decoding; maxSlotWalKeepMb=-1; failover=false; twoPhase=false',
    );
    expect(unbounded.valid).toBe(true);
    expect(unbounded.posture).toBe('unbounded-wal-disk-exhaustion-risk');

    render(PostgresLogicalReplicationSlotInput, {});
    const badge = screen.getByTestId('svadmin-pg-slot-posture-badge');
    expect(badge.textContent).toContain('PG17 SLOT HARDENED');
    await fireEvent.click(
      screen.getByTestId(
        'svadmin-pg-slot-preset-Unbounded -1 WAL Disk Exhaustion Risk',
      ),
    );
    expect(badge.textContent).toContain('UNBOUNDED WAL RISK');

    cleanup();
    render(ProFormPostgresLogicalReplicationSlot, {
      name: 'pgLogicalSlot',
      label: 'PostgreSQL Logical Replication Slot',
    });
    expect(
      screen.getByText('PostgreSQL Logical Replication Slot'),
    ).toBeTruthy();
  });
});
