import { flushSync, mount, unmount } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import MessageActions from './components/MessageActions.svelte';
import {
  computePrependScrollAnchorCompensation,
  copyRichMessageToClipboard,
  resolveConversationScrollBehavior,
} from './conversation-scroll-anchor.js';

class FakeClipboardItem {
  readonly types: readonly string[];
  constructor(items: Record<string, Blob>) {
    this.types = Object.keys(items);
  }
}

describe('Horizon-10 P2: Conversation Prepend Anchor, Stream Scroll Downgrade & MessageActions (h10-9)', () => {
  it('computes 0px jump scrollHeight compensation on history prepend and downgrades smooth -> instant while streaming', () => {
    // User scrolled up reading history (wasPinnedToBottom = false), 3 older messages prepended (+420px scrollHeight)
    const prepended = computePrependScrollAnchorCompensation({
      prevFirstKey: 'msg-10',
      nextFirstKey: 'msg-7',
      prevCount: 20,
      nextCount: 23,
      prevScrollTop: 180,
      prevScrollHeight: 1600,
      nextScrollHeight: 2020,
      wasPinnedToBottom: false,
    });
    expect(prepended.didPrepend).toBe(true);
    expect(prepended.deltaHeightPx).toBe(420);
    expect(prepended.compensatedScrollTop).toBe(600);

    // Appending a new bottom message (prevFirstKey === nextFirstKey) must NOT apply prepend compensation
    const appended = computePrependScrollAnchorCompensation({
      prevFirstKey: 'msg-10',
      nextFirstKey: 'msg-10',
      prevCount: 20,
      nextCount: 21,
      prevScrollTop: 180,
      prevScrollHeight: 1600,
      nextScrollHeight: 1750,
      wasPinnedToBottom: false,
    });
    expect(appended.didPrepend).toBe(false);
    expect(appended.compensatedScrollTop).toBe(180);

    expect(
      resolveConversationScrollBehavior({ requestedBehavior: 'smooth', isStreaming: true }),
    ).toBe('instant');
    expect(
      resolveConversationScrollBehavior({
        requestedBehavior: 'smooth',
        isStreaming: false,
        prefersReducedMotion: false,
      }),
    ).toBe('smooth');
  });

  it('supports dual-MIME rich copy, feedback toggle, audio TTS state machine, subItems overflow, and edit-fork branch', async () => {
    // Mock ClipboardItem & navigator.clipboard.write
    const writeSpy = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('ClipboardItem', FakeClipboardItem);
    Object.defineProperty(globalThis.navigator, 'clipboard', {
      configurable: true,
      value: { write: writeSpy, writeText: vi.fn().mockResolvedValue(undefined) },
    });

    const directCopy = await copyRichMessageToClipboard('**Revenue**: 120k', '<strong>Revenue</strong>: 120k');
    expect(directCopy.ok).toBe(true);
    expect(directCopy.mimeTypes).toEqual(['text/plain', 'text/html']);
    expect(writeSpy).toHaveBeenCalledTimes(1);

    const host = document.createElement('div');
    document.body.appendChild(host);
    const feedbackSpy = vi.fn();
    const copySpy = vi.fn();
    const audioSpy = vi.fn();
    const forkSpy = vi.fn();
    const subClickSpy = vi.fn();

    const inst = mount(MessageActions, {
      target: host,
      props: {
        messageId: 'm-42',
        plainText: 'Initial assistant analysis',
        htmlContent: '<p>Initial assistant analysis</p>',
        showFeedback: true,
        onFeedbackChange: feedbackSpy,
        showCopy: true,
        onCopy: copySpy,
        showAudio: true,
        onAudioToggle: audioSpy,
        allowEditFork: true,
        onEditFork: forkSpy,
        subItems: [
          { key: 'export-md', label: 'Export Markdown', onClick: subClickSpy },
          { key: 'delete-turn', label: 'Delete Turn', danger: true, onClick: subClickSpy },
        ],
      },
    });
    flushSync();

    // 1. Feedback Like -> toggle off
    const likeBtn = host.querySelector<HTMLButtonElement>('[data-action="feedback-like"]');
    likeBtn?.click();
    flushSync();
    expect(feedbackSpy).toHaveBeenCalledWith('like', 'm-42');
    expect(likeBtn?.getAttribute('aria-pressed')).toBe('true');

    // 2. Rich Copy
    host.querySelector<HTMLButtonElement>('[data-action="copy-rich"]')?.click();
    await Promise.resolve();
    await Promise.resolve();
    flushSync();
    expect(copySpy).toHaveBeenCalledWith({
      plainText: 'Initial assistant analysis',
      htmlContent: '<p>Initial assistant analysis</p>',
      mimeTypes: ['text/plain', 'text/html'],
    });

    // 3. Audio TTS toggle
    const audioBtn = host.querySelector<HTMLButtonElement>('[data-action="audio-tts"]');
    expect(audioBtn?.getAttribute('data-audio-status')).toBe('idle');
    audioBtn?.click();
    await Promise.resolve();
    flushSync();
    expect(audioSpy).toHaveBeenCalledWith('playing');
    expect(audioBtn?.getAttribute('data-audio-status')).toBe('playing');

    // 4. Overflow subItems menu
    host.querySelector<HTMLButtonElement>('[data-action="overflow-trigger"]')?.click();
    flushSync();
    host.querySelector<HTMLButtonElement>('[data-sub-action="export-md"]')?.click();
    flushSync();
    expect(subClickSpy).toHaveBeenCalledWith('export-md');

    // 5. Edit & Fork branch
    host.querySelector<HTMLButtonElement>('[data-action="edit-fork"]')?.click();
    flushSync();
    const textarea = host.querySelector<HTMLTextAreaElement>('[data-fork-textarea]');
    if (textarea) {
      textarea.value = 'Revised assistant analysis branch';
      textarea.dispatchEvent(new Event('input', { bubbles: true }));
    }
    flushSync();
    host.querySelector<HTMLButtonElement>('[data-fork-submit]')?.click();
    flushSync();
    expect(forkSpy).toHaveBeenCalledWith({
      messageId: 'm-42',
      draftText: 'Revised assistant analysis branch',
    });

    void unmount(inst);
    host.remove();
    vi.unstubAllGlobals();
  });
});
