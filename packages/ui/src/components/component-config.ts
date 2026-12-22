import { getContext } from 'svelte';
import type { Snippet } from 'svelte';
import type { FieldDefinition } from '@svadmin/core';
import { resolveShadowAwarePopupContainer } from '../overlay-geometry.js';
import type { SemanticClassNamesConfig, SemanticStylesConfig } from '../semantic-anatomy.js';
import type { WaveConfigOption } from '../wave-feedback.js';
import type { ButtonProps } from './ui/button/index.js';

export interface CustomValueTypeRenderContext {
  value: unknown;
  mode: 'read' | 'edit';
  field?: FieldDefinition | undefined;
  onchange?: ((next: unknown) => void) | undefined;
  disabled?: boolean | undefined;
  invalid?: boolean | undefined;
  id?: string | undefined;
}

export type CustomValueTypeRenderer =
  | Snippet<[CustomValueTypeRenderContext]>
  | {
      render?: Snippet<[CustomValueTypeRenderContext]> | ((value: unknown, ctx: CustomValueTypeRenderContext) => string) | undefined;
      renderFormItem?: Snippet<[CustomValueTypeRenderContext]> | ((value: unknown, ctx: CustomValueTypeRenderContext) => string) | undefined;
      format?: ((value: unknown, ctx: CustomValueTypeRenderContext) => string) | undefined;
    };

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
  readonly Modal?: Readonly<{ maskClosable?: boolean; closeOnOverlayClick?: boolean; closedBy?: 'any' | 'closerequest' | 'none'; destroyOnClose?: boolean; unmountOnExit?: boolean; size?: 'sm' | 'md' | 'lg'; mask?: boolean; closable?: boolean; showCloseButton?: boolean; escToClose?: boolean; draggable?: boolean; fullscreenable?: boolean; alignCenter?: boolean; top?: number | string; simple?: boolean; width?: number | string }>;
  readonly Drawer?: Readonly<{ maskClosable?: boolean; closeOnOverlayClick?: boolean; closedBy?: 'any' | 'closerequest' | 'none'; destroyOnClose?: boolean; unmountOnExit?: boolean; side?: 'left' | 'right' | 'top' | 'bottom'; mask?: boolean; closable?: boolean; escToClose?: boolean; resizable?: boolean; push?: boolean | { distance?: number }; width?: number | string; height?: number | string }>;
  readonly Table?: Readonly<{ density?: 'compact' | 'default' | 'comfortable'; resizableColumns?: boolean; filterMode?: 'popover' | 'bar' | 'light'; overflowTooltip?: boolean | { maxTooltipWidthPx?: number } }>;
  readonly Form?: Readonly<{ layout?: 'vertical' | 'horizontal' | 'inline'; labelAlign?: 'left' | 'right'; scrollToFirstError?: boolean; variant?: ControlVariant; errorDisplay?: 'inline' | 'popover' }>;
  readonly Empty?: Readonly<Pick<EmptyStateDefaults, 'title' | 'description' | 'image' | 'imageAlt'>>;
  readonly Pagination?: Readonly<PaginationDefaults>;
  readonly Tag?: Readonly<{ size?: 'small' | 'default' | 'large'; bordered?: boolean; closable?: boolean; checkable?: boolean }>;
  readonly Tabs?: Readonly<{ type?: 'line' | 'card' | 'card-gutter' | 'text' | 'rounded' | 'capsule'; size?: 'mini' | 'small' | 'default' | 'large'; tabPosition?: 'top' | 'bottom' | 'left' | 'right'; destroyOnHide?: boolean }>;
  readonly Steps?: Readonly<{ size?: 'small' | 'default'; type?: 'default' | 'arrow' | 'dot' | 'navigation'; direction?: 'horizontal' | 'vertical'; labelPlacement?: 'horizontal' | 'vertical'; lineless?: boolean }>;
  readonly Switch?: Readonly<{ size?: 'small' | 'default'; type?: 'circle' | 'round' | 'line' }>;
  readonly Checkbox?: Readonly<{ size?: 'mini' | 'small' | 'default' | 'large' | 'compact' }>;
  readonly Radio?: Readonly<{ size?: 'mini' | 'small' | 'default' | 'large'; type?: 'radio' | 'button' }>;
  readonly Slider?: Readonly<{ showTicks?: boolean; showInput?: boolean; range?: boolean }>;
  readonly Transfer?: Readonly<{ showSearch?: boolean; oneWay?: boolean; simple?: boolean }>;
  readonly Tree?: Readonly<{ size?: 'mini' | 'small' | 'default' | 'large'; blockNode?: boolean; showLine?: boolean; checkable?: boolean; selectable?: boolean }>;
  readonly TreeSelect?: Readonly<{ size?: 'mini' | 'small' | 'default' | 'large'; allowClear?: boolean; allowSearch?: boolean; variant?: ControlVariant }>;
  readonly Cascader?: Readonly<{ size?: 'mini' | 'small' | 'default' | 'large'; allowClear?: boolean; allowSearch?: boolean; expandTrigger?: 'click' | 'hover'; variant?: ControlVariant }>;
  readonly TimePicker?: Readonly<{ size?: 'mini' | 'small' | 'default' | 'large'; allowClear?: boolean; use12Hours?: boolean; variant?: ControlVariant }>;
  readonly ColorPicker?: Readonly<{ size?: 'mini' | 'small' | 'default' | 'large'; showText?: boolean; showHistory?: boolean; showPreset?: boolean }>;
  readonly Collapse?: Readonly<{ accordion?: boolean; bordered?: boolean; ghost?: boolean; expandIconPosition?: 'left' | 'right' }>;
  readonly Tooltip?: Readonly<{ position?: 'top' | 'tl' | 'tr' | 'bottom' | 'bl' | 'br' | 'left' | 'lt' | 'lb' | 'right' | 'rt' | 'rb'; mini?: boolean; trigger?: 'hover' | 'click' | 'focus' }>;
  readonly Popover?: Readonly<{ position?: 'top' | 'tl' | 'tr' | 'bottom' | 'bl' | 'br' | 'left' | 'lt' | 'lb' | 'right' | 'rt' | 'rb'; trigger?: 'hover' | 'click' | 'focus'; showArrow?: boolean }>;
  readonly Dropdown?: Readonly<{ trigger?: 'click' | 'hover' | 'contextMenu'; position?: 'top' | 'tl' | 'tr' | 'bottom' | 'bl' | 'br'; popupMaxHeight?: number | string }>;
  readonly Upload?: Readonly<{ listType?: 'text' | 'picture' | 'picture-card' | 'picture-circle'; multiple?: boolean; draggable?: boolean; showUploadList?: boolean }>;
  readonly Mentions?: Readonly<{ size?: 'mini' | 'small' | 'default' | 'large'; allowClear?: boolean; variant?: ControlVariant; split?: string }>;
  readonly Segmented?: Readonly<{ size?: 'mini' | 'small' | 'default' | 'large'; block?: boolean }>;
  readonly Skeleton?: Readonly<{ animation?: boolean }>;
  readonly Space?: Readonly<{ size?: 'mini' | 'small' | 'medium' | 'large' | number; direction?: 'horizontal' | 'vertical'; align?: 'start' | 'end' | 'center' | 'baseline'; wrap?: boolean }>;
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

