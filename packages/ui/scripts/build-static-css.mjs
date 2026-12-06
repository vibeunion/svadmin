import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import postcss from 'postcss';
import { retirePrimitiveFallbacks } from './retire-primitive-fallbacks.mjs';

const packageRoot = fileURLToPath(new URL('..', import.meta.url));
const sourceRoot = resolve(packageRoot, 'src');
const dist = resolve(packageRoot, 'dist');

function inlineCss(path, ancestors = new Set()) {
  if (ancestors.has(path)) throw new Error(`Circular CSS import: ${path}`);
  const stack = new Set([...ancestors, path]);
  const root = postcss.parse(readFileSync(path, 'utf8'), { from: path });
  root.walkAtRules('import', (rule) => {
    const match = /^['"](\.\.?\/[^'"]+\.css)['"]$/.exec(rule.params);
    if (!match) throw new Error(`Only local plain-CSS imports are allowed: ${rule.params}`);
    const target = resolve(dirname(path), match[1]);
    if (relative(sourceRoot, target).startsWith('..')) throw new Error('CSS import escapes the package source');
    rule.replaceWith(...inlineCss(target, stack).nodes);
  });
  root.walkAtRules((rule) => {
    if (['theme', 'source', 'apply', 'utility', 'custom-variant', 'tailwind', 'reference', 'variant', 'config', 'plugin', 'screen', 'responsive', 'variants'].includes(rule.name)) {
      throw new Error(`Unexpected compiler directive @${rule.name}`);
    }
  });
  if (path === resolve(sourceRoot, 'components.css')) retirePrimitiveFallbacks(root);
  return root;
}

function contextKey(node) {
  const parts = [];
  for (let p = node.parent; p && p.type !== 'root'; p = p.parent) {
    if (p.type === 'atrule') parts.push(`@${p.name} ${p.params.replace(/\s+/g, ' ').trim()}`);
    else if (p.type === 'rule') parts.push(p.selector.replace(/\s+/g, ' ').trim());
  }
  return parts.reverse().join(' | ');
}

function insideKeyframes(node) {
  for (let p = node.parent; p && p.type !== 'root'; p = p.parent) {
    if (p.type === 'atrule' && p.name.toLowerCase().endsWith('keyframes')) return true;
  }
  return false;
}

// 同一层与媒体条件中重复出现且声明完全一致的规则保留最后一条，严格维持级联语义不变。
function dedupePublishedCss(root) {
  const seenExactRules = new Map();
  const seenThemeDecls = new Map();
  const rulesToCheck = [];
  root.walkRules((rule) => {
    if (!insideKeyframes(rule) && !rule.nodes?.some((n) => n.type === 'rule' || n.type === 'atrule')) {
      rulesToCheck.push(rule);
    }
  });
  for (const rule of rulesToCheck) {
    const ctx = contextKey(rule);
    const selector = rule.selector.replace(/\s+/g, ' ').trim();
    const decls = [];
    rule.walkDecls((decl) => {
      decls.push(`${decl.prop}:${decl.value.replace(/\s+/g, ' ').trim()}${decl.important ? '!important' : ''}`);
      if ((ctx.startsWith('@layer theme') || ctx.startsWith('@layer properties')) && decl.prop.startsWith('--')) {
        const key = `${ctx}::${selector}::${decl.prop}`;
        const prev = seenThemeDecls.get(key);
        if (prev) prev.remove();
        seenThemeDecls.set(key, decl);
      }
    });
    const ruleKey = `${ctx}::${selector}::${decls.join(';')}`;
    const prevRule = seenExactRules.get(ruleKey);
    if (prevRule && prevRule.parent) prevRule.remove();
    seenExactRules.set(ruleKey, rule);
  }
  // 清理去重后变空的规则和纯层内空节点（保留前置 @layer 顺序声明）。
  root.walkRules((rule) => {
    if (!rule.nodes || rule.nodes.length === 0) rule.remove();
  });
  root.walkAtRules((atRule) => {
    if (atRule.nodes && atRule.nodes.length === 0) atRule.remove();
  });
}

function compactPublishedCss(root) {
  root.walkComments((comment) => comment.remove());
  root.walk((node) => {
    node.raws.before = '';
    node.raws.after = '';
    if (node.type === 'rule') {
      node.selector = node.selector.replace(/\s+/g, ' ').trim();
      node.raws.between = '';
      node.raws.semicolon = false;
    } else if (node.type === 'atrule') {
      node.params = node.params.replace(/\s+/g, ' ').trim();
      node.raws.between = '';
      node.raws.afterName = node.params ? ' ' : '';
    } else if (node.type === 'decl') {
      node.raws.between = ':';
    }
  });
}

const css = `${inlineCss(resolve(sourceRoot, 'app.css')).toString().trim()}\n`;
const published = postcss.parse(css);
// 包内工具类低于宿主 utilities，避免晚加载包覆盖响应式布局。
published.walkAtRules('layer', rule => {
  rule.params = rule.params.split(',').map(name =>
    name.trim() === 'utilities' ? 'utilities.svadmin-ui' : name.trim(),
  ).join(', ');
});
dedupePublishedCss(published);
compactPublishedCss(published);
const aliases = postcss.parse(readFileSync(resolve(sourceRoot, 'styles/aliases.css'), 'utf8'));
let hasPrimaryAlias = false;
aliases.walkDecls('--color-primary', () => { hasPrimaryAlias = true; });
if (!hasPrimaryAlias) throw new Error('Missing public theme aliases');
mkdirSync(dist, { recursive: true });
// 两个公开入口保持同一原生 CSS；旧路径兼容不再意味着保留编译器元数据。
writeFileSync(resolve(dist, 'app.css'), published.toString());
writeFileSync(resolve(dist, 'app.theme.css'), published.toString());
console.info('[build-static-css] published native CSS entries and compiled Tailwind recipes');
