/**
 * `svadmin surface` / `svadmin compile-surface` — 生成式画布到 Svelte 5 页面区块与 `svadmin-block-registry/v1` 的 CLI 反向固化引擎。
 *
 * 支持单文件（`.dsl` / `.surface` / `.surface.json`）与批量目录（`--dir ./specs` 或位置参数传入目录）：
 * 1. 通过 `@svadmin/surface` 纯 TS 契约与可选 `--policy`（或同名 `<stem>.policy.json`）完成零妥协 Fail-Closed 校验；
 * 2. 调用 `@svadmin/surface/codegen` 确定性编译为标准 Svelte 5 Runes (`.svelte`) 页面组件；
 * 3. 无缝接入 `svadmin.materials.json` SHA-256 物料账本、`--diff` 五态冲突补丁预览与单区块/多区块合并 `blocks.v1.json` 团队注册表导出。
 */
import fs from 'node:fs';
import path from 'node:path';
import pc from 'picocolors';
import {
  diffInstalledRegistryBlock,
  planAddRegistryBlock,
  type BlockFileDiff,
} from './block-registry';
import {
  serializeAddBlockPlan,
  sha256,
  writeAddBlock,
  type AddBlockPlan,
} from './blocks';
import {
  compileSurfaceDirectory,
  discoverSurfaceDirectoryEntries,
  runBatchSurfaceCommand,
  type BatchSurfaceCommandExecutionOptions,
  type CompiledSurfaceBatchItem,
  type CompiledSurfaceDirectoryOutput,
  type DiscoverSurfaceDirectoryOptions,
  type DiscoveredSurfaceDirectoryEntry,
} from './surface-batch';
import {
  buildCliSurfaceCatalog,
  compileSurfaceSourceInput,
  detectSurfaceInputFormat,
  parseParamBindingsFile,
  parsePolicyJsonFile,
  parseWritebackPatchesFile,
  type CompiledSurfaceCliOutput,
  type SurfaceCompileTarget,
  type SurfaceInputFormat,
  type SurfaceWritebackPatch,
} from './surface-compiler';

export {
  buildCliSurfaceCatalog,
  compileSurfaceDirectory,
  compileSurfaceSourceInput,
  detectSurfaceInputFormat,
  discoverSurfaceDirectoryEntries,
  parseParamBindingsFile,
  parsePolicyJsonFile,
  parseWritebackPatchesFile,
  type BatchSurfaceCommandExecutionOptions,
  type CompiledSurfaceBatchItem,
  type CompiledSurfaceCliOutput,
  type CompiledSurfaceDirectoryOutput,
  type DiscoverSurfaceDirectoryOptions,
  type DiscoveredSurfaceDirectoryEntry,
  type SurfaceCompileTarget,
  type SurfaceInputFormat,
  type SurfaceWritebackPatch,
};

export interface SurfaceCommandArguments {
  readonly inputFile?: string;
  readonly inputDir?: string;
  readonly recursive: boolean;
  readonly format: SurfaceInputFormat;
  readonly target: SurfaceCompileTarget;
  readonly projectDirectory: string;
  readonly policyFile?: string;
  readonly paramsFile?: string;
  readonly patchFile?: string;
  readonly blockName?: string;
  readonly componentName?: string;
  readonly outFile?: string;
  readonly exportManifest?: string | true;
  readonly registryName?: string;
  readonly write: boolean;
  readonly upgrade: boolean;
  readonly remove: boolean;
  readonly diff: boolean;
  readonly json: boolean;
}

const SURFACE_USAGE =
  'Usage: create-svadmin surface (<spec.json|surface.dsl|dir> | --dir <dir>) [--target <svelte|gpui-svelte|rust-gpui>] [--patch <patch.json>] [--no-recursive] [--project-dir <dir>] [--policy <policy.json>] [--params <params.json>] [--block-name <slug>] [--component-name <Name>] [--out <file.svelte|crate-dir>] [--registry-name <name>] [--export-manifest [blocks.v1.json]] [--dry-run|--write|--diff|--upgrade|--remove] [--json]';

