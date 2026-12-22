<script lang="ts">
  import { Download, FileUp, Layers } from '@lucide/svelte';
  import {
    exportFigmaVariablesDualMode,
    importFigmaVariablesDualMode,
  } from '../figma-variables-bridge.js';
  import {
    buildBrowserThemePackageFiles,
    computeFiveStatePreviewMatrix,
  } from '../theme-package-bundler.js';
  import type { ThemeTokenExportInput } from '../theme-token-export.js';
  import { DEFAULT_THEME_STUDIO_SEED } from './theme-studio-presets.js';

  interface Props {
    brandColor?: string;
    darkMode?: boolean;
    borderRadiusPx?: number;
    fontSizePx?: number;
    semanticSuccessColor?: string;
    semanticWarningColor?: string;
    semanticDestructiveColor?: string;
    semanticInfoColor?: string;
    onApplyImportedTokens?: (patch: Partial<ThemeTokenExportInput>) => void;
  }

  let {
    brandColor = DEFAULT_THEME_STUDIO_SEED,
    darkMode = false,
    borderRadiusPx = 6,
    fontSizePx = 14,
    semanticSuccessColor,
    semanticWarningColor,
    semanticDestructiveColor,
    semanticInfoColor,
    onApplyImportedTokens,
  }: Props = $props();

  let themeSlug = $state('enterprise-brand');
  let figmaStatus = $state<'idle' | 'exported' | 'imported' | 'error'>('idle');
  let lastExportedBundleJson = $state('');

  const exportInput = $derived<ThemeTokenExportInput>({
    customBrandColor: brandColor,
    borderRadiusPx,
    fontSizePx,
    ...(semanticSuccessColor ? { semanticSuccessColor } : {}),
    ...(semanticWarningColor ? { semanticWarningColor } : {}),
    ...(semanticDestructiveColor ? { semanticDestructiveColor } : {}),
    ...(semanticInfoColor ? { semanticInfoColor } : {}),
  });

  const matrix = $derived(computeFiveStatePreviewMatrix(brandColor, darkMode));

  function triggerBrowserDownload(filename: string, content: string): void {
    if (typeof document === 'undefined' || typeof Blob === 'undefined') return;
    try {
      const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = filename;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch {
      // ignore download errors in headless test runners
    }
  }

  async function handleExportFigmaDualMode(): Promise<void> {
    const doc = exportFigmaVariablesDualMode(exportInput, {
      collectionName: `SVAdmin (${themeSlug})`,
    });
    const text = JSON.stringify(doc, null, 2);
    lastExportedBundleJson = text;
    figmaStatus = 'exported';
    triggerBrowserDownload(`${themeSlug}.figma-variables.json`, text);
    try {
      await globalThis.navigator?.clipboard?.writeText(text);
    } catch {
      // clipboard unavailable
    }
  }

  async function handleImportFigmaFile(event: Event): Promise<void> {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const raw = await file.text();
      const imported = importFigmaVariablesDualMode(raw);
      onApplyImportedTokens?.(imported.light.themeInput);
      figmaStatus = 'imported';
    } catch {
      figmaStatus = 'error';
    } finally {
      input.value = '';
    }
  }

  async function handleExportThemePackage(): Promise<void> {
    const bundle = buildBrowserThemePackageFiles(exportInput, { slug: themeSlug });
    const payload = JSON.stringify(bundle, null, 2);
    lastExportedBundleJson = payload;
    figmaStatus = 'exported';
    triggerBrowserDownload(`svadmin-theme-${themeSlug}.bundle.json`, payload);
    try {
      await globalThis.navigator?.clipboard?.writeText(payload);
    } catch {
      // clipboard unavailable
    }
  }
</script>

<section
  class="svadmin-designlab"
  data-testid="theme-designlab-panel"
  data-svadmin-component="ThemeDesignLabPanel"
