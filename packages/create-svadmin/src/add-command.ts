/**
 * `svadmin add` — idempotent platform additions.
 *
 * Adds a business feature module (`add resource`), a provider dependency pack
 * (`add provider` / `add auth`), or a page material (`add block`).
 * Every plan is dry-run by default and preserves existing files; `--write`
 * applies only the missing pieces.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import pc from 'picocolors';
import {
  ADMIN_AI_MANIFEST_FILENAME,
  SCAFFOLD_AUTH_PROVIDERS,
  SCAFFOLD_CONFIG_PATH,
  SCAFFOLD_DATA_PROVIDERS,
  envExampleForWiring,
  wireConfigSource,
  type AdminAiManifest,
} from './scaffold-platform';
import { authSmokeSource, providerSmokeSource, renderDataProvider } from './provider-wiring';
import {
  AUTH_PROVIDER_CHOICES,
  DATA_PROVIDER_CHOICES,
  type AuthProviderChoice,
  type DataProviderChoice,
  type ScaffoldManifest,
} from './project-manifest';
import {
  readMaintainedPackageJson,
  type MaintainedPackageJson,
} from './project-maintenance';
import { listBlocks, planAddBlock, serializeAddBlockPlan, writeAddBlock } from './blocks';
import {
  diffInstalledRegistryBlock,
  exportBlockRegistryJsonSchema,
  exportBlockRegistryManifest,
  fetchRemoteBlockRegistry,
  isNpmRegistrySpecifier,
  isRemoteRegistryUrl,
  loadBlockRegistryFromFile,
  planAddRegistryBlock,
  resolveBlockInstallOrder,
  runPackBlockCli,
  type BlockRegistryManifest,
} from './block-registry';

export type AddKind = 'resource' | 'provider' | 'auth' | 'block';

export interface AddCommandArguments {
  kind: AddKind;
  target: string;
  projectDirectory: string;
  write: boolean;
  install?: boolean;
  /** `block` lifecycle flags. */
  json: boolean;
  upgrade: boolean;
  remove: boolean;
  diff?: boolean;
  registry?: string;
  blockRegistry?: string;
  registrySha256?: string;
}

export interface RegistryInstallInvocation {
  command: 'bun' | 'npm';
  args: string[];
  env: Record<string, string | undefined>;
}

/** 构造携带 `--registry` 与 `npm_config_registry` 的包管理器安装命令，兼容 bun 与 npm。 */
export function buildRegistryInstallInvocation(
  packageManager: 'bun' | 'npm',
  registry?: string,
  packages: readonly string[] = [],
): RegistryInstallInvocation {
  const args = ['install', ...packages];
  if (registry) {
    args.push('--registry', registry);
  }
  return {
    command: packageManager,
    args,
    env: {
      ...process.env,
      ...(registry ? { npm_config_registry: registry, NPM_CONFIG_REGISTRY: registry } : {}),
    },
  };
}

/** 将 `--registry` 持久化到项目 `.npmrc`，确保后续 npm/bun 安装沿用同一源。 */
export function writeRegistryNpmrc(projectDirectory: string, registry: string): void {
  const npmrcPath = path.join(projectDirectory, '.npmrc');
  const existing = fs.existsSync(npmrcPath) ? fs.readFileSync(npmrcPath, 'utf8') : '';
  const lines = existing.split(/\r?\n/).filter((line) => line.length > 0 && !/^\s*registry\s*=/.test(line));
  lines.push(`registry=${registry}`);
  fs.writeFileSync(npmrcPath, `${lines.join('\n')}\n`, 'utf8');
}

export interface AddPlanEntry {
  filePath: string;
  relativePath: string;
  content: string;
  exists: boolean;
}

export interface AddResourcePlan {
  projectDirectory: string;
  resourceName: string;
  entries: AddPlanEntry[];
  registrationHint: string;
}

export interface ProviderDependency {
  packageName: string;
  version: string;
}

