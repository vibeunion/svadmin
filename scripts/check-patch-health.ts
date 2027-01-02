/**
 * 补丁生命周期健康度与 TypeScript 7 (`tsgo`) 收敛门禁。
 *
 * 强制校验：
 * 1. `package.json#patchedDependencies`、`bun.lock#patchedDependencies`、`patches/*.patch` 与 `scripts/patch-lifecycle.json` 四方 1:1 双射；
 * 2. `security-advisory` 分类与 `scripts/security-patches.json` 完全一致；
 * 3. 补丁文件禁止包含 `.orig` / `.rej` 等误提交备份 hunk；
 * 4. `packages/create-svadmin/template/patches/*` 与根 `patches/*` 保持字节级一致；
 * 5. `scripts/*.ts` 禁止回退调用旧版 `node_modules/typescript/bin/tsc`（统一收敛至 `@typescript/native`）。
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';

export type PatchCategory = 'security-advisory' | 'strict-dts-packaging' | 'runtime-and-contract';

export interface PatchLifecycleEntry {
  readonly key: string;
  readonly patch: string;
  readonly category: PatchCategory;
  readonly upstreamUnblock: string;
  readonly verification: string;
  readonly legacyOrigBaseline?: boolean;
}

export interface PatchHealthReport {
  readonly total: number;
  readonly byCategory: Record<PatchCategory, number>;
  readonly errors: string[];
}

function asRecord(value: unknown, label: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error(`${label} must be an object`);
  }
  return value as Record<string, unknown>;
}

function asStringMap(value: unknown, label: string): Record<string, string> {
  if (value === undefined) return {};
  const rec = asRecord(value, label);
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(rec)) {
    if (typeof v !== 'string' || v.length === 0) {
      throw new Error(`${label}.${k} must be a non-empty string`);
    }
    out[k] = v;
  }
  return out;
}

function loadLifecycleEntries(root: string): PatchLifecycleEntry[] {
  const parsed: unknown = JSON.parse(readFileSync(join(root, 'scripts/patch-lifecycle.json'), 'utf8'));
  if (!Array.isArray(parsed)) {
    throw new Error('scripts/patch-lifecycle.json must be an array');
  }
  const validCategories = new Set<string>(['security-advisory', 'strict-dts-packaging', 'runtime-and-contract']);
  return parsed.map((item, idx) => {
    const rec = asRecord(item, `patch-lifecycle[${idx}]`);
    const category = rec['category'];
    if (typeof category !== 'string' || !validCategories.has(category)) {
      throw new Error(`patch-lifecycle[${idx}].category invalid`);
    }
    const key = rec['key'];
    const patch = rec['patch'];
    const upstreamUnblock = rec['upstreamUnblock'];
    const verification = rec['verification'];
    if (
      typeof key !== 'string' || !key
      || typeof patch !== 'string' || !patch
      || typeof upstreamUnblock !== 'string' || !upstreamUnblock
      || typeof verification !== 'string' || !verification
    ) {
      throw new Error(`patch-lifecycle[${idx}] is missing required string fields`);
    }
    return {
      key,
      patch,
      category: category as PatchCategory,
      upstreamUnblock,
      verification,
      ...(rec['legacyOrigBaseline'] === true ? { legacyOrigBaseline: true } : {}),
    };
  });
}

export function checkPatchHealth(root: string): PatchHealthReport {
  const errors: string[] = [];
  const manifest = asRecord(JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')), 'package.json');
  const lock = asRecord(Bun.JSONC.parse(readFileSync(join(root, 'bun.lock'), 'utf8')), 'bun.lock');
  const manifestPatches = asStringMap(manifest['patchedDependencies'], 'package.json#patchedDependencies');
  const lockPatches = asStringMap(lock['patchedDependencies'], 'bun.lock#patchedDependencies');
  const lifecycle = loadLifecycleEntries(root);
  const lifecycleByKey = new Map<string, PatchLifecycleEntry>();

  const byCategory: Record<PatchCategory, number> = {
    'security-advisory': 0,
    'strict-dts-packaging': 0,
    'runtime-and-contract': 0,
  };

  for (const entry of lifecycle) {
    if (lifecycleByKey.has(entry.key)) {
      errors.push(`Duplicate lifecycle entry for ${entry.key}. Remediation: keep a single record in scripts/patch-lifecycle.json.`);
      continue;
    }
    lifecycleByKey.set(entry.key, entry);
    byCategory[entry.category] += 1;
  }

  // 1. 校验 package.json / bun.lock / patch-lifecycle.json 三方一致
  for (const [key, patchPath] of Object.entries(manifestPatches)) {
    if (lockPatches[key] !== patchPath) {
      errors.push(
        `bun.lock#patchedDependencies["${key}"] mismatch (expected ${patchPath}, got ${lockPatches[key] ?? 'missing'}). Remediation: run \`bun install\`.`,
      );
    }
    const meta = lifecycleByKey.get(key);
    if (!meta) {
      errors.push(
        `Missing lifecycle record for ${key}. Remediation: register ${key} in scripts/patch-lifecycle.json with category, upstreamUnblock, and verification.`,
      );
    } else if (meta.patch !== patchPath) {
      errors.push(
        `Lifecycle patch path mismatch for ${key} (${meta.patch} vs ${patchPath}). Remediation: synchronize scripts/patch-lifecycle.json.`,
      );
    }
  }
  for (const key of Object.keys(lockPatches)) {
    if (!(key in manifestPatches)) {
      errors.push(`Stale lockfile patch ${key}. Remediation: run \`bun install\` to sync bun.lock with package.json.`);
    }
  }
  for (const key of lifecycleByKey.keys()) {
    if (!(key in manifestPatches)) {
      errors.push(`Retired patch ${key} still listed in scripts/patch-lifecycle.json. Remediation: remove the stale entry.`);
    }
  }

  // 2. 校验 patches/*.patch 与 manifest 一一对应，且无未豁免的 .orig/.rej 垃圾 hunk
  const patchesDir = join(root, 'patches');
  const referencedFiles = new Set(Object.values(manifestPatches));
  const legacyOrigFiles = new Set(
    lifecycle.filter((entry) => entry.legacyOrigBaseline === true).map((entry) => entry.patch),
  );
  if (existsSync(patchesDir)) {
    const diskPatches = readdirSync(patchesDir).filter((name) => name.endsWith('.patch'));
    for (const fileName of diskPatches) {
      const rel = `patches/${fileName}`;
      if (!referencedFiles.has(rel)) {
        errors.push(`Orphan patch file ${rel}. Remediation: remove unused patch or register it in package.json#patchedDependencies.`);
      }
      const content = readFileSync(join(patchesDir, fileName), 'utf8');
      if (!legacyOrigFiles.has(rel) && /^diff --git .+\.(?:orig|rej)(?: |$)/mu.test(content)) {
        errors.push(`Backup artifact hunk (.orig/.rej) detected in ${rel}. Remediation: remove the backup file diff hunk from ${rel}.`);
      }
    }
  }
  for (const rel of referencedFiles) {
    if (!existsSync(join(root, rel))) {
      errors.push(`Missing patch file ${rel}. Remediation: restore ${rel} or drop the entry from package.json.`);
    }
  }

  // 3. 校验 security-advisory 分类与 scripts/security-patches.json 一致
  const securityPath = join(root, 'scripts/security-patches.json');
  if (existsSync(securityPath)) {
    const securityRaw: unknown = JSON.parse(readFileSync(securityPath, 'utf8'));
    if (Array.isArray(securityRaw)) {
      const securityKeys = new Set(
        securityRaw.map((entry) => {
          const rec = asRecord(entry, 'security-patches entry');
          return `${String(rec['name'])}@${String(rec['version'])}`;
        }),
      );
      for (const entry of lifecycle) {
        if (entry.category === 'security-advisory' && !securityKeys.has(entry.key)) {
          errors.push(`Security patch ${entry.key} missing from scripts/security-patches.json. Remediation: update security-patches.json or recategorize.`);
        }
        if (entry.category !== 'security-advisory' && securityKeys.has(entry.key)) {
          errors.push(`Patch ${entry.key} is in scripts/security-patches.json but categorized as ${entry.category}. Remediation: set category to "security-advisory".`);
        }
      }
    }
  }

  // 4. 校验 create-svadmin 模板补丁与根 patches/ 字节级一致，且严禁 .orig/.rej hunk
  const templatePatchesDir = join(root, 'packages/create-svadmin/template/patches');
  const templatePatchNames = new Set<string>();
  if (existsSync(templatePatchesDir)) {
    for (const fileName of readdirSync(templatePatchesDir)) {
      if (!fileName.endsWith('.patch')) continue;
      templatePatchNames.add(fileName);
      const rootPatchPath = join(patchesDir, fileName);
      const tplContent = readFileSync(join(templatePatchesDir, fileName), 'utf8');
      if (/^diff --git .+\.(?:orig|rej)(?: |$)/mu.test(tplContent)) {
        errors.push(`Backup artifact hunk (.orig/.rej) detected in template patch ${fileName}. Remediation: remove the backup file diff hunk from template/patches/${fileName}.`);
      }
      if (!existsSync(rootPatchPath)) {
        errors.push(`Template patch packages/create-svadmin/template/patches/${fileName} has no root counterpart. Remediation: remove or align it with patches/.`);
        continue;
      }
      const rootContent = readFileSync(rootPatchPath, 'utf8');
      if (rootContent !== tplContent) {
        errors.push(`Template patch drift detected for ${fileName}. Remediation: copy patches/${fileName} to packages/create-svadmin/template/patches/${fileName}.`);
      }
    }
  }

  // 4b. 零非模板运行时补丁不变量：未随脚手架模板分发的非安全补丁必须严格仅包含 .d.ts/.d.cts/.d.mts 声明修正
  for (const entry of lifecycle) {
    if (entry.category === 'security-advisory') continue;
    if (templatePatchNames.has(basename(entry.patch))) continue;
    if (entry.category !== 'strict-dts-packaging') {
      errors.push(
        `Non-template patch ${entry.key} cannot use category "${entry.category}" because root patchedDependencies do not ship to npm/pnpm consumers. Remediation: move runtime logic into the corresponding @svadmin/* adapter package and recategorize ${entry.key} as "strict-dts-packaging".`,
      );
    }
    const patchFullPath = join(root, entry.patch);
    if (!existsSync(patchFullPath)) continue;
    const content = readFileSync(patchFullPath, 'utf8');
    const targets = new Set<string>();
    for (const match of content.matchAll(/^diff --git a\/.+ b\/(.+)$/gmu)) {
      const target = match[1]?.trim() ?? '';
      if (target) targets.add(target);
    }
    for (const match of content.matchAll(/^(?:\+\+\+ b\/|--- a\/|rename to )(.+)$/gmu)) {
      const target = match[1]?.trim() ?? '';
      if (target && target !== '/dev/null') targets.add(target);
    }
    for (const target of targets) {
      if (!/\.d\.(?:ts|cts|mts)$/u.test(target)) {
        errors.push(
          `Runtime file modification "${target}" in non-template patch ${entry.patch} is forbidden because root patchedDependencies do not ship to npm/pnpm consumers. Remediation: move the runtime logic into the corresponding @svadmin/* adapter package and keep ${entry.patch} strictly .d.ts/.d.cts/.d.mts-only.`,
        );
      }
    }
  }

  // 5. 校验 scripts/*.ts 未回退直接调用旧版 node_modules/typescript/bin/tsc
  const scriptsDir = join(root, 'scripts');
  if (existsSync(scriptsDir)) {
    for (const fileName of readdirSync(scriptsDir)) {
      if (!fileName.endsWith('.ts') || fileName.endsWith('.test.ts') || fileName === 'check-patch-health.ts') continue;
      const src = readFileSync(join(scriptsDir, fileName), 'utf8');
      if (src.includes("'typescript', 'bin', 'tsc'") || src.includes('node_modules/typescript/bin/tsc')) {
        errors.push(
          `scripts/${fileName} still spawns legacy typescript/bin/tsc. Remediation: switch to node_modules/@typescript/native/bin/tsc (tsgo) with --runExternalCode.`,
        );
      }
    }
  }

  return {
    total: lifecycle.length,
    byCategory,
    errors,
  };
}

if (import.meta.main) {
  const root = resolve(import.meta.dir, '..');
  const report = checkPatchHealth(root);
  if (report.errors.length > 0) {
    console.error(`Patch health check failed (${report.errors.length} issue(s)):`);
    for (const err of report.errors) {
      console.error(`- ${err}`);
    }
    process.exit(1);
  }
  console.info(
    `Patch health check passed: ${report.total} tracked patches `
      + `(security-advisory=${report.byCategory['security-advisory']}, `
      + `strict-dts-packaging=${report.byCategory['strict-dts-packaging']}, `
      + `runtime-and-contract=${report.byCategory['runtime-and-contract']}); `
      + `zero .orig/.rej hunks, template synced, scripts converged on tsgo.`,
  );
}
