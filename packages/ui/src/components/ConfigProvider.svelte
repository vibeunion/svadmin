<script module lang="ts">
  import {
    CONFIG_CONTEXT_KEY as _CONFIG_CONTEXT_KEY,
    DEFAULT_PAGE_SIZE_OPTIONS as _DEFAULT_PAGE_SIZE_OPTIONS,
    DEFAULT_COMPONENT_DEFAULTS as _DEFAULT_COMPONENT_DEFAULTS,
    DEFAULT_EMPTY_STATE as _DEFAULT_EMPTY_STATE,
    DEFAULT_PAGINATION as _DEFAULT_PAGINATION,
    DEFAULT_CSS_OVERRIDES as _DEFAULT_CSS_OVERRIDES,
    DEFAULT_LOCALE_MESSAGES as _DEFAULT_LOCALE_MESSAGES,
    DEFAULT_VALUE_TYPE_MAP as _DEFAULT_VALUE_TYPE_MAP,
    DEFAULT_THEME_CONFIG as _DEFAULT_THEME_CONFIG,
    DEFAULT_COMPONENT_CONFIG as _DEFAULT_COMPONENT_CONFIG,
    resolveControlSize as _resolveControlSize,
    mapConfigSizeToComponentSize as _mapConfigSizeToComponentSize,
    mapComponentSizeToConfigSize as _mapComponentSizeToConfigSize,
    defaultGetPopupContainer as _defaultGetPopupContainer,
    resolvePopupContainer as _resolvePopupContainer,
    hasComponentConfig as _hasComponentConfig,
    useComponentConfig as _useComponentConfig,
    type EmptyStateDefaults as _EmptyStateDefaults,
    type PaginationDefaults as _PaginationDefaults,
    type ComponentPropDefaults as _ComponentPropDefaults,
    type ControlVariant as _ControlVariant,
    type GetPopupContainer as _GetPopupContainer,
    type ThemeConfigOverride as _ThemeConfigOverride,
    type CustomValueTypeRenderContext as _CustomValueTypeRenderContext,
    type CustomValueTypeRenderer as _CustomValueTypeRenderer,
    type ConfigProviderSize as _ConfigProviderSize,
    type ComponentConfig as _ComponentConfig,
    type ResolvedComponentConfig as _ResolvedComponentConfig,
  } from './component-config.js';

  export type EmptyStateDefaults = _EmptyStateDefaults;
  export type PaginationDefaults = _PaginationDefaults;
  export type ComponentPropDefaults = _ComponentPropDefaults;
  export type ControlVariant = _ControlVariant;
  export type GetPopupContainer = _GetPopupContainer;
  export type ThemeConfigOverride = _ThemeConfigOverride;
  export type CustomValueTypeRenderContext = _CustomValueTypeRenderContext;
  export type CustomValueTypeRenderer = _CustomValueTypeRenderer;
  export type ConfigProviderSize = _ConfigProviderSize;
  export type ComponentConfig = _ComponentConfig;
  export type ResolvedComponentConfig = _ResolvedComponentConfig;

  export const CONFIG_CONTEXT_KEY = _CONFIG_CONTEXT_KEY;
  export const DEFAULT_PAGE_SIZE_OPTIONS = _DEFAULT_PAGE_SIZE_OPTIONS;
  export const DEFAULT_COMPONENT_DEFAULTS = _DEFAULT_COMPONENT_DEFAULTS;
  export const DEFAULT_EMPTY_STATE = _DEFAULT_EMPTY_STATE;
  export const DEFAULT_PAGINATION = _DEFAULT_PAGINATION;
  export const DEFAULT_CSS_OVERRIDES = _DEFAULT_CSS_OVERRIDES;
  export const DEFAULT_LOCALE_MESSAGES = _DEFAULT_LOCALE_MESSAGES;
  export const DEFAULT_VALUE_TYPE_MAP = _DEFAULT_VALUE_TYPE_MAP;
  export const DEFAULT_THEME_CONFIG = _DEFAULT_THEME_CONFIG;
  export const DEFAULT_COMPONENT_CONFIG = _DEFAULT_COMPONENT_CONFIG;
  export const resolveControlSize = _resolveControlSize;

  export function defaultGetPopupContainer(node?: HTMLElement): HTMLElement | undefined {
    return _defaultGetPopupContainer(node);
  }

  export function resolvePopupContainer(
    getPopupContainer: GetPopupContainer | undefined,
    node?: HTMLElement,
  ): HTMLElement | undefined {
    return _resolvePopupContainer(getPopupContainer, node);
  }

  /** 当前组件是否位于 ConfigProvider 内。只能在组件初始化时调用。 */
  export function hasComponentConfig(): boolean {
    return _hasComponentConfig();
  }

  export function useComponentConfig(): ResolvedComponentConfig {
    return _useComponentConfig();
  }
