import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  SEP2663_MIN_TASK_ID_ENTROPY_BITS,
  SEP990_ID_JAG_TOKEN_TYPE,
  SEP991_MAX_CIMD_CACHE_TTL_SECONDS,
  computeAiMcpEnterpriseIdJagCimdTasks2663GuardSummary,
  hasSep990IdJagOrSep991CimdViolation,
  isUnsafeSep2663TasksExtensionEntry,
  type AiMcpIdJagCimdTasksAuditEntry,
} from './components/AiMcpEnterpriseIdJagCimdTasks2663GuardCard.svelte';
import Horizon80McpIdJagHost from './horizon80-mcp-idjag-cimd-tasks2663-guard.test-host.svelte';

const HERE = dirname(fileURLToPath(import.meta.url));

afterEach(() => {
  cleanup();
});

const SAMPLE_ENTRIES: readonly [
  AiMcpIdJagCimdTasksAuditEntry,
  AiMcpIdJagCimdTasksAuditEntry,
  AiMcpIdJagCimdTasksAuditEntry,
] = [
  {
    id: 'idjag-cimd-tasks-ok',
    serverResourceUri: 'urn:mcp:resource:corp-erp-v1',
    methodOrOperation: 'tasks/get',
    usesEnterpriseIdJagFlow: true,
    idJagRequestedTokenType: SEP990_ID_JAG_TOKEN_TYPE,
    idJagResourceAudienceMatchesServer: true,
    cimdClientIdHttpsUrl: 'cimd:desktop.corp/oauth/client-metadata.json',
    cimdHasHttpsSchemeAndNonRootPath: true,
    cimdDocClientIdMatchesFetchedUrl: true,
    cimdResolvesToPrivateOrLoopbackIp: false,
    isLoopbackRedirectUri: true,
    cimdApplicationType: 'native',
    cimdCacheTtlSeconds: 3600,
    isTasksExtensionOperation: true,
    clientDeclaredTasksExtensionInMeta: true,
    taskIdEntropyBits: 160,
    mcpNameAndMethodHeadersMatchTaskCall: true,
    requiresCimdCacheRefreshOrPollBackoff: false,
    verdict: 'sep990-idjag-sep991-cimd-and-sep2663-tasks-verified',
    threatVector: 'none',
  },
  {
    id: 'cimd-ssrf-loopback-web-bad',
    serverResourceUri: 'urn:mcp:resource:corp-billing-v1',
    methodOrOperation: 'oauth/authorize',
    usesEnterpriseIdJagFlow: true,
    idJagRequestedTokenType: 'urn:ietf:params:oauth:token-type:access_token',
    idJagResourceAudienceMatchesServer: false,
    cimdClientIdHttpsUrl: 'cimd:imds-linklocal/latest/meta-data',
    cimdHasHttpsSchemeAndNonRootPath: false,
    cimdDocClientIdMatchesFetchedUrl: false,
    cimdResolvesToPrivateOrLoopbackIp: true,
    isLoopbackRedirectUri: true,
    cimdApplicationType: 'web',
    cimdCacheTtlSeconds: 172800,
    isTasksExtensionOperation: false,
    clientDeclaredTasksExtensionInMeta: false,
    taskIdEntropyBits: 160,
    mcpNameAndMethodHeadersMatchTaskCall: true,
    requiresCimdCacheRefreshOrPollBackoff: false,
    verdict: 'sep990-idjag-or-sep991-cimd-ssrf-spoof-rejected',
    threatVector: 'sep991-cimd-private-ip-ssrf-or-doc-client-id-mismatch',
  },
  {
    id: 'sep2663-removed-tasks-result-bad',
    serverResourceUri: 'urn:mcp:resource:partner-jobs-v1',
    methodOrOperation: 'tasks/result',
    usesEnterpriseIdJagFlow: false,
    idJagRequestedTokenType: '',
    idJagResourceAudienceMatchesServer: true,
    cimdClientIdHttpsUrl: 'cimd:agent.partner/oauth/client.json',
    cimdHasHttpsSchemeAndNonRootPath: true,
    cimdDocClientIdMatchesFetchedUrl: true,
    cimdResolvesToPrivateOrLoopbackIp: false,
    isLoopbackRedirectUri: false,
    cimdApplicationType: 'web',
    cimdCacheTtlSeconds: 1800,
    isTasksExtensionOperation: true,
    clientDeclaredTasksExtensionInMeta: false,
    taskIdEntropyBits: 32,
    mcpNameAndMethodHeadersMatchTaskCall: false,
    taskStreamNotificationMethod: 'notifications/cancelled',
    requiresCimdCacheRefreshOrPollBackoff: false,
    verdict: 'sep2663-removed-task-method-idor-or-header-mismatch-blocked',
    threatVector: 'sep2663-removed-tasks-result-list-or-unsolicited-task-create',
  },
];

