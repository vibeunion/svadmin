import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import AIProvider from './components/AIProvider.svelte';
import AiMcpStatelessIssuerStateHandleGuardCard, {
  computeAiMcpStatelessIssuerStateHandleGuardSummary,
  isMixupOrUnboundStatelessMcpAuthFlow,
  type AiMcpStatelessAuthFlowAuditItem,
} from './components/AiMcpStatelessIssuerStateHandleGuardCard.svelte';
import Horizon71Host from './horizon71-mcp-stateless-iss.test-host.svelte';

function buildUri(scheme: string, host: string, path: string): string {
  return [scheme, '://', host, path].join('');
}

const LEDGER_MCP_RESOURCE = buildUri('https', 'mcp-ledger.example.org', '/mcp');
const WAREHOUSE_MCP_RESOURCE = buildUri('https', 'mcp-warehouse.example.org', '/mcp');
const BILLING_MCP_RESOURCE = buildUri('https', 'mcp-billing.example.org', '/mcp');
const HARBOR_MCP_RESOURCE = buildUri('https', 'mcp-harbor.example.org', '/mcp');

const CORE_ISSUER = buildUri('https', 'idp-core.example.org', '/oauth2');
const NEXT_ISSUER = buildUri('https', 'idp-next.example.org', '/oauth2');
const ROGUE_ISSUER = buildUri('https', 'rogue-as.example.org', '/oauth2');

const AUDITOR_PRINCIPAL = buildUri('spiffe', 'prod.example.org', '/ns/finops/sa/auditor');
const ETL_PRINCIPAL = buildUri('spiffe', 'prod.example.org', '/ns/data/sa/etl-runner');
const BILLING_PRINCIPAL = buildUri('spiffe', 'prod.example.org', '/ns/finops/sa/billing-bot');
const SCANNER_PRINCIPAL = buildUri('spiffe', 'prod.example.org', '/ns/secops/sa/scanner');
const UNTRUSTED_PRINCIPAL = buildUri('spiffe', 'prod.example.org', '/ns/ci/sa/untrusted-runner');

const VERIFIED_STATELESS_FLOW: AiMcpStatelessAuthFlowAuditItem = {
  id: 'flow-verified',
  resourceEndpointUri: LEDGER_MCP_RESOURCE,
  expectedIssuer: CORE_ISSUER,
  callbackIssParam: CORE_ISSUER,
  credentialVaultKeyScheme: 'resource-and-issuer-keyed',
  protectedResourceIssuerRotated: false,
  authenticatedPrincipalSub: AUDITOR_PRINCIPAL,
  requestStateBoundPrincipalSub: AUDITOR_PRINCIPAL,
  requestStateParallelInFlightCount: 1,
  deprecatedMcpSessionIdHeaderPresent: false,
  threatVector: 'rfc9207-iss-verified-issuer-keyed-principal-bound',
  verdict: 'stateless-iss-and-handle-verified',
};

const ROTATED_ISSUER_WATCH_FLOW: AiMcpStatelessAuthFlowAuditItem = {
  id: 'flow-rotated-watch',
  resourceEndpointUri: WAREHOUSE_MCP_RESOURCE,
  expectedIssuer: NEXT_ISSUER,
  callbackIssParam: NEXT_ISSUER,
  credentialVaultKeyScheme: 'resource-and-issuer-keyed',
  protectedResourceIssuerRotated: true,
  authenticatedPrincipalSub: ETL_PRINCIPAL,
  requestStateBoundPrincipalSub: ETL_PRINCIPAL,
  requestStateParallelInFlightCount: 1,
  deprecatedMcpSessionIdHeaderPresent: false,
  threatVector: 'issuer-rotation-reauth-watch',
  verdict: 'issuer-rotation-reauth-watch',
};

const ISS_MIXUP_AND_VAULT_LEAK_FLOW: AiMcpStatelessAuthFlowAuditItem = {
  id: 'flow-iss-mixup',
  resourceEndpointUri: BILLING_MCP_RESOURCE,
  expectedIssuer: CORE_ISSUER,
  callbackIssParam: ROGUE_ISSUER,
  credentialVaultKeyScheme: 'legacy-resource-only-keyed',
  protectedResourceIssuerRotated: true,
  authenticatedPrincipalSub: BILLING_PRINCIPAL,
  requestStateBoundPrincipalSub: BILLING_PRINCIPAL,
  requestStateParallelInFlightCount: 1,
  deprecatedMcpSessionIdHeaderPresent: false,
  threatVector: 'rfc9207-missing-or-mismatched-iss-mixup',
  verdict: 'oauth-iss-mixup-or-vault-leak-blocked',
};

const HANDLE_TAMPER_AND_PARALLEL_REUSE_FLOW: AiMcpStatelessAuthFlowAuditItem = {
  id: 'flow-handle-tamper',
  resourceEndpointUri: HARBOR_MCP_RESOURCE,
  expectedIssuer: CORE_ISSUER,
  callbackIssParam: CORE_ISSUER,
  credentialVaultKeyScheme: 'resource-and-issuer-keyed',
  protectedResourceIssuerRotated: false,
  authenticatedPrincipalSub: SCANNER_PRINCIPAL,
  requestStateBoundPrincipalSub: UNTRUSTED_PRINCIPAL,
  requestStateParallelInFlightCount: 3,
  deprecatedMcpSessionIdHeaderPresent: true,
  threatVector: 'unbound-or-parallel-reused-request-state-or-legacy-session-id',
  verdict: 'request-state-tamper-or-session-id-blocked',
};