export interface AddProviderPlan {
  projectDirectory: string;
  kind: 'provider' | 'auth';
  choice: DataProviderChoice | AuthProviderChoice;
  packageJsonPath: string;
  updatedPackageJson: MaintainedPackageJson | null;
  addedDependencies: ProviderDependency[];
  manifestPath: string;
  updatedManifest: AdminAiManifest | null;
  configPath: string;
  configSource: string;
  envExamplePath: string;
  envExampleSource: string;
  examplePath: string;
  exampleRelativePath: string;
  exampleSource: string;
}

export interface AddWriteResult {
  written: string[];
  preserved: string[];
}

const RESOURCE_NAME_PATTERN = /^[a-z][a-z0-9_]*$/;

export function parseAddArguments(args: string[]): AddCommandArguments {
  const [kind, ...rest] = args;
  if (kind !== 'resource' && kind !== 'provider' && kind !== 'auth' && kind !== 'block') {
    throw new Error('Usage: create-svadmin add <resource|provider|auth|block> <name> [--project-dir <dir>] [--block-registry <file>] [--export-registry [file]] [--dry-run] [--json] [--upgrade] [--remove] [--write] [--list]');
  }
  let projectDirectory = process.cwd();
  let write = false;
  let install = false;
  let json = false;
  let upgrade = false;
  let remove = false;
  let diff = false;
  let explicitDryRun = false;
  let registry: string | undefined;
  let blockRegistry: string | undefined;
  let registrySha256: string | undefined;
  const positional: string[] = [];
  for (let index = 0; index < rest.length; index++) {
    const argument = rest[index];
    if (argument === '--dry-run') {
      explicitDryRun = true;
    } else if (argument === '--write') {
      write = true;
    } else if (argument === '--install') {
      install = true;
    } else if (argument === '--json') {
      json = true;
    } else if (argument === '--upgrade') {
      upgrade = true;
    } else if (argument === '--remove') {
      remove = true;
    } else if (argument === '--diff') {
      diff = true;
    } else if (argument === '--registry-sha256') {
      const value = rest[index + 1];
      if (value === undefined) throw new Error('--registry-sha256 requires a digest');
      registrySha256 = value;
      index++;
    } else if (argument?.startsWith('--registry-sha256=')) {
      const value = argument.slice('--registry-sha256='.length);
      if (!value) throw new Error('--registry-sha256 requires a digest');
      registrySha256 = value;
    } else if (argument === '--registry') {
      const value = rest[index + 1];
      if (value === undefined) throw new Error('--registry requires a value');
      registry = value;
      index++;
    } else if (argument?.startsWith('--registry=')) {
      const value = argument.slice(11);
      if (!value) throw new Error('--registry requires a value');
      registry = value;
    } else if (argument === '--block-registry') {
      const value = rest[index + 1];
      if (value === undefined) throw new Error('--block-registry requires a file path, npm:<pkg>, or HTTPS URL');
      blockRegistry = isRemoteRegistryUrl(value) || isNpmRegistrySpecifier(value) ? value.trim() : path.resolve(process.cwd(), value);
      index++;
    } else if (argument?.startsWith('--block-registry=')) {
      const value = argument.slice('--block-registry='.length);
      if (!value) throw new Error('--block-registry requires a file path, npm:<pkg>, or HTTPS URL');
      blockRegistry = isRemoteRegistryUrl(value) || isNpmRegistrySpecifier(value) ? value.trim() : path.resolve(process.cwd(), value);
    } else if (argument === '--project-dir') {
      const value = rest[index + 1];
      if (value === undefined) throw new Error('--project-dir requires a value');
      projectDirectory = path.resolve(process.cwd(), value);
      index++;
    } else if (argument === undefined) {
      continue;
    } else if (argument.startsWith('-')) {
      throw new Error(`Unknown option: ${argument}`);
    } else {
      positional.push(argument);
    }
  }
  if (positional.length !== 1) {
    throw new Error(`Expected exactly one target, received: ${positional.join(', ') || '(none)'}`);
  }
  if (explicitDryRun && write) throw new Error('--dry-run and --write are mutually exclusive');
  if (upgrade && remove) throw new Error('--upgrade and --remove are mutually exclusive');
  if ((upgrade || remove || diff) && kind !== 'block') throw new Error('--upgrade/--remove/--diff only apply to `add block`');
  if (diff && write) throw new Error('--diff and --write are mutually exclusive');
  if (blockRegistry !== undefined && kind !== 'block') throw new Error('--block-registry only applies to `add block`');
  const resolvedRegistry = registry ?? process.env['SVADMIN_REGISTRY'];
  return {
    kind,
    target: positional[0] as string,
    projectDirectory,
    write,
    ...(install ? { install: true } : {}),
    json,
    upgrade,
    remove,
    ...(diff ? { diff: true } : {}),
    ...(resolvedRegistry !== undefined ? { registry: resolvedRegistry } : {}),
    ...(blockRegistry !== undefined ? { blockRegistry } : {}),
    ...(registrySha256 !== undefined ? { registrySha256 } : {}),
  };
}

