/**
 * W3C DTCG 设计令牌单一事实源同步与双向漂移校验脚本。
 *
 * 1. `--write`: 从 `packages/ui/src/styles/tokens.css`、`COMPONENT_TOKEN_REGISTRY`（47 组 184 项组件令牌）
 *    与 `@svadmin/lite` 基线色值确定性生成 `design/tokens.dtcg.json`。
 * 2. `--check`: 校验 `design/tokens.dtcg.json` 与源码无任何漂移，并验证 `packages/lite/src/lite.css`
 *    与 `packages/ui/src/styles/component-tokens.css` 消费一致性。
 */
import fs from 'node:fs';
import { readResolvedCssFile } from '../packages/ui/test/read-resolved-css.js';
import path from 'node:path';
import postcss from 'postcss';
import { COMPONENT_TOKEN_REGISTRY, normalizeComponentTokenVar } from '../packages/ui/src/component-tokens.ts';
import { DEFAULT_SEMANTIC_COLORS, exportFullComponentTokensDTCG } from '../packages/ui/src/theme-token-export.ts';

const repoRoot = path.resolve(import.meta.dir, '..');
const tokensCssPath = path.join(repoRoot, 'packages/ui/src/styles/tokens.css');
const componentTokensCssPath = path.join(repoRoot, 'packages/ui/src/styles/component-tokens.css');
const liteCssPath = path.join(repoRoot, 'packages/lite/src/lite.css');
const dtcgOutputPath = path.join(repoRoot, 'design/tokens.dtcg.json');

const LITE_BASELINE_HEX = Object.freeze({
  primary: '#165DFF',
  primaryHover: '#4080FF',
  primaryActive: '#0E42D2',
  foreground: '#1D2129',
  background: '#F7F8FA',
  surfaceMuted: '#F2F3F5',
  border: '#E5E6EB',
  danger: '#F53F3F',
  warning: '#FF7D00',
  darkBackground: '#17171A',
  darkSurface: '#232324',
});

function classifySemanticTokenType(varName: string): string {
  if (varName.startsWith('--color-')) return 'color';
  if (
    varName.startsWith('--radius-') ||
    varName.startsWith('--font-size-') ||
    varName.includes('offset') ||
    varName.includes('size')
  ) {
    return 'dimension';
  }
  if (
    varName.includes('duration') ||
    varName.includes('motion-fast') ||
    varName.includes('motion-standard') ||
    varName.includes('motion-slow')
  ) {
    return 'duration';
  }
  if (varName.includes('shadow')) return 'shadow';
  return 'string';
}

/**
 * 基于 PostCSS AST 遍历顶层规则与 `--*` 自定义属性声明（支持 `:root` / 暗色主题选择器），
 * 替代易受多行属性与注释干扰的正则切片解析。
 */
export function parseCssThemeCustomProperties(
  cssSource: string,
  matchesRule: (selectors: readonly string[]) => boolean,
): Record<string, { $type: string; $value: string }> {
  const ast = postcss.parse(cssSource);
  const out: Record<string, { $type: string; $value: string }> = {};

  ast.walkRules((rule) => {
    if (rule.parent !== ast) return;
    const selectors = rule.selectors.map((selector) => selector.trim());
    if (!matchesRule(selectors)) return;

    rule.walkDecls(/^--[a-zA-Z0-9-]+$/u, (decl) => {
      const varName = decl.prop.trim();
      const rawValue = decl.value.replace(/\s*\n\s*/gu, ' ').trim();
      if (!varName || !rawValue) return;
      out[varName] = {
        $type: classifySemanticTokenType(varName),
        $value: rawValue,
      };
    });
  });

  return out;
}

function parseRootSemanticTokens(cssSource: string): Record<string, { $type: string; $value: string }> {
  const out = parseCssThemeCustomProperties(
    cssSource,
    (selectors) => selectors.includes(':root') && selectors.includes('.svadmin-theme'),
  );
  if (Object.keys(out).length === 0) {
    throw new Error('Failed to locate :root, .svadmin-theme block in packages/ui/src/styles/tokens.css');
  }
  return out;
}

