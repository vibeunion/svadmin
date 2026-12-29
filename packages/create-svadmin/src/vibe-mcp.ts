import type { CallToolResult, GetPromptResult } from '@modelcontextprotocol/sdk/types.js';
import { inspectVibePage, readVibePreview, searchVibePages } from './vibe-catalog';

const annotations = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};

function referenceResult(read: () => CallToolResult): CallToolResult {
  try {
    return read();
  } catch {
    // MCP 客户端只收到材料读取失败，不暴露安装路径或原始文件系统错误。
    return {
      isError: true,
      content: [{ type: 'text', text: 'Unable to read shipped svadmin reference materials. Check the installed package.' }],
    };
  }
}

export async function createVibeMcpServer(packageRoot: string, version: string) {
  // 延迟加载设计系统 MCP 依赖，避免未安装可选 SDK 的打包 CLI 在执行非 MCP 命令时提前解析模块。
  const {
    createDesignSystemMCPTools,
    executeDesignSystemMCPTool,
    getDesignSystemMCPPrompts,
    renderCanonicalDesignMd,
    renderCanonicalLlmsSemanticMd,
  } = await import('@svadmin/mcp/design-system');
  const { Server } = await import('@modelcontextprotocol/sdk/server/index.js');
  const {
    ListToolsRequestSchema,
    CallToolRequestSchema,
    ListPromptsRequestSchema,
    GetPromptRequestSchema,
  } = await import('@modelcontextprotocol/sdk/types.js');
  const { Type } = await import('typebox');
  const { Value } = await import('typebox/value');
  const server = new Server({ name: 'svadmin-vibe', version }, {
    capabilities: { tools: {}, prompts: {} },
    instructions: 'Read-only shipped design references and SVAdmin Design System catalog (`svadmin_design_*`). Query components, 3-tier OKLCH tokens, semantic `data-slot` anatomy, `design.md`, `llms-semantic.md`, and run `svadmin_design_lint` before finalizing code. Reference images are not evidence that customer edits passed tests.',
  });
  const page = Type.Union(searchVibePages('').map(item => Type.Literal(item.id)));
  const searchInput = Type.Object({ query: Type.Optional(Type.String({ maxLength: 256 })) }, { additionalProperties: false });
  const inspectInput = Type.Object({ page }, { additionalProperties: false });
  const previewInput = Type.Object({
    page, viewport: Type.Union([Type.Literal('desktop'), Type.Literal('mobile')]),
  }, { additionalProperties: false });
  const invalidArguments = (): CallToolResult => ({
    isError: true,
    content: [{ type: 'text', text: 'Invalid tool arguments. Follow the schema returned by tools/list.' }],
  });
  const definitions = [
    { name: 'svadmin_vibe_search', schema: searchInput,
      description: 'Search shipped admin page families by Chinese/English keywords, IDs or components. All words must match; omit arguments or query to list all pages.' },
    { name: 'svadmin_vibe_inspect', schema: inspectInput,
      description: 'Read a shipped page with source, resource contracts, demo provider, design guidance and acceptance checks. Not a standalone page installer.' },
    { name: 'svadmin_vibe_preview', schema: previewInput,
      description: 'Read a shipped desktop or mobile PNG. A visual reference, not a current screenshot of the customer application.' },
  ];
  const designTools = createDesignSystemMCPTools();
  const designToolNames = new Set(designTools.map(tool => tool.name));

  server.setRequestHandler(ListToolsRequestSchema, () => ({
    tools: [
      ...definitions.map(({ name, description, schema }) => ({
        name, description, annotations,
        inputSchema: { ...schema, type: 'object' as const },
      })),
      ...designTools.map(tool => ({
        name: tool.name,
        description: tool.description,
        annotations,
        inputSchema: { ...tool.inputSchema, additionalProperties: false },
      })),
    ],
  }));

  server.setRequestHandler(ListPromptsRequestSchema, () => ({
    prompts: [...getDesignSystemMCPPrompts()],
  }));

  server.setRequestHandler(GetPromptRequestSchema, ({ params }): GetPromptResult => {
    const promptArgs = params.arguments ?? {};
    if (params.name === 'svadmin-expert') {
      const task = promptArgs['task'] ?? 'Build a compliant SVAdmin feature';
      return {
        description: 'SVAdmin Svelte 5 Runes + Tailwind v4 CSS-first architectural context',
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: `${renderCanonicalLlmsSemanticMd()}\n${renderCanonicalDesignMd()}\nTask: ${task}`,
            },
          },
        ],
      };
    }
    if (params.name === 'svadmin-page-generator') {
      const resource = promptArgs['resource'] ?? 'items';
      const pattern = promptArgs['pattern'] ?? 'crud-table';
      const demo = executeDesignSystemMCPTool('svadmin_design_demo', { scenario: pattern });
      const starter = demo.isError ? '' : `\nReference template:\n${demo.content[0]?.text ?? ''}`;
      return {
        description: `Generate SVAdmin ${pattern} page for resource "${resource}"`,
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: `${renderCanonicalLlmsSemanticMd()}\nGenerate a Svelte 5 Runes workspace page for resource "${resource}" using pattern "${pattern}".${starter}`,
            },
          },
        ],
      };
    }
    throw new Error(`Unknown prompt: ${params.name}`);
  });

  // 使用 SDK 的公开底层 API，在严格校验前规范化协议允许省略的 arguments。
  server.setRequestHandler(CallToolRequestSchema, ({ params }): CallToolResult => {
    const args = (params.arguments ?? {}) as Record<string, unknown>;
    const matchedDesignTool = designTools.find(t => t.name === params.name);
    if (matchedDesignTool && designToolNames.has(params.name)) {
      const allowedKeys = new Set(Object.keys(matchedDesignTool.inputSchema.properties ?? {}));
      if (Object.keys(args).some(k => !allowedKeys.has(k))) return invalidArguments();
      for (const reqKey of matchedDesignTool.inputSchema.required ?? []) {
        if (typeof args[reqKey] !== 'string') return invalidArguments();
      }
      const res = executeDesignSystemMCPTool(params.name, args);
      return {
        ...(res.isError ? { isError: true } : {}),
        content: res.content.map(c => ({ type: 'text' as const, text: c.text })),
      };
    }
    switch (params.name) {
      case 'svadmin_vibe_search': {
        if (!Value.Check(searchInput, args)) return invalidArguments();
        const { query } = args;
        return { content: [{ type: 'text', text: JSON.stringify({ pages: searchVibePages(query ?? '') }) }] };
      }
      case 'svadmin_vibe_inspect': {
        if (!Value.Check(inspectInput, args)) return invalidArguments();
        const { page } = args;
        return referenceResult(() => ({
          content: [{ type: 'text', text: JSON.stringify(inspectVibePage(packageRoot, page)) }],
        }));
      }
      case 'svadmin_vibe_preview': {
        if (!Value.Check(previewInput, args)) return invalidArguments();
        const { page, viewport } = args;
        return referenceResult(() => ({
          content: [
            { type: 'text', text: `Shipped reference: ${page}/${viewport}. Not current customer acceptance evidence.` },
            { type: 'image', mimeType: 'image/png', data: readVibePreview(packageRoot, page, viewport).toString('base64') },
          ],
        }));
      }
      default:
        return { isError: true, content: [{ type: 'text', text: 'Unknown tool. Use tools/list to discover the read-only catalog tools.' }] };
    }
  });
  return server;
}

export async function serveVibeMcp(packageRoot: string, version: string): Promise<void> {
  const { StdioServerTransport } = await import('@modelcontextprotocol/sdk/server/stdio.js');
  const server = await createVibeMcpServer(packageRoot, version);
  const close = () => {
    void server.close().catch(() => {
      console.error('Unable to close svadmin vibe MCP transport.');
      process.exitCode = 1;
    });
  };
  server.onerror = () => { console.error('svadmin vibe MCP transport error.'); };
  server.onclose = () => {
    process.stdin.off('end', close);
    process.off('SIGINT', close);
    process.off('SIGTERM', close);
  };
  process.stdin.once('end', close);
  process.once('SIGINT', close);
  process.once('SIGTERM', close);
  await server.connect(new StdioServerTransport(process.stdin, process.stdout, { maxBufferSize: 64 * 1024 }));
}
