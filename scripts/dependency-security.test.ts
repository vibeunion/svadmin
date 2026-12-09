import { expect, test } from 'bun:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { parseAudit, verifyPatchIntegrity, withAuditSnapshot } from './audit-dependencies';
import patches from './security-patches.json';

const root = resolve(import.meta.dir, '..');
const packageRoot = process.env['SVADMIN_SECURITY_PACKAGE_ROOT'] ?? root;
const require = createRequire(join(packageRoot, 'package.json'));

test('node-server static files cannot bypass path authentication through a second decode', async () => {
  const { Hono }: typeof import('hono') = require('hono');
  const { serveStatic }: typeof import('@hono/node-server/serve-static') = require('@hono/node-server/serve-static');
  const directory = mkdtempSync(join(tmpdir(), 'svadmin-static-security-'));
  try {
    mkdirSync(join(directory, 'static/admin'), { recursive: true });
    writeFileSync(join(directory, 'static/admin/secret.txt'), 'private content');
    writeFileSync(join(directory, 'static/hello world.txt'), 'public content');
    writeFileSync(join(directory, 'static/炎.txt'), 'public unicode');
    const app = new Hono();
    app.use('/static/admin/*', c => c.text('Unauthorized', 401));
    app.use('/static/*', serveStatic({ root: directory }));

    for (const path of ['/static/admin/secret.txt', '/static/%61dmin/secret.txt']) {
      const response = await app.request(path);
      expect(response.status).toBe(401);
      expect(await response.text()).toBe('Unauthorized');
    }
    // 恶意编码在路由与静态文件解析之间不能被再次解码为受保护路径。
    const bypass = await app.request('/static/%%36%31dmin/secret.txt');
    expect(bypass.status).toBe(404);
    expect(await bypass.text()).not.toContain('private content');

    for (const [path, content] of [
      ['/static/hello%20world.txt', 'public content'],
      ['/static/%E7%82%8E.txt', 'public unicode'],
    ] as const) {
      const response = await app.request(path);
      expect(response.status).toBe(200);
      expect(await response.text()).toBe(content);
    }
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test('glob 7 remains compatible with the patched minimatch 11 matcher', async () => {
  const glob = require('glob') as {
    hasMagic: (pattern: string) => boolean;
    sync: (pattern: string, options: { cwd: string; nodir: boolean; dot?: boolean; nonull?: boolean; ignore?: string }) => string[];
    (pattern: string, options: { cwd: string; nodir: boolean }, callback: (error: Error | null, matches?: string[]) => void): void;
  };
  const directory = mkdtempSync(join(tmpdir(), 'svadmin-glob-compat-'));
  try {
    mkdirSync(join(directory, 'nested'), { recursive: true });
    writeFileSync(join(directory, 'root.json'), '{}');
    writeFileSync(join(directory, '.hidden.json'), '{}');
    writeFileSync(join(directory, 'literal[1].txt'), 'fixture');
    writeFileSync(join(directory, 'nested', 'child.json'), '{}');
    expect(glob.sync('**/*.json', { cwd: directory, nodir: true })).toEqual([
      'nested/child.json', 'root.json',
    ]);
    expect(glob.sync('*.json', { cwd: directory, nodir: true, dot: true })).toEqual([
      '.hidden.json', 'root.json',
    ]);
    expect(glob.sync('**/*.json', { cwd: directory, nodir: true, ignore: 'nested/**' })).toEqual(['root.json']);
    expect(glob.sync('bar?.{js,ts}', { cwd: directory, nodir: true, nonull: true })).toEqual(['bar?.js', 'bar?.ts']);
    expect(glob.sync('!(root).json', { cwd: directory, nodir: true })).toEqual([]);
    expect(glob.sync('literal\\[1\\].txt', { cwd: directory, nodir: true })).toEqual(['literal[1].txt']);
    expect(glob.hasMagic('[r]oot.json')).toBe(true);
    expect(glob.hasMagic('literal\\[1\\].txt')).toBe(false);
    expect(glob.sync('[r]oot.json', { cwd: directory, nodir: true })).toEqual(['root.json']);
    expect(glob.sync('*.json', { cwd: directory, nodir: true, ignore: '[r]oot.json' })).toEqual([]);
    expect(glob.sync('[.]hidden.json', { cwd: directory, nodir: true })).toEqual([]);
    expect(glob.sync('[.]hidden.json', { cwd: directory, nodir: true, dot: true })).toEqual(['.hidden.json']);
    await new Promise<void>((resolve, reject) => {
      glob('**/*.json', { cwd: directory, nodir: true }, (error, matches = []) => {
        if (error) {
          reject(error);
          return;
        }
        expect(matches).toEqual(['nested/child.json', 'root.json']);
        resolve();
      });
    });
    const archiveUtils: { file: { expand: (options: { cwd: string; nodir: boolean }, pattern: string) => string[] } } = require('archiver-utils');
    expect(archiveUtils.file.expand({ cwd: directory, nodir: true }, '**/*.json')).toEqual(['nested/child.json', 'root.json']);
    const rimraf: { sync: (pattern: string) => void } = require('rimraf');
    rimraf.sync(join(directory, '[r]oot.json'));
    expect(existsSync(join(directory, 'root.json'))).toBe(false);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test('glob bounds ignore brace expansion with the same limit as matched patterns', () => {
  const glob = require('glob') as {
    sync: (pattern: string, options: { cwd: string; nodir: boolean; ignore?: string }) => string[];
  };
  // ignore 走与模式相同的 braceExpandMax=10000，否则 ignore 会成为花括号放大入口。
  const braceList = (names: string[]): string => `{${names.join(',')}}`;
  const directory = mkdtempSync(join(tmpdir(), 'svadmin-glob-ignore-bound-'));
  try {
    for (const name of ['keep.txt', 'drop-a.txt', 'drop-b.txt']) {
      writeFileSync(join(directory, name), 'fixture');
    }
    expect(glob.sync('*.txt', { cwd: directory, nodir: true, ignore: braceList(['drop-a.txt', 'drop-b.txt']) }))
      .toEqual(['keep.txt']);

    const names = Array.from({ length: 10_001 }, (_, index) => `${index}.json`);
    for (const name of names) writeFileSync(join(directory, name), '{}');
    // 分支数与名称同长控制，使模式长度仍低于 64KB 上限，分离出花括号展开上限本身。
    const braceIgnore = `{${names.map((name) => name.slice(0, -'.json'.length)).join(',')}}.json`;
    // 第 10001 个分支被上限截断，因此仍在 ignore 之外；模式侧匹配同样只展开前 10000 个分支。
    expect(glob.sync('*.json', { cwd: directory, nodir: true, ignore: braceIgnore }))
      .toEqual([names[names.length - 1]]);
    expect(glob.sync(braceIgnore, { cwd: directory, nodir: true }).length).toBe(10_000);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}, 30_000);

interface Ast { type: string; value?: string; nodes?: Ast[]; depth?: number; invalid?: boolean }
type BraceMethod = (input: string | Ast, options?: Record<string, unknown>) => unknown;
interface Braces {
  (input: string, options?: Record<string, unknown>): unknown;
  parse: BraceMethod;
  compile: BraceMethod;
  expand: BraceMethod;
  stringify: BraceMethod;
}
const braces: Braces = require('braces');
const pattern = (depth: number, open = '{', close = '}'): string =>
  open.repeat(depth) + 'x' + close.repeat(depth);
const deepAst = (depth: number): Ast => {
  let node: Ast = { type: 'text', value: 'x' };
  for (let i = 0; i < depth; i++) node = { type: 'paren', depth: 0, nodes: [node] };
  return { type: 'root', nodes: [node] };
};
const depthError = (operation: () => unknown): void => {
  expect(operation).toThrow(SyntaxError);
  expect(operation).toThrow('Brace nesting exceeds maximum depth');
};

for (const method of ['parse', 'compile', 'expand', 'stringify'] as const) {
  test(`braces ${method}: bounded brace, parenthesis and mixed nesting`, () => {
    for (const [open, close] of [['{', '}'], ['(', ')']] as const) {
      expect(() => braces[method](pattern(128, open, close))).not.toThrow();
      depthError(() => braces[method](pattern(129, open, close)));
      depthError(() => braces[method](open.repeat(129)));
      depthError(() => braces[method](pattern(4900, open, close)));
    }
    depthError(() => braces[method](pattern(65, '{(', ')}')));
  });
}
for (const method of ['compile', 'expand', 'stringify'] as const) {
  test(`braces ${method}: direct and internal AST inputs cannot bypass the depth bound`, () => {
    const internal: BraceMethod = require(`braces/lib/${method}`);
    for (const operation of [braces[method], internal]) {
      expect(() => operation(deepAst(128))).not.toThrow();
      depthError(() => operation(deepAst(129)));
      depthError(() => operation(deepAst(12000)));
    }
  });
}
test('braces preserves normal expansion, escaped literals and fallback protection', () => {
  expect(braces.expand('x/{a,b}/{1..3}')).toEqual(['x/a/1', 'x/a/2', 'x/a/3', 'x/b/1', 'x/b/2', 'x/b/3']);
  expect(braces.compile('a/{b,c}/d')).toBe('a/(b|c)/d');
  for (const input of ['\\{'.repeat(200), `"${'{'.repeat(200)}"`, `[${'{'.repeat(200)}]`]) {
    expect(() => braces(input)).not.toThrow();
  }
  const ast = deepAst(12000);
  if (ast.nodes?.[0]) ast.nodes[0].invalid = true;
  depthError(() => braces.expand(ast));
});

interface MergeRecord {
  [key: string]: unknown;
  isAdmin?: unknown;
  safe?: unknown;
  session?: MergeRecord;
  count?: MergeRecord;
  list?: MergeRecord[];
  debug?: unknown;
  verbose?: unknown;
}
interface Deepmerge {
  (target: unknown, source: unknown): MergeRecord;
  all(values: readonly unknown[]): MergeRecord;
}
const deepmerge: Deepmerge = require('deepmerge');
const poisoningPayload = (): MergeRecord => JSON.parse(
  '{"__proto__":{"isAdmin":true},"constructor":{"prototype":{"isAdmin":true}},"prototype":{"isAdmin":true},"safe":{"value":1}}',
);
test('deepmerge rejects prototype-bearing keys without breaking ordinary or null targets', () => {
  const nullTarget = deepmerge(Object.assign(Object.create(null), { debug: false }), poisoningPayload());
  expect(nullTarget.isAdmin).toBeUndefined();
  expect(nullTarget.debug).toBe(false);
  expect(nullTarget.safe).toEqual({ value: 1 });
  expect(Object.getPrototypeOf(nullTarget)).toBe(Object.prototype);
  expect(Object.hasOwn(nullTarget, '__proto__')).toBe(false);
  expect(Object.hasOwn(nullTarget, 'constructor')).toBe(false);
  expect(Object.hasOwn(nullTarget, 'prototype')).toBe(false);

  const placeholder = deepmerge({ session: null, count: 0 }, { session: poisoningPayload(), count: poisoningPayload() });
  expect(placeholder.session?.isAdmin).toBeUndefined();
  expect(placeholder.count?.isAdmin).toBeUndefined();
  expect(Object.getPrototypeOf(placeholder.session)).toBe(Object.prototype);
  expect(Object.getPrototypeOf(placeholder)).toBe(Object.prototype);

  const ownProto = deepmerge(JSON.parse('{"__proto__":{"isAdmin":true},"debug":false}'), { verbose: true });
  expect(ownProto.isAdmin).toBeUndefined();
  expect(ownProto.debug).toBe(false);
  expect(ownProto.verbose).toBe(true);
  expect(Object.getPrototypeOf(ownProto)).toBe(Object.prototype);

  const listed = deepmerge({ list: [] }, JSON.parse('{"list":[{"__proto__":{"isAdmin":true}}]}'));
  expect(listed.list?.[0]?.isAdmin).toBeUndefined();
  expect(Object.getPrototypeOf(listed.list?.[0])).toBe(Object.prototype);

  expect(deepmerge(null, { a: 1, b: { c: 2 } })).toEqual({ a: 1, b: { c: 2 } });
  expect(deepmerge(undefined, { a: 1 })).toEqual({ a: 1 });
  expect(deepmerge({ a: { x: 1 }, list: [1] }, { a: { y: 2 }, list: [2] }))
    .toEqual({ a: { x: 1, y: 2 }, list: [1, 2] });
  expect(deepmerge.all([{ a: 1 }, { b: 2 }])).toEqual({ a: 1, b: 2 });
  expect(({} as MergeRecord).isAdmin).toBeUndefined();
});

interface Request { url: string; method: string; headers: Record<string, string> }
interface CacheResult { response?: unknown; revalidation?: { synchronous: boolean } }
interface Policy {
  now: () => number;
  evaluateRequest: (request: Request) => CacheResult;
  satisfiesWithoutRevalidation: (request: Request) => boolean;
  useStaleWhileRevalidate: () => boolean;
  revalidatedPolicy: (request: Request, response: { status: number; headers: Record<string, string> }) => { policy: Policy };
}
interface PolicyConstructor {
  new(request: Request, response: { status: number; headers: Record<string, string> }, options: { shared: boolean }): Policy;
}
const CachePolicy: PolicyConstructor = require('http-cache-semantics');
const request = (cc = ''): Request =>
  ({ url: 'https://cache.example.test/user', method: 'GET', headers: { host: 'cache.example.test', 'cache-control': cc } });
function policy(cc: string, shared = true, extra: Record<string, string> = {}, age = 10): Policy {
  const result = new CachePolicy(request(), {
    status: 200, headers: { 'cache-control': cc, age: String(age), ...extra },
  }, { shared });
  const time = result.now();
  result.now = () => time;
  return result;
}
function blocked(result: Policy): void {
  for (const cc of ['max-stale', 'max-stale=999999', '']) {
    const evaluation = result.evaluateRequest(request(cc));
    expect(evaluation.response).toBeUndefined();
    expect(evaluation.revalidation?.synchronous).toBe(true);
    expect(result.satisfiesWithoutRevalidation(request(cc))).toBe(false);
  }
  expect(result.useStaleWhileRevalidate()).toBe(false);
  expect(result.revalidatedPolicy(request(), { status: 503, headers: {} }).policy).not.toBe(result);
}
const staleWindows = ', stale-while-revalidate=1000, stale-if-error=1000';
test('cache: security-zeroed responses cannot bypass revalidation through stale directives', () => {
  blocked(policy('max-age=0' + staleWindows, true, { 'set-cookie': 'session=private' }));
  for (const shared of [true, false]) {
    blocked(policy('no-cache, max-age=100' + staleWindows, shared));
    blocked(policy('no-store, max-age=100' + staleWindows, shared));
    blocked(policy('max-age=100' + staleWindows, shared, { vary: '*' }));
  }
  blocked(policy('private, max-age=100' + staleWindows));
});
test('cache: revalidation directives permit fresh hits but reject every stale path', () => {
  for (const cc of ['must-revalidate', 'proxy-revalidate', 's-maxage=100']) {
    const fresh = policy(`max-age=100, ${cc}${staleWindows}`);
    expect(fresh.evaluateRequest(request()).response).toBeDefined();
    blocked(policy(`max-age=100, ${cc}${staleWindows}`, true, {}, 200));
  }
  blocked(policy('max-age=0, must-revalidate' + staleWindows, false));
});
test('cache: private caches, explicit sharing and ordinary expiry keep working', () => {
  for (const result of [
    policy('max-age=0' + staleWindows),
    policy('max-age=0, proxy-revalidate' + staleWindows, false),
    policy('max-age=0' + staleWindows, false, { 'set-cookie': 'session=private' }),
    policy('max-age=0, public' + staleWindows, true, { 'set-cookie': 'session=public' }),
    policy('max-age=0, immutable' + staleWindows, true, { 'set-cookie': 'session=immutable' }),
  ]) {
    expect(result.satisfiesWithoutRevalidation(request('max-stale'))).toBe(true);
    expect(result.evaluateRequest(request()).revalidation?.synchronous).toBe(false);
    expect(result.useStaleWhileRevalidate()).toBe(true);
    expect(result.revalidatedPolicy(request(), { status: 503, headers: {} }).policy).toBe(result);
    expect(result.evaluateRequest(request('no-cache')).response).toBeUndefined();
  }
  expect(policy('max-age=0').satisfiesWithoutRevalidation(request('max-stale=9'))).toBe(false);
  expect(policy('max-age=0').satisfiesWithoutRevalidation(request('max-stale=11'))).toBe(true);
  expect(policy('max-age=0, stale-while-revalidate=10').useStaleWhileRevalidate()).toBe(false);
});

const picomatch: {
  makeRe: (pattern: string) => RegExp;
  isMatch: (input: string, pattern: string) => boolean;
} = require('picomatch');
test('picomatch literalizes single-branch repeated extglobs with wildcards', () => {
  for (const pattern of ['+(*)', '+(*a)', '*(*)']) {
    const regex = picomatch.makeRe(pattern);
    expect(regex.test(pattern)).toBe(true);
    expect(regex.test('x'.repeat(4096))).toBe(false);
    expect(regex.source).toContain(pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  }
  expect(picomatch.isMatch('aaa', '+(a)')).toBe(true);
  expect(picomatch.isMatch('ab', '+(a|b)')).toBe(true);
});

const bracePatch = patches.find(patch => patch.name === 'braces');
assert(bracePatch);
const finding = (url = bracePatch.advisory) => ({
  id: bracePatch.advisoryId, url, title: 'Test advisory', severity: 'high', vulnerable_versions: '<=3.0.3',
});
test('audit fails closed on malformed reports, network errors and unexpected exit codes', () => {
  for (const output of ['', 'not json', '[]', 'null', '{"error":"offline"}', '{"braces":[]}', '{"braces":[{}]}']) {
    expect(() => parseAudit(output, '', 1)).toThrow();
  }
  expect(() => parseAudit('{}', 'network error', 0)).toThrow();
  expect(() => parseAudit('{}', '', 1)).toThrow();
  expect(() => parseAudit('{}', '', 2)).toThrow();
  expect(() => parseAudit(JSON.stringify({ braces: [finding()] }), '', 0)).toThrow();
  expect(parseAudit('{}', '', 0)).toEqual([]);
});
test('audit only classifies the exact package and advisory pair as locally patched', () => {
  expect(parseAudit(JSON.stringify({ braces: [finding()] }), '', 1)[0]?.patched).toBe(true);
  expect(parseAudit(JSON.stringify({ braces: [finding('https://github.com/advisories/GHSA-new-advisory')] }), '', 1)[0]?.patched).toBe(false);
  expect(parseAudit(JSON.stringify({ unrelated: [finding()] }), '', 1)[0]?.patched).toBe(false);
  for (const change of [{ severity: 'critical' }, { id: 999 }, { vulnerable_versions: '<=4.0.0' }]) {
    expect(parseAudit(JSON.stringify({ braces: [{ ...finding(), ...change }] }), '', 1)[0]?.patched).toBe(false);
  }
});
test('audit verifies actual installed sources and fails on drift or unpatched nested copies', () => {
  verifyPatchIntegrity(root);
  const temp = mkdtempSync(join(tmpdir(), 'svadmin-security-'));
  try {
    for (const file of ['package.json', 'bun.lock', ...patches.map(patch => patch.patch)]) {
      mkdirSync(dirname(join(temp, file)), { recursive: true });
      cpSync(join(root, file), join(temp, file));
    }
    for (const patch of patches) {
      const directory = join('node_modules', patch.name);
      for (const file of ['package.json', ...Object.keys(patch.files)]) {
        mkdirSync(dirname(join(temp, directory, file)), { recursive: true });
        cpSync(join(root, directory, file), join(temp, directory, file));
      }
    }
    verifyPatchIntegrity(temp);
    const target = join(temp, bracePatch.patch);
    const original = readFileSync(target);
    writeFileSync(target, 'tampered patch');
    expect(() => verifyPatchIntegrity(temp)).toThrow('patch hash mismatch');
    writeFileSync(target, original);
    const lockPath = join(temp, 'bun.lock');
    const lockSource = readFileSync(lockPath, 'utf8');
    const lock = Bun.JSONC.parse(lockSource) as { packages: Record<string, unknown> };
    lock.packages['consumer/braces'] = ['braces@3.0.2'];
    writeFileSync(lockPath, JSON.stringify(lock));
    expect(() => verifyPatchIntegrity(temp)).toThrow('unexpected locked instances');
    writeFileSync(lockPath, lockSource);
    const nested = join(temp, 'node_modules/consumer');
    mkdirSync(nested, { recursive: true });
    writeFileSync(join(nested, 'package.json'), '{"name":"consumer"}');
    cpSync(join(temp, 'node_modules/braces'), join(nested, 'node_modules/braces'), { recursive: true });
    writeFileSync(join(nested, 'node_modules/braces/lib/parse.js'), 'unpatched');
    expect(() => verifyPatchIntegrity(temp)).toThrow('source hash mismatch');
    rmSync(nested, { recursive: true });
    const workspace = join(temp, 'packages/ui/node_modules/braces');
    cpSync(join(temp, 'node_modules/braces'), workspace, { recursive: true });
    writeFileSync(join(workspace, 'lib/parse.js'), 'unpatched workspace copy');
    expect(() => verifyPatchIntegrity(temp)).toThrow('source hash mismatch');
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});

test('audit snapshot preserves inputs, excludes local environment files and cleans up on failure', async () => {
  const source = mkdtempSync(join(tmpdir(), 'svadmin-audit-source-'));
  let snapshot = '';
  try {
    for (const file of ['package.json', 'bun.lock']) cpSync(join(root, file), join(source, file));
    writeFileSync(join(source, '.env.local'), 'SVADMIN_AUDIT_TEST_SENTINEL=not-for-audit\n');
    await withAuditSnapshot(source, async directory => {
      snapshot = directory;
      expect(readdirSync(directory).sort()).toEqual(['bun.lock', 'package.json']);
      for (const file of ['package.json', 'bun.lock']) {
        expect(readFileSync(join(directory, file))).toEqual(readFileSync(join(source, file)));
      }
      const child = Bun.spawnSync([
        process.execPath, '-e',
        'if (process.env.SVADMIN_AUDIT_TEST_SENTINEL) process.exit(1)',
      ], { cwd: directory, env: { ...process.env, SVADMIN_AUDIT_TEST_SENTINEL: undefined } });
      expect(child.exitCode).toBe(0);
      expect(child.stderr.toString()).toBe('');
    });
    expect(existsSync(snapshot)).toBe(false);
    await expect(withAuditSnapshot(source, async directory => {
      snapshot = directory;
      throw new Error('audit subprocess failed');
    })).rejects.toThrow('audit subprocess failed');
    expect(existsSync(snapshot)).toBe(false);
  } finally {
    rmSync(source, { recursive: true, force: true });
  }
});
