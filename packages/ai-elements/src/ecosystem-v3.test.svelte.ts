import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ChatMessage, ChatProvider } from '@svadmin/core';
import { AI_WORKSPACE_STABLE_CAPABILITIES } from './ai-workspace-contract.js';
import { createChatSession } from './chat-session.svelte.js';
import ChatDialog, { type ChatDialogSurfaceCanvasContext } from './components/ChatDialog.svelte';
import { createMessage } from './contracts.js';
import { splitInlineSurfaceDslSegments } from './inline-surface-dsl.js';
import { createAgentTaskOrchestrator } from './task-orchestrator.svelte.js';

afterEach(() => {
  cleanup();
});

describe('AI Elements Ecosystem Gap Closure V3 (ChatDialog Multi-Thread + Slots + Inline Surface DSL, Agent Task Orchestrator)', () => {
  it('splits both streaming unclosed and completed surface-dsl fences accurately', () => {
    const partial = 'Analyzing APAC cluster metrics:\n```surface-dsl\nsurface(id: "ops", title: "Ops")\nw1 = metric(label: "RPS")';
    const partialSegs = splitInlineSurfaceDslSegments(partial);
    expect(partialSegs).toEqual([
      { kind: 'markdown', text: 'Analyzing APAC cluster metrics:\n' },
      { kind: 'surface-dsl', dsl: 'surface(id: "ops", title: "Ops")\nw1 = metric(label: "RPS")', complete: false },
    ]);

    const completed = `${partial}\n\`\`\`\nAll regions healthy.`;
    const completedSegs = splitInlineSurfaceDslSegments(completed);
    expect(completedSegs).toEqual([
      { kind: 'markdown', text: 'Analyzing APAC cluster metrics:\n' },
      { kind: 'surface-dsl', dsl: 'surface(id: "ops", title: "Ops")\nw1 = metric(label: "RPS")', complete: true },
      { kind: 'markdown', text: 'All regions healthy.' },
    ]);
  });

  it('integrates multi-thread createChatSession, PromptSlotBar, and progressive inline surface-dsl canvas inside ChatDialog', async () => {
    const receivedPrompts: string[] = [];
    const provider: ChatProvider = {
      async *sendMessage(history) {
        const lastUser = [...history].reverse().find((m) => m.role === 'user');
        const promptText = lastUser?.parts[0]?.type === 'text' ? lastUser.parts[0].text : '';
        receivedPrompts.push(promptText);
        yield 'Summary ready:\n```surface-dsl\nsurface(id: "orders_view", title: "Orders")\n';
        yield 'm1 = metric(label: "Total Orders", format: "number")\n```\nDone.';
      },
    };

    const session = createChatSession({
      provider,
      maxStreamRetries: 0,
    });

    const surfaceCanvas = createRawSnippet<[ChatDialogSurfaceCanvasContext]>((getCtx) => ({
      render: () => `<div class="mock-rendered-surface" data-dsl-complete="${String(getCtx().complete)}">${getCtx().dsl}</div>`,
    }));

    const view = render(ChatDialog, {
      defaultOpen: true,
      session,
      promptSlots: [
        {
          key: 'intent',
          label: 'Intent',
          kind: 'select',
          options: [
            { label: 'Build Surface', value: 'surface' },
            { label: 'Audit', value: 'audit' },
          ],
          defaultValue: 'surface',
        },
        {
          key: 'region',
          label: 'Region',
          kind: 'text',
          defaultValue: 'APAC',
        },
      ],
      surfaceCanvas,
    });

    expect(view.getByTestId('chat-thread-bar')).not.toBeNull();
    expect(view.getByTestId('prompt-slot-bar')).not.toBeNull();

    // Type message and submit
    const textarea = view.container.querySelector<HTMLTextAreaElement>('textarea');
    expect(textarea).not.toBeNull();
    if (textarea) {
      await fireEvent.input(textarea, { target: { value: 'Show live regional orders' } });
      const form = textarea.closest('form');
      if (form) {
        await fireEvent.submit(form);
      }
    }

    await waitFor(() => expect(receivedPrompts.length).toBe(1));
    expect(receivedPrompts[0]).toContain('[Intent: Build Surface (surface)]');
    expect(receivedPrompts[0]).toContain('[Region: APAC]');
    expect(receivedPrompts[0]).toContain('Show live regional orders');

    // Inline surface-dsl canvas is mounted inside the assistant reply bubble
    const inlineCanvas = await view.findByTestId('chat-inline-surface-canvas');
    expect(inlineCanvas.getAttribute('data-surface-complete')).toBe('true');
    expect(inlineCanvas.textContent).toContain('surface(id: "orders_view"');

    // Create a second conversation thread via ChatDialogThreadBar and verify thread isolation
    const newThreadBtn = view.getByTestId('chat-thread-new');
    await fireEvent.click(newThreadBtn);
    expect(session.conversations.length).toBe(2);
    expect(session.messages.length).toBe(0);
    expect(screen.queryByTestId('chat-inline-surface-canvas')).toBeNull();
  });

  it('orchestrates AG-UI step lifecycle, plan approval, retry, and 1-click Checkpoint rollback', async () => {
    expect(AI_WORKSPACE_STABLE_CAPABILITIES.some((c) => c.id === 'task-progress')).toBe(true);

    let transcript: ChatMessage[] = [
      createMessage('user', 'Migrate billing tenant schema', 'm-1'),
    ];
    const restoredSnapshots: Array<Readonly<Record<string, unknown>>> = [];
    const retriedStepIds: string[] = [];

    const orchestrator = createAgentTaskOrchestrator({
      initialPlan: {
        title: 'Tenant Billing Schema Migration',
        requireApproval: true,
        steps: [
          { id: 's1', title: 'Validate schema diff' },
          { id: 's2', title: 'Apply shadow migration' },
          { id: 's3', title: 'Verify row checksums' },
        ],
      },
      initialState: { phase: 'preflight', migratedRows: 0 },
      getMessages: () => transcript,
      onRestoreMessages: (msgs) => {
        transcript = [...msgs];
      },
      onRestoreState: (snap) => {
        restoredSnapshots.push(snap);
      },
      onRetryStep: async (step) => {
        retriedStepIds.push(step.id);
      },
    });

    expect(orchestrator.status).toBe('awaiting_plan_approval');
    expect(orchestrator.planApproved).toBe(false);

    expect(orchestrator.approvePlan()).toBe(true);
    expect(orchestrator.planApproved).toBe(true);
    expect(orchestrator.status).toBe('idle');

    // Step 1 executes via AG-UI events and records a Checkpoint
    orchestrator.ingestAgUiEvent({ type: 'RUN_STARTED', runId: 'run-1' });
    orchestrator.ingestAgUiEvent({ type: 'STEP_STARTED', stepId: 's1', stepName: 'Validate schema diff' });
    orchestrator.ingestAgUiEvent({
      type: 'STATE_SNAPSHOT',
      snapshot: { phase: 'validated', migratedRows: 100 },
    });
    orchestrator.ingestAgUiEvent({ type: 'STEP_FINISHED', stepId: 's1', stepName: 'Validate schema diff' });

    transcript = [
      ...transcript,
      createMessage('assistant', 'Step 1 validated 100 rows.', 'm-2'),
    ];
    const cpAfterStep1 = orchestrator.createCheckpoint('After validation', 's1');
    expect(cpAfterStep1.stateSnapshot['migratedRows']).toBe(100);

    // Step 2 mutates state & messages, then fails -> retryStep recovers -> Step 3 starts
    orchestrator.ingestAgUiEvent({ type: 'STEP_STARTED', stepId: 's2', stepName: 'Apply shadow migration' });
    orchestrator.ingestAgUiEvent({
      type: 'STATE_DELTA',
      delta: [{ op: 'replace', path: '/migratedRows', value: 250 }],
    });
    transcript = [
      ...transcript,
      createMessage('assistant', 'Partial migration reached 250 rows before lock timeout.', 'm-3'),
    ];
    orchestrator.ingestAgUiEvent({
      type: 'STEP_FINISHED',
      stepId: 's2',
      stepName: 'Apply shadow migration',
      error: 'Lock timeout on shard 2',
    });

    expect(orchestrator.status).toBe('failed');
    expect(orchestrator.steps.find((s) => s.id === 's2')?.status).toBe('failed');

    // Retry Step 2
    const retried = await orchestrator.retryStep('s2');
    expect(retried).toBe(true);
    expect(retriedStepIds).toEqual(['s2']);
    expect(orchestrator.steps.find((s) => s.id === 's2')?.retryCount).toBe(1);
    expect(orchestrator.steps.find((s) => s.id === 's2')?.status).toBe('in_progress');

    // Roll back to Checkpoint after Step 1!
    const rolledBack = orchestrator.restoreCheckpoint(cpAfterStep1.id);
    expect(rolledBack).toBe(true);
    expect(orchestrator.stateSnapshot).toEqual({ phase: 'validated', migratedRows: 100 });
    expect(restoredSnapshots.at(-1)).toEqual({ phase: 'validated', migratedRows: 100 });
    expect(transcript.map((m) => m.id)).toEqual(['m-1', 'm-2']);
    expect(orchestrator.steps.map((s) => [s.id, s.status])).toEqual([
      ['s1', 'completed'],
      ['s2', 'pending'],
      ['s3', 'pending'],
    ]);
  });
});
