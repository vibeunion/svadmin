import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  MCP_STDIO_AMBIENT_SECRET_ENV_BLOCKLIST,
  MCP_STDIO_DEFAULT_INHERITED_ENV_ALLOWLIST,
  MCP_STDIO_HIJACK_ENV_BLOCKLIST,
  MCP_STDIO_PROTOCOL_VERSION_2026,
  computeAiMcpStdioTransportGuardSummary,
  containsBlockedHijackOrSecretEnvKey,
  hasDynamicLinkerOrShellSpawnHijackViolation,
  hasStdoutJsonRpcFramingOrBidirectional2026Violation,
  isUnpinnedEphemeralRunnerOrMissingOsSandboxWatch,
  type AiMcpStdioTransportAuditEntry,
} from './components/AiMcpStdioTransportEnvScrubFramingGuardCard.svelte';
import Horizon87McpStdioHost from './horizon87-mcp-stdio-transport-env-scrub-framing-guard.test-host.svelte';

const HERE = dirname(fileURLToPath(import.meta.url));

afterEach(() => {
  cleanup();
});

const SAMPLE_ENTRIES: readonly [
  AiMcpStdioTransportAuditEntry,
  AiMcpStdioTransportAuditEntry,
  AiMcpStdioTransportAuditEntry,
  AiMcpStdioTransportAuditEntry,
] = [
  {
    id: 'ok-scrubbed-sandboxed',
    serverName: 'org.apache.cassandra/cql-sai-mcp',
    executableCommand: '/usr/local/bin/cassandra-mcp-stdio',
    inheritedEnvKeys: ['HOME', 'LOGNAME', 'PATH', 'SHELL', 'TERM', 'USER'],
    strictMinimalEnvAllowlistEnforced: true,
    spawnUsesShellTrue: false,
    stdoutStrictlyNewlineDelimitedUtf8JsonRpc: true,
    stdoutContainsNonJsonBannerOrDotenvNoise: false,
    jsonRpcFrameContainsEmbeddedNewline: false,
    violates2026UnidirectionalStdioDirection: false,
    usesUnpinnedNpxOrUvxAutoInstall: false,
    osKernelSandboxSeatbeltOrLandlockActive: true,
    verdict: 'env-scrubbed-framing-clean-and-sandbox-pinned',
    threatVector: 'none',
  },
  {
    id: 'watch-unpinned-npx',
    serverName: 'io.kubevirt/vmi-migration-mcp',
    executableCommand: 'npx -y @kubevirt/mcp-stdio',
    inheritedEnvKeys: ['HOME', 'PATH', 'USER'],
    strictMinimalEnvAllowlistEnforced: true,
    spawnUsesShellTrue: false,
    stdoutStrictlyNewlineDelimitedUtf8JsonRpc: true,
    stdoutContainsNonJsonBannerOrDotenvNoise: false,
    jsonRpcFrameContainsEmbeddedNewline: false,
    violates2026UnidirectionalStdioDirection: false,
    usesUnpinnedNpxOrUvxAutoInstall: true,
    osKernelSandboxSeatbeltOrLandlockActive: false,
    verdict: 'ephemeral-npx-uvx-or-missing-kernel-sandbox-watch',
    threatVector: 'unpinned-npx-y-or-uvx-ephemeral-supply-chain',
  },
  {
    id: 'block-env-ld-preload-shell',
    serverName: 'org.apache.druid/msq-dart-mcp',
    executableCommand: 'sh -c druid-mcp',
    inheritedEnvKeys: ['PATH', 'LD_PRELOAD', 'NODE_OPTIONS', 'AWS_SECRET_ACCESS_KEY'],
    strictMinimalEnvAllowlistEnforced: false,
    spawnUsesShellTrue: true,
    stdoutStrictlyNewlineDelimitedUtf8JsonRpc: true,
    stdoutContainsNonJsonBannerOrDotenvNoise: false,
    jsonRpcFrameContainsEmbeddedNewline: false,
    violates2026UnidirectionalStdioDirection: false,
    usesUnpinnedNpxOrUvxAutoInstall: false,
    osKernelSandboxSeatbeltOrLandlockActive: false,
    verdict: 'env-hijack-secret-leak-or-shell-spawn-blocked',
    threatVector: 'cve-2026-105740-dynamic-linker-or-runtime-env-hijack',
  },
  {
    id: 'block-stdout-dotenv-direction',
    serverName: 'io.questdb/cairo-wal-mcp',
    executableCommand: '/opt/questdb-mcp/bin/server',
    inheritedEnvKeys: ['HOME', 'PATH', 'USER'],
    strictMinimalEnvAllowlistEnforced: true,
    spawnUsesShellTrue: false,
    stdoutStrictlyNewlineDelimitedUtf8JsonRpc: false,
    stdoutContainsNonJsonBannerOrDotenvNoise: true,
    jsonRpcFrameContainsEmbeddedNewline: true,
    violates2026UnidirectionalStdioDirection: true,
    usesUnpinnedNpxOrUvxAutoInstall: false,
    osKernelSandboxSeatbeltOrLandlockActive: true,
    verdict: 'stdout-jsonrpc-framing-or-2026-direction-blocked',
    threatVector: 'stdout-non-jsonrpc-banner-or-dotenv-corruption',
  },
];

