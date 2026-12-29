/**
 * 第三方纯 JS 模块（`culori` 与 `postcss-selector-parser/dist/index.js`）的零 `any` 强类型契约声明，
 * 兼容 `skipLibCheck: false` 与 `exactOptionalPropertyTypes: true`。
 */
declare module 'culori' {
  export interface BaseColor {
    readonly mode: string;
    readonly alpha?: number | undefined;
  }

  export interface RgbColor extends BaseColor {
    readonly mode: 'rgb';
    readonly r: number;
    readonly g: number;
    readonly b: number;
  }

  export interface OklchColor extends BaseColor {
    readonly mode: 'oklch';
    readonly l: number;
    readonly c: number;
    readonly h?: number | undefined;
  }

  export type Color = BaseColor | RgbColor | OklchColor;

  export function parse(input: string): Color | undefined;
  export function parseHex(input: string): RgbColor | undefined;
  export function converter(mode: 'oklch'): (color: Color | string) => OklchColor;
  export function converter(mode: 'rgb'): (color: Color | string) => RgbColor;
  export function formatHex(color: Color | string): string;
  export function toGamut(
    dest: 'rgb',
    mode?: 'oklch',
  ): (color: Color | OklchColor | string) => RgbColor;
  export function wcagLuminance(color: Color | string): number;
  export function wcagContrast(a: Color | string, b: Color | string): number;
}

declare module 'postcss-selector-parser/dist/index.js' {
  export interface SelectorNodeSpaces {
    before: string;
    after: string;
  }

  export interface SelectorAstNode {
    readonly type: string;
    value: string;
    spaces: SelectorNodeSpaces;
    clone(): SelectorAstNode;
    remove(): SelectorAstNode;
    replaceWith(...nodes: SelectorAstNode[]): SelectorAstNode;
    toString(): string;
  }

  export interface SelectorPseudoNode extends SelectorAstNode {
    readonly type: 'pseudo';
    nodes?: SelectorContainerNode[] | undefined;
  }

  export interface SelectorContainerNode extends SelectorAstNode {
    nodes: SelectorAstNode[];
    readonly first: SelectorContainerNode | undefined;
    each(callback: (node: SelectorContainerNode, index: number) => boolean | undefined): void;
    prepend(node: SelectorAstNode): this;
    walkPseudos(callback: (pseudo: SelectorPseudoNode) => boolean | undefined): void;
  }

  export interface SelectorRootNode {
    nodes: SelectorContainerNode[];
    readonly first: SelectorContainerNode | undefined;
    each(callback: (selector: SelectorContainerNode, index: number) => boolean | undefined): void;
    toString(): string;
  }

  export interface SelectorProcessor {
    astSync(selectors: string): SelectorRootNode;
    processSync(selectors: string): string;
  }

  export interface SelectorParserFactory {
    (transform?: (selectors: SelectorRootNode) => void): SelectorProcessor;
    combinator(props: { value: string }): SelectorAstNode;
  }

  const selectorParser: SelectorParserFactory;
  export default selectorParser;
}
