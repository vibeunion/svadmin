import fs from 'node:fs';
import path from 'node:path';
import pc from 'picocolors';
import prompts from 'prompts';
import { GENERATED_MARKER_END, GENERATED_MARKER_START } from './openapi-codegen';
import type { InferCommandOptions, InferExecutionResult } from './infer-command';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Print inference result to console.
 */
export function printInferResult(result: InferExecutionResult): void {
  console.log();
  console.log(pc.cyan('  ╔═══════════════════════════════════╗'));
  console.log(pc.cyan('  ║  ') + pc.bold('svadmin infer') + pc.cyan('                    ║'));
  console.log(pc.cyan('  ║  ') + pc.dim('Automated Code & UI Inferencer') + pc.cyan(' ║'));
  console.log(pc.cyan('  ╚═══════════════════════════════════╝'));
  console.log();

  console.log(pc.bold(`  Source: ${pc.cyan(result.sourceDescription)}`));
  console.log(pc.bold(`  Inferred: ${pc.green(result.resources.length.toString())} resource(s): ${result.resources.map((r) => r.name).join(', ')}`));
  console.log();

  if (result.outDir) {
    if (result.wrote) {
      console.log(pc.green(`  ✔ Written ${result.files.length} file(s) to ${pc.cyan(result.outDir)}:`));
      for (const file of result.files) {
        console.log(`    ${pc.green('•')} ${path.join(result.outDir, file.relativePath)}`);
      }
      console.log();
      console.log(pc.dim('  Next step: import and register your generated resources in src/resources.ts'));
    } else {
      console.log(pc.yellow(`  Dry run plan — ${result.files.length} file(s) planned for ${pc.cyan(result.outDir)}:`));
      for (const file of result.files) {
        console.log(`    ${pc.cyan('•')} ${path.join(result.outDir, file.relativePath)}`);
      }
      console.log();
      console.log(pc.yellow('  Dry run only; re-run with --write to generate files to disk.'));
    }
  } else {
    for (const res of result.resources) {
      const bundle = result.bundles.get(res.name);
      console.log(pc.bold(`  Resource: ${pc.green(res.name)} (${res.label})`));
      console.log(`  Primary Key: ${pc.cyan(res.primaryKey ?? 'id')} | Fields: ${res.fields.length}`);
      console.log(pc.dim('  Fields:'));
      for (const f of res.fields) {
        const badges = [
          f.type,
          f.required ? 'required' : null,
          f.resource ? `-> ${f.resource}` : null,
          f.showInList ? 'list' : null,
          f.showInForm ? 'form' : null,
        ].filter(Boolean).join(', ');
        console.log(`    ${pc.cyan(f.key)}: ${pc.dim(`(${badges})`)}`);
      }
      console.log();

      if (bundle) {
        console.log(pc.bold('  TypeBox Schema:'));
        console.log(pc.dim('  ───────────────────────────────────'));
        console.log(bundle.typeboxCode.trim());
        console.log(pc.dim('  ───────────────────────────────────'));
        console.log();
      }
    }
    console.log(pc.dim('  Tip: Pass --out-dir src/resources --write to save generated files directly.'));
  }
  console.log();
}

