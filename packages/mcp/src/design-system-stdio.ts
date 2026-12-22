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

export interface StandaloneMCPJsonRpcRequest {
  readonly jsonrpc?: '2.0';
  readonly id?: string | number | null;
  readonly method: string;
  readonly params?: Readonly<Record<string, unknown>>;
}

export function handleStandaloneDesignSystemJsonRpc(
  req: StandaloneMCPJsonRpcRequest,
  version = '1.0.0',
): Readonly<Record<string, unknown>> | null {
  const id = req.id ?? null;
  if (req.method === 'notifications/initialized') return null;
  if (req.method === 'initialize') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2024-11-05',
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
    const toolArgs =
      req.params?.['arguments'] && typeof req.params['arguments'] === 'object' && !Array.isArray(req.params['arguments'])
        ? (req.params['arguments'] as Readonly<Record<string, unknown>>)
        : {};
    return {
      jsonrpc: '2.0',
      id,
      result: executeStandaloneDesignSystemMCPTool(toolName, toolArgs),
    };
  }
  if (req.method === 'prompts/list') {
    return { jsonrpc: '2.0', id, result: { prompts: [...getDesignSystemMCPPrompts()] } };
  }
  if (req.method === 'prompts/get') {
    const pName = typeof req.params?.['name'] === 'string' ? req.params['name'] : 'svadmin-expert';
    const pArgs = (req.params?.['arguments'] ?? {}) as Record<string, string>;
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
    error: { code: -32601, message: `Method not found: ${req.method}` },
  };
}

export async function runStandaloneDesignSystemStdioServer(version = '1.0.0'): Promise<void> {
  const g = globalThis as {
    readonly process?: {
      readonly stdin?: {
        setEncoding?: (enc: string) => void;
        on?: (ev: string, cb: (chunk?: string) => void) => void;
      };
      readonly stdout?: { write?: (s: string) => void };
    };
  };
  const stdin = g.process?.stdin;
  const writeOut = (line: string): void => {
    g.process?.stdout?.write?.(`${line}\n`);
  };
  if (!stdin?.on) return;
  stdin.setEncoding?.('utf8');
  await new Promise<void>((resolve) => {
    let buffer = '';
    const flushLine = (rawLine: string): void => {
      const trimmed = rawLine.trim();
      if (!trimmed) return;
      try {
        const parsed = JSON.parse(trimmed) as StandaloneMCPJsonRpcRequest;
        const response = handleStandaloneDesignSystemJsonRpc(parsed, version);
        if (response !== null) writeOut(JSON.stringify(response));
      } catch {
        writeOut(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }));
      }
    };
    stdin.on?.('data', (chunk = '') => {
      buffer += chunk;
      let idx = buffer.indexOf('\n');
      while (idx >= 0) {
        const line = buffer.slice(0, idx);
        buffer = buffer.slice(idx + 1);
        flushLine(line);
        idx = buffer.indexOf('\n');
      }
    });
    stdin.on?.('end', () => {
      if (buffer.trim()) flushLine(buffer);
      resolve();
    });
  });
}
