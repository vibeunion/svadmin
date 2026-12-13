import { describe, expect, it } from 'vitest';
import type { AuditDraft, DataProvider } from '@svadmin/core';
import {
  agUiEventsToAgentEvents,
  agentEventToAgUiEvents,
  createAdminSurfaceActionBridge,
  createAgUiAgentProvider,
  parseAgUiSseStream,
} from './contracts.js';

describe('AG-UI protocol streaming adapter', () => {
  it('parses chunked SSE frames and translates tool calls, approvals, components, and text to AgentEvents', async () => {
    const sseChunks = [
      'data: {"type":"RUN_STARTED","threadId":"t1","runId":"r1"}\n\n',
      'data: {"type":"REASONING_MESSAGE_CONTENT","delta":"Checking orders..."}\n\n',
      'data: {"type":"REASONING_MESSAGE_END"}\n\n',
      'data: {"type":"TOOL_CALL_START","toolCallId":"c1","toolCallName":"getOrders"}\n\n',
      'data: {"type":"TOOL_CALL_ARGS","toolCallId":"c1","delta":"{\\"status\\":"}\n\n',
      'data: {"type":"TOOL_CALL_ARGS","toolCallId":"c1","delta":"\\"paid\\"}"}\n\n',
      'data: {"type":"TOOL_CALL_END","toolCallId":"c1"}\n\n',
      'data: {"type":"TOOL_CALL_RESULT","toolCallId":"c1","content":"{\\"count\\":3}"}\n\n',
      'data: {"type":"CUSTOM","name":"svadmin:component","value":{"name":"OrdersCard","props":{"count":3}}}\n\n',
      'data: {"type":"TEXT_MESSAGE_CONTENT","delta":"Found 3 paid orders."}\n\n',
      'data: {"type":"RUN_FINISHED","threadId":"t1","runId":"r1"}\n\n',
    ];

    async function* chunkSource() {
      for (const piece of sseChunks) yield piece;
    }

    const provider = createAgUiAgentProvider({
      openStream: () => parseAgUiSseStream(chunkSource()),
    });

    const collected = [];
    for await (const evt of provider.chat([])) {
      collected.push(evt);
    }

    expect(collected).toEqual([
      { type: 'reasoning', content: 'Checking orders...', streaming: true },
      { type: 'reasoning', content: '', streaming: false },
      { type: 'tool_call', tool: 'getOrders', args: { status: 'paid' }, callId: 'c1' },
      { type: 'tool_result', tool: 'getOrders', result: { success: true, data: { count: 3 } }, callId: 'c1' },
      { type: 'component', name: 'OrdersCard', props: { count: 3 } },
      { type: 'text', content: 'Found 3 paid orders.' },
      { type: 'done' },
    ]);

    // 反向编码验证
    const encoded = collected.flatMap((e) => agentEventToAgUiEvents(e, { messageId: 'm1' }));
    const roundtripped = [];
    for await (const evt of agUiEventsToAgentEvents(encoded)) {
      roundtripped.push(evt);
    }
    expect(roundtripped).toEqual(collected);
  });
});

describe('createAdminSurfaceActionBridge controlled DataProvider & audit loop', () => {
  function createStubProvider(): DataProvider {
    return {
      getApiUrl: () => '/api',
      getList: async () => ({ data: [{ id: '1', status: 'paid' }], total: 1 }),
      getOne: async ({ id }) => ({ data: { id, status: 'paid' } }),
      create: async ({ variables }) => ({ data: { id: '99', ...(variables as object) } }),
      update: async ({ id, variables }) => ({ data: { id, ...(variables as object) } }),
      deleteOne: async ({ id }) => ({ data: { id } }),
    };
  }

  it('enforces resource whitelist, AccessControlProvider, mandatory delete confirmation, and audit emission', async () => {
    const audited: AuditDraft[] = [];
    let nextApproval = false;

    const bridge = createAdminSurfaceActionBridge({
      dataProvider: createStubProvider(),
      allowedResources: ['orders'],
      requireApprovalForCreateUpdate: false,
      accessControlProvider: {
        can: async ({ resource, action, params }) => {
          if (resource === 'orders' && action === 'delete' && params?.id === 'locked') {
            return { can: false, reason: 'Locked order cannot be deleted' };
          }
          return { can: true };
        },
      },
      confirmMutation: async () => nextApproval,
      onAuditedMutation: (draft) => audited.push(draft),
    });

    // 1. 未白名单资源直接拒绝
    const unallowed = await bridge.execute({ kind: 'list', resource: 'secrets' });
    expect(unallowed).toEqual({
      ok: false,
      status: 'denied',
      reason: 'Resource "secrets" is not in allowedResources',
    });

    // 2. AccessControlProvider 拒绝
    const acDenied = await bridge.execute({ kind: 'delete', resource: 'orders', id: 'locked' });
    expect(acDenied).toEqual({
      ok: false,
      status: 'denied',
      reason: 'Locked order cannot be deleted',
    });

    // 3. 即使 requireApprovalForCreateUpdate=false，delete 依然强制要求用户确认
    nextApproval = false;
    const deleteRejected = await bridge.execute({ kind: 'delete', resource: 'orders', id: '1' });
    expect(deleteRejected.ok).toBe(false);
    if (!deleteRejected.ok) expect(deleteRejected.status).toBe('rejected_by_user');

    // 4. 用户批准后执行并自动记录结构化审计草稿
    nextApproval = true;
    const deleteApproved = await bridge.execute(
      { kind: 'delete', resource: 'orders', id: '1', previousData: { status: 'draft' } },
      { surfaceId: 'orders-surface', widgetId: 'orders-table', userId: 'u-1', tenantId: 't-1' },
    );
    expect(deleteApproved).toEqual({ ok: true, status: 'executed', data: { id: '1' } });
    expect(audited).toHaveLength(1);
    expect(audited[0]).toMatchObject({
      action: 'delete',
      resource: 'orders',
      recordId: '1',
      outcome: 'success',
      userId: 'u-1',
      tenantId: 't-1',
    });
  });
});
