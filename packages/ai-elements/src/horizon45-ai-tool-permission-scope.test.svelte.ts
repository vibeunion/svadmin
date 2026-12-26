import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRawSnippet, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import AIProvider from './components/AIProvider.svelte';
import AiToolPermissionScopeCard, {
  computeAiToolPermissionSummary,
  type AiToolCapabilityGrant,
} from './components/AiToolPermissionScopeCard.svelte';
import { AiToolPermissionScopeCard as BarrelAiToolPermissionScopeCard } from './index.js';

const SRC_DIR = dirname(fileURLToPath(import.meta.url));
const RAW_PALETTE_RE =
  /(?<![-\w])(?:bg|text|border|ring|fill|stroke)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)\b|(?<![-\w])(?:bg|text|border)-(?:white|black)\b/u;
const HEX_OR_RGB_RE = /#[0-9a-fA-F]{3,8}\b|rgba?\s*\(/u;

const ESCALATED_GRANTS: readonly AiToolCapabilityGrant[] = [
  {
    id: 'grant-fs-read',
    toolName: 'fs.read_workspace',
    resourceDomain: 'filesystem',
    accessLevel: 'read-only',
    scopePattern: '/workspace/packages/**',
    approvalRequired: false,
    invokedCount: 28,
    escalatedViolation: false,
    ttlRemainingSeconds: 900,
  },
  {
    id: 'grant-db-write',
    toolName: 'db.execute_migration',
    resourceDomain: 'database-sql',
    accessLevel: 'scoped-write',
    scopePattern: 'tenant_ops.audit_events',
    approvalRequired: true,
    invokedCount: 3,
    escalatedViolation: false,
    ttlRemainingSeconds: 300,
  },
  {
    id: 'grant-shell-esc',
    toolName: 'shell.run_host_exec',
    resourceDomain: 'shell-exec',
    accessLevel: 'unrestricted-admin',
    scopePattern: '* (unbounded)',
    approvalRequired: false,
    invokedCount: 1,
    escalatedViolation: true,
    ttlRemainingSeconds: 45,
  },
];

const LEAST_PRIVILEGE_GRANTS: readonly AiToolCapabilityGrant[] = [
  {
    id: 'grant-ro-1',
    toolName: 'kb.semantic_search',
    resourceDomain: 'database-sql',
    accessLevel: 'read-only',
    scopePattern: 'public.docs_embeddings',
    approvalRequired: false,
    invokedCount: 12,
    escalatedViolation: false,
    ttlRemainingSeconds: 600,
  },
];

afterEach(() => {
  cleanup();
});