function verifyComponentAndLiteAlignment(): void {
  const componentCss = fs.readFileSync(componentTokensCssPath, 'utf8');
  const baseCss = fs.readFileSync(path.join(repoRoot, 'packages/ui/src/styles/base.css'), 'utf8');
  const anatomyCss = readResolvedCssFile(path.join(repoRoot, 'packages/ui/src/styles/anatomy.css'));
  const recipesSource = fs.readFileSync(path.join(repoRoot, 'packages/ui/src/recipes.ts'), 'utf8');
  const componentTokenClassesSource = fs.readFileSync(path.join(repoRoot, 'packages/ui/src/component-token-classes.ts'), 'utf8');
  const combinedUiCss = [baseCss, anatomyCss, componentCss, recipesSource, componentTokenClassesSource].join('\n');

  for (const spec of COMPONENT_TOKEN_REGISTRY) {
    const expectedVar = normalizeComponentTokenVar(spec.component, spec.token);
    if (expectedVar !== spec.cssVar) {
      throw new Error(
        `Component token var mismatch for ${spec.component}.${spec.token}: ${spec.cssVar} !== ${expectedVar}`,
      );
    }
    if (!combinedUiCss.includes(`var(${spec.cssVar}`)) {
      throw new Error(
        `Registered component token ${spec.cssVar} (${spec.component}.${spec.token}) is not consumed in UI stylesheets`,
      );
    }
  }

  const liteCss = fs.readFileSync(liteCssPath, 'utf8');
  for (const [key, hex] of Object.entries(LITE_BASELINE_HEX)) {
    if (!liteCss.toUpperCase().includes(hex.toUpperCase())) {
      throw new Error(`@svadmin/lite stylesheet is missing canonical baseline hex token ${key} (${hex})`);
    }
  }
}

function buildCanonicalDtcgDocument(): string {
  const tokensCss = fs.readFileSync(tokensCssPath, 'utf8');
  const rootAliases = parseRootSemanticTokens(tokensCss);
  const baseDtcg = JSON.parse(
    exportFullComponentTokensDTCG({
      customBrandColor: LITE_BASELINE_HEX.primary,
      borderRadiusPx: 4,
      fontSizePx: 14,
      densityPreset: 'default',
      fontFamilyPreset: 'system',
      semanticSuccessColor: DEFAULT_SEMANTIC_COLORS.success,
      semanticWarningColor: DEFAULT_SEMANTIC_COLORS.warning,
      semanticDestructiveColor: DEFAULT_SEMANTIC_COLORS.destructive,
      semanticInfoColor: DEFAULT_SEMANTIC_COLORS.info,
      surfaceStyle: 'flat',
      navigation: 'side',
    }),
  ) as Record<string, unknown>;

  const liteFallbackGroup: Record<string, { $type: 'color'; $value: string }> = {};
  for (const [key, hex] of Object.entries(LITE_BASELINE_HEX)) {
    liteFallbackGroup[key] = { $type: 'color', $value: hex };
  }

  const groupCount = new Set(COMPONENT_TOKEN_REGISTRY.map((item) => item.component)).size;

  const fullDoc = {
    ...baseDtcg,
    $metadata: {
      generator: 'scripts/sync-design-tokens.ts',
      componentGroupCount: groupCount,
      componentTokenCount: COMPONENT_TOKEN_REGISTRY.length,
      semanticAliasCount: Object.keys(rootAliases).length,
    },
    semanticAliases: rootAliases,
    liteFallbackPalette: liteFallbackGroup,
  };

  return `${JSON.stringify(fullDoc, null, 2)}\n`;
}

verifyComponentAndLiteAlignment();
const expectedContent = buildCanonicalDtcgDocument();
const isWrite = process.argv.includes('--write');

if (isWrite) {
  fs.mkdirSync(path.dirname(dtcgOutputPath), { recursive: true });
  fs.writeFileSync(dtcgOutputPath, expectedContent, 'utf8');
  console.info(
    `[tokens:sync] Wrote ${path.relative(repoRoot, dtcgOutputPath)} ` +
      `(${new Set(COMPONENT_TOKEN_REGISTRY.map((s) => s.component)).size} component groups, ${COMPONENT_TOKEN_REGISTRY.length} component tokens)`,
  );
} else {
  if (!fs.existsSync(dtcgOutputPath)) {
    throw new Error(`Missing ${path.relative(repoRoot, dtcgOutputPath)}. Run "bun run tokens:sync" to generate it.`);
  }
  const actualContent = fs.readFileSync(dtcgOutputPath, 'utf8');
  if (actualContent !== expectedContent) {
    throw new Error(
      `Design token DTCG artifact ${path.relative(repoRoot, dtcgOutputPath)} is out of sync with source tokens. Run "bun run tokens:sync".`,
    );
  }
  console.info(
    `[tokens:check] Verified ${path.relative(repoRoot, dtcgOutputPath)} ` +
      `(${new Set(COMPONENT_TOKEN_REGISTRY.map((s) => s.component)).size} groups, ${COMPONENT_TOKEN_REGISTRY.length} tokens, @svadmin/lite palette aligned)`,
  );
}
