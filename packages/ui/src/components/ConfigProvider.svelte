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
    resolveSizeToken as _resolveSizeToken,
    mapConfigSizeToComponentSize as _mapConfigSizeToComponentSize,
    mapComponentSizeToConfigSize as _mapComponentSizeToConfigSize,
    defaultGetPopupContainer as _defaultGetPopupContainer,
    resolvePopupContainer as _resolvePopupContainer,
    isRtlDirection as _isRtlDirection,
    hasComponentConfig as _hasComponentConfig,
    useComponentConfig as _useComponentConfig,
    useRenderEmpty as _useRenderEmpty,
    useEffectGlobalNotice as _useEffectGlobalNotice,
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
  export const resolveSizeToken = _resolveSizeToken;
  export const isRtlDirection = _isRtlDirection;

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

  export function useRenderEmpty(): Snippet | undefined {
    return _useRenderEmpty();
  }

  export function useEffectGlobalNotice(): boolean {
    return _useEffectGlobalNotice();
  }
</script>

<script lang="ts">
  import { setContext, untrack, type Snippet } from 'svelte';
  import { deriveColorPreset } from '@svadmin/core';
  import { createI18nScope, getI18nScope, provideI18nScope, useTranslation } from '@svadmin/core/i18n';
  import { isRtlLocale, loadLocalePack } from '@svadmin/core/locales/loader';
  import { cn } from '../utils.js';

  interface Props extends ComponentConfig {
    class?: string;
    children?: Snippet;
  }

  let {
    theme: themeProp = undefined,
    colorPreset: colorPresetProp = undefined,
    themeConfig: themeConfigProp = undefined,
    density: densityProp = undefined,
    direction: directionProp = undefined,
    locale: localeProp = undefined,
    componentSize: componentSizeProp = undefined,
    size: sizeProp = undefined,
    componentDisabled: componentDisabledProp = undefined,
    disabled: disabledProp = undefined,
    zIndex: zIndexProp = undefined,
    variant: variantProp = undefined,
    componentDefaults: componentDefaultsProp = undefined,
    componentConfig: componentConfigProp = undefined,
    empty: emptyProp = undefined,
    renderEmpty: renderEmptyProp = undefined,
    pagination: paginationProp = undefined,
    tablePagination: tablePaginationProp = undefined,
    effectGlobalNotice: effectGlobalNoticeProp = undefined,
    focusLock: focusLockProp = undefined,
    getPopupContainer: getPopupContainerProp = undefined,
    cssOverrides: cssOverridesProp = undefined,
    autoInsertSpaceInButton: autoInsertSpaceInButtonProp = undefined,
    localeMessages: localeMessagesProp = undefined,
    valueTypeMap: valueTypeMapProp = undefined,
    class: className = '',
    children,
  }: Props = $props();

  const hasParentConfig = hasComponentConfig();
  const parentConfig = useComponentConfig();
  const parentI18nScope = getI18nScope();
  const fallbackI18n = !parentI18nScope ? useTranslation() : undefined;

  const theme = $derived(themeProp ?? (hasParentConfig ? parentConfig.theme : 'system'));
  const colorPreset = $derived(colorPresetProp ?? (hasParentConfig ? parentConfig.colorPreset : ''));
  const themeConfig = $derived.by<ThemeConfigOverride>(() => {
    if (!hasParentConfig) return themeConfigProp ?? DEFAULT_THEME_CONFIG;
    if (!themeConfigProp) return parentConfig.themeConfig;
    return {
      ...parentConfig.themeConfig,
      ...themeConfigProp,
      ...(parentConfig.themeConfig.token || themeConfigProp.token
        ? { token: { ...(parentConfig.themeConfig.token ?? {}), ...(themeConfigProp.token ?? {}) } }
        : {}),
      ...(parentConfig.themeConfig.components || themeConfigProp.components
        ? { components: { ...(parentConfig.themeConfig.components ?? {}), ...(themeConfigProp.components ?? {}) } }
        : {}),
    };
  });
  const locale = $derived(localeProp ?? (hasParentConfig ? parentConfig.locale : (parentI18nScope?.locale ?? fallbackI18n?.locale ?? 'en')));
  const initialLocaleProp = untrack(() => localeProp);
  const initialParentLocale = untrack(() => parentConfig.locale);
  const initialResolvedLocale = initialLocaleProp ?? (hasParentConfig ? initialParentLocale : (parentI18nScope?.locale ?? fallbackI18n?.locale));
  const scopedI18n = provideI18nScope(
    createI18nScope({
      ...(initialResolvedLocale !== undefined ? { locale: initialResolvedLocale } : {}),
      ...(parentI18nScope?.provider !== undefined ? { provider: parentI18nScope.provider } : {}),
      onLocaleChange: (nextLocale) => {
        if (localeProp === undefined) {
          if (parentI18nScope) void parentI18nScope.setLocale(nextLocale);
          else void fallbackI18n?.setLocale(nextLocale);
        }
      },
    }),
  );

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
    densityProp !== undefined
      ? densityProp
      : algorithms.includes('compact')
        ? 'compact'
        : (hasParentConfig ? parentConfig.density : 'default'),
  );

  const direction = $derived<'ltr' | 'rtl'>(
    directionProp ?? (localeProp !== undefined ? (isRtlLocale(locale) ? 'rtl' : 'ltr') : (hasParentConfig ? parentConfig.direction : (isRtlLocale(locale) ? 'rtl' : 'ltr'))),
  );

  const effectiveComponentSize = $derived<NonNullable<ComponentConfig['componentSize']>>(
    componentSizeProp
      ?? (sizeProp ? _mapConfigSizeToComponentSize(sizeProp) : (hasParentConfig ? parentConfig.componentSize : 'md')),
  );

  const effectiveSize = $derived<ConfigProviderSize>(
    sizeProp
      ?? (componentSizeProp ? _mapComponentSizeToConfigSize(componentSizeProp) : (hasParentConfig ? parentConfig.size : _mapComponentSizeToConfigSize(effectiveComponentSize))),
  );
  const effectiveDisabled = $derived(
    componentDisabledProp ?? disabledProp ?? (hasParentConfig ? parentConfig.componentDisabled : false),
  );

  const zIndex = $derived(zIndexProp ?? (hasParentConfig ? parentConfig.zIndex : 1000));
  const variant = $derived(variantProp ?? (hasParentConfig ? parentConfig.variant : 'outlined'));
  const empty = $derived(emptyProp ?? (hasParentConfig ? parentConfig.empty : DEFAULT_EMPTY_STATE));
  const renderEmpty = $derived(renderEmptyProp ?? (hasParentConfig ? parentConfig.renderEmpty : undefined));
  const effectGlobalNotice = $derived(effectGlobalNoticeProp ?? (hasParentConfig ? parentConfig.effectGlobalNotice : true));
  const focusLock = $derived(focusLockProp ?? (hasParentConfig ? parentConfig.focusLock : true));
  const getPopupContainer = $derived(getPopupContainerProp ?? (hasParentConfig ? parentConfig.getPopupContainer : defaultGetPopupContainer));
  const cssOverrides = $derived(
    cssOverridesProp
      ? (hasParentConfig ? { ...parentConfig.cssOverrides, ...cssOverridesProp } : cssOverridesProp)
      : (hasParentConfig ? parentConfig.cssOverrides : DEFAULT_CSS_OVERRIDES),
  );
  const autoInsertSpaceInButton = $derived(autoInsertSpaceInButtonProp ?? (hasParentConfig ? parentConfig.autoInsertSpaceInButton : false));
  const localeMessages = $derived(
    localeMessagesProp
      ? (hasParentConfig ? { ...parentConfig.localeMessages, ...localeMessagesProp } : localeMessagesProp)
      : (hasParentConfig ? parentConfig.localeMessages : DEFAULT_LOCALE_MESSAGES),
  );
  const valueTypeMap = $derived(
    valueTypeMapProp
      ? (hasParentConfig ? { ...parentConfig.valueTypeMap, ...valueTypeMapProp } : valueTypeMapProp)
      : (hasParentConfig ? parentConfig.valueTypeMap : DEFAULT_VALUE_TYPE_MAP),
  );

  const effectiveComponentDefaults = $derived(
    componentDefaultsProp ?? componentConfigProp ?? (hasParentConfig ? parentConfig.componentDefaults : DEFAULT_COMPONENT_DEFAULTS),
  );

  const effectiveTablePagination = $derived<PaginationDefaults | false>(
    tablePaginationProp !== undefined
      ? tablePaginationProp
      : paginationProp !== undefined
        ? paginationProp
        : (hasParentConfig ? parentConfig.tablePagination : DEFAULT_PAGINATION),
  );

  const effectivePagination = $derived<PaginationDefaults>(
    typeof tablePaginationProp === 'object' && tablePaginationProp !== null
      ? tablePaginationProp
      : paginationProp !== undefined
        ? paginationProp
        : (hasParentConfig ? parentConfig.pagination : DEFAULT_PAGINATION),
  );

  const TOKEN_VAR_ALIASES: Record<string, string[]> = {
    colorPrimary: ['--primary', '--svadmin-color-primary'],
    colorSuccess: ['--success'],
    colorWarning: ['--warning'],
    colorError: ['--destructive'],
    colorInfo: ['--info'],
    colorBorder: ['--border'],
    colorBgContainer: ['--card'],
    colorBgElevated: ['--popover'],
    colorText: ['--foreground'],
    borderRadius: ['--radius'],
    borderRadiusSM: ['--radius-sm'],
    borderRadiusLG: ['--radius-lg'],
  };

  const inlineCssOverrides = $derived.by(() => {
    const vars: Record<string, string> = {};
    if (Number.isFinite(zIndex) && (zIndex !== 1000 || zIndexProp !== undefined)) {
      vars['--svadmin-z-index-base'] = String(zIndex);
      vars['--svadmin-z-index-popup'] = String(zIndex + 50);
    }
    const primaryToken = themeConfig.token?.['colorPrimary']?.trim();
    if (primaryToken && !colorPreset && /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(primaryToken)) {
      const derived = deriveColorPreset({ name: 'custom', color: primaryToken });
      const scaleBundle = resolvedScheme === 'dark' ? derived.dark : derived.light;
      for (let step = 1; step <= 10; step += 1) {
        const key = `--primary-${step}`;
        const val = scaleBundle[key];
        if (val) vars[key] = val;
      }
      for (let step = 1; step <= 4; step += 1) {
        const key = `--primary-light-${step}`;
        const val = scaleBundle[key];
        if (val) vars[key] = val;
      }
      if (scaleBundle['--accent']) vars['--accent'] = scaleBundle['--accent'];
      if (scaleBundle['--accent-foreground']) vars['--accent-foreground'] = scaleBundle['--accent-foreground'];
    }
    if (themeConfig.token) {
      for (const [key, val] of Object.entries(themeConfig.token)) {
        if (!val) continue;
        const cssKey = key.startsWith('--') ? key : `--${key}`;
        vars[cssKey] = val;
        const aliases = TOKEN_VAR_ALIASES[key];
        if (aliases) {
          const normalizedVal = key.startsWith('borderRadius') && /^\d+(?:\.\d+)?$/.test(String(val)) ? `${val}px` : val;
          for (const alias of aliases) vars[alias] = normalizedVal;
        }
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
    const currentLocale = locale;
    const currentProvider = parentI18nScope?.provider;
    untrack(() => {
      scopedI18n.updateOwner({
        locale: currentLocale,
        ...(currentProvider !== undefined ? { provider: currentProvider } : {}),
      });
      void loadLocalePack(currentLocale, { scope: scopedI18n }).catch(() => undefined);
    });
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
    get componentDisabled() { return effectiveDisabled; },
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
    get resolvedScheme() { return resolvedScheme; },
    get inlineCssOverrides() { return inlineCssOverrides; },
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
