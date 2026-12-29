/**
 * `create-svadmin design-lint [target-dir] [--json] [--strict]`
 *
 * Scans `.svelte`, `.ts`, and `.css` source files against SVAdmin Design System
 * invariants (Svelte 5 Runes, single-entry Tailwind v4 CSS, semantic OKLCH tokens,
 * accessible icon buttons, and delegated table observers).
 */
import fs from 'node:fs';
import path from 'node:path';
import pc from 'picocolors';
import { scanDesignSystemCompliance, type DesignLintReport } from '@svadmin/mcp/design-system-tools';

const IGNORED_DIRS = new Set(['node_modules', 'dist', '.svelte-kit', 'build', '.git', 'coverage']);

function collectLintFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const stat = fs.statSync(dir);
  if (stat.isFile()) return [dir];
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORED_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectLintFiles(full));
    } else if (
      (entry.name.endsWith('.svelte') || entry.name.endsWith('.ts') || entry.name.endsWith('.css')) &&
      !entry.name.endsWith('.d.ts') &&
      !entry.name.endsWith('.generated.ts') &&
      !entry.name.includes('.test.') &&
      !entry.name.includes('.spec.')
    ) {
      out.push(full);
    }
  }
  return out;
}

export function runDesignLintOnPath(targetPath: string): DesignLintReport {
  const resolved = path.resolve(targetPath);
  const files = collectLintFiles(resolved);
  const baseDir = fs.existsSync(resolved) && fs.statSync(resolved).isDirectory() ? resolved : path.dirname(resolved);
  const sources = files.map((f) => ({
    path: path.relative(baseDir, f).replace(/\\/gu, '/') || path.basename(f),
    content: fs.readFileSync(f, 'utf8'),
  }));
  return scanDesignSystemCompliance(sources);
}

export function designLintCommand(args: string[]): void {
  let json = false;
  let strict = false;
  let targetDir = process.cwd();
  for (const arg of args) {
    if (arg === '--json') json = true;
    else if (arg === '--strict') strict = true;
    else if (!arg.startsWith('-')) targetDir = arg;
    else throw new Error(`Unknown design-lint option: ${arg}`);
  }
  const report = runDesignLintOnPath(targetDir);
  const failed = !report.passed || (strict && report.warningCount > 0);
  if (json) {
    console.log(JSON.stringify({ ...report, passed: !failed }, null, 2));
  } else {
    console.log(failed ? pc.red(report.summary) : pc.green(report.summary));
    for (const v of report.violations) {
      const tag = v.severity === 'error' ? pc.red('ERROR') : pc.yellow('WARN');
      console.log(`  [${tag}] ${v.rule} ${v.file}:${v.line} — ${v.message}`);
      console.log(`    ${pc.dim(v.remediation)}`);
    }
  }
  if (failed) {
    process.exitCode = 1;
  }
}
