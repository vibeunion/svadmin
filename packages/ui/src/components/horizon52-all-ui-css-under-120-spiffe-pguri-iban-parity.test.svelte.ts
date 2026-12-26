import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import {
  IbanAccountInput,
  PgConnectionUriInput,
  ProFormIbanAccount,
  ProFormPgConnectionUri,
  ProFormSpiffeId,
  SpiffeIdInput,
  inspectPgConnectionUriSpec,
  parseSpiffeIdSpec,
  validateIbanAccountSpec,
} from '../pro/index.js';

const currentDir = dirname(fileURLToPath(import.meta.url));
const uiStylesDir = join(currentDir, '..', 'styles');
const anatomyDir = join(uiStylesDir, 'anatomy');
const repoRoot = join(currentDir, '..', '..', '..', '..');

afterEach(() => {
  cleanup();
});

describe('Horizon-52 Lane 1: 100% (8/8) UI Core CSS <= 120L, Sibling Stylesheet Deduplication & SPIFFE/PgURI/IBAN ProForm Parity', () => {
  it('converges all 8/8 @svadmin/ui core stylesheets strictly <= 120L (0 #hex, 0 rgb()) and slims ui-enterprise, charts, flow & ai-elements stylesheets', () => {
    const ctCss = readFileSync(join(uiStylesDir, 'component-tokens.css'), 'utf8');
    expect(ctCss.trimEnd().split('\n').length).toBeLessThanOrEqual(120);
    expect(ctCss).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
    expect(ctCss).not.toMatch(/\brgba?\s*\(/iu);

    const anatomyFiles = readdirSync(anatomyDir).filter((f) => f.endsWith('.css'));
    expect(anatomyFiles.length).toBe(7);
    for (const fn of anatomyFiles) {
      const content = readFileSync(join(anatomyDir, fn), 'utf8');
      expect(
        content.trimEnd().split('\n').length,
        `${fn} should be <= 120L`,
      ).toBeLessThanOrEqual(120);
      expect(content).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
      expect(content).not.toMatch(/\brgba?\s*\(/iu);
    }

    const entSrcTw = readFileSync(
      join(repoRoot, 'packages/ui-enterprise/src/tailwind.css'),
      'utf8',
    );
    expect(entSrcTw.trimEnd().split('\n').length).toBeLessThanOrEqual(16);
    expect(entSrcTw).not.toContain('@theme inline');

    const entStylesTw = readFileSync(
      join(repoRoot, 'packages/ui-enterprise/styles/tailwind.css'),
      'utf8',
    );
    expect(entStylesTw.trimEnd().split('\n').length).toBeLessThanOrEqual(26);

    const layerchartCss = readFileSync(
      join(repoRoot, 'packages/charts/src/layerchart/svadmin-layerchart.css'),
      'utf8',
    );
    expect(layerchartCss.trimEnd().split('\n').length).toBeLessThanOrEqual(24);

    const flowCss = readFileSync(
      join(repoRoot, 'packages/flow/src/flow.css'),
      'utf8',
    );
    expect(flowCss.trimEnd().split('\n').length).toBeLessThanOrEqual(24);

    const aiCompCss = readFileSync(
      join(repoRoot, 'packages/ai-elements/src/styles/ai-components.css'),
      'utf8',
    );
    expect(aiCompCss.trimEnd().split('\n').length).toBeLessThanOrEqual(28);
  });

  it('validates and renders SpiffeIdInput, PgConnectionUriInput, IbanAccountInput and their ProForm wrappers', async () => {
    expect(
      parseSpiffeIdSpec('spiffe://prod.mesh.internal/ns/payments/sa/ledger-api')
        .posture,
    ).toBe('scoped-workload-svid');
    expect(
      parseSpiffeIdSpec('spiffe://staging.mesh.internal/ns/default/sa/runner')
        .posture,
    ).toBe('wildcard-namespace-watch');
    expect(parseSpiffeIdSpec('spiffe://corp.mesh.internal').posture).toBe(
      'root-domain-unscoped',
    );
    expect(
      parseSpiffeIdSpec('spiffe://prod.internal/ns/__proto__/sa/app').valid,
    ).toBe(false);

    const pgGood = inspectPgConnectionUriSpec(
      'postgresql://ledger_ro@pgbouncer-rw.db.internal:6432/ledger_prod?sslmode=verify-full&pgbouncer=true',
    );
    expect(pgGood.posture).toBe('tls-verified-secretless');
    expect(pgGood.pooledHint).toBe(true);

    const pgRisk = inspectPgConnectionUriSpec(
      'postgres://admin:Secret123@10.0.14.20:5432/legacy_db?sslmode=disable',
    );
    expect(pgRisk.posture).toBe('plaintext-or-inline-secret-risk');
    expect(pgRisk.maskedUri).toContain('admin:***@');
    expect(pgRisk.maskedUri).not.toContain('Secret123');

    expect(
      validateIbanAccountSpec('DE89 3704 0044 0532 0130 00').posture,
    ).toBe('mod97-verified');
    expect(
      validateIbanAccountSpec('GB29 NWBK 6016 1331 9268 19').posture,
    ).toBe('mod97-verified');
    expect(
      validateIbanAccountSpec('DE00 3704 0044 0532 0130 00').posture,
    ).toBe('checksum-failed');
    expect(validateIbanAccountSpec('DE89 3704 0044 0532').posture).toBe(
      'country-length-mismatch',
    );

    const spiffeView = render(SpiffeIdInput);
    await fireEvent.click(
      screen.getByTestId('svadmin-spiffe-preset-Unscoped Trust Root'),
    );
    expect(
      screen.getByTestId('svadmin-spiffe-posture-badge').textContent,
    ).toContain('UNSCOPED ROOT');
    spiffeView.unmount();

    const pgView = render(PgConnectionUriInput);
    await fireEvent.click(
      screen.getByTestId('svadmin-pguri-preset-Inline Secret Disable-TLS Risk'),
    );
    expect(
      screen.getByTestId('svadmin-pguri-posture-badge').textContent,
    ).toContain('SECRET / TLS RISK');
    pgView.unmount();

    const ibanView = render(IbanAccountInput);
    await fireEvent.click(
      screen.getByTestId('svadmin-iban-preset-Corrupted Checksum'),
    );
    expect(
      screen.getByTestId('svadmin-iban-posture-badge').textContent,
    ).toContain('CHECKSUM FAILED');
    ibanView.unmount();

    render(ProFormSpiffeId, { name: 'workloadSvid', label: 'Workload SVID' });
    render(ProFormPgConnectionUri, { name: 'pgDsn', label: 'Postgres DSN' });
    render(ProFormIbanAccount, { name: 'payoutIban', label: 'Payout IBAN' });
    expect(screen.getByTestId('svadmin-spiffe-input-field')).toBeTruthy();
    expect(screen.getByTestId('svadmin-pguri-input-field')).toBeTruthy();
    expect(screen.getByTestId('svadmin-iban-input-field')).toBeTruthy();
  });
});
