import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import AttachmentsDropZone from './components/AttachmentsDropZone.svelte';
import CopilotConversationsDrawer from './components/CopilotConversationsDrawer.svelte';
import Horizon15ProviderHost from './horizon15-provider.test-host.svelte';
import {
  createAIChatStore,
  createAIConversationsStore,
  type CopilotBranchedTurn,
  type CopilotConversationSession,
} from './index.js';

afterEach(() => cleanup());

function sseStream(lines: readonly string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  const payload = lines.map((line) => `${line}\n\n`).join('');
  return new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(encoder.encode(payload));
      controller.close();
    },
  });
}

function dragEvent(type: string, dataTransfer: unknown): Event {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'dataTransfer', { value: dataTransfer, configurable: true });
  return event;
}

function makeTurn(
  id: string,
  prompt: string,
  text: string,
  openUIProgram?: string,
): CopilotBranchedTurn {
  return {
    id,
    attachments: [],
    activeBranchIndex: 0,
    branches: [
      {
        branchId: `${id}-b1`,
        requestId: `${id}-r1`,
        prompt,
        text,
        status: 'complete',
        ...(openUIProgram ? { openUIProgram } : {}),
      },
    ],
  };
}

describe('Horizon-15 Lane 3 (h15-9): AIProvider + CopilotConversationsDrawer closure', () => {
  it('injects zh-CN/en-US locale messages, semantic classNames, and mod+enter submit mode into Sender', async () => {
    const onSubmit = vi.fn();
    const onSwitch = vi.fn();
    render(Horizon15ProviderHost, {
      props: {
        locale: 'zh-CN',
        submitMode: 'mod+enter',
        classNames: {
          Sender: {
            root: 'h15-sender-root',
            textarea: 'h15-sender-textarea',
          },
        },
        onSubmit,
        onSwitch,
      },
    });

    const textarea = screen.getByLabelText('输入消息…') as HTMLTextAreaElement;
    expect(textarea.getAttribute('placeholder')).toBe('输入消息…');
    expect(screen.getByTestId('sender').classList.contains('h15-sender-root')).toBe(true);
    expect(screen.getByTestId('sender').getAttribute('data-svadmin-component')).toBe('Sender');
    expect(textarea.classList.contains('h15-sender-textarea')).toBe(true);

    await fireEvent.input(textarea, { target: { value: '生成指标卡' } });
    await fireEvent.keyDown(textarea, { key: 'Enter' });
    expect(onSubmit).not.toHaveBeenCalled();
    await fireEvent.keyDown(textarea, { key: 'Enter', metaKey: true });
    expect(onSubmit).toHaveBeenCalledWith('生成指标卡');

    cleanup();
    render(Horizon15ProviderHost, { props: { locale: 'en-US', submitMode: 'enter' } });
    expect((screen.getByLabelText('Type a message…') as HTMLTextAreaElement).getAttribute('placeholder')).toBe(
      'Type a message…',
    );
  });

  it('pins/unpins sessions to top, commits/cancels inline rename, and exports Markdown/JSON', async () => {
    const now = 1_760_000_000_000;
    const dayMs = 86_400_000;
    const sessions: CopilotConversationSession[] = [
      {
        id: 's-new',
        title: 'Newest session',
        createdAt: now - 1000,
        updatedAt: now - 1000,
        turns: [
          makeTurn(
            't1',
            'Build ops surface',
            'Here is your surface',
            'root = Surface("ops", "Ops", [], [])',
          ),
        ],
      },
      {
        id: 's-old',
        title: 'Older session',
        createdAt: now - dayMs,
        updatedAt: now - dayMs,
        turns: [],
      },
    ];
    const onTogglePinSession = vi.fn();
    const onRenameSession = vi.fn();
    const onExportSession = vi.fn();

    render(CopilotConversationsDrawer, {
      props: {
        sessions,
        activeSessionId: 's-new',
        nowMs: now,
        onSelectSession: vi.fn(),
        onNewSession: vi.fn(),
        onDeleteSession: vi.fn(),
        onTogglePinSession,
        onRenameSession,
        onExportSession,
      },
    });

    await fireEvent.click(screen.getByTestId('copilot-session-pin-s-old'));
    expect(onTogglePinSession).toHaveBeenCalledWith('s-old');
    expect(screen.getByTestId('copilot-session-pinned-badge-s-old')).toBeTruthy();
    const pinnedItems = screen.getAllByTestId(/^copilot-session-item-/u);
    expect(pinnedItems[0]?.getAttribute('data-testid')).toBe('copilot-session-item-s-old');

    await fireEvent.click(screen.getByTestId('copilot-session-pin-s-old'));
    expect(onTogglePinSession).toHaveBeenCalledTimes(2);
    expect(screen.queryByTestId('copilot-session-pinned-badge-s-old')).toBeNull();

    await fireEvent.click(screen.getByTestId('copilot-session-rename-s-new'));
    const renameInput = screen.getByTestId('copilot-session-rename-input-s-new') as HTMLInputElement;
    await fireEvent.input(renameInput, { target: { value: 'Renamed session' } });
    await fireEvent.keyDown(renameInput, { key: 'Enter' });
    expect(onRenameSession).toHaveBeenCalledWith('s-new', 'Renamed session');
    expect(screen.getByTestId('copilot-session-item-s-new').textContent).toContain('Renamed session');

    await fireEvent.click(screen.getByTestId('copilot-session-rename-s-new'));
    const cancelInput = screen.getByTestId('copilot-session-rename-input-s-new') as HTMLInputElement;
    await fireEvent.input(cancelInput, { target: { value: 'Should not save' } });
    await fireEvent.keyDown(cancelInput, { key: 'Escape' });
    expect(onRenameSession).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('copilot-session-item-s-new').textContent).toContain('Renamed session');

    await fireEvent.click(screen.getByTestId('copilot-session-export-s-new'));
    expect(onExportSession).toHaveBeenCalledTimes(1);
    const markdownCall = onExportSession.mock.calls[0];
    expect(markdownCall?.[0]).toBe('s-new');
    expect(markdownCall?.[1]).toBe('markdown');
    const markdown = String(markdownCall?.[2] ?? '');
    expect(markdown).toContain('# Renamed session');
    expect(markdown).toContain('Build ops surface');
    expect(markdown).toContain('```openui');
    expect(markdown).toContain('root = Surface("ops", "Ops", [], [])');

    await fireEvent.click(screen.getByTestId('copilot-session-export-json-s-new'));
    expect(onExportSession).toHaveBeenCalledTimes(2);
    const jsonCall = onExportSession.mock.calls[1];
    expect(jsonCall?.[1]).toBe('json');
    const parsed = JSON.parse(String(jsonCall?.[2] ?? '{}')) as {
      id: string;
      turns: unknown[];
    };
    expect(parsed.id).toBe('s-new');
    expect(parsed.turns).toHaveLength(1);
  });
});

