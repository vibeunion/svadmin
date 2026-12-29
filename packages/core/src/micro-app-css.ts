// eslint-disable-next-line @typescript-eslint/triple-slash-reference -- ambient module declarations for strict-svelte builds
/// <reference path="./vendor-types.d.ts" />
/**
 * 基于 `postcss` 与 `postcss-selector-parser` 的微应用 CSS AST 作用域隔离器。
 * 精确处理字符串、注释、`url(...)`、CSS 原生嵌套 `&` 规则以及 `:where(body)` / `:is(html, body)` / `:root` / `html` / `body` 宿主容器改写。
 */
import postcss, { type AtRule, type Container, type Document as PostcssDocument, type Rule } from 'postcss';
import selectorParser, {
  type SelectorAstNode,
  type SelectorContainerNode,
} from 'postcss-selector-parser/dist/index.js';

function isUnscopedAtRule(node: AtRule): boolean {
  const name = node.name.toLowerCase();
  return (
    name === 'keyframes'
    || name === '-webkit-keyframes'
    || name === '-moz-keyframes'
    || name === 'font-face'
    || name === 'property'
    || name === 'page'
  );
}

function hasRuleAncestor(rule: Rule): boolean {
  let parent: Container | PostcssDocument | undefined = rule.parent;
  while (parent) {
    if (parent.type === 'rule') return true;
    parent = parent.parent;
  }
  return false;
}

function isRootElementNode(node: SelectorAstNode | undefined): boolean {
  if (!node) return false;
  if (node.type === 'tag') {
    const tag = node.value.toLowerCase();
    return tag === 'html' || tag === 'body';
  }
  if (node.type === 'pseudo' && node.value.toLowerCase() === ':root') {
    return true;
  }
  return false;
}

function cloneScopeNodes(scopeTemplate: SelectorContainerNode): SelectorAstNode[] {
  return scopeTemplate.nodes.map((node) => node.clone());
}

function transformRuleSelectors(
  rawSelector: string,
  scopeSelector: string,
  scopeTemplate: SelectorContainerNode,
  isNestedRule: boolean,
): string {
  return selectorParser((root) => {
    root.each((sel) => {
      // 1. 改写 `:where(body)` / `:is(html, body)` / `:where(:root)` 内的根容器引用
      let rewroteFunctionalRoot = false;
      sel.walkPseudos((pseudo) => {
        const pName = pseudo.value.toLowerCase();
        if ((pName === ':where' || pName === ':is') && pseudo.nodes && pseudo.nodes.length > 0) {
          pseudo.nodes.forEach((innerSel) => {
            for (const child of [...innerSel.nodes]) {
              if (isRootElementNode(child)) {
                const origBefore = child.spaces.before;
                const origAfter = child.spaces.after;
                const replacements = cloneScopeNodes(scopeTemplate);
                if (replacements[0]) replacements[0].spaces.before = origBefore;
                const last = replacements[replacements.length - 1];
                if (last) last.spaces.after = origAfter;
                child.replaceWith(...replacements);
                rewroteFunctionalRoot = true;
              }
            }
          });
        }
      });

      // 2. CSS 原生嵌套子规则（如 `&:hover`、`body.dark &`、`> .title`）已由父规则限定在容器作用域下；
      // 只需将嵌套选择器中出现的 `html`/`body`/`:root` 改写为微应用容器根选择器即可。
      if (isNestedRule) {
        for (const node of [...sel.nodes]) {
          if (isRootElementNode(node)) {
            const origBefore = node.spaces.before;
            const replacements = cloneScopeNodes(scopeTemplate);
            if (replacements[0]) replacements[0].spaces.before = origBefore;
            node.replaceWith(...replacements);
          }
        }
        return;
      }

      // 3. 若选择器已显式以 `scopeSelector` 开头，不重复包裹
      const trimmedSel = sel.toString().trim();
      if (!trimmedSel) return;
      if (
        trimmedSel === scopeSelector
        || trimmedSel.startsWith(`${scopeSelector} `)
        || trimmedSel.startsWith(`${scopeSelector}.`)
        || trimmedSel.startsWith(`${scopeSelector}:`)
        || trimmedSel.startsWith(`${scopeSelector}>`)
        || trimmedSel.startsWith(`${scopeSelector}[`)
        || trimmedSel.startsWith(`${scopeSelector}+`)
        || trimmedSel.startsWith(`${scopeSelector}~`)
      ) {
        return;
      }

      const firstNode = sel.nodes[0];
      if (!firstNode) return;
      const leadingSpace = firstNode.spaces.before;

      // 4. 若顶层选择器以 `:where(<scope>)` / `:is(<scope>)` 开头（刚刚由 `:where(body)` 改写而来），无需再前置 scope
      if (
        rewroteFunctionalRoot
        && firstNode.type === 'pseudo'
        && (firstNode.value.toLowerCase() === ':where' || firstNode.value.toLowerCase() === ':is')
        && firstNode.toString().includes(scopeSelector)
      ) {
        return;
      }

      // 5. 顶层 `:root` / `html` / `body`（含 `html body .x`、`body.theme-dark .btn`）直接映射至微应用容器根
      if (isRootElementNode(firstNode)) {
        firstNode.spaces.before = '';
        // 折叠连续的 `html body` 或 `html > body`，防止残留宿主 `body` 标签匹配失败
        const second = sel.nodes[1];
        const third = sel.nodes[2];
        if (
          firstNode.type === 'tag'
          && firstNode.value.toLowerCase() === 'html'
          && second?.type === 'combinator'
          && (second.value.trim() === '' || second.value.trim() === '>')
          && third?.type === 'tag'
          && third.value.toLowerCase() === 'body'
        ) {
          firstNode.remove();
          second.remove();
          const replacements = cloneScopeNodes(scopeTemplate);
          if (replacements[0]) replacements[0].spaces.before = leadingSpace;
          third.spaces.before = '';
          third.replaceWith(...replacements);
          return;
        }

        const replacements = cloneScopeNodes(scopeTemplate);
        if (replacements[0]) replacements[0].spaces.before = leadingSpace;
        firstNode.replaceWith(...replacements);
        return;
      }

      // 6. 普通选择器：前置 `<scopeSelector> `
      firstNode.spaces.before = '';
      const replacements = cloneScopeNodes(scopeTemplate);
      if (replacements[0]) replacements[0].spaces.before = leadingSpace;
      sel.prepend(selectorParser.combinator({ value: ' ' }));
      for (let idx = replacements.length - 1; idx >= 0; idx -= 1) {
        const node = replacements[idx];
        if (node) sel.prepend(node);
      }
    });
  }).processSync(rawSelector);
}

/** Rewrite CSS selectors via PostCSS + postcss-selector-parser so rules are scoped beneath `scopeSelector`. */
export function scopeCss(css: string, scopeSelector: string): string {
  const scope = scopeSelector.trim();
  if (!scope || !css.trim()) return css;

  const scopeAst = selectorParser().astSync(scope);
  const scopeTemplate = scopeAst.first;
  if (!scopeTemplate) return css;

  const root = postcss.parse(css);
  root.walkComments((comment) => {
    comment.remove();
  });

  root.walkRules((rule) => {
    let ancestor: Container | PostcssDocument | undefined = rule.parent;
    while (ancestor) {
      if (ancestor.type === 'atrule' && isUnscopedAtRule(ancestor as AtRule)) {
        return;
      }
      ancestor = ancestor.parent;
    }
    rule.selector = transformRuleSelectors(
      rule.selector,
      scope,
      scopeTemplate,
      hasRuleAncestor(rule),
    );
  });

  return root.toString();
}
