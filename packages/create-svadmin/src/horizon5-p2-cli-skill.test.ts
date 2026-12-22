import { afterEach, describe, expect, it } from 'bun:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { loadScaffoldManifest } from './project-manifest';
import {
  blockCommand,
  buildAgentSkillBundle,
  executeSetupAgent,
  themeCommand,
} from './setup-agent-command';

const tempDirs: string[] = [];

function createTempProject(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'svadmin-h5-cli-'));
  tempDirs.push(dir);
  fs.writeFileSync(
    path.join(dir, 'package.json'),
    JSON.stringify(
      {
        name: 'h5-cli-fixture',
        version: '0.1.0',
        private: true,
        dependencies: {
          '@svadmin/core': '^0.91.0',
          '@svadmin/ui': '^0.149.0',
        },
      },
      null,
      2,
    ),
    'utf8',
  );
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('Horizon-5 P2 svadmin CLI (block add/diff, theme build, setup-agent)', () => {
  const scaffold = loadScaffoldManifest(
    path.resolve(import.meta.dir, '..', 'scaffold-manifest.json'),
  );

  it('installs a page block via `svadmin block add --write` and detects 3-way local edits via `svadmin block diff --json`', async () => {
    const projectDir = createTempProject();

    await blockCommand(['add', 'search-table', '--project-dir', projectDir, '--write'], scaffold);

    const installedFile = path.join(projectDir, 'src/features/search-table/SearchTable.svelte');
    expect(fs.existsSync(installedFile)).toBe(true);

    // Modify the installed block locally to trigger local-modified diff detection
    const original = fs.readFileSync(installedFile, 'utf8');
    fs.writeFileSync(installedFile, `${original}\n<!-- Custom local operator note -->\n`, 'utf8');

    const capturedLogs: string[] = [];
    const origLog = console.log;
    console.log = (...args: unknown[]) => {
      capturedLogs.push(args.map(String).join(' '));
    };
    try {
      await blockCommand(['diff', 'search-table', '--project-dir', projectDir, '--json'], scaffold);
    } finally {
      console.log = origLog;
    }

    const diffPayload = JSON.parse(capturedLogs.join('\n')) as Array<{
      path?: string;
      relativePath?: string;
      status: string;
      unifiedDiff?: string;
    }>;
    expect(diffPayload.length).toBeGreaterThanOrEqual(1);
    expect(diffPayload[0]?.relativePath ?? diffPayload[0]?.path).toContain('SearchTable.svelte');
    expect(diffPayload[0]?.status).toMatch(/modified|conflict/);
    expect(diffPayload[0]?.unifiedDiff).toContain('Custom local operator note');
  });

  it('compiles dual-mode theme CSS and a publishable theme package via `svadmin theme build`', () => {
    const projectDir = createTempProject();
    const outCss = path.join(projectDir, 'src/styles/brand-theme.css');
    const pkgDir = path.join(projectDir, 'packages/brand-theme');

    themeCommand([
      'build',
      '--seed',
      '#0f766e',
      '--out',
      outCss,
      '--package',
      '@example/svadmin-theme-teal',
      '--package-dir',
      pkgDir,
    ]);

    expect(fs.existsSync(outCss)).toBe(true);
    const cssText = fs.readFileSync(outCss, 'utf8');
    expect(cssText).toContain('--primary: #0f766e;');
    expect(cssText).toContain('.dark, [data-theme="dark"]');

    expect(fs.existsSync(path.join(pkgDir, 'package.json'))).toBe(true);
    expect(fs.existsSync(path.join(pkgDir, 'tokens.dtcg.json'))).toBe(true);
    expect(fs.existsSync(path.join(pkgDir, 'figma-variables.json'))).toBe(true);
  });

  it('generates zero-hallucination coding-agent skill files (`SKILL.md`, catalog reference, cursor rule) from single-source component catalog', () => {
    const projectDir = createTempProject();
    const bundle = buildAgentSkillBundle({ target: 'all' });
    expect(bundle.componentCount).toBeGreaterThan(100);

    const { written } = executeSetupAgent({
      projectDirectory: projectDir,
      target: 'all',
      write: true,
    });

    expect(written.length).toBe(11);
    const skillMd = fs.readFileSync(path.join(projectDir, 'skills/svadmin/SKILL.md'), 'utf8');
    const overviewMd = fs.readFileSync(
      path.join(projectDir, 'skills/svadmin/overview/architecture-and-tokens.md'),
      'utf8',
    );
    const patternsMd = fs.readFileSync(
      path.join(projectDir, 'skills/svadmin/patterns/enterprise-b2b-and-migration.md'),
      'utf8',
    );
    const catalogMd = fs.readFileSync(
      path.join(projectDir, 'skills/svadmin/references/components-catalog.md'),
      'utf8',
    );
    const cursorMdc = fs.readFileSync(path.join(projectDir, '.cursor/rules/svadmin.mdc'), 'utf8');

    expect(skillMd).toContain('name: svadmin');
    expect(overviewMd).toContain('Four-Layer Package Architecture');
    expect(patternsMd).toContain('Migration Diffs');
    expect(catalogMd).toContain('`AutoTable`');
    expect(catalogMd).toContain('`RichSelect`');
    expect(cursorMdc).toContain('globs: ["**/*.svelte", "**/*.ts"]');
  });
});
