import { describe, expect, it } from 'vitest';
import type { ChatMessage, ChatProvider } from '@svadmin/core';
import {
  createFallbackChatProvider,
  createQueuedChatController,
  extractStreamingFenceSkeletons,
} from './contracts.js';

describe('@svadmin/ai-elements streaming fence skeletons & queued chat provider', () => {
  it('intercepts unclosed structured fences into semantic skeletons and releases on fence close', () => {
    const partial = [
      'Here is the architecture overview:',
      '',
      '```mermaid',
      'title Order Settlement Pipeline',
      'graph TD',
      '  A["Order"] --> B["Ledger"]',
    ].join('\n');

    const step1 = extractStreamingFenceSkeletons(partial);
    expect(step1.committedMarkdown.trim()).toBe('Here is the architecture overview:');
    expect(step1.pendingFence).toEqual({
      language: 'mermaid',
      infoString: 'mermaid',
      skeletonKind: 'diagram',
      bufferedLines: 3,
      byteLength: step1.pendingFence?.byteLength ?? 0,
      previewTitle: 'Order Settlement Pipeline',
    });

    // Once closed, pendingFence clears and full markdown is committed
    const completed = `${partial}\n\`\`\`\n\nAll nodes verified.`;
    const step2 = extractStreamingFenceSkeletons(completed);
    expect(step2.pendingFence).toBeNull();
    expect(step2.committedMarkdown).toContain('```mermaid');
    expect(step2.committedMarkdown).toContain('All nodes verified.');
  });

  it('keeps plain TypeScript code fences streaming inline by default while intercepting surface/openui fences', () => {
    const tsPartial = 'Example:\n```ts\nconst x = 1;';
    expect(extractStreamingFenceSkeletons(tsPartial).pendingFence).toBeNull();

    const surfacePartial = 'Dashboard:\n```openui\nroot = Surface("ops", "Live Ops Summary", [s1], [w1])';
    const surfaceStep = extractStreamingFenceSkeletons(surfacePartial);
    expect(surfaceStep.pendingFence?.skeletonKind).toBe('surface');
    expect(surfaceStep.pendingFence?.previewTitle).toBe('Live Ops Summary');
  });

  it('executes queued chat requests strictly in FIFO order and supports pre-first-chunk provider failover', async () => {
    const executionOrder: string[] = [];
    const flakyPrimary: ChatProvider = {
      async *sendMessage() {
        yield* [];
        throw new Error('503 upstream gateway overloaded');
      },
    };
    const healthyBackup: ChatProvider = {
      async *sendMessage(messages) {
        const lastText = messages[messages.length - 1]?.parts[0];
        const label = lastText && lastText.type === 'text' ? lastText.text : 'unknown';
        executionOrder.push(`start:${label}`);
        await new Promise((r) => setTimeout(r, 10));
        yield `reply:${label}`;
        executionOrder.push(`end:${label}`);
      },
    };

    let failovers = 0;
    const resilient = createFallbackChatProvider([flakyPrimary, healthyBackup], () => {
      failovers += 1;
    });
    const queue = createQueuedChatController({ provider: resilient, maxQueueSize: 4 });

    const msg = (text: string): ChatMessage => ({
      id: text,
      role: 'user',
      parts: [{ type: 'text', text }],
      status: 'complete',
      createdAt: Date.now(),
    });

    const req1 = queue.enqueue([msg('first')]);
    const req2 = queue.enqueue([msg('second')]);
    expect(queue.getSnapshot().queuedRequestIds).toEqual([req2.requestId]);

    const [res1, res2] = await Promise.all([req1.result, req2.result]);
    expect(res1).toEqual([{ type: 'text', text: 'reply:first' }]);
    expect(res2).toEqual([{ type: 'text', text: 'reply:second' }]);
    expect(executionOrder).toEqual(['start:first', 'end:first', 'start:second', 'end:second']);
    expect(failovers).toBe(2);
    expect(queue.getSnapshot().status).toBe('idle');
  });
});
