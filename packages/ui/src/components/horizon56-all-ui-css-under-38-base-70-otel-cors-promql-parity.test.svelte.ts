import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import {
  CorsOriginPolicyInput,
  OtelTraceparentInput,
  ProFormCorsOriginPolicy,
  ProFormOtelTraceparent,
  ProFormPromqlAlertExpr,
  PromqlAlertExprInput,
  inspectCorsOriginPolicySpec,
  inspectPromqlAlertExprSpec,
  parseOtelTraceparentSpec,
} from '../pro/index.js';
import { sheetRecipe } from '../recipes.js';

const currentDir = dirname(fileURLToPath(import.meta.url));
const uiSrcDir = join(currentDir, '..');
const uiStylesDir = join(uiSrcDir, 'styles');
const anatomyDir = join(uiStylesDir, 'anatomy');
const repoRoot = join(currentDir, '..', '..', '..', '..');

afterEach(() => {
  cleanup();
});

describe('Horizon-56 Lane 1: base.css <= 70L, 100% (10/10) UI Hand-Authored Non-Token/Base CSS <= 38L, 9 Sibling CSS <= 8L & OTel/CORS/PromQL ProForm Parity', () => {
  it('converges base.css <= 70L, all 10/10 @svadmin/ui non-token/base stylesheets <= 38L (0 #hex, 0 rgb()), migrates drawer push-depth, date-picker z-80 & logical RTL rules to Tailwind v4, and slims 9 sibling stylesheets <= 8L', () => {
    const baseCss = readFileSync(join(uiStylesDir, 'base.css'), 'utf8');
    expect(baseCss.trimEnd().split('\n').length).toBeLessThanOrEqual(70);

    const sheetSlots = sheetRecipe();
    expect(sheetSlots.panel).toContain(
      'data-[side=right]:data-[push-depth=1]:-translate-x-45',
    );
    expect(sheetSlots.panel).toContain(
      'data-[side=left]:data-[push-depth=2]:translate-x-90',
    );

    for (const rel of [
      join(uiSrcDir, 'tailwind.css'),
      join(uiStylesDir, 'aliases.css'),
      join(uiStylesDir, 'component-tokens.css'),
    ]) {
      const txt = readFileSync(rel, 'utf8');
      expect(txt.trimEnd().split('\n').length).toBeLessThanOrEqual(38);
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
        `${fn} should be <= 38L`,
      ).toBeLessThanOrEqual(38);
      expect(content).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
      expect(content).not.toMatch(/\brgba?\s*\(/iu);
    }

    const inputsCss = readFileSync(
      join(anatomyDir, 'inputs-and-dialogs.css'),
      'utf8',
    );
    expect(inputsCss).not.toContain('data-push-depth=');

    const pickersCss = readFileSync(
      join(anatomyDir, 'pickers-and-navigation.css'),
      'utf8',
    );
    expect(pickersCss).not.toContain('[data-svadmin-sidebar-flyout]');
    expect(pickersCss).not.toContain('.svadmin-table-resizer');
    expect(pickersCss).not.toContain('.svadmin-date-picker-panel');

    const selectionCss = readFileSync(
      join(anatomyDir, 'selection-and-menus.css'),
      'utf8',
    );
    expect(selectionCss).not.toContain(
      '.svadmin-numeric-input[data-controls-mode="button"] > [data-numeric-step]',
    );

    for (const sibRel of [
      'packages/editor/src/styles/editor.css',
      'packages/ai-elements/src/styles/ai-components.css',
      'packages/ui-enterprise/styles/tailwind.css',
      'packages/surface/src/styles/editor.css',
      'packages/charts/src/layerchart/svadmin-layerchart.css',
      'packages/flow/src/flow.css',
      'packages/ai-elements/src/ai.css',
      'docs/src/styles/custom.css',
      'packages/ui-enterprise/styles/enterprise-components.css',
    ] as const) {
      const txt = readFileSync(join(repoRoot, sibRel), 'utf8');
      expect(
        txt.trimEnd().split('\n').length,
        `${sibRel} <= 8L`,
      ).toBeLessThanOrEqual(8);
      expect(txt).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
    }
  });

  it('validates and renders OtelTraceparentInput, CorsOriginPolicyInput, PromqlAlertExprInput and their ProForm wrappers', async () => {
    expect(
      parseOtelTraceparentSpec(
        '00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01',
      ).posture,
    ).toBe('sampled-valid-v00');
    expect(
      parseOtelTraceparentSpec(
        '00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-00',
      ).posture,
    ).toBe('unsampled-or-future-version-watch');
    expect(
      parseOtelTraceparentSpec(
        'ff-00000000000000000000000000000000-00f067aa0ba902b7-01',
      ).posture,
    ).toBe('zero-id-or-version-ff-risk');
    expect(parseOtelTraceparentSpec('00-__proto__-00').valid).toBe(false);

    expect(
      inspectCorsOriginPolicySpec(
        'https://console.corp.example, https://admin.corp.example; credentials=true',
      ).posture,
    ).toBe('explicit-https-origin-hardened');
    expect(
      inspectCorsOriginPolicySpec(
        'https://console.corp.example, http://localhost:5173; credentials=true',
      ).posture,
    ).toBe('loopback-or-multi-origin-watch');
    expect(
      inspectCorsOriginPolicySpec('*, null; credentials=true').posture,
    ).toBe('wildcard-or-null-origin-risk');
    expect(
      inspectCorsOriginPolicySpec('https://console.example\r\nX-Injected: 1')
        .valid,
    ).toBe(false);

    expect(
      inspectPromqlAlertExprSpec(
        'sum(rate(http_requests_total{job="api-gateway",status=~"5.."}[5m])) > 0.05',
      ).posture,
    ).toBe('bounded-rate-threshold-hardened');
    expect(
      inspectPromqlAlertExprSpec(
        'rate(http_requests_total{job="api-gateway"}[10s])',
      ).posture,
    ).toBe('missing-threshold-or-short-window-watch');
    expect(
      inspectPromqlAlertExprSpec(
        'sum(rate(http_requests_total{pod=~".*"}[5m])) > 10',
      ).posture,
    ).toBe('unbounded-regex-cardinality-risk');
    expect(
      inspectPromqlAlertExprSpec('sum(rate(http_requests_total{__proto__="1"}[5m])')
        .valid,
    ).toBe(false);

    const otelView = render(OtelTraceparentInput);
    await fireEvent.click(
      screen.getByTestId(
        'svadmin-traceparent-preset-All-Zero ID / Version FF Risk',
      ),
    );
    expect(
      screen.getByTestId('svadmin-traceparent-posture-badge').textContent,
    ).toContain('ZERO-ID / VER FF RISK');
    otelView.unmount();

    const corsView = render(CorsOriginPolicyInput);
    await fireEvent.click(
      screen.getByTestId('svadmin-cors-preset-Wildcard + Null Origin Risk'),
    );
    expect(
      screen.getByTestId('svadmin-cors-posture-badge').textContent,
    ).toContain('WILDCARD / NULL RISK');
    corsView.unmount();

    const promView = render(PromqlAlertExprInput);
    await fireEvent.click(
      screen.getByTestId(
        'svadmin-promql-preset-Unbounded Regex Cardinality Risk',
      ),
    );
    expect(
      screen.getByTestId('svadmin-promql-posture-badge').textContent,
    ).toContain('UNBOUNDED CARDINALITY');
    promView.unmount();

    render(ProFormOtelTraceparent, {
      name: 'traceparentHeader',
      label: 'W3C Traceparent',
    });
    render(ProFormCorsOriginPolicy, {
      name: 'corsAllowlist',
      label: 'Gateway CORS Policy',
    });
    render(ProFormPromqlAlertExpr, {
      name: 'sloAlertExpr',
      label: 'PromQL SLO Alert',
    });
    expect(screen.getByTestId('svadmin-traceparent-input-field')).toBeTruthy();
    expect(screen.getByTestId('svadmin-cors-input-field')).toBeTruthy();
    expect(screen.getByTestId('svadmin-promql-input-field')).toBeTruthy();
  });
});