function humanize(name: string): string {
  return name
    .split('_')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function assertProject(projectDirectory: string): void {
  if (!fs.existsSync(path.join(projectDirectory, 'package.json'))) {
    throw new Error(`Not a Node project: ${path.join(projectDirectory, 'package.json')} is missing`);
  }
}

function resourceFileContents(name: string): { index: string; resource: string } {
  const label = humanize(name);
  return {
    index: `export { ${name}Resource, ${name}Definition } from './${name}.resource';\n`,
    resource: `import { Type } from 'typebox';
import { defineResource, type AdminResourceDefinition } from '@svadmin/core';

/**
 * ${label} runtime contract.
 * Extend the create/update schemas before enabling writes; empty object schemas
 * keep writes disabled until fields are declared.
 */
export const ${name}Resource = defineResource('${name}', {
  record: Type.Object({
    id: Type.String(),
  }),
  create: Type.Object({}),
  update: Type.Object({}),
});

/** Menu and field metadata consumed by the resource registry. */
export const ${name}Definition: AdminResourceDefinition = {
  name: '${name}',
  label: '${label}',
  icon: 'file',
  fields: [
    { key: 'id', label: 'ID', type: 'text', showInForm: false },
  ],
  contract: ${name}Resource,
};
`,
  };
}

export function planAddResource(projectDirectory: string, resourceName: string): AddResourcePlan {
  assertProject(projectDirectory);
  if (!RESOURCE_NAME_PATTERN.test(resourceName)) {
    throw new Error(
      `Invalid resource name "${resourceName}"; use lowercase letters, digits, and underscores (for example "order_items")`,
    );
  }
  const files = resourceFileContents(resourceName);
  const base = path.posix.join('src', 'features', resourceName);
  const contents: Record<string, string> = {
    [`${base}/index.ts`]: files.index,
    [`${base}/${resourceName}.resource.ts`]: files.resource,
  };
  const entries = Object.entries(contents).map(([relativePath, content]) => ({
    relativePath,
    content,
    filePath: path.join(projectDirectory, relativePath),
    exists: fs.existsSync(path.join(projectDirectory, relativePath)),
  }));
  return {
    projectDirectory,
    resourceName,
    entries,
    registrationHint: `Register it in src/resources.ts:\n  import { ${resourceName}Definition } from './features/${resourceName}';\n  // then add ${resourceName}Definition to the resources array`,
  };
}

export function writeAddResource(plan: AddResourcePlan): AddWriteResult {
  const written: string[] = [];
  const preserved: string[] = [];
  for (const entry of plan.entries) {
    if (entry.exists || fs.existsSync(entry.filePath)) {
      preserved.push(entry.relativePath);
      continue;
    }
    fs.mkdirSync(path.dirname(entry.filePath), { recursive: true });
    fs.writeFileSync(entry.filePath, entry.content);
    written.push(entry.relativePath);
  }
  return { written, preserved };
}

function providerPackages(
  scaffold: ScaffoldManifest,
  kind: 'provider' | 'auth',
  choice: DataProviderChoice | AuthProviderChoice,
): ProviderDependency[] {
  const packs = kind === 'provider'
    ? scaffold.svadmin.dataProviders[choice as DataProviderChoice]
    : scaffold.svadmin.authProviders[choice as AuthProviderChoice];
  const packages = new Map<string, string>();
  for (const packName of packs) {
    const pack = scaffold.svadmin.dependencyPacks[packName];
    if (pack === undefined) throw new Error(`Unknown dependency pack: ${packName}`);
    for (const [packageName, version] of Object.entries(pack)) packages.set(packageName, version);
  }
  return [...packages].map(([packageName, version]) => ({ packageName, version }));
}

function readManifest(manifestPath: string): AdminAiManifest | null {
  if (!fs.existsSync(manifestPath)) return null;
  try {
    const parsed: unknown = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    if (typeof parsed !== 'object' || parsed === null || Reflect.get(parsed, 'version') !== 1) return null;
    return parsed as AdminAiManifest;
  } catch {
    return null;
  }
}

export function planAddProvider(
  projectDirectory: string,
  scaffold: ScaffoldManifest,
  kind: 'provider' | 'auth',
  choice: DataProviderChoice | AuthProviderChoice,
): AddProviderPlan {
  assertProject(projectDirectory);
  const validChoices: readonly string[] = kind === 'provider' ? DATA_PROVIDER_CHOICES : AUTH_PROVIDER_CHOICES;
  if (!validChoices.includes(choice)) {
    throw new Error(`Unknown ${kind} "${choice}"; expected one of: ${validChoices.join(', ')}`);
  }

  const packageJsonPath = path.join(projectDirectory, 'package.json');
  const project = readMaintainedPackageJson(packageJsonPath);
  const dependencies = { ...(project.dependencies ?? {}) };
  const devDependencies = { ...(project.devDependencies ?? {}) };
  const addedDependencies: ProviderDependency[] = [];
  for (const dependency of providerPackages(scaffold, kind, choice)) {
    if (dependencies[dependency.packageName] === undefined && devDependencies[dependency.packageName] === undefined) {
      dependencies[dependency.packageName] = dependency.version;
      addedDependencies.push(dependency);
    }
  }

  const updatedPackageJson: MaintainedPackageJson = { ...project, dependencies, devDependencies };
  const manifestPath = path.join(projectDirectory, ADMIN_AI_MANIFEST_FILENAME);
  const manifest = readManifest(manifestPath);
  const descriptor = kind === 'provider'
    ? SCAFFOLD_DATA_PROVIDERS[choice as DataProviderChoice]
    : SCAFFOLD_AUTH_PROVIDERS[choice as AuthProviderChoice];
  const updatedManifest: AdminAiManifest | null = manifest === null
    ? null
    : kind === 'provider'
      ? { ...manifest, providers: { ...manifest.providers, data: { choice: choice as DataProviderChoice, ...descriptor } } }
      : { ...manifest, providers: { ...manifest.providers, auth: { choice: choice as AuthProviderChoice, ...descriptor } } };

  const rawName = project['name'];
  const projectName = typeof rawName === 'string' && rawName.length > 0 ? rawName : 'app';
  const configPath = path.join(projectDirectory, SCAFFOLD_CONFIG_PATH);
  const existingConfig = fs.existsSync(configPath) ? fs.readFileSync(configPath, 'utf8') : '';
  const envExamplePath = path.join(projectDirectory, '.env.example');
  const existingEnv = fs.existsSync(envExamplePath) ? fs.readFileSync(envExamplePath, 'utf8') : '';
  const wiring = kind === 'provider'
    ? { projectName, dataProvider: choice as DataProviderChoice }
    : { projectName, authProvider: choice as AuthProviderChoice };
  const exampleRelativePath = kind === 'provider'
    ? `src/examples/${choice}-smoke.ts`
    : `src/examples/${choice}-auth-smoke.ts`;
  const exampleSource = kind === 'provider'
    ? providerSmokeSource(choice, renderDataProvider(choice as DataProviderChoice).exampleResource)
    : authSmokeSource(choice);

  return {
    projectDirectory,
    kind,
    choice,
    packageJsonPath,
    updatedPackageJson: addedDependencies.length === 0 ? null : updatedPackageJson,
    addedDependencies,
    manifestPath,
    updatedManifest: manifest === null ? null : updatedManifest,
    configPath,
    configSource: wireConfigSource(existingConfig, wiring),
    envExamplePath,
    envExampleSource: envExampleForWiring(existingEnv, wiring),
    examplePath: path.join(projectDirectory, exampleRelativePath),
    exampleRelativePath,
    exampleSource,
  };
}

function writeIfChanged(
  written: string[],
  preserved: string[],
  filePath: string,
  relativePath: string,
  content: string,
): void {
  if (fs.existsSync(filePath) && fs.readFileSync(filePath, 'utf8') === content) {
    preserved.push(relativePath);
    return;
  }
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content);
  written.push(relativePath);
}

