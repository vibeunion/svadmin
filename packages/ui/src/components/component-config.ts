import { getContext } from 'svelte';
import type { ButtonProps } from './ui/button/index.js';

export type ControlVariant = 'outlined' | 'filled' | 'borderless' | 'underlined';

export interface EmptyStateDefaults {
  readonly title?: string;
  readonly description?: string;
  readonly image?: string;
  readonly imageAlt?: string;
}

export interface PaginationDefaults {
  readonly pageSize?: number;
  readonly pageSizeOptions?: readonly number[];
  readonly showSummary?: boolean;
  readonly simple?: boolean;
  readonly showJumper?: boolean;
  readonly size?: 'mini' | 'small' | 'default' | 'large';
}

/**
 * 只声明当前有消费者的默认值。未知组件名不会成为隐式的全局 prop 注入。
 * 组件上的显式属性仍然优先于这里的默认值。
 */
export type ComponentPropDefaults = Readonly<{
  readonly Button?: Readonly<Pick<ButtonProps, 'variant' | 'size'>>;
  readonly Input?: Readonly<{ size?: 'sm' | 'md' | 'lg'; allowClear?: boolean; variant?: ControlVariant }>;
  readonly Select?: Readonly<{ size?: 'mini' | 'small' | 'default' | 'large' | 'compact'; borderless?: boolean; variant?: ControlVariant }>;
  readonly DatePicker?: Readonly<{ size?: 'mini' | 'small' | 'default' | 'large'; allowClear?: boolean; variant?: ControlVariant }>;
  readonly Card?: Readonly<{ bordered?: boolean; hoverable?: boolean; size?: 'default' | 'sm' | 'small' | 'mini' }>;
  readonly Badge?: Readonly<{ size?: 'default' | 'compact' | 'small' | 'mini' | 'large'; overflowCount?: number }>;
  readonly Alert?: Readonly<{ showIcon?: boolean; closable?: boolean }>;
  readonly Modal?: Readonly<{ maskClosable?: boolean; destroyOnClose?: boolean; size?: 'sm' | 'md' | 'lg' }>;
  readonly Drawer?: Readonly<{ maskClosable?: boolean; destroyOnClose?: boolean; side?: 'left' | 'right' }>;
  readonly Table?: Readonly<{ density?: 'compact' | 'default' | 'comfortable'; resizableColumns?: boolean; filterMode?: 'popover' | 'bar' | 'light' }>;
  readonly Form?: Readonly<{ layout?: 'vertical' | 'horizontal' | 'inline'; labelAlign?: 'left' | 'right'; scrollToFirstError?: boolean; variant?: ControlVariant }>;
  readonly Empty?: Readonly<Pick<EmptyStateDefaults, 'title' | 'description' | 'image' | 'imageAlt'>>;
  readonly Pagination?: Readonly<PaginationDefaults>;
}>;

/**
 * 弹出层挂载点。`node` 是触发器或锚点，不是已经挂到 body 上的浮层。
 * 返回元素、选择器，或空值以回退到 document.body。
 */
export type GetPopupContainer = (node?: HTMLElement) => HTMLElement | string | null | undefined;

/** Node SSR 没有 HTMLElement。typeof 守卫避免 `instanceof` 触发 ReferenceError。 */
function isHtmlElement(value: unknown): value is HTMLElement {
  return typeof HTMLElement !== 'undefined' && value instanceof HTMLElement;
}

export interface ComponentConfig {
  theme?: 'light' | 'dark' | 'system';
  density?: 'default' | 'compact';
  direction?: 'ltr' | 'rtl';
  locale?: string;
  componentSize?: 'sm' | 'md' | 'lg';
  variant?: ControlVariant;
  componentDefaults?: ComponentPropDefaults;
  empty?: EmptyStateDefaults;
  pagination?: PaginationDefaults;
  getPopupContainer?: GetPopupContainer;
  cssOverrides?: Readonly<Record<string, string>>;
  autoInsertSpaceInButton?: boolean;
  localeMessages?: Readonly<Record<string, string>>;
}

export const CONFIG_CONTEXT_KEY = Symbol('svadmin-component-config');

export const DEFAULT_PAGE_SIZE_OPTIONS = Object.freeze([10, 20, 50]);

export const DEFAULT_COMPONENT_DEFAULTS: ComponentPropDefaults = Object.freeze({});

export const DEFAULT_EMPTY_STATE: EmptyStateDefaults = Object.freeze({});

export const DEFAULT_PAGINATION: PaginationDefaults = Object.freeze({});

export const DEFAULT_CSS_OVERRIDES: Readonly<Record<string, string>> = Object.freeze({});
export const DEFAULT_LOCALE_MESSAGES: Readonly<Record<string, string>> = Object.freeze({});

export function defaultGetPopupContainer(node?: HTMLElement): HTMLElement | undefined {
  const doc = node?.ownerDocument ?? (typeof document === 'undefined' ? undefined : document);
  return doc?.body;
}

export function resolvePopupContainer(
  getPopupContainer: GetPopupContainer | undefined,
  node?: HTMLElement,
): HTMLElement | undefined {
  const fallback = defaultGetPopupContainer(node);
  if (!getPopupContainer) return fallback;
  const resolved = getPopupContainer(node);
  if (isHtmlElement(resolved)) return resolved;
  if (typeof resolved === 'string' && resolved.length > 0) {
    const doc = node?.ownerDocument ?? (typeof document === 'undefined' ? undefined : document);
    const found = doc?.querySelector(resolved);
    if (isHtmlElement(found)) return found;
  }
  return fallback;
}

export const DEFAULT_COMPONENT_CONFIG: Required<ComponentConfig> = {
  theme: 'system',
  density: 'default',
  direction: 'ltr',
  locale: 'en',
  componentSize: 'md',
  variant: 'outlined',
  componentDefaults: DEFAULT_COMPONENT_DEFAULTS,
  empty: DEFAULT_EMPTY_STATE,
  pagination: DEFAULT_PAGINATION,
  getPopupContainer: defaultGetPopupContainer,
  cssOverrides: DEFAULT_CSS_OVERRIDES,
  autoInsertSpaceInButton: false,
  localeMessages: DEFAULT_LOCALE_MESSAGES,
};

/** 当前组件是否位于 ConfigProvider 内。只能在组件初始化时调用。 */
export function hasComponentConfig(): boolean {
  return getContext<Required<ComponentConfig> | undefined>(CONFIG_CONTEXT_KEY) !== undefined;
}

export function useComponentConfig(): Required<ComponentConfig> {
  return getContext<Required<ComponentConfig>>(CONFIG_CONTEXT_KEY) ?? DEFAULT_COMPONENT_CONFIG;
}
