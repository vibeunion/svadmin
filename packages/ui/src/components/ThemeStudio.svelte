<script lang="ts">
  import {
    exportAlgorithmicThemeDtcgJson,
    exportAlgorithmicThemeTailwindV4Css,
    parseDtcgAlgorithmicSeed,
    synthesizeAlgorithmicTheme,
    type ThemeDensityAlgorithm,
  } from '@svadmin/core/color-algorithm';
  import {
    DEFAULT_THEME_STUDIO_SEED,
    THEME_STUDIO_PRESETS,
  } from './theme-studio-presets.js';

  export interface ThemeStudioProps {
    initialSeedColor?: string | undefined;
    initialName?: string | undefined;
    initialDensity?: ThemeDensityAlgorithm | undefined;
    initialRadiusPx?: number | undefined;
    initialNeutralTint?: number | undefined;
    locale?: 'zh-CN' | 'en-US' | string | undefined;
    onApplyVariables?: ((variables: Readonly<Record<string, string>>, mode: 'light' | 'dark') => void) | undefined;
  }

  let {
    initialSeedColor = DEFAULT_THEME_STUDIO_SEED,
    initialName = 'enterprise-cobalt',
    initialDensity = 'default',
    initialRadiusPx = 6,
    initialNeutralTint = 0.012,
    locale = 'zh-CN',
    onApplyVariables,
  }: ThemeStudioProps = $props();

  const isZh = $derived(String(locale).toLowerCase().startsWith('zh'));

  const PRESETS = THEME_STUDIO_PRESETS;

  // svelte-ignore state_referenced_locally
  let seedColor = $state(initialSeedColor);
  // svelte-ignore state_referenced_locally
  let themeName = $state(initialName);
  // svelte-ignore state_referenced_locally
  let density = $state<ThemeDensityAlgorithm>(initialDensity);
  // svelte-ignore state_referenced_locally
  let radiusPx = $state(initialRadiusPx);
  // svelte-ignore state_referenced_locally
  let neutralTint = $state(initialNeutralTint);
  let previewMode = $state<'light' | 'dark'>('light');
  let activeExportTab = $state<'tailwind' | 'dtcg'>('tailwind');
  let copiedFeedback = $state(false);
  let importError = $state<string | null>(null);

  const synthesized = $derived.by(() => {
    try {
      return synthesizeAlgorithmicTheme({
        name: themeName,
        seedColor,
        density,
        radiusPx,
        neutralTint,
      });
    } catch {
      return synthesizeAlgorithmicTheme({
        name: 'fallback',
        seedColor: DEFAULT_THEME_STUDIO_SEED,
        density,
        radiusPx,
        neutralTint,
      });
    }
  });

  const exportText = $derived(
    activeExportTab === 'tailwind'
      ? exportAlgorithmicThemeTailwindV4Css(synthesized)
      : exportAlgorithmicThemeDtcgJson(synthesized, { density, neutralTint, radiusPx }),
  );

  const activeModeAudit = $derived(
    synthesized.contrastReport.filter((item) => item.mode === previewMode),
  );

  const activeNeutralScale = $derived(
    previewMode === 'light' ? synthesized.neutralLightScale : synthesized.neutralDarkScale,
  );

  async function handleCopyExport(): Promise<void> {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      await navigator.clipboard.writeText(exportText);
      copiedFeedback = true;
      setTimeout(() => {
        copiedFeedback = false;
      }, 1600);
    }
  }

  function handleImportDtcg(raw: string): void {
    try {
      const parsed = parseDtcgAlgorithmicSeed(raw);
      seedColor = parsed.seedColor;
      if (parsed.name) themeName = parsed.name;
      if (parsed.density) density = parsed.density;
      if (parsed.radiusPx !== undefined) radiusPx = parsed.radiusPx;
      if (parsed.neutralTint !== undefined) neutralTint = parsed.neutralTint;
      importError = null;
    } catch (err) {
      importError = err instanceof Error ? err.message : String(err);
    }
  }
</script>

<section
  class="rounded-lg border border-border bg-card p-4 text-card-foreground shadow-xs"
  data-testid="svadmin-theme-studio"