export function writeAddProvider(plan: AddProviderPlan): AddWriteResult {
  const written: string[] = [];
  const preserved: string[] = [];
  if (plan.updatedPackageJson !== null) {
    fs.writeFileSync(plan.packageJsonPath, `${JSON.stringify(plan.updatedPackageJson, null, 2)}\n`);
    written.push('package.json');
  } else {
    preserved.push('package.json');
  }
  if (plan.updatedManifest !== null && fs.existsSync(plan.manifestPath)) {
    fs.writeFileSync(plan.manifestPath, `${JSON.stringify(plan.updatedManifest, null, 2)}\n`);
    written.push(ADMIN_AI_MANIFEST_FILENAME);
  }
  writeIfChanged(written, preserved, plan.configPath, SCAFFOLD_CONFIG_PATH, plan.configSource);
  writeIfChanged(written, preserved, plan.envExamplePath, '.env.example', plan.envExampleSource);
  writeIfChanged(written, preserved, plan.examplePath, plan.exampleRelativePath, plan.exampleSource);
  return { written, preserved };
}

function printAddResult(wrote: boolean, result: AddWriteResult, hint?: string): void {
  if (wrote) {
    if (result.written.length > 0) {
      console.log(pc.green(`  ✔ wrote ${result.written.join(', ')}`));
    }
    if (result.preserved.length > 0) {
      console.log(pc.dim(`  • preserved ${result.preserved.join(', ')}`));
    }
  }
  if (hint !== undefined) console.log(`\n${hint}`);
  console.log();
}

