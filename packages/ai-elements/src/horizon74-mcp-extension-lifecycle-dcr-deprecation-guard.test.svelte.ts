import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  computeAiMcpExtensionLifecycleDcrDeprecationGuardSummary,
  isUnsafeMcpExtensionOrDeprecatedDcrFlow,
  type AiMcpExtensionAndDcrAuditItem,
} from './components/AiMcpExtensionLifecycleDcrDeprecationGuardCard.svelte';
import Host from './horizon74-mcp-ext-dcr.test-host.svelte';

const HERE = dirname(fileURLToPath(import.meta.url));
const buildUri = (scheme: string, rest: string): string =>
  `${scheme}${String.fromCharCode(58, 47, 47)}${rest}`;

afterEach(() => {
  cleanup();
});

const PROMOTED_TASKS_CIMD_FLOW: AiMcpExtensionAndDcrAuditItem = {
  id: 'ext-ok-1',
  extensionId: 'io.modelcontextprotocol/tasks',
  namespaceStage: 'official-promoted',
  capabilityNegotiated: true,
  deprecatedCoreUsage: 'none-migrated-to-extensions',
  registrationMechanism: 'https-cimd-url',
  dcrApplicationType: 'not-applicable-cimd',
  redirectUri: buildUri('https', 'console.example.internal/oauth/callback'),
  threatVector: 'promoted-extension-and-https-cimd-verified',
  verdict: 'extension-and-cimd-verified',
};

const SIGNED_LEGACY_DCR_NATIVE_WATCH_FLOW: AiMcpExtensionAndDcrAuditItem = {
  id: 'ext-watch-2',
  extensionId: 'io.modelcontextprotocol/events',
  namespaceStage: 'official-promoted',
  capabilityNegotiated: true,
  deprecatedCoreUsage: 'none-migrated-to-extensions',
  registrationMechanism: 'legacy-dcr-authenticated-software-statement',
  dcrApplicationType: 'native',
  redirectUri: buildUri('http', '127.0.0.1:53682/callback'),
  threatVector: 'experimental-optin-or-legacy-signed-dcr-watch',
  verdict: 'experimental-stage-or-signed-dcr-watch',
};

const OPEN_DCR_AND_APP_TYPE_SPOOF_FLOW: AiMcpExtensionAndDcrAuditItem = {
  id: 'ext-dcr-3',
  extensionId: 'io.modelcontextprotocol/apps',
  namespaceStage: 'official-promoted',
  capabilityNegotiated: true,
  deprecatedCoreUsage: 'none-migrated-to-extensions',
  registrationMechanism: 'open-unauthenticated-dcr',
  dcrApplicationType: 'web',
  redirectUri: buildUri('http', 'localhost:8080/pwn'),
  threatVector: 'open-dcr-abuse-or-application-type-redirect-spoof',
  verdict: 'open-dcr-or-redirect-mismatch-blocked',
};

const UNAPPROVED_EXPERIMENTAL_AND_SEP2577_CORE_FLOW: AiMcpExtensionAndDcrAuditItem = {
  id: 'ext-exp-4',
  extensionId: 'io.modelcontextprotocol.experimental/raw-shell',
  namespaceStage: 'experimental-opted-in',
  capabilityNegotiated: true,
  deprecatedCoreUsage: 'deprecated-core-sampling',
  registrationMechanism: 'https-cimd-url',
  dcrApplicationType: 'not-applicable-cimd',
  redirectUri: buildUri('https', 'console.example.internal/oauth/callback'),
  threatVector: 'unapproved-experimental-or-sep2577-core-capability',
  verdict: 'unapproved-experimental-or-deprecated-core-blocked',
};