export type ThemeComponentTokenOverride = Readonly<{
  readonly algorithm?: boolean | undefined;
  readonly colorPrimary?: string | undefined;
  readonly borderRadius?: number | string | undefined;
  readonly [tokenKey: string]: string | number | boolean | undefined;
}>;

export interface ThemeConfigOverride {
  readonly token?: Readonly<Record<string, string>>;
  readonly components?: Readonly<Record<string, ThemeComponentTokenOverride>>;
  readonly algorithm?: 'default' | 'dark' | 'compact' | readonly ('default' | 'dark' | 'compact')[];
}

export type ConfigProviderSize = 'mini' | 'small' | 'default' | 'large';

export function mapConfigSizeToComponentSize(size: ConfigProviderSize): NonNullable<ComponentConfig['componentSize']> {
  if (size === 'mini') return 'mini';
  if (size === 'small') return 'sm';
  if (size === 'large') return 'lg';
  return 'md';
}

export function mapComponentSizeToConfigSize(componentSize: NonNullable<ComponentConfig['componentSize']>): ConfigProviderSize {
  if (componentSize === 'mini') return 'mini';
  if (componentSize === 'sm') return 'small';
  if (componentSize === 'lg') return 'large';
  return 'default';
}

export interface ComponentConfig {
  theme?: 'light' | 'dark' | 'system';
  colorPreset?: string;
  themeConfig?: ThemeConfigOverride;
  density?: 'default' | 'compact' | 'comfortable';
  motion?: boolean;
  /** Optional CSP-safe click wave feedback for Button controls (respects prefers-reduced-motion). */
  wave?: WaveConfigOption;
  direction?: 'ltr' | 'rtl';
  locale?: string;
  componentSize?: 'mini' | 'sm' | 'md' | 'lg';
  size?: ConfigProviderSize;
  componentDisabled?: boolean;
  disabled?: boolean;
  zIndex?: number;
  variant?: ControlVariant;
  componentDefaults?: ComponentPropDefaults;
  componentConfig?: ComponentPropDefaults;
  empty?: EmptyStateDefaults;
  renderEmpty?: Snippet | undefined;
  pagination?: PaginationDefaults;
  tablePagination?: PaginationDefaults | false;
  effectGlobalNotice?: boolean;
  focusLock?: boolean;
  getPopupContainer?: GetPopupContainer;
  cssOverrides?: Readonly<Record<string, string>>;
  autoInsertSpaceInButton?: boolean;
  localeMessages?: Readonly<Record<string, string>>;
  valueTypeMap?: Readonly<Record<string, CustomValueTypeRenderer>>;
  semanticClassNames?: SemanticClassNamesConfig;
  semanticStyles?: SemanticStylesConfig;
  /** Render a real block surface container (applying local background/foreground) instead of display:contents. */
  scopedContainer?: boolean;
}