function executeResolvedBlockCommand(
  options: AddCommandArguments,
  manifest: BlockRegistryManifest | undefined,
): void {
  if (options.diff) {
    const activeManifest = manifest ?? exportBlockRegistryManifest();
    const diffs = diffInstalledRegistryBlock(options.projectDirectory, activeManifest, options.target);
    if (options.json) {
      console.log(JSON.stringify(diffs, null, 2));
      return;
    }
    for (const fileDiff of diffs) {
      console.log(`  [${fileDiff.status}] ${fileDiff.relativePath}`);
      if (fileDiff.unifiedDiff) {
        process.stdout.write(fileDiff.unifiedDiff);
      }
    }
    return;
  }

  const mode = options.remove ? 'remove' : options.upgrade ? 'upgrade' : undefined;
  if (manifest && mode !== 'remove') {
    const resolvedOrder = resolveBlockInstallOrder(manifest, options.target);
    for (const depBlock of resolvedOrder.blockOrder) {
      if (depBlock.name === options.target) continue;
      const depPlan = planAddRegistryBlock(options.projectDirectory, manifest, depBlock.name);
      if (depPlan.entries.some((e) => e.action === 'create' || e.action === 'update')) {
        if (!options.json) {
          console.log(`  ${pc.dim(`dependency block: ${depBlock.name} v${depBlock.version}`)}`);
        }
        if (options.write) writeAddBlock(depPlan);
      }
    }
  }

  const plan = manifest
    ? planAddRegistryBlock(options.projectDirectory, manifest, options.target, mode ? { mode } : {})
    : planAddBlock(options.projectDirectory, options.target, mode ? { mode } : {});

  if (options.json) {
    console.log(JSON.stringify(serializeAddBlockPlan(plan), null, 2));
    if (!options.write) return;
  } else {
    console.log(`  ${pc.dim(`mode: ${plan.mode}, material v${plan.version}, ui ${plan.peerRange}`)}`);
    for (const entry of plan.entries) {
      const marker = entry.action === 'conflict'
        ? pc.red('conflict')
        : entry.action === 'skip'
          ? pc.dim('skip    ')
          : pc.green(entry.action.padEnd(8));
      console.log(`  ${marker} ${entry.relativePath}`);
    }
    if (plan.entries.some((entry) => entry.action === 'conflict')) {
      console.log(pc.yellow('\n  Locally modified files are never overwritten. Revert them or move the change into your own file.'));
    }
    if (!options.write) {
      console.log('\nDry run only; re-run with --write to apply.');
      if (plan.mode !== 'remove') printAddResult(false, { written: [], preserved: [] }, plan.registrationHint);
      return;
    }
  }
  const result = writeAddBlock(plan);
  if (!options.json) {
    printAddResult(true, result, plan.mode === 'remove' ? undefined : plan.registrationHint);
    if (result.conflicts.length > 0) {
      console.log(pc.yellow(`  ${result.conflicts.length} file(s) left untouched: ${result.conflicts.join(', ')}`));
    }
  }
}