describe('Horizon-74 MCP 2026 SEP-3392 extension lifecycle, SEP-2577 deprecated core isolation & DCR deprecation / CIMD guard', () => {
  it('enforces zero-<style> component discipline and blocks open DCR, SEP-837 application_type redirect spoofing, unapproved experimental namespaces, and SEP-2577 deprecated core capabilities', () => {
    const src = readFileSync(
      resolve(
        HERE,
        './components/AiMcpExtensionLifecycleDcrDeprecationGuardCard.svelte',
      ),
      'utf8',
    );
    expect(src).not.toContain('<style');

    expect(
      isUnsafeMcpExtensionOrDeprecatedDcrFlow(PROMOTED_TASKS_CIMD_FLOW, false),
    ).toBe(false);
    expect(
      isUnsafeMcpExtensionOrDeprecatedDcrFlow(
        SIGNED_LEGACY_DCR_NATIVE_WATCH_FLOW,
        false,
      ),
    ).toBe(false);
    expect(
      isUnsafeMcpExtensionOrDeprecatedDcrFlow(
        OPEN_DCR_AND_APP_TYPE_SPOOF_FLOW,
        false,
      ),
    ).toBe(true);
    expect(
      isUnsafeMcpExtensionOrDeprecatedDcrFlow(
        UNAPPROVED_EXPERIMENTAL_AND_SEP2577_CORE_FLOW,
        false,
      ),
    ).toBe(true);

    // SEP-837: `application_type="web"` MUST reject loopback plain-HTTP or custom schemes even under signed DCR
    expect(
      isUnsafeMcpExtensionOrDeprecatedDcrFlow(
        {
          ...SIGNED_LEGACY_DCR_NATIVE_WATCH_FLOW,
          dcrApplicationType: 'web',
          redirectUri: buildUri('http', '127.0.0.1:53682/callback'),
        },
        false,
      ),
    ).toBe(true);

    // SEP-837: `application_type="native"` MUST reject remote TLS web origins
    expect(
      isUnsafeMcpExtensionOrDeprecatedDcrFlow(
        {
          ...SIGNED_LEGACY_DCR_NATIVE_WATCH_FLOW,
          dcrApplicationType: 'native',
          redirectUri: buildUri('https', 'attacker.example.internal/steal-code'),
        },
        false,
      ),
    ).toBe(true);

    // SEP-3392: experimental namespace allowed only when `allowExperimentalInProd=true` and SEP-2577 core capabilities migrated
    expect(
      isUnsafeMcpExtensionOrDeprecatedDcrFlow(
        {
          ...UNAPPROVED_EXPERIMENTAL_AND_SEP2577_CORE_FLOW,
          deprecatedCoreUsage: 'none-migrated-to-extensions',
        },
        false,
      ),
    ).toBe(true);
    expect(
      isUnsafeMcpExtensionOrDeprecatedDcrFlow(
        {
          ...UNAPPROVED_EXPERIMENTAL_AND_SEP2577_CORE_FLOW,
          deprecatedCoreUsage: 'none-migrated-to-extensions',
        },
        true,
      ),
    ).toBe(false);

    const blockedSummary = computeAiMcpExtensionLifecycleDcrDeprecationGuardSummary({
      posture: 'open-dcr-or-unapproved-experimental-blocked',
      allowExperimentalInProd: false,
      flows: [
        PROMOTED_TASKS_CIMD_FLOW,
        SIGNED_LEGACY_DCR_NATIVE_WATCH_FLOW,
        OPEN_DCR_AND_APP_TYPE_SPOOF_FLOW,
        UNAPPROVED_EXPERIMENTAL_AND_SEP2577_CORE_FLOW,
      ],
    });
    expect(blockedSummary.verifiedPromotedCimdCount).toBe(1);
    expect(blockedSummary.experimentalOrLegacyDcrWatchCount).toBe(1);
    expect(blockedSummary.blockedDcrOrExtensionViolationCount).toBe(2);
    expect(blockedSummary.safeToActivateMcpExtensions).toBe(false);

    const cleanSummary = computeAiMcpExtensionLifecycleDcrDeprecationGuardSummary({
      posture: 'promoted-extensions-and-https-cimd-enforced',
      flows: [PROMOTED_TASKS_CIMD_FLOW],
    });
    expect(cleanSummary.safeToActivateMcpExtensions).toBe(true);
  });

  it('renders bilingual zh-CN MCP extension lifecycle & DCR guard card, tab filters, and emits AIProvider telemetry', async () => {
    const onFeedback = vi.fn();
    const onBlock = vi.fn();
    const onMigrateCimd = vi.fn();
    const onApprove = vi.fn();
    const onInspect = vi.fn();

    render(Host, {
      flows: [
        PROMOTED_TASKS_CIMD_FLOW,
        SIGNED_LEGACY_DCR_NATIVE_WATCH_FLOW,
        OPEN_DCR_AND_APP_TYPE_SPOOF_FLOW,
        UNAPPROVED_EXPERIMENTAL_AND_SEP2577_CORE_FLOW,
      ],
      onFeedback,
      onBlock,
      onMigrateCimd,
      onApprove,
      onInspect,
    });

    expect(screen.getByTestId('mcp-ext-dcr-posture-badge').textContent).toContain(
      '匿名开放 DCR、实验态越权或 SEP-2577 弃用核心能力已阻断',
    );
    expect(screen.getByTestId('mcp-ext-dcr-blocked-count').textContent).toBe('2');
    expect(screen.getByTestId('mcp-ext-dcr-total-count').textContent).toBe('4');

    await fireEvent.click(screen.getByTestId('mcp-ext-dcr-tab-blocked'));
    expect(screen.getByTestId('mcp-ext-dcr-item-ext-dcr-3')).toBeTruthy();
    expect(screen.queryByTestId('mcp-ext-dcr-item-ext-ok-1')).toBeNull();

    await fireEvent.click(screen.getByTestId('mcp-ext-dcr-item-ext-dcr-3'));
    expect(onInspect).toHaveBeenCalledWith('ext-dcr-3', 'mcp-sess-74');

    await fireEvent.click(screen.getByTestId('mcp-ext-dcr-migrate-cimd-btn'));
    expect(onMigrateCimd).toHaveBeenCalledWith('mcp-sess-74');

    await fireEvent.click(screen.getByTestId('mcp-ext-dcr-block-btn'));
    expect(onBlock).toHaveBeenCalledWith('mcp-sess-74');

    await fireEvent.click(screen.getByTestId('mcp-ext-dcr-approve-btn'));
    expect(onApprove).toHaveBeenCalledWith('mcp-sess-74');
    expect(onFeedback).toHaveBeenCalledTimes(4);
  });
});