export function parseSurfaceCommandArguments(args: string[]): SurfaceCommandArguments {
  let explicitDir: string | undefined;
  let recursive = true;
  let format: SurfaceInputFormat = 'auto';
  let target: SurfaceCompileTarget = 'svelte';
  let projectDirectory = process.cwd();
  let policyFile: string | undefined;
  let paramsFile: string | undefined;
  let patchFile: string | undefined;
  let blockName: string | undefined;
  let componentName: string | undefined;
  let outFile: string | undefined;
  let exportManifest: string | true | undefined;
  let registryName: string | undefined;
  let write = false;
  let explicitDryRun = false;
  let upgrade = false;
  let remove = false;
  let diff = false;
  let json = false;
  const positional: string[] = [];

  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === undefined) continue;
    if (arg === '--write') {
      write = true;
    } else if (arg === '--dry-run') {
      explicitDryRun = true;
    } else if (arg === '--upgrade') {
      upgrade = true;
    } else if (arg === '--remove') {
      remove = true;
    } else if (arg === '--diff') {
      diff = true;
    } else if (arg === '--json') {
      json = true;
    } else if (arg === '--no-recursive') {
      recursive = false;
    } else if (arg === '--dir') {
      const val = args[i + 1];
      if (!val || val.startsWith('-')) throw new Error('--dir requires a directory path');
      explicitDir = path.resolve(process.cwd(), val);
      i += 1;
    } else if (arg.startsWith('--dir=')) {
      const val = arg.slice('--dir='.length);
      if (!val) throw new Error('--dir requires a directory path');
      explicitDir = path.resolve(process.cwd(), val);
    } else if (arg === '--format') {
      const val = args[i + 1];
      if (val !== 'auto' && val !== 'json' && val !== 'dsl') {
        throw new Error('--format expects one of: auto, json, dsl');
      }
      format = val;
      i += 1;
    } else if (arg.startsWith('--format=')) {
      const val = arg.slice('--format='.length);
      if (val !== 'auto' && val !== 'json' && val !== 'dsl') {
        throw new Error('--format expects one of: auto, json, dsl');
      }
      format = val;
    } else if (arg === '--target') {
      const val = args[i + 1];
      if (val !== 'svelte' && val !== 'gpui-svelte' && val !== 'rust-gpui') {
        throw new Error('--target expects one of: svelte, gpui-svelte, rust-gpui');
      }
      target = val;
      i += 1;
    } else if (arg.startsWith('--target=')) {
      const val = arg.slice('--target='.length);
      if (val !== 'svelte' && val !== 'gpui-svelte' && val !== 'rust-gpui') {
        throw new Error('--target expects one of: svelte, gpui-svelte, rust-gpui');
      }
      target = val;
    } else if (arg === '--project-dir') {
      const val = args[i + 1];
      if (!val) throw new Error('--project-dir requires a directory path');
      projectDirectory = path.resolve(process.cwd(), val);
      i += 1;
    } else if (arg.startsWith('--project-dir=')) {
      const val = arg.slice('--project-dir='.length);
      if (!val) throw new Error('--project-dir requires a directory path');
      projectDirectory = path.resolve(process.cwd(), val);
    } else if (arg === '--policy') {
      const val = args[i + 1];
      if (!val) throw new Error('--policy requires a JSON file path');
      policyFile = path.resolve(process.cwd(), val);
      i += 1;
    } else if (arg.startsWith('--policy=')) {
      const val = arg.slice('--policy='.length);
      if (!val) throw new Error('--policy requires a JSON file path');
      policyFile = path.resolve(process.cwd(), val);
    } else if (arg === '--params') {
      const val = args[i + 1];
      if (!val) throw new Error('--params requires a JSON file path');
      paramsFile = path.resolve(process.cwd(), val);
      i += 1;
    } else if (arg.startsWith('--params=')) {
      const val = arg.slice('--params='.length);
      if (!val) throw new Error('--params requires a JSON file path');
      paramsFile = path.resolve(process.cwd(), val);
    } else if (arg === '--patch') {
      const val = args[i + 1];
      if (!val) throw new Error('--patch requires a JSON file path');
      patchFile = path.resolve(process.cwd(), val);
      i += 1;
    } else if (arg.startsWith('--patch=')) {
      const val = arg.slice('--patch='.length);
      if (!val) throw new Error('--patch requires a JSON file path');
      patchFile = path.resolve(process.cwd(), val);
    } else if (arg === '--block-name') {
      const val = args[i + 1];
      if (!val) throw new Error('--block-name requires a block slug');
      blockName = val;
      i += 1;
    } else if (arg.startsWith('--block-name=')) {
      const val = arg.slice('--block-name='.length);
      if (!val) throw new Error('--block-name requires a block slug');
      blockName = val;
    } else if (arg === '--component-name') {
      const val = args[i + 1];
      if (!val) throw new Error('--component-name requires a PascalCase component identifier');
      componentName = val;
      i += 1;
    } else if (arg.startsWith('--component-name=')) {
      const val = arg.slice('--component-name='.length);
      if (!val) throw new Error('--component-name requires a PascalCase component identifier');
      componentName = val;
    } else if (arg === '--out') {
      const val = args[i + 1];
      if (!val) throw new Error('--out requires an output .svelte file or crate directory path');
      outFile = path.resolve(process.cwd(), val);
      i += 1;
    } else if (arg.startsWith('--out=')) {
      const val = arg.slice('--out='.length);
      if (!val) throw new Error('--out requires an output .svelte file or crate directory path');
      outFile = path.resolve(process.cwd(), val);
    } else if (arg === '--registry-name') {
      const val = args[i + 1];
      if (!val) throw new Error('--registry-name requires a value');
      registryName = val;
      i += 1;
    } else if (arg.startsWith('--registry-name=')) {
      const val = arg.slice('--registry-name='.length);
      if (!val) throw new Error('--registry-name requires a value');
      registryName = val;
    } else if (arg === '--export-manifest') {
      const next = args[i + 1];
      if (next !== undefined && !next.startsWith('-')) {
        exportManifest = path.resolve(process.cwd(), next);
        i += 1;
      } else {
        exportManifest = true;
      }
    } else if (arg.startsWith('--export-manifest=')) {
      const val = arg.slice('--export-manifest='.length);
      exportManifest = val ? path.resolve(process.cwd(), val) : true;
    } else if (arg.startsWith('-')) {
      throw new Error(`Unknown option: ${arg}`);
    } else {
      positional.push(arg);
    }
  }

  if (explicitDir !== undefined && positional.length > 0) {
    throw new Error('Cannot specify both a positional input path and --dir <dir>');
  }
  if (explicitDir === undefined && positional.length !== 1) {
    throw new Error(SURFACE_USAGE);
  }
  if (explicitDryRun && write) throw new Error('--dry-run and --write are mutually exclusive');
  if (diff && write) throw new Error('--diff and --write are mutually exclusive');
  if (upgrade && remove) throw new Error('--upgrade and --remove are mutually exclusive');
  if (outFile !== undefined && (diff || upgrade || remove)) {
    throw new Error('--out standalone file mode cannot be combined with --diff, --upgrade, or --remove');
  }

  let inputFile: string | undefined;
  let inputDir: string | undefined = explicitDir;

  if (inputDir === undefined) {
    const resolvedPositional = path.resolve(process.cwd(), positional[0] as string);
    if (fs.existsSync(resolvedPositional) && fs.statSync(resolvedPositional).isDirectory()) {
      inputDir = resolvedPositional;
    } else {
      inputFile = resolvedPositional;
    }
  }

  if (inputDir !== undefined) {
    if (outFile !== undefined) {
      throw new Error('--dir batch directory mode cannot be combined with --out standalone file mode');
    }
    if (blockName !== undefined) {
      throw new Error('--dir batch directory mode cannot be combined with --block-name');
    }
    if (componentName !== undefined) {
      throw new Error('--dir batch directory mode cannot be combined with --component-name');
    }
    if (patchFile !== undefined) {
      throw new Error('--dir batch directory mode cannot be combined with --patch');
    }
    if (target !== 'svelte') {
      throw new Error('--dir batch directory mode currently supports only --target svelte');
    }
  }

  return {
    ...(inputFile !== undefined ? { inputFile } : {}),
    ...(inputDir !== undefined ? { inputDir } : {}),
    recursive,
    format,
    target,
    projectDirectory,
    write,
    upgrade,
    remove,
    diff,
    json,
    ...(policyFile !== undefined ? { policyFile } : {}),
    ...(paramsFile !== undefined ? { paramsFile } : {}),
    ...(patchFile !== undefined ? { patchFile } : {}),
    ...(blockName !== undefined ? { blockName } : {}),
    ...(componentName !== undefined ? { componentName } : {}),
    ...(outFile !== undefined ? { outFile } : {}),
    ...(exportManifest !== undefined ? { exportManifest } : {}),
    ...(registryName !== undefined ? { registryName } : {}),
  };
}

