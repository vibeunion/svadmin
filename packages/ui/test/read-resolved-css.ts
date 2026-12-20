import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const LOCAL_CSS_IMPORT_RE = /^\s*@import\s+["'](\.[^"']+\.css)["']\s*;\s*$/gmu;

/**
 * 递归展开本地相对 `@import "./*.css"`，并将相邻的 `@layer components { ... }`
 * 子模块合并为连续层块，使基于字符区间切片的离线契约测试与合并后级联顺序完全一致。
 */
export function readResolvedCssFile(filePath: string, seen = new Set<string>()): string {
  const abs = resolve(filePath);
  if (seen.has(abs)) return '';
  seen.add(abs);
  const raw = readFileSync(abs, 'utf8');
  const expanded = raw.replace(LOCAL_CSS_IMPORT_RE, (_stmt, relPath: string) =>
    readResolvedCssFile(resolve(dirname(abs), relPath), seen).trimEnd(),
  );
  return expanded.replace(/\n\}\s*\n(?:\/\*[^\n]*\*\/\s*\n+)?@layer\s+components\s*\{\n/gu, '\n');
}
