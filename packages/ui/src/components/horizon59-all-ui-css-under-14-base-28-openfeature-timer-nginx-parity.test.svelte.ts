import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import {
  NginxUpstreamKeepaliveInput,
  OpenFeatureTargetingRuleInput,
  ProFormNginxUpstreamKeepalive,
  ProFormOpenFeatureTargetingRule,
  ProFormSystemdTimerCalendar,
  SystemdTimerCalendarInput,
  inspectNginxUpstreamKeepaliveSpec,
  inspectOpenFeatureTargetingRuleSpec,
  parseSystemdTimerCalendarSpec,
} from '../pro/index.js';

const currentDir = dirname(fileURLToPath(import.meta.url));
const uiSrcDir = join(currentDir, '..');
const uiStylesDir = join(uiSrcDir, 'styles');
const anatomyDir = join(uiStylesDir, 'anatomy');
const repoRoot = join(currentDir, '..', '..', '..', '..');

afterEach(() => {
  cleanup();
});

describe('Horizon-59 Lane 1: base.css <= 28L, 100% (10/10) UI Non-Token/Base CSS <= 14L (9/9 styles/*.css <= 13L), 13 Sibling CSS <= 5L & OpenFeature/SystemdTimer/Nginx ProForm Parity', () => {
  it('converges base.css <= 28L, all 10/10 @svadmin/ui non-token/base stylesheets <= 14L, all 13 sibling stylesheets <= 5L, and migrates datatable & component-token rules to Tailwind v4', () => {
    const baseCss = readFileSync(join(uiStylesDir, 'base.css'), 'utf8');
    expect(baseCss.trimEnd().split('\n').length).toBeLessThanOrEqual(28);

    const netTableSrc = readFileSync(
      join(currentDir, 'content', 'NetworkTable.svelte'),
      'utf8',
    );
    expect(netTableSrc).toContain('lg:[.layout-clean-flat_&]:min-w-[760px]');

    const secTableSrc = readFileSync(
      join(currentDir, 'content', 'SecurityEventTable.svelte'),
      'utf8',
    );
    expect(secTableSrc).toContain('[.layout-clean-flat_&]:table-fixed');

    expect(
      readFileSync(join(currentDir, 'CascaderPanel.svelte'), 'utf8'),
    ).toContain('--svadmin-cascader-option-hover-bg');
    expect(
      readFileSync(join(currentDir, 'Transfer.svelte'), 'utf8'),
    ).toContain('--svadmin-transfer-item-selected-bg');
    expect(
      readFileSync(join(currentDir, 'SplitterPanel.svelte'), 'utf8'),
    ).toContain('--svadmin-splitter-bar-hover-bg');
    expect(
      readFileSync(join(currentDir, 'Statistic.svelte'), 'utf8'),
    ).toContain('--svadmin-statistic-title-font-size');
    expect(readFileSync(join(currentDir, 'Tour.svelte'), 'utf8')).toContain(
      '--svadmin-tour-mask-color',
    );

    const twTxt = readFileSync(join(uiSrcDir, 'tailwind.css'), 'utf8');
    expect(twTxt.trimEnd().split('\n').length).toBeLessThanOrEqual(14);
    expect(twTxt).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
    expect(twTxt).not.toMatch(/\brgba?\s*\(/iu);

    for (const rel of [
      join(uiStylesDir, 'aliases.css'),
      join(uiStylesDir, 'component-tokens.css'),
    ]) {
      const txt = readFileSync(rel, 'utf8');
      expect(txt.trimEnd().split('\n').length).toBeLessThanOrEqual(13);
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
        `${fn} should be <= 13L`,
      ).toBeLessThanOrEqual(13);
      expect(content).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
      expect(content).not.toMatch(/\brgba?\s*\(/iu);
    }

    const contentCss = readFileSync(
      join(anatomyDir, 'content-and-metrics.css'),
      'utf8',
    );
    expect(contentCss).not.toContain('[data-svadmin-datatable]');
    expect(contentCss).not.toContain('[data-svadmin-chart-container]');

    const ctCss = readFileSync(
      join(uiStylesDir, 'component-tokens.css'),
      'utf8',
    );
    expect(ctCss.trimEnd().split('\n').length).toBeLessThanOrEqual(8);

    for (const sib of [
      'packages/ui-enterprise/styles/tailwind.css',
      'packages/ui-enterprise/styles/enterprise-components.css',
      'packages/surface/src/styles/editor.css',
      'packages/surface/src/styles/layered.css',
      'packages/surface/src/styles.css',
      'packages/editor/src/styles/editor.css',
      'packages/charts/src/layerchart/svadmin-layerchart.css',
      'packages/ai-elements/src/ai.css',
      'packages/ai-elements/src/styles/ai-components.css',
      'packages/flow/src/flow.css',
      'docs/src/styles/custom.css',
      'design/admin-ui/preview/motion.css',
      'design/admin-ui/preview/preview.css',
    ]) {
      const lines = readFileSync(join(repoRoot, sib), 'utf8')
        .trimEnd()
        .split('\n').length;
      expect(lines, `${sib} should be <= 5L`).toBeLessThanOrEqual(5);
    }
  });

  it('validates and renders OpenFeatureTargetingRuleInput, SystemdTimerCalendarInput, NginxUpstreamKeepaliveInput and their ProForm wrappers', async () => {
    expect(
      inspectOpenFeatureTargetingRuleSpec(
        'flag=checkout.v3-settlement; contextKey=targetingKey; defaultVariant=control; weights=control:85,treatment:15',
      ).posture,
    ).toBe('fractional-bucketed-canary-hardened');
    expect(
      inspectOpenFeatureTargetingRuleSpec(
        'flag=search.hybrid-rerank; contextKey=tenantId; defaultVariant=control; weights=control:10,treatment:90',
      ).posture,
    ).toBe('unbucketed-or-skewed-split-watch');
    expect(
      inspectOpenFeatureTargetingRuleSpec(
        'flag=billing.instant-payout; contextKey=none; defaultVariant=treatment; weights=treatment:100',
      ).posture,
    ).toBe('full-blast-no-context-or-weight-mismatch-risk');
    expect(
      inspectOpenFeatureTargetingRuleSpec(
        'flag=__proto__; contextKey=targetingKey; defaultVariant=on; weights=on:90',
      ).valid,
    ).toBe(false);

    expect(
      parseSystemdTimerCalendarSpec(
        'OnCalendar=*-*-* 02:15:00; RandomizedDelaySec=120s; AccuracySec=30s; Persistent=true',
      ).posture,
    ).toBe('jittered-persistent-calendar-hardened');
    expect(
      parseSystemdTimerCalendarSpec(
        'OnCalendar=hourly; RandomizedDelaySec=0s; AccuracySec=60s; Persistent=false',
      ).posture,
    ).toBe('zero-jitter-or-nonpersistent-watch');
    expect(
      parseSystemdTimerCalendarSpec(
        'OnCalendar=*-*-* *:*:00/5; RandomizedDelaySec=0s; AccuracySec=1ms; Persistent=false',
      ).posture,
    ).toBe('subminute-storm-or-tight-accuracy-risk');
    expect(parseSystemdTimerCalendarSpec('OnCalendar=__proto__').valid).toBe(
      false,
    );

    expect(
      inspectNginxUpstreamKeepaliveSpec(
        'upstream=ledger_api_backend; keepalive=64; keepalive_requests=1000; keepalive_timeout=60s; max_fails=3; proxy_http_version=1.1',
      ).posture,
    ).toBe('http11-pooled-passive-health-hardened');
    expect(
      inspectNginxUpstreamKeepaliveSpec(
        'upstream=search_rerank_backend; keepalive=4; keepalive_requests=80; keepalive_timeout=15s; max_fails=2; proxy_http_version=1.1',
      ).posture,
    ).toBe('low-pool-or-short-reuse-watch');
    expect(
      inspectNginxUpstreamKeepaliveSpec(
        'upstream=legacy_settlement_backend; keepalive=0; keepalive_requests=100; keepalive_timeout=5s; max_fails=0; proxy_http_version=1.0',
      ).posture,
    ).toBe('http10-or-zero-keepalive-port-exhaustion-risk');
    expect(inspectNginxUpstreamKeepaliveSpec('upstream=__proto__').valid).toBe(
      false,
    );

    const ofView = render(OpenFeatureTargetingRuleInput);
    await fireEvent.click(
      screen.getByTestId(
        'svadmin-openfeature-preset-Unbucketed 100% Blast Radius Risk',
      ),
    );
    expect(
      screen.getByTestId('svadmin-openfeature-posture-badge').textContent,
    ).toContain('UNBUCKETED 100% RISK');
    ofView.unmount();

    const stView = render(SystemdTimerCalendarInput);
    await fireEvent.click(
      screen.getByTestId(
        'svadmin-systemdtimer-preset-Sub-Minute Storm + 1ms Accuracy Risk',
      ),
    );
    expect(
      screen.getByTestId('svadmin-systemdtimer-posture-badge').textContent,
    ).toContain('SUB-MINUTE STORM RISK');
    stView.unmount();

    const ngView = render(NginxUpstreamKeepaliveInput);
    await fireEvent.click(
      screen.getByTestId(
        'svadmin-nginx-preset-HTTP/1.0 Ephemeral Port Exhaustion Risk',
      ),
    );
    expect(
      screen.getByTestId('svadmin-nginx-posture-badge').textContent,
    ).toContain('PORT EXHAUSTION RISK');
    ngView.unmount();

    render(ProFormOpenFeatureTargetingRule, {
      name: 'openFeatureRule',
      label: 'OpenFeature Targeting Rule',
    });
    render(ProFormSystemdTimerCalendar, {
      name: 'systemdTimer',
      label: 'Systemd Timer Schedule',
    });
    render(ProFormNginxUpstreamKeepalive, {
      name: 'nginxUpstream',
      label: 'NGINX Upstream Keepalive',
    });
    expect(screen.getByTestId('svadmin-openfeature-input-field')).toBeTruthy();
    expect(screen.getByTestId('svadmin-systemdtimer-input-field')).toBeTruthy();
    expect(screen.getByTestId('svadmin-nginx-input-field')).toBeTruthy();
  });
});
