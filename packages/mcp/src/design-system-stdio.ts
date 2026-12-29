/**
 * @svadmin/mcp — Zero-DataProvider Standalone Design-System MCP Server (`svadmin mcp --design-system`, Horizon-11 `h11-10`).
 *
 * Runs completely offline without any database or DataProvider instance, serving:
 * - All `svadmin_design_*` component catalog, semantic slot anatomy, OKLCH token, demo, and static lint tools
 * - `svadmin_openui_validate`: validates OpenUI Lang DSL snippets for syntax, acyclic container depth, and `Query()` pushdown rules
 * - `svadmin_migration_advisor`: returns Svelte 5 Runes, Tailwind v4 single-entry CSS, `mini` 24px density, and semantic slot migration guidance
 */

import {
  createDesignSystemMCPTools,
  executeDesignSystemMCPTool,
  getDesignSystemMCPPrompts,
  renderCanonicalDesignMd,
  renderCanonicalLlmsSemanticMd,
} from './design-system-mcp';
import type { MCPTool } from './index';

export * from './design-system-mcp';

const EXTRA_STANDALONE_TOOLS: readonly MCPTool[] = [
  {
    name: 'svadmin_openui_validate',
    description:
      'Validate an OpenUI Lang DSL program offline (root = Surface(...), $var reactive bindings, Query() declarations, and acyclic container nesting).',
    inputSchema: {
      type: 'object',
      properties: {
        dsl: { type: 'string', description: 'OpenUI Lang program text to validate' },
      },
      required: ['dsl'],
    },
  },
  {
    name: 'svadmin_migration_advisor',
    description:
      'Return idiomatic SVAdmin migration patterns for Svelte 5 Runes, Tailwind v4 single-entry CSS, 24px mini density, semantic classNames/styles slots, and unified schema registration.',
    inputSchema: {
      type: 'object',
      properties: {
        topic: {
          type: 'string',
          description: 'Optional topic filter (runes, tailwind-v4, density, semantic-slots, openui, unified-schema)',
        },
      },
    },
  },
];

export function listStandaloneDesignSystemMCPTools(): readonly MCPTool[] {
  return [...createDesignSystemMCPTools(), ...EXTRA_STANDALONE_TOOLS];
}

export function validateOpenUIDslSnippetOffline(dsl: string): {
  readonly valid: boolean;
  readonly rootDeclared: boolean;
  readonly statementCount: number;
  readonly reactiveVars: readonly string[];
  readonly queries: readonly string[];
  readonly issues: readonly string[];
} {
  const issues: string[] = [];
  const lines = dsl
    .split(/\r?\n/u)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('//') && !l.startsWith('#'));

  let rootDeclared = false;
  const reactiveVars: string[] = [];
  const queries: string[] = [];
  const edges = new Map<string, string[]>();

  for (const line of lines) {
    const varMatch = /^\$([A-Za-z_][A-Za-z0-9_]*)\s*=/u.exec(line);
    if (varMatch?.[1]) {
      reactiveVars.push(`$${varMatch[1]}`);
      continue;
    }
    const assignMatch = /^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*([A-Za-z_][A-Za-z0-9_]*)\s*\(([\s\S]*)\)$/u.exec(line);
    if (!assignMatch) {
      if (line.includes(']]>openui:')) {
        issues.push('Raw persistence marker `]]>openui:*` must be stripped via stripOpenUIV1MessagesForLLM before DSL compilation.');
      } else {
        issues.push(`Unrecognized statement syntax: "${line.slice(0, 80)}"`);
      }
      continue;
    }
    const [, lhs = '', callee = '', argsRaw = ''] = assignMatch;
    if (lhs === 'root' && callee === 'Surface') rootDeclared = true;
    if (callee === 'Query') queries.push(lhs);
    const refs = [...argsRaw.matchAll(/\b([A-Za-z_][A-Za-z0-9_]*)\b/gu)]
      .flatMap((m) => (m[1] ? [m[1]] : []))
      .filter((tok) => tok !== callee && tok !== 'true' && tok !== 'false' && tok !== 'null');
    edges.set(lhs, refs);
  }

  if (!rootDeclared) {
    issues.push('Missing `root = Surface(...)` entry declaration.');
  }

  // Detect direct / transitive statement reference cycles
  const color = new Map<string, 0 | 1 | 2>();
  function dfs(node: string): void {
    color.set(node, 1);
    for (const dep of edges.get(node) ?? []) {
      if (!edges.has(dep)) continue;
      const st = color.get(dep) ?? 0;
      if (st === 1) {
        issues.push(`Cyclic widget reference detected involving "${node}" -> "${dep}".`);
      } else if (st === 0) {
        dfs(dep);
      }
    }
    color.set(node, 2);
  }
  for (const node of edges.keys()) {
    if ((color.get(node) ?? 0) === 0) dfs(node);
  }

  return {
    valid: issues.length === 0,
    rootDeclared,
    statementCount: lines.length,
    reactiveVars,
    queries,
    issues,
  };
}