const SAMPLE_FLOWS: readonly AiMcpStatelessAuthFlowAuditItem[] = [
  VERIFIED_STATELESS_FLOW,
  ROTATED_ISSUER_WATCH_FLOW,
  ISS_MIXUP_AND_VAULT_LEAK_FLOW,
  HANDLE_TAMPER_AND_PARALLEL_REUSE_FLOW,
];

describe('Horizon-71 AiMcpStatelessIssuerStateHandleGuardCard MCP 2026-07-28 SEP-2468 iss mix-up, SEP-2352 vault & stateless requestState firewall', () => {
  it('detects RFC 9207 iss mix-up, SEP-2352 resource-only vault leaks, cross-principal/parallel requestState reuse, and deprecated Mcp-Session-Id headers', () => {
    expect(isMixupOrUnboundStatelessMcpAuthFlow(VERIFIED_STATELESS_FLOW)).toBe(false);
    expect(isMixupOrUnboundStatelessMcpAuthFlow(ROTATED_ISSUER_WATCH_FLOW)).toBe(false);
    expect(isMixupOrUnboundStatelessMcpAuthFlow(ISS_MIXUP_AND_VAULT_LEAK_FLOW)).toBe(true);
    expect(isMixupOrUnboundStatelessMcpAuthFlow(HANDLE_TAMPER_AND_PARALLEL_REUSE_FLOW)).toBe(
      true,
    );

    expect(
      isMixupOrUnboundStatelessMcpAuthFlow({
        ...VERIFIED_STATELESS_FLOW,
        callbackIssParam: undefined,
      }),
    ).toBe(true);

    expect(
      isMixupOrUnboundStatelessMcpAuthFlow({
        ...VERIFIED_STATELESS_FLOW,
        credentialVaultKeyScheme: 'legacy-resource-only-keyed',
      }),
    ).toBe(true);

    const blockedSummary = computeAiMcpStatelessIssuerStateHandleGuardSummary({
      posture: 'iss-mixup-or-unbound-request-state-blocked',
      flows: SAMPLE_FLOWS,
    });
    expect(blockedSummary.verifiedStatelessFlowCount).toBe(1);
    expect(blockedSummary.issuerRotationWatchCount).toBe(1);
    expect(blockedSummary.blockedMixupOrHandleTamperCount).toBe(2);
    expect(blockedSummary.issuerKeyedVaultFlowCount).toBe(3);
    expect(blockedSummary.safeToAuthorizeStatelessFlows).toBe(false);

    const cleanSummary = computeAiMcpStatelessIssuerStateHandleGuardSummary({
      posture: 'stateless-iss-keyed-and-handle-principal-bound',
      flows: [VERIFIED_STATELESS_FLOW],
    });
    expect(cleanSummary.safeToAuthorizeStatelessFlows).toBe(true);
  });

  it('filters blocked/watch/verified tabs and dispatches AIProvider telemetry callbacks in zh-CN', async () => {
    expect(AIProvider).toBeTruthy();
    expect(AiMcpStatelessIssuerStateHandleGuardCard).toBeTruthy();

    const onFeedback = vi.fn();
    const onQuarantine = vi.fn();
    const onRekey = vi.fn();
    const onApprove = vi.fn();
    const onInspect = vi.fn();

    render(Horizon71Host, {
      props: {
        flows: SAMPLE_FLOWS,
        onFeedback,
        onQuarantine,
        onRekey,
        onApprove,
        onInspect,
      },
    });

    expect(screen.getByTestId('mcp-stateless-iss-posture-badge').textContent).toContain(
      'AS 混淆或未绑定 requestState 句柄已阻断',
    );
    expect(screen.getByTestId('mcp-stateless-iss-blocked-count').textContent).toBe('2');

    await fireEvent.click(screen.getByTestId('mcp-stateless-iss-tab-blocked'));
    expect(screen.queryByTestId('mcp-stateless-iss-item-flow-verified')).toBeNull();
    expect(screen.getByTestId('mcp-stateless-iss-item-flow-iss-mixup')).toBeTruthy();
    expect(screen.getByTestId('mcp-stateless-iss-item-flow-handle-tamper')).toBeTruthy();

    await fireEvent.click(screen.getByTestId('mcp-stateless-iss-item-flow-iss-mixup'));
    expect(onInspect).toHaveBeenCalledWith('flow-iss-mixup', 'mcp-sess-71');

    await fireEvent.click(screen.getByTestId('mcp-stateless-iss-quarantine-btn'));
    expect(onQuarantine).toHaveBeenCalledWith('mcp-sess-71');
    expect(onFeedback).toHaveBeenCalledWith(
      expect.objectContaining({
        component: 'AiMcpStatelessIssuerStateHandleGuardCard',
        value: 'mcp_stateless_quarantine_iss_mixup_or_tampered_handle',
        targetId: 'mcp-sess-71',
      }),
    );

    await fireEvent.click(screen.getByTestId('mcp-stateless-iss-rekey-btn'));
    expect(onRekey).toHaveBeenCalledWith('mcp-sess-71');

    await fireEvent.click(screen.getByTestId('mcp-stateless-iss-approve-btn'));
    expect(onApprove).toHaveBeenCalledWith('mcp-sess-71');
  });
});
