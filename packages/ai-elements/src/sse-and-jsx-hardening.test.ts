import { describe, expect, it } from 'vitest';
import {
  JSXParser,
  SafeExpressionParser,
  parseJSXPreview,
} from './components/jsx-preview/parser.js';
import {
  openAiChunksToAgentEvents,
  parseOpenAiSseStream,
  sanitizeJsonRecord,
} from './openai-sse.js';

describe('AI-Elements Hardening — eventsource-parser SSE & acorn-jsx Safe AST Preview', () => {
  it('parses \\r-delimited SSE streams and cross-chunk \\r\\n frame boundaries via eventsource-parser', async () => {
    async function* crStream(): AsyncGenerator<string> {
      yield 'data: {"id":"1","choices":[{"index":0,"delta":{"content":"CR-"}}]}\r\r';
      yield 'data: {"id":"1","choices":[{"index":0,"delta":{"content":"split"}}]}\r';
      yield '\n\r';
      yield '\ndata: [DONE]\r\r';
    }

    const chunks = [];
    for await (const chunk of parseOpenAiSseStream(crStream())) {
      chunks.push(chunk);
    }
    expect(chunks).toHaveLength(2);
    expect(chunks[0]?.choices?.[0]?.delta?.content).toBe('CR-');
    expect(chunks[1]?.choices?.[0]?.delta?.content).toBe('split');
  });

  it('recursively strips __proto__, constructor, and prototype at all nesting depths in tool_calls arguments', async () => {
    const rawJson =
      '{"filter":{"__proto__":{"polluted":true},"constructor":{"prototype":{"evil":1}},"status":"open"},"items":[{"__proto__":{"x":1},"id":7}]}';
    const cleaned = sanitizeJsonRecord(JSON.parse(rawJson));
    expect(cleaned).toEqual({
      filter: { status: 'open' },
      items: [{ id: 7 }],
    });
    expect(Object.hasOwn(cleaned['filter'] as object, '__proto__')).toBe(false);
    expect(Object.hasOwn(cleaned['filter'] as object, 'constructor')).toBe(false);
    expect(Object.hasOwn((cleaned['items'] as object[])[0] as object, '__proto__')).toBe(false);
    expect(({} as Record<string, unknown>)['polluted']).toBeUndefined();

    const events = [];
    for await (const ev of openAiChunksToAgentEvents([
      {
        choices: [
          {
            delta: {
              tool_calls: [{ index: 0, id: 'c1', function: { name: 'run', arguments: rawJson } }],
            },
            finish_reason: 'tool_calls',
          },
        ],
      },
    ])) {
      events.push(ev);
    }
    expect(events[0]).toEqual({
      type: 'tool_call',
      callId: 'c1',
      tool: 'run',
      args: { filter: { status: 'open' }, items: [{ id: 7 }] },
    });
  });

  it('evaluates JSX & expressions via acorn + acorn-jsx ESTree allowlist and blocks breakout/prototype/gadget vectors', () => {
    const ok = parseJSXPreview(
      '<section><h3>{user?.profile?.name ?? "Guest"}</h3><p>{count > 1 ? `Items: ${count}` : "Single"}</p></section>',
      { bindings: { user: { profile: { name: 'Grace' } }, count: 4 } },
    );
    expect(ok).toMatchObject({
      ok: true,
      nodes: [
        {
          name: 'section',
          children: [
            { name: 'h3', children: [{ value: 'Grace' }] },
            { name: 'p', children: [{ value: 'Items: 4' }] },
          ],
        },
      ],
    });

    // Streaming incomplete tag & incomplete expression recovery
    const streamed = parseJSXPreview('<div><strong>Live</strong><span>{user.pro', {
      bindings: { user: { profile: 'ok' } },
      isStreaming: true,
    });
    expect(streamed).toMatchObject({
      ok: true,
      nodes: [{ name: 'div', children: [{ name: 'strong', children: [{ value: 'Live' }] }, { name: 'span', children: [] }] }],
    });

    // Block fragment breakout, prototype access, calls, and toString coercion gadgets
    expect(parseJSXPreview('</>; globalThis.alert(1); <>').ok).toBe(false);
    expect(parseJSXPreview('<div>{user.constructor}</div>', { bindings: { user: {} } }).ok).toBe(false);
    expect(parseJSXPreview('<div>{user["__proto__"]}</div>', { bindings: { user: {} } }).ok).toBe(false);
    let gadgetTriggered = false;
    const gadget = {
      toString() {
        gadgetTriggered = true;
        return 'pwned';
      },
    };
    expect(parseJSXPreview('<div>{g + ""}</div>', { bindings: { g: gadget } }).ok).toBe(false);
    expect(gadgetTriggered).toBe(false);

    expect(new SafeExpressionParser('items[1].label', { items: [{ label: 'a' }, { label: 'b' }] }).parse()).toBe('b');
    expect(new JSXParser('<p>Direct</p>', { bindings: {}, components: {}, isStreaming: false }).parse()).toHaveLength(1);
  });
});
