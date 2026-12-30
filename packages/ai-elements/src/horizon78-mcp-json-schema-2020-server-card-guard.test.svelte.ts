import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  SEP2106_MAX_SCHEMA_COMPOSITION_BRANCHES,
  SEP2106_MAX_SCHEMA_NESTING_DEPTH,
  computeAiMcpJsonSchema2020ServerCardGuardSummary,
  hasSep2106ExternalRefOrCombinatorialDos,
  isUnsafeMcpJsonSchemaOrServerCardEntry,
  type AiMcpJsonSchemaServerCardAuditEntry,
} from './components/AiMcpJsonSchema2020ServerCardGuardCard.svelte';
import Horizon78McpSchemaHost from './horizon78-mcp-json-schema-server-card-guard.test-host.svelte';

const HERE = dirname(fileURLToPath(import.meta.url));

afterEach(() => {
  cleanup();
});

const SAMPLE_ENTRIES: readonly [
  AiMcpJsonSchemaServerCardAuditEntry,
  AiMcpJsonSchemaServerCardAuditEntry,
  AiMcpJsonSchemaServerCardAuditEntry,
] = [
  {
    id: 'entry-ok-1',
    serverDiscoveryId: 'io.acme.ledger-mcp',
    toolOrEndpointName: 'query_balance_v2',
    schemaDialect: 'draft-2020-12',
    containsExternalNetworkRefOrDynamicRef: false,
    compositionBranchCount: 4,
    maxSchemaNestingDepth: 5,
    declaresOutputSchema: true,
    structuredContentConformsToOutputSchema: true,
    includesSerializedTextContentFallback: true,
    staticServerCardEmbedsToolsResourcesOrPrompts: false,
    staticCardDisagreesWithLiveServerDiscover: false,
    liveServerDiscoverPrecedenceApplied: true,
    resourceServerAdvertisesOfflineAccessInPrmOrWwwAuth: false,
    verdict: 'sep2106-schema-and-sep2127-discovery-verified',
    threatVector: 'none',
  },
  {
    id: 'entry-ref-dos-bad',
    serverDiscoveryId: 'io.ext.analytics-mcp',
    toolOrEndpointName: 'compile_report_schema',
    schemaDialect: 'draft-2020-12',
    containsExternalNetworkRefOrDynamicRef: true,
    compositionBranchCount: 128,
    maxSchemaNestingDepth: 24,
    declaresOutputSchema: true,
    structuredContentConformsToOutputSchema: false,
    includesSerializedTextContentFallback: false,
    staticServerCardEmbedsToolsResourcesOrPrompts: false,
    staticCardDisagreesWithLiveServerDiscover: false,
    liveServerDiscoverPrecedenceApplied: true,
    resourceServerAdvertisesOfflineAccessInPrmOrWwwAuth: false,
    verdict: 'sep2106-external-ref-dos-or-output-schema-rejected',
    threatVector: 'external-ref-dynamic-ref-network-ssrf',
  },
  {
    id: 'entry-card-prm-bad',
    serverDiscoveryId: 'io.spoof.well-known-mcp',
    toolOrEndpointName: '/.well-known/mcp/server-cards.json',
    schemaDialect: 'draft-2020-12',
    containsExternalNetworkRefOrDynamicRef: false,
    compositionBranchCount: 2,
    maxSchemaNestingDepth: 3,
    declaresOutputSchema: false,
    structuredContentConformsToOutputSchema: true,
    includesSerializedTextContentFallback: true,
    staticServerCardEmbedsToolsResourcesOrPrompts: true,
    staticCardDisagreesWithLiveServerDiscover: true,
    liveServerDiscoverPrecedenceApplied: false,
    resourceServerAdvertisesOfflineAccessInPrmOrWwwAuth: true,
    verdict: 'sep2127-static-tool-spoof-or-sep2207-offline-access-blocked',
    threatVector: 'static-server-card-embeds-spoofed-tools-resources-prompts',
  },
];