export function resolveControlSize(
  explicitSize: string | undefined,
  defaultSize: string | undefined,
  configSize: ComponentConfig['componentSize'],
  density: ComponentConfig['density'],
): 'mini' | 'compact' | 'default' | 'lg' {
  const raw = explicitSize ?? defaultSize;
  if (raw) {
    if (raw === 'mini') return 'mini';
    if (raw === 'sm' || raw === 'small' || raw === 'compact') return 'compact';
    if (raw === 'lg' || raw === 'large') return 'lg';
    return 'default';
  }
  if (density === 'compact') return 'compact';
  if (configSize === 'mini') return 'mini';
  if (configSize === 'sm') return 'compact';
  if (configSize === 'lg') return 'lg';
  return 'default';
}

export function resolveSizeToken(
  explicitSize: string | undefined,
  config: ResolvedComponentConfig,
  formSize?: string | undefined,
): 'mini' | 'small' | 'default' | 'large' {
  const raw = explicitSize ?? formSize;
  if (raw) {
    if (raw === 'mini') return 'mini';
    if (raw === 'sm' || raw === 'small' || raw === 'compact') return 'small';
    if (raw === 'lg' || raw === 'large') return 'large';
    return 'default';
  }
  if (config.componentSize === 'mini') return 'mini';
  if (config.density === 'compact' || config.componentSize === 'sm') return 'small';
  if (config.componentSize === 'lg') return 'large';
  return 'default';
}

export function resolveControlVariant(
  explicitVariant: ControlVariant | undefined,
  defaultVariant: ControlVariant | undefined,
  configVariant: ControlVariant | undefined,
): ControlVariant | undefined {
  return explicitVariant ?? defaultVariant ?? configVariant;
}

export const CONFIG_CONTEXT_KEY = Symbol('svadmin-component-config');

export const DEFAULT_PAGE_SIZE_OPTIONS = Object.freeze([10, 20, 50]);

export const DEFAULT_COMPONENT_DEFAULTS: ComponentPropDefaults = Object.freeze({});

export const DEFAULT_EMPTY_STATE: EmptyStateDefaults = Object.freeze({});

export const DEFAULT_PAGINATION: PaginationDefaults = Object.freeze({});

export const DEFAULT_CSS_OVERRIDES: Readonly<Record<string, string>> = Object.freeze({});
export const DEFAULT_LOCALE_MESSAGES: Readonly<Record<string, string>> = Object.freeze({});
export const DEFAULT_VALUE_TYPE_MAP: Readonly<Record<string, CustomValueTypeRenderer>> = Object.freeze({});
export const DEFAULT_SEMANTIC_CLASS_NAMES: SemanticClassNamesConfig = Object.freeze({});
export const DEFAULT_SEMANTIC_STYLES: SemanticStylesConfig = Object.freeze({});

