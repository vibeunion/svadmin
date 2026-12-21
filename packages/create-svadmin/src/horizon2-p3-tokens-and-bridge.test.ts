import { afterEach, describe, expect, test } from 'bun:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  createBlockGalleryDevBridge,
  executeBlockGalleryLocalInstall,
  normalizeThemeSource,
  renderThemeStylesheet,
  scaffoldPublishableThemePackage,
} from './index';
import { exportBlockRegistryManifest } from './block-registry';

const tempDirs: string[] = [];

function makeTempDir(prefix: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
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

describe('Horizon-2 P3 (@svadmin/create): tokens sync/pack & BlockGallery dev bridge', () => {
  test('normalizes Figma Variables Dual-Mode JSON and scaffolds a publishable npm theme package', () => {
    const figmaSource = {
      schemaVersion: 'svadmin/figma-variables-v1',
      collections: [
        {
          id: 'col-1',
          name: 'Brand',
          defaultModeId: 'mode-light',
          modes: [
            { modeId: 'mode-light', name: 'Light' },
            { modeId: 'mode-dark', name: 'Dark' },
          ],
          variables: [
            {
              id: 'var:color/primary',
              name: 'color/primary',
              resolvedType: 'COLOR',
              valuesByMode: {
                'mode-light': { r: 0.0588, g: 0.4627, b: 0.4314, a: 1 },
                'mode-dark': { r: 0.1765, g: 0.8314, b: 0.749, a: 1 },
              },
              codeSyntax: { WEB: 'var(--primary)' },
            },
            {
              id: 'var:component/Button/radius',
              name: 'component/Button/radius',
              resolvedType: 'FLOAT',
              valuesByMode: {
                'mode-light': 10,
                'mode-dark': 10,
              },
              codeSyntax: { WEB: 'var(--svadmin-button-radius)' },
            },
          ],
        },
      ],
    };

    const bundle = normalizeThemeSource(figmaSource);
    expect(bundle.brandPrimary.toLowerCase()).toBe('#0f766e');
    expect(bundle.lightVars['--svadmin-button-radius']).toBe('10px');
    expect(bundle.darkVars['--primary']?.toLowerCase()).toBe('#2dd4bf');

    const css = renderThemeStylesheet(bundle);
    expect(css).toContain(':root {');
    expect(css).toContain('.dark, [data-theme="dark"] {');

    const outDir = path.join(makeTempDir('svadmin-theme-pack-'), 'enterprise-teal');
    const written = scaffoldPublishableThemePackage({
      packageName: '@acme/svadmin-theme-teal',
      outDir,
      bundle,
    });
    expect(written.length).toBe(6);

    const pkg = JSON.parse(fs.readFileSync(path.join(outDir, 'package.json'), 'utf8')) as {
      name: string;
      exports: Record<string, string>;
    };
    expect(pkg.name).toBe('@acme/svadmin-theme-teal');
    expect(pkg.exports['./theme.css']).toBe('./theme.css');
    expect(pkg.exports['./tokens.dtcg.json']).toBe('./tokens.dtcg.json');
  });

  test('executeBlockGalleryLocalInstall installs block DAG files strictly inside workspace and updates svadmin.materials.json', () => {
    const projectDir = makeTempDir('svadmin-block-bridge-');
    fs.writeFileSync(
      path.join(projectDir, 'package.json'),
      JSON.stringify({ name: 'bridge-app', version: '0.1.0' }, null, 2),
      'utf8',
    );

    const plugin = createBlockGalleryDevBridge({ projectDirectory: projectDir });
    expect(plugin.name).toBe('svadmin:block-gallery-dev-bridge');
    expect(plugin.apply).toBe('serve');

    const manifest = exportBlockRegistryManifest();
    const target = manifest.blocks[0];
    expect(target).toBeDefined();
    if (!target) return;

    const res = executeBlockGalleryLocalInstall(projectDir, manifest, {
      blockName: target.name,
    });

    expect(res.ok).toBe(true);
    expect(res.writtenFiles.length).toBeGreaterThan(0);
    expect(fs.existsSync(path.join(projectDir, 'svadmin.materials.json'))).toBe(true);
    for (const rel of res.writtenFiles) {
      expect(fs.existsSync(path.join(projectDir, rel))).toBe(true);
    }
  });
});
