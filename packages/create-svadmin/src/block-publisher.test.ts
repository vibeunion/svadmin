import { describe, expect, it } from 'bun:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  isNpmRegistrySpecifier,
  loadBlockRegistryFromFile,
  packFeatureAsRegistryManifest,
  planAddRegistryBlock,
  resolveNpmBlockRegistryPath,
  runPackBlockCli,
} from './block-registry';
import { runDesignLintOnPath } from './design-lint-command';

describe('Wave 7a: decentralized block publisher, npm: block resolver & design-lint CLI', () => {
  it('packs a local feature directory into a validated svadmin-block-registry/v1 manifest with WebMCP & token tags', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'svadmin-pack-block-'));
    const featureDir = path.join(tmpDir, 'order-audit');
    fs.mkdirSync(featureDir, { recursive: true });

    fs.writeFileSync(
      path.join(featureDir, 'OrderAuditBoard.svelte'),
      `<script lang="ts">
  import { AutoTable, bindAutoTableAgentTools } from '@svadmin/ui';
  import { Type } from 'typebox';
  const schema = Type.Object({ id: Type.String() });
</script>
<div style="background: var(--svadmin-card-bg); border-color: var(--svadmin-table-border-color);">
  <AutoTable data={[]} />
</div>
`,
      'utf8',
    );
    fs.writeFileSync(
      path.join(featureDir, 'OrderAuditBoard.test.ts'),
      '// ignored test file\n',
      'utf8',
    );

    const manifest = packFeatureAsRegistryManifest({
      sourceDirectory: featureDir,
      registryName: 'team-commerce-blocks',
      title: 'Order Audit Board',
      titleZh: '订单审计看板',
    });

    expect(manifest.$schemaVersion).toBe('svadmin-block-registry/v1');
    expect(manifest.name).toBe('team-commerce-blocks');
    expect(manifest.blocks).toHaveLength(1);
    const block = manifest.blocks[0];
    if (!block) throw new Error('Expected packed block');
    expect(block.name).toBe('order-audit');
    expect(block.files).toHaveLength(1);
    expect(block.files[0]?.path).toBe('src/blocks/order-audit/OrderAuditBoard.svelte');
    expect(block.requires).toContain('@svadmin/ui');
    expect(block.requires).toContain('typebox');
    expect(block.tags).toContain('webmcp-ready');
    expect(block.tags).toContain('tokenized');

    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('resolves npm:@scope/pkg block registries from node_modules and plans block installation', () => {
    const projectDir = fs.mkdtempSync(path.join(os.tmpdir(), 'svadmin-npm-block-'));
    fs.writeFileSync(
      path.join(projectDir, 'package.json'),
      JSON.stringify({ name: 'consumer-app', version: '0.1.0' }),
      'utf8',
    );

    const featureDir = path.join(projectDir, 'authoring', 'sla-monitor');
    fs.mkdirSync(featureDir, { recursive: true });
    fs.writeFileSync(
      path.join(featureDir, 'SlaMonitor.svelte'),
      `<script lang="ts">\n  import { MetricBlock } from '@svadmin/ui';\n</script>\n<MetricBlock label="SLA" value="99.98%" />\n`,
      'utf8',
    );

    const pkgDir = path.join(projectDir, 'node_modules', '@team', 'ops-blocks');
    fs.mkdirSync(pkgDir, { recursive: true });
    const outRegistryPath = path.join(pkgDir, 'custom-blocks.json');
    fs.writeFileSync(
      path.join(pkgDir, 'package.json'),
      JSON.stringify({
        name: '@team/ops-blocks',
        version: '1.2.0',
        svadminBlocks: 'custom-blocks.json',
      }),
      'utf8',
    );

    runPackBlockCli(
      ['--pack', featureDir, '--registry-name', 'team-ops-blocks', '--out', outRegistryPath],
      projectDir,
    );

    expect(isNpmRegistrySpecifier('npm:@team/ops-blocks')).toBe(true);
    expect(isNpmRegistrySpecifier('npm:@team/ops-blocks/../secret.json')).toBe(false);

    const resolvedPath = resolveNpmBlockRegistryPath('npm:@team/ops-blocks', projectDir);
    expect(resolvedPath).toBe(outRegistryPath);

    const loaded = loadBlockRegistryFromFile('npm:@team/ops-blocks', projectDir);
    expect(loaded.name).toBe('team-ops-blocks');
    const plan = planAddRegistryBlock(projectDir, loaded, 'sla-monitor');
    expect(plan.entries).toHaveLength(1);
    expect(plan.entries[0]?.action).toBe('create');

    fs.rmSync(projectDir, { recursive: true, force: true });
  });

  it('runs design-lint path scanner over Svelte files and flags governance issues cleanly', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'svadmin-design-lint-'));
    const badFile = path.join(tmpDir, 'BadPanel.svelte');
    fs.writeFileSync(
      badFile,
      `<script>\n  export let legacy = true;\n</script>\n<div class="bg-[#ff00aa]"><button onclick={() => {}}><TrashIcon /></button></div>\n`,
      'utf8',
    );

    const report = runDesignLintOnPath(tmpDir);
    expect(report.errorCount).toBe(1);
    expect(report.warningCount).toBe(2);
    expect(report.violations.length).toBe(3);
    expect(report.passed).toBe(false);

    fs.rmSync(tmpDir, { recursive: true, force: true });
  });
});