</script>

<script lang="ts">
  import { setContext, untrack, type Snippet } from 'svelte';
  import { createI18nScope, getI18nScope, provideI18nScope } from '@svadmin/core/i18n';
  import { isRtlLocale, loadLocalePack } from '@svadmin/core/locales/loader';
  import { cn } from '../utils.js';

  interface Props extends ComponentConfig {
    class?: string;
    children?: Snippet;
  }

  let {
    theme = 'system',
    colorPreset = '',
    themeConfig = DEFAULT_THEME_CONFIG,
    density: densityProp = 'default',
    direction: directionProp = undefined,
    locale: localeProp = undefined,
    componentSize: componentSizeProp = undefined,
    size: sizeProp = undefined,
    zIndex = 1000,
    variant = 'outlined',
    componentDefaults: componentDefaultsProp = undefined,
    componentConfig: componentConfigProp = undefined,
    empty = DEFAULT_EMPTY_STATE,
    renderEmpty = undefined,
    pagination: paginationProp = DEFAULT_PAGINATION,
    tablePagination: tablePaginationProp = undefined,
    effectGlobalNotice = true,
    focusLock = true,
    getPopupContainer = defaultGetPopupContainer,
    cssOverrides = DEFAULT_CSS_OVERRIDES,
    autoInsertSpaceInButton = false,
    localeMessages = DEFAULT_LOCALE_MESSAGES,
    valueTypeMap = DEFAULT_VALUE_TYPE_MAP,
    class: className = '',
    children,
  }: Props = $props();

  const parentI18nScope = getI18nScope();
  const locale = $derived(localeProp ?? parentI18nScope?.locale ?? 'en');
  const initialLocaleProp = untrack(() => localeProp);
  const scopedI18n = initialLocaleProp !== undefined
    ? provideI18nScope(createI18nScope({ locale: initialLocaleProp }))
    : undefined;

  const algorithms = $derived(
    Array.isArray(themeConfig.algorithm)
      ? themeConfig.algorithm
      : themeConfig.algorithm
        ? [themeConfig.algorithm]
        : [],
  );

  const resolvedScheme = $derived(
    theme === 'dark' || algorithms.includes('dark')
      ? 'dark'
      : theme === 'light'
        ? 'light'
        : undefined,
  );

  const density = $derived(
    densityProp !== 'default'
      ? densityProp
      : algorithms.includes('compact')
        ? 'compact'
        : 'default',
  );

  const direction = $derived<'ltr' | 'rtl'>(
    directionProp ?? (isRtlLocale(locale) ? 'rtl' : 'ltr'),
  );

  const effectiveComponentSize = $derived<NonNullable<ComponentConfig['componentSize']>>(
    componentSizeProp ?? (sizeProp ? _mapConfigSizeToComponentSize(sizeProp) : 'md'),
  );

  const effectiveSize = $derived<ConfigProviderSize>(
    sizeProp ?? _mapComponentSizeToConfigSize(effectiveComponentSize),
  );

  const effectiveComponentDefaults = $derived(
    componentDefaultsProp ?? componentConfigProp ?? DEFAULT_COMPONENT_DEFAULTS,
  );

  const effectiveTablePagination = $derived<PaginationDefaults | false>(
    tablePaginationProp !== undefined ? tablePaginationProp : paginationProp,
  );

  const effectivePagination = $derived<PaginationDefaults>(
    typeof tablePaginationProp === 'object' && tablePaginationProp !== null ? tablePaginationProp : paginationProp,
  );

  const inlineCssOverrides = $derived.by(() => {
    const vars: Record<string, string> = {};
    if (zIndex !== 1000 && Number.isFinite(zIndex)) {
      vars['--svadmin-z-index-base'] = String(zIndex);
    }
    if (themeConfig.token) {
      for (const [key, val] of Object.entries(themeConfig.token)) {
        const cssKey = key.startsWith('--') ? key : `--${key}`;
        if (val) vars[cssKey] = val;
      }
    }
    if (themeConfig.components) {
      for (const [comp, tokens] of Object.entries(themeConfig.components)) {
        const compSlug = comp.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
        for (const [tKey, tVal] of Object.entries(tokens)) {
          const cssKey = tKey.startsWith('--') ? tKey : `--svadmin-${compSlug}-${tKey}`;
          if (tVal) vars[cssKey] = tVal;
        }
      }
    }
    for (const [key, val] of Object.entries(cssOverrides)) {
      if (key.startsWith('--')) vars[key] = val;
    }
    const entries = Object.entries(vars);
    return entries.length > 0 ? entries.map(([key, val]) => `${key}:${val}`).join(';') : undefined;
  });

  $effect(() => {
    scopedI18n?.updateOwner({ locale });
    void loadLocalePack(locale).catch(() => undefined);
  });

  // 保存读取器而不是初始化快照。子组件在渲染或 $derived 中读取字段时，会跟踪对应 prop。
  setContext(CONFIG_CONTEXT_KEY, {
    get theme() { return theme; },
    get colorPreset() { return colorPreset; },
    get themeConfig() { return themeConfig; },
    get density() { return density; },
    get direction() { return direction; },
    get locale() { return locale; },
    get componentSize() { return effectiveComponentSize; },
    get size() { return effectiveSize; },
    get zIndex() { return zIndex; },
    get variant() { return variant; },
    get componentDefaults() { return effectiveComponentDefaults; },
    get componentConfig() { return effectiveComponentDefaults; },
    get empty() { return empty; },
    get renderEmpty() { return renderEmpty; },
    get pagination() { return effectivePagination; },
    get tablePagination() { return effectiveTablePagination; },
    get effectGlobalNotice() { return effectGlobalNotice; },
    get focusLock() { return focusLock; },
    get getPopupContainer() { return getPopupContainer; },
    get cssOverrides() { return cssOverrides; },
    get autoInsertSpaceInButton() { return autoInsertSpaceInButton; },
    get localeMessages() { return localeMessages; },
    get valueTypeMap() { return valueTypeMap; },
  } satisfies ResolvedComponentConfig);
</script>

<div
  class={cn('svadmin-config-provider svadmin-theme', className)}
  data-color-scheme={resolvedScheme}
  data-theme={colorPreset || undefined}
  data-theme-mode={resolvedScheme}
  data-svadmin-density={density}
  data-component-size={effectiveComponentSize}
  data-size={effectiveSize}
  data-control-variant={variant}
  data-effect-global-notice={effectGlobalNotice ? undefined : 'false'}
  data-focus-lock={focusLock ? undefined : 'false'}
  data-auto-insert-space={autoInsertSpaceInButton ? 'true' : undefined}
  style={inlineCssOverrides}
  dir={direction}
  lang={locale}
>
  {@render children?.()}
</div>

<style>
  .svadmin-config-provider { display: contents; }
</style>
