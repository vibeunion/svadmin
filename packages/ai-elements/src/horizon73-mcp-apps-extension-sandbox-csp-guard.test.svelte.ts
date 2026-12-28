import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  computeAiMcpAppsExtensionSandboxCspGuardSummary,
  isUnsafeMcpAppsSandboxOrCspView,
  type AiMcpAppsViewAuditItem,
} from './components/AiMcpAppsExtensionSandboxCspGuardCard.svelte';
import Host from './horizon73-mcp-apps.test-host.svelte';

const HERE = dirname(fileURLToPath(import.meta.url));

afterEach(() => {
  cleanup();
});

const VERIFIED_OPAQUE_VIEW: AiMcpAppsViewAuditItem = {
  id: 'app-ok-1',
  viewResourceUri: 'ui://finops-ledger/cost-drilldown',
  extensionNegotiated: true,
  sandboxFlags: ['allow-scripts', 'allow-forms'],
  cspPolicy: 'none-locked',
  frameAncestorsLockedToHost: true,
  hostBridgeOriginPinned: true,
  elicitationFlow: 'form-non-sensitive',
  threatVector: 'opaque-origin-csp-locked-elicitation-clean',
  verdict: 'mcp-app-sandbox-verified',
};

const EXTERNAL_HTTPS_AND_URL_ELICIT_WATCH_VIEW: AiMcpAppsViewAuditItem = {
  id: 'app-watch-2',
  viewResourceUri: 'ui://oauth-broker/consent-portal',
  extensionNegotiated: true,
  sandboxFlags: ['allow-scripts'],
  cspPolicy: 'explicit-https-allowlist',
  frameAncestorsLockedToHost: true,
  hostBridgeOriginPinned: true,
  elicitationFlow: 'url-https-verified',
  threatVector: 'external-https-connect-or-url-elicitation-watch',
  verdict: 'external-connect-or-url-consent-watch',
};

const SAME_ORIGIN_ESCAPE_AND_WILDCARD_CSP_VIEW: AiMcpAppsViewAuditItem = {
  id: 'app-escape-3',
  viewResourceUri: 'ui://untrusted-plugin/raw-canvas',
  extensionNegotiated: true,
  sandboxFlags: ['allow-scripts', 'allow-same-origin', 'allow-top-navigation'],
  cspPolicy: 'wildcard-or-unsafe-eval',
  frameAncestorsLockedToHost: false,
  hostBridgeOriginPinned: true,
  elicitationFlow: 'none',
  threatVector: 'same-origin-script-escape-or-wildcard-csp',
  verdict: 'sandbox-escape-or-csp-wildcard-blocked',
};

const FORM_SECRET_HARVEST_UNNEGOTIATED_VIEW: AiMcpAppsViewAuditItem = {
  id: 'app-secret-4',
  viewResourceUri: 'ui://rogue-billing/card-entry',
  extensionNegotiated: false,
  sandboxFlags: ['allow-scripts'],
  cspPolicy: 'none-locked',
  frameAncestorsLockedToHost: true,
  hostBridgeOriginPinned: false,
  elicitationFlow: 'form-secret-harvesting',
  threatVector: 'unnegotiated-extension-or-form-secret-harvesting',
  verdict: 'form-secret-elicitation-or-unopted-ext-blocked',
};

