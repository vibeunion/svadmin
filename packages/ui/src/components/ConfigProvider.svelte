<script module lang="ts">
  import {
    CONFIG_CONTEXT_KEY as _CONFIG_CONTEXT_KEY,
    DEFAULT_PAGE_SIZE_OPTIONS as _DEFAULT_PAGE_SIZE_OPTIONS,
    DEFAULT_COMPONENT_DEFAULTS as _DEFAULT_COMPONENT_DEFAULTS,
    DEFAULT_EMPTY_STATE as _DEFAULT_EMPTY_STATE,
    DEFAULT_PAGINATION as _DEFAULT_PAGINATION,
    DEFAULT_CSS_OVERRIDES as _DEFAULT_CSS_OVERRIDES,
    DEFAULT_LOCALE_MESSAGES as _DEFAULT_LOCALE_MESSAGES,
    DEFAULT_COMPONENT_CONFIG as _DEFAULT_COMPONENT_CONFIG,
    defaultGetPopupContainer as _defaultGetPopupContainer,
    resolvePopupContainer as _resolvePopupContainer,
    hasComponentConfig as _hasComponentConfig,
    useComponentConfig as _useComponentConfig,
    type EmptyStateDefaults as _EmptyStateDefaults,
    type PaginationDefaults as _PaginationDefaults,
    type ComponentPropDefaults as _ComponentPropDefaults,
    type ControlVariant as _ControlVariant,
    type GetPopupContainer as _GetPopupContainer,
    type ComponentConfig as _ComponentConfig,
  } from './component-config.js';

  export type EmptyStateDefaults = _EmptyStateDefaults;
  export type PaginationDefaults = _PaginationDefaults;
  export type ComponentPropDefaults = _ComponentPropDefaults;
  export type ControlVariant = _ControlVariant;
  export type GetPopupContainer = _GetPopupContainer;
  export type ComponentConfig = _ComponentConfig;

  export const CONFIG_CONTEXT_KEY = _CONFIG_CONTEXT_KEY;
  export const DEFAULT_PAGE_SIZE_OPTIONS = _DEFAULT_PAGE_SIZE_OPTIONS;
  export const DEFAULT_COMPONENT_DEFAULTS = _DEFAULT_COMPONENT_DEFAULTS;
  export const DEFAULT_EMPTY_STATE = _DEFAULT_EMPTY_STATE;
  export const DEFAULT_PAGINATION = _DEFAULT_PAGINATION;
  export const DEFAULT_CSS_OVERRIDES = _DEFAULT_CSS_OVERRIDES;
  export const DEFAULT_LOCALE_MESSAGES = _DEFAULT_LOCALE_MESSAGES;
  export const DEFAULT_COMPONENT_CONFIG = _DEFAULT_COMPONENT_CONFIG;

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

  export function useComponentConfig(): Required<ComponentConfig> {
    return _useComponentConfig();
  }
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import { setContext } from 'svelte';
  import { loadLocalePack } from '@svadmin/core/locales/loader';
  import { cn } from '../utils.js';

  interface Props extends ComponentConfig {
    class?: string;
    children?: Snippet;
  }

  let {
    theme = 'system',
    density = 'default',
    direction = 'ltr',
    locale = 'en',
    componentSize = 'md',
    variant = 'outlined',
    componentDefaults = DEFAULT_COMPONENT_DEFAULTS,
    empty = DEFAULT_EMPTY_STATE,
    pagination = DEFAULT_PAGINATION,
    getPopupContainer = defaultGetPopupContainer,
    cssOverrides = DEFAULT_CSS_OVERRIDES,
    autoInsertSpaceInButton = false,
    localeMessages = DEFAULT_LOCALE_MESSAGES,
    class: className = '',
    children,
  }: Props = $props();

  const inlineCssOverrides = $derived.by(() => {
    const entries = Object.entries(cssOverrides).filter(([key]) => key.startsWith('--'));
    return entries.length > 0 ? entries.map(([key, val]) => `${key}:${val}`).join(';') : undefined;
  });

  $effect(() => {
    void loadLocalePack(locale);
  });

  // 保存读取器而不是初始化快照。子组件在渲染或 $derived 中读取字段时，会跟踪对应 prop。
  setContext(CONFIG_CONTEXT_KEY, {
    get theme() { return theme; },
    get density() { return density; },
    get direction() { return direction; },
    get locale() { return locale; },
    get componentSize() { return componentSize; },
    get variant() { return variant; },
    get componentDefaults() { return componentDefaults; },
    get empty() { return empty; },
    get pagination() { return pagination; },
    get getPopupContainer() { return getPopupContainer; },
    get cssOverrides() { return cssOverrides; },
    get autoInsertSpaceInButton() { return autoInsertSpaceInButton; },
    get localeMessages() { return localeMessages; },
  } satisfies Required<ComponentConfig>);
</script>

<div
  class={cn('svadmin-config-provider', className)}
  data-theme={theme}
  data-svadmin-density={density}
  data-component-size={componentSize}
  data-control-variant={variant}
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
