import { afterEach, describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { compileSurfaceSourceInput, surfaceCommand } from './surface-command';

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

const SAMPLE_SPEC = {
  schemaVersion: 'surface/v1',
  catalogVersion: 'svadmin/styled-v1+business/v1+rich/v1+charts/v1',
  surfaceId: 'ops_multi_target',
  title: 'Ops Multi Target',
  layout: { type: 'grid', columns: 12, gap: 'md' },
  dataSources: [
    {
      id: 'orders_src',
      type: 'resource-list',
      resource: 'orders',
      pageSize: 20,
    },
  ],
  widgets: [
    {
      id: 'kpi_total',
      type: 'metric',
      props: { label: 'Total Orders', format: 'number', tone: 'info' },
      binding: { sourceId: 'orders_src', pointer: '/total' },
      placement: { columnSpan: 4 },
    },
    {
      id: 'orders_table',
      type: 'resource-table',
      props: {
        title: 'Recent Orders',
        columns: [
          { field: 'id', label: 'Order ID' },
          { field: 'customer', label: 'Customer' },
          { field: 'amount', label: 'Amount' },
        ],
      },
      binding: { sourceId: 'orders_src', pointer: '/items' },
      placement: { columnSpan: 8 },
    },
  ],
};

function assertRustfmtOk(code: string, label: string): void {
  const res = spawnSync('rustfmt', ['--edition', '2024', '--emit', 'stdout'], {
    input: code,
    encoding: 'utf8',
  });
  expect(res.error).toBeUndefined();
  expect(res.status, `rustfmt failed for ${label}: ${res.stderr}`).toBe(0);
}

describe('surface multi-target CLI and patch writeback', () => {
  test('compiles to svelte, gpui-svelte, and rust-gpui targets cleanly', () => {
    const sourceText = JSON.stringify(SAMPLE_SPEC, null, 2);

    const webOut = compileSurfaceSourceInput({ sourceText, sourcePath: 'ops.surface.json', target: 'svelte' });
    expect(webOut.target).toBe('svelte');
    expect(webOut.manifest.blocks[0]?.requires).toContain('@svadmin/ui');

    const gpuiOut = compileSurfaceSourceInput({ sourceText, sourcePath: 'ops.surface.json', target: 'gpui-svelte' });
    expect(gpuiOut.target).toBe('gpui-svelte');
    expect(gpuiOut.manifest.blocks[0]?.requires).toEqual(['@svadmin/core', '@svadmin/gpui']);
    expect(gpuiOut.artifact.svelteCode).toContain('var(--sv-gpui-bg)');
    expect(gpuiOut.artifact.svelteCode).not.toContain('bind:value');
    expect(gpuiOut.artifact.svelteCode).not.toContain('<table');
    expect(gpuiOut.artifact.svelteCode).not.toContain('<select');

    const rustOut = compileSurfaceSourceInput({ sourceText, sourcePath: 'ops.surface.json', target: 'rust-gpui' });
    expect(rustOut.target).toBe('rust-gpui');
    expect(rustOut.rustArtifact?.edition).toBe('2024');
    expect(rustOut.rustArtifact?.files.map((f) => f.path)).toEqual([
      'Cargo.toml',
      'src/surface_view.rs',
      'src/main.rs',
    ]);
  });

  test('writes standalone rust-gpui crate with --out and --write and passes rustfmt', () => {
    const dir = makeTempDir('svadmin-rust-gpui-');
    const specFile = path.join(dir, 'ops.surface.json');
    const outDir = path.join(dir, 'rust-crate');
    fs.writeFileSync(specFile, JSON.stringify(SAMPLE_SPEC, null, 2), 'utf8');

    const originalLog = console.log;
    const logs: string[] = [];
    console.log = (...args: unknown[]) => { logs.push(args.join(' ')); };
    try {
      surfaceCommand([specFile, '--target', 'rust-gpui', '--out', outDir, '--write', '--json']);
    } finally {
      console.log = originalLog;
    }

    const parsed = JSON.parse(logs.join('\n')) as {
      mode: string;
      target: string;
      wrote: boolean;
      files: string[];
    };
    expect(parsed.mode).toBe('standalone-rust-crate');
    expect(parsed.target).toBe('rust-gpui');
    expect(parsed.wrote).toBe(true);

    const cargo = fs.readFileSync(path.join(outDir, 'Cargo.toml'), 'utf8');
    const viewRs = fs.readFileSync(path.join(outDir, 'src/surface_view.rs'), 'utf8');
    const mainRs = fs.readFileSync(path.join(outDir, 'src/main.rs'), 'utf8');
    expect(cargo).toContain('edition = "2024"');
    assertRustfmtOk(viewRs, 'src/surface_view.rs');
    assertRustfmtOk(mainRs, 'src/main.rs');
  });

  test('applies --patch and enforces Fail-Closed policy validation after patching', () => {
    const dir = makeTempDir('svadmin-patch-cli-');
    const specFile = path.join(dir, 'ops.surface.json');
    const patchFile = path.join(dir, 'patch.json');
    const badPatchFile = path.join(dir, 'bad-patch.json');
    const policyFile = path.join(dir, 'policy.json');
    const outFile = path.join(dir, 'OpsBoardGpui.svelte');

    fs.writeFileSync(specFile, JSON.stringify(SAMPLE_SPEC, null, 2), 'utf8');
    fs.writeFileSync(
      policyFile,
      JSON.stringify({
        resources: {
          orders: { readFields: ['id', 'customer', 'amount', 'total'] },
        },
      }),
      'utf8',
    );
    fs.writeFileSync(
      patchFile,
      JSON.stringify([
        { op: 'updateSurfaceTitle', title: 'Patched Ops Board' },
        { op: 'hideTableColumn', widgetId: 'orders_table', columnKey: 'amount' },
      ]),
      'utf8',
    );
    fs.writeFileSync(
      badPatchFile,
      JSON.stringify({
        op: 'updateWidgetProps',
        widgetId: 'orders_table',
        props: {
          columns: [{ field: 'secret_ssn', label: 'SSN' }],
        },
      }),
      'utf8',
    );

    const originalLog = console.log;
    console.log = () => undefined;
    try {
      surfaceCommand([
        specFile,
        '--target', 'gpui-svelte',
        '--policy', policyFile,
        '--patch', patchFile,
        '--out', outFile,
        '--write',
        '--json',
      ]);
    } finally {
      console.log = originalLog;
    }

    const written = fs.readFileSync(outFile, 'utf8');
    expect(written).toContain('Patched Ops Board');
    expect(written).not.toContain('>Amount<');

    expect(() =>
      surfaceCommand([
        specFile,
        '--target', 'gpui-svelte',
        '--policy', policyFile,
        '--patch', badPatchFile,
        '--out', outFile,
        '--write',
      ]),
    ).toThrow(/Patched SurfaceSpec validation failed|field_denied/);
  });
});