describe('Horizon-45 Wave 3: Enterprise AI & MCP Least-Privilege Tool Capability Governance (AiToolPermissionScopeCard)', () => {
  it('enforces <= 800 lines, zero <style>, zero raw Tailwind palette classes, zero #hex/rgb(), and barrel export parity', () => {
    expect(BarrelAiToolPermissionScopeCard).toBe(AiToolPermissionScopeCard);

    for (const rel of [
      'components/AiToolPermissionScopeCard.svelte',
      'horizon-governance-exports.ts',
    ]) {
      const src = readFileSync(resolve(SRC_DIR, rel), 'utf8');
      expect(src.split('\n').length, `${rel} <= 800L`).toBeLessThanOrEqual(800);
      if (rel.endsWith('.svelte')) {
        expect(src, `${rel} zero <style>`).not.toContain('<style');
      }
      expect(src, `${rel} zero raw palette`).not.toMatch(RAW_PALETTE_RE);
      expect(src, `${rel} zero #hex/rgb()`).not.toMatch(HEX_OR_RGB_RE);
    }

    expect(
      computeAiToolPermissionSummary({
        posture: 'unapproved-escalation',
        grants: ESCALATED_GRANTS,
      }),
    ).toEqual({
      posture: 'unapproved-escalation',
      totalGrants: 3,
      readOnlyCount: 1,
      writeCapableCount: 2,
      unrestrictedAdminCount: 1,
      escalatedViolationCount: 1,
      leastPrivilegePercent: 66.7,
      totalInvocations: 32,
      zeroTrustCompliant: false,
    });

    expect(
      computeAiToolPermissionSummary({
        posture: 'least-privilege',
        grants: LEAST_PRIVILEGE_GRANTS,
      }).zeroTrustCompliant,
    ).toBe(true);
  });

  it('renders interactive capability filters, revoke/downgrade/export actions, and zh-CN RTL AIProvider telemetry', async () => {
    const onRevokeEscalation = vi.fn();
    const onDowngradeReadOnly = vi.fn();
    const onExportPolicyManifest = vi.fn();
    const onInspectGrant = vi.fn();

    const view = render(AiToolPermissionScopeCard, {
      props: {
        sessionId: 'sess-mcp-094',
        title: 'MCP & Tool Capability Least-Privilege Governance',
        agentRole: 'release-auditor-agent',
        posture: 'unapproved-escalation',
        grants: ESCALATED_GRANTS,
        onRevokeEscalation,
        onDowngradeReadOnly,
        onExportPolicyManifest,
        onInspectGrant,
      },
    });

    expect(view.getByTestId('ai-perm-read-only-count').textContent).toContain('1/3');
    expect(view.getByTestId('ai-perm-escalated-count').textContent).toContain('1');
    expect(view.getByTestId('ai-perm-least-privilege-pct').textContent).toContain('66.7%');

    await fireEvent.click(view.getByTestId('ai-perm-filter-escalated'));
    expect(view.queryByTestId('ai-perm-grant-grant-shell-esc')).toBeTruthy();
    expect(view.queryByTestId('ai-perm-grant-grant-fs-read')).toBeNull();

    await fireEvent.click(view.getByTestId('ai-perm-filter-write-capable'));
    expect(view.queryByTestId('ai-perm-grant-grant-db-write')).toBeTruthy();
    expect(view.queryByTestId('ai-perm-grant-grant-shell-esc')).toBeTruthy();

    await fireEvent.click(view.getByTestId('ai-perm-grant-grant-db-write'));
    expect(onInspectGrant).toHaveBeenCalledWith('grant-db-write', 'sess-mcp-094');

    await fireEvent.click(view.getByTestId('ai-perm-export-btn'));
    expect(onExportPolicyManifest).toHaveBeenCalledWith('sess-mcp-094');

    await fireEvent.click(view.getByTestId('ai-perm-downgrade-btn'));
    expect(onDowngradeReadOnly).toHaveBeenCalledWith('sess-mcp-094');

    await fireEvent.click(view.getByTestId('ai-perm-revoke-btn'));
    expect(onRevokeEscalation).toHaveBeenCalledWith('sess-mcp-094');
    view.unmount();

    const onFeedback = vi.fn();
    const onZhRevoke = vi.fn();
    const host = document.createElement('div');
    document.body.appendChild(host);
    const inst = mount(AIProvider, {
      target: host,
      props: {
        locale: 'zh-CN',
        dir: 'rtl',
        telemetry: { onFeedback },
        children: createRawSnippet(() => ({
          render: () => '<div id="perm-scope-inner"></div>',
          setup: (el) => {
            const card = mount(AiToolPermissionScopeCard, {
              target: el,
              props: {
                sessionId: 'sess-zh-minpriv',
                title: '智能体 MCP 工具最小权限与越权吊销审计',
                agentRole: 'readonly-analyst',
                posture: 'least-privilege',
                grants: LEAST_PRIVILEGE_GRANTS,
                onRevokeEscalation: onZhRevoke,
              },
            });
            return () => {
              void unmount(card);
            };
          },
        })),
      },
    });

    expect(host.textContent).toContain('最小权限合规');
    expect(
      host.querySelector('[data-testid="ai-tool-permission-scope-card"]')?.getAttribute('dir'),
    ).toBe('rtl');
    const revokeBtn = host.querySelector(
      '[data-testid="ai-perm-revoke-btn"]',
    ) as HTMLButtonElement;
    await fireEvent.click(revokeBtn);
    expect(onZhRevoke).toHaveBeenCalledWith('sess-zh-minpriv');
    expect(onFeedback).toHaveBeenCalledWith(
      expect.objectContaining({
        component: 'AiToolPermissionScopeCard',
        value: 'perm_revoke_escalation',
        targetId: 'sess-zh-minpriv',
      }),
    );
    await unmount(inst);
    host.remove();
  });
});
