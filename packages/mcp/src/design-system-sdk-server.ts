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
  executeStandaloneDesignSystemMCPTool,
  listStandaloneDesignSystemMCPTools,
} from './design-system-stdio';
import { getDesignSystemMCPPrompts, renderCanonicalDesignMd, renderCanonicalLlmsSemanticMd } from './design-system-mcp';
import { validateMCPToolArguments } from './schema-validation';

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
