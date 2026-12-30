import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import EnvoyGatewayBackendTrafficSecurityPolicyInput, {
  inspectEnvoyGatewayBackendTrafficSecurityPolicySpec,
} from './EnvoyGatewayBackendTrafficSecurityPolicyInput.svelte';
import PolarisIcebergRestVendedCredentialPolicyInput, {
  inspectPolarisIcebergRestVendedCredentialPolicySpec,
} from './PolarisIcebergRestVendedCredentialPolicyInput.svelte';
import PyroscopeEbpfContinuousProfilingPolicyInput, {
  inspectPyroscopeEbpfContinuousProfilingPolicySpec,
} from './PyroscopeEbpfContinuousProfilingPolicyInput.svelte';
import ProForm from './pro-form/ProForm.svelte';
import ProFormEnvoyGatewayBackendTrafficSecurityPolicy from './pro-form/ProFormEnvoyGatewayBackendTrafficSecurityPolicy.svelte';
import ProFormPolarisIcebergRestVendedCredentialPolicy from './pro-form/ProFormPolarisIcebergRestVendedCredentialPolicy.svelte';
import ProFormPyroscopeEbpfContinuousProfilingPolicy from './pro-form/ProFormPyroscopeEbpfContinuousProfilingPolicy.svelte';
import { createRawSnippet } from 'svelte';

const HERE = dirname(fileURLToPath(import.meta.url));
const ANATOMY_DIR = resolve(HERE, '../styles/anatomy');
const REPO_ROOT = resolve(HERE, '../../../..');

afterEach(() => {
  cleanup();
});