describe('Horizon-15 Lane 3 (h15-10): headless SDK stores, 4-slot Sender & AttachmentsDropZone', () => {
  it('streams multi-vendor DeepSeek chunks through createAIChatStore, computes telemetry, extracts artifacts and forks branches', async () => {
    let clock = 1000;
    const store = createAIChatStore({
      vendor: 'deepseek',
      pricingConfig: {
        '*': { inputPerMillion: 2, outputPerMillion: 10, cachedInputPerMillion: 0.5 },
      },
      now: () => {
        const current = clock;
        clock += 120;
        return current;
      },
      stream: (input) => {
        if (input.prompt.toLowerCase().includes('fork')) {
          return sseStream([
            `data: ${JSON.stringify({ model: 'deepseek-reasoner', choices: [{ delta: { content: 'Forked response' } }] })}`,
            'data: [DONE]',
          ]);
        }
        const content = [
          'Here is the component:',
          '```tsx title="Card.tsx"',
          'export const Card = () => <div>ok</div>;',
          '```',
        ].join('\n');
        return sseStream([
          `data: ${JSON.stringify({ model: 'deepseek-reasoner', choices: [{ delta: { reasoning_content: 'Plan the artifact' } }] })}`,
          `data: ${JSON.stringify({ model: 'deepseek-reasoner', choices: [{ delta: { content } }] })}`,
          `data: ${JSON.stringify({ model: 'deepseek-reasoner', choices: [], usage: { prompt_tokens: 1000, completion_tokens: 420, prompt_cache_hit_tokens: 780 } })}`,
          'data: [DONE]',
        ]);
      },
    });

    const firstTurn = await store.send('Draw a card component');
    expect(store.streaming).toBe(false);
    expect(store.error).toBeNull();
    expect(store.activeTurnCount).toBe(1);
    expect(firstTurn?.branches[0]?.text).toContain('Card.tsx');
    expect(firstTurn?.branches[0]?.thoughtNodes?.[0]?.description).toContain('Plan the artifact');
    expect(store.telemetry?.inputTokens).toBe(1000);
    expect(store.telemetry?.outputTokens).toBe(420);
    expect(store.telemetry?.cachedInputTokens).toBe(780);
    expect(store.telemetry?.estimatedCostUsd).toBeCloseTo(0.00503, 6);
    expect(store.telemetry?.vendor).toBe('deepseek');
    expect(store.artifacts).toHaveLength(1);
    expect(store.artifacts[0]?.title).toBe('Card.tsx');

    const turnId = firstTurn?.id ?? '';
    const forked = await store.editAndBranch(turnId, 'Fork the card prompt');
    expect(forked?.branches).toHaveLength(2);
    expect(forked?.activeBranchIndex).toBe(1);
    expect(forked?.branches[0]?.prompt).toBe('Draw a card component');
    expect(forked?.branches[1]?.prompt).toBe('Fork the card prompt');
    expect(forked?.branches[1]?.text).toBe('Forked response');
    expect(store.switchBranch(turnId, 0)).toBe(true);
    expect(store.turns[0]?.activeBranchIndex).toBe(0);

    const regenerated = await store.regenerate(turnId);
    expect(regenerated?.branches).toHaveLength(3);
    expect(regenerated?.activeBranchIndex).toBe(2);
    expect(store.artifacts.some((artifact) => artifact.title === 'Card.tsx')).toBe(true);

    store.reset();
    expect(store.turns).toHaveLength(0);
    expect(store.telemetry).toBeNull();
  });

  it('manages CRUD, pin, rename, export and scoped persistence in createAIConversationsStore', () => {
    const backing = new Map<string, string>();
    const storage = {
      getItem: (key: string) => backing.get(key) ?? null,
      setItem: (key: string, value: string) => {
        backing.set(key, value);
      },
    };
    const scopeKey = `h15-store-${Date.now()}`;
    let tick = 1_760_000_000_000;
    const store = createAIConversationsStore({
      scopeKey,
      storage,
      now: () => {
        tick += 10;
        return tick;
      },
    });

    const firstId = store.sessions[0]?.id ?? '';
    expect(firstId.length).toBeGreaterThan(0);
    expect(store.activeSession?.id).toBe(firstId);

    const secondId = store.createSession('Second session');
    expect(store.sessions).toHaveLength(2);
    expect(store.activeSessionId).toBe(secondId);
    expect(store.activeSession?.title).toBe('Second session');

    store.renameSession(firstId, 'First renamed');
    expect(store.sessions.find((session) => session.id === firstId)?.title).toBe('First renamed');

    store.togglePin(firstId);
    expect(store.sessions.find((session) => session.id === firstId)?.pinned).toBe(true);
    expect(store.sessions[0]?.id).toBe(firstId);
    expect(store.groups[0]?.key).toBe('pinned');

    const markdown = store.exportSession(firstId, 'markdown');
    expect(markdown).toContain('# First renamed');
    const json = JSON.parse(store.exportSession(firstId, 'json')) as { id: string };
    expect(json.id).toBe(firstId);

    expect(store.selectSession(secondId)).toBe(true);
    expect(store.activeSessionId).toBe(secondId);
    expect(store.deleteSession(secondId)).toBe(true);
    expect(store.sessions).toHaveLength(1);
    expect(store.activeSessionId).toBe(firstId);

    const restored = createAIConversationsStore({ scopeKey, storage });
    expect(restored.sessions).toHaveLength(1);
    expect(restored.sessions[0]?.id).toBe(firstId);
    expect(restored.sessions[0]?.title).toBe('First renamed');
    expect(restored.sessions[0]?.pinned).toBe(true);
  });

  it('renders 4-slot Sender with SenderSwitch and captures filtered drag-and-drop files in AttachmentsDropZone', async () => {
    const onSubmit = vi.fn();
    const onSwitch = vi.fn();
    render(Horizon15ProviderHost, {
      props: { locale: 'en-US', headerOpen: true, onSubmit, onSwitch },
    });

    expect(screen.getByTestId('sender-header-slot')).toBeTruthy();
    expect(screen.getByTestId('sender-prefix-slot')).toBeTruthy();
    expect(screen.getByTestId('sender-suffix-slot')).toBeTruthy();
    expect(screen.getByTestId('sender-footer')).toBeTruthy();

    const toggle = screen.getByTestId('sender-switch');
    expect(toggle.getAttribute('aria-checked')).toBe('false');
    await fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-checked')).toBe('true');
    expect(toggle.textContent).toContain('Deep Think');
    expect(onSwitch).toHaveBeenCalledWith(true);

    await fireEvent.click(screen.getByTestId('sender-header-toggle'));
    await waitFor(() => expect(screen.queryByTestId('sender-header')).toBeNull());

    cleanup();
    const onDropFiles = vi.fn();
    render(AttachmentsDropZone, {
      props: {
        accept: '.png,image/*',
        maxCount: 1,
        maxSizeBytes: 100,
        onDropFiles,
      },
    });

    const root = screen.getByTestId('attachments-drop-zone');
    const okFile = new File(['ok'], 'shot.png', { type: 'image/png' });
    const txtFile = new File(['txt'], 'notes.txt', { type: 'text/plain' });
    const oversized = new File(['x'.repeat(400)], 'large.png', { type: 'image/png' });
    const dataTransfer = {
      files: [txtFile, oversized, okFile],
      types: ['Files'],
      dropEffect: '',
    };

    await fireEvent(root, dragEvent('dragenter', dataTransfer));
    expect(screen.getByTestId('attachments-drop-mask')).toBeTruthy();
    await fireEvent(root, dragEvent('dragover', dataTransfer));
    await fireEvent(root, dragEvent('drop', dataTransfer));

    expect(onDropFiles).toHaveBeenCalledTimes(1);
    const dropped = onDropFiles.mock.calls[0]?.[0] as File[] | undefined;
    expect(dropped).toHaveLength(1);
    expect(dropped?.[0]?.name).toBe('shot.png');
    expect(screen.queryByTestId('attachments-drop-mask')).toBeNull();
  });
});
