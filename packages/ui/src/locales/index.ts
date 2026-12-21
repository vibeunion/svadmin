/**
 * `@svadmin/ui/locales` — Plug-and-Play 16-Locale Enterprise Internationalization Registry & RTL Helpers.
 */

import { EAST_ASIA_EU_LOCALE_PACKS } from './packs-east-asia-eu.js';
import { GLOBAL_RTL_SEA_LOCALE_PACKS } from './packs-global-rtl.js';
import {
  SUPPORTED_COMPONENT_LOCALES,
  getRegisteredLocalePack,
  isRtlLocale,
  lookupRegisteredLocaleMessage,
  normalizeLocaleTag,
  registerBuiltinLocaleDictionaries,
  registerComponentLocalePack,
  resolveLocaleDirection,
  type ComponentLocalePack,
  type LocaleDirection,
  type SupportedComponentLocale,
} from './runtime-registry.js';

let initialized = false;

export function ensureBuiltinLocalePacksLoaded(): void {
  if (initialized) return;
  initialized = true;
  registerBuiltinLocaleDictionaries(EAST_ASIA_EU_LOCALE_PACKS);
  registerBuiltinLocaleDictionaries(GLOBAL_RTL_SEA_LOCALE_PACKS);
}

ensureBuiltinLocalePacksLoaded();

export {
  SUPPORTED_COMPONENT_LOCALES,
  isRtlLocale,
  normalizeLocaleTag,
  registerComponentLocalePack,
  resolveLocaleDirection,
  type ComponentLocalePack,
  type LocaleDirection,
  type SupportedComponentLocale,
};

export function getBuiltinLocalePack(locale: string): ComponentLocalePack | undefined {
  ensureBuiltinLocalePacksLoaded();
  return getRegisteredLocalePack(locale);
}

export function lookupBuiltinLocaleMessage(locale: string, key: string): string | undefined {
  ensureBuiltinLocalePacksLoaded();
  return lookupRegisteredLocaleMessage(locale, key);
}
