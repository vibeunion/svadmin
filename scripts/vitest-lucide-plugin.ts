import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import type { Plugin } from 'vite';

let cachedSymbolMap: Map<string, string> | null = null;

function buildLucideSymbolMap(): Map<string, string> {
  if (cachedSymbolMap !== null) return cachedSymbolMap;
  const map = new Map<string, string>();
  const require = createRequire(import.meta.url);
  const entryPath = require.resolve('@lucide/svelte');
  const distDir = dirname(entryPath);

  const manifestFiles = [
    resolve(distDir, 'icons', 'index.js'),
    resolve(distDir, 'aliases', 'aliases.js'),
    resolve(distDir, 'aliases', 'prefixed.js'),
    resolve(distDir, 'aliases', 'suffixed.js'),
  ];

  // 匹配标准导出与带 JSDoc 注释的多行别名导出：export { ... default as Name } from './path';
  const exportRe = /export\s*\{[\s\S]*?default\s+as\s+([A-Za-z0-9_$]+)\s*\}\s*from\s*['"]([^'"]+)['"]/gu;

  for (const filePath of manifestFiles) {
    if (!existsSync(filePath)) continue;
    const content = readFileSync(filePath, 'utf8');
    const baseDir = dirname(filePath);
    for (const match of content.matchAll(exportRe)) {
      const symbolName = match[1];
      const relTarget = match[2];
      if (!symbolName || !relTarget) continue;
      const absTarget = resolve(baseDir, relTarget);
      if (!map.has(symbolName)) {
        map.set(symbolName, absTarget);
      }
    }
  }

  cachedSymbolMap = map;
  return map;
}

const LUCIDE_NAMED_IMPORT_RE =
  /import\s*\{([^}]+)\}\s*from\s*['"]@lucide\/svelte(?:\/icons)?['"]\s*;?/gu;

/**
 * 将 Vitest 中的 `@lucide/svelte` 具名桶导入改写为按图标直连导入，
 * 避免每个隔离测试文件都加载并求值全部 5,900+ 图标与别名模块。
 */
export function lucideDirectImports(): Plugin {
  const symbolMap = buildLucideSymbolMap();

  return {
    name: 'svadmin-vitest-lucide-direct-imports',
    transform(code: string, id: string) {
      if (!code.includes('@lucide/svelte')) return null;
      if (id.includes('/node_modules/@lucide/svelte/')) return null;

      let changed = false;
      const rewritten = code.replace(LUCIDE_NAMED_IMPORT_RE, (fullMatch, rawSpecifiers: string) => {
        const specs = rawSpecifiers
          .split(',')
          .map((part) => part.trim())
          .filter(Boolean);
        if (specs.length === 0) return fullMatch;

        const directImports: string[] = [];
        const remainingSpecs: string[] = [];

        for (const spec of specs) {
          if (spec.startsWith('type ')) {
            remainingSpecs.push(spec);
            continue;
          }
          const aliasMatch = /^([A-Za-z0-9_$]+)(?:\s+as\s+([A-Za-z0-9_$]+))?$/u.exec(spec);
          if (!aliasMatch) {
            remainingSpecs.push(spec);
            continue;
          }
          const importedName = aliasMatch[1];
          const localName = aliasMatch[2] ?? importedName;
          const targetPath = importedName ? symbolMap.get(importedName) : undefined;
          if (!targetPath || !localName) {
            remainingSpecs.push(spec);
            continue;
          }
          directImports.push(`import ${localName} from ${JSON.stringify(targetPath)};`);
        }

        if (directImports.length === 0) return fullMatch;
        changed = true;
        if (remainingSpecs.length > 0) {
          directImports.push(`import { ${remainingSpecs.join(', ')} } from '@lucide/svelte';`);
        }
        return directImports.join('\n');
      });

      if (!changed) return null;
      return { code: rewritten, map: null };
    },
  };
}
