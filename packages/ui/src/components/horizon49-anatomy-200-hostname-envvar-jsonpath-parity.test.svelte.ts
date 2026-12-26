import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import {
  EnvVarNameInput,
  HostnameInput,
  JsonPathInput,
  ProFormEnvVarName,
  ProFormHostname,
  ProFormJsonPath,
  validateEnvVarNameSpec,
  validateHostnameSpec,
  validateJsonPathSpec,
} from '../pro/index.js';

const currentDir = dirname(fileURLToPath(import.meta.url));
const uiStylesDir = join(currentDir, '..', 'styles');
const anatomyDir = join(uiStylesDir, 'anatomy');
const repoRoot = join(currentDir, '..', '..', '..', '..');

afterEach(() => {
  cleanup();
});

describe('Horizon-49 Lane 1: 8/8 UI Core CSS <= 250L, Editor/Flow/LayerChart Convergence & Hostname/EnvVar/JsonPath ProForm Parity', () => {
  it('converges all 8/8 @svadmin/ui core stylesheets to <= 250L (0 #hex, 0 rgb()) and shrinks editor.css, flow.css & svadmin-layerchart.css', () => {
    const ctCss = readFileSync(join(uiStylesDir, 'component-tokens.css'), 'utf8');
    expect(ctCss.split('\n').length).toBeLessThanOrEqual(250);
    expect(ctCss).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
    expect(ctCss).not.toMatch(/\brgba?\s*\(/iu);

    const anatomyFiles = readdirSync(anatomyDir).filter((f) => f.endsWith('.css'));
    expect(anatomyFiles.length).toBe(7);
    for (const fn of anatomyFiles) {
      const content = readFileSync(join(anatomyDir, fn), 'utf8');
      expect(content.split('\n').length, `${fn} should be <= 250L`).toBeLessThanOrEqual(250);
      expect(content).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
      expect(content).not.toMatch(/\brgba?\s*\(/iu);
    }

    const editorCss = readFileSync(join(repoRoot, 'packages/editor/src/styles/editor.css'), 'utf8');
    expect(editorCss.split('\n').length).toBeLessThanOrEqual(105);
    expect(editorCss).not.toContain('--editor-primary: var(--primary);');
    expect(editorCss).not.toContain('--editor-border: var(--border);');

    const flowCss = readFileSync(join(repoRoot, 'packages/flow/src/flow.css'), 'utf8');
    expect(flowCss.split('\n').length).toBeLessThanOrEqual(45);

    const lcCss = readFileSync(
      join(repoRoot, 'packages/charts/src/layerchart/svadmin-layerchart.css'),
      'utf8',
    );
    expect(lcCss.split('\n').length).toBeLessThanOrEqual(45);
  });

  it('validates and renders HostnameInput, EnvVarNameInput, JsonPathInput and their ProForm wrappers', async () => {
    expect(validateHostnameSpec('API.Example.com.').normalizedHostname).toBe('api.example.com');
    expect(validateHostnameSpec('*.apps.example.com').posture).toBe('wildcard-scope');
    expect(validateHostnameSpec('login.xn--fiqs8s.example.net').posture).toBe('punycode-idn');
    expect(validateHostnameSpec('192.168.1.10').valid).toBe(false);

    expect(validateEnvVarNameSpec('SVADMIN_LOG_LEVEL').posture).toBe('standard-config');
    expect(validateEnvVarNameSpec('WEBHOOK_SIGNING_SECRET').posture).toBe('secret-credential');
    expect(validateEnvVarNameSpec('LD_PRELOAD').posture).toBe('runtime-override-risk');
    expect(validateEnvVarNameSpec('123_BAD').valid).toBe(false);

    expect(validateJsonPathSpec('$.data.order.id').posture).toBe('deterministic-path');
    expect(validateJsonPathSpec('$.items[*].sku').posture).toBe('wildcard-fanout');
    expect(validateJsonPathSpec('$..credentials').posture).toBe('recursive-scan-risk');
    expect(validateJsonPathSpec('$.__proto__.polluted').valid).toBe(false);

    const hostView = render(HostnameInput, { value: 'api.gateway.example.com' });
    expect(screen.getByTestId('svadmin-hostname-posture-badge').textContent).toContain('RFC 1123 FQDN');
    await fireEvent.click(screen.getByTestId('svadmin-hostname-preset-Wildcard Ingress'));
    expect(screen.getByTestId('svadmin-hostname-posture-badge').textContent).toContain('WILDCARD DNS');
    hostView.unmount();

    const envView = render(EnvVarNameInput, { value: 'SVADMIN_LOG_LEVEL' });
    await fireEvent.click(screen.getByTestId('svadmin-envvar-preset-Linker Override Risk'));
    expect(screen.getByTestId('svadmin-envvar-posture-badge').textContent).toContain(
      'RUNTIME OVERRIDE RISK',
    );
    envView.unmount();

    const jpView = render(JsonPathInput, { value: '$.data.order.id' });
    await fireEvent.click(screen.getByTestId('svadmin-jsonpath-preset-Recursive Scan'));
    expect(screen.getByTestId('svadmin-jsonpath-posture-badge').textContent).toContain(
      'RECURSIVE SCAN',
    );
    jpView.unmount();

    render(ProFormHostname, { name: 'ingressHost', label: 'Ingress Host' });
    render(ProFormEnvVarName, { name: 'envKey', label: 'Env Variable' });
    render(ProFormJsonPath, { name: 'payloadPath', label: 'Payload JSONPath' });
    expect(screen.getByTestId('svadmin-hostname-input-field')).toBeTruthy();
    expect(screen.getByTestId('svadmin-envvar-input-field')).toBeTruthy();
    expect(screen.getByTestId('svadmin-jsonpath-input-field')).toBeTruthy();
  });
});