>
  <header class="svadmin-designlab__head">
    <span class="svadmin-designlab__title">
      <Layers size={14} aria-hidden="true" />
      DesignLab · 5-State & Elevation Studio
    </span>
    <span class="svadmin-designlab__seed">{matrix.brandColor}</span>
  </header>

  <div class="svadmin-designlab__matrix" role="region" aria-label="Component 5-state pseudo-state preview" data-testid="designlab-five-state-matrix">
    {#each matrix.states as item (item.state)}
      <div class="svadmin-designlab__state-card" data-pseudo-state={item.state}>
        <span class="svadmin-designlab__state-label">{item.label}</span>
        <span
          class="svadmin-designlab__demo-btn"
          style:background-color={item.buttonBg}
          style:color={item.buttonColor}
          style:border-color={item.buttonBorder}
          style:box-shadow={item.buttonRing !== 'transparent' ? `0 0 0 2px ${item.buttonRing}` : 'none'}
          style:opacity={item.opacity}
          style:border-radius="{borderRadiusPx}px"
        >
          Action
        </span>
        <span
          class="svadmin-designlab__demo-input"
          style:background-color={item.inputBg}
          style:border-color={item.inputBorder}
          style:box-shadow={item.buttonRing !== 'transparent' ? `0 0 0 2px ${item.buttonRing}` : 'none'}
          style:opacity={item.opacity}
          style:border-radius="{borderRadiusPx}px"
        >
          Field
        </span>
      </div>
    {/each}
  </div>

  <div class="svadmin-designlab__elevations" role="region" aria-label="5-tier surface elevation scale" data-testid="designlab-elevation-strip">
    {#each matrix.elevations as layer (layer.tier)}
      {@const activeHex = darkMode ? layer.darkHex : layer.lightHex}
      <div
        class="svadmin-designlab__elev-cell"
        data-elevation-tier={layer.tier}
        style:background-color={activeHex}
        title={`${layer.tier} (${layer.role}): ${activeHex}`}
      >
        <strong>{layer.tier}</strong>
        <small>{activeHex}</small>
      </div>
    {/each}
  </div>

  <div class="svadmin-designlab__pipeline">
    <label class="svadmin-designlab__slug-row">
      <span>@svadmin-themes/</span>
      <input
        type="text"
        class="svadmin-input"
        aria-label="Theme package slug"
        data-testid="designlab-theme-slug"
        bind:value={themeSlug}
      />
    </label>
    <div class="svadmin-designlab__actions">
      <button
        type="button"
        class="svadmin-designlab__btn"
        data-testid="figma-variables-export"
        onclick={() => void handleExportFigmaDualMode()}
      >
        <Download size={13} aria-hidden="true" />
        Figma Dual-Mode
      </button>
      <label class="svadmin-designlab__btn">
        <input
          type="file"
          accept=".json,application/json"
          class="sr-only"
          aria-label="Import Figma Variables JSON"
          data-testid="figma-variables-import-input"
          onchange={(e) => void handleImportFigmaFile(e)}
        />
        <FileUp size={13} aria-hidden="true" />
        Import Figma
      </label>
      <button
        type="button"
        class="svadmin-designlab__btn svadmin-designlab__btn--primary"
        data-testid="theme-pkg-browser-export"
        onclick={() => void handleExportThemePackage()}
      >
        <Download size={13} aria-hidden="true" />
        Pack Theme
      </button>
    </div>
    {#if figmaStatus !== 'idle'}
      <p
        class="svadmin-designlab__status"
        data-testid="designlab-pipeline-status"
        data-pipeline-status={figmaStatus}
        data-bundle-bytes={lastExportedBundleJson.length}
      >
        {#if figmaStatus === 'exported'}
          Exported Dual-Mode bundle ({lastExportedBundleJson.length} bytes).
        {:else if figmaStatus === 'imported'}
          Applied Dual-Mode Figma Variables to live workspace.
        {:else}
          Invalid Figma Variables JSON payload.
        {/if}
      </p>
    {/if}
  </div>
</section>

<style>
  .svadmin-designlab { display: grid; gap: 0.625rem; padding: 0.75rem; border: 1px solid var(--border); border-radius: var(--radius-md, 0.375rem); background: var(--card, var(--background)); }
  .svadmin-designlab__head { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; font-size: 0.75rem; }
  .svadmin-designlab__title { display: inline-flex; align-items: center; gap: 0.375rem; font-weight: 600; color: var(--foreground); }
  .svadmin-designlab__seed { font-family: ui-monospace, monospace; font-size: 0.6875rem; color: var(--muted-foreground); }
  .svadmin-designlab__matrix { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 0.375rem; }
  .svadmin-designlab__state-card { display: grid; gap: 0.25rem; padding: 0.375rem 0.25rem; border: 1px solid var(--border); border-radius: var(--radius-sm, 0.25rem); background: var(--background); text-align: center; }
  .svadmin-designlab__state-label { font-size: 0.625rem; color: var(--muted-foreground); font-weight: 500; }
  .svadmin-designlab__demo-btn { display: inline-block; padding: 0.1875rem 0.25rem; border: 1px solid transparent; font-size: 0.625rem; font-weight: 600; line-height: 1.2; }
  .svadmin-designlab__demo-input { display: inline-block; padding: 0.125rem 0.25rem; border: 1px solid var(--border); font-size: 0.625rem; color: var(--muted-foreground); line-height: 1.2; }
  .svadmin-designlab__elevations { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 0.25rem; }
  .svadmin-designlab__elev-cell { display: grid; gap: 0.125rem; padding: 0.25rem; border: 1px solid var(--border); border-radius: var(--radius-sm, 0.25rem); text-align: center; font-size: 0.625rem; color: var(--foreground); }
  .svadmin-designlab__elev-cell small { font-family: ui-monospace, monospace; font-size: 0.5625rem; opacity: 0.8; }
  .svadmin-designlab__pipeline { display: grid; gap: 0.375rem; }
  .svadmin-designlab__slug-row { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 0.25rem; font-family: ui-monospace, monospace; font-size: 0.6875rem; color: var(--muted-foreground); }
  .svadmin-designlab__actions { display: flex; flex-wrap: wrap; gap: 0.375rem; }
  .svadmin-designlab__btn { display: inline-flex; align-items: center; justify-content: center; gap: 0.25rem; flex: 1 1 auto; min-height: 1.75rem; padding: 0 0.5rem; border: 1px solid var(--border); border-radius: var(--radius-sm, 0.25rem); background: var(--background); color: var(--foreground); font-size: 0.6875rem; font-weight: 500; cursor: pointer; }
  .svadmin-designlab__btn--primary { border-color: var(--primary); background: var(--primary); color: var(--primary-foreground); }
  .svadmin-designlab__status { margin: 0; font-size: 0.6875rem; color: var(--primary); }
</style>
