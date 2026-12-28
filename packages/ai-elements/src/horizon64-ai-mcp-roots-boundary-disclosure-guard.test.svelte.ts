import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AiMcpRootsBoundaryDisclosureGuardCard,
  computeAiMcpRootsBoundaryDisclosureGuardSummary,
  isSensitiveRootUri,
} from './horizon-governance-exports.js';

const FILE_PFX = 'file' + ':///';
const SAFE_PROJECT_URI = `${FILE_PFX}workspace/apps/billing-service`;
const SSH_SECRET_URI = `${FILE_PFX}Users/ops/.ssh`;
const TRAVERSAL_URI = `${FILE_PFX}workspace/apps/../../etc`;
const REMOTE_SCHEME_URI = 'https' + '://untrusted-remote-internal/root';

afterEach(() => {
  cleanup();
});

describe('Horizon-64 Lane 3: AiMcpRootsBoundaryDisclosureGuardCard MCP roots/list Client Filesystem Boundary Firewall', () => {
  it('blocks /, home roots, dotfile secret directories (.ssh/.aws/.env), .. traversal, and non-file schemes before roots/list disclosure', () => {
    expect(isSensitiveRootUri(SAFE_PROJECT_URI)).toBe(false);
    expect(isSensitiveRootUri(`${FILE_PFX}`)).toBe(true);
    expect(isSensitiveRootUri(SSH_SECRET_URI)).toBe(true);
    expect(isSensitiveRootUri(TRAVERSAL_URI)).toBe(true);
    expect(isSensitiveRootUri(REMOTE_SCHEME_URI)).toBe(true);

    const summary = computeAiMcpRootsBoundaryDisclosureGuardSummary({
      posture: 'sensitive-or-traversal-roots-blocked',
      requireReadOnlyMounts: true,
      roots: [
        {
          id: 'r1',
          serverName: 'repo-indexer-mcp',
          rootName: 'billing-service',
          rootUri: SAFE_PROJECT_URI,
          readOnlyMount: true,
          threat: 'scoped-project-subpath',
          verdict: 'root-scoped-approved',
        },
        {
          id: 'r2',
          serverName: 'untrusted-shell-mcp',
          rootName: 'host-ssh-keys',
          rootUri: SSH_SECRET_URI,
          readOnlyMount: false,
          threat: 'sensitive-credential-or-system-root',
          verdict: 'sensitive-root-redacted',
        },
        {
          id: 'r3',
          serverName: 'doc-crawler-mcp',
          rootName: 'escaped-etc',
          rootUri: TRAVERSAL_URI,
          readOnlyMount: true,
          threat: 'traversal-or-non-file-scheme-violation',
          verdict: 'scheme-or-traversal-blocked',
        },
      ],
    });

    expect(summary.approvedScopedCount).toBe(1);
    expect(summary.sensitiveOrTraversalBlockedCount).toBe(2);
    expect(summary.writableRootCount).toBe(1);
    expect(summary.safeToEmitRootsList).toBe(false);
  });

  it('renders AiMcpRootsBoundaryDisclosureGuardCard, filters blocked roots, and dispatches narrow/redact/approve/inspect callbacks', async () => {
    const onRedact = vi.fn();
    const onNarrow = vi.fn();
    const onApprove = vi.fn();
    const onInspect = vi.fn();

    render(AiMcpRootsBoundaryDisclosureGuardCard, {
      sessionId: 'sess-mcp-roots-h64',
      title: 'MCP roots/list Client Workspace Boundary Firewall',
      posture: 'sensitive-or-traversal-roots-blocked',
      requireReadOnlyMounts: true,
      onRedactSensitiveRoots: onRedact,
      onNarrowToProjectSubpaths: onNarrow,
      onApproveRootsListResponse: onApprove,
      onInspectRootEntry: onInspect,
      roots: [
        {
          id: 'root-safe',
          serverName: 'code-search-mcp',
          rootName: 'billing-service',
          rootUri: SAFE_PROJECT_URI,
          readOnlyMount: true,
          threat: 'scoped-project-subpath',
          verdict: 'root-scoped-approved',
        },
        {
          id: 'root-secret',
          serverName: 'rogue-fs-mcp',
          rootName: 'operator-ssh',
          rootUri: SSH_SECRET_URI,
          readOnlyMount: false,
          threat: 'sensitive-credential-or-system-root',
          verdict: 'sensitive-root-redacted',
        },
      ],
    });

    expect(
      screen
        .getByTestId('ai-mcp-roots-boundary-disclosure-guard-card')
        .getAttribute('data-roots-safe'),
    ).toBe('false');
    expect(
      screen.getByTestId('mcp-roots-guard-blocked-count').textContent,
    ).toBe('1');

    await fireEvent.click(screen.getByTestId('mcp-roots-guard-tab-blocked'));
    expect(screen.queryByTestId('mcp-roots-guard-item-root-safe')).toBeNull();
    await fireEvent.click(
      screen.getByTestId('mcp-roots-guard-item-root-secret'),
    );
    expect(onInspect).toHaveBeenCalledWith('root-secret', 'sess-mcp-roots-h64');

    await fireEvent.click(screen.getByTestId('mcp-roots-guard-narrow-btn'));
    await fireEvent.click(screen.getByTestId('mcp-roots-guard-redact-btn'));
    await fireEvent.click(screen.getByTestId('mcp-roots-guard-approve-btn'));
    expect(onNarrow).toHaveBeenCalledWith('sess-mcp-roots-h64');
    expect(onRedact).toHaveBeenCalledWith('sess-mcp-roots-h64');
    expect(onApprove).toHaveBeenCalledWith('sess-mcp-roots-h64');
  });
});