export function parseInferWizardAnswers(answers: unknown): InferCommandOptions {
  if (!isRecord(answers)) throw new Error('Invalid inference wizard answers');
  const sourceType = answers['sourceType'];
  if (sourceType !== 'rest-file' && sourceType !== 'rest-url' && sourceType !== 'openapi' && sourceType !== 'graphql') {
    throw new Error('Invalid inference wizard source type');
  }
  const targetPath = sourceType === 'rest-file' || sourceType === 'openapi'
    ? answers['pathOrUrl']
    : answers['endpointUrl'];
  if (typeof targetPath !== 'string' || !targetPath.trim()) {
    throw new Error('Inference wizard requires a URL or file path');
  }
  const outDir = answers['outDir'];
  const write = answers['write'];
  if (typeof outDir !== 'string' || !outDir.trim() || typeof write !== 'boolean') {
    throw new Error('Invalid inference wizard output options');
  }
  const isUrl = targetPath.startsWith('http://') || targetPath.startsWith('https://');
  if ((sourceType === 'rest-url' || sourceType === 'graphql') && !isUrl) {
    throw new Error('Inference wizard requires an HTTP(S) endpoint');
  }
  return {
    ...(isUrl ? { url: targetPath } : { file: targetPath }),
    type: sourceType === 'graphql' ? 'graphql' : sourceType === 'openapi' ? 'openapi' : 'rest',
    outDir,
    write,
  };
}

/**
 * Interactive wizard prompt when run without arguments in terminal.
 */
export async function promptInferWizard(): Promise<InferCommandOptions> {
  const answers: unknown = await prompts([
    {
      type: 'select',
      name: 'sourceType',
      message: 'Select API source type:',
      choices: [
        { title: 'REST API Endpoint (URL)', value: 'rest-url', description: 'Fetch sample JSON data from REST endpoint' },
        { title: 'OpenAPI / Swagger Spec (URL or File)', value: 'openapi', description: 'OpenAPI 3.x / Swagger schema definition' },
        { title: 'GraphQL Endpoint (URL or Schema File)', value: 'graphql', description: 'GraphQL introspection or SDL schema' },
        { title: 'Local Sample JSON File', value: 'rest-file', description: 'JSON file with sample data records' },
      ],
      initial: 0,
    },
    {
      type: (prev: string) => (prev === 'rest-file' || prev === 'openapi' ? 'text' : null),
      name: 'pathOrUrl',
      message: 'Enter URL or File path:',
      validate: (v: string) => (v.trim() ? true : 'URL or file path is required'),
    },
    {
      type: (_prev: unknown, values: { sourceType: string }) => (values.sourceType === 'rest-url' || values.sourceType === 'graphql' ? 'text' : null),
      name: 'endpointUrl',
      message: 'Enter Endpoint URL:',
      validate: (v: string) => (v.trim().startsWith('http') ? true : 'Must be a valid HTTP(S) URL'),
    },
    {
      type: 'text',
      name: 'outDir',
      message: 'Target output directory:',
      initial: 'src/resources',
    },
    {
      type: 'confirm',
      name: 'write',
      message: 'Write generated files to disk now?',
      initial: true,
    },
  ]);

  return parseInferWizardAnswers(answers);
}

/**
 * 增量安全写盘：若目标文件已存在且包含 `@svadmin-generated` 标记，
 * 仅替换标记区间内的生成代码并保留标记外的手写扩展；若内容一致则跳过写入。
 */
export function writeDiffSafeGeneratedFile(fullPath: string, nextContent: string): boolean {
  if (!fs.existsSync(fullPath)) {
    fs.writeFileSync(fullPath, nextContent, 'utf-8');
    return true;
  }
  const existing = fs.readFileSync(fullPath, 'utf-8');
  const existingStart = existing.indexOf(GENERATED_MARKER_START);
  const existingEnd = existing.indexOf(GENERATED_MARKER_END);
  const nextStart = nextContent.indexOf(GENERATED_MARKER_START);
  const nextEnd = nextContent.indexOf(GENERATED_MARKER_END);

  let merged = nextContent;
  if (existingStart !== -1 && existingEnd > existingStart && nextStart !== -1 && nextEnd > nextStart) {
    const replacementBlock = nextContent.slice(nextStart, nextEnd + GENERATED_MARKER_END.length);
    merged =
      existing.slice(0, existingStart)
      + replacementBlock
      + existing.slice(existingEnd + GENERATED_MARKER_END.length);
  }

  if (existing === merged) return false;
  fs.writeFileSync(fullPath, merged, 'utf-8');
  return true;
}
