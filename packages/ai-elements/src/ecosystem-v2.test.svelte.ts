import { setCache, getCache, clearRequestCache, type DataProvider, type ResourceDefinition } from '@svadmin/core';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import {
  compilePromptFromSlots,
  completeIncompleteStreamingMarkdown,
  createChatSession,
  createDraftBackedConversationStorage,
  createGenerativeAdminLoop,
  createIncrementalMarkdownProcessor,
  deriveResourcePromptSlots,
  protectCurrencyDollarAmounts,
  splitIncrementalMarkdownSections,
  type ConversationThread,
} from './index.js';

describe('@svadmin/ai-elements ecosystem v2 capabilities', () => {
  beforeEach(() => {
    clearRequestCache();
  });

  it('protects currency dollar figures from LaTeX math mode while preserving genuine inline and display math', () => {
    const raw = 'Tier pricing runs from $19.99 to $49.99 per seat, while `$RAW_VAR` and $$E = mc^2$$ and $x + y = 1$ remain intact.';
    const escaped = protectCurrencyDollarAmounts(raw);
    expect(escaped).toContain('\\$19.99 to \\$49.99');
    expect(escaped).toContain('`$RAW_VAR`');
    expect(escaped).toContain('$$E = mc^2$$');
    expect(escaped).toContain('$x + y = 1$');
  });

  it('completes unclosed streaming code fences, inline bold/links, and GFM table header rows', () => {
    expect(completeIncompleteStreamingMarkdown('```ts\nconst x = 1;')).toBe('```ts\nconst x = 1;\n```');
    expect(completeIncompleteStreamingMarkdown('Streaming **bold text')).toBe('Streaming **bold text**');
    expect(completeIncompleteStreamingMarkdown('Visit [Docs](https://example.com/api')).toBe(
      'Visit [Docs](https://example.com/api)',
    );
    const partialTable = completeIncompleteStreamingMarkdown('| ID | Status |');
    expect(partialTable).toContain('| --- | --- |');
  });

  it('caches frozen heading sections during incremental streaming Markdown updates', () => {
    const processor = createIncrementalMarkdownProcessor();
    const chunk1 = '# Overview\nCost is $10 to $20.\n## Details\nLoading **more';
    const out1 = processor.process(chunk1, { streaming: true });
    expect(out1).toContain('\\$10 to \\$20');
    expect(out1).toContain('Loading **more**');
    expect(processor.cacheSize()).toBe(1);

    const split = splitIncrementalMarkdownSections(chunk1);
    expect(split.frozenSections.length).toBe(1);
    expect(split.activeTail).toContain('## Details');
  });

  it('derives structured prompt slots from ResourceDefinition[] and compiles deterministic slot prompts', () => {
    const resources: ResourceDefinition[] = [
      {
        name: 'purchase_orders',
        label: 'Purchase Orders',
        fields: [
          { key: 'id', label: 'ID', type: 'number' },
          {
            key: 'status',
            label: 'Status',
            type: 'select',
            options: [
              { label: 'Pending Review', value: 'pending' },
              { label: 'Approved', value: 'approved' },
            ],
          },
          { key: 'vendor', label: 'Vendor', type: 'text', searchable: true },
        ],
      },
    ];

    const pack = deriveResourcePromptSlots(resources, 'purchase_orders');
    expect(pack.slots.map((s) => s.key)).toEqual([
      'intent',
      'resource',
      'field:status',
      'query:vendor',
    ]);

    const compiled = compilePromptFromSlots(
      pack.slots,
      {
        ...pack.initialValues,
        intent: 'filter',
        'field:status': 'pending',
        'query:vendor': 'Silicon',
      },
      'Sort by highest total first.',
    );
    expect(compiled.prompt).toContain('[Intent: Filter & Diagnose (filter)]');
    expect(compiled.prompt).toContain('[Resource: Purchase Orders (purchase_orders)]');
    expect(compiled.prompt).toContain('[Status: Pending Review (pending)]');
    expect(compiled.prompt).toContain('[Vendor: Silicon]');
    expect(compiled.prompt).toContain('Sort by highest total first.');
  });

  it('manages multi-conversation sessions, stream retries, approval queues, and draft-backed persistence', async () => {
    let attempts = 0;
    const provider = {
      sendMessage() {
        attempts += 1;
        if (attempts === 1) {
          return (async function* () {
            yield 'partial ';
            throw new Error('transient stream drop');
          })();
        }
        return (async function* () {
          yield 'Recovered ';
          yield 'response.';
        })();
      },
    };

    const writes: Array<{ readonly threads: readonly ConversationThread[] }> = [];
    const storage = createDraftBackedConversationStorage(
      {
        async read() {
          const latest = writes.at(-1);
          return latest
            ? { status: 'restored', value: latest, revision: 'v1', savedAt: Date.now() }
            : { status: 'missing' };
        },
        async write(_id, _rev, value) {
          writes.push(value);
          return { ok: true, code: 'saved', savedAt: Date.now() };
        },
      },
      { tenantId: 't1', actorId: 'u1', scope: 'copilot', entityId: 'threads' },
    );

    const session = createChatSession({
      provider,
      storage,
      maxStreamRetries: 1,
      retryBaseDelayMs: 10,
    });

    const reply = await session.send('Check system health');
    expect(attempts).toBe(2);
    expect(reply?.status).toBe('complete');
    expect(session.messages.length).toBe(2);
    expect(session.conversations[0]?.title).toBe('Check system health');
    expect(writes.at(-1)?.threads.length).toBe(1);

    // 写操作挂起审批流
    const approvalPromise = session.requestApproval({
      operation: { kind: 'update', resource: 'orders', id: 'ord-1', variables: { status: 'approved' } },
      origin: { surfaceId: 's1' },
    });
    expect(session.status).toBe('awaiting_approval');
    expect(session.pendingApprovals.length).toBe(1);
    const approvalId = session.pendingApprovals[0]?.id ?? '';
    expect(session.resolveApproval(approvalId, true)).toBe(true);
    expect(await approvalPromise).toBe(true);
    expect(session.status).toBe('idle');

    const secondId = session.createConversation('Second Thread');
    expect(session.activeConversationId).toBe(secondId);
    expect(session.conversations.length).toBe(2);
  });

  it('connects confirmed generative mutations directly to invalidateRequestCache and queryClient refresh', async () => {
    setCache('orders:list:page=1', { items: [{ id: 1, status: 'pending' }] });
    setCache('customers:list:page=1', { items: [{ id: 9, name: 'Keep' }] });

    const updateSpy = vi.fn().mockResolvedValue({ data: { id: 1, status: 'approved' } });
    const mockDataProvider = {
      getApiUrl: () => '/api',
      getList: vi.fn(),
      getOne: vi.fn(),
      create: vi.fn(),
      update: updateSpy,
      deleteOne: vi.fn(),
    } as unknown as DataProvider;

    const queryInvalidator = { invalidateQueries: vi.fn() };
    const refreshEvents: string[] = [];

    const loop = createGenerativeAdminLoop({
      dataProvider: mockDataProvider,
      allowedResources: ['orders'],
      confirmMutation: async () => true,
      queryClient: queryInvalidator,
      onResourceRefreshed: (evt) => {
        refreshEvents.push(`${evt.resource}:${evt.kind}:${evt.invalidatedCacheKeys.join(',')}`);
      },
    });

    const outcome = await loop.execute(
      { kind: 'update', resource: 'orders', id: 1, variables: { status: 'approved' } },
      { surfaceId: 'ops-board' },
    );

    expect(outcome.ok).toBe(true);
    expect(updateSpy).toHaveBeenCalledOnce();
    expect(getCache('orders:list:page=1')).toBeUndefined();
    expect(getCache('customers:list:page=1')).toBeDefined();
    expect(queryInvalidator.invalidateQueries).toHaveBeenCalledWith({ queryKey: ['orders'] });
    expect(refreshEvents).toEqual(['orders:update:orders:list:page=1']);
  });
});
