/**
 * Structured codemod transforms for migrating SVAdmin host applications
 * to the single-entry Tailwind v4 CSS-first architecture (`@svadmin/ui/tailwind.css`).
 */
import fs from 'node:fs';
import path from 'node:path';

export const DEFAULT_TAILWIND_V4_RANGE = '4.3.5';
export const CANONICAL_TAILWIND_V4_APP_CSS =
  '@import "tailwindcss";\n@import "@svadmin/ui/tailwind.css";\n';

const RETIRED_UI_CSS_SPECIFIER_BODY =
  '@svadmin\\/ui\\/(?:(?:src|dist)\\/)?(?:app(?:\\.theme)?|app-shell|page-chrome|data-panel|styles\\/[a-z0-9-]+)\\.css';

const RETIRED_CSS_AT_IMPORT_LINE_RE = new RegExp(
  `^[\\t ]*@import\\s+(?:url\\(\\s*)?(['"])${RETIRED_UI_CSS_SPECIFIER_BODY}\\1\\s*\\)?[^;\\n]*;?[\\t ]*$`,
);
const TAILWIND_ROOT_AT_IMPORT_LINE_RE =
  /^[\t ]*@import\s+(?:url\(\s*)?['"]tailwindcss['"]\s*\)?[^;\n]*;?[\t ]*$/;
const SVADMIN_TAILWIND_AT_IMPORT_LINE_RE =
  /^[\t ]*@import\s+(?:url\(\s*)?['"]@svadmin\/ui\/tailwind\.css['"]\s*\)?[^;\n]*;?[\t ]*$/;
const LEGACY_TAILWIND_DIRECTIVE_LINE_RE =
  /^[\t ]*@tailwind\s+(?:base|components|utilities)\s*;?[\t ]*$/;

const RETIRED_SCRIPT_CSS_IMPORT_RE = new RegExp(
  `^([ \\t]*)import\\s+(['"])${RETIRED_UI_CSS_SPECIFIER_BODY}\\2\\s*;?[ \\t]*(\\r?\\n|$)`,
  'gm',
);

export interface CodemodTextResult {
  nextContent: string;
  ruleIds: string[];
}

export interface ScriptCssTransformResult extends CodemodTextResult {
  claimedRootAppCssImport: boolean;
  needsAppCssEntry: boolean;
}

function toPosixPath(value: string): string {
  return value.replaceAll('\\', '/');
}

function stripCommentsForInspection(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/(^|[\t ])\/\/.*$/gm, '$1');
}

const LEGACY_AI_CSS_AT_IMPORT_LINE_RE =
  /^[\t ]*@import\s+(?:url\(\s*)?['"]@svadmin\/ai-elements\/(?:(?:src|dist)\/)?ai(?:\.theme)?\.css['"]\s*\)?[^;\n]*;?[\t ]*$/;
const LEGACY_SURFACE_CSS_AT_IMPORT_LINE_RE =
  /^[\t ]*@import\s+(?:url\(\s*)?['"]@svadmin\/surface\/(?:(?:src|dist)\/)?(?:styles|editor)\.css['"]\s*\)?[^;\n]*;?[\t ]*$/;

/**
 * Rewrite retired `@svadmin/ui/*.css` / `@svadmin/ai-elements/ai(.theme).css` /
 * `@svadmin/surface/(styles|editor).css` `@import` rules and Tailwind v3 `@tailwind`
 * directives into canonical Tailwind v4 CSS-first imports while staying 100% idempotent.
 */
export function transformCssStylesheet(content: string): CodemodTextResult {
  const lineEnding = content.includes('\r\n') ? '\r\n' : '\n';
  const lines = content.split(/\r?\n/);

  let firstAnchorLine = -1;
  let hasRetiredUiImport = false;
  let hasLegacyDirective = false;
  let hasLegacySubpkgCss = false;
  let twLineIndex = -1;
  let svTailwindLineIndex = -1;

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i] ?? '';
    const isRetired = RETIRED_CSS_AT_IMPORT_LINE_RE.test(line);
    const isDirective = LEGACY_TAILWIND_DIRECTIVE_LINE_RE.test(line);
    const isTwRoot = TAILWIND_ROOT_AT_IMPORT_LINE_RE.test(line);
    const isSvTw = SVADMIN_TAILWIND_AT_IMPORT_LINE_RE.test(line);
    const isLegacySubpkg =
      LEGACY_AI_CSS_AT_IMPORT_LINE_RE.test(line) || LEGACY_SURFACE_CSS_AT_IMPORT_LINE_RE.test(line);

    if (isRetired || isDirective || isTwRoot || isSvTw || isLegacySubpkg) {
      if (firstAnchorLine === -1 && (isRetired || isDirective || isTwRoot || isSvTw)) {
        firstAnchorLine = i;
      }
      if (isRetired) hasRetiredUiImport = true;
      if (isDirective) hasLegacyDirective = true;
      if (isLegacySubpkg) hasLegacySubpkgCss = true;
      if (isTwRoot && twLineIndex === -1) twLineIndex = i;
      if (isSvTw && svTailwindLineIndex === -1) svTailwindLineIndex = i;
    }
  }

  // Leave unrelated utility/component stylesheets untouched if they contain no Tailwind/SVAdmin entry markers.
  if (!hasRetiredUiImport && !hasLegacyDirective && !hasLegacySubpkgCss && svTailwindLineIndex === -1) {
    return { nextContent: content, ruleIds: [] };
  }
  if (firstAnchorLine === -1) firstAnchorLine = 0;

  const orderReversed =
    twLineIndex !== -1 && svTailwindLineIndex !== -1 && svTailwindLineIndex < twLineIndex;
  const missingTwRoot = twLineIndex === -1;
  const missingSvTailwind = svTailwindLineIndex === -1;

  const twRootCount = lines.filter((l) => TAILWIND_ROOT_AT_IMPORT_LINE_RE.test(l)).length;
  const svTwCount = lines.filter((l) => SVADMIN_TAILWIND_AT_IMPORT_LINE_RE.test(l)).length;

  if (
    !hasRetiredUiImport &&
    !hasLegacyDirective &&
    !hasLegacySubpkgCss &&
    !missingTwRoot &&
    !missingSvTailwind &&
    !orderReversed &&
    twRootCount === 1 &&
    svTwCount === 1
  ) {
    return { nextContent: content, ruleIds: [] };
  }

  const keptLines: string[] = [];
  let insertedHeader = false;
  let emittedAiTw = lines.some((l) => l.includes('@svadmin/ai-elements/tailwind.css'));
  let emittedSurfaceTw = lines.some((l) => l.includes('@svadmin/surface/tailwind.css'));

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i] ?? '';
    if (i === firstAnchorLine && !insertedHeader) {
      keptLines.push('@import "tailwindcss";', '@import "@svadmin/ui/tailwind.css";');
      insertedHeader = true;
    }
    if (
      RETIRED_CSS_AT_IMPORT_LINE_RE.test(line) ||
      LEGACY_TAILWIND_DIRECTIVE_LINE_RE.test(line) ||
      TAILWIND_ROOT_AT_IMPORT_LINE_RE.test(line) ||
      SVADMIN_TAILWIND_AT_IMPORT_LINE_RE.test(line)
    ) {
      continue;
    }
    if (LEGACY_AI_CSS_AT_IMPORT_LINE_RE.test(line)) {
      if (!emittedAiTw) {
        keptLines.push('@import "@svadmin/ai-elements/tailwind.css";');
        emittedAiTw = true;
      }
      continue;
    }
    if (LEGACY_SURFACE_CSS_AT_IMPORT_LINE_RE.test(line)) {
      if (!emittedSurfaceTw) {
        keptLines.push('@import "@svadmin/surface/tailwind.css";');
        emittedSurfaceTw = true;
      }
      continue;
    }
    keptLines.push(line);
  }

  const ruleIds: string[] = [];
  if (hasRetiredUiImport || missingTwRoot || missingSvTailwind || twRootCount > 1 || svTwCount > 1) {
    ruleIds.push('tailwind-v4-css-entry');
  }
  if (hasLegacySubpkgCss) {
    ruleIds.push('tailwind-v4-subpackage-css-entry');
  }
  if (hasLegacyDirective) {
    ruleIds.push('tailwind-v4-directives');
  }
  if (orderReversed) {
    ruleIds.push('tailwind-v4-css-import-order');
  }

  let nextContent = keptLines.join(lineEnding);
  nextContent = nextContent.replace(/(?:\r?\n){3,}/g, `${lineEnding}${lineEnding}`);
  return { nextContent, ruleIds };
}

export function relativeAppCssSpecifier(fromFilePath: string, projectRoot: string): string {
  const appCssPath = path.join(projectRoot, 'src', 'app.css');
  let rel = path.posix.relative(
    toPosixPath(path.dirname(fromFilePath)),
    toPosixPath(appCssPath),
  );
  if (!rel.startsWith('.')) rel = `./${rel}`;
  return rel;
}

export function fileImportsLocalAppCss(
  content: string,
  filePath: string,
  projectRoot: string,
): boolean {
  const rel = relativeAppCssSpecifier(filePath, projectRoot);
  const escaped = rel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`\\bimport\\s+['"]${escaped}['"]`).test(stripCommentsForInspection(content));
}

/**
 * Rewrite or deduplicate retired `@svadmin/ui/*.css` side-effect imports inside
 * `.ts`, `.js`, and `.svelte` modules so host styling converges on `src/app.css`.
 */
export function transformScriptCssImports(
  content: string,
  filePath: string,
  projectRoot: string,
  rootAlreadyImportsAppCss: boolean,
): ScriptCssTransformResult {
  RETIRED_SCRIPT_CSS_IMPORT_RE.lastIndex = 0;
  if (!RETIRED_SCRIPT_CSS_IMPORT_RE.test(content)) {
    return {
      nextContent: content,
      ruleIds: [],
      claimedRootAppCssImport: false,
      needsAppCssEntry: false,
    };
  }

  const relSpec = relativeAppCssSpecifier(filePath, projectRoot);
  const selfImportsAppCss = fileImportsLocalAppCss(content, filePath, projectRoot);
  let shouldInsertLocalImport = !rootAlreadyImportsAppCss && !selfImportsAppCss;
  let claimedRootAppCssImport = false;

  RETIRED_SCRIPT_CSS_IMPORT_RE.lastIndex = 0;
  const nextContent = content.replace(
    RETIRED_SCRIPT_CSS_IMPORT_RE,
    (_full, indent: string, quote: string, trailingNewline: string) => {
      if (shouldInsertLocalImport) {
        shouldInsertLocalImport = false;
        claimedRootAppCssImport = true;
        return `${indent}import ${quote}${relSpec}${quote};${trailingNewline}`;
      }
      return '';
    },
  );

  return {
    nextContent,
    ruleIds: ['tailwind-v4-script-css-import'],
    claimedRootAppCssImport,
    needsAppCssEntry: true,
  };
}

/**
 * Inject or reorder `@tailwindcss/vite` inside `vite.config.{ts,mts,js,mjs}`
 * so `tailwindcss()` runs ahead of `svelte()` / `sveltekit()`.
 */
export function transformViteConfigSource(content: string): CodemodTextResult {
  const lineEnding = content.includes('\r\n') ? '\r\n' : '\n';
  const clean = stripCommentsForInspection(content);
  const importMatch = /import\s+([A-Za-z_$][\w$]*)\s+from\s+['"]@tailwindcss\/vite['"]/.exec(clean);
  const existingIdent = importMatch?.[1];

  if (existingIdent) {
    const callRegex = new RegExp(`\\b${existingIdent}\\s*\\(`);
    const callMatch = callRegex.exec(clean);
    const svelteMatch = /\b(?:svelte|sveltekit)\s*\(/.exec(clean);

    if (callMatch && (!svelteMatch || callMatch.index < svelteMatch.index)) {
      return { nextContent: content, ruleIds: [] };
    }

    if (callMatch && svelteMatch && callMatch.index > svelteMatch.index) {
      // Remove the misplaced call inside plugins and place it right at the start of plugins: [
      const callExprRe = new RegExp(
        `([ \\t]*)${existingIdent}\\s*\\([^)]*\\)\\s*,?[ \\t]*(?:\\r?\\n)?`,
      );
      const callExprMatch = callExprRe.exec(content);
      const extractedCall = callExprMatch
        ? callExprMatch[0].trim().replace(/,$/, '')
        : `${existingIdent}()`;
      const stripped = content.replace(callExprRe, '');
      const reordered = insertPluginAtHead(stripped, extractedCall, lineEnding);
      if (reordered !== content) {
        return { nextContent: reordered, ruleIds: ['tailwind-v4-vite-plugin-order'] };
      }
      return { nextContent: content, ruleIds: [] };
    }

    const injected = insertPluginAtHead(content, `${existingIdent}()`, lineEnding);
    return injected !== content
      ? { nextContent: injected, ruleIds: ['tailwind-v4-vite-plugin'] }
      : { nextContent: content, ruleIds: [] };
  }

  // Inject import after the last top-level import line.
  const lines = content.split(/\r?\n/);
  let lastImportLine = -1;
  for (let i = 0; i < lines.length; i += 1) {
    if (/^\s*import\s+/.test(lines[i] ?? '')) {
      lastImportLine = i;
    }
  }
  const importStatement = "import tailwindcss from '@tailwindcss/vite';";
  if (lastImportLine >= 0) {
    lines.splice(lastImportLine + 1, 0, importStatement);
  } else {
    lines.unshift(importStatement);
  }

  const withImport = lines.join(lineEnding);
  const withPlugin = insertPluginAtHead(withImport, 'tailwindcss()', lineEnding);
  if (withPlugin === withImport) {
    return { nextContent: content, ruleIds: [] };
  }
  return { nextContent: withPlugin, ruleIds: ['tailwind-v4-vite-plugin'] };
}

function insertPluginAtHead(source: string, pluginCall: string, lineEnding: string): string {
  const pluginsArrayRe = /(plugins\s*:\s*\[)(\r?\n([ \t]*))?/;
  const match = pluginsArrayRe.exec(source);
  if (match) {
    const prefix = match[1] ?? 'plugins: [';
    const hasNewline = Boolean(match[2]);
    const itemIndent = match[3] ?? '    ';
    const replacement = hasNewline
      ? `${prefix}${lineEnding}${itemIndent}${pluginCall},${lineEnding}${itemIndent}`
      : `${prefix}${pluginCall}, `;
    return source.slice(0, match.index) + replacement + source.slice(match.index + match[0].length);
  }

  const defineConfigObjRe = /(defineConfig\s*\(\s*\{)(\r?\n([ \t]*))?/;
  const objMatch = defineConfigObjRe.exec(source);
  if (objMatch) {
    const prefix = objMatch[1] ?? 'defineConfig({';
    const hasNewline = Boolean(objMatch[2]);
    const propIndent = objMatch[3] ?? '  ';
    const replacement = hasNewline
      ? `${prefix}${lineEnding}${propIndent}plugins: [${pluginCall}],${lineEnding}${propIndent}`
      : `${prefix} plugins: [${pluginCall}], `;
    return (
      source.slice(0, objMatch.index) +
      replacement +
      source.slice(objMatch.index + objMatch[0].length)
    );
  }

  return source;
}

function isTailwindV4Range(range: string | undefined): boolean {
  if (!range) return false;
  const trimmed = range.trim();
  return (
    trimmed.startsWith('workspace:') ||
    trimmed.startsWith('catalog:') ||
    /^(?:\^|~|>=)?4\./.test(trimmed)
  );
}

/**
 * Ensure `tailwindcss` and `@tailwindcss/vite` are aligned to Tailwind v4 (`^4.3.5`)
 * in `package.json` whenever the project is an SVAdmin UI or Vite host.
 */
export function transformPackageJsonForTailwindV4(
  rawContent: string,
  forceEnable = false,
): CodemodTextResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawContent);
  } catch {
    return { nextContent: rawContent, ruleIds: [] };
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return { nextContent: rawContent, ruleIds: [] };
  }

  const pkg = parsed as Record<string, unknown>;
  const deps =
    typeof pkg['dependencies'] === 'object' && pkg['dependencies'] !== null
      ? { ...(pkg['dependencies'] as Record<string, string>) }
      : undefined;
  const devDeps =
    typeof pkg['devDependencies'] === 'object' && pkg['devDependencies'] !== null
      ? { ...(pkg['devDependencies'] as Record<string, string>) }
      : {};

  const combined = { ...(deps ?? {}), ...devDeps };
  const isSvadminUiHost =
    forceEnable ||
    '@svadmin/ui' in combined ||
    '@svadmin/app' in combined ||
    '@svadmin/sveltekit' in combined ||
    '@svadmin/ui-enterprise' in combined;

  if (!isSvadminUiHost) {
    return { nextContent: rawContent, ruleIds: [] };
  }

  let changed = false;
  for (const requiredPkg of ['@tailwindcss/vite', 'tailwindcss'] as const) {
    const inDeps = deps?.[requiredPkg];
    const inDevDeps = devDeps[requiredPkg];
    if (deps !== undefined && inDeps !== undefined) {
      if (!isTailwindV4Range(inDeps)) {
        deps[requiredPkg] = DEFAULT_TAILWIND_V4_RANGE;
        changed = true;
      }
    } else if (!isTailwindV4Range(inDevDeps)) {
      devDeps[requiredPkg] = DEFAULT_TAILWIND_V4_RANGE;
      changed = true;
    }
  }

  if (!changed) {
    return { nextContent: rawContent, ruleIds: [] };
  }

  const nextPkg: Record<string, unknown> = { ...pkg };
  if (deps !== undefined) nextPkg['dependencies'] = deps;
  nextPkg['devDependencies'] = devDeps;
  return {
    nextContent: `${JSON.stringify(nextPkg, null, 2)}\n`,
    ruleIds: ['tailwind-v4-dependencies'],
  };
}

export interface PostcssInspectionResult {
  action: 'none' | 'delete' | 'advisory';
  relativePath: string;
  filePath: string;
}

const JS_BOILERPLATE_TOKENS = new Set([
  'module',
  'exports',
  'export',
  'default',
  'plugins',
  'require',
  'import',
  'from',
  'const',
  'let',
  'var',
  'return',
  'true',
  'false',
  'null',
  'undefined',
  'config',
]);

/**
 * Inspect `postcss.config.{js,cjs,mjs}` for obsolete Tailwind v3 PostCSS wiring.
 * Configurations containing only `tailwindcss` and/or `autoprefixer` can be deleted
 * cleanly; configurations with custom PostCSS plugins emit a targeted advisory.
 */
export function inspectLegacyPostcssConfig(projectRoot: string): PostcssInspectionResult | null {
  const candidates = ['postcss.config.js', 'postcss.config.cjs', 'postcss.config.mjs'] as const;
  for (const rel of candidates) {
    const fullPath = path.join(projectRoot, rel);
    if (!fs.existsSync(fullPath)) continue;
    const raw = fs.readFileSync(fullPath, 'utf8');
    const clean = stripCommentsForInspection(raw);
    if (clean.includes('@tailwindcss/postcss')) continue;
    const mentionsTailwind =
      /\btailwindcss\s*:/.test(clean) || /['"]tailwindcss['"]/.test(clean);
    if (!mentionsTailwind) continue;

    const tokens = clean.match(/[A-Za-z_@][\w/-]*/g) ?? [];
    const nonBoilerplate = tokens.filter(
      (tok) => !JS_BOILERPLATE_TOKENS.has(tok) && tok !== 'tailwindcss' && tok !== 'autoprefixer',
    );
    return {
      action: nonBoilerplate.length === 0 ? 'delete' : 'advisory',
      relativePath: rel,
      filePath: fullPath,
    };
  }
  return null;
}
