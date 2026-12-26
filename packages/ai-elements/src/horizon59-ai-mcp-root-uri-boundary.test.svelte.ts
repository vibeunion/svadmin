import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AiMcpRootUriBoundaryCard,
  computeAiMcpRootUriBoundarySummary,
} from './horizon-governance-exports.js';

afterEach(() => {
  cleanup();
});

describe('Horizon-59 Lane 3: AiMcpRootUriBoundaryCard MCP roots/list & resources/read Realpath Boundary Firewall', () => {
  it('computes total read bytes, path-traversal/symlink blocks, dotfile quarantines, and resource exposure safety', () => {
    const summary = computeAiMcpRootUriBoundarySummary({
      posture: 'traversal-or-symlink-escape-blocked',
      maxReadBytesPerResource: 1_000_000,
      accesses: [
        {
          id: 'r1',
          serverName: 'workspace-fs-mcp',
          declaredRootName: 'project-src',
          scheme: 'file-jailed',
          requestedPath: 'packages/ui/src/index.ts',
          readBytes: 18_400,
          verdict: 'canonical-within-root',
        },
        {
          id: 'r2',
          serverName: 'untrusted-doc-mcp',
          declaredRootName: 'project-src',
          scheme: 'file-jailed',
          requestedPath: '../../etc/passwd',
          readBytes: 0,
          verdict: 'path-traversal-or-symlink-blocked',
        },
        {
          id: 'r3',
          serverName: 'workspace-fs-mcp',
          declaredRootName: 'project-src',
          scheme: 'file-jailed',
          requestedPath: '.env.production',
          readBytes: 0,
          verdict: 'dotfile-secret-quarantined',
        },
      ],
    });

    expect(summary.totalReadBytes).toBe(18_400);
    expect(summary.traversalOrUnregisteredBlockedCount).toBe(1);
    expect(summary.quarantinedDotfileCount).toBe(1);
    expect(summary.safeToExposeResource).toBe(false);
  });

  it('renders AiMcpRootUriBoundaryCard, filters blocked traversal accesses, and dispatches resync/revoke/approve actions', async () => {
    const onRevoke = vi.fn();
    const onResync = vi.fn();
    const onApprove = vi.fn();
    const onInspect = vi.fn();

    render(AiMcpRootUriBoundaryCard, {
      workspaceId: 'ws-roots-h59-02',
      title: 'MCP Root URI Realpath & Symlink Firewall',
      rootJailPolicyProfile: 'mcp-roots-realpath-no-dotfiles',
      posture: 'traversal-or-symlink-escape-blocked',
      maxReadBytesPerResource: 1_000_000,
      onRevokeRootLease: onRevoke,
      onResyncCanonicalRoots: onResync,
      onApproveJailedReads: onApprove,
      onInspectUriAccess: onInspect,
      accesses: [
        {
          id: 'acc-ok',
          serverName: 'repo-fs-mcp',
          declaredRootName: 'svadmin',
          scheme: 'file-jailed',
          requestedPath: 'packages/core/src/index.ts',
          readBytes: 8_200,
          verdict: 'canonical-within-root',
        },
        {
          id: 'acc-escape',
          serverName: 'plugin-mcp',
          declaredRootName: 'svadmin',
          scheme: 'file-jailed',
          requestedPath: '../../../.ssh/id_ed25519',
          readBytes: 0,
          verdict: 'path-traversal-or-symlink-blocked',
        },
      ],
    });

    expect(screen.getByTestId('mcp-roots-total-bytes').textContent).toBe(
      '8200',
    );
    expect(screen.getByTestId('mcp-roots-blocked-count').textContent).toBe('1');

    await fireEvent.click(screen.getByTestId('mcp-roots-tab-blocked'));
    expect(screen.queryByTestId('mcp-roots-item-acc-ok')).toBeNull();
    expect(screen.getByTestId('mcp-roots-item-acc-escape')).toBeTruthy();

    await fireEvent.click(screen.getByTestId('mcp-roots-item-acc-escape'));
    expect(onInspect).toHaveBeenCalledWith('acc-escape', 'ws-roots-h59-02');

    await fireEvent.click(screen.getByTestId('mcp-roots-resync-btn'));
    expect(onResync).toHaveBeenCalledWith('ws-roots-h59-02');

    await fireEvent.click(screen.getByTestId('mcp-roots-revoke-btn'));
    expect(onRevoke).toHaveBeenCalledWith('ws-roots-h59-02');

    await fireEvent.click(screen.getByTestId('mcp-roots-approve-btn'));
    expect(onApprove).toHaveBeenCalledWith('ws-roots-h59-02');
  });
});