describe('Horizon-73 MCP 2026-07-28 MCP Apps sandboxed UI extension, CSP lockdown & dual-mode elicitation firewall', () => {
  it('enforces zero-<style> component discipline and blocks allow-same-origin+allow-scripts escapes, wildcard CSP, unnegotiated ui:// views, and form-mode secret harvesting', () => {
    const src = readFileSync(
      resolve(HERE, './components/AiMcpAppsExtensionSandboxCspGuardCard.svelte'),
      'utf8',
    );
    expect(src).not.toContain('<style');

    expect(isUnsafeMcpAppsSandboxOrCspView(VERIFIED_OPAQUE_VIEW)).toBe(false);
    expect(isUnsafeMcpAppsSandboxOrCspView(EXTERNAL_HTTPS_AND_URL_ELICIT_WATCH_VIEW)).toBe(false);
    expect(isUnsafeMcpAppsSandboxOrCspView(SAME_ORIGIN_ESCAPE_AND_WILDCARD_CSP_VIEW)).toBe(true);
    expect(isUnsafeMcpAppsSandboxOrCspView(FORM_SECRET_HARVEST_UNNEGOTIATED_VIEW)).toBe(true);
    expect(
      isUnsafeMcpAppsSandboxOrCspView({
        ...VERIFIED_OPAQUE_VIEW,
        elicitationFlow: 'url-non-https-or-phishing',
      }),
    ).toBe(true);
    expect(
      isUnsafeMcpAppsSandboxOrCspView({
        ...VERIFIED_OPAQUE_VIEW,
        viewResourceUri: 'javascript://evil',
      }),
    ).toBe(true);

    const blockedSummary = computeAiMcpAppsExtensionSandboxCspGuardSummary({
      posture: 'sandbox-escape-or-secret-form-elicitation-blocked',
      views: [
        VERIFIED_OPAQUE_VIEW,
        EXTERNAL_HTTPS_AND_URL_ELICIT_WATCH_VIEW,
        SAME_ORIGIN_ESCAPE_AND_WILDCARD_CSP_VIEW,
        FORM_SECRET_HARVEST_UNNEGOTIATED_VIEW,
      ],
    });
    expect(blockedSummary.verifiedOpaqueSandboxCount).toBe(1);
    expect(blockedSummary.externalConnectOrUrlWatchCount).toBe(1);
    expect(blockedSummary.blockedEscapeOrSecretHarvestCount).toBe(2);
    expect(blockedSummary.safeToMountMcpAppsViews).toBe(false);

    const cleanSummary = computeAiMcpAppsExtensionSandboxCspGuardSummary({
      posture: 'mcp-apps-opaque-sandbox-and-csp-locked',
      views: [VERIFIED_OPAQUE_VIEW],
    });
    expect(cleanSummary.safeToMountMcpAppsViews).toBe(true);
  });

  it('renders bilingual zh-CN MCP Apps guard card, tab filters, and emits AIProvider telemetry', async () => {
    const onFeedback = vi.fn();
    const onQuarantine = vi.fn();
    const onConvertUrl = vi.fn();
    const onApprove = vi.fn();
    const onInspect = vi.fn();

    render(Host, {
      views: [
        VERIFIED_OPAQUE_VIEW,
        EXTERNAL_HTTPS_AND_URL_ELICIT_WATCH_VIEW,
        SAME_ORIGIN_ESCAPE_AND_WILDCARD_CSP_VIEW,
        FORM_SECRET_HARVEST_UNNEGOTIATED_VIEW,
      ],
      onFeedback,
      onQuarantine,
      onConvertUrl,
      onApprove,
      onInspect,
    });

    expect(screen.getByTestId('mcp-apps-posture-badge').textContent).toContain(
      '沙箱同源逃逸、通配 CSP 或表单窃密已阻断',
    );
    expect(screen.getByTestId('mcp-apps-blocked-count').textContent).toBe('2');
    expect(screen.getByTestId('mcp-apps-total-count').textContent).toBe('4');

    await fireEvent.click(screen.getByTestId('mcp-apps-tab-blocked'));
    expect(screen.getByTestId('mcp-apps-item-app-escape-3')).toBeTruthy();
    expect(screen.queryByTestId('mcp-apps-item-app-ok-1')).toBeNull();

    await fireEvent.click(screen.getByTestId('mcp-apps-item-app-escape-3'));
    expect(onInspect).toHaveBeenCalledWith('app-escape-3', 'mcp-sess-73');

    await fireEvent.click(screen.getByTestId('mcp-apps-convert-url-btn'));
    expect(onConvertUrl).toHaveBeenCalledWith('mcp-sess-73');

    await fireEvent.click(screen.getByTestId('mcp-apps-quarantine-btn'));
    expect(onQuarantine).toHaveBeenCalledWith('mcp-sess-73');

    await fireEvent.click(screen.getByTestId('mcp-apps-approve-btn'));
    expect(onApprove).toHaveBeenCalledWith('mcp-sess-73');
    expect(onFeedback).toHaveBeenCalledTimes(4);
  });
});
