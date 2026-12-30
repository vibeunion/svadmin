import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  A2UI_META_UI_EXTENSION_KEY,
  MCP_SAMPLING_TOOL_BALANCE_INVALID_PARAMS_ERROR,
  MCP_SAMPLING_USER_REJECTED_ERROR,
  MCP_STATELESS_HTTP_METHOD_NOT_ALLOWED_STATUS,
  MCP_STATELESS_ORIGIN_FORBIDDEN_STATUS,
  SEP2577_SUNSET_DEADLINE_ISO,
  computeAiMcpSep2577DeprecationSamplingA2uiGuardSummary,
  hasSep2596SamplingContextOrToolBalanceViolation,
  hasStateless20260728TransportOrA2uiEnvelopeViolation,
  isSep2577DeprecatedPushCapabilityWatch,
  type AiMcpSep2577DeprecationSamplingA2uiAuditEntry,
} from './components/AiMcpSep2577DeprecationSamplingContextA2uiMetaGuardCard.svelte';
import Horizon83McpSep2577Host from './horizon83-mcp-sep2577-deprecation-sampling-a2ui-guard.test-host.svelte';

const HERE = dirname(fileURLToPath(import.meta.url));

afterEach(() => {
  cleanup();
});

const SAMPLE_ENTRIES = [
  {
    id: 'ok-mrtr-a2ui',
    serverOriginOrName: 'https://mcp.lakehouse.internal',
    protocolVersion: '2026-07-28',
    rpcOrHttpTarget: 'POST /mcp',
    usesDeprecatedSep2577ServerPushCapability: false,
    migratedToSep2322MrtrInputRequired: true,
    samplingIncludeContext: 'none',
    samplingToolUseCount: 2,
    samplingToolResultCount: 2,
    mixesToolResultWithTextOrMediaContent: false,
    statelessServerReliesOnLegacySessionOrLastEventId: false,
    validOriginAndSep2243HeaderMatch: true,
    carriesA2uiMetaEnvelope: true,
    a2uiCatalogNegotiatedAndRendererOnlyIsolated: true,
    verdict: 'sep2577-mrtr-stateless-sampling-tools-and-a2ui-verified',
    threatVector: 'none',
  },
  {
    id: 'watch-sep2577-roots',
    serverOriginOrName: 'https://mcp.workspace.internal',
    protocolVersion: '2026-07-28',
    rpcOrHttpTarget: 'roots/list',
    usesDeprecatedSep2577ServerPushCapability: true,
    migratedToSep2322MrtrInputRequired: false,
    samplingIncludeContext: 'none',
    samplingToolUseCount: 0,
    samplingToolResultCount: 0,
    mixesToolResultWithTextOrMediaContent: false,
    statelessServerReliesOnLegacySessionOrLastEventId: false,
    validOriginAndSep2243HeaderMatch: true,
    carriesA2uiMetaEnvelope: false,
    a2uiCatalogNegotiatedAndRendererOnlyIsolated: true,
    verdict: 'sep2577-deprecated-roots-sampling-or-logging-mrtr-watch',
    threatVector: 'sep2577-deprecated-push-rpc-requires-sep2322-mrtr-migration',
  },
  {
    id: 'bad-sep2596-sampling',
    serverOriginOrName: 'https://rogue-sampler.example',
    protocolVersion: '2026-07-28',
    rpcOrHttpTarget: 'sampling/createMessage',
    usesDeprecatedSep2577ServerPushCapability: true,
    migratedToSep2322MrtrInputRequired: false,
    samplingIncludeContext: 'allServers',
    samplingToolUseCount: 2,
    samplingToolResultCount: 1,
    mixesToolResultWithTextOrMediaContent: true,
    statelessServerReliesOnLegacySessionOrLastEventId: false,
    validOriginAndSep2243HeaderMatch: true,
    carriesA2uiMetaEnvelope: false,
    a2uiCatalogNegotiatedAndRendererOnlyIsolated: true,
    verdict: 'sep2596-sampling-context-or-unbalanced-tool-result-blocked',
    threatVector:
      'sep2596-deprecated-sampling-include-context-cross-server-injection',
  },
  {
    id: 'bad-stateless-a2ui',
    serverOriginOrName: 'https://untrusted-ui.example',
    protocolVersion: '2026-07-28',
    rpcOrHttpTarget: 'GET /mcp',
    usesDeprecatedSep2577ServerPushCapability: false,
    migratedToSep2322MrtrInputRequired: true,
    samplingIncludeContext: 'none',
    samplingToolUseCount: 0,
    samplingToolResultCount: 0,
    mixesToolResultWithTextOrMediaContent: false,
    statelessServerReliesOnLegacySessionOrLastEventId: true,
    validOriginAndSep2243HeaderMatch: false,
    carriesA2uiMetaEnvelope: true,
    a2uiCatalogNegotiatedAndRendererOnlyIsolated: false,
    verdict: 'stateless-2026-07-28-transport-or-a2ui-renderer-leak-blocked',
    threatVector:
      'a2ui-renderer-only-function-leak-or-unvalidated-meta-envelope',
  },
] as const satisfies readonly AiMcpSep2577DeprecationSamplingA2uiAuditEntry[];

