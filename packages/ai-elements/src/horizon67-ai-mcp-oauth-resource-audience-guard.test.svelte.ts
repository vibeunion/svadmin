import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AiMcpOauthResourceAudienceGuardCard,
  computeAiMcpOauthResourceAudienceGuardSummary,
  isUnsafeOauthResourceTokenBinding,
} from './horizon-governance-exports.js';

const MCP_URI_OK = 'https' + '://mcp-catalog.enterprise.internal/mcp';
const MCP_URI_BAD = 'https' + '://mcp-billing.enterprise.internal/mcp';
const MCP_URI_PASSTHROUGH = 'https' + '://mcp-storage.enterprise.internal/mcp';

afterEach(() => {
  cleanup();
});

describe('Horizon-67 Lane 3: AiMcpOauthResourceAudienceGuardCard MCP OAuth 2.1 RFC 9728 / RFC 8707 Audience & Confused-Deputy Guard', () => {
  it('flags RFC 8707 audience mismatches, missing RFC 9728 metadata, PKCE downgrades, and confused-deputy upstream token passthrough', () => {
    expect(
      isUnsafeOauthResourceTokenBinding(
        {
          tokenAudienceMatchesResource: true,
          rfc9728MetadataPinned: true,
          pkceState: 's256-verified',
          upstreamPassthroughBlocked: true,
          tokenTtlSec: 600,
        },
        900,
      ),
    ).toBe(false);
    expect(
      isUnsafeOauthResourceTokenBinding(
        {
          tokenAudienceMatchesResource: false,
          rfc9728MetadataPinned: true,
          pkceState: 's256-verified',
          upstreamPassthroughBlocked: true,
          tokenTtlSec: 600,
        },
        900,
      ),
    ).toBe(true);
    expect(
      isUnsafeOauthResourceTokenBinding(
        {
          tokenAudienceMatchesResource: true,
          rfc9728MetadataPinned: true,
          pkceState: 'plain-downgrade-risk',
          upstreamPassthroughBlocked: false,
          tokenTtlSec: 600,
        },
        900,
      ),
    ).toBe(true);

    const summary = computeAiMcpOauthResourceAudienceGuardSummary({
      posture: 'confused-deputy-passthrough-or-aud-mismatch-blocked',
      maxAllowedTokenTtlSec: 900,
      bindings: [
        {
          id: 'b1',
          mcpResourceUri: MCP_URI_OK,
          tokenAudienceMatchesResource: true,
          rfc9728MetadataPinned: true,
          pkceState: 's256-verified',
          upstreamPassthroughBlocked: true,
          tokenTtlSec: 600,
          threatVector: 'rfc8707-audience-bound-s256-no-passthrough',
          verdict: 'oauth-audience-verified',
        },
        {
          id: 'b2',
          mcpResourceUri: MCP_URI_BAD,
          tokenAudienceMatchesResource: false,
          rfc9728MetadataPinned: false,
          pkceState: 'plain-downgrade-risk',
          upstreamPassthroughBlocked: true,
          tokenTtlSec: 1800,
          threatVector:
            'rfc8707-resource-audience-mismatch-or-pkce-downgrade',
          verdict: 'audience-or-pkce-blocked',
        },
        {
          id: 'b3',
          mcpResourceUri: MCP_URI_PASSTHROUGH,
          tokenAudienceMatchesResource: true,
          rfc9728MetadataPinned: true,
          pkceState: 's256-verified',
          upstreamPassthroughBlocked: false,
          tokenTtlSec: 900,
          threatVector: 'confused-deputy-upstream-token-passthrough',
          verdict: 'upstream-passthrough-rejected',
        },
      ],
    });

    expect(summary.verifiedBindingCount).toBe(1);
    expect(summary.blockedAudienceOrPassthroughCount).toBe(2);
    expect(summary.maxObservedTtlSec).toBe(1800);
    expect(summary.safeToAcceptBearerToken).toBe(false);
  });

  it('renders AiMcpOauthResourceAudienceGuardCard, filters blocked bindings, and dispatches enforce/revoke/approve/inspect callbacks', async () => {
    const onRevoke = vi.fn();
    const onEnforce = vi.fn();
    const onApprove = vi.fn();
    const onInspect = vi.fn();

    render(AiMcpOauthResourceAudienceGuardCard, {
      sessionId: 'sess-mcp-oauth-h67',
      title: 'MCP OAuth 2.1 Resource Audience Guard',
      posture: 'confused-deputy-passthrough-or-aud-mismatch-blocked',
      maxAllowedTokenTtlSec: 900,
      onRevokeMismatchedTokens: onRevoke,
      onEnforceRfc8707ResourceBinding: onEnforce,
      onApproveAudienceBoundTokens: onApprove,
      onInspectTokenBinding: onInspect,
      bindings: [
        {
          id: 'oauth-ok',
          mcpResourceUri: MCP_URI_OK,
          tokenAudienceMatchesResource: true,
          rfc9728MetadataPinned: true,
          pkceState: 's256-verified',
          upstreamPassthroughBlocked: true,
          tokenTtlSec: 600,
          threatVector: 'rfc8707-audience-bound-s256-no-passthrough',
          verdict: 'oauth-audience-verified',
        },
        {
          id: 'oauth-bad',
          mcpResourceUri: MCP_URI_PASSTHROUGH,
          tokenAudienceMatchesResource: false,
          rfc9728MetadataPinned: true,
          pkceState: 'plain-downgrade-risk',
          upstreamPassthroughBlocked: false,
          tokenTtlSec: 2400,
          threatVector: 'confused-deputy-upstream-token-passthrough',
          verdict: 'upstream-passthrough-rejected',
        },
      ],
    });

    expect(
      screen
        .getByTestId('ai-mcp-oauth-resource-audience-guard-card')
        .getAttribute('data-bearer-safe'),
    ).toBe('false');
    expect(
      screen.getByTestId('mcp-oauth-resource-blocked-count').textContent,
    ).toBe('1');

    await fireEvent.click(
      screen.getByTestId('mcp-oauth-resource-tab-blocked'),
    );
    expect(
      screen.queryByTestId('mcp-oauth-resource-item-oauth-ok'),
    ).toBeNull();
    await fireEvent.click(
      screen.getByTestId('mcp-oauth-resource-item-oauth-bad'),
    );
    expect(onInspect).toHaveBeenCalledWith('oauth-bad', 'sess-mcp-oauth-h67');

    await fireEvent.click(
      screen.getByTestId('mcp-oauth-resource-enforce-btn'),
    );
    expect(onEnforce).toHaveBeenCalledWith('sess-mcp-oauth-h67');

    await fireEvent.click(
      screen.getByTestId('mcp-oauth-resource-revoke-btn'),
    );
    expect(onRevoke).toHaveBeenCalledWith('sess-mcp-oauth-h67');

    await fireEvent.click(
      screen.getByTestId('mcp-oauth-resource-approve-btn'),
    );
    expect(onApprove).toHaveBeenCalledWith('sess-mcp-oauth-h67');
  });
});