export function defaultGetPopupContainer(node?: HTMLElement): HTMLElement | undefined {
  return resolveShadowAwarePopupContainer(node);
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

export function isRtlDirection(
  element?: Element | null,
  configDirection?: 'ltr' | 'rtl',
): boolean {
  const closestDir = element?.closest?.('[dir]')?.getAttribute('dir')?.toLowerCase();
  if (closestDir === 'rtl') return true;
  if (closestDir === 'ltr') return false;
  if (typeof window !== 'undefined' && element) {
    const computed = window.getComputedStyle?.(element)?.direction;
    if (computed === 'rtl') return true;
  }
  if (configDirection === 'rtl') return true;
  if (typeof document !== 'undefined') {
    const docDir = document.documentElement?.getAttribute('dir')?.toLowerCase();
    if (docDir === 'rtl') return true;
  }
  return false;
}

export const DEFAULT_THEME_CONFIG: ThemeConfigOverride = Object.freeze({});

export type ResolvedComponentConfig = Required<Omit<ComponentConfig, 'renderEmpty' | 'disabled' | 'variant'>> & {
  variant: ControlVariant | undefined;
  renderEmpty: Snippet | undefined;
  resolvedScheme?: 'light' | 'dark' | undefined;
  inlineCssOverrides?: string | undefined;
};

export const DEFAULT_COMPONENT_CONFIG: ResolvedComponentConfig = {
  theme: 'system',
  colorPreset: '',
  themeConfig: DEFAULT_THEME_CONFIG,
  density: 'default',
  motion: true,
  wave: false,
  direction: 'ltr',
  locale: 'en',
  componentSize: 'md',
  size: 'default',
  componentDisabled: false,
  zIndex: 1000,
  variant: undefined,
  componentDefaults: DEFAULT_COMPONENT_DEFAULTS,
  componentConfig: DEFAULT_COMPONENT_DEFAULTS,
  empty: DEFAULT_EMPTY_STATE,
  renderEmpty: undefined,
  pagination: DEFAULT_PAGINATION,
  tablePagination: DEFAULT_PAGINATION,
  effectGlobalNotice: true,
  focusLock: true,
  getPopupContainer: defaultGetPopupContainer,
  cssOverrides: DEFAULT_CSS_OVERRIDES,
  autoInsertSpaceInButton: false,
  localeMessages: DEFAULT_LOCALE_MESSAGES,
  valueTypeMap: DEFAULT_VALUE_TYPE_MAP,
  semanticClassNames: DEFAULT_SEMANTIC_CLASS_NAMES,
  semanticStyles: DEFAULT_SEMANTIC_STYLES,
  scopedContainer: false,
  resolvedScheme: undefined,
  inlineCssOverrides: undefined,
};

/** 当前组件是否位于 ConfigProvider 内。只能在组件初始化时调用。 */
export function hasComponentConfig(): boolean {
  return getContext<ResolvedComponentConfig | undefined>(CONFIG_CONTEXT_KEY) !== undefined;
}

export function useComponentConfig(): ResolvedComponentConfig {
  return getContext<ResolvedComponentConfig>(CONFIG_CONTEXT_KEY) ?? DEFAULT_COMPONENT_CONFIG;
}

export function useRenderEmpty(): Snippet | undefined {
  return useComponentConfig().renderEmpty;
}

export function useEffectGlobalNotice(): boolean {
  return useComponentConfig().effectGlobalNotice;
}


export const DARK_NEUTRAL_SCOPE_VARS: Readonly<Record<string, string>> = Object.freeze({
  '--background': '#17171a',
  '--foreground': 'rgba(255, 255, 255, 0.9)',
  '--card': '#232324',
  '--card-foreground': 'rgba(255, 255, 255, 0.9)',
  '--popover': '#2a2a2b',
  '--popover-foreground': 'rgba(255, 255, 255, 0.9)',
  '--secondary': 'rgba(255, 255, 255, 0.08)',
  '--secondary-foreground': 'rgba(255, 255, 255, 0.9)',
  '--muted': 'rgba(255, 255, 255, 0.08)',
  '--muted-foreground': 'rgba(255, 255, 255, 0.7)',
  '--svadmin-bg-1': '#17171a',
  '--svadmin-bg-2': '#232324',
  '--svadmin-bg-3': '#2a2a2b',
  '--border': 'rgba(255, 255, 255, 0.12)',
  '--input': 'rgba(255, 255, 255, 0.16)',
  '--svadmin-fill-1': 'rgba(255, 255, 255, 0.04)',
  '--svadmin-fill-2': 'rgba(255, 255, 255, 0.08)',
  '--svadmin-fill-3': 'rgba(255, 255, 255, 0.12)',
  '--svadmin-fill-4': 'rgba(255, 255, 255, 0.16)',
  '--svadmin-text-3': 'rgba(255, 255, 255, 0.5)',
  '--svadmin-text-4': 'rgba(255, 255, 255, 0.3)',
});

export const LIGHT_NEUTRAL_SCOPE_VARS: Readonly<Record<string, string>> = Object.freeze({
  '--background': '#ffffff',
  '--foreground': '#1d2129',
  '--card': '#ffffff',
  '--card-foreground': '#1d2129',
  '--popover': '#ffffff',
  '--popover-foreground': '#1d2129',
  '--secondary': '#f2f3f5',
  '--secondary-foreground': '#1d2129',
  '--muted': '#f2f3f5',
  '--muted-foreground': '#4e5969',
  '--border': '#e5e6eb',
  '--input': '#e5e6eb',
  '--svadmin-fill-1': '#f7f8fa',
  '--svadmin-fill-2': '#f2f3f5',
  '--svadmin-fill-3': '#e5e6eb',
  '--svadmin-fill-4': '#c9cdd4',
  '--svadmin-text-3': '#86909c',
  '--svadmin-text-4': '#c9cdd4',
});
