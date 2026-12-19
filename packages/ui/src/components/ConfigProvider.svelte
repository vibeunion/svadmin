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
    DEFAULT_SEMANTIC_CLASS_NAMES as _DEFAULT_SEMANTIC_CLASS_NAMES,
    DEFAULT_SEMANTIC_STYLES as _DEFAULT_SEMANTIC_STYLES,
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
  export const DEFAULT_SEMANTIC_CLASS_NAMES = _DEFAULT_SEMANTIC_CLASS_NAMES;
  export const DEFAULT_SEMANTIC_STYLES = _DEFAULT_SEMANTIC_STYLES;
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
  import { deriveColorPreset, deriveSemanticColorScale } from '@svadmin/core';
  import { createI18nScope, getI18nScope, provideI18nScope, useTranslation } from '@svadmin/core/i18n';
  import { isRtlLocale, loadLocalePack } from '@svadmin/core/locales/loader';
  import { normalizeComponentTokenVar } from '../theme-token-constants.js';
  import { mergeSemanticClassNamesConfig, mergeSemanticStylesConfig } from '../semantic-anatomy.js';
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
    motion: motionProp = undefined,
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
    semanticClassNames: semanticClassNamesProp = undefined,
    semanticStyles: semanticStylesProp = undefined,
    scopedContainer: scopedContainerProp = undefined,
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

  let systemPrefersDark = $state(
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false,
  );

  $effect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    systemPrefersDark = mq.matches;
    const onChange = (event: MediaQueryListEvent) => {
      systemPrefersDark = event.matches;
    };
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
    mq.addListener?.(onChange);
    return () => mq.removeListener?.(onChange);
  });

  const resolvedScheme = $derived<'light' | 'dark'>(
    theme === 'dark' || algorithms.includes('dark')
      ? 'dark'
      : theme === 'light'
        ? 'light'
        : systemPrefersDark
          ? 'dark'
          : 'light',
  );

  const motion = $derived(motionProp ?? (hasParentConfig ? parentConfig.motion : true));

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
  const variant = $derived(variantProp ?? (hasParentConfig ? parentConfig.variant : undefined));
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
  const semanticClassNames = $derived(
    semanticClassNamesProp
      ? (hasParentConfig ? mergeSemanticClassNamesConfig(parentConfig.semanticClassNames, semanticClassNamesProp) : semanticClassNamesProp)
      : (hasParentConfig ? parentConfig.semanticClassNames : DEFAULT_SEMANTIC_CLASS_NAMES),
  );
  const semanticStyles = $derived(
    semanticStylesProp
      ? (hasParentConfig ? mergeSemanticStylesConfig(parentConfig.semanticStyles, semanticStylesProp) : semanticStylesProp)
      : (hasParentConfig ? parentConfig.semanticStyles : DEFAULT_SEMANTIC_STYLES),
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
    colorPrimary: ['--primary', '--svadmin-color-primary', '--primary-6'],
    colorPrimaryHover: ['--primary-5'],
    colorPrimaryActive: ['--primary-7'],
    colorPrimaryBg: ['--primary-1', '--accent'],
    colorPrimaryBgHover: ['--primary-2'],
    colorPrimaryBorder: ['--primary-3'],
    colorSuccess: ['--success', '--success-6'],
    colorSuccessBg: ['--success-1'],
    colorSuccessBorder: ['--success-3'],
    colorWarning: ['--warning', '--warning-6'],
    colorWarningBg: ['--warning-1'],
    colorWarningBorder: ['--warning-3'],
    colorError: ['--destructive', '--danger-6'],
    colorErrorBg: ['--danger-1'],
    colorErrorBorder: ['--danger-3'],
    colorInfo: ['--info', '--info-6'],
    colorInfoBg: ['--info-1'],
    colorInfoBorder: ['--info-3'],
    colorLink: ['--link-6'],
    colorLinkHover: ['--link-5'],
    colorLinkActive: ['--link-7'],
    colorBorder: ['--border', '--color-border-2'],
    colorBorderSecondary: ['--color-border-1'],
    colorSplit: ['--border'],
    colorBgLayout: ['--background'],
    colorBgContainer: ['--card', '--color-bg-1'],
    colorBgElevated: ['--popover', '--color-bg-2', '--color-bg-popup'],
    colorBgSpotlight: ['--color-tooltip-bg'],
    colorBgMask: ['--svadmin-mask', '--color-mask-bg'],
    colorText: ['--foreground', '--color-text-1'],
    colorTextSecondary: ['--muted-foreground', '--color-text-2'],
    colorTextTertiary: ['--svadmin-text-3', '--color-text-3'],
    colorTextQuaternary: ['--svadmin-text-4', '--color-text-4'],
    colorTextPlaceholder: ['--svadmin-text-3'],
    colorTextDisabled: ['--svadmin-text-4'],
    colorFill: ['--svadmin-fill-3', '--color-fill-3'],
    colorFillSecondary: ['--svadmin-fill-2', '--color-fill-2', '--muted', '--secondary'],
    colorFillTertiary: ['--svadmin-fill-1', '--color-fill-1'],
    colorFillQuaternary: ['--svadmin-fill-1'],
    borderRadius: ['--radius'],
    borderRadiusXS: ['--border-radius-small'],
    borderRadiusSM: ['--radius-sm'],
    borderRadiusMD: ['--radius-md'],
    borderRadiusLG: ['--radius-lg'],
    borderRadiusXL: ['--radius-xl'],
    fontSize: ['--svadmin-text-body', '--font-size-body-3'],
    fontSizeSM: ['--svadmin-text-caption', '--font-size-body-1'],
    fontSizeLG: ['--svadmin-text-section', '--font-size-title-1'],
    fontSizeXL: ['--svadmin-text-title', '--font-size-title-2'],
    fontSizeHeading1: ['--svadmin-text-display-1', '--font-size-display-1'],
    fontSizeHeading2: ['--svadmin-text-heading-2'],
    fontSizeHeading3: ['--svadmin-text-title-3', '--font-size-title-3'],
    lineHeight: ['--svadmin-leading-body'],
    controlHeight: ['--svadmin-control-h'],
    controlHeightXS: ['--svadmin-control-h-mini'],
    controlHeightSM: ['--svadmin-control-h-sm'],
    controlHeightLG: ['--svadmin-control-h-lg'],
    paddingXXS: ['--svadmin-space-1'],
    paddingXS: ['--svadmin-space-2'],
    paddingSM: ['--svadmin-space-3'],
    padding: ['--svadmin-space-4'],
    paddingMD: ['--svadmin-space-4'],
    paddingLG: ['--svadmin-space-5'],
    paddingXL: ['--svadmin-space-6'],
    motionDurationFast: ['--svadmin-motion-fast', '--svadmin-duration-1'],
    motionDurationMid: ['--svadmin-motion-standard', '--svadmin-duration-2'],
    motionDurationSlow: ['--svadmin-motion-slow', '--svadmin-duration-3'],
    motionEaseOut: ['--svadmin-motion-easing', '--svadmin-easing-standard'],
    boxShadow: ['--svadmin-shadow-surface', '--shadow-1'],
    boxShadowSecondary: ['--svadmin-shadow-overlay', '--shadow-3'],
    boxShadowTertiary: ['--svadmin-shadow-popup', '--shadow-2'],
  };

  const PX_TOKEN_PREFIXES = ['borderRadius', 'fontSize', 'controlHeight', 'padding'] as const;

  const scopedContainer = $derived(scopedContainerProp ?? false);
  const hasExplicitSchemeOverride = $derived(
    themeProp === 'dark' || themeProp === 'light' || algorithms.includes('dark'),
  );

  const DARK_NEUTRAL_SCOPE_VARS: Readonly<Record<string, string>> = {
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
  };

  const LIGHT_NEUTRAL_SCOPE_VARS: Readonly<Record<string, string>> = {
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
  };

  const inlineCssOverrides = $derived.by(() => {
    const vars: Record<string, string> = {};
    if (hasExplicitSchemeOverride) {
      vars['color-scheme'] = resolvedScheme;
      Object.assign(
        vars,
        resolvedScheme === 'dark' ? DARK_NEUTRAL_SCOPE_VARS : LIGHT_NEUTRAL_SCOPE_VARS,
      );
    } else if (scopedContainer) {
      vars['color-scheme'] = resolvedScheme;
    }
    if (Number.isFinite(zIndex) && (zIndex !== 1000 || zIndexProp !== undefined)) {
      vars['--svadmin-z-index-base'] = String(zIndex);
      vars['--svadmin-z-index-popup'] = String(zIndex + 50);
    }
    if (algorithms.includes('compact')) {
      vars['--svadmin-control-h-mini'] = '1.375rem';
      vars['--svadmin-control-h-sm'] = '1.5rem';
      vars['--svadmin-control-h'] = '1.75rem';
      vars['--svadmin-control-h-lg'] = '2rem';
      vars['--svadmin-row-h'] = '2rem';
      vars['--svadmin-table-head-h'] = '2.125rem';
      vars['--svadmin-space-3'] = '0.5rem';
      vars['--svadmin-space-4'] = '0.75rem';
      vars['--svadmin-space-5'] = '1rem';
      vars['--svadmin-text-body'] = '0.8125rem';
    }
    const primaryToken = themeConfig.token?.['colorPrimary']?.trim();
    if (primaryToken && !colorPreset && /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(primaryToken)) {
      const derived = deriveColorPreset({ name: 'custom', color: primaryToken });
      const scaleBundle = resolvedScheme === 'dark' ? derived.dark : derived.light;
      for (let step = 1; step <= 10; step += 1) {
        const key = `--primary-${step}`;
        const val = scaleBundle[key];
        if (val) {
          vars[key] = val;
          vars[`--color-primary-${step}`] = val;
        }
      }
      for (let step = 1; step <= 4; step += 1) {
        const key = `--primary-light-${step}`;
        const val = scaleBundle[key];
        if (val) {
          vars[key] = val;
          vars[`--color-primary-light-${step}`] = val;
        }
      }
      if (scaleBundle['--accent']) vars['--accent'] = scaleBundle['--accent'];
      if (scaleBundle['--accent-foreground']) vars['--accent-foreground'] = scaleBundle['--accent-foreground'];
    }
    const semanticTokenSpecs: ReadonlyArray<readonly [string, 'success' | 'warning' | 'danger' | 'info']> = [
      ['colorSuccess', 'success'],
      ['colorWarning', 'warning'],
      ['colorError', 'danger'],
      ['colorInfo', 'info'],
    ];
    for (const [tokenKey, prefix] of semanticTokenSpecs) {
      const hex = themeConfig.token?.[tokenKey]?.trim();
      if (hex && /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex)) {
        Object.assign(vars, deriveSemanticColorScale(hex, prefix, resolvedScheme));
      }
    }
    if (themeConfig.token) {
      for (const [key, val] of Object.entries(themeConfig.token)) {
        if (!val) continue;
        const cssKey = key.startsWith('--') ? key : `--${key}`;
        vars[cssKey] = val;
        const aliases = TOKEN_VAR_ALIASES[key];
        if (aliases) {
          const needsPx = PX_TOKEN_PREFIXES.some((prefix) => key.startsWith(prefix));
          const normalizedVal = needsPx && /^\d+(?:\.\d+)?$/.test(String(val)) ? `${val}px` : val;
          for (const alias of aliases) vars[alias] = normalizedVal;
        }
      }
    }
    if (themeConfig.components) {
      for (const [comp, tokens] of Object.entries(themeConfig.components)) {
        for (const [tKey, tVal] of Object.entries(tokens)) {
          if (!tVal) continue;
          const normalizedKey = normalizeComponentTokenVar(comp, tKey);
          vars[normalizedKey] = tVal;
          if (!tKey.startsWith('--')) {
            const compSlug = comp.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
            const legacyKey = `--svadmin-${compSlug}-${tKey}`;
            if (legacyKey !== normalizedKey) vars[legacyKey] = tVal;
          }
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
    get motion() { return motion; },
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
    get semanticClassNames() { return semanticClassNames; },
    get semanticStyles() { return semanticStyles; },
    get scopedContainer() { return scopedContainer; },
    get resolvedScheme() { return resolvedScheme; },
    get inlineCssOverrides() { return inlineCssOverrides; },
  } satisfies ResolvedComponentConfig);
</script>

<div
  class={cn(
    'svadmin-config-provider svadmin-theme',
    hasExplicitSchemeOverride && resolvedScheme === 'dark' && 'dark',
    className,
  )}
  data-color-scheme={resolvedScheme}
  data-theme={colorPreset || undefined}
  data-theme-mode={resolvedScheme}
  data-scoped-container={scopedContainer ? 'true' : undefined}
  data-svadmin-density={density}
  data-motion={motion === false ? 'reduced' : undefined}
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
  .svadmin-config-provider[data-scoped-container='true'] {
    display: block;
    background-color: var(--background);
    color: var(--foreground);
    color-scheme: light dark;
  }
</style>
