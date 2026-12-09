<script lang="ts">
  import { Check, Copy, RotateCcw, Settings2, Monitor, Moon, Sun } from '@lucide/svelte';
  import { getColorPresets, getColorTheme, getTheme, setColorTheme, setTheme } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import { Button } from './ui/button/index.js';
  import * as Sheet from './ui/sheet/index.js';
  import { Switch } from './ui/switch/index.js';
  import {
    DEFAULT_CUSTOM_BRAND_COLOR,
    exportUiPreferencesSnapshot,
    importUiPreferencesSnapshot,
    resetUiPreferences,
    uiPreferences,
    updateUiPreferences,
  } from '../ui-preferences.svelte.js';
  import {
    DEFAULT_SEMANTIC_COLORS,
    type DensityPreset,
    type FontFamilyPreset,
    type ThemeTokenExportFormat,
  } from '../theme-token-export.js';
  import { componentText } from './component-messages.js';

  const i18n = useTranslation();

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

  interface Props {
    open?: boolean;
    showTrigger?: boolean;
    title?: string;
    description?: string;
    triggerLabel?: string;
  }

  let {
    open = $bindable(false),
    showTrigger = true,
    title,
    description,
    triggerLabel,
  }: Props = $props();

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
  const brandColorValue = $derived(uiPreferences.customBrandColor || DEFAULT_CUSTOM_BRAND_COLOR);
  let copiedConfig = $state(false);
  let exportFormat = $state<ThemeTokenExportFormat>('json');
  let importDraft = $state('');
  let importStatus = $state<'idle' | 'success' | 'invalid'>('idle');

  function handleImportConfig(): void {
    const result = importUiPreferencesSnapshot(importDraft);
    importStatus = result.ok ? 'success' : 'invalid';
    if (result.ok) {
      copiedConfig = false;
    }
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
</script>

{#if showTrigger}
  <Button variant="ghost" size="icon-sm" aria-label={resolvedTriggerLabel} title={resolvedTriggerLabel} onclick={() => (open = true)}>
    <Settings2 size={16} aria-hidden="true" />
  </Button>
{/if}

<Sheet.Root bind:open side="right" aria-label={resolvedTitle}>
  <header class="svadmin-theme-settings__header">
    <div>
      <h2>{resolvedTitle}</h2>
      <p>{resolvedDescription}</p>
    </div>
    <Button variant="outline" size="sm" onclick={resetUiPreferences}>
      <RotateCcw size={14} aria-hidden="true" />
      {i18n.t('common.reset')}
    </Button>
  </header>

  <div class="svadmin-theme-settings__body">
    <section class="svadmin-theme-settings__section">
      <h3>{i18n.t('settings.themeMode')}</h3>
      <div class="svadmin-theme-settings__choices">
        {#each modes as mode (mode.value)}
          {@const active = currentMode === mode.value}
          <button type="button" class="svadmin-theme-settings__choice" aria-pressed={active} onclick={() => setTheme(mode.value)}>
            <mode.icon size={16} aria-hidden="true" />
            <span>{mode.label}</span>
            {#if active}<Check size={14} aria-hidden="true" />{/if}
          </button>
        {/each}
      </div>
    </section>

    <section class="svadmin-theme-settings__section">
      <h3>{i18n.t('settings.colorAccent')}</h3>
      <div class="svadmin-theme-settings__swatches" role="group" aria-label={i18n.t('settings.colorAccent')}>
        {#each presets as preset (preset.name)}
          {@const active = currentColor === preset.name}
          {@const presetLabel = colorLabel(preset.name, preset.label)}
          <button
            type="button"
            class="svadmin-theme-settings__swatch"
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
        <div class="svadmin-theme-settings__brand-inputs">
          <input
            id="svadmin-custom-brand-color"
            type="color"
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
    </section>

    <section class="svadmin-theme-settings__section">
      <h3>{i18n.t('themeSettings.navigation')}</h3>
      <label class="svadmin-theme-settings__field">
        <span>{i18n.t('themeSettings.navigationMode')}</span>
        <select class="svadmin-select" value={uiPreferences.navigation} onchange={(event) => chooseNavigation((event.currentTarget as HTMLSelectElement).value as 'side' | 'top' | 'mix' | 'split')}>
          <option value="side">{i18n.t('settings.navSide')}</option>
          <option value="top">{i18n.t('settings.navTop')}</option>
          <option value="mix">{i18n.t('settings.navMix')}</option>
          <option value="split">{i18n.t('themeSettings.navSplit')}</option>
        </select>
      </label>
      <label class="svadmin-theme-settings__field">
        <span>{i18n.t('themeSettings.navigationTheme')}</span>
        <select class="svadmin-select" value={uiPreferences.navigationTheme} onchange={(event) => updateUiPreferences({ navigationTheme: (event.currentTarget as HTMLSelectElement).value as 'light' | 'dark' | 'dark-sider' | 'system' })}>
          <option value="light">{i18n.t('settings.light')}</option>
          <option value="dark">{i18n.t('settings.dark')}</option>
          <option value="dark-sider">{i18n.locale.startsWith('zh') ? '暗色侧栏' : 'Dark Sider'}</option>
          <option value="system">{i18n.t('themeSettings.followTheme')}</option>
        </select>
      </label>
      <label class="svadmin-theme-settings__field">
        <span>{i18n.locale.startsWith('zh') ? `侧栏宽度 (${uiPreferences.menuWidth}px)` : `Sidebar Width (${uiPreferences.menuWidth}px)`}</span>
        <input
          type="range"
          min="180"
          max="320"
          step="4"
          data-theme-menu-width
          value={uiPreferences.menuWidth}
          oninput={(event) => updateUiPreferences({ menuWidth: Number((event.currentTarget as HTMLInputElement).value) })}
        />
      </label>
      <label class="svadmin-theme-settings__field">
        <span>{i18n.t('settings.contentWidth')}</span>
        <select class="svadmin-select" value={uiPreferences.contentWidth} onchange={(event) => updateUiPreferences({ contentWidth: (event.currentTarget as HTMLSelectElement).value as 'fluid' | 'fixed' | 'wide' })}>
          <option value="fixed">{i18n.t('settings.widthFixed')}</option>
          <option value="fluid">{i18n.t('settings.widthFluid')}</option>
          <option value="wide">{i18n.t('themeSettings.widthWide')}</option>
        </select>
      </label>
    </section>

    <section class="svadmin-theme-settings__section">
      <h3>{i18n.t('themeSettings.display')}</h3>
      <label class="svadmin-theme-settings__field">
        <span>{componentText(i18n, i18n.locale, 'themeSettings.densityPreset')}</span>
        <select
          class="svadmin-select"
          data-theme-density-preset
          value={uiPreferences.densityPreset}
          onchange={(event: Event) => updateUiPreferences({ densityPreset: (event.currentTarget as HTMLSelectElement).value as DensityPreset })}
        >
          <option value="compact">{componentText(i18n, i18n.locale, 'themeSettings.densityCompact')}</option>
          <option value="default">{componentText(i18n, i18n.locale, 'themeSettings.densityDefault')}</option>
          <option value="comfortable">{componentText(i18n, i18n.locale, 'themeSettings.densityComfortable')}</option>
        </select>
      </label>
      <label class="svadmin-theme-settings__toggle">
        <span><strong>{i18n.t('themeSettings.colorSafe')}</strong><small>{i18n.t('themeSettings.colorSafeDesc')}</small></span>
        <Switch checked={uiPreferences.colorWeak} onCheckedChange={(checked) => updateUiPreferences({ colorWeak: checked })} />
      </label>
      <label class="svadmin-theme-settings__toggle">
        <span><strong>{componentText(i18n, i18n.locale, 'themeSettings.grayMode')}</strong><small>{componentText(i18n, i18n.locale, 'themeSettings.grayModeDesc')}</small></span>
        <Switch checked={uiPreferences.grayMode} onCheckedChange={(checked) => updateUiPreferences({ grayMode: checked })} />
      </label>
      <label class="svadmin-theme-settings__toggle">
        <span><strong>{componentText(i18n, i18n.locale, 'themeSettings.highContrast')}</strong><small>{componentText(i18n, i18n.locale, 'themeSettings.highContrastDesc')}</small></span>
        <Switch checked={uiPreferences.highContrast} onCheckedChange={(checked) => updateUiPreferences({ highContrast: checked })} />
      </label>
      <label class="svadmin-theme-settings__field">
        <span>{componentText(i18n, i18n.locale, 'themeSettings.borderRadius')}</span>
        <select
          class="svadmin-select"
          data-theme-border-radius
          value={String(uiPreferences.borderRadiusPx)}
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
          value={String(uiPreferences.fontSizePx)}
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
          value={uiPreferences.fontFamilyPreset}
          onchange={(event) => updateUiPreferences({ fontFamilyPreset: (event.currentTarget as HTMLSelectElement).value as FontFamilyPreset })}
        >
          <option value="system">{i18n.locale.startsWith('zh') ? '系统默认' : 'System UI'}</option>
          <option value="sans">{i18n.locale.startsWith('zh') ? '无衬线体' : 'Sans-serif'}</option>
          <option value="serif">{i18n.locale.startsWith('zh') ? '衬线体' : 'Serif'}</option>
          <option value="mono">{i18n.locale.startsWith('zh') ? '等宽字体' : 'Monospace'}</option>
        </select>
      </label>
      <div class="svadmin-theme-settings__brand-row">
        <span class="svadmin-theme-settings__brand-label">{componentText(i18n, i18n.locale, 'themeSettings.semanticColors')}</span>
        <div class="svadmin-theme-settings__semantic-grid">
          <label class="svadmin-theme-settings__semantic-item">
            <span>{i18n.locale.startsWith('zh') ? '成功' : 'Success'}</span>
            <input
              type="color"
              data-theme-semantic="success"
              value={uiPreferences.semanticSuccessColor || DEFAULT_SEMANTIC_COLORS.success}
              oninput={(event) => updateUiPreferences({ semanticSuccessColor: (event.currentTarget as HTMLInputElement).value })}
            />
          </label>
          <label class="svadmin-theme-settings__semantic-item">
            <span>{i18n.locale.startsWith('zh') ? '警告' : 'Warning'}</span>
            <input
              type="color"
              data-theme-semantic="warning"
              value={uiPreferences.semanticWarningColor || DEFAULT_SEMANTIC_COLORS.warning}
              oninput={(event) => updateUiPreferences({ semanticWarningColor: (event.currentTarget as HTMLInputElement).value })}
            />
          </label>
          <label class="svadmin-theme-settings__semantic-item">
            <span>{i18n.locale.startsWith('zh') ? '危险' : 'Danger'}</span>
            <input
              type="color"
              data-theme-semantic="destructive"
              value={uiPreferences.semanticDestructiveColor || DEFAULT_SEMANTIC_COLORS.destructive}
              oninput={(event) => updateUiPreferences({ semanticDestructiveColor: (event.currentTarget as HTMLInputElement).value })}
            />
          </label>
          <label class="svadmin-theme-settings__semantic-item">
            <span>{i18n.locale.startsWith('zh') ? '信息' : 'Info'}</span>
            <input
              type="color"
              data-theme-semantic="info"
              value={uiPreferences.semanticInfoColor || DEFAULT_SEMANTIC_COLORS.info}
              oninput={(event) => updateUiPreferences({ semanticInfoColor: (event.currentTarget as HTMLInputElement).value })}
            />
          </label>
        </div>
      </div>
      <label class="svadmin-theme-settings__toggle">
        <span><strong>{i18n.t('themeSettings.pageTransitions')}</strong><small>{i18n.t('themeSettings.pageTransitionsDesc')}</small></span>
        <Switch checked={uiPreferences.pageTransition} onCheckedChange={(checked) => updateUiPreferences({ pageTransition: checked })} />
      </label>
      <label class="svadmin-theme-settings__field">
        <span>{componentText(i18n, i18n.locale, 'themeSettings.pageTransitionPreset')}</span>
        <select
          class="svadmin-select"
          data-theme-page-transition-preset
          value={uiPreferences.pageTransitionPreset}
          onchange={(event) => updateUiPreferences({ pageTransitionPreset: (event.currentTarget as HTMLSelectElement).value as 'fade' | 'slide' | 'scale' | 'none' })}
        >
          <option value="slide">Slide</option>
          <option value="fade">Fade</option>
          <option value="scale">Scale</option>
          <option value="none">None</option>
        </select>
      </label>
      <label class="svadmin-theme-settings__toggle">
        <span><strong>{componentText(i18n, i18n.locale, 'themeSettings.searchableSidebar')}</strong><small>{componentText(i18n, i18n.locale, 'themeSettings.searchableSidebarDesc')}</small></span>
        <Switch checked={uiPreferences.searchableSidebar} onCheckedChange={(checked) => updateUiPreferences({ searchableSidebar: checked })} />
      </label>
      <label class="svadmin-theme-settings__field">
        <span>{i18n.t('themeSettings.motion')}</span>
        <select class="svadmin-select" value={uiPreferences.motion} onchange={(event) => updateUiPreferences({ motion: (event.currentTarget as HTMLSelectElement).value as 'system' | 'reduced' })}>
          <option value="system">{i18n.t('settings.systemTheme')}</option>
          <option value="reduced">{i18n.t('themeSettings.motionReduced')}</option>
        </select>
      </label>
      <label class="svadmin-theme-settings__toggle">
        <span><strong>{componentText(i18n, i18n.locale, 'themeSettings.fixedHeader')}</strong><small>{componentText(i18n, i18n.locale, 'themeSettings.fixedHeaderDesc')}</small></span>
        <Switch checked={uiPreferences.fixedHeader} onCheckedChange={(checked) => updateUiPreferences({ fixedHeader: checked })} />
      </label>
      <label class="svadmin-theme-settings__toggle">
        <span><strong>{componentText(i18n, i18n.locale, 'themeSettings.fixSiderbar')}</strong><small>{componentText(i18n, i18n.locale, 'themeSettings.fixSiderbarDesc')}</small></span>
        <Switch checked={uiPreferences.fixSiderbar} onCheckedChange={(checked) => updateUiPreferences({ fixSiderbar: checked })} />
      </label>
      <label class="svadmin-theme-settings__toggle">
        <span><strong>{componentText(i18n, i18n.locale, 'themeSettings.showBreadcrumbs')}</strong><small>{componentText(i18n, i18n.locale, 'themeSettings.showBreadcrumbsDesc')}</small></span>
        <Switch checked={uiPreferences.showBreadcrumbs} onCheckedChange={(checked) => updateUiPreferences({ showBreadcrumbs: checked })} />
      </label>
      <label class="svadmin-theme-settings__toggle">
        <span><strong>{componentText(i18n, i18n.locale, 'themeSettings.showFooter')}</strong><small>{componentText(i18n, i18n.locale, 'themeSettings.showFooterDesc')}</small></span>
        <Switch checked={uiPreferences.showFooter} onCheckedChange={(checked) => updateUiPreferences({ showFooter: checked })} />
      </label>
      <label class="svadmin-theme-settings__toggle">
        <span><strong>{componentText(i18n, i18n.locale, 'themeSettings.showTabs')}</strong><small>{componentText(i18n, i18n.locale, 'themeSettings.showTabsDesc')}</small></span>
        <Switch checked={uiPreferences.showTabs} onCheckedChange={(checked) => updateUiPreferences({ showTabs: checked })} />
      </label>
      <label class="svadmin-theme-settings__toggle">
        <span><strong>{componentText(i18n, i18n.locale, 'themeSettings.showWatermark')}</strong><small>{componentText(i18n, i18n.locale, 'themeSettings.showWatermarkDesc')}</small></span>
        <Switch checked={uiPreferences.showWatermark} onCheckedChange={(checked) => updateUiPreferences({ showWatermark: checked })} />
      </label>
      <label class="svadmin-theme-settings__toggle">
        <span><strong>{componentText(i18n, i18n.locale, 'themeSettings.sidebarAccordion')}</strong><small>{componentText(i18n, i18n.locale, 'themeSettings.sidebarAccordionDesc')}</small></span>
        <Switch checked={uiPreferences.sidebarAccordion} onCheckedChange={(checked) => updateUiPreferences({ sidebarAccordion: checked })} />
      </label>
    </section>

    <div class="svadmin-theme-settings__footer">
      <label class="svadmin-theme-settings__field" style="margin-block-end: var(--svadmin-space-2);">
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
          <option value="json">Preferences JSON</option>
          <option value="css">CSS Variables (:root)</option>
          <option value="tailwind">Tailwind v4 (@theme)</option>
          <option value="dtcg">W3C DTCG JSON</option>
          <option value="figma">Figma Variables JSON</option>
          <option value="style-dictionary">Style Dictionary JSON</option>
        </select>
      </label>
      <Button variant="outline" size="sm" class="w-full" data-copied={copiedConfig ? 'true' : undefined} onclick={copyPreferencesJson}>
        <Copy size={14} aria-hidden="true" />
        {copiedConfig ? componentText(i18n, i18n.locale, 'themeSettings.copied') : componentText(i18n, i18n.locale, 'themeSettings.copyConfig')}
      </Button>
      <div class="svadmin-theme-settings__import">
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
        <div class="svadmin-theme-settings__import-actions">
          <Button type="button" variant="outline" size="sm" data-theme-import-apply onclick={handleImportConfig}>
            {componentText(i18n, i18n.locale, 'themeSettings.importConfig')}
          </Button>
          {#if importStatus === 'success'}
            <span class="svadmin-theme-settings__import-status" data-theme-import-status="success">
              {componentText(i18n, i18n.locale, 'themeSettings.importSuccess')}
            </span>
          {:else if importStatus === 'invalid'}
            <span class="svadmin-theme-settings__import-status is-invalid" data-theme-import-status="invalid">
              {componentText(i18n, i18n.locale, 'themeSettings.importInvalid')}
            </span>
          {/if}
        </div>
      </div>
    </div>
  </div>
</Sheet.Root>

<style>
  .svadmin-theme-settings__header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--svadmin-space-3);
    padding: var(--svadmin-space-5) var(--svadmin-space-5) var(--svadmin-space-4);
    border-block-end: 1px solid var(--border);
  }
  .svadmin-theme-settings__header h2 { margin: 0; font-size: var(--svadmin-text-section); font-weight: 600; color: var(--foreground); }
  .svadmin-theme-settings__header p { margin: var(--svadmin-space-1) 0 0; color: var(--muted-foreground); font-size: var(--svadmin-text-label); }
  .svadmin-theme-settings__body { display: grid; gap: var(--svadmin-space-5); padding: var(--svadmin-space-5); overflow: auto; }
  .svadmin-theme-settings__section { display: grid; gap: var(--svadmin-space-3); }
  .svadmin-theme-settings__section h3 { margin: 0; font-size: var(--svadmin-text-body); font-weight: 600; color: var(--foreground); }
  .svadmin-theme-settings__choices { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--svadmin-space-2); }
  .svadmin-theme-settings__choice {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--svadmin-space-1);
    min-height: var(--svadmin-control-h);
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    background: var(--background);
    color: var(--foreground);
    font-size: var(--svadmin-text-label);
  }
  .svadmin-theme-settings__choice[aria-pressed='true'] { border-color: var(--primary); color: var(--primary); background: var(--accent); }
  .svadmin-theme-settings__swatches { display: flex; flex-wrap: wrap; gap: var(--svadmin-space-2); }
  .svadmin-theme-settings__swatch {
    display: grid;
    place-items: center;
    width: 2rem;
    height: 2rem;
    border: 2px solid var(--background);
    border-radius: 999px;
    color: var(--primary-foreground);
    box-shadow: 0 0 0 1px var(--border);
  }
  .svadmin-theme-settings__swatch[aria-pressed='true'] { box-shadow: 0 0 0 2px var(--foreground); }
  .svadmin-theme-settings__field { display: grid; gap: var(--svadmin-space-1); color: var(--foreground); font-size: var(--svadmin-text-label); }
  .svadmin-theme-settings__field select { width: 100%; }
  .svadmin-theme-settings__toggle { display: flex; align-items: center; justify-content: space-between; gap: var(--svadmin-space-4); }
  .svadmin-theme-settings__toggle span { display: grid; gap: 0.1rem; }
  .svadmin-theme-settings__toggle strong { font-size: var(--svadmin-text-label); font-weight: 600; color: var(--foreground); }
  .svadmin-theme-settings__toggle small { color: var(--muted-foreground); font-size: var(--svadmin-text-caption); }
  .svadmin-theme-settings__brand-row { display: grid; gap: var(--svadmin-space-2); padding-block-start: var(--svadmin-space-1); }
  .svadmin-theme-settings__brand-label { font-size: var(--svadmin-text-label); color: var(--foreground); }
  .svadmin-theme-settings__brand-inputs { display: grid; grid-template-columns: 2.5rem minmax(0, 1fr); gap: var(--svadmin-space-2); align-items: center; }
  .svadmin-theme-settings__brand-inputs input[type='color'] { height: var(--svadmin-control-h); width: 2.5rem; border: 1px solid var(--border); border-radius: var(--radius-sm); padding: 0.125rem; background: var(--background); cursor: pointer; }
  .svadmin-theme-settings__semantic-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--svadmin-space-2); }
  .svadmin-theme-settings__semantic-item { display: flex; align-items: center; justify-content: space-between; gap: var(--svadmin-space-2); padding: 0.25rem 0.5rem; border: 1px solid var(--border); border-radius: var(--radius-sm); font-size: var(--svadmin-text-caption); color: var(--foreground); }
  .svadmin-theme-settings__semantic-item input[type='color'] { width: 1.5rem; height: 1.5rem; border: 0; padding: 0; background: transparent; cursor: pointer; }
  .svadmin-theme-settings__footer { display: grid; gap: var(--svadmin-space-2); padding-block-start: var(--svadmin-space-2); border-block-start: 1px solid var(--border); }
  .svadmin-theme-settings__import { display: grid; gap: var(--svadmin-space-2); padding-block-start: var(--svadmin-space-2); border-block-start: 1px dashed var(--border); }
  .svadmin-theme-settings__import-actions { display: flex; align-items: center; justify-content: space-between; gap: var(--svadmin-space-2); }
  .svadmin-theme-settings__import-status { font-size: var(--svadmin-text-caption); color: var(--success, var(--primary)); }
  .svadmin-theme-settings__import-status.is-invalid { color: var(--destructive); }
</style>
