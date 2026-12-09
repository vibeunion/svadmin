export type IcuParamValue = string | number | boolean | Date | readonly string[];
export type I18nParamValue = IcuParamValue;
export type I18nParams = Record<string, IcuParamValue>;

/**
 * I18nProvider — pluggable translation boundary.
 * When set, all t/getLocale/getAvailableLocales delegates to it first,
 * falling back to the built-in locale tables. This lets apps integrate
 * existing i18n systems (svelte-i18n, paraglide, etc.) without rewriting callsites.
 */
export interface I18nProvider {
  translate(key: string, params?: I18nParams): string;
  getLocale: () => string;
  setLocale: (locale: string) => void | Promise<void>;
  getAvailableLocales?: () => string[];
}

export interface SwitchLocaleOptions {
  /** Optional callback invoked if dynamic locale pack loading fails. */
  onLoadError?: (error: unknown, locale: string) => void;
}

/** Owner-controlled values for one component-tree i18n scope. */
export interface I18nScopeOptions {
  locale?: string;
  provider?: I18nProvider;
  onLocaleChange?: (locale: string) => void;
  /** Optional error callback when lazy locale pack loading fails within this scope. */
  onLoadError?: (error: unknown, locale: string) => void;
  /** Request-scoped translation overrides isolated to this scope. */
  translations?: Record<string, Record<string, string>>;
}

/**
 * Tree-local i18n state. `updateOwner` synchronizes props without emitting a
 * change event, while `setLocale` represents a change requested inside the tree.
 */
export interface I18nScope {
  readonly locale: string;
  readonly provider: I18nProvider | undefined;
  translate: (key: string, params?: I18nParams) => string;
  setLocale: (locale: string, options?: SwitchLocaleOptions) => Promise<void>;
  switchLocaleAsync?: (locale: string, options?: SwitchLocaleOptions) => Promise<void>;
  setProvider: (provider: I18nProvider | undefined) => void;
  getAvailableLocales: () => string[];
  updateOwner: (options: I18nScopeOptions) => void;
  addTranslations?: (locale: string, translations: Record<string, string>) => void;
}
