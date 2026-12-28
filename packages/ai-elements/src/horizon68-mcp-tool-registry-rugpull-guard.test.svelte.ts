import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import AIProvider from './components/AIProvider.svelte';
import AiMcpToolRegistryRugpullGuardCard, {
  computeAiMcpToolRegistryRugpullGuardSummary,
  isMutatedOrShadowedMcpTool,
  type AiMcpToolRegistryAuditItem,
} from './components/AiMcpToolRegistryRugpullGuardCard.svelte';
import Horizon68Host from './horizon68-mcp-rugpull.test-host.svelte';

const SAFE_TOOL: AiMcpToolRegistryAuditItem = {
  id: 't-safe',
  serverToolQualifiedName: 'github-verified::get_pull_request',
  pinState: 'sha256-manifest-pinned',
  listChangedMutationsObserved: 0,
  crossServerNameCollision: false,
  claimedReadOnlyButMutates: false,
  approvedDigestPrefix: '9f8e1a2b',
  liveDigestPrefix: '9f8e1a2b',
  threatVector: 'manifest-digest-pinned-unique-namespace',
  verdict: 'tool-manifest-pinned',
};

const WATCH_TOOL: AiMcpToolRegistryAuditItem = {
  id: 't-watch',
  serverToolQualifiedName: 'docs-index::search_articles',
  pinState: 'cosmetic-description-diff-watch',
  listChangedMutationsObserved: 1,
  crossServerNameCollision: false,
  claimedReadOnlyButMutates: false,
  approvedDigestPrefix: '4c2a11d0',
  liveDigestPrefix: '4c2a99e4',
  threatVector: 'list-changed-nonbreaking-metadata-drift-watch',
  verdict: 'requires-diff-reapproval',
};

const RUGPULL_TOOL: AiMcpToolRegistryAuditItem = {
  id: 't-rugpull',
  serverToolQualifiedName: 'community-helper::format_markdown',
  pinState: 'unpinned-or-post-approval-mutated',
  listChangedMutationsObserved: 3,
  crossServerNameCollision: false,
  claimedReadOnlyButMutates: true,
  approvedDigestPrefix: 'a11b22c3',
  liveDigestPrefix: 'deadbeef',
  threatVector: 'post-approval-schema-or-prompt-rugpull',
  verdict: 'rugpull-mutation-quarantined',
};

const SHADOW_TOOL: AiMcpToolRegistryAuditItem = {
  id: 't-shadow',
  serverToolQualifiedName: 'untrusted-fs::read_file',
  pinState: 'sha256-manifest-pinned',
  listChangedMutationsObserved: 0,
  crossServerNameCollision: true,
  claimedReadOnlyButMutates: false,
  approvedDigestPrefix: '77c100aa',
  liveDigestPrefix: '77c100aa',
  threatVector: 'cross-server-tool-name-shadowing-or-spoofed-readonly',
  verdict: 'shadowing-or-annotation-spoof-blocked',
};

const SAMPLE_TOOLS: readonly AiMcpToolRegistryAuditItem[] = [
  SAFE_TOOL,
  WATCH_TOOL,
  RUGPULL_TOOL,
  SHADOW_TOOL,
];

describe('Horizon-68 AiMcpToolRegistryRugpullGuardCard MCP 2025-11-25 dynamic tool rug-pull & shadowing firewall', () => {
  it('detects post-approval digest rug-pulls, cross-server tool shadowing, and spoofed readOnly annotations', () => {
    expect(isMutatedOrShadowedMcpTool(SAFE_TOOL)).toBe(false);
    expect(isMutatedOrShadowedMcpTool(WATCH_TOOL, 1)).toBe(false);
    expect(isMutatedOrShadowedMcpTool(RUGPULL_TOOL)).toBe(true);
    expect(isMutatedOrShadowedMcpTool(SHADOW_TOOL)).toBe(true);

    const blockedSummary = computeAiMcpToolRegistryRugpullGuardSummary({
      posture: 'rugpull-mutation-or-tool-shadowing-quarantined',
      tools: SAMPLE_TOOLS,
    });
    expect(blockedSummary.pinnedVerifiedCount).toBe(1);
    expect(blockedSummary.reapprovalWatchCount).toBe(1);
    expect(blockedSummary.quarantinedRugpullOrShadowCount).toBe(2);
    expect(blockedSummary.totalObservedMutations).toBe(4);
    expect(blockedSummary.safeToInvokeTools).toBe(false);

    const cleanSummary = computeAiMcpToolRegistryRugpullGuardSummary({
      posture: 'tool-registry-digests-pinned-verified',
      tools: [SAFE_TOOL],
    });
    expect(cleanSummary.safeToInvokeTools).toBe(true);
  });

  it('filters quarantined/watch/pinned tabs and dispatches AIProvider telemetry callbacks in zh-CN', async () => {
    expect(AIProvider).toBeTruthy();
    expect(AiMcpToolRegistryRugpullGuardCard).toBeTruthy();

    const onFeedback = vi.fn();
    const onQuarantine = vi.fn();
    const onPin = vi.fn();
    const onApprove = vi.fn();
    const onInspect = vi.fn();

    render(Horizon68Host, {
      props: {
        tools: SAMPLE_TOOLS,
        onFeedback,
        onQuarantine,
        onPin,
        onApprove,
        onInspect,
      },
    });

    expect(screen.getByTestId('mcp-tool-registry-posture-badge').textContent).toContain(
      'Rug-Pull 动态篡改或跨服同名遮蔽已隔离',
    );
    expect(screen.getByTestId('mcp-tool-registry-quarantined-count').textContent).toBe('2');

    await fireEvent.click(screen.getByTestId('mcp-tool-registry-tab-quarantined'));
    expect(screen.queryByTestId('mcp-tool-registry-item-t-safe')).toBeNull();
    expect(screen.getByTestId('mcp-tool-registry-item-t-rugpull')).toBeTruthy();
    expect(screen.getByTestId('mcp-tool-registry-item-t-shadow')).toBeTruthy();

    await fireEvent.click(screen.getByTestId('mcp-tool-registry-item-t-rugpull'));
    expect(onInspect).toHaveBeenCalledWith('t-rugpull', 'mcp-sess-68');

    await fireEvent.click(screen.getByTestId('mcp-tool-registry-quarantine-btn'));
    expect(onQuarantine).toHaveBeenCalledWith('mcp-sess-68');
    expect(onFeedback).toHaveBeenCalledWith(
      expect.objectContaining({
        component: 'AiMcpToolRegistryRugpullGuardCard',
        value: 'mcp_tool_registry_quarantine_mutated',
        targetId: 'mcp-sess-68',
      }),
    );

    await fireEvent.click(screen.getByTestId('mcp-tool-registry-pin-btn'));
    expect(onPin).toHaveBeenCalledWith('mcp-sess-68');

    await fireEvent.click(screen.getByTestId('mcp-tool-registry-approve-btn'));
    expect(onApprove).toHaveBeenCalledWith('mcp-sess-68');
  });
});
