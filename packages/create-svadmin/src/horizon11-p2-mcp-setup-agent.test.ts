import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'bun:test';
import {
  handleStandaloneDesignSystemJsonRpc,
  listStandaloneDesignSystemMCPTools,
  validateOpenUIDslSnippetOffline,
} from '@svadmin/mcp/design-system';
import { executeSetupAgent } from './setup-agent-command';

describe('Horizon-11 P2 (h11-10): Zero-DataProvider design-system MCP server & multi-IDE setup-agent installer', () => {
  const tempDirs: string[] = [];
  afterEach(() => {
    for (const dir of tempDirs.splice(0)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it('runs standalone zero-DataProvider design-system MCP JSON-RPC tools including OpenUI DSL validation', () => {
    const tools = listStandaloneDesignSystemMCPTools();
    const names = tools.map((t) => t.name);
    expect(names).toContain('svadmin_design_list');
    expect(names).toContain('svadmin_design_info');
    expect(names).toContain('svadmin_design_semantic');
    expect(names).toContain('svadmin_openui_validate');
    expect(names).toContain('svadmin_migration_advisor');

    const okDsl = validateOpenUIDslSnippetOffline(
      'root = Surface("ops", "Ops", [k1])\n$region = "ap-east"\nq1 = Query("metrics", { region: $region })\nk1 = Metric("QPS", "980")',
    );
    expect(okDsl.valid).toBe(true);
    expect(okDsl.reactiveVars).toEqual(['$region']);
    expect(okDsl.queries).toEqual(['q1']);

    const cyclicDsl = validateOpenUIDslSnippetOffline(
      'root = Surface("ops", "Ops", [a])\na = Stack([b])\nb = Stack([a])',
    );
    expect(cyclicDsl.valid).toBe(false);
    expect(cyclicDsl.issues.some((msg) => msg.includes('Cyclic'))).toBe(true);

    const rpcInit = handleStandaloneDesignSystemJsonRpc({ jsonrpc: '2.0', id: 1, method: 'initialize' }, '0.12.0');
    expect(JSON.stringify(rpcInit)).toContain('svadmin-design-system');

    const rpcCall = handleStandaloneDesignSystemJsonRpc({
      jsonrpc: '2.0',
      id: 2,
      method: 'tools/call',
      params: { name: 'svadmin_migration_advisor', arguments: { topic: 'density' } },
    });
    expect(JSON.stringify(rpcCall)).toContain('24px');
  });

  it('installs multi-IDE MCP configs & tiered skills for claude, cursor, vscode, and codex and passes --check', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'svadmin-h11-agent-'));
    tempDirs.push(tmpDir);

    // Pre-check before writing reports missing files cleanly
    const preCheck = executeSetupAgent({
      projectDirectory: tmpDir,
      target: 'all',
      mode: 'both',
      check: true,
      write: false,
    });
    expect(preCheck.checkReport?.ok).toBe(false);
    expect((preCheck.checkReport?.missingFiles.length ?? 0)).toBeGreaterThan(0);

    // Write both MCP configs & tiered skills for all 4 IDEs
    const written = executeSetupAgent({
      projectDirectory: tmpDir,
      target: 'all',
      mode: 'both',
      write: true,
    });
    expect(written.files.some((f) => f.relativePath === '.mcp.json')).toBe(true);
    expect(written.files.some((f) => f.relativePath === '.cursor/mcp.json')).toBe(true);
    expect(written.files.some((f) => f.relativePath === '.vscode/mcp.json')).toBe(true);
    expect(written.files.some((f) => f.relativePath === '.codex/config.toml')).toBe(true);
    expect(written.files.some((f) => f.relativePath === '.github/instructions/svadmin.instructions.md')).toBe(true);
    expect(written.files.some((f) => f.relativePath === '.agents/skills/svadmin/SKILL.md')).toBe(true);

    // Post-write --check passes 100%
    const postCheck = executeSetupAgent({
      projectDirectory: tmpDir,
      target: 'all',
      mode: 'both',
      check: true,
      write: false,
    });
    expect(postCheck.checkReport?.ok).toBe(true);
    expect(postCheck.checkReport?.missingFiles).toEqual([]);
  });
});
