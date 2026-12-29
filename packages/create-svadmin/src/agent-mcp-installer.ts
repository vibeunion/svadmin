/**
 * Multi-IDE MCP Config Installer & Zero-DataProvider Standalone `svadmin mcp --design-system` CLI Runner
 * (`packages/create-svadmin` — Horizon-11 `h11-10`).
 */

import fs from 'node:fs';
import path from 'node:path';
import pc from 'picocolors';

export type AgentClientName = 'default' | 'claude' | 'cursor' | 'vscode' | 'codex' | 'all';
export type SetupAgentMode = 'skill' | 'mcp' | 'both';

export interface GeneratedAgentMcpFile {
  readonly relativePath: string;
  readonly content: string;
}

export interface SetupAgentCheckReport {
  readonly ok: boolean;
  readonly checkedFiles: readonly string[];
  readonly missingFiles: readonly string[];
}

function mergeJsonMcpServerEntry(
  existingRaw: string | null,
  rootKey: 'mcpServers' | 'servers',
  serverName: string,
  entry: Readonly<Record<string, unknown>>,
): string {
  let base: Record<string, unknown> = {};
  if (existingRaw) {
    try {
      const parsed = JSON.parse(existingRaw) as unknown;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        base = { ...(parsed as Record<string, unknown>) };
      }
    } catch {
      base = {};
    }
  }
  const prevGroup =
    base[rootKey] && typeof base[rootKey] === 'object' && !Array.isArray(base[rootKey])
      ? (base[rootKey] as Record<string, unknown>)
      : {};
  base[rootKey] = {
    ...prevGroup,
    [serverName]: entry,
  };
  return `${JSON.stringify(base, null, 2)}\n`;
}

function mergeCodexTomlMcpEntry(existingRaw: string | null): string {
  const block = [
    '[mcp_servers.svadmin_design]',
    'command = "npx"',
    'args = ["-y", "create-svadmin", "mcp", "--design-system"]',
  ].join('\n');
  if (!existingRaw || !existingRaw.trim()) return `${block}\n`;
  if (existingRaw.includes('[mcp_servers.svadmin_design]')) return existingRaw;
  return `${existingRaw.replace(/\s+$/u, '')}\n\n${block}\n`;
}

export function buildAgentMcpConfigFiles(
  projectDirectory: string,
  client: AgentClientName,
): readonly GeneratedAgentMcpFile[] {
  const out: GeneratedAgentMcpFile[] = [];
  const stdioEntry = {
    command: 'npx',
    args: ['-y', 'create-svadmin', 'mcp', '--design-system'],
  };

  const readExisting = (rel: string): string | null => {
    const abs = path.join(projectDirectory, rel);
    return fs.existsSync(abs) ? fs.readFileSync(abs, 'utf8') : null;
  };

  if (client === 'claude' || client === 'default' || client === 'all') {
    out.push({
      relativePath: '.mcp.json',
      content: mergeJsonMcpServerEntry(readExisting('.mcp.json'), 'mcpServers', 'svadmin-design', stdioEntry),
    });
  }
  if (client === 'cursor' || client === 'all') {
    out.push({
      relativePath: '.cursor/mcp.json',
      content: mergeJsonMcpServerEntry(readExisting('.cursor/mcp.json'), 'mcpServers', 'svadmin-design', stdioEntry),
    });
  }
  if (client === 'vscode' || client === 'all') {
    out.push({
      relativePath: '.vscode/mcp.json',
      content: mergeJsonMcpServerEntry(
        readExisting('.vscode/mcp.json'),
        'servers',
        'svadmin-design',
        { type: 'stdio', ...stdioEntry },
      ),
    });
  }
  if (client === 'codex' || client === 'all') {
    out.push({
      relativePath: '.codex/config.toml',
      content: mergeCodexTomlMcpEntry(readExisting('.codex/config.toml')),
    });
  }

  return out;
}

export function buildExtraIdeSkillFiles(
  client: AgentClientName,
  combinedSkillMarkdown: string,
): readonly GeneratedAgentMcpFile[] {
  const out: GeneratedAgentMcpFile[] = [];
  if (client === 'vscode' || client === 'all') {
    out.push({
      relativePath: '.github/instructions/svadmin.instructions.md',
      content: [
        '---',
        'applyTo: "**/*.{svelte,ts}"',
        '---',
        '',
        combinedSkillMarkdown,
      ].join('\n'),
    });
  }
  if (client === 'codex' || client === 'all') {
    out.push({
      relativePath: '.agents/skills/svadmin/SKILL.md',
      content: combinedSkillMarkdown,
    });
  }
  return out;
}

export function checkAgentInstallationFiles(
  projectDirectory: string,
  expectedRelativePaths: readonly string[],
): SetupAgentCheckReport {
  const checkedFiles = [...new Set(expectedRelativePaths)];
  const missingFiles: string[] = [];
  for (const rel of checkedFiles) {
    const abs = path.join(projectDirectory, rel);
    if (!fs.existsSync(abs) || fs.statSync(abs).size === 0) {
      missingFiles.push(rel);
    }
  }
  return {
    ok: missingFiles.length === 0,
    checkedFiles,
    missingFiles,
  };
}

export async function mcpDesignSystemCommand(
  args: readonly string[],
  version = '1.0.0',
): Promise<void> {
  // 延迟加载 MCP 服务端依赖，避免打包 CLI 在执行非 MCP 命令时提前解析可选 SDK。
  const {
    handleStandaloneDesignSystemJsonRpc,
    listStandaloneDesignSystemMCPTools,
    runStandaloneDesignSystemStdioServer,
  } = await import('@svadmin/mcp/design-system');
  if (args.includes('--print-tools') || args.includes('--list-tools')) {
    const tools = listStandaloneDesignSystemMCPTools();
    console.log(JSON.stringify({ server: 'svadmin-design-system', version, count: tools.length, tools }, null, 2));
    return;
  }
  if (args.includes('--health')) {
    const initResp = handleStandaloneDesignSystemJsonRpc({ jsonrpc: '2.0', id: 1, method: 'initialize' }, version);
    console.log(JSON.stringify(initResp));
    return;
  }
  if (!args.includes('--design-system') && args.length > 0) {
    console.error(pc.yellow('Usage: svadmin mcp --design-system [--print-tools] [--health]'));
  }
  await runStandaloneDesignSystemStdioServer(version);
}
