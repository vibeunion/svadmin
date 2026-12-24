import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  VoiceSessionTelemetryCard,
  computeVoiceSessionSummary,
} from './index.js';

const SRC_DIR = dirname(fileURLToPath(import.meta.url));
const RAW_PALETTE_RE =
  /\b(?:bg|text|border|ring|fill|stroke)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)\b/u;
const HEX_OR_RGB_RE = /#[0-9a-fA-F]{3,8}\b|rgba?\s*\(/u;

afterEach(() => {
  cleanup();
});

describe('Horizon-36 Lane 3: Pure-Tailwind Zero-<style> VoiceSessionTelemetryCard', () => {
  it('enforces zero <style> block, zero raw Tailwind palettes, zero hardcoded #hex/rgb(), and <= 800 lines', () => {
    const src = readFileSync(
      resolve(SRC_DIR, 'components/VoiceSessionTelemetryCard.svelte'),
      'utf8',
    );
    expect(src.split('\n').length).toBeLessThanOrEqual(800);
    expect(src).not.toContain('<style');
    expect(src).not.toMatch(RAW_PALETTE_RE);
    expect(src).not.toMatch(HEX_OR_RGB_RE);
  });

  it('computes deterministic network quality classifications, TTFA averages, and VAD barge-in totals', () => {
    expect(
      computeVoiceSessionSummary({
        state: 'speaking',
        rttMs: 46,
        jitterMs: 9,
        packetLossPercent: 0.2,
        audioDurationSeconds: 135,
        turns: [
          {
            id: 't1',
            speaker: 'user',
            firstAudioByteMs: 120,
            durationSeconds: 4.2,
          },
          {
            id: 't2',
            speaker: 'assistant',
            firstAudioByteMs: 240,
            durationSeconds: 8.5,
            bargeIn: true,
          },
        ],
      }),
    ).toEqual({
      state: 'speaking',
      rttMs: 46,
      jitterMs: 9,
      packetLossPercent: 0.2,
      audioDurationSeconds: 135,
      turnCount: 2,
      bargeInCount: 1,
      avgFirstAudioByteMs: 180,
      networkQuality: 'excellent',
    });

    expect(
      computeVoiceSessionSummary({
        state: 'interrupted',
        rttMs: 390,
        jitterMs: 74,
        packetLossPercent: 4.1,
        audioDurationSeconds: 42,
        bargeInCount: 3,
      }).networkQuality,
    ).toBe('poor');
  });

  it('renders duplex turn filter tabs, network quality badge, mute toggle, and end-session callbacks', async () => {
    const onToggleMute = vi.fn();
    const onEndSession = vi.fn();

    const view = render(VoiceSessionTelemetryCard, {
      props: {
        sessionId: 'voice-rtc-36',
        title: 'Realtime Dispatch Voice Agent',
        modelId: 'gemini-live-audio',
        transport: 'webrtc',
        state: 'listening',
        rttMs: 210,
        jitterMs: 22,
        packetLossPercent: 0.4,
        audioDurationSeconds: 95,
        muted: false,
        turns: [
          {
            id: 'turn-u1',
            speaker: 'user',
            transcriptExcerpt: 'Check primary database lag',
            firstAudioByteMs: 140,
            durationSeconds: 3.1,
          },
          {
            id: 'turn-a1',
            speaker: 'assistant',
            transcriptExcerpt: 'ap-northeast-1 standby is streaming at 14ms',
            firstAudioByteMs: 260,
            durationSeconds: 5.4,
            bargeIn: true,
          },
        ],
        onToggleMute,
        onEndSession,
      },
    });

    const card = view.getByTestId('ai-voice-session-telemetry-card');
    expect(card.getAttribute('data-voice-transport')).toBe('webrtc');
    expect(card.getAttribute('data-voice-state')).toBe('listening');
    expect(view.getByTestId('ai-voice-network-quality-badge').textContent?.trim()).toBe('degraded');
    expect(view.getByTestId('ai-voice-turn-turn-u1')).toBeTruthy();
    expect(view.getByTestId('ai-voice-turn-turn-a1')).toBeTruthy();

    await fireEvent.click(view.getByTestId('ai-voice-turn-filter-barge-in'));
    expect(view.queryByTestId('ai-voice-turn-turn-u1')).toBeNull();
    expect(view.getByTestId('ai-voice-turn-turn-a1')).toBeTruthy();

    await fireEvent.click(view.getByTestId('ai-voice-mute-btn'));
    expect(onToggleMute).toHaveBeenCalledWith(true, 'voice-rtc-36');

    await fireEvent.click(view.getByTestId('ai-voice-end-btn'));
    expect(onEndSession).toHaveBeenCalledWith('voice-rtc-36');
  });
});