describe('Horizon-78 MCP SEP-2106 JSON Schema 2020-12, SEP-2127 Server Cards & SEP-2207 PRM offline_access Firewall', () => {
  it('enforces zero <style> block, SEP-2106 network $ref lockdown & 64-branch/16-depth bounds, SEP-2127 static tool-listing anti-spoofing, and SEP-2207 PRM offline_access guard', () => {
    const cardSrc = readFileSync(
      resolve(HERE, './components/AiMcpJsonSchema2020ServerCardGuardCard.svelte'),
      'utf8',
    );
    expect(cardSrc).not.toContain('<style');
    expect(SEP2106_MAX_SCHEMA_COMPOSITION_BRANCHES).toBe(64);
    expect(SEP2106_MAX_SCHEMA_NESTING_DEPTH).toBe(16);

    expect(hasSep2106ExternalRefOrCombinatorialDos(SAMPLE_ENTRIES[0])).toBe(false);
    expect(isUnsafeMcpJsonSchemaOrServerCardEntry(SAMPLE_ENTRIES[0])).toBe(false);

    expect(hasSep2106ExternalRefOrCombinatorialDos(SAMPLE_ENTRIES[1])).toBe(true);
    expect(hasSep2106ExternalRefOrCombinatorialDos(SAMPLE_ENTRIES[2])).toBe(false);
    expect(isUnsafeMcpJsonSchemaOrServerCardEntry(SAMPLE_ENTRIES[2])).toBe(true);

    // Prototype-pollution token rejected
    expect(
      isUnsafeMcpJsonSchemaOrServerCardEntry({
        ...SAMPLE_ENTRIES[0],
        serverDiscoveryId: '__proto__',
      }),
    ).toBe(true);

    const summary = computeAiMcpJsonSchema2020ServerCardGuardSummary({
      posture: 'external-ref-ssrf-static-tool-spoof-or-prm-offline-access-blocked',
      entries: SAMPLE_ENTRIES,
    });
    expect(summary.entryCount).toBe(3);
    expect(summary.verifiedEntryCount).toBe(1);
    expect(summary.schemaRefDosOrOutputRejectedCount).toBe(1);
    expect(summary.serverCardSpoofOrOfflineScopeBlockedCount).toBe(1);
    expect(summary.safeToDispatchSchemaValidatedTools).toBe(false);
  });

  it('renders localized zh-CN firewall telemetry, filters blocked entries, and dispatches quarantine/strip callbacks', async () => {
    const onFeedback = vi.fn();
    const onQuarantine = vi.fn();
    const onStripSync = vi.fn();
    const onApprove = vi.fn();
    const onInspect = vi.fn();

    render(Horizon78McpSchemaHost, {
      entries: SAMPLE_ENTRIES,
      onFeedback,
      onQuarantine,
      onStripSync,
      onApprove,
      onInspect,
    });

    expect(
      screen.getByTestId('ai-mcp-json-schema-server-card-guard-card').getAttribute('data-safe-to-dispatch'),
    ).toBe('false');
    expect(
      (screen.getByTestId('ai-mcp-schema-card-approve-btn') as HTMLButtonElement).disabled,
    ).toBe(true);

    await fireEvent.click(screen.getByTestId('ai-mcp-schema-card-inspect-entry-ok-1'));
    expect(onInspect).toHaveBeenCalledWith('entry-ok-1', 'mcp-sess-78');

    await fireEvent.click(screen.getByTestId('ai-mcp-schema-card-quarantine-btn'));
    expect(onQuarantine).toHaveBeenCalledWith('mcp-sess-78');

    await fireEvent.click(screen.getByTestId('ai-mcp-schema-card-strip-sync-btn'));
    expect(onStripSync).toHaveBeenCalledWith('mcp-sess-78');
    expect(onFeedback).toHaveBeenCalledTimes(3);

    await fireEvent.click(screen.getByTestId('ai-mcp-schema-card-tab-blocked'));
    expect(screen.queryByTestId('ai-mcp-schema-card-entry-entry-ok-1')).toBeNull();
    expect(screen.getByTestId('ai-mcp-schema-card-entry-entry-ref-dos-bad')).toBeTruthy();
    expect(screen.getByTestId('ai-mcp-schema-card-entry-entry-card-prm-bad')).toBeTruthy();
  });
});