export function addCommand(args: string[], scaffold: ScaffoldManifest): void | Promise<void> {
  if (args.includes('--pack') || args.includes('--pack-block')) {
    const packed = runPackBlockCli(args, process.cwd());
    if (packed.outputPath) {
      console.log(pc.green(`  ✔ packed ${packed.manifest.blocks.length} block(s) into ${packed.outputPath}`));
    } else {
      process.stdout.write(`${JSON.stringify(packed.manifest, null, 2)}\n`);
    }
    return;
  }

  const exportSchemaIdx = args.indexOf('--export-registry-schema');
  if (exportSchemaIdx !== -1) {
    const jsonSchema = exportBlockRegistryJsonSchema();
    const serialized = `${JSON.stringify(jsonSchema, null, 2)}\n`;
    const nextArg = args[exportSchemaIdx + 1];
    if (nextArg && !nextArg.startsWith('-')) {
      const outPath = path.resolve(process.cwd(), nextArg);
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, serialized, 'utf8');
      console.log(pc.green(`  ✔ exported block registry JSON Schema to ${outPath}`));
    } else {
      process.stdout.write(serialized);
    }
    return;
  }

  const exportIdx = args.indexOf('--export-registry');
  if (exportIdx !== -1) {
    const schemaUrlIdx = args.indexOf('--schema-url');
    const schemaUrl = schemaUrlIdx !== -1 ? args[schemaUrlIdx + 1] : undefined;
    const manifest = exportBlockRegistryManifest(
      schemaUrl && !schemaUrl.startsWith('-') ? { schemaUrl } : {},
    );
    const serialized = `${JSON.stringify(manifest, null, 2)}\n`;
    const nextArg = args[exportIdx + 1];
    if (nextArg && !nextArg.startsWith('-')) {
      const outPath = path.resolve(process.cwd(), nextArg);
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
      fs.writeFileSync(outPath, serialized, 'utf8');
      console.log(pc.green(`  ✔ exported ${manifest.blocks.length} blocks to ${outPath}`));
    } else {
      process.stdout.write(serialized);
    }
    return;
  }

  if (args.includes('--list')) {
    const regFlagIdx = args.indexOf('--block-registry');
    const regSource = regFlagIdx !== -1 ? args[regFlagIdx + 1] : undefined;
    const printList = (customManifest?: BlockRegistryManifest): void => {
      const blocks = customManifest ? customManifest.blocks : listBlocks();
      console.log(`\nAvailable page blocks${customManifest ? ` (${customManifest.name})` : ''}:\n`);
      for (const block of blocks) {
        console.log(`  ${pc.cyan(block.name.padEnd(20))} ${block.title} ${pc.dim(`v${block.version} (ui ${block.peerRange})`)}`);
        console.log(pc.dim(`  ${''.padEnd(20)} ${block.description}`));
      }
      console.log('\nInstall with `svadmin add block <name> [--block-registry <file|npm:pkg|https-url>] [--dry-run|--write|--diff] [--json] [--upgrade|--remove]`.\n');
    };
    if (regSource && isRemoteRegistryUrl(regSource)) {
      return fetchRemoteBlockRegistry(regSource).then((loaded) => printList(loaded));
    }
    printList(regSource ? loadBlockRegistryFromFile(regSource, process.cwd()) : undefined);
    return;
  }

  const options = parseAddArguments(args);
  if (!options.json) {
    console.log(`\nsvadmin add ${options.kind} ${options.target} — ${options.projectDirectory}`);
  }

  if (options.kind === 'block') {
    if (options.blockRegistry && isRemoteRegistryUrl(options.blockRegistry)) {
      return fetchRemoteBlockRegistry(options.blockRegistry, {
        ...(options.registrySha256 !== undefined ? { expectedSha256: options.registrySha256 } : {}),
      }).then((remoteManifest) => executeResolvedBlockCommand(options, remoteManifest));
    }
    const localManifest = options.blockRegistry
      ? loadBlockRegistryFromFile(options.blockRegistry, options.projectDirectory)
      : undefined;
    executeResolvedBlockCommand(options, localManifest);
    return;
  }

  if (options.kind === 'resource') {
    const plan = planAddResource(options.projectDirectory, options.target);
    for (const entry of plan.entries) {
      console.log(`  ${entry.exists ? 'preserve' : 'add'} ${entry.relativePath}`);
    }
    if (!options.write) {
      console.log('\nDry run only; re-run with --write to create missing files.');
      printAddResult(false, { written: [], preserved: [] }, plan.registrationHint);
      return;
    }
    printAddResult(true, writeAddResource(plan), plan.registrationHint);
    return;
  }

  const plan = planAddProvider(
    options.projectDirectory,
    scaffold,
    options.kind,
    options.target as DataProviderChoice | AuthProviderChoice,
  );
  if (plan.addedDependencies.length === 0) {
    console.log(pc.green('  ✔ dependencies already present; nothing to add.'));
  } else {
    for (const dependency of plan.addedDependencies) {
      console.log(`  add ${dependency.packageName}@${dependency.version}`);
    }
  }
  if (plan.updatedManifest !== null) {
    console.log(`  update ${ADMIN_AI_MANIFEST_FILENAME} -> ${options.kind}: ${options.target}`);
  }
  console.log(`  wire ${SCAFFOLD_CONFIG_PATH}`);
  console.log(`  write .env.example and ${plan.exampleRelativePath}`);
  const hint = options.registry
    ? `Run \`bun ${plan.exampleRelativePath}\` or \`bun install --registry ${options.registry}\` to install and exercise the wired provider.`
    : `Run \`bun ${plan.exampleRelativePath}\` to exercise the wired provider.`;
  if (!options.write) {
    console.log('\nDry run only; re-run with --write to update package.json, the AI manifest, and provider wiring.');
    console.log(pc.dim(`  ${hint}`));
    console.log();
    return;
  }
  const writeResult = writeAddProvider(plan);
  if (options.registry) {
    writeRegistryNpmrc(options.projectDirectory, options.registry);
  }
  if (options.install && plan.addedDependencies.length > 0) {
    const invocation = buildRegistryInstallInvocation('bun', options.registry);
    const installRes = spawnSync(invocation.command, invocation.args, {
      cwd: options.projectDirectory,
      env: invocation.env,
      stdio: 'inherit',
    });
    if (installRes.status !== 0 && options.registry) {
      const npmInvocation = buildRegistryInstallInvocation('npm', options.registry);
      spawnSync(npmInvocation.command, npmInvocation.args, {
        cwd: options.projectDirectory,
        env: npmInvocation.env,
        stdio: 'inherit',
      });
    }
  }
  printAddResult(true, writeResult, hint);
}