describe('Horizon-80 MCP SEP-990 Enterprise ID-JAG, SEP-991 / #3590 OAuth CIMD Anti-SSRF & SEP-2663 Tasks Extension Firewall', () => {
  it('enforces zero <style> block, SEP-990 ID-JAG audience binding, SEP-991 HTTPS CIMD anti-SSRF & loopback native application_type, and SEP-2663 tasks/result removal & 128-bit taskId entropy', () => {
    const cardSrc = readFileSync(
      resolve(HERE, './components/AiMcpEnterpriseIdJagCimdTasks2663GuardCard.svelte'),
      'utf8',
    );
    expect(cardSrc).not.toContain('<style');
    expect(cardSrc.split('\n').length).toBeLessThan(800);
    expect(SEP991_MAX_CIMD_CACHE_TTL_SECONDS).toBe(86400);
    expect(SEP2663_MIN_TASK_ID_ENTROPY_BITS).toBe(128);

    expect(hasSep990IdJagOrSep991CimdViolation(SAMPLE_ENTRIES[0])).toBe(false);
    expect(isUnsafeSep2663TasksExtensionEntry(SAMPLE_ENTRIES[0])).toBe(false);

    expect(hasSep990IdJagOrSep991CimdViolation(SAMPLE_ENTRIES[1])).toBe(true);
    expect(hasSep990IdJagOrSep991CimdViolation(SAMPLE_ENTRIES[2])).toBe(false);
    expect(isUnsafeSep2663TasksExtensionEntry(SAMPLE_ENTRIES[2])).toBe(true);

    expect(
      hasSep990IdJagOrSep991CimdViolation({
        ...SAMPLE_ENTRIES[0],
        serverResourceUri: '__proto__',
      }),
    ).toBe(true);

    const summary = computeAiMcpEnterpriseIdJagCimdTasks2663GuardSummary({
      posture: 'idjag-confused-deputy-cimd-ssrf-or-sep2663-task-idor-blocked',
      entries: SAMPLE_ENTRIES,
    });
    expect(summary.entryCount).toBe(3);
    expect(summary.verifiedEntryCount).toBe(1);
    expect(summary.idJagOrCimdRejectedCount).toBe(1);
    expect(summary.tasks2663BlockedCount).toBe(1);
    expect(summary.safeToAuthorizeEnterpriseMcpFlows).toBe(false);
  });

  it('renders localized zh-CN firewall telemetry, filters blocked entries, and dispatches quarantine/rebind callbacks', async () => {
    const onFeedback = vi.fn();
    const onQuarantine = vi.fn();
    const onRebind = vi.fn();
    const onApprove = vi.fn();
    const onInspect = vi.fn();

    render(Horizon80McpIdJagHost, {
      entries: SAMPLE_ENTRIES,
      onFeedback,
      onQuarantine,
      onRebind,
      onApprove,
      onInspect,
    });

    expect(
      screen
        .getByTestId('ai-mcp-idjag-cimd-tasks2663-guard-card')
        .getAttribute('data-safe-to-authorize'),
    ).toBe('false');
    expect(
      (screen.getByTestId('ai-mcp-idjag-cimd-guard-approve-btn') as HTMLButtonElement).disabled,
    ).toBe(true);

    await fireEvent.click(screen.getByTestId('ai-mcp-idjag-cimd-guard-inspect-idjag-cimd-tasks-ok'));
    expect(onInspect).toHaveBeenCalledWith('idjag-cimd-tasks-ok', 'mcp-sess-80');

    await fireEvent.click(screen.getByTestId('ai-mcp-idjag-cimd-guard-quarantine-btn'));
    expect(onQuarantine).toHaveBeenCalledWith('mcp-sess-80');

    await fireEvent.click(screen.getByTestId('ai-mcp-idjag-cimd-guard-rebind-btn'));
    expect(onRebind).toHaveBeenCalledWith('mcp-sess-80');
    expect(onFeedback).toHaveBeenCalledTimes(3);

    await fireEvent.click(screen.getByTestId('ai-mcp-idjag-cimd-guard-tab-blocked'));
    expect(screen.queryByTestId('ai-mcp-idjag-cimd-guard-entry-idjag-cimd-tasks-ok')).toBeNull();
    expect(screen.getByTestId('ai-mcp-idjag-cimd-guard-entry-cimd-ssrf-loopback-web-bad')).toBeTruthy();
    expect(screen.getByTestId('ai-mcp-idjag-cimd-guard-entry-sep2663-removed-tasks-result-bad')).toBeTruthy();
  });
});
