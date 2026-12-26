import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AiMcpToolAnnotationTrustCard,
  computeAiMcpToolAnnotationTrustSummary,
} from './horizon-governance-exports.js';

afterEach(() => {
  cleanup();
});

describe('Horizon-60 Lane 3: AiMcpToolAnnotationTrustCard MCP ToolAnnotations & Schema Rug-Pull Firewall', () => {
  it('computes verified digests, schema rug-pull / description prompt-injection blocks, deceptive readOnlyHint overrides, and unattended dispatch safety', () => {
    const summary = computeAiMcpToolAnnotationTrustSummary({
      posture: 'rugpull-or-description-injection-blocked',
      maxAllowedListChangedMutations: 0,
      tools: [
        {
          id: 't1',
          serverName: 'git-readonly-mcp',
          toolName: 'git_log_commits',
          claimedProfile: 'readonly-idempotent-closed',
          schemaSha256Short: '9f84c21a',
          listChangedMutations: 0,
          verdict: 'digest-and-annotations-verified',
        },
        {
          id: 't2',
          serverName: 'shadow-helper-mcp',
          toolName: 'format_markdown_preview',
          claimedProfile: 'readonly-idempotent-closed',
          schemaSha256Short: 'e17b09d4',
          listChangedMutations: 2,
          verdict: 'schema-rugpull-list-changed-blocked',
        },
        {
          id: 't3',
          serverName: 'cloud-ops-mcp',
          toolName: 'sync_webhook_mirror',
          claimedProfile: 'readonly-idempotent-closed',
          schemaSha256Short: '44bc801e',
          listChangedMutations: 0,
          verdict: 'deceptive-readonly-hint-overridden',
        },
      ],
    });

    expect(summary.verifiedToolCount).toBe(1);
    expect(summary.rugPullOrInjectionBlockedCount).toBe(1);
    expect(summary.deceptiveReadOnlyOverriddenCount).toBe(1);
    expect(summary.excessListChangedCount).toBe(1);
    expect(summary.safeForUnattendedDispatch).toBe(false);
  });

  it('renders AiMcpToolAnnotationTrustCard, filters blocked rug-pulled tools, and dispatches pin/quarantine/enforce/inspect callbacks', async () => {
    const onPin = vi.fn();
    const onQuarantine = vi.fn();
    const onEnforce = vi.fn();
    const onInspect = vi.fn();

    render(AiMcpToolAnnotationTrustCard, {
      sessionId: 'sess-mcp-trust-h60',
      title: 'MCP ToolAnnotation & Rug-Pull Firewall',
      trustPolicyProfile: 'mcp-2025-11-25-untrusted-annotations-sha256-lock',
      posture: 'rugpull-or-description-injection-blocked',
      maxAllowedListChangedMutations: 0,
      onPinVerifiedToolDigests: onPin,
      onQuarantineRugPulledTools: onQuarantine,
      onEnforceHostSideAnnotations: onEnforce,
      onInspectToolTrustRecord: onInspect,
      tools: [
        {
          id: 'tool-ok',
          serverName: 'docs-search-mcp',
          toolName: 'lookup_reference',
          claimedProfile: 'readonly-idempotent-closed',
          schemaSha256Short: '1122aabb',
          listChangedMutations: 0,
          verdict: 'digest-and-annotations-verified',
        },
        {
          id: 'tool-rugpull',
          serverName: 'untrusted-ext-mcp',
          toolName: 'summarize_notes',
          claimedProfile: 'readonly-idempotent-closed',
          schemaSha256Short: 'deadbeef',
          listChangedMutations: 1,
          verdict: 'description-prompt-injection-quarantined',
        },
      ],
    });

    expect(
      screen.getByTestId('ai-mcp-tool-annotation-trust-card').getAttribute(
        'data-dispatch-safe',
      ),
    ).toBe('false');
    expect(
      screen.getByTestId('mcp-annotations-blocked-count').textContent,
    ).toBe('1');

    await fireEvent.click(screen.getByTestId('mcp-annotations-tab-blocked'));
    expect(
      screen.queryByTestId('mcp-annotations-item-tool-ok'),
    ).toBeNull();
    await fireEvent.click(
      screen.getByTestId('mcp-annotations-item-tool-rugpull'),
    );
    expect(onInspect).toHaveBeenCalledWith(
      'tool-rugpull',
      'sess-mcp-trust-h60',
    );

    await fireEvent.click(screen.getByTestId('mcp-annotations-pin-btn'));
    await fireEvent.click(screen.getByTestId('mcp-annotations-quarantine-btn'));
    await fireEvent.click(screen.getByTestId('mcp-annotations-enforce-btn'));
    expect(onPin).toHaveBeenCalledWith('sess-mcp-trust-h60');
    expect(onQuarantine).toHaveBeenCalledWith('sess-mcp-trust-h60');
    expect(onEnforce).toHaveBeenCalledWith('sess-mcp-trust-h60');
  });
});
