import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import {
  DEFAULT_JWT_SAMPLE_PRESETS,
  JwtClaimsInspectorInput,
  LogFilterQueryInput,
  MacAddressInput,
  ProFormJwtClaims,
  ProFormLogFilterQuery,
  ProFormMacAddress,
  inspectJwtStructureSpec,
  parseLogFilterQuerySpec,
  parseMacAddressSpec,
} from '../pro/index.js';

const currentDir = dirname(fileURLToPath(import.meta.url));
const uiStylesDir = join(currentDir, '..', 'styles');
const anatomyDir = join(uiStylesDir, 'anatomy');
const repoRoot = join(currentDir, '..', '..', '..', '..');

afterEach(() => {
  cleanup();
});

describe('Horizon-50 Milestone Lane 1: 100% (8/8) UI Core CSS <= 200L, Preview/AI/Docs Convergence & Mac/JWT/LogQuery ProForm Parity', () => {
  it('converges all 8/8 @svadmin/ui core stylesheets strictly <= 200L (0 #hex, 0 rgb()) and shrinks preview.css, ai-components.css, ai.css & docs/custom.css', () => {
    const ctCss = readFileSync(join(uiStylesDir, 'component-tokens.css'), 'utf8');
    expect(ctCss.split('\n').length).toBeLessThanOrEqual(200);
    expect(ctCss).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
    expect(ctCss).not.toMatch(/\brgba?\s*\(/iu);

    const anatomyFiles = readdirSync(anatomyDir).filter((f) => f.endsWith('.css'));
    expect(anatomyFiles.length).toBe(7);
    for (const fn of anatomyFiles) {
      const content = readFileSync(join(anatomyDir, fn), 'utf8');
      expect(content.split('\n').length, `${fn} should be <= 200L`).toBeLessThanOrEqual(200);
      expect(content).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
      expect(content).not.toMatch(/\brgba?\s*\(/iu);
    }

    const previewCss = readFileSync(join(repoRoot, 'design/admin-ui/preview/preview.css'), 'utf8');
    expect(previewCss.split('\n').length).toBeLessThanOrEqual(20);
    expect(previewCss).toMatch(/background:\s*var\(--background\)/u);

    const aiCompCss = readFileSync(
      join(repoRoot, 'packages/ai-elements/src/styles/ai-components.css'),
      'utf8',
    );
    expect(aiCompCss.split('\n').length).toBeLessThanOrEqual(45);

    const aiCss = readFileSync(join(repoRoot, 'packages/ai-elements/src/ai.css'), 'utf8');
    expect(aiCss.split('\n').length).toBeLessThanOrEqual(25);

    const docsCss = readFileSync(join(repoRoot, 'docs/src/styles/custom.css'), 'utf8');
    expect(docsCss.split('\n').length).toBeLessThanOrEqual(22);
  });

  it('validates and renders MacAddressInput, JwtClaimsInspectorInput, LogFilterQueryInput and their ProForm wrappers', async () => {
    expect(parseMacAddressSpec('001a.2b3c.4d5e').normalizedMac).toBe('00:1A:2B:3C:4D:5E');
    expect(parseMacAddressSpec('52:54:00:AB:CD:EF').posture).toBe('unicast-local-admin');
    expect(parseMacAddressSpec('01:00:5E:10:20:30').posture).toBe('multicast-group');
    expect(parseMacAddressSpec('FF:FF:FF:FF:FF:FF').posture).toBe('broadcast-all');
    expect(parseMacAddressSpec('ZZ:11:22:33:44:55').valid).toBe(false);

    expect(inspectJwtStructureSpec(DEFAULT_JWT_SAMPLE_PRESETS[0]?.token ?? '').posture).toBe(
      'asymmetric-strong',
    );
    expect(inspectJwtStructureSpec(DEFAULT_JWT_SAMPLE_PRESETS[1]?.token ?? '').posture).toBe(
      'symmetric-hmac',
    );
    expect(inspectJwtStructureSpec(DEFAULT_JWT_SAMPLE_PRESETS[2]?.token ?? '').posture).toBe(
      'alg-none-critical',
    );
    expect(inspectJwtStructureSpec('not-a-jwt').valid).toBe(false);

    expect(
      parseLogFilterQuerySpec('service="api-gateway" status>=500').posture,
    ).toBe('indexed-selective');
    expect(
      parseLogFilterQuerySpec('env="prod" route=~"^/v2/.*"').posture,
    ).toBe('regex-bounded');
    expect(parseLogFilterQuerySpec('message=~".*timeout.*"').posture).toBe(
      'unbounded-scan-risk',
    );
    expect(parseLogFilterQuerySpec('__proto__="bad"').valid).toBe(false);

    const macView = render(MacAddressInput, { value: '00:1A:2B:3C:4D:5E' });
    await fireEvent.click(screen.getByTestId('svadmin-mac-preset-L2 Broadcast'));
    expect(screen.getByTestId('svadmin-mac-posture-badge').textContent).toContain('L2 BROADCAST');
    macView.unmount();

    const jwtView = render(JwtClaimsInspectorInput);
    await fireEvent.click(screen.getByTestId('svadmin-jwt-preset-Alg None Attack'));
    expect(screen.getByTestId('svadmin-jwt-posture-badge').textContent).toContain('ALG NONE');
    jwtView.unmount();

    const logView = render(LogFilterQueryInput);
    await fireEvent.click(screen.getByTestId('svadmin-logquery-preset-Unbounded Full Scan'));
    expect(screen.getByTestId('svadmin-logquery-posture-badge').textContent).toContain(
      'FULL-SCAN WILDCARD',
    );
    logView.unmount();

    render(ProFormMacAddress, { name: 'nicMac', label: 'NIC MAC' });
    render(ProFormJwtClaims, { name: 'assertionJwt', label: 'JWT Assertion' });
    render(ProFormLogFilterQuery, { name: 'logQuery', label: 'Log Filter' });
    expect(screen.getByTestId('svadmin-mac-input-field')).toBeTruthy();
    expect(screen.getByTestId('svadmin-jwt-input-field')).toBeTruthy();
    expect(screen.getByTestId('svadmin-logquery-input-field')).toBeTruthy();
  });
});
