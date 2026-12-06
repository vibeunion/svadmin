import { describe, expect, test } from 'bun:test';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseYamlLite } from './yaml-lite';
import { parseMockArguments } from './mock-command';
import { parseInitArguments } from './init-arguments';
import { buildSvelteKitScaffoldFiles } from './sveltekit-scaffold';
import { executeInfer } from './infer-command';

describe('Wave 27/30 CLI yaml, mock options, and ssr scaffold', () => {
  test('parses YAML subset with nested maps, arrays, and scalars', () => {
    const doc = parseYamlLite(`
openapi: "3.0.3"
components:
  schemas:
    Order:
      type: object
      required:
        - code
        - amount
      properties:
        code:
          type: string
        amount:
          type: number
`) as Record<string, unknown>;

    expect(doc['openapi']).toBe('3.0.3');
    const order = ((doc['components'] as Record<string, unknown>)['schemas'] as Record<string, unknown>)['Order'] as Record<string, unknown>;
    expect(order['type']).toBe('object');
    expect(order['required']).toEqual(['code', 'amount']);
  });

  test('infers resources from .yaml OpenAPI spec file', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'svadmin-yaml-infer-'));
    const yamlPath = join(dir, 'openapi.yaml');
    await writeFile(yamlPath, `openapi: "3.0.0"
components:
  schemas:
    Invoice:
      type: object
      properties:
        id:
          type: string
        total:
          type: number
        paid:
          type: boolean
`);
    try {
      const result = await executeInfer({ file: yamlPath, type: 'openapi', write: false });
      expect(result.resources.map((r) => r.name)).toContain('invoices');
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  test('parses mock server simulation flags and SvelteKit --ssr flag', () => {
    const mockOpts = parseMockArguments([
      '--port', '4100',
      '--delay', '120',
      '--error-rate', '0.25',
      '--seed', '42',
      '--persist', './mock-db.json',
    ]);
    expect(mockOpts).toEqual({
      port: 4100,
      delay: 120,
      errorRate: 0.25,
      seed: 42,
      persistPath: './mock-db.json',
    });

    const initArgs = parseInitArguments(['my-kit-app', '--framework', 'sveltekit', '--ssr']);
    expect(initArgs.framework).toBe('sveltekit');
    expect(initArgs.ssr).toBe(true);

    const files = buildSvelteKitScaffoldFiles('my-kit-app', { ssr: true });
    const layoutTs = files.find((f) => f.path === 'src/routes/+layout.ts');
    expect(layoutTs?.content).toContain('export const ssr = true');
  });
});