const MIGRATION_GUIDES: Readonly<Record<string, string>> = {
  runes: 'Use Svelte 5 Runes (`$props()`, `$state()`, `$derived()`, `$effect()`, `{#snippet}` + `{@render}`). Never use `export let`, `$:`, or `<slot>`.',
  'tailwind-v4': 'Import `@svadmin/ui/tailwind.css` once in root layout; use `@svadmin/surface/layered.css` (`@layer svadmin-surface`) when integrating into legacy host apps.',
  density: 'Supports 4 density tiers including `mini` (24px control height, 12px font, 2px table cell vertical padding) via `<ConfigProvider size="mini" density="mini">`.',
  'semantic-slots': 'Customize internal DOM nodes cleanly via `classNames={{ slot: "..." }}` or dynamic `classNames={({ props }) => ({ ... })}` and `styles` without `:global()` hacks.',
  openui: 'Persist messages with `buildOpenUIV1Message` / `parseOpenUIV1Message(raw, { streaming })` and strip markers with `stripOpenUIV1MessagesForLLM` before sending history to LLMs.',
  'unified-schema': 'Define entities once via `defineUnifiedEntitySchema(...).toResourceDefinition()` and `.toMCPInputJsonSchema("create")` across Table, Form, OpenUI, and MCP.',
};

export function executeStandaloneDesignSystemMCPTool(
  name: string,
  args: Readonly<Record<string, unknown>> = {},
): { readonly isError?: boolean; readonly content: readonly { readonly type: 'text'; readonly text: string }[] } {
  if (name === 'svadmin_openui_validate') {
    const dsl = typeof args['dsl'] === 'string' ? args['dsl'] : '';
    const res = validateOpenUIDslSnippetOffline(dsl);
    return { content: [{ type: 'text', text: JSON.stringify(res, null, 2) }] };
  }
  if (name === 'svadmin_migration_advisor') {
    const topic = typeof args['topic'] === 'string' ? args['topic'].trim().toLowerCase() : '';
    const payload = topic && MIGRATION_GUIDES[topic] ? { [topic]: MIGRATION_GUIDES[topic] } : MIGRATION_GUIDES;
    return { content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }] };
  }
  return executeDesignSystemMCPTool(name, args);
}

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import {
  CallToolRequestSchema,
  ErrorCode,
  GetPromptRequestSchema,
  ListPromptsRequestSchema,
  ListToolsRequestSchema,
  McpError,
} from '@modelcontextprotocol/sdk/types.js';
import {
  isJsonRpcNotification,
  negotiateMCPProtocolVersion,
  validateMCPToolArguments,
} from './schema-validation';

export const DEFAULT_MAX_STDIO_FRAME_BYTES = 1024 * 1024;

export interface StandaloneMCPJsonRpcRequest {
  readonly jsonrpc?: '2.0';
  readonly id?: string | number | null;
  readonly method: string;
  readonly params?: Readonly<Record<string, unknown>>;
}

export interface StandaloneStdioServerOptions {
  /** 单行 JSON-RPC 帧最大字节数（默认 1 MiB），超出时立即丢弃该帧并返回错误以防止无换行超长流导致 OOM */
  readonly maxFrameBytes?: number;
  readonly stdin?: {
    setEncoding?: (enc: string) => void;
    on?: (ev: string, cb: (chunk?: string | Uint8Array) => void) => void;
  };
  readonly stdout?: {
    write?: (s: string) => void;
  };
}

