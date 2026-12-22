<script lang="ts">
  import { Download, FileUp, Layers, ShieldCheck } from '@lucide/svelte';
  import {
    exportFigmaVariablesDualMode,
    importFigmaVariablesDualMode,
  } from '../figma-variables-bridge.js';
  import {
    CONTRAST_REFERENCE_BG_DARK,
    CONTRAST_REFERENCE_BG_LIGHT,
    auditColorPairContrast,
    auditTenStepRampContrast,
    clampOklchForTargetContrast,
    selectOptimalContrastForeground,
  } from '../theme-contrast-guard.js';
  import {
    buildBrowserThemePackageFiles,
    computeFiveStatePreviewMatrix,
  } from '../theme-package-bundler.js';
  import {
    deriveThemeTokens,
    type ComponentSeedInput,
    type ThemeAlgorithmName,
  } from '../theme-token-algorithm.js';
  import {
    deriveDarkSafeChartCategoricalPalette,
    exportW3cDtcgTokens,
    importW3cDtcgTokens,
  } from '../theme-dtcg-tokens.js';
  import type { ThemeTokenExportInput } from '../theme-token-export.js';
  import { DEFAULT_THEME_STUDIO_SEED } from './theme-studio-presets.js';

  interface Props {
    brandColor?: string;
    darkMode?: boolean;
    compactMode?: boolean;
    autoClampContrast?: boolean;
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
    compactMode = false,
    autoClampContrast: autoClampProp = false,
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
  let autoClampLocal = $state<boolean | undefined>(undefined);
  const autoClamp = $derived(autoClampLocal ?? autoClampProp);

  const OVERRIDE_COMPONENTS = ['Button', 'Input', 'Table', 'Card'] as const;
  type OverrideComponentName = (typeof OVERRIDE_COMPONENTS)[number];
  let selectedComponent = $state<OverrideComponentName>('Button');
  let componentOverrides = $state<Record<string, { colorPrimary?: string; borderRadiusPx?: number }>>({});

  const LIVE_SANDBOX_TEMPLATES = ['dashboard', 'table-crud', 'form', 'copilot'] as const;
  type LiveSandboxTemplateId = (typeof LIVE_SANDBOX_TEMPLATES)[number];
  let activeSandboxTemplate = $state<LiveSandboxTemplateId>('dashboard');

  const effectiveBrandHex = $derived.by(() => {
    const normalized = /^#[0-9a-fA-F]{6}$/u.test(brandColor.trim()) ? brandColor.trim() : DEFAULT_THEME_STUDIO_SEED;
    if (!autoClamp) return normalized;
    return clampOklchForTargetContrast(
      normalized,
      darkMode ? CONTRAST_REFERENCE_BG_DARK : CONTRAST_REFERENCE_BG_LIGHT,
      4.5,
    ).hex;
  });

  const activeAlgorithms = $derived<ThemeAlgorithmName[]>([
    'default',
    ...(darkMode ? (['dark'] as const) : []),
    ...(compactMode ? (['compact'] as const) : []),
  ]);

  const componentSeedsMap = $derived.by<Record<string, ComponentSeedInput>>(() => {
    const out: Record<string, ComponentSeedInput> = {};
    for (const [comp, cfg] of Object.entries(componentOverrides)) {
      if (cfg.colorPrimary || cfg.borderRadiusPx !== undefined) {
        out[comp] = {
          ...(cfg.colorPrimary ? { colorPrimary: cfg.colorPrimary, algorithm: true } : {}),
          ...(cfg.borderRadiusPx !== undefined ? { borderRadiusPx: cfg.borderRadiusPx } : {}),
        };
      }
    }
    return out;
  });

  const derivedTokens = $derived(
    deriveThemeTokens(
      { colorPrimary: effectiveBrandHex, borderRadiusPx, fontSizePx },
      { algorithms: activeAlgorithms, componentSeeds: componentSeedsMap, autoClampContrast: autoClamp },
    ),
  );

  const splitPreviewScopes = $derived([
    { id: 'light', label: 'Light', tokens: deriveThemeTokens({ colorPrimary: effectiveBrandHex, borderRadiusPx, fontSizePx }, { algorithms: ['default'], componentSeeds: componentSeedsMap, autoClampContrast: autoClamp }), compact: false, dark: false },
    { id: 'dark', label: 'Dark', tokens: deriveThemeTokens({ colorPrimary: effectiveBrandHex, borderRadiusPx, fontSizePx }, { algorithms: ['default', 'dark'], componentSeeds: componentSeedsMap, autoClampContrast: autoClamp }), compact: false, dark: true },
    { id: 'compact', label: 'Compact', tokens: deriveThemeTokens({ colorPrimary: effectiveBrandHex, borderRadiusPx, fontSizePx }, { algorithms: ['default', 'compact'], componentSeeds: componentSeedsMap, autoClampContrast: autoClamp }), compact: true, dark: false },
  ] as const);

  const primaryBtnAudit = $derived(
    auditColorPairContrast(selectOptimalContrastForeground(derivedTokens.aliases['--primary'] ?? effectiveBrandHex), derivedTokens.aliases['--primary'] ?? effectiveBrandHex),
  );
  const rampAudit = $derived(auditTenStepRampContrast(derivedTokens.ramps.primary, { dark: darkMode }));

  const exportInput = $derived<ThemeTokenExportInput>({
    customBrandColor: effectiveBrandHex,
    borderRadiusPx,
    fontSizePx,
    ...(semanticSuccessColor ? { semanticSuccessColor } : {}),
    ...(semanticWarningColor ? { semanticWarningColor } : {}),
    ...(semanticDestructiveColor ? { semanticDestructiveColor } : {}),
    ...(semanticInfoColor ? { semanticInfoColor } : {}),
  });

  const matrix = $derived(computeFiveStatePreviewMatrix(effectiveBrandHex, darkMode));
  const chartApcaPalette = $derived(deriveDarkSafeChartCategoricalPalette(effectiveBrandHex, 8));

  async function handleExportDtcgTokens(): Promise<void> {
    const doc = exportW3cDtcgTokens(exportInput, {
      darkMode,
      collectionName: `SVAdmin (${themeSlug})`,
    });
    const text = JSON.stringify(doc, null, 2);
    lastExportedBundleJson = text;
    figmaStatus = 'exported';
    triggerBrowserDownload(`${themeSlug}.tokens.json`, text);
    try {
      await globalThis.navigator?.clipboard?.writeText(text);
    } catch {
      // clipboard unavailable
    }
  }

  async function handleImportDtcgFile(event: Event): Promise<void> {
    const input = event.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const raw = await file.text();
      const imported = importW3cDtcgTokens(raw);
      onApplyImportedTokens?.(imported.themeInput);
      figmaStatus = 'imported';
    } catch {
      figmaStatus = 'error';
    } finally {
      input.value = '';
    }
  }

  function updateSelectedComponentSeed(patch: { colorPrimary?: string; borderRadiusPx?: number }): void {
    const cur = componentOverrides[selectedComponent] ?? {};
    const next = { ...cur, ...patch };
    if (!next.colorPrimary) delete next.colorPrimary;
    if (next.borderRadiusPx === undefined || Number.isNaN(next.borderRadiusPx)) delete next.borderRadiusPx;
    componentOverrides = { ...componentOverrides, [selectedComponent]: next };
  }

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
    const enriched = {
      ...bundle,
      componentOverrides: derivedTokens.componentVars,
      densityStepPx: derivedTokens.sizeStepPx,
      contrastGuard: {
        autoClamp,
        primaryWcagRatio: primaryBtnAudit.wcagRatio,
        primaryWcagGrade: primaryBtnAudit.wcagGrade,
        primaryApcaLc: primaryBtnAudit.apcaLc,
      },
    };
    const payload = JSON.stringify(enriched, null, 2);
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
      DesignLab · OKLCH Contrast & Elevation Studio
    </span>
    <span class="svadmin-designlab__seed" data-testid="designlab-active-seed">
      {matrix.brandColor} · {primaryBtnAudit.wcagRatio}:1 ({primaryBtnAudit.wcagGrade} / Lc {primaryBtnAudit.apcaLc})
    </span>
  </header>

  <div class="svadmin-designlab__guard-bar" data-testid="designlab-contrast-guard">
    <span class="svadmin-designlab__guard-badge" data-grade={primaryBtnAudit.wcagGrade}>
      <ShieldCheck size={12} aria-hidden="true" />
      WCAG {primaryBtnAudit.wcagGrade} ({primaryBtnAudit.wcagRatio}:1) · step={derivedTokens.sizeStepPx}px
    </span>
    <label class="svadmin-designlab__clamp-toggle">
      <input
        type="checkbox"
        checked={autoClamp}
        data-testid="designlab-autoclamp-checkbox"
        onchange={(e) => { autoClampLocal = (e.currentTarget as HTMLInputElement).checked; }}
      />
      <span>OKLCH 自动对比度钳制 (≥4.5:1)</span>
    </label>
  </div>

  <div class="svadmin-designlab__ramp" role="region" aria-label="10-step perceptual ramp contrast audit" data-testid="designlab-contrast-ramp">
    {#each rampAudit as stepItem (stepItem.step)}
      <div
        class="svadmin-designlab__ramp-cell"
        data-ramp-step={stepItem.step}
        data-wcag-grade={stepItem.wcagGrade}
        style:background-color={stepItem.swatchHex}
        style:color={selectOptimalContrastForeground(stepItem.swatchHex)}
        title={`Step ${stepItem.step} (${stepItem.swatchHex}): WCAG ${stepItem.wcagRatio}:1 (${stepItem.wcagGrade}), APCA Lc ${stepItem.apcaLc}`}
      >
        <strong>{stepItem.step}</strong>
        <small>{stepItem.wcagGrade === 'AA-large' ? 'AA+' : stepItem.wcagGrade}</small>
      </div>
    {/each}
  </div>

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
    {#each [1, 2, 3, 4, 5] as tier (tier)}
      {@const activeHex = derivedTokens.aliases[`--svadmin-bg-${tier}`] ?? derivedTokens.aliases['--background'] ?? DEFAULT_THEME_STUDIO_SEED}
      <div
        class="svadmin-designlab__elev-cell"
        data-elevation-tier={`bg-${tier}`}
        style:background-color={activeHex}
        style:color={selectOptimalContrastForeground(activeHex)}
        title={`--svadmin-bg-${tier}: ${activeHex}`}
      >
        <strong>bg-{tier}</strong>
        <small>{activeHex}</small>
      </div>
    {/each}
  </div>

  <div class="svadmin-designlab__comp-override" data-testid="designlab-component-overrides">
    <div class="svadmin-designlab__comp-tabs">
      {#each OVERRIDE_COMPONENTS as comp (comp)}
        <button
          type="button"
          class="svadmin-designlab__comp-tab {selectedComponent === comp ? 'is-active' : ''}"
          data-testid="designlab-comp-tab-{comp}"
          onclick={() => { selectedComponent = comp; }}
        >
          {comp}
          {#if componentOverrides[comp]?.colorPrimary || componentOverrides[comp]?.borderRadiusPx !== undefined}*{/if}
        </button>
      {/each}
    </div>
    <div class="svadmin-designlab__comp-fields">
      <label class="svadmin-designlab__comp-field">
        <span>{selectedComponent} 主色</span>
        <input
          type="text"
          class="svadmin-input"
          placeholder={effectiveBrandHex}
          data-testid="designlab-comp-color-input"
          value={componentOverrides[selectedComponent]?.colorPrimary ?? ''}
          oninput={(e) => {
            const v = (e.currentTarget as HTMLInputElement).value.trim();
            if (!v) updateSelectedComponentSeed({ colorPrimary: '' });
            else if (/^#[0-9a-fA-F]{6}$/u.test(v)) updateSelectedComponentSeed({ colorPrimary: v });
          }}
        />
      </label>
      <label class="svadmin-designlab__comp-field">
        <span>{selectedComponent} 圆角(px)</span>
        <input
          type="number"
          min="0"
          max="24"
          class="svadmin-input"
          placeholder={String(borderRadiusPx)}
          data-testid="designlab-comp-radius-input"
          value={componentOverrides[selectedComponent]?.borderRadiusPx ?? ''}
          oninput={(e) => {
            const raw = (e.currentTarget as HTMLInputElement).value.trim();
            updateSelectedComponentSeed({ borderRadiusPx: raw === '' ? Number.NaN : Number(raw) });
          }}
        />
      </label>
    </div>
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
      <button
        type="button"
        class="svadmin-designlab__btn"
        data-testid="dtcg-tokens-export"
        onclick={() => void handleExportDtcgTokens()}
      >
        <Download size={13} aria-hidden="true" />
        W3C DTCG
      </button>
      <label class="svadmin-designlab__btn">
        <input
          type="file"
          accept=".json,application/json"
          class="sr-only"
          aria-label="Import W3C DTCG tokens.json"
          data-testid="dtcg-tokens-import-input"
          onchange={(e) => void handleImportDtcgFile(e)}
        />
        <FileUp size={13} aria-hidden="true" />
        Import DTCG
      </label>
    </div>
    <div class="svadmin-designlab__elevations" role="region" aria-label="Dark-mode APCA perceptual chart categorical palette" data-testid="designlab-chart-apca-strip">
      {#each chartApcaPalette.audits.slice(0, 5) as item (item.index)}
        <div
          class="svadmin-designlab__elev-cell"
          data-chart-series-index={item.index}
          data-dark-apca-lc={item.darkApcaLc}
          style:background-color={item.darkSurfaceHex}
          style:color={item.darkHex}
          style:border-color={item.darkHex}
          title={`Series ${item.index}: Light ${item.lightHex} / Dark ${item.darkHex} (APCA Lc ${item.darkApcaLc})`}
        >
          <strong>C{item.index}</strong>
          <small>Lc {Math.abs(item.darkApcaLc)}</small>
        </div>
      {/each}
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

  <div class="svadmin-designlab__sandbox" data-testid="designlab-live-page-sandbox" data-active-template={activeSandboxTemplate}>
    <div class="svadmin-designlab__sandbox-head">
      <span class="svadmin-designlab__state-label">Live Multi-Template Split Sandbox (Light / Dark / Compact)</span>
      <div class="svadmin-designlab__comp-tabs" role="tablist" aria-label="Live template preview">
        {#each LIVE_SANDBOX_TEMPLATES as tpl (tpl)}
          <button
            type="button"
            role="tab"
            aria-selected={activeSandboxTemplate === tpl}
            class="svadmin-designlab__comp-tab"
            class:is-active={activeSandboxTemplate === tpl}
            data-testid="designlab-template-tab-{tpl}"
            onclick={() => { activeSandboxTemplate = tpl; }}
          >{tpl}</button>
        {/each}
      </div>
    </div>
    <div class="svadmin-designlab__sandbox-grid">
      {#each splitPreviewScopes as scope (scope.id)}
        {@const primaryHex = scope.tokens.aliases['--primary'] ?? effectiveBrandHex}
        {@const primaryFg = selectOptimalContrastForeground(primaryHex)}
        {@const bgHex = scope.tokens.aliases['--background'] ?? effectiveBrandHex}
        {@const surfaceHex = scope.tokens.aliases['--card'] ?? bgHex}
        {@const textHex = scope.tokens.aliases['--foreground'] ?? bgHex}
        {@const borderHex = scope.tokens.aliases['--border'] ?? bgHex}
        {@const padRem = scope.compact ? '0.35rem' : '0.55rem'}
        <div
          class="svadmin-designlab__sandbox-pane"
          data-testid="designlab-sandbox-pane-{scope.id}"
          data-scope-mode={scope.id}
          style="background:{bgHex};color:{textHex};border-color:{borderHex};border-radius:{borderRadiusPx}px;padding:{padRem};font-size:{Math.max(10, (scope.compact ? fontSizePx - 2 : fontSizePx) - 2)}px;"
        >
          <div class="svadmin-designlab__pane-head" style="border-bottom:1px solid {borderHex};">
            <strong>{scope.label}</strong>
            <span style="color:{primaryHex};font-family:ui-monospace,monospace;">{primaryHex}</span>
          </div>
          {#if activeSandboxTemplate === 'dashboard'}
            <div class="svadmin-designlab__mini-kpis">
              <div style="background:{surfaceHex};border:1px solid {borderHex};border-radius:{Math.max(2, borderRadiusPx - 2)}px;padding:{padRem};">
                <div style="opacity:0.7;">MRR</div>
                <strong style="color:{primaryHex};">$128.4k</strong>
              </div>
              <div style="background:{surfaceHex};border:1px solid {borderHex};border-radius:{Math.max(2, borderRadiusPx - 2)}px;padding:{padRem};">
                <div style="opacity:0.7;">SLA</div>
                <strong>99.98%</strong>
              </div>
            </div>
          {:else if activeSandboxTemplate === 'table-crud'}
            <div class="svadmin-designlab__mini-table" style="border:1px solid {borderHex};border-radius:{Math.max(2, borderRadiusPx - 2)}px;">
              <div class="svadmin-designlab__mini-row" style="background:{surfaceHex};border-bottom:1px solid {borderHex};font-weight:600;"><span>Order</span><span>Status</span></div>
              <div class="svadmin-designlab__mini-row"><span>#ORD-901</span><span style="color:{primaryHex};">Active</span></div>
              <div class="svadmin-designlab__mini-row"><span>#ORD-902</span><span>Queued</span></div>
            </div>
          {:else if activeSandboxTemplate === 'form'}
            <div class="svadmin-designlab__mini-form">
              <div style="border:1px solid {borderHex};background:{surfaceHex};border-radius:{Math.max(2, borderRadiusPx - 2)}px;padding:0.2rem 0.35rem;">tenant-prod-01</div>
              <span style="display:inline-block;text-align:center;background:{primaryHex};color:{primaryFg};border-radius:{Math.max(2, borderRadiusPx - 2)}px;padding:0.2rem 0.4rem;font-weight:600;">Submit</span>
            </div>
          {:else}
            <div class="svadmin-designlab__mini-copilot">
              <div style="background:{surfaceHex};border:1px solid {borderHex};border-radius:{Math.max(2, borderRadiusPx - 2)}px;padding:0.25rem 0.35rem;">Analyze Q4 margin drift</div>
              <div style="border-left:2px solid {primaryHex};padding-left:0.35rem;opacity:0.9;">Generated 3 live KPI widgets</div>
            </div>
          {/if}
        </div>
      {/each}
    </div>
  </div>
</section>

<style>
  .svadmin-designlab { display: grid; gap: 0.5rem; padding: 0.75rem; border: 1px solid var(--border); border-radius: var(--radius-md, 0.375rem); background: var(--card, var(--background)); }
  .svadmin-designlab__head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem; font-size: 0.75rem; }
  .svadmin-designlab__title { display: inline-flex; align-items: center; gap: 0.375rem; font-weight: 600; color: var(--foreground); }
  .svadmin-designlab__seed { font-family: ui-monospace, monospace; font-size: 0.6875rem; color: var(--muted-foreground); }
  .svadmin-designlab__guard-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.375rem; padding: 0.25rem 0.5rem; border: 1px solid var(--border); border-radius: var(--radius-sm, 0.25rem); background: var(--background); font-size: 0.6875rem; }
  .svadmin-designlab__guard-badge { display: inline-flex; align-items: center; gap: 0.25rem; font-family: ui-monospace, monospace; font-weight: 600; color: var(--foreground); }
  .svadmin-designlab__guard-badge[data-grade="FAIL"] { color: var(--destructive); }
  .svadmin-designlab__clamp-toggle { display: inline-flex; align-items: center; gap: 0.3rem; cursor: pointer; color: var(--muted-foreground); }
  .svadmin-designlab__ramp { display: grid; grid-template-columns: repeat(10, minmax(0, 1fr)); gap: 0.1875rem; }
  .svadmin-designlab__ramp-cell { display: grid; place-items: center; padding: 0.2rem 0.1rem; border-radius: 0.2rem; font-family: ui-monospace, monospace; font-size: 0.5625rem; line-height: 1.1; }
  .svadmin-designlab__matrix { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 0.375rem; }
  .svadmin-designlab__state-card { display: grid; gap: 0.25rem; padding: 0.375rem 0.25rem; border: 1px solid var(--border); border-radius: var(--radius-sm, 0.25rem); background: var(--background); text-align: center; }
  .svadmin-designlab__state-label { font-size: 0.625rem; color: var(--muted-foreground); font-weight: 500; }
  .svadmin-designlab__demo-btn { display: inline-block; padding: 0.1875rem 0.25rem; border: 1px solid transparent; font-size: 0.625rem; font-weight: 600; line-height: 1.2; }
  .svadmin-designlab__demo-input { display: inline-block; padding: 0.125rem 0.25rem; border: 1px solid var(--border); font-size: 0.625rem; color: var(--muted-foreground); line-height: 1.2; }
  .svadmin-designlab__elevations { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 0.25rem; }
  .svadmin-designlab__elev-cell { display: grid; gap: 0.125rem; padding: 0.25rem; border: 1px solid var(--border); border-radius: var(--radius-sm, 0.25rem); text-align: center; font-size: 0.625rem; color: var(--foreground); }
  .svadmin-designlab__elev-cell small { font-family: ui-monospace, monospace; font-size: 0.5625rem; opacity: 0.8; }
  .svadmin-designlab__comp-override { display: grid; gap: 0.375rem; padding: 0.375rem 0.5rem; border: 1px dashed var(--border); border-radius: var(--radius-sm, 0.25rem); }
  .svadmin-designlab__comp-tabs { display: flex; gap: 0.25rem; }
  .svadmin-designlab__comp-tab { padding: 0.15rem 0.45rem; border: 1px solid var(--border); border-radius: 0.25rem; background: var(--background); color: var(--muted-foreground); font-size: 0.625rem; cursor: pointer; }
  .svadmin-designlab__comp-tab.is-active { border-color: var(--primary); color: var(--primary); font-weight: 600; }
  .svadmin-designlab__comp-fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.375rem; }
  .svadmin-designlab__comp-field { display: grid; gap: 0.15rem; font-size: 0.625rem; color: var(--muted-foreground); }
  .svadmin-designlab__pipeline { display: grid; gap: 0.375rem; }
  .svadmin-designlab__slug-row { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 0.25rem; font-family: ui-monospace, monospace; font-size: 0.6875rem; color: var(--muted-foreground); }
  .svadmin-designlab__actions { display: flex; flex-wrap: wrap; gap: 0.375rem; }
  .svadmin-designlab__btn { display: inline-flex; align-items: center; justify-content: center; gap: 0.25rem; flex: 1 1 auto; min-height: 1.75rem; padding: 0 0.5rem; border: 1px solid var(--border); border-radius: var(--radius-sm, 0.25rem); background: var(--background); color: var(--foreground); font-size: 0.6875rem; font-weight: 500; cursor: pointer; }
  .svadmin-designlab__btn--primary { border-color: var(--primary); background: var(--primary); color: var(--primary-foreground); }
  .svadmin-designlab__status { margin: 0; font-size: 0.6875rem; color: var(--primary); }
  .svadmin-designlab__sandbox { display: grid; gap: 0.375rem; padding-top: 0.375rem; border-top: 1px solid var(--border); }
  .svadmin-designlab__sandbox-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.375rem; }
  .svadmin-designlab__sandbox-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.375rem; }
  .svadmin-designlab__sandbox-pane { display: grid; gap: 0.35rem; border: 1px solid var(--border); min-width: 0; }
  .svadmin-designlab__pane-head { display: flex; align-items: center; justify-content: space-between; padding-bottom: 0.2rem; font-size: 0.625rem; }
  .svadmin-designlab__mini-kpis { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.25rem; }
  .svadmin-designlab__mini-table, .svadmin-designlab__mini-form, .svadmin-designlab__mini-copilot { display: grid; gap: 0.25rem; }
  .svadmin-designlab__mini-row { display: flex; justify-content: space-between; padding: 0.18rem 0.35rem; }
</style>