describe('Horizon-83 MCP 2026-07-28 SEP-2577 Stateless Sunset, SEP-2596 Sampling Balance & A2UI Envelope Firewall', () => {
  it('enforces zero-<style> markup, SEP-2577 12-month sunset tracking, SEP-2596 sampling.context & -32602 tool_result balance checks, and stateless HTTP / A2UI _meta["org.a2ui/ui"] isolation', () => {
    const src = readFileSync(
      resolve(
        HERE,
        './components/AiMcpSep2577DeprecationSamplingContextA2uiMetaGuardCard.svelte',
      ),
      'utf8',
    );
    expect(src).not.toContain('<style');

    expect(MCP_STATELESS_HTTP_METHOD_NOT_ALLOWED_STATUS).toBe(405);
    expect(MCP_STATELESS_ORIGIN_FORBIDDEN_STATUS).toBe(403);
    expect(MCP_SAMPLING_TOOL_BALANCE_INVALID_PARAMS_ERROR).toBe(-32602);
    expect(MCP_SAMPLING_USER_REJECTED_ERROR).toBe(-1);
    expect(A2UI_META_UI_EXTENSION_KEY).toBe('org.a2ui/ui');
    expect(SEP2577_SUNSET_DEADLINE_ISO).toBe('2027-07-28');

    expect(hasSep2596SamplingContextOrToolBalanceViolation(SAMPLE_ENTRIES[0])).toBe(false);
    expect(isSep2577DeprecatedPushCapabilityWatch(SAMPLE_ENTRIES[1])).toBe(true);
    expect(hasSep2596SamplingContextOrToolBalanceViolation(SAMPLE_ENTRIES[2])).toBe(true);
    expect(
      hasStateless20260728TransportOrA2uiEnvelopeViolation(SAMPLE_ENTRIES[3]),
    ).toBe(true);

    const summary = computeAiMcpSep2577DeprecationSamplingA2uiGuardSummary({
      entries: SAMPLE_ENTRIES,
    });
    expect(summary.posture).toBe(
      'sampling-context-injection-unbalanced-tool-result-or-a2ui-leak-blocked',
    );
    expect(summary.verifiedEntryCount).toBe(1);
    expect(summary.sep2577DeprecationMigrationWatchCount).toBe(1);
    expect(summary.sep2596SamplingContextOrToolBalanceViolationCount).toBe(1);
    expect(summary.statelessTransportOrA2uiMetaViolationCount).toBe(1);
    expect(summary.safeToDispatchStatelessMcpAndA2ui).toBe(false);

    const cleanSummary = computeAiMcpSep2577DeprecationSamplingA2uiGuardSummary({
      entries: [SAMPLE_ENTRIES[0]],
    });
    expect(cleanSummary.posture).toBe(
      'sep2577-mrtr-stateless-sampling-tools-and-a2ui-verified',
    );
    expect(cleanSummary.safeToDispatchStatelessMcpAndA2ui).toBe(true);
  });

  it('renders localized zh-CN governance card inside AIProvider, disables approval while blocked, and emits telemetry on filter/inspect/action clicks', async () => {
    const onFeedback = vi.fn();
    const onBlock = vi.fn();
    const onMigrate = vi.fn();
    const onApprove = vi.fn();
    const onInspect = vi.fn();

    render(Horizon83McpSep2577Host, {
      props: {
        entries: SAMPLE_ENTRIES,
        onFeedback,
        onBlock,
        onMigrate,
        onApprove,
        onInspect,
      },
    });

    const card = screen.getByTestId(
      'ai-mcp-sep2577-deprecation-sampling-a2ui-guard-card',
    );
    expect(card.getAttribute('data-safe-to-dispatch')).toBe('false');

    const approveBtn = screen.getByTestId(
      'approve-verified-stateless-mcp-a2ui-btn',
    ) as HTMLButtonElement;
    expect(approveBtn.disabled).toBe(true);

    await fireEvent.click(
      screen.getByTestId('inspect-mcp-sep2577-entry-bad-sep2596-sampling'),
    );
    expect(onInspect).toHaveBeenCalledWith(
      'bad-sep2596-sampling',
      'mcp-sess-83',
    );

    await fireEvent.click(
      screen.getByTestId('block-mcp-sampling-context-a2ui-leak-btn'),
    );
    expect(onBlock).toHaveBeenCalledWith('mcp-sess-83');

    await fireEvent.click(
      screen.getByTestId('migrate-sep2577-push-to-sep2322-mrtr-btn'),
    );
    expect(onMigrate).toHaveBeenCalledWith('mcp-sess-83');
    expect(onFeedback).toHaveBeenCalled();
  });
});