export function handleStandaloneDesignSystemJsonRpc(
  req: StandaloneMCPJsonRpcRequest,
  version = '1.0.0',
): Readonly<Record<string, unknown>> | null {
  // JSON-RPC 2.0 通知（缺少 id 成员，如 notifications/initialized、notifications/cancelled 等）严禁返回任何响应
  if (isJsonRpcNotification(req)) return null;
  const id = req.id ?? null;

  if (req.method === 'ping') {
    return { jsonrpc: '2.0', id, result: {} };
  }
  if (req.method === 'initialize') {
    const protocolVersion = negotiateMCPProtocolVersion(req.params?.['protocolVersion']);
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion,
        capabilities: { tools: {}, prompts: {} },
        serverInfo: { name: 'svadmin-design-system', version },
      },
    };
  }
  if (req.method === 'tools/list') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        tools: listStandaloneDesignSystemMCPTools().map((t) => ({
          name: t.name,
          description: t.description,
          inputSchema: { ...t.inputSchema, additionalProperties: false },
        })),
      },
    };
  }
  if (req.method === 'tools/call') {
    const toolName = typeof req.params?.['name'] === 'string' ? req.params['name'] : '';
    if (!toolName) {
      return {
        jsonrpc: '2.0',
        id,
        error: { code: ErrorCode.InvalidParams, message: 'Missing tool name' },
      };
    }
    const tools = listStandaloneDesignSystemMCPTools();
    const matchedTool = tools.find((t) => t.name === toolName);
    if (!matchedTool) {
      return {
        jsonrpc: '2.0',
        id,
        error: { code: ErrorCode.InvalidParams, message: `Unknown tool: ${toolName}` },
      };
    }
    const validation = validateMCPToolArguments(matchedTool, req.params?.['arguments']);
    if (!validation.ok) {
      return {
        jsonrpc: '2.0',
        id,
        error: validation.error,
      };
    }
    return {
      jsonrpc: '2.0',
      id,
      result: executeStandaloneDesignSystemMCPTool(toolName, validation.args),
    };
  }
  if (req.method === 'prompts/list') {
    return { jsonrpc: '2.0', id, result: { prompts: [...getDesignSystemMCPPrompts()] } };
  }
  if (req.method === 'prompts/get') {
    const pName = typeof req.params?.['name'] === 'string' ? req.params['name'] : 'svadmin-expert';
    const knownPrompts = getDesignSystemMCPPrompts();
    if (!knownPrompts.some((p) => p.name === pName)) {
      return {
        jsonrpc: '2.0',
        id,
        error: { code: ErrorCode.InvalidParams, message: `Unknown prompt: ${pName}` },
      };
    }
    const pArgs =
      req.params?.['arguments'] && typeof req.params['arguments'] === 'object' && !Array.isArray(req.params['arguments'])
        ? (req.params['arguments'] as Record<string, string>)
        : {};
    const task = pArgs['task'] ?? pArgs['resource'] ?? 'Build a compliant SVAdmin feature';
    return {
      jsonrpc: '2.0',
      id,
      result: {
        description: `SVAdmin design-system prompt (${pName})`,
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: `${renderCanonicalLlmsSemanticMd()}\n${renderCanonicalDesignMd()}\nTask: ${task}`,
            },
          },
        ],
      },
    };
  }
  return {
    jsonrpc: '2.0',
    id,
    error: { code: ErrorCode.MethodNotFound, message: `Method not found: ${req.method}` },
  };
}

/**
 * 构建基于官方 `@modelcontextprotocol/sdk` 的独立设计系统 `Server` 实例（可直接连接 `StdioServerTransport` 或 `InMemoryTransport`）。
 */
export function createStandaloneDesignSystemSDKServer(version = '1.0.0'): Server {
  const sdkServer = new Server(
    { name: 'svadmin-design-system', version },
    { capabilities: { tools: {}, prompts: {} } },
  );
  const tools = listStandaloneDesignSystemMCPTools();

  sdkServer.setRequestHandler(ListToolsRequestSchema, () => ({
    tools: tools.map((t) => ({
      name: t.name,
      description: t.description,
      inputSchema: { ...t.inputSchema, additionalProperties: false },
    })),
  }));

  sdkServer.setRequestHandler(CallToolRequestSchema, ({ params }) => {
    const matched = tools.find((t) => t.name === params.name);
    if (!matched) {
      throw new McpError(ErrorCode.InvalidParams, `Unknown tool: ${params.name}`);
    }
    const validation = validateMCPToolArguments(matched, params.arguments);
    if (!validation.ok) {
      throw new McpError(ErrorCode.InvalidParams, validation.error.message);
    }
    const res = executeStandaloneDesignSystemMCPTool(params.name, validation.args);
    return {
      ...(res.isError ? { isError: true } : {}),
      content: res.content.map((item) => ({ type: 'text' as const, text: item.text })),
    };
  });

  sdkServer.setRequestHandler(ListPromptsRequestSchema, () => ({
    prompts: [...getDesignSystemMCPPrompts()],
  }));

  sdkServer.setRequestHandler(GetPromptRequestSchema, ({ params }) => {
    const knownPrompts = getDesignSystemMCPPrompts();
    if (!knownPrompts.some((p) => p.name === params.name)) {
      throw new McpError(ErrorCode.InvalidParams, `Unknown prompt: ${params.name}`);
    }
    const pArgs = params.arguments ?? {};
    const task = pArgs['task'] ?? pArgs['resource'] ?? 'Build a compliant SVAdmin feature';
    return {
      description: `SVAdmin design-system prompt (${params.name})`,
      messages: [
        {
          role: 'user' as const,
          content: {
            type: 'text' as const,
            text: `${renderCanonicalLlmsSemanticMd()}\n${renderCanonicalDesignMd()}\nTask: ${task}`,
          },
        },
      ],
    };
  });

  return sdkServer;
}

