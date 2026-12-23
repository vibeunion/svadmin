import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Horizon17BridgeHost from './horizon17-bridge.test-host.svelte';
import {
  extractOpenUIToolResult,
  generateOpenUIAgentGuide,
  handleOpenUIChannelActionCallback,
  isOpenUIMcpClient,
  parseOpenUIArbitraryProgram,
  type OpenUIMcpCallToolParams,
  type OpenUIMcpClientLike,
} from './index.js';
import { createOpenUIActionInvocation } from './openui.js';
import {
  compileSurfaceToDiscordComponentsV2,
  compileSurfaceToTelegramMessage,
  compileSurfaceToWhatsAppInteractive,
} from './openui-consumer-channels.js';
import { executeOpenUIClientRunAction } from './openui-multiturn.js';
import { createRichSurfaceDefinitions } from './rich-definitions.js';
import type { SurfacePolicy } from './types.js';

const TEST_POLICY: SurfacePolicy = {
  resources: {
    orders: {
      readFields: ['id', 'code', 'amount'],
      filterFields: ['region'],
      maxPageSize: 50,
    },
  },
};

afterEach(() => {
  cleanup();
});

describe('Horizon-17 Lane 2: OpenUI 1.3 implicit root, native MCP ToolProvider, query slots/SWR & 8-platform channels', () => {
  it('infers top-level unreferenced container or explicit rootName when `root =` is omitted (h17-6)', () => {
    const catalog = createRichSurfaceDefinitions();

    const implicitDsl = [
      'c1 = Callout("c1", "GMV", "$128k", "info")',
      'c2 = Callout("c2", "Orders", "1,420", "success")',
      'dashboard = Stack("st", [c1, c2], "KPI Stack", "row")',
    ].join('\n');

    const implicitParsed = parseOpenUIArbitraryProgram(implicitDsl, {
      catalog,
      policy: TEST_POLICY,
      final: true,
    });
    expect(implicitParsed.spec).not.toBeNull();
    expect(implicitParsed.spec?.widgets.length).toBeGreaterThanOrEqual(2);

    const multiEntryDsl = [
      'overview = Callout("ov", "Overview KPI", "99.9%", "info")',
      'detail = Callout("dt", "Audit Detail", "Selected via rootName", "warning")',
    ].join('\n');

    const targetedParsed = parseOpenUIArbitraryProgram(multiEntryDsl, {
      catalog,
      policy: TEST_POLICY,
      rootName: 'detail',
      final: true,
    });
    expect(targetedParsed.spec?.widgets).toHaveLength(1);
    expect(targetedParsed.spec?.widgets[0]?.id).toBe('dt');
  });

  it('accepts native MCP Client `{ callTool }` directly in @Run, Query(), extractOpenUIToolResult, and generateOpenUIAgentGuide (h17-6)', async () => {
    const callToolSpy = vi.fn(async ({ name, arguments: args }: OpenUIMcpCallToolParams) => {
      if (name === 'orders.summary') {
        return {
          structuredContent: {
            rows: [{ id: '1', code: 'ORD-101', amount: 480, region: args?.['region'] ?? 'APAC' }],
          },
          content: [{ type: 'text', text: 'fallback text' }],
        };
      }
      if (name === 'metrics.ping') {
        return {
          content: [{ type: 'text', text: JSON.stringify({ ok: true, echo: args?.['msg'] ?? '' }) }],
        };
      }
      return {
        isError: true,
        content: [{ type: 'text', text: `Unknown MCP tool: ${name}` }],
      };
    });

    const mcpClient: OpenUIMcpClientLike = { callTool: callToolSpy };
    expect(isOpenUIMcpClient(mcpClient)).toBe(true);
    expect(isOpenUIMcpClient({ ping: () => 'ok' })).toBe(false);

    expect(
      extractOpenUIToolResult({
        structuredContent: { total: 42 },
        content: [{ type: 'text', text: 'ignored' }],
      }),
    ).toEqual({ total: 42 });
    expect(
      extractOpenUIToolResult({
        content: [{ type: 'text', text: '{"count":7}' }],
      }),
    ).toEqual({ count: 7 });
    expect(() =>
      extractOpenUIToolResult({
        isError: true,
        content: [{ type: 'text', text: 'Permission denied' }],
      }),
    ).toThrow('Permission denied');

    const runRes = await executeOpenUIClientRunAction(
      createOpenUIActionInvocation('@Run', ['metrics.ping', { msg: 'hello-mcp' }]),
      mcpClient,
      {},
    );
    expect(runRes.ok).toBe(true);
    expect(callToolSpy).toHaveBeenCalledWith({
      name: 'metrics.ping',
      arguments: { msg: 'hello-mcp' },
    });
    expect(runRes.data).toEqual({ ok: true, echo: 'hello-mcp' });

    const guide = generateOpenUIAgentGuide({
      catalog: createRichSurfaceDefinitions(),
      tools: [
        {
          name: 'orders.summary',
          description: 'Fetch regional order summaries via MCP',
          inputSchema: {
            type: 'object',
            properties: { region: { type: 'string' } },
            required: ['region'],
          },
        },
      ],
    });
    expect(guide.markdown).toContain('orders.summary');
    expect(guide.markdown).toContain('Fetch regional order summaries via MCP');
  });

  it('renders composable queryLoading/queryError snippets, exposes useSurfaceQueryState(), and retains SWR data across retry (h17-7)', async () => {
    let attempt = 0;
    const deferred: { resolve: (val: unknown) => void } = { resolve: () => {} };

    const mcpClient: OpenUIMcpClientLike = {
      callTool: vi.fn(async ({ name }: OpenUIMcpCallToolParams) => {
        if (name !== 'orders') return { content: [] };
        attempt += 1;
        if (attempt === 1) {
          return await new Promise((resolve) => {
            deferred.resolve = resolve;
          });
        }
        if (attempt === 2) {
          return {
            isError: true,
            content: [{ type: 'text', text: 'Upstream gateway timeout' }],
          };
        }
        return {
          structuredContent: [{ title: 'Revenue', body: '$92k' }],
        };
      }),
    };

    const dsl = [
      'rows = Query("orders", {"region":"APAC"})',
      'probe = QueryProbe("qp1", "ctx")',
      'items = @Each(rows, "item", Callout("rev", item.title, item.body, "info"))',
      'cards = Stack("st", [probe, items], "Metrics", "column")',
    ].join('\n');

    const view = render(Horizon17BridgeHost, {
      dsl,
      policy: TEST_POLICY,
      toolProvider: mcpClient,
      useCustomSnippets: true,
    });

    await waitFor(() => {
      expect(view.getByTestId('custom-query-loading').textContent).toContain('loading:');
      expect(view.getByTestId('surface-query-context-probe').getAttribute('data-loading')).toBe('true');
    });

    deferred.resolve({
      structuredContent: [{ title: 'Revenue', body: '$80k' }],
    });

    await waitFor(() => {
      expect(view.queryByTestId('custom-query-loading')).toBeNull();
      expect(view.container.textContent).toContain('$80k');
    });

    await view.component.triggerRetryAll();
    await waitFor(() => {
      expect(view.getByTestId('custom-query-error').textContent).toContain('Upstream gateway timeout');
      expect(view.getByTestId('surface-query-context-probe').getAttribute('data-error-count')).toBe('1');
    });
    expect(view.container.textContent).toContain('$80k');

    await fireEvent.click(view.getByTestId('custom-retry-all-btn'));
    await waitFor(() => {
      expect(view.queryByTestId('custom-query-error')).toBeNull();
      expect(view.container.textContent).toContain('$92k');
    });
  });

  it('compiles OpenUI surfaces to Discord Components V2, Telegram <=64B InlineKeyboard, and WhatsApp button/list + round-trips 8-platform callbacks (h17-8)', async () => {
    const dsl = [
      'k1 = Callout("k1", "Latency P99", "38ms", "info")',
      'c1 = CodeBlock("cb1", {"title":"SQL","language":"sql","code":"SELECT 1;"})',
      'Stack("st", [k1, c1], "Ops Stack", "column")',
    ].join('\n');

    const discord = compileSurfaceToDiscordComponentsV2(dsl, {
      subtitle: 'Cluster East',
      actions: [
        { id: 'ack_alert', label: 'Acknowledge' },
        { id: 'mute_alert', label: 'Mute 15m' },
      ],
    });
    expect(discord.flags).toBe(32768);
    expect(discord.components[0]?.type).toBe(17);
    const innerTypes = ((discord.components[0]?.['components'] as Array<{ type: number }>) ?? []).map((c) => c.type);
    expect(innerTypes).toContain(10);
    expect(innerTypes).toContain(14);
    expect(innerTypes).toContain(1);

    const telegram = compileSurfaceToTelegramMessage(dsl, {
      actions: [
        {
          id: 'very_long_enterprise_workflow_approval_action_identifier_2026_cjk_审批通过',
          label: '审批通过',
        },
      ],
    });
    expect(telegram.parse_mode).toBe('HTML');
    expect(telegram.text).toContain('<b>Latency P99</b>');
    const tgCallbackData = telegram.reply_markup?.inline_keyboard[0]?.[0]?.callback_data ?? '';
    expect(tgCallbackData.length).toBeGreaterThan(0);
    expect(new TextEncoder().encode(tgCallbackData).byteLength).toBeLessThanOrEqual(64);

    const waButtons = compileSurfaceToWhatsAppInteractive(dsl, {
      actions: [
        { id: 'a1', label: 'Approve' },
        { id: 'a2', label: 'Reject' },
      ],
    });
    expect(waButtons.messaging_product).toBe('whatsapp');
    expect(waButtons.interactive.type).toBe('button');

    const waList = compileSurfaceToWhatsAppInteractive(dsl, {
      actions: [
        { id: 'a1', label: 'Approve' },
        { id: 'a2', label: 'Hold' },
        { id: 'a3', label: 'Escalate' },
        { id: 'a4', label: 'Reject' },
      ],
    });
    expect(waList.interactive.type).toBe('list');

    const statefulProgram = [
      '$region = Param("string", "east", "Region")',
      'Callout("r1", "Region", $region, "info")',
    ].join('\n');

    const discordRes = await handleOpenUIChannelActionCallback(
      {
        payload: {
          type: 3,
          data: {
            component_type: 2,
            custom_id: JSON.stringify({
              surfaceId: 'ops-card',
              steps: [{ action: '@Set', args: ['region', 'west'] }],
            }),
          },
        },
      },
      { surfaceId: 'ops-card', program: statefulProgram, stateParams: { region: 'east' } },
    );
    expect(discordRes.platform).toBe('discord');
    expect(discordRes.context.stateParams['region']).toBe('west');
    expect((discordRes.patchPayload as { flags?: number }).flags).toBe(32768);

    const tgRes = await handleOpenUIChannelActionCallback(
      {
        payload: {
          callback_query: {
            id: 'cbq-1',
            data: JSON.stringify({
              surfaceId: 'ops-card',
              steps: [{ action: '@Set', args: ['region', 'eu'] }],
            }),
          },
        },
      },
      { surfaceId: 'ops-card', program: statefulProgram, stateParams: { region: 'east' } },
    );
    expect(tgRes.platform).toBe('telegram');
    expect(tgRes.context.stateParams['region']).toBe('eu');
    expect((tgRes.patchPayload as { parse_mode?: string }).parse_mode).toBe('HTML');

    const waRes = await handleOpenUIChannelActionCallback(
      {
        payload: {
          interactive: {
            type: 'button_reply',
            button_reply: {
              id: JSON.stringify({
                surfaceId: 'ops-card',
                steps: [{ action: '@Set', args: ['region', 'apac'] }],
              }),
              title: 'APAC',
            },
          },
        },
      },
      { surfaceId: 'ops-card', program: statefulProgram, stateParams: { region: 'east' } },
    );
    expect(waRes.platform).toBe('whatsapp');
    expect(waRes.context.stateParams['region']).toBe('apac');
    expect((waRes.patchPayload as { messaging_product?: string }).messaging_product).toBe('whatsapp');
  });
});