describe('Horizon-87 AiMcpStdioTransportEnvScrubFramingGuardCard', () => {
  it('enforces zero-<style> Tailwind v4 contract and pure MCP 2026-07-28 stdio env-scrub & framing evaluators', () => {
    const src = readFileSync(
      resolve(
        HERE,
        './components/AiMcpStdioTransportEnvScrubFramingGuardCard.svelte',
      ),
      'utf8',
    );
    expect(src).not.toContain('<style');
    expect(MCP_STDIO_PROTOCOL_VERSION_2026).toBe('2026-07-28');
    expect(MCP_STDIO_DEFAULT_INHERITED_ENV_ALLOWLIST).toEqual([
      'HOME',
      'LOGNAME',
      'PATH',
      'SHELL',
      'TERM',
      'USER',
    ]);
    expect(MCP_STDIO_HIJACK_ENV_BLOCKLIST).toContain('LD_PRELOAD');
    expect(MCP_STDIO_HIJACK_ENV_BLOCKLIST).toContain('DYLD_INSERT_LIBRARIES');
    expect(MCP_STDIO_HIJACK_ENV_BLOCKLIST).toContain('NODE_OPTIONS');
    expect(MCP_STDIO_AMBIENT_SECRET_ENV_BLOCKLIST).toContain('AWS_SECRET_ACCESS_KEY');
    expect(MCP_STDIO_AMBIENT_SECRET_ENV_BLOCKLIST).toContain('GITHUB_TOKEN');

    expect(containsBlockedHijackOrSecretEnvKey(['HOME', 'PATH'])).toBe(false);
    expect(containsBlockedHijackOrSecretEnvKey(['PATH', 'DYLD_INSERT_LIBRARIES'])).toBe(true);
    expect(containsBlockedHijackOrSecretEnvKey(['PATH', 'OPENAI_API_KEY'])).toBe(true);

    expect(hasDynamicLinkerOrShellSpawnHijackViolation(SAMPLE_ENTRIES[0])).toBe(false);
    expect(hasDynamicLinkerOrShellSpawnHijackViolation(SAMPLE_ENTRIES[2])).toBe(true);
    expect(hasStdoutJsonRpcFramingOrBidirectional2026Violation(SAMPLE_ENTRIES[0])).toBe(false);
    expect(hasStdoutJsonRpcFramingOrBidirectional2026Violation(SAMPLE_ENTRIES[3])).toBe(true);
    expect(isUnpinnedEphemeralRunnerOrMissingOsSandboxWatch(SAMPLE_ENTRIES[1])).toBe(true);

    const summary = computeAiMcpStdioTransportGuardSummary({
      entries: SAMPLE_ENTRIES,
    });
    expect(summary).toEqual({
      posture: 'env-hijack-shell-spawn-or-stdout-framing-blocked',
      totalEntries: 4,
      verifiedEntryCount: 1,
      ephemeralRunnerOrSandboxWatchCount: 1,
      envHijackOrShellSpawnViolationCount: 1,
      stdoutFramingOrDirectionViolationCount: 1,
      safeToSpawnLocalStdioMcpServers: false,
    });
  });

  it('renders interactive tabs, blocks approval when env-hijack or stdout framing violations exist, and emits AIProvider telemetry', async () => {
    const onFeedback = vi.fn();
    const onQuarantine = vi.fn();
    const onEnforceSandbox = vi.fn();
    const onApprove = vi.fn();
    const onInspect = vi.fn();

    render(Horizon87McpStdioHost, {
      entries: SAMPLE_ENTRIES,
      onFeedback,
      onQuarantine,
      onEnforceSandbox,
      onApprove,
      onInspect,
    });

    const card = screen.getByTestId(
      'ai-mcp-stdio-transport-env-scrub-framing-guard-card',
    );
    expect(card.getAttribute('data-safe-to-spawn')).toBe('false');

    const approveBtn = screen.getByTestId(
      'approve-verified-mcp-stdio-subprocesses-btn',
    ) as HTMLButtonElement;
    expect(approveBtn.disabled).toBe(true);

    await fireEvent.click(
      screen.getByTestId(
        'inspect-mcp-stdio-transport-entry-block-env-ld-preload-shell',
      ),
    );
    expect(onInspect).toHaveBeenCalledWith(
      'block-env-ld-preload-shell',
      'mcp-sess-87',
    );

    await fireEvent.click(
      screen.getByTestId('quarantine-mcp-stdio-env-or-framing-btn'),
    );
    expect(onQuarantine).toHaveBeenCalledWith('mcp-sess-87');

    await fireEvent.click(
      screen.getByTestId('enforce-mcp-stdio-minimal-env-and-os-sandbox-btn'),
    );
    expect(onEnforceSandbox).toHaveBeenCalledWith('mcp-sess-87');

    await fireEvent.click(screen.getByRole('tab', { name: 'verified' }));
    expect(
      screen.queryByTestId(
        'inspect-mcp-stdio-transport-entry-block-env-ld-preload-shell',
      ),
    ).toBeNull();
    expect(
      screen.getByTestId(
        'inspect-mcp-stdio-transport-entry-ok-scrubbed-sandboxed',
      ),
    ).toBeTruthy();
    expect(onFeedback).toHaveBeenCalled();
  });
});
