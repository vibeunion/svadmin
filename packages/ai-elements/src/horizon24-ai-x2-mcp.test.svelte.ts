import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { computeMcpFleetSummary } from './components/McpServerStatusCard.svelte';
import Horizon24AIHost from './horizon24-ai.test-host.svelte';

const currentDir = dirname(fileURLToPath(import.meta.url));
const readFile = (rel: string): string => readFileSync(join(currentDir, rel), 'utf8');

afterEach(() => {
  cleanup();
});

describe('Horizon-24 Lane 3: Zero-<style> AI Elements Closure & Pure-Tailwind McpServerStatusCard', () => {
  it('enforces zero <style> blocks and zero hardcoded color literals across all 8 cleaned/new AI components', () => {
    for (const rel of [
      './components/CopilotPanelApprovals.svelte',
      './components/CopilotPanelStyles.svelte',
      './components/CopilotPanelThreadPrompts.svelte',
      './components/MermaidCanvas.svelte',
      './components/Response.svelte',
      './components/artifact/Artifact.svelte',
      './components/model-selector/ModelSelectorLogoGroup.svelte',
      './components/McpServerStatusCard.svelte',
    ]) {
      const src = readFile(rel);
      expect(src, rel).not.toContain('<style');
      expect(src, rel).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
      expect(src, rel).not.toMatch(/\brgba?\(/iu);
    }
  });

  it('computes MCP server fleet health summaries accurately across enabled and disabled servers', () => {
    const summary = computeMcpFleetSummary([
      { id: 'a', name: 'pg', status: 'connected', toolCount: 4, resourceCount: 2 },
      { id: 'b', name: 'sentry', status: 'degraded', toolNames: ['t1', 't2'] },
      { id: 'c', name: 'disabled-srv', status: 'disconnected', enabled: false, toolCount: 10 },
    ]);

    expect(summary).toEqual({
      total: 3,
      connected: 1,
      connecting: 0,
      degraded: 1,
      disconnected: 1,
      totalTools: 6,
      totalResources: 2,
      overallStatus: 'degraded',
    });
  });

  it('renders McpServerStatusCard with AIProvider zh-CN locale, semantic slots, expandable tool drawer, reconnect, toggle, and telemetry', async () => {
    const onReconnectServer = vi.fn();
    const onToggleServer = vi.fn();
    const onFeedback = vi.fn();

    const view = render(Horizon24AIHost, {
      locale: 'zh-CN',
      onReconnectServer,
      onToggleServer,
      telemetry: { onFeedback },
      slotClasses: { tools: 'custom-tools-slot' },
    });

    const root = view.getByTestId('ai-mcp-server-status-card');
    expect(root.className).toContain('provider-mcp-root');
    expect(view.getAllByText('连接降级').length).toBeGreaterThanOrEqual(1);
    expect(view.getByTestId('ai-mcp-error-mcp-sentry').textContent).toContain('HTTP 429');

    const toolsToggle = view.getByTestId('ai-mcp-tools-toggle-mcp-postgres');
    await fireEvent.click(toolsToggle);
    const toolPills = view.getByTestId('ai-mcp-tool-pills-mcp-postgres');
    expect(toolPills.className).toContain('custom-tools-slot');
    expect(view.getByText('query_sql')).toBeTruthy();

    await fireEvent.click(view.getByTestId('ai-mcp-reconnect-mcp-sentry'));
    expect(onReconnectServer).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'mcp-sentry', name: 'sentry-telemetry' }),
    );
    expect(onFeedback).toHaveBeenCalled();

    const switchBtn = view.getByTestId('ai-mcp-switch-mcp-postgres');
    expect(switchBtn.getAttribute('aria-checked')).toBe('true');
    await fireEvent.click(switchBtn);
    expect(onToggleServer).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'mcp-postgres' }),
      false,
    );
  });
});
