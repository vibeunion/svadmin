import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import {
  CloudEventsEnvelopeInput,
  JsonPatchOperationInput,
  ProFormCloudEventsEnvelope,
  ProFormJsonPatchOperation,
  ProFormSystemdUnitHardening,
  SystemdUnitHardeningInput,
  inspectJsonPatchOperationSpec,
  inspectSystemdUnitHardeningSpec,
  parseCloudEventsEnvelopeSpec,
} from '../pro/index.js';

const currentDir = dirname(fileURLToPath(import.meta.url));
const uiSrcDir = join(currentDir, '..');
const uiStylesDir = join(uiSrcDir, 'styles');
const anatomyDir = join(uiStylesDir, 'anatomy');
const repoRoot = join(currentDir, '..', '..', '..', '..');

afterEach(() => {
  cleanup();
});

describe('Horizon-57 Lane 1: base.css <= 48L, 100% (10/10) UI Hand-Authored Non-Token/Base CSS <= 26L, evidence/app.css <= 5L & CloudEvents/JSONPatch/Systemd ProForm Parity', () => {
  it('converges base.css <= 48L, all 10/10 @svadmin/ui non-token/base stylesheets <= 26L (0 #hex, 0 rgb()), migrates textarea, split-nav & ops-hero rules to Tailwind v4, and slims surface/evidence/app.css <= 5L', () => {
    const baseCss = readFileSync(join(uiStylesDir, 'base.css'), 'utf8');
    expect(baseCss.trimEnd().split('\n').length).toBeLessThanOrEqual(48);

    const textareaSrc = readFileSync(
      join(currentDir, 'ui', 'textarea', 'textarea.svelte'),
      'utf8',
    );
    expect(textareaSrc).toContain('"pe-5"');
    expect(textareaSrc).toContain('"pb-5.5"');

    const layoutSrc = readFileSync(join(currentDir, 'Layout.svelte'), 'utf8');
    expect(layoutSrc).toContain('data-svadmin-content-collapsed=');
    expect(layoutSrc).toContain('[&_[data-svadmin-sidebar]]:start-16');
    expect(layoutSrc).toContain('[margin-inline-start:calc(70px+4rem)]');

    const opsPageSrc = readFileSync(
      join(currentDir, 'ResourceOperationsPage.svelte'),
      'utf8',
    );
    expect(opsPageSrc).toContain('[.layout-clean-flat_&]:items-stretch');

    for (const rel of [
      join(uiSrcDir, 'tailwind.css'),
      join(uiStylesDir, 'aliases.css'),
      join(uiStylesDir, 'component-tokens.css'),
    ]) {
      const txt = readFileSync(rel, 'utf8');
      expect(txt.trimEnd().split('\n').length).toBeLessThanOrEqual(26);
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
        `${fn} should be <= 26L`,
      ).toBeLessThanOrEqual(26);
      expect(content).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
      expect(content).not.toMatch(/\brgba?\s*\(/iu);
    }

    const inputsCss = readFileSync(
      join(anatomyDir, 'inputs-and-dialogs.css'),
      'utf8',
    );
    expect(inputsCss).not.toContain(
      '.svadmin-textarea-wrapper:has(.svadmin-textarea-clear)',
    );
    expect(inputsCss).not.toContain(
      '.svadmin-textarea-wrapper:has(.svadmin-textarea-word-limit)',
    );

    const activityCss = readFileSync(
      join(anatomyDir, 'activity-and-auth.css'),
      'utf8',
    );
    expect(activityCss).not.toContain('svadmin-sidebar-split-offset');

    const pickersCss = readFileSync(
      join(anatomyDir, 'pickers-and-navigation.css'),
      'utf8',
    );
    expect(pickersCss).not.toContain('svadmin-sidebar-split-offset');

    const shellCss = readFileSync(
      join(anatomyDir, 'shell-and-panels.css'),
      'utf8',
    );
    expect(shellCss).not.toContain('data-svadmin-custom-menu-width="true"');

    const contentCss = readFileSync(
      join(anatomyDir, 'content-and-metrics.css'),
      'utf8',
    );
    expect(contentCss).not.toContain('[data-svadmin-ops-hero]');
    expect(contentCss).not.toContain('[data-svadmin-form-settings]');

    const evCss = readFileSync(
      join(repoRoot, 'packages/surface/evidence/app.css'),
      'utf8',
    );
    expect(evCss.trimEnd().split('\n').length).toBeLessThanOrEqual(5);
  });

  it('validates and renders CloudEventsEnvelopeInput, JsonPatchOperationInput, SystemdUnitHardeningInput and their ProForm wrappers', async () => {
    expect(
      parseCloudEventsEnvelopeSpec(
        'specversion=1.0; id=evt_01J9Z8K4M2; source=urn:svadmin:ledger:orders; type=com.svadmin.ledger.invoice.paid.v1; datacontenttype=application/json',
      ).posture,
    ).toBe('cloudevents-v1-reverse-dns-hardened');
    expect(
      parseCloudEventsEnvelopeSpec(
        'specversion=1.0; id=evt_01J9Z8K4M3; source=/orders/worker; type=ledger.invoice',
      ).posture,
    ).toBe('unversioned-type-or-relative-source-watch');
    expect(
      parseCloudEventsEnvelopeSpec(
        'specversion=0.3; id=evt_legacy_99; source=urn:legacy:bus:orders; type=com.svadmin.*',
      ).posture,
    ).toBe('wildcard-type-or-legacy-v03-risk');
    expect(
      parseCloudEventsEnvelopeSpec(
        'specversion=1.0; id=__proto__; source=/a; type=a.b',
      ).valid,
    ).toBe(false);

    expect(
      inspectJsonPatchOperationSpec(
        '[{"op":"test","path":"/metadata/resourceVersion","value":"42"},{"op":"replace","path":"/spec/replicas","value":4}]',
      ).posture,
    ).toBe('tested-atomic-pointer-hardened');
    expect(
      inspectJsonPatchOperationSpec(
        '[{"op":"replace","path":"/spec/replicas","value":6}]',
      ).posture,
    ).toBe('unguarded-mutation-without-test-watch');
    expect(
      inspectJsonPatchOperationSpec('[{"op":"remove","path":""}]').posture,
    ).toBe('root-wipe-or-wildcard-pointer-risk');
    expect(
      inspectJsonPatchOperationSpec(
        '[{"op":"replace","path":"/__proto__/polluted","value":true}]',
      ).valid,
    ).toBe(false);

    expect(
      inspectSystemdUnitHardeningSpec(
        'User=svadmin; NoNewPrivileges=yes; ProtectSystem=strict; ProtectHome=yes; PrivateTmp=yes; CapabilityBoundingSet=',
      ).posture,
    ).toBe('strict-sandbox-no-new-privs-hardened');
    expect(
      inspectSystemdUnitHardeningSpec(
        'User=svadmin; NoNewPrivileges=yes; ProtectSystem=full',
      ).posture,
    ).toBe('partial-sandbox-missing-protect-watch');
    expect(
      inspectSystemdUnitHardeningSpec(
        'User=root; NoNewPrivileges=no; CapabilityBoundingSet=CAP_SYS_ADMIN',
      ).posture,
    ).toBe('root-or-cap-sys-admin-escape-risk');
    expect(inspectSystemdUnitHardeningSpec('User=__proto__').valid).toBe(false);

    const ceView = render(CloudEventsEnvelopeInput);
    await fireEvent.click(
      screen.getByTestId(
        'svadmin-cloudevents-preset-Legacy v0.3 / Wildcard Type Risk',
      ),
    );
    expect(
      screen.getByTestId('svadmin-cloudevents-posture-badge').textContent,
    ).toContain('WILDCARD / V0.3 RISK');
    ceView.unmount();

    const jpView = render(JsonPatchOperationInput);
    await fireEvent.click(
      screen.getByTestId('svadmin-jsonpatch-preset-Root Document Wipe Risk'),
    );
    expect(
      screen.getByTestId('svadmin-jsonpatch-posture-badge').textContent,
    ).toContain('ROOT WIPE RISK');
    jpView.unmount();

    const sdView = render(SystemdUnitHardeningInput);
    await fireEvent.click(
      screen.getByTestId(
        'svadmin-systemd-preset-Root + CAP_SYS_ADMIN Escape Risk',
      ),
    );
    expect(
      screen.getByTestId('svadmin-systemd-posture-badge').textContent,
    ).toContain('ROOT / CAP_SYS_ADMIN RISK');
    sdView.unmount();

    render(ProFormCloudEventsEnvelope, {
      name: 'cloudEventSpec',
      label: 'CloudEvents Envelope',
    });
    render(ProFormJsonPatchOperation, {
      name: 'jsonPatchOps',
      label: 'RFC 6902 JSON Patch',
    });
    render(ProFormSystemdUnitHardening, {
      name: 'systemdDirectives',
      label: 'Systemd Unit Hardening',
    });
    expect(screen.getByTestId('svadmin-cloudevents-input-field')).toBeTruthy();
    expect(screen.getByTestId('svadmin-jsonpatch-input-field')).toBeTruthy();
    expect(screen.getByTestId('svadmin-systemd-input-field')).toBeTruthy();
  });
});