export async function runStandaloneDesignSystemStdioServer(
  version = '1.0.0',
  options: StandaloneStdioServerOptions = {},
): Promise<void> {
  const maxFrameBytes = options.maxFrameBytes ?? DEFAULT_MAX_STDIO_FRAME_BYTES;
  const g = globalThis as {
    readonly process?: {
      readonly stdin?: StandaloneStdioServerOptions['stdin'];
      readonly stdout?: StandaloneStdioServerOptions['stdout'];
    };
  };
  const stdin = options.stdin ?? g.process?.stdin;
  const stdout = options.stdout ?? g.process?.stdout;
  const writeOut = (line: string): void => {
    stdout?.write?.(`${line}\n`);
  };
  if (!stdin?.on) return;
  stdin.setEncoding?.('utf8');

  await new Promise<void>((resolve) => {
    let buffer = '';
    let bufferBytes = 0;
    let discardingOversizedFrame = false;

    const emitOversizedError = (): void => {
      writeOut(
        JSON.stringify({
          jsonrpc: '2.0',
          id: null,
          error: {
            code: ErrorCode.InvalidRequest,
            message: `JSON-RPC frame exceeds maximum allowed buffer size (${maxFrameBytes} bytes)`,
          },
        }),
      );
    };

    const flushLine = (rawLine: string): void => {
      const trimmed = rawLine.trim();
      if (!trimmed) return;
      if (Buffer.byteLength(trimmed, 'utf8') > maxFrameBytes) {
        emitOversizedError();
        return;
      }
      let parsed: unknown;
      try {
        parsed = JSON.parse(trimmed);
      } catch {
        writeOut(
          JSON.stringify({
            jsonrpc: '2.0',
            id: null,
            error: { code: ErrorCode.ParseError, message: 'Parse error' },
          }),
        );
        return;
      }
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || typeof (parsed as { method?: unknown }).method !== 'string') {
        writeOut(
          JSON.stringify({
            jsonrpc: '2.0',
            id: null,
            error: { code: ErrorCode.InvalidRequest, message: 'Invalid Request' },
          }),
        );
        return;
      }
      const response = handleStandaloneDesignSystemJsonRpc(parsed as StandaloneMCPJsonRpcRequest, version);
      if (response !== null) writeOut(JSON.stringify(response));
    };

    stdin.on?.('data', (rawChunk = '') => {
      let text = typeof rawChunk === 'string' ? rawChunk : Buffer.from(rawChunk).toString('utf8');

      while (text.length > 0) {
        if (discardingOversizedFrame) {
          const nlIdx = text.indexOf('\n');
          if (nlIdx === -1) {
            // 仍在同一超长无换行帧中，直接 O(1) 丢弃分片，防止内存增长
            return;
          }
          discardingOversizedFrame = false;
          text = text.slice(nlIdx + 1);
          continue;
        }

        const nlIdx = text.indexOf('\n');
        if (nlIdx === -1) {
          const chunkBytes = Buffer.byteLength(text, 'utf8');
          if (bufferBytes + chunkBytes > maxFrameBytes) {
            buffer = '';
            bufferBytes = 0;
            discardingOversizedFrame = true;
            emitOversizedError();
            return;
          }
          buffer += text;
          bufferBytes += chunkBytes;
          return;
        }

        const segment = text.slice(0, nlIdx);
        text = text.slice(nlIdx + 1);
        const segmentBytes = Buffer.byteLength(segment, 'utf8');
        if (bufferBytes + segmentBytes > maxFrameBytes) {
          buffer = '';
          bufferBytes = 0;
          emitOversizedError();
          continue;
        }

        const completeLine = buffer + segment;
        buffer = '';
        bufferBytes = 0;
        flushLine(completeLine);
      }
    });

    stdin.on?.('end', () => {
      if (!discardingOversizedFrame && buffer.trim()) {
        flushLine(buffer);
      }
      buffer = '';
      bufferBytes = 0;
      resolve();
    });
  });
}