export function planSurfaceProjectBlock(
  projectDirectory: string,
  compiled: CompiledSurfaceCliOutput,
  options: { readonly mode?: 'install' | 'upgrade' | 'remove' } = {},
): AddBlockPlan {
  return planAddRegistryBlock(
    projectDirectory,
    compiled.manifest,
    compiled.blockName,
    options.mode !== undefined ? { mode: options.mode } : {},
  );
}

export function diffSurfaceProjectBlock(
  projectDirectory: string,
  compiled: CompiledSurfaceCliOutput,
): readonly BlockFileDiff[] {
  return diffInstalledRegistryBlock(projectDirectory, compiled.manifest, compiled.blockName);
}

export function surfaceCommand(args: string[]): void {
  const options = parseSurfaceCommandArguments(args);

  if (options.inputDir !== undefined) {
    runBatchSurfaceCommand({
      inputDir: options.inputDir,
      recursive: options.recursive,
      format: options.format,
      projectDirectory: options.projectDirectory,
      write: options.write,
      upgrade: options.upgrade,
      remove: options.remove,
      diff: options.diff,
      json: options.json,
      ...(options.policyFile !== undefined ? { policyFile: options.policyFile } : {}),
      ...(options.paramsFile !== undefined ? { paramsFile: options.paramsFile } : {}),
      ...(options.exportManifest !== undefined ? { exportManifest: options.exportManifest } : {}),
      ...(options.registryName !== undefined ? { registryName: options.registryName } : {}),
    });
    return;
  }

  const inputFile = options.inputFile;
  if (inputFile === undefined || !fs.existsSync(inputFile)) {
    throw new Error(`Surface input file not found: ${inputFile ?? '(missing)'}`);
  }
  const sourceText = fs.readFileSync(inputFile, 'utf8');
  const policy = options.policyFile !== undefined ? parsePolicyJsonFile(options.policyFile) : undefined;
  const paramBindings = options.paramsFile !== undefined ? parseParamBindingsFile(options.paramsFile) : undefined;
  const patches = options.patchFile !== undefined ? parseWritebackPatchesFile(options.patchFile) : undefined;

  const compiled = compileSurfaceSourceInput({
    sourceText,
    sourcePath: inputFile,
    format: options.format,
    target: options.target,
    ...(patches !== undefined ? { patches } : {}),
    ...(policy !== undefined ? { policy } : {}),
    ...(paramBindings !== undefined ? { paramBindings } : {}),
    ...(options.blockName !== undefined ? { blockName: options.blockName } : {}),
    ...(options.componentName !== undefined ? { componentName: options.componentName } : {}),
    ...(options.registryName !== undefined ? { registryName: options.registryName } : {}),
  });

  if (options.exportManifest !== undefined) {
    const serialized = `${JSON.stringify(compiled.manifest, null, 2)}\n`;
    if (typeof options.exportManifest === 'string') {
      fs.mkdirSync(path.dirname(options.exportManifest), { recursive: true });
      fs.writeFileSync(options.exportManifest, serialized, 'utf8');
      if (!options.json) {
        console.log(pc.green(`  ✔ exported svadmin-block-registry/v1 manifest (${compiled.blockName}) to ${options.exportManifest}`));
      }
    } else if (options.outFile === undefined && !options.write && !options.diff) {
      process.stdout.write(serialized);
      return;
    }
    if (typeof options.exportManifest === 'string' && options.outFile === undefined && !options.write && !options.diff) {
      if (options.json) {
        console.log(JSON.stringify({
          exportedManifest: options.exportManifest,
          block: compiled.blockName,
          target: compiled.target,
          componentName: compiled.artifact.componentName,
          widgetCount: compiled.artifact.widgetCount,
          sha256: sha256(compiled.artifact.svelteCode),
        }, null, 2));
      }
      return;
    }
  }

  if (options.outFile !== undefined && compiled.target === 'rust-gpui' && compiled.rustArtifact) {
    const outDir = options.outFile;
    if (options.write) {
      for (const file of compiled.rustArtifact.files) {
        const dest = path.join(outDir, file.path);
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.writeFileSync(dest, file.content, 'utf8');
      }
    }
    if (options.json) {
      console.log(JSON.stringify({
        mode: 'standalone-rust-crate',
        target: compiled.target,
        wrote: options.write,
        outDir,
        crateName: compiled.rustArtifact.crateName,
        structName: compiled.rustArtifact.structName,
        edition: compiled.rustArtifact.edition,
        files: compiled.rustArtifact.files.map((file) => file.path),
        widgetCount: compiled.rustArtifact.widgetCount,
      }, null, 2));
      return;
    }
    console.log(`\nsvadmin surface --target rust-gpui — ${outDir}`);
    for (const file of compiled.rustArtifact.files) {
      console.log(`  ${options.write ? pc.green('✔ wrote ') : pc.green('create  ')} ${path.join(outDir, file.path)}`);
    }
    if (!options.write) {
      console.log('\nDry run only; re-run with --write to emit the Rust GPUI crate.');
    }
    console.log();
    return;
  }

  if (options.outFile !== undefined) {
    const digest = sha256(compiled.artifact.svelteCode);
    if (options.write) {
      fs.mkdirSync(path.dirname(options.outFile), { recursive: true });
      fs.writeFileSync(options.outFile, compiled.artifact.svelteCode, 'utf8');
    }
    if (options.json) {
      console.log(JSON.stringify({
        mode: 'standalone-file',
        target: compiled.target,
        wrote: options.write,
        outFile: options.outFile,
        componentName: compiled.artifact.componentName,
        surfaceId: compiled.spec.surfaceId,
        inputFormat: compiled.inputFormat,
        widgetCount: compiled.artifact.widgetCount,
        requiredPackages: compiled.artifact.requiredPackages,
        sha256: digest,
      }, null, 2));
      return;
    }
    console.log(`\nsvadmin surface — ${options.outFile}`);
    console.log(`  ${pc.dim(`surface "${compiled.spec.surfaceId}" (${compiled.inputFormat}, ${compiled.artifact.widgetCount} widgets)`)}`);
    if (options.write) {
      console.log(pc.green(`  ✔ wrote ${options.outFile} (${digest.slice(0, 12)})`));
    } else {
      console.log(`  ${pc.green('create  ')} ${options.outFile}`);
      console.log('\nDry run only; re-run with --write to emit the Svelte 5 component.');
    }
    console.log();
    return;
  }

  if (options.diff) {
    const diffs = diffSurfaceProjectBlock(options.projectDirectory, compiled);
    if (options.json) {
      console.log(JSON.stringify(diffs, null, 2));
      return;
    }
    console.log(`\nsvadmin surface --diff ${compiled.blockName} — ${options.projectDirectory}`);
    for (const fileDiff of diffs) {
      console.log(`  [${fileDiff.status}] ${fileDiff.relativePath}`);
      if (fileDiff.unifiedDiff) {
        process.stdout.write(fileDiff.unifiedDiff);
      }
    }
    return;
  }

  const mode = options.remove ? 'remove' : options.upgrade ? 'upgrade' : undefined;
  const plan = planSurfaceProjectBlock(
    options.projectDirectory,
    compiled,
    mode !== undefined ? { mode } : {},
  );

  if (options.json) {
    const payload = {
      ...serializeAddBlockPlan(plan),
      surfaceId: compiled.spec.surfaceId,
      inputFormat: compiled.inputFormat,
      componentName: compiled.artifact.componentName,
      widgetCount: compiled.artifact.widgetCount,
      repairsCount: compiled.repairsCount,
      ...(typeof options.exportManifest === 'string' ? { exportedManifest: options.exportManifest } : {}),
    };
    if (options.write) {
      const result = writeAddBlock(plan);
      console.log(JSON.stringify({ ...payload, wrote: true, written: result.written, conflicts: result.conflicts }, null, 2));
      return;
    }
    console.log(JSON.stringify({ ...payload, wrote: false }, null, 2));
    return;
  }

  console.log(`\nsvadmin surface ${compiled.blockName} — ${options.projectDirectory}`);
  console.log(`  ${pc.dim(`surface "${compiled.spec.surfaceId}" (${compiled.inputFormat}, ${compiled.artifact.widgetCount} widgets) -> mode: ${plan.mode}`)}`);
  for (const entry of plan.entries) {
    const marker = entry.action === 'conflict'
      ? pc.red('conflict')
      : entry.action === 'skip'
        ? pc.dim('skip    ')
        : pc.green(entry.action.padEnd(8));
    console.log(`  ${marker} ${entry.relativePath}`);
  }
  if (plan.entries.some((entry) => entry.action === 'conflict')) {
    console.log(pc.yellow('\n  Locally modified files are never overwritten. Run with --diff to inspect changes.'));
  }
  if (!options.write) {
    console.log('\nDry run only; re-run with --write to eject the Svelte 5 block and record svadmin.materials.json.');
    if (plan.mode !== 'remove') console.log(`\n${plan.registrationHint}\n`);
    return;
  }

  const writeResult = writeAddBlock(plan);
  if (writeResult.written.length > 0) {
    console.log(pc.green(`  ✔ wrote ${writeResult.written.join(', ')}`));
  }
  if (writeResult.preserved.length > 0) {
    console.log(pc.dim(`  • preserved ${writeResult.preserved.join(', ')}`));
  }
  if (writeResult.conflicts.length > 0) {
    console.log(pc.yellow(`  ${writeResult.conflicts.length} file(s) left untouched: ${writeResult.conflicts.join(', ')}`));
  }
  if (plan.mode !== 'remove') {
    console.log(`\n${plan.registrationHint}`);
  }
  console.log();
}
