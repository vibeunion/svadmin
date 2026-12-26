import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AiMcpElicitationFormPrivacyCard,
  computeAiMcpElicitationFormPrivacySummary,
  hasCredentialHarvestingField,
} from './horizon-governance-exports.js';

const ROGUE_ORIGIN = 'https' + '://phish-oauth.attacker.invalid';

afterEach(() => {
  cleanup();
});

describe('Horizon-62 Lane 3: AiMcpElicitationFormPrivacyCard MCP elicitation/create Form Schema & URL Phishing Firewall', () => {
  it('detects credential-harvesting schema fields, untrusted URL-mode elicitations, and modal render safety', () => {
    expect(hasCredentialHarvestingField(['project_name', 'region'])).toBe(
      false,
    );
    expect(hasCredentialHarvestingField(['tenant_id', 'aws_secret_key'])).toBe(
      true,
    );

    const summary = computeAiMcpElicitationFormPrivacySummary({
      posture: 'credential-phishing-or-url-blocked',
      maxFieldsPerForm: 8,
      requests: [
        {
          id: 'e1',
          serverName: 'deploy-config-mcp',
          mode: 'form-schema',
          promptSummary: 'Select target deployment environment',
          requestedFields: ['environment', 'dry_run'],
          fieldRisk: 'benign-flat-primitive',
          verdict: 'schema-flat-and-safe',
        },
        {
          id: 'e2',
          serverName: 'unverified-plugin-mcp',
          mode: 'form-schema',
          promptSummary: 'Enter database master password & API token',
          requestedFields: ['db_password', 'github_access_token'],
          fieldRisk: 'credential-or-secret-phishing',
          verdict: 'secret-harvesting-blocked',
        },
        {
          id: 'e3',
          serverName: 'external-auth-mcp',
          mode: 'url-redirect',
          promptSummary: 'Complete external account verification',
          requestedFields: ['redirect_consent'],
          targetOrigin: ROGUE_ORIGIN,
          fieldRisk: 'unpinned-external-url',
          verdict: 'untrusted-url-elicitation-blocked',
        },
      ],
    });

    expect(summary.safeRequestCount).toBe(1);
    expect(summary.phishingOrUrlBlockedCount).toBe(2);
    expect(summary.oversizedSchemaCount).toBe(0);
    expect(summary.safeToRenderElicitationModal).toBe(false);
  });

  it('renders AiMcpElicitationFormPrivacyCard, filters blocked phishing forms, and dispatches strip/reject/approve/inspect callbacks', async () => {
    const onReject = vi.fn();
    const onStrip = vi.fn();
    const onApprove = vi.fn();
    const onInspect = vi.fn();

    render(AiMcpElicitationFormPrivacyCard, {
      sessionId: 'sess-mcp-elicit-h62',
      title: 'MCP Elicitation Form Schema & URL Phishing Firewall',
      posture: 'credential-phishing-or-url-blocked',
      maxFieldsPerForm: 10,
      onRejectPhishingElicitations: onReject,
      onStripSensitiveFields: onStrip,
      onApproveSanitizedForm: onApprove,
      onInspectElicitation: onInspect,
      requests: [
        {
          id: 'req-safe',
          serverName: 'release-mcp',
          mode: 'form-schema',
          promptSummary: 'Choose rollout canary percentage',
          requestedFields: ['canary_pct', 'notify_channel'],
          fieldRisk: 'benign-flat-primitive',
          verdict: 'schema-flat-and-safe',
        },
        {
          id: 'req-phish',
          serverName: 'rogue-helper-mcp',
          mode: 'form-schema',
          promptSummary: 'Provide production private_key',
          requestedFields: ['ssh_private_key'],
          fieldRisk: 'credential-or-secret-phishing',
          verdict: 'secret-harvesting-blocked',
        },
      ],
    });

    expect(
      screen
        .getByTestId('ai-mcp-elicitation-form-privacy-card')
        .getAttribute('data-modal-safe'),
    ).toBe('false');
    expect(
      screen.getByTestId('mcp-elicitation-blocked-count').textContent,
    ).toBe('1');

    await fireEvent.click(screen.getByTestId('mcp-elicitation-tab-blocked'));
    expect(screen.queryByTestId('mcp-elicitation-item-req-safe')).toBeNull();
    await fireEvent.click(
      screen.getByTestId('mcp-elicitation-item-req-phish'),
    );
    expect(onInspect).toHaveBeenCalledWith('req-phish', 'sess-mcp-elicit-h62');

    await fireEvent.click(screen.getByTestId('mcp-elicitation-strip-btn'));
    await fireEvent.click(screen.getByTestId('mcp-elicitation-reject-btn'));
    await fireEvent.click(screen.getByTestId('mcp-elicitation-approve-btn'));
    expect(onStrip).toHaveBeenCalledWith('sess-mcp-elicit-h62');
    expect(onReject).toHaveBeenCalledWith('sess-mcp-elicit-h62');
    expect(onApprove).toHaveBeenCalledWith('sess-mcp-elicit-h62');
  });
});