>
  <div class="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
    <div>
      <h3 class="text-base font-semibold">
        {isZh ? 'OKLCH 感知色阶与 WCAG 对比度主题工作台' : 'OKLCH Perceptual Palette & WCAG Theme Studio'}
      </h3>
      <p class="text-xs text-muted-foreground">
        {isZh
          ? '单种子色实时派生 10 阶色板、带色相倾向中性表面与 W3C DTCG / Tailwind v4 @theme 代码'
          : 'Derive 10-step brand & tinted neutral scales with automatic WCAG AA contrast remediation'}
      </p>
    </div>
    <div class="flex items-center gap-2">
      <span
        class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium bg-muted text-foreground"
        data-testid="theme-studio-wcag-summary"
      >
        {synthesized.allPairsPassAA
          ? isZh
            ? 'WCAG AA 全量达标 (>= 4.5:1)'
            : 'WCAG AA Verified (>= 4.5:1)'
          : isZh
            ? '存在低对比度项'
            : 'Contrast Warning'}
      </span>
      <button
        type="button"
        class="rounded-md border border-border bg-background px-2.5 py-1 text-xs font-medium hover:bg-muted"
        data-testid="theme-studio-mode-toggle"
        onclick={() => {
          previewMode = previewMode === 'light' ? 'dark' : 'light';
        }}
      >
        {previewMode === 'light' ? (isZh ? '预览: 亮色' : 'Mode: Light') : isZh ? '预览: 暗色' : 'Mode: Dark'}
      </button>
      {#if onApplyVariables}
        <button
          type="button"
          class="rounded-md bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground"
          data-testid="theme-studio-apply-btn"
          onclick={() => {
            const vars = {
              ...synthesized.geometryVariables,
              ...(previewMode === 'light' ? synthesized.lightVariables : synthesized.darkVariables),
            };
            onApplyVariables(vars, previewMode);
          }}
        >
          {isZh ? '应用到当前视图' : 'Apply Theme'}
        </button>
      {/if}
    </div>
  </div>

  <div class="mt-3 flex flex-wrap items-center gap-2">
    {#each PRESETS as preset (preset.name)}
      <button
        type="button"
        class="inline-flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1 text-xs hover:bg-muted"
        data-testid={`theme-preset-${preset.name}`}
        onclick={() => {
          seedColor = preset.hex;
          themeName = preset.name;
        }}
      >
        <span class="inline-block h-3 w-3 rounded-full border border-border" style={`background:${preset.hex}`}></span>
        <span>{isZh ? preset.labelZh : preset.labelEn}</span>
      </button>
    {/each}
  </div>

  <div class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-4">
    <label class="flex flex-col gap-1 text-xs">
      <span class="text-muted-foreground">{isZh ? '品牌种子色 (Hex)' : 'Seed Color (Hex)'}</span>
      <div class="flex items-center gap-2">
        <input
          type="color"
          class="h-8 w-10 cursor-pointer rounded border border-border bg-transparent"
          bind:value={seedColor}
          data-testid="theme-studio-color-picker"
        />
        <input
          type="text"
          class="h-8 flex-1 rounded-md border border-input bg-background px-2 font-mono text-xs"
          bind:value={seedColor}
          data-testid="theme-studio-seed-input"
        />
      </div>
    </label>

    <label class="flex flex-col gap-1 text-xs">
      <span class="text-muted-foreground">{isZh ? `中性灰混色强度 (${neutralTint.toFixed(3)})` : `Neutral Tint (${neutralTint.toFixed(3)})`}</span>
      <input
        type="range"
        min="0"
        max="0.03"
        step="0.002"
        bind:value={neutralTint}
        class="mt-2"
        data-testid="theme-studio-tint-slider"
      />
    </label>

    <label class="flex flex-col gap-1 text-xs">
      <span class="text-muted-foreground">{isZh ? `基础圆角 (${radiusPx}px)` : `Radius (${radiusPx}px)`}</span>
      <input
        type="range"
        min="0"
        max="16"
        step="2"
        bind:value={radiusPx}
        class="mt-2"
        data-testid="theme-studio-radius-slider"
      />
    </label>

    <label class="flex flex-col gap-1 text-xs">
      <span class="text-muted-foreground">{isZh ? '紧凑度算法' : 'Density Algorithm'}</span>
      <select
        class="h-8 rounded-md border border-input bg-background px-2 text-xs"
        bind:value={density}
        data-testid="theme-studio-density-select"
      >
        <option value="compact">{isZh ? '紧凑 (Compact 0.85x)' : 'Compact (0.85x)'}</option>
        <option value="default">{isZh ? '标准 (Default 1.0x)' : 'Default (1.0x)'}</option>
        <option value="comfortable">{isZh ? '宽松 (Comfortable 1.12x)' : 'Comfortable (1.12x)'}</option>
      </select>
    </label>
  </div>

  <div class="mt-4 space-y-2">
    <div class="text-xs font-medium text-muted-foreground">
      {isZh ? `品牌 10 阶 OKLCH 色板 (Hue ${synthesized.hue}°)` : `Brand 10-Step OKLCH Scale (Hue ${synthesized.hue}°)`}
    </div>
    <div class="grid grid-cols-5 gap-1.5 sm:grid-cols-10" data-testid="theme-studio-brand-scale">
      {#each synthesized.primaryScale as s (s.step)}
        <div class="flex flex-col rounded border border-border p-1 text-[10px]">
          <div class="h-6 w-full rounded-xs" style={`background:${s.hex}`}></div>
          <span class="mt-1 font-mono font-medium">P-{s.step}</span>
          <span class="truncate font-mono text-muted-foreground">{s.hex}</span>
        </div>
      {/each}
    </div>

    <div class="pt-1 text-xs font-medium text-muted-foreground">
      {isZh ? '带品牌冷暖倾向的 10 阶中性表面 (Tinted Neutral)' : '10-Step Tinted Neutral Surface Scale'}
    </div>
    <div class="grid grid-cols-5 gap-1.5 sm:grid-cols-10" data-testid="theme-studio-neutral-scale">
      {#each activeNeutralScale as n (n.step)}
        <div class="flex flex-col rounded border border-border p-1 text-[10px]">
          <div class="h-5 w-full rounded-xs" style={`background:${n.hex}`}></div>
          <span class="mt-1 font-mono">N-{n.step}</span>
          <span class="truncate font-mono text-muted-foreground">{n.hex}</span>
        </div>
      {/each}
    </div>
  </div>

  <div class="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4" data-testid="theme-studio-contrast-grid">
    {#each activeModeAudit as pair (pair.id)}
      <div class="flex items-center justify-between rounded-md border border-border px-2.5 py-1.5 text-xs">
        <div class="min-w-0 pr-2">
          <div class="truncate font-medium">{pair.label}</div>
          <div class="font-mono text-[11px] text-muted-foreground">
            {pair.foregroundHex} / {pair.backgroundHex}
            {#if pair.remediated}
              <span class="ml-1 text-primary">{isZh ? '(已自愈)' : '(Healed)'}</span>
            {/if}
          </div>
        </div>
        <span class="shrink-0 rounded bg-muted px-1.5 py-0.5 font-mono text-xs font-semibold">
          {pair.ratio.toFixed(2)}:1 {pair.passesAAA ? 'AAA' : 'AA'}
        </span>
      </div>
    {/each}
  </div>

  <div class="mt-4 rounded-md border border-border bg-muted/40 p-3">
    <div class="flex flex-wrap items-center justify-between gap-2 pb-2">
      <div class="flex gap-1.5" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeExportTab === 'tailwind'}
          data-testid="theme-export-tab-tailwind"
          class={`rounded px-2.5 py-1 text-xs font-medium ${activeExportTab === 'tailwind' ? 'bg-primary text-primary-foreground' : 'border border-border bg-background'}`}
          onclick={() => {
            activeExportTab = 'tailwind';
          }}
        >
          Tailwind v4 @theme CSS
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeExportTab === 'dtcg'}
          data-testid="theme-export-tab-dtcg"
          class={`rounded px-2.5 py-1 text-xs font-medium ${activeExportTab === 'dtcg' ? 'bg-primary text-primary-foreground' : 'border border-border bg-background'}`}
          onclick={() => {
            activeExportTab = 'dtcg';
          }}
        >
          W3C DTCG .tokens.json
        </button>
      </div>
      <div class="flex items-center gap-2">
        {#if activeExportTab === 'dtcg'}
          <button
            type="button"
            class="rounded border border-border bg-background px-2.5 py-1 text-xs hover:bg-muted"
            data-testid="theme-import-dtcg-sample"
            onclick={() => handleImportDtcg(exportText)}
          >
            {isZh ? '校验往返解析' : 'Verify DTCG Round-Trip'}
          </button>
        {/if}
        <button
          type="button"
          class="rounded border border-border bg-background px-2.5 py-1 text-xs font-medium hover:bg-muted"
          data-testid="theme-copy-export"
          onclick={handleCopyExport}
        >
          {copiedFeedback ? (isZh ? '已复制' : 'Copied') : isZh ? '复制代码' : 'Copy'}
        </button>
      </div>
    </div>
    {#if importError}
      <p class="mb-2 text-xs text-destructive" role="alert">{importError}</p>
    {/if}
    <pre
      class="max-h-44 overflow-auto rounded border border-border bg-background p-2.5 font-mono text-xs"
      data-testid="theme-studio-export-code"
    >{exportText}</pre>
  </div>
</section>