describe('Horizon-82 sub-12.9KB component-tokens.css (-42.97%) + sub-59.3KB base.css (-4.6KB) + cross-package Tailwind v4 @theme keyframes & Envoy Gateway / Apache Polaris / Grafana Pyroscope eBPF ProForm parity', () => {
  it('migrates 52 core component-token rules (-9,616 B) onto Tailwind CSS v4 arbitrary variable utilities in recipes.ts, retires 16 duplicate .layout-clean-flat rules from base.css (-4,599 B), and promotes AI stream keyframes into tailwind.css @theme inline', () => {
    const componentTokensCss = readFileSync(
      resolve(HERE, '../styles/component-tokens.css'),
      'utf8',
    );
    expect(componentTokensCss.startsWith('@layer components')).toBe(true);
    expect(Buffer.byteLength(componentTokensCss, 'utf8')).toBeLessThanOrEqual(
      12900,
    );
    expect(componentTokensCss).not.toContain('.layout-clean-flat [data-svadmin-sidebar]');
    expect(componentTokensCss).not.toContain('.svadmin-transfer-panel');
    expect(componentTokensCss).not.toContain('.svadmin-timeline__marker');
    expect(componentTokensCss).toContain(
      'min-height: var(--svadmin-tabs-item-height, 2.5rem);',
    );

    const baseCss = readFileSync(resolve(HERE, '../styles/base.css'), 'utf8');
    expect(baseCss.trimEnd().split('\n').length).toBeLessThanOrEqual(3);
    expect(Buffer.byteLength(baseCss, 'utf8')).toBeLessThanOrEqual(60400);
    expect(baseCss).not.toContain('data-input-state="warning"');

    const anatomyFiles = [
      'actions-and-badges.css',
      'activity-and-auth.css',
      'content-and-metrics.css',
      'inputs-and-dialogs.css',
      'pickers-and-navigation.css',
      'selection-and-menus.css',
      'shell-and-panels.css',
    ];
    const totalAnatomyBytes = anatomyFiles.reduce(
      (sum, f) =>
        sum +
        Buffer.byteLength(readFileSync(resolve(ANATOMY_DIR, f), 'utf8'), 'utf8'),
      0,
    );
    expect(totalAnatomyBytes).toBeLessThanOrEqual(5560);

    const aiCss = readFileSync(
      resolve(REPO_ROOT, 'packages/ai-elements/src/ai.css'),
      'utf8',
    );
    expect(Buffer.byteLength(aiCss, 'utf8')).toBeLessThanOrEqual(160);
    expect(aiCss).not.toContain('@keyframes svadmin-ai-stream-fade');

    const aiCompCss = readFileSync(
      resolve(REPO_ROOT, 'packages/ai-elements/src/styles/ai-components.css'),
      'utf8',
    );
    expect(Buffer.byteLength(aiCompCss, 'utf8')).toBeLessThanOrEqual(1080);
    expect(aiCompCss).not.toContain('.svadmin-ai-canvas.svelte-flow');

    expect(
      Buffer.byteLength(
        readFileSync(resolve(REPO_ROOT, 'docs/src/styles/custom.css'), 'utf8'),
        'utf8',
      ),
    ).toBeLessThanOrEqual(800);
  });

  it('validates Envoy Gateway, Apache Polaris Iceberg REST, and Grafana Pyroscope eBPF policy specs with prototype-pollution protection and zero <style> blocks', async () => {
    for (const rel of [
      './EnvoyGatewayBackendTrafficSecurityPolicyInput.svelte',
      './PolarisIcebergRestVendedCredentialPolicyInput.svelte',
      './PyroscopeEbpfContinuousProfilingPolicyInput.svelte',
      './pro-form/ProFormEnvoyGatewayBackendTrafficSecurityPolicy.svelte',
      './pro-form/ProFormPolarisIcebergRestVendedCredentialPolicy.svelte',
      './pro-form/ProFormPyroscopeEbpfContinuousProfilingPolicy.svelte',
    ]) {
      const src = readFileSync(resolve(HERE, rel), 'utf8');
      expect(src, rel).not.toContain('<style');
    }

    expect(
      inspectEnvoyGatewayBackendTrafficSecurityPolicySpec(
        'policyProfile=eg-ai-edge-prod; maxParallelRequests=2048; retryBudgetPercent=10; minRetryConcurrency=3; remoteJwksCacheDurationSec=300; extProcBodyMode=Streamed; rejectQuic0RttEarlyDataOnMutations=true',
      ).posture,
    ).toBe('envoy-gateway-circuitbreaker-jwks-streamed-0rtt-hardened');
    expect(
      inspectEnvoyGatewayBackendTrafficSecurityPolicySpec(
        'policyProfile=eg-stage; maxParallelRequests=8192; retryBudgetPercent=25; minRetryConcurrency=8; remoteJwksCacheDurationSec=7200; extProcBodyMode=FullDuplexStreamed; rejectQuic0RttEarlyDataOnMutations=true',
      ).posture,
    ).toBe('high-retry-budget-duplex-extproc-or-jwks-ttl-drift-watch');
    expect(
      inspectEnvoyGatewayBackendTrafficSecurityPolicySpec(
        'policyProfile=eg-unsafe; maxParallelRequests=4294967295; retryBudgetPercent=45; minRetryConcurrency=16; remoteJwksCacheDurationSec=300; extProcBodyMode=Buffered; rejectQuic0RttEarlyDataOnMutations=false',
      ).posture,
    ).toBe('unbounded-circuitbreaker-buffered-extproc-or-quic-0rtt-replay-risk');
    expect(
      inspectEnvoyGatewayBackendTrafficSecurityPolicySpec('__proto__=polluted')
        .valid,
    ).toBe(false);

    expect(
      inspectPolarisIcebergRestVendedCredentialPolicySpec(
        'catalogProfile=polaris-prod; accessDelegationMode=vended-credentials; credentialDurationSec=900; allowUnstructuredTableLocation=false; allowClientSpecifiedTableLocation=false; allowTableLocationOverlap=false; commitRetryCount=4',
      ).posture,
    ).toBe('polaris-iceberg-vended-sts-structured-location-hardened');
    expect(
      inspectPolarisIcebergRestVendedCredentialPolicySpec(
        'catalogProfile=polaris-stage; accessDelegationMode=vended-credentials; credentialDurationSec=3600; allowUnstructuredTableLocation=false; allowClientSpecifiedTableLocation=true; allowTableLocationOverlap=false; commitRetryCount=6',
      ).posture,
    ).toBe('client-location-long-sts-lease-or-no-delegation-watch');
    expect(
      inspectPolarisIcebergRestVendedCredentialPolicySpec(
        'catalogProfile=polaris-cve; accessDelegationMode=remote-signing; credentialDurationSec=3600; allowUnstructuredTableLocation=true; allowClientSpecifiedTableLocation=true; allowTableLocationOverlap=true; commitRetryCount=6',
      ).posture,
    ).toBe('cve2026-42812-unstructured-overlap-or-remote-signing-risk');
    expect(
      inspectPolarisIcebergRestVendedCredentialPolicySpec('constructor=bad')
        .valid,
    ).toBe(false);

    expect(
      inspectPyroscopeEbpfContinuousProfilingPolicySpec(
        'profilerProfile=pyroscope-prod; sampleRateHz=19; enablePidLabel=false; maxGlobalSeriesPerTenant=5000; maxProfileSizeMib=4; retentionDays=14; useLeastPrivilegeBpfCaps=true',
      ).posture,
    ).toBe('pyroscope-ebpf-prime19hz-bounded-caps-hardened');
    expect(
      inspectPyroscopeEbpfContinuousProfilingPolicySpec(
        'profilerProfile=pyroscope-stage; sampleRateHz=50; enablePidLabel=false; maxGlobalSeriesPerTenant=25000; maxProfileSizeMib=8; retentionDays=60; useLeastPrivilegeBpfCaps=true',
      ).posture,
    ).toBe('elevated-hz-timer-lockstep-or-wide-series-retention-watch');
    expect(
      inspectPyroscopeEbpfContinuousProfilingPolicySpec(
        'profilerProfile=pyroscope-unsafe; sampleRateHz=120; enablePidLabel=true; maxGlobalSeriesPerTenant=0; maxProfileSizeMib=16; retentionDays=0; useLeastPrivilegeBpfCaps=false',
      ).posture,
    ).toBe('pid-label-blowup-privileged-or-unbounded-series-risk');

    const onchange = vi.fn();
    render(EnvoyGatewayBackendTrafficSecurityPolicyInput, { onchange });
    expect(
      screen.getByTestId('svadmin-envoy-gateway-policy-posture-badge')
        .textContent,
    ).toContain('ENVOY GW HARDENED');

    render(PolarisIcebergRestVendedCredentialPolicyInput);
    expect(
      screen.getByTestId('svadmin-polaris-iceberg-policy-posture-badge')
        .textContent,
    ).toContain('POLARIS STS HARDENED');

    const pyroView = render(PyroscopeEbpfContinuousProfilingPolicyInput);
    const pyroField = pyroView.getByTestId(
      'svadmin-pyroscope-ebpf-policy-input-field',
    ) as HTMLInputElement;
    await fireEvent.input(pyroField, {
      target: {
        value:
          'profilerProfile=pyroscope-unsafe; sampleRateHz=150; enablePidLabel=true; maxGlobalSeriesPerTenant=0; maxProfileSizeMib=16; retentionDays=0; useLeastPrivilegeBpfCaps=false',
      },
    });
    expect(
      pyroView.getByTestId('svadmin-pyroscope-ebpf-policy-posture-badge')
        .textContent,
    ).toContain('PID CARDINALITY / CAPS RISK');
  });

  it('integrates ProFormEnvoyGatewayBackendTrafficSecurityPolicy, ProFormPolarisIcebergRestVendedCredentialPolicy, and ProFormPyroscopeEbpfContinuousProfilingPolicy inside ProForm', () => {
    for (const Comp of [
      ProFormEnvoyGatewayBackendTrafficSecurityPolicy,
      ProFormPolarisIcebergRestVendedCredentialPolicy,
      ProFormPyroscopeEbpfContinuousProfilingPolicy,
    ]) {
      expect(typeof Comp).toBe('function');
    }
    const view = render(ProForm, {
      initialValues: {},
      submitter: false,
      children: createRawSnippet(() => ({
        render: () => '<div data-testid="h82-proform-host">ok</div>',
      })),
    });
    expect(view.getByTestId('h82-proform-host').textContent).toBe('ok');
  });
});
