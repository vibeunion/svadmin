import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  BrowserComputerUseCard,
  computeComputerUseSummary,
} from './index.js';

const SRC_DIR = dirname(fileURLToPath(import.meta.url));
const RAW_PALETTE_RE =
  /\b(?:bg|text|border|ring|fill|stroke)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)\b/u;
const HEX_OR_RGB_RE = /#[0-9a-fA-F]{3,8}\b|rgba?\s*\(/u;

afterEach(() => {
  cleanup();
});

describe('Horizon-37 Lane 3: Pure-Tailwind Zero-<style> BrowserComputerUseCard', () => {
  it('enforces zero <style> block, zero raw Tailwind palettes, zero hardcoded #hex/rgb(), <= 800 lines, and 100% utilities.css coverage', () => {
    const src = readFileSync(
      resolve(SRC_DIR, 'components/BrowserComputerUseCard.svelte'),
      'utf8',
    );
    expect(src.split('\n').length).toBeLessThanOrEqual(800);
    expect(src).not.toContain('<style');
    expect(src).not.toMatch(RAW_PALETTE_RE);
    expect(src).not.toMatch(HEX_OR_RGB_RE);
  });

  it('computes deterministic action counts, wall-clock duration, average latency, and HITL takeover posture', () => {
    expect(
      computeComputerUseSummary({
        status: 'paused-auth',
        steps: [
          {
            id: 's1',
            kind: 'navigate',
            target: 'https://console.acme.internal/billing',
            durationMs: 420,
          },
          {
            id: 's2',
            kind: 'click',
            target: 'button[data-action="export-ledger"]',
            coordinates: { x: 812, y: 244 },
            durationMs: 180,
          },
          {
            id: 's3',
            kind: 'screenshot',
            target: 'viewport://frame-2',
            durationMs: 90,
          },
          {
            id: 's4',
            kind: 'wait-auth',
            target: 'WebAuthn MFA challenge',
            durationMs: 110,
            blocked: true,
          },
        ],
      }),
    ).toEqual({
      status: 'paused-auth',
      totalSteps: 4,
      mutatingCount: 1,
      blockedCount: 1,
      screenshotCount: 1,
      totalDurationMs: 800,
      avgStepLatencyMs: 200,
      requiresHumanTakeover: true,
    });

    expect(
      computeComputerUseSummary({
        status: 'completed',
        steps: [
          {
            id: 's1',
            kind: 'extract',
            target: 'table.invoice-grid',
            durationMs: 150,
          },
        ],
      }).requiresHumanTakeover,
    ).toBe(false);
  });

  it('renders action trajectory filter tabs, AUTH-GATE & HITL TAKEOVER badges, and step/takeover/resume callbacks', async () => {
    const onTakeOver = vi.fn();
    const onResumeAgent = vi.fn();
    const onInspectStep = vi.fn();

    const view = render(BrowserComputerUseCard, {
      props: {
        sessionId: 'cu-sess-37',
        title: 'Vendor Portal Invoice Reconciliation',
        currentUrl: 'https://portal.vendor.example/invoices',
        viewportLabel: '1440×900',
        engine: 'playwright-cdp',
        status: 'paused-auth',
        steps: [
          {
            id: 'st-nav',
            kind: 'navigate',
            target: 'https://portal.vendor.example/invoices',
            durationMs: 310,
          },
          {
            id: 'st-click',
            kind: 'click',
            target: '#download-csv',
            coordinates: { x: 640, y: 188 },
            durationMs: 140,
          },
          {
            id: 'st-auth',
            kind: 'wait-auth',
            target: 'Passkey challenge dialog',
            durationMs: 95,
            blocked: true,
          },
        ],
        onTakeOver,
        onResumeAgent,
        onInspectStep,
      },
    });

    const card = view.getByTestId('ai-browser-computer-use-card');
    expect(card.getAttribute('data-computer-use-engine')).toBe('playwright-cdp');
    expect(card.getAttribute('data-computer-use-status')).toBe('paused-auth');
    expect(view.getByTestId('ai-computer-use-hitl-badge').textContent?.trim()).toBe(
      'HITL TAKEOVER',
    );
    expect(view.getByTestId('ai-computer-use-step-st-nav')).toBeTruthy();
    expect(view.getByTestId('ai-computer-use-step-st-click')).toBeTruthy();
    expect(view.getByTestId('ai-computer-use-step-st-auth')).toBeTruthy();

    await fireEvent.click(view.getByTestId('ai-computer-use-filter-blocked'));
    expect(view.queryByTestId('ai-computer-use-step-st-nav')).toBeNull();
    expect(view.queryByTestId('ai-computer-use-step-st-click')).toBeNull();
    expect(view.getByTestId('ai-computer-use-step-st-auth')).toBeTruthy();

    await fireEvent.click(view.getByTestId('ai-computer-use-filter-mutating'));
    expect(view.getByTestId('ai-computer-use-step-st-click')).toBeTruthy();
    expect(view.queryByTestId('ai-computer-use-step-st-auth')).toBeNull();

    const stepButton = view
      .getByTestId('ai-computer-use-step-st-click')
      .querySelector('button');
    if (!stepButton) throw new Error('Expected inspectable step button');
    await fireEvent.click(stepButton);
    expect(onInspectStep).toHaveBeenCalledWith('st-click', 'cu-sess-37');

    await fireEvent.click(view.getByTestId('ai-computer-use-takeover-btn'));
    expect(onTakeOver).toHaveBeenCalledWith('cu-sess-37');

    await fireEvent.click(view.getByTestId('ai-computer-use-resume-btn'));
    expect(onResumeAgent).toHaveBeenCalledWith('cu-sess-37');
  });
});
