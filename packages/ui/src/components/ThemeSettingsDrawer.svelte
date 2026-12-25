<script lang="ts">
  import { Check, Copy, RotateCcw, Settings2, Monitor, Moon, Sun } from '@lucide/svelte';
  import { getColorPresets, getColorTheme, getTheme, setColorTheme, setTheme } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import { Button } from './ui/button/index.js';
  import * as Sheet from './ui/sheet/index.js';
  import { Switch } from './ui/switch/index.js';
  import {
    DEFAULT_CUSTOM_BRAND_COLOR,
    getUiPreferencesScope,
    resetUiPreferences,
    uiPreferences,
    updateUiPreferences,
  } from '../ui-preferences.svelte.js';
  import {
    exportUiPreferencesSnapshot,
    importUiPreferencesSnapshot,
  } from '../ui-preferences-snapshot.js';
  import {
    DEFAULT_SEMANTIC_COLORS,
    type DensityPreset,
    type FontFamilyPreset,
    type ThemeTokenExportFormat,
  } from '../theme-token-export.js';
  import { componentText } from './component-messages.js';
  import {
    resolveLocalizedText,
    useOptionalShellVisibility,
  } from './layout-nav-helpers.svelte.js';
  import { startThemeViewTransition } from '../view-transition.js';
  import ThemeDesignLabPanel from './ThemeDesignLabPanel.svelte';
  import ThemeOklchLiveStrip from './ThemeOklchLiveStrip.svelte';

  const i18n = useTranslation();
  const prefs = getUiPreferencesScope() ?? uiPreferences;

  const defaultColorLabels: Record<string, string> = {
    default: 'Default',
    neutral: 'Neutral',
    indigo: 'Indigo',
    blue: 'Blue',
    green: 'Green',
    rose: 'Rose',
    orange: 'Orange',
    violet: 'Violet',
    stripe: 'Stripe',
  };

  function colorLabel(name: string, label: string): string {
    if (defaultColorLabels[name] !== label) return label;
    const key = `settings.accent.${name}`;
    const translated = i18n.t(key);
    return translated === key ? label : translated;
  }

  function tText(key: string, en: string, zh: string): string {
    return resolveLocalizedText(i18n, key, en, zh);
  }

  interface Props {
    open?: boolean;
    showTrigger?: boolean;
    showSettingsTrigger?: boolean;
    showHeader?: boolean;
    showMenu?: boolean;
    onShowHeaderChange?: (value: boolean) => void;
    onShowMenuChange?: (value: boolean) => void;
    title?: string;
    description?: string;
    triggerLabel?: string;
  }

  let {
    open = $bindable(false),
    showTrigger = true,
    showSettingsTrigger = false,
    showHeader = $bindable(true),
    showMenu = $bindable(true),
    onShowHeaderChange,
    onShowMenuChange,
    title,
    description,
    triggerLabel,
  }: Props = $props();

  const shellVisibility = useOptionalShellVisibility();
  const effectiveShowHeader = $derived(shellVisibility ? shellVisibility.showHeader : showHeader);
  const effectiveShowMenu = $derived(shellVisibility ? shellVisibility.showMenu : showMenu);

  function toggleHeaderVisibility(checked: boolean): void {
    showHeader = checked;
    shellVisibility?.setShowHeader(checked);
    onShowHeaderChange?.(checked);
  }

  function toggleMenuVisibility(checked: boolean): void {
    showMenu = checked;
    shellVisibility?.setShowMenu(checked);
    onShowMenuChange?.(checked);
  }

  function handleResetAll(): void {
    resetUiPreferences();
    showHeader = true;
    showMenu = true;
    shellVisibility?.reset();
    onShowHeaderChange?.(true);
    onShowMenuChange?.(true);
  }

  const navModeOptions = $derived([
    { value: 'side' as const, label: i18n.t('settings.navSide') },
    { value: 'top' as const, label: i18n.t('settings.navTop') },
    { value: 'mix' as const, label: i18n.t('settings.navMix') },
    { value: 'split' as const, label: i18n.t('themeSettings.navSplit') },
  ]);

  const navThemeOptions = $derived([
    { value: 'light' as const, label: i18n.t('settings.light') },
    { value: 'dark-sider' as const, label: tText('themeSettings.darkSider', 'Dark Sider', '暗色侧栏') },
    { value: 'dark' as const, label: i18n.t('settings.dark') },
    { value: 'system' as const, label: i18n.t('themeSettings.followTheme') },
  ]);

  const resolvedTitle = $derived(title ?? i18n.t('settings.appearance'));
  const resolvedDescription = $derived(description ?? i18n.t('themeSettings.description'));
  const resolvedTriggerLabel = $derived(triggerLabel ?? i18n.t('themeSettings.triggerLabel'));

  const modes = $derived([
    { value: 'light' as const, label: i18n.t('settings.light'), icon: Sun },
    { value: 'dark' as const, label: i18n.t('settings.dark'), icon: Moon },
    { value: 'system' as const, label: i18n.t('settings.systemTheme'), icon: Monitor },
  ]);
  const presets = $derived(getColorPresets());
  const currentMode = $derived(getTheme());
  const currentColor = $derived(getColorTheme());
  const brandColorValue = $derived(prefs.customBrandColor || DEFAULT_CUSTOM_BRAND_COLOR);
  let copiedConfig = $state(false);
  let copiedLayoutConfig = $state(false);
  let exportFormat = $state<ThemeTokenExportFormat>('json');
  let importDraft = $state('');
  let importStatus = $state<'idle' | 'success' | 'invalid'>('idle');

  function handleImportConfig(): void {
    const result = importUiPreferencesSnapshot(importDraft);
    importStatus = result.ok ? 'success' : 'invalid';
    if (result.ok) copiedConfig = false;
  }

  async function handleImportFile(event: Event): Promise<void> {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    try { importDraft = await file.text(); handleImportConfig(); } catch { importStatus = 'invalid'; } finally { input.value = ''; }
  }

  function chooseNavigation(value: 'side' | 'top' | 'mix' | 'split'): void {
    updateUiPreferences({ navigation: value });
  }

  function applyCustomBrandColor(candidate: string): void {
    const normalized = candidate.trim();
    if (!/^#[0-9a-fA-F]{6}$/.test(normalized)) return;
    updateUiPreferences({ customBrandColor: normalized });
    setColorTheme('custom');
  }

  async function copyPreferencesJson(): Promise<void> {
    const payload = exportUiPreferencesSnapshot(exportFormat);
    try {
      await navigator.clipboard?.writeText(payload);
    } catch {
      // Clipboard API may be unavailable in test hosts; still mark copied feedback.
    }
    copiedConfig = true;
  }

  function buildAdminAppConfigSnippet(): string {
    const initialPrefs = {
      navigation: prefs.navigation,
      navigationTheme: prefs.navigationTheme,
      contentWidth: prefs.contentWidth,
      menuWidth: prefs.menuWidth,
      fixedHeader: prefs.fixedHeader,
      surfaceStyle: prefs.surfaceStyle,
      fixSiderbar: prefs.fixSiderbar,
      showBreadcrumbs: prefs.showBreadcrumbs,
      showFooter: prefs.showFooter,
      showTabs: prefs.showTabs,
      showWatermark: prefs.showWatermark,
      densityPreset: prefs.densityPreset,
      borderRadiusPx: prefs.borderRadiusPx,
      fontSizePx: prefs.fontSizePx,
      colorWeak: prefs.colorWeak,
      grayMode: prefs.grayMode,
      highContrast: prefs.highContrast,
    };
    return `<AdminApp\n  defaultTheme="${currentMode}"\n  showHeader={${effectiveShowHeader}}\n  showMenu={${effectiveShowMenu}}\n  initialPreferences={${JSON.stringify(initialPrefs, null, 2)}}\n/>`;
  }

  async function copyLayoutConfigSnippet(): Promise<void> {
    const snippet = buildAdminAppConfigSnippet();
    try {
      await navigator.clipboard?.writeText(snippet);
    } catch {
      // Clipboard API may be unavailable in test hosts; still mark copied feedback.
    }
    copiedLayoutConfig = true;
  }
</script>

{#if showTrigger}
  <Button variant="ghost" size="icon-sm" aria-label={resolvedTriggerLabel} title={resolvedTriggerLabel} onclick={() => (open = true)}>
    <Settings2 size={16} aria-hidden="true" />
  </Button>
{/if}
{#if showSettingsTrigger}
  <button
    type="button"
    data-svadmin-theme-floating-trigger
    class="svadmin-theme-settings__floating-handle fixed end-0 top-1/2 z-40 inline-flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-s-md border border-e-0 border-border bg-primary text-primary-foreground shadow-overlay"
    aria-label={resolvedTriggerLabel}
    title={resolvedTriggerLabel}
    onclick={() => (open = !open)}
  >
    <Settings2 size={18} aria-hidden="true" />
  </button>
{/if}

<Sheet.Root bind:open side="right" aria-label={resolvedTitle}>
  <header class="svadmin-theme-settings__header flex items-start justify-between gap-[var(--svadmin-space-3)] border-b border-border px-[var(--svadmin-space-5)] pt-[var(--svadmin-space-5)] pb-[var(--svadmin-space-4)]">
    <div>
      <h2 class="m-0 text-[length:var(--svadmin-text-section)] font-semibold text-foreground">{resolvedTitle}</h2>
      <p class="mt-[var(--svadmin-space-1)] mb-0 text-[length:var(--svadmin-text-label)] text-muted-foreground">{resolvedDescription}</p>
    </div>
    <Button variant="outline" size="sm" onclick={handleResetAll}>
      <RotateCcw size={14} aria-hidden="true" />
      {i18n.t('common.reset')}
    </Button>
  </header>

  <div class="svadmin-theme-settings__body grid gap-[var(--svadmin-space-5)] overflow-auto p-[var(--svadmin-space-5)] [&_section]:grid [&_section]:gap-[var(--svadmin-space-3)] [&_section>h3]:m-0 [&_section>h3]:text-[length:var(--svadmin-text-body)] [&_section>h3]:font-semibold [&_section>h3]:text-foreground [&_.svadmin-theme-settings__choices]:grid [&_.svadmin-theme-settings__choices]:grid-cols-3 [&_.svadmin-theme-settings__choices]:gap-[var(--svadmin-space-2)] [&_.svadmin-theme-settings__choice]:inline-flex [&_.svadmin-theme-settings__choice]:min-h-[var(--svadmin-control-h)] [&_.svadmin-theme-settings__choice]:items-center [&_.svadmin-theme-settings__choice]:justify-center [&_.svadmin-theme-settings__choice]:gap-[var(--svadmin-space-1)] [&_.svadmin-theme-settings__choice]:rounded-sm [&_.svadmin-theme-settings__choice]:border [&_.svadmin-theme-settings__choice]:border-border [&_.svadmin-theme-settings__choice]:bg-background [&_.svadmin-theme-settings__choice]:text-[length:var(--svadmin-text-label)] [&_.svadmin-theme-settings__choice]:text-foreground [&_.svadmin-theme-settings__choice[aria-pressed='true']]:border-primary [&_.svadmin-theme-settings__choice[aria-pressed='true']]:bg-accent [&_.svadmin-theme-settings__choice[aria-pressed='true']]:text-primary [&_.svadmin-theme-settings__field]:grid [&_.svadmin-theme-settings__field]:gap-[var(--svadmin-space-1)] [&_.svadmin-theme-settings__field]:text-[length:var(--svadmin-text-label)] [&_.svadmin-theme-settings__field]:text-foreground [&_.svadmin-theme-settings__toggle]:flex [&_.svadmin-theme-settings__toggle]:items-center [&_.svadmin-theme-settings__toggle]:justify-between [&_.svadmin-theme-settings__toggle]:gap-[var(--svadmin-space-4)] [&_.svadmin-theme-settings__toggle>span]:grid [&_.svadmin-theme-settings__toggle>span]:gap-[0.1rem] [&_.svadmin-theme-settings__toggle_strong]:text-[length:var(--svadmin-text-label)] [&_.svadmin-theme-settings__toggle_strong]:font-semibold [&_.svadmin-theme-settings__toggle_strong]:text-foreground [&_.svadmin-theme-settings__toggle_small]:text-[length:var(--svadmin-text-caption)] [&_.svadmin-theme-settings__toggle_small]:text-muted-foreground [&_.svadmin-theme-settings__brand-row]:grid [&_.svadmin-theme-settings__brand-row]:gap-[var(--svadmin-space-2)] [&_.svadmin-theme-settings__brand-row]:pt-[var(--svadmin-space-1)] [&_.svadmin-theme-settings__brand-label]:text-[length:var(--svadmin-text-label)] [&_.svadmin-theme-settings__brand-label]:text-foreground [&_.svadmin-theme-settings__thumb-grid]:grid [&_.svadmin-theme-settings__thumb-grid]:grid-cols-2 [&_.svadmin-theme-settings__thumb-grid]:gap-[var(--svadmin-space-2)] [&_.svadmin-theme-settings__thumb-card]:grid [&_.svadmin-theme-settings__thumb-card]:cursor-pointer [&_.svadmin-theme-settings__thumb-card]:justify-items-center [&_.svadmin-theme-settings__thumb-card]:gap-[0.35rem] [&_.svadmin-theme-settings__thumb-card]:rounded-sm [&_.svadmin-theme-settings__thumb-card]:border [&_.svadmin-theme-settings__thumb-card]:border-border [&_.svadmin-theme-settings__thumb-card]:bg-background [&_.svadmin-theme-settings__thumb-card]:p-2 [&_.svadmin-theme-settings__thumb-card]:text-foreground [&_.svadmin-theme-settings__thumb-card]:transition-colors [&_.svadmin-theme-settings__thumb-card:hover]:bg-accent [&_.svadmin-theme-settings__thumb-card[aria-pressed='true']]:border-primary [&_.svadmin-theme-settings__thumb-card[aria-pressed='true']]:bg-accent [&_.svadmin-theme-settings__thumb-card[aria-pressed='true']]:text-primary [&_.svadmin-theme-settings__thumb-svg]:block [&_.svadmin-theme-settings__thumb-svg]:h-auto [&_.svadmin-theme-settings__thumb-svg]:w-full [&_.svadmin-theme-settings__thumb-svg]:max-w-[4.5rem] [&_.svadmin-theme-settings__thumb-label]:text-center [&_.svadmin-theme-settings__thumb-label]:text-[length:var(--svadmin-text-caption)] [&_.svadmin-theme-settings__thumb-label]:font-medium">
    <section class="svadmin-theme-settings__section">
      <h3>{i18n.t('settings.themeMode')}</h3>
      <div class="svadmin-theme-settings__choices">
        {#each modes as mode (mode.value)}
          {@const active = currentMode === mode.value}
          <button type="button" class="svadmin-theme-settings__choice" aria-pressed={active} onclick={(e) => void startThemeViewTransition(() => setTheme(mode.value), { origin: e })}>
            <mode.icon size={16} aria-hidden="true" />
            <span>{mode.label}</span>
            {#if active}<Check size={14} aria-hidden="true" />{/if}
          </button>
        {/each}
      </div>
    </section>

    <section class="svadmin-theme-settings__section">
      <h3>{i18n.t('settings.colorAccent')}</h3>
      <div class="svadmin-theme-settings__swatches flex flex-wrap gap-[var(--svadmin-space-2)]" role="group" aria-label={i18n.t('settings.colorAccent')}>
        {#each presets as preset (preset.name)}
          {@const active = currentColor === preset.name}
          {@const presetLabel = colorLabel(preset.name, preset.label)}
          <button
            type="button"
            class="svadmin-theme-settings__swatch grid h-8 w-8 place-items-center rounded-full border-2 border-background text-primary-foreground shadow-[0_0_0_1px_var(--border)] aria-pressed:shadow-[0_0_0_2px_var(--foreground)]"
            style:background-color={preset.color}
            aria-label={presetLabel}
            title={presetLabel}
            aria-pressed={active}
            onclick={() => setColorTheme(preset.name as Parameters<typeof setColorTheme>[0])}
          >
            {#if active}<Check size={14} aria-hidden="true" />{/if}
          </button>
        {/each}
      </div>
      <div class="svadmin-theme-settings__brand-row">
        <label class="svadmin-theme-settings__brand-label" for="svadmin-custom-brand-color">
          {componentText(i18n, i18n.locale, 'themeSettings.customBrandColor')}
        </label>
        <div class="svadmin-theme-settings__brand-inputs grid grid-cols-[2.5rem_minmax(0,1fr)] items-center gap-[var(--svadmin-space-2)]">
          <input
            id="svadmin-custom-brand-color"
            type="color"
            class="h-[var(--svadmin-control-h)] w-10 cursor-pointer rounded-sm border border-border bg-background p-0.5"
            value={brandColorValue}
            aria-label={componentText(i18n, i18n.locale, 'themeSettings.customBrandColor')}
            oninput={(event) => applyCustomBrandColor((event.currentTarget as HTMLInputElement).value)}
          />
          <input
            type="text"
            class="svadmin-input"
            value={brandColorValue}
            aria-label={componentText(i18n, i18n.locale, 'themeSettings.customBrandColor')}
            onchange={(event) => applyCustomBrandColor((event.currentTarget as HTMLInputElement).value)}
          />
        </div>
      </div>
      <ThemeOklchLiveStrip onApplySeed={applyCustomBrandColor} />
      <ThemeDesignLabPanel
        brandColor={brandColorValue}
        darkMode={currentMode === 'dark'}
        borderRadiusPx={prefs.borderRadiusPx}
        fontSizePx={prefs.fontSizePx}
        semanticSuccessColor={prefs.semanticSuccessColor}
        semanticWarningColor={prefs.semanticWarningColor}
        semanticDestructiveColor={prefs.semanticDestructiveColor}
        semanticInfoColor={prefs.semanticInfoColor}
        onApplyImportedTokens={(patch) => {
          if (patch.customBrandColor) applyCustomBrandColor(patch.customBrandColor);
          if (patch.borderRadiusPx !== undefined) updateUiPreferences({ borderRadiusPx: patch.borderRadiusPx as 0 | 2 | 4 | 6 | 8 });
          if (patch.fontSizePx !== undefined) updateUiPreferences({ fontSizePx: patch.fontSizePx as 13 | 14 | 15 | 16 });
        }}
      />
    </section>

    <section class="svadmin-theme-settings__section">
      <h3>{i18n.t('themeSettings.navigation')}</h3>
      <div class="svadmin-theme-settings__field">
        <span>{i18n.t('themeSettings.navigationMode')}</span>
        <div class="svadmin-theme-settings__thumb-grid" role="group" aria-label={i18n.t('themeSettings.navigationMode')}>
          {#each navModeOptions as option (option.value)}
            {@const active = prefs.navigation === option.value}
            <button
              type="button"
              class="svadmin-theme-settings__thumb-card"
              data-theme-nav-card={option.value}
              aria-pressed={active}
              aria-label={option.label}
              title={option.label}
              onclick={() => chooseNavigation(option.value)}
            >
              <svg viewBox="0 0 64 44" class="svadmin-theme-settings__thumb-svg" aria-hidden="true">
                <rect x="1" y="1" width="62" height="42" rx="4" fill="var(--muted)" stroke="var(--border)" />
                {#if option.value === 'side'}
                  <rect x="2" y="2" width="16" height="40" rx="2" fill="var(--foreground)" opacity="0.85" />
                  <rect x="4" y="5" width="12" height="4" rx="1" fill="var(--primary)" />
                  <rect x="20" y="2" width="42" height="9" rx="1" fill="var(--card)" />
                  <rect x="22" y="14" width="38" height="25" rx="2" fill="var(--card)" stroke="var(--border)" stroke-width="0.5" />
                {:else if option.value === 'top'}
                  <rect x="2" y="2" width="60" height="10" rx="2" fill="var(--foreground)" opacity="0.85" />
                  <rect x="5" y="5" width="12" height="4" rx="1" fill="var(--primary)" />
                  <rect x="4" y="15" width="56" height="25" rx="2" fill="var(--card)" stroke="var(--border)" stroke-width="0.5" />
                {:else if option.value === 'mix'}
                  <rect x="2" y="2" width="60" height="9" rx="2" fill="var(--foreground)" opacity="0.85" />
                  <rect x="5" y="4.5" width="10" height="4" rx="1" fill="var(--primary)" />
                  <rect x="2" y="13" width="15" height="29" rx="1" fill="var(--card)" />
                  <rect x="19" y="13" width="43" height="29" rx="2" fill="var(--card)" stroke="var(--border)" stroke-width="0.5" />
                {:else}
                  <rect x="2" y="2" width="7" height="40" rx="2" fill="var(--foreground)" opacity="0.85" />
                  <circle cx="5.5" cy="7" r="2" fill="var(--primary)" />
                  <rect x="11" y="2" width="13" height="40" rx="1" fill="var(--card)" />
                  <rect x="26" y="2" width="36" height="9" rx="1" fill="var(--card)" />
                  <rect x="26" y="13" width="36" height="29" rx="2" fill="var(--card)" stroke="var(--border)" stroke-width="0.5" />
                {/if}
              </svg>
              <span class="svadmin-theme-settings__thumb-label">{option.label}</span>
            </button>
          {/each}
        </div>
      </div>
      <div class="svadmin-theme-settings__field">
        <span>{i18n.t('themeSettings.navigationTheme')}</span>
        <div class="svadmin-theme-settings__thumb-grid" role="group" aria-label={i18n.t('themeSettings.navigationTheme')}>
          {#each navThemeOptions as option (option.value)}
            {@const active = prefs.navigationTheme === option.value}
            <button
              type="button"
              class="svadmin-theme-settings__thumb-card"
              data-theme-nav-theme-card={option.value}
              aria-pressed={active}
              aria-label={option.label}
              title={option.label}
              onclick={() => updateUiPreferences({ navigationTheme: option.value })}
            >
              <svg viewBox="0 0 64 44" class="svadmin-theme-settings__thumb-svg" aria-hidden="true">
                {#if option.value === 'light'}
                  <rect x="1" y="1" width="62" height="42" rx="4" fill="var(--background)" stroke="var(--border)" />
                  <rect x="2" y="2" width="16" height="40" rx="2" fill="var(--card)" stroke="var(--border)" />
                  <rect x="20" y="2" width="42" height="9" rx="1" fill="var(--card)" />
                {:else if option.value === 'dark-sider'}
                  <rect x="1" y="1" width="62" height="42" rx="4" fill="var(--background)" stroke="var(--border)" />
                  <rect x="2" y="2" width="16" height="40" rx="2" fill="var(--foreground)" opacity="0.9" />
                  <rect x="20" y="2" width="42" height="9" rx="1" fill="var(--card)" />
                {:else if option.value === 'dark'}
                  <rect x="1" y="1" width="62" height="42" rx="4" fill="var(--foreground)" opacity="0.88" stroke="var(--border)" />
                  <rect x="2" y="2" width="16" height="40" rx="2" fill="var(--foreground)" />
                  <rect x="20" y="2" width="42" height="9" rx="1" fill="var(--foreground)" />
                {:else}
                  <rect x="1" y="1" width="31" height="42" rx="3" fill="var(--background)" stroke="var(--border)" />
                  <rect x="32" y="1" width="31" height="42" rx="3" fill="var(--foreground)" opacity="0.85" />
                {/if}
              </svg>
              <span class="svadmin-theme-settings__thumb-label">{option.label}</span>
            </button>
          {/each}
        </div>
      </div>
      <label class="svadmin-theme-settings__field">
        <span>{tText('themeSettings.sidebarWidth', `Sidebar Width (${prefs.menuWidth}px)`, `侧栏宽度 (${prefs.menuWidth}px)`).replace('{width}', String(prefs.menuWidth))}</span>
        <input
          type="range"
          min="180"
          max="320"
          step="4"
          data-theme-menu-width
          value={prefs.menuWidth}
          oninput={(event) => updateUiPreferences({ menuWidth: Number((event.currentTarget as HTMLInputElement).value) })}
        />
      </label>
      <label class="svadmin-theme-settings__field">
        <span>{i18n.t('settings.contentWidth')}</span>
        <select class="svadmin-select" value={prefs.contentWidth} onchange={(event) => updateUiPreferences({ contentWidth: (event.currentTarget as HTMLSelectElement).value as 'fluid' | 'fixed' | 'wide' })}>
          <option value="fixed">{i18n.t('settings.widthFixed')}</option>
          <option value="fluid">{i18n.t('settings.widthFluid')}</option>
          <option value="wide">{i18n.t('themeSettings.widthWide')}</option>
        </select>
      </label>
      <label class="svadmin-theme-settings__field">
        <span>{tText('themeSettings.surfaceStyle', 'Page Surface', '页面容器风格')}</span>
        <select
          class="svadmin-select"
          data-theme-surface-style
          value={prefs.surfaceStyle}
          onchange={(event) => updateUiPreferences({ surfaceStyle: (event.currentTarget as HTMLSelectElement).value as 'flat' | 'carded' })}
        >
          <option value="flat">{tText('themeSettings.surfaceFlat', 'Clean Flat', '极简平铺')}</option>
          <option value="carded">{tText('themeSettings.surfaceCarded', 'Pro Carded Workspace', 'Pro 卡片工作区')}</option>
        </select>
      </label>
      <div class="svadmin-theme-settings__choices" role="group" aria-label={tText('themeSettings.layoutPreset', 'Workspace Layout Preset', '工作区快捷预设')}>
        <button
          type="button"
          class="svadmin-theme-settings__choice"
          data-theme-layout-quick="pro-carded"
          aria-pressed={prefs.surfaceStyle === 'carded' && prefs.navigation === 'mix' && prefs.contentWidth === 'fluid'}
          onclick={() => updateUiPreferences({ navigation: 'mix', contentWidth: 'fluid', menuWidth: 220, surfaceStyle: 'carded' })}
        >
          <span>{tText('themeSettings.presetProCarded', 'Pro Carded (Mix + Fluid)', 'Pro 卡片工作区')}</span>
        </button>
        <button
          type="button"
          class="svadmin-theme-settings__choice"
          data-theme-layout-quick="clean-flat"
          aria-pressed={prefs.surfaceStyle === 'flat' && prefs.navigation === 'side' && prefs.contentWidth === 'fixed'}
          onclick={() => updateUiPreferences({ navigation: 'side', contentWidth: 'fixed', menuWidth: 240, surfaceStyle: 'flat' })}
        >
          <span>{tText('themeSettings.presetCleanFlat', 'Default Flat (Side)', '默认平铺侧栏')}</span>
        </button>
      </div>
    </section>

    <section class="svadmin-theme-settings__section">
      <h3>{i18n.t('themeSettings.display')}</h3>
      <label class="svadmin-theme-settings__field">
        <span>{componentText(i18n, i18n.locale, 'themeSettings.densityPreset')}</span>
        <select
          class="svadmin-select"
          data-theme-density-preset
          value={prefs.densityPreset}
          onchange={(event: Event) => updateUiPreferences({ densityPreset: (event.currentTarget as HTMLSelectElement).value as DensityPreset })}
        >
          <option value="compact">{componentText(i18n, i18n.locale, 'themeSettings.densityCompact')}</option>
          <option value="default">{componentText(i18n, i18n.locale, 'themeSettings.densityDefault')}</option>
          <option value="comfortable">{componentText(i18n, i18n.locale, 'themeSettings.densityComfortable')}</option>
        </select>
      </label>
      <label class="svadmin-theme-settings__toggle">
        <span><strong>{i18n.t('themeSettings.colorSafe')}</strong><small>{i18n.t('themeSettings.colorSafeDesc')}</small></span>
        <Switch checked={prefs.colorWeak} onCheckedChange={(checked) => updateUiPreferences({ colorWeak: checked })} />
      </label>
      <label class="svadmin-theme-settings__toggle">
        <span><strong>{componentText(i18n, i18n.locale, 'themeSettings.grayMode')}</strong><small>{componentText(i18n, i18n.locale, 'themeSettings.grayModeDesc')}</small></span>
        <Switch checked={prefs.grayMode} onCheckedChange={(checked) => updateUiPreferences({ grayMode: checked })} />
      </label>
      <label class="svadmin-theme-settings__toggle">
        <span><strong>{componentText(i18n, i18n.locale, 'themeSettings.highContrast')}</strong><small>{componentText(i18n, i18n.locale, 'themeSettings.highContrastDesc')}</small></span>
        <Switch checked={prefs.highContrast} onCheckedChange={(checked) => updateUiPreferences({ highContrast: checked })} />
      </label>
      <label class="svadmin-theme-settings__field">
        <span>{componentText(i18n, i18n.locale, 'themeSettings.borderRadius')}</span>
        <select
          class="svadmin-select"
          data-theme-border-radius
          value={String(prefs.borderRadiusPx)}
          onchange={(event) => updateUiPreferences({ borderRadiusPx: Number((event.currentTarget as HTMLSelectElement).value) as 0 | 2 | 4 | 6 | 8 })}
        >
          {#each [0, 2, 4, 6, 8] as px (px)}
            <option value={String(px)}>{px}px</option>
          {/each}
        </select>
      </label>
      <label class="svadmin-theme-settings__field">
        <span>{componentText(i18n, i18n.locale, 'themeSettings.fontSize')}</span>
        <select
          class="svadmin-select"
          data-theme-font-size
          value={String(prefs.fontSizePx)}
          onchange={(event) => updateUiPreferences({ fontSizePx: Number((event.currentTarget as HTMLSelectElement).value) as 13 | 14 | 15 | 16 })}
        >
          {#each [13, 14, 15, 16] as px (px)}
            <option value={String(px)}>{px}px</option>
          {/each}
        </select>
      </label>
      <label class="svadmin-theme-settings__field">
        <span>{componentText(i18n, i18n.locale, 'themeSettings.fontFamily')}</span>
        <select
          class="svadmin-select"
          data-theme-font-family
          value={prefs.fontFamilyPreset}
          onchange={(event) => updateUiPreferences({ fontFamilyPreset: (event.currentTarget as HTMLSelectElement).value as FontFamilyPreset })}
        >
          <option value="system">{tText('themeSettings.fontSystem', 'System UI', '系统默认')}</option>
          <option value="sans">{tText('themeSettings.fontSans', 'Sans-serif', '无衬线体')}</option>
          <option value="serif">{tText('themeSettings.fontSerif', 'Serif', '衬线体')}</option>
          <option value="mono">{tText('themeSettings.fontMono', 'Monospace', '等宽字体')}</option>
        </select>
      </label>
      <div class="svadmin-theme-settings__brand-row">
        <span class="svadmin-theme-settings__brand-label">{componentText(i18n, i18n.locale, 'themeSettings.semanticColors')}</span>
        <div class="svadmin-theme-settings__semantic-grid grid grid-cols-2 gap-[var(--svadmin-space-2)] [&_.svadmin-theme-settings__semantic-item]:flex [&_.svadmin-theme-settings__semantic-item]:items-center [&_.svadmin-theme-settings__semantic-item]:justify-between [&_.svadmin-theme-settings__semantic-item]:gap-[var(--svadmin-space-2)] [&_.svadmin-theme-settings__semantic-item]:rounded-sm [&_.svadmin-theme-settings__semantic-item]:border [&_.svadmin-theme-settings__semantic-item]:border-border [&_.svadmin-theme-settings__semantic-item]:px-2 [&_.svadmin-theme-settings__semantic-item]:py-1 [&_.svadmin-theme-settings__semantic-item]:text-[length:var(--svadmin-text-caption)] [&_.svadmin-theme-settings__semantic-item]:text-foreground [&_.svadmin-theme-settings__semantic-item_input[type='color']]:h-6 [&_.svadmin-theme-settings__semantic-item_input[type='color']]:w-6 [&_.svadmin-theme-settings__semantic-item_input[type='color']]:cursor-pointer [&_.svadmin-theme-settings__semantic-item_input[type='color']]:border-0 [&_.svadmin-theme-settings__semantic-item_input[type='color']]:bg-transparent [&_.svadmin-theme-settings__semantic-item_input[type='color']]:p-0">
          <label class="svadmin-theme-settings__semantic-item">
            <span>{tText('modal.success', 'Success', '成功')}</span>
            <input
              type="color"
              data-theme-semantic="success"
              value={prefs.semanticSuccessColor || DEFAULT_SEMANTIC_COLORS.success}
              oninput={(event) => updateUiPreferences({ semanticSuccessColor: (event.currentTarget as HTMLInputElement).value })}
            />
          </label>
          <label class="svadmin-theme-settings__semantic-item">
            <span>{tText('modal.warning', 'Warning', '警告')}</span>
            <input
              type="color"
              data-theme-semantic="warning"
              value={prefs.semanticWarningColor || DEFAULT_SEMANTIC_COLORS.warning}
              oninput={(event) => updateUiPreferences({ semanticWarningColor: (event.currentTarget as HTMLInputElement).value })}
            />
          </label>
          <label class="svadmin-theme-settings__semantic-item">
            <span>{tText('themeSettings.semanticDanger', 'Danger', '危险')}</span>
            <input
              type="color"
              data-theme-semantic="destructive"
              value={prefs.semanticDestructiveColor || DEFAULT_SEMANTIC_COLORS.destructive}
              oninput={(event) => updateUiPreferences({ semanticDestructiveColor: (event.currentTarget as HTMLInputElement).value })}
            />
          </label>
          <label class="svadmin-theme-settings__semantic-item">
            <span>{tText('themeSettings.semanticInfo', 'Info', '信息')}</span>
            <input
              type="color"
              data-theme-semantic="info"
              value={prefs.semanticInfoColor || DEFAULT_SEMANTIC_COLORS.info}
              oninput={(event) => updateUiPreferences({ semanticInfoColor: (event.currentTarget as HTMLInputElement).value })}
            />
          </label>
        </div>
      </div>
      <label class="svadmin-theme-settings__toggle">
        <span><strong>{i18n.t('themeSettings.pageTransitions')}</strong><small>{i18n.t('themeSettings.pageTransitionsDesc')}</small></span>
        <Switch checked={prefs.pageTransition} onCheckedChange={(checked) => updateUiPreferences({ pageTransition: checked })} />
      </label>
      <label class="svadmin-theme-settings__field">
        <span>{componentText(i18n, i18n.locale, 'themeSettings.pageTransitionPreset')}</span>
        <select
          class="svadmin-select"
          data-theme-page-transition-preset
          value={prefs.pageTransitionPreset}
          onchange={(event) => updateUiPreferences({ pageTransitionPreset: (event.currentTarget as HTMLSelectElement).value as 'fade' | 'slide' | 'scale' | 'none' })}
        >
          <option value="slide">{tText('themeSettings.transitionSlide', 'Slide', '滑动')}</option>
          <option value="fade">{tText('themeSettings.transitionFade', 'Fade', '淡入淡出')}</option>
          <option value="scale">{tText('themeSettings.transitionScale', 'Scale', '缩放')}</option>
          <option value="none">{tText('themeSettings.transitionNone', 'None', '无动效')}</option>
        </select>
      </label>
      <label class="svadmin-theme-settings__toggle">
        <span><strong>{componentText(i18n, i18n.locale, 'themeSettings.searchableSidebar')}</strong><small>{componentText(i18n, i18n.locale, 'themeSettings.searchableSidebarDesc')}</small></span>
        <Switch checked={prefs.searchableSidebar} onCheckedChange={(checked) => updateUiPreferences({ searchableSidebar: checked })} />
      </label>
      <label class="svadmin-theme-settings__field">
        <span>{i18n.t('themeSettings.motion')}</span>
        <select class="svadmin-select" value={prefs.motion} onchange={(event) => updateUiPreferences({ motion: (event.currentTarget as HTMLSelectElement).value as 'system' | 'reduced' })}>
          <option value="system">{i18n.t('settings.systemTheme')}</option>
          <option value="reduced">{i18n.t('themeSettings.motionReduced')}</option>
        </select>
      </label>
      <label class="svadmin-theme-settings__toggle">
        <span><strong>{componentText(i18n, i18n.locale, 'themeSettings.fixedHeader')}</strong><small>{componentText(i18n, i18n.locale, 'themeSettings.fixedHeaderDesc')}</small></span>
        <Switch checked={prefs.fixedHeader} onCheckedChange={(checked) => updateUiPreferences({ fixedHeader: checked })} />
      </label>
      <label class="svadmin-theme-settings__toggle">
        <span><strong>{componentText(i18n, i18n.locale, 'themeSettings.fixSiderbar')}</strong><small>{componentText(i18n, i18n.locale, 'themeSettings.fixSiderbarDesc')}</small></span>
        <Switch checked={prefs.fixSiderbar} onCheckedChange={(checked) => updateUiPreferences({ fixSiderbar: checked })} />
      </label>
      <label class="svadmin-theme-settings__toggle">
        <span><strong>{tText('themeSettings.showHeader', 'Show Header', '显示顶栏')}</strong><small>{tText('themeSettings.showHeaderDesc', 'Toggle top header bar visibility', '控制顶部导航栏是否显示')}</small></span>
        <Switch checked={effectiveShowHeader} data-theme-toggle-header onCheckedChange={toggleHeaderVisibility} />
      </label>
      <label class="svadmin-theme-settings__toggle">
        <span><strong>{tText('themeSettings.showMenu', 'Show Menu', '显示菜单栏')}</strong><small>{tText('themeSettings.showMenuDesc', 'Toggle navigation sidebar or top menu visibility', '控制侧边或顶部菜单导航是否显示')}</small></span>
        <Switch checked={effectiveShowMenu} data-theme-toggle-menu onCheckedChange={toggleMenuVisibility} />
      </label>
      <label class="svadmin-theme-settings__toggle">
        <span><strong>{componentText(i18n, i18n.locale, 'themeSettings.showBreadcrumbs')}</strong><small>{componentText(i18n, i18n.locale, 'themeSettings.showBreadcrumbsDesc')}</small></span>
        <Switch checked={prefs.showBreadcrumbs} onCheckedChange={(checked) => updateUiPreferences({ showBreadcrumbs: checked })} />
      </label>
      <label class="svadmin-theme-settings__toggle">
        <span><strong>{componentText(i18n, i18n.locale, 'themeSettings.showFooter')}</strong><small>{componentText(i18n, i18n.locale, 'themeSettings.showFooterDesc')}</small></span>
        <Switch checked={prefs.showFooter} onCheckedChange={(checked) => updateUiPreferences({ showFooter: checked })} />
      </label>
      <label class="svadmin-theme-settings__toggle">
        <span><strong>{componentText(i18n, i18n.locale, 'themeSettings.showTabs')}</strong><small>{componentText(i18n, i18n.locale, 'themeSettings.showTabsDesc')}</small></span>
        <Switch checked={prefs.showTabs} onCheckedChange={(checked) => updateUiPreferences({ showTabs: checked })} />
      </label>
      <label class="svadmin-theme-settings__toggle">
        <span><strong>{componentText(i18n, i18n.locale, 'themeSettings.showWatermark')}</strong><small>{componentText(i18n, i18n.locale, 'themeSettings.showWatermarkDesc')}</small></span>
        <Switch checked={prefs.showWatermark} onCheckedChange={(checked) => updateUiPreferences({ showWatermark: checked })} />
      </label>
      <label class="svadmin-theme-settings__toggle">
        <span><strong>{componentText(i18n, i18n.locale, 'themeSettings.sidebarAccordion')}</strong><small>{componentText(i18n, i18n.locale, 'themeSettings.sidebarAccordionDesc')}</small></span>
        <Switch checked={prefs.sidebarAccordion} data-theme-sidebar-accordion onCheckedChange={(checked) => updateUiPreferences({ sidebarAccordion: checked })} />
      </label>
    </section>

    <div class="svadmin-theme-settings__footer grid gap-[var(--svadmin-space-2)] border-t border-border pt-[var(--svadmin-space-2)]">
      <label class="svadmin-theme-settings__field mb-[var(--svadmin-space-2)]">
        <span>{componentText(i18n, i18n.locale, 'themeSettings.exportFormat')}</span>
        <select
          class="svadmin-select"
          data-theme-export-format
          value={exportFormat}
          onchange={(event) => {
            exportFormat = (event.currentTarget as HTMLSelectElement).value as ThemeTokenExportFormat;
            copiedConfig = false;
          }}
        >
          <option value="json">{tText('themeSettings.exportJson', 'Preferences JSON', '偏好配置 JSON')}</option>
          <option value="css">{tText('themeSettings.exportCss', 'CSS Variables (:root)', 'CSS 变量 (:root)')}</option>
          <option value="tailwind">{tText('themeSettings.exportTailwind', 'Tailwind v4 (@theme)', 'Tailwind v4 (@theme)')}</option>
          <option value="dtcg">{tText('themeSettings.exportDtcg', 'W3C DTCG JSON', 'W3C DTCG JSON')}</option>
          <option value="figma">{tText('themeSettings.exportFigma', 'Design Variables JSON', '设计变量 JSON')}</option>
          <option value="style-dictionary">{tText('themeSettings.exportStyleDict', 'Style Dictionary JSON', 'Style Dictionary JSON')}</option>
        </select>
      </label>
      <Button variant="outline" size="sm" class="w-full" data-copied={copiedConfig ? 'true' : undefined} onclick={copyPreferencesJson}>
        <Copy size={14} aria-hidden="true" />
        {copiedConfig ? componentText(i18n, i18n.locale, 'themeSettings.copied') : componentText(i18n, i18n.locale, 'themeSettings.copyConfig')}
      </Button>
      <Button
        variant="outline"
        size="sm"
        class="svadmin-theme-settings__copy-layout-btn w-full"
        data-theme-copy-layout-config
        data-copied={copiedLayoutConfig ? 'true' : undefined}
        onclick={copyLayoutConfigSnippet}
      >
        <Copy size={14} aria-hidden="true" />
        {copiedLayoutConfig ? componentText(i18n, i18n.locale, 'themeSettings.copied') : tText('themeSettings.copyLayoutConfig', 'Copy ProLayout Config', '复制 ProLayout 配置')}
      </Button>
      <div class="svadmin-theme-settings__import grid gap-[var(--svadmin-space-2)] border-t border-dashed border-border pt-[var(--svadmin-space-2)]">
        <label class="svadmin-theme-settings__field">
          <span>{componentText(i18n, i18n.locale, 'themeSettings.importConfig')}</span>
          <textarea
            class="svadmin-input min-h-[4.5rem] font-mono text-xs"
            data-theme-import-input
            placeholder={'{"borderRadiusPx":6,"densityPreset":"comfortable"}'}
            value={importDraft}
            oninput={(event: Event) => {
              importDraft = (event.currentTarget as HTMLTextAreaElement).value;
              if (importStatus !== 'idle') importStatus = 'idle';
            }}
          ></textarea>
        </label>
        <div class="svadmin-theme-settings__import-actions flex items-center justify-between gap-[var(--svadmin-space-2)]">
          <div class="flex items-center gap-1.5">
            <Button type="button" variant="outline" size="sm" data-theme-import-apply onclick={handleImportConfig}>
              {componentText(i18n, i18n.locale, 'themeSettings.importConfig')}
            </Button>
            <label class="svadmin-theme-settings__choice px-2 cursor-pointer">
              <input type="file" accept=".json,.tokens.json,application/json" class="sr-only" data-theme-import-file onchange={(e) => void handleImportFile(e)} />
              <span>.tokens.json</span>
            </label>
          </div>
          {#if importStatus === 'success'}
            <span class="svadmin-theme-settings__import-status text-[length:var(--svadmin-text-caption)] text-[var(--svadmin-success)]" data-theme-import-status="success">
              {componentText(i18n, i18n.locale, 'themeSettings.importSuccess')}
            </span>
          {:else if importStatus === 'invalid'}
            <span class="svadmin-theme-settings__import-status is-invalid text-[length:var(--svadmin-text-caption)] text-destructive" data-theme-import-status="invalid">
              {componentText(i18n, i18n.locale, 'themeSettings.importInvalid')}
            </span>
          {/if}
        </div>
      </div>
    </div>
  </div>
</Sheet.Root>
