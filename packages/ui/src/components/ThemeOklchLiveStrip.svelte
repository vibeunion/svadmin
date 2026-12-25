<script lang="ts">
  import { getResolvedTheme, setColorTheme } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import { Badge } from './ui/badge/index.js';
  import { Switch } from './ui/switch/index.js';
  import {
    DEFAULT_NEUTRAL_TINT,
    OKLCH_QUICK_SEEDS,
    getUiPreferencesScope,
    synthesizeActiveUiBrandTheme,
    uiPreferences,
    updateUiPreferences,
  } from '../ui-preferences.svelte.js';

  let {
    onApplySeed,
  }: {
    onApplySeed?: ((hex: string) => void) | undefined;
  } = $props();

  const i18n = useTranslation();
  const prefs = getUiPreferencesScope() ?? uiPreferences;
  const isZh = $derived(String(i18n.locale).toLowerCase().startsWith('zh'));

  const synthesized = $derived(synthesizeActiveUiBrandTheme(prefs));
  const activeMode = $derived(getResolvedTheme() === 'dark' ? 'dark' : 'light');
  const primaryPair = $derived(
    synthesized.contrastReport.find((item) => item.id === `${activeMode}-primary`) ??
      synthesized.contrastReport[0],
  );
  const anyRemediated = $derived(synthesized.contrastReport.some((item) => item.remediated));
  const neutralTintActive = $derived((prefs.neutralTint ?? DEFAULT_NEUTRAL_TINT) > 0);

  function selectQuickSeed(hex: string): void {
    if (onApplySeed) {
      onApplySeed(hex);
      return;
    }
    updateUiPreferences({ customBrandColor: hex });
    setColorTheme('custom');
  }

  function toggleNeutralTint(enabled: boolean): void {
    updateUiPreferences({ neutralTint: enabled ? 0.016 : 0 });
  }
</script>

<div
  class="mt-2.5 rounded-md border border-border/80 bg-muted/25 p-2.5 space-y-2 text-xs"
  data-testid="oklch-live-strip"
>
  <div class="flex flex-wrap items-center justify-between gap-1.5">
    <span class="font-medium text-foreground">
      {isZh ? 'OKLCH 10 阶感知色板' : 'OKLCH 10-Step Palette'}
    </span>
    <Badge
      variant={synthesized.allPairsPassAA ? 'secondary' : 'destructive'}
      data-testid="oklch-wcag-badge"
    >
      {#if primaryPair}
        {primaryPair.passesAAA ? 'WCAG AAA' : 'WCAG AA'} · {primaryPair.ratio.toFixed(1)}:1{anyRemediated ? (isZh ? ' (自愈)' : ' (Auto)') : ''}
      {:else}
        WCAG AA
      {/if}
    </Badge>
  </div>

  <div class="flex flex-wrap items-center gap-1.5" role="group" aria-label={isZh ? 'OKLCH 快捷种子色' : 'OKLCH Quick Seeds'}>
    {#each OKLCH_QUICK_SEEDS as seed (seed.id)}
      {@const active = prefs.customBrandColor.toUpperCase() === seed.hex.toUpperCase()}
      <button
        type="button"
        class="inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[11px] transition-colors {active ? 'border-primary bg-primary/10 text-primary font-medium' : 'border-border bg-background text-muted-foreground hover:text-foreground'}"
        data-testid={`oklch-seed-${seed.id}`}
        aria-pressed={active}
        onclick={() => selectQuickSeed(seed.hex)}
      >
        <span class="inline-block size-2.5 rounded-full border border-foreground/15" style:background-color={seed.hex}></span>
        <span>{isZh ? seed.labelZh : seed.labelEn}</span>
      </button>
    {/each}
  </div>

  <div class="grid grid-cols-10 gap-0.5 overflow-hidden rounded border border-border/60" data-testid="oklch-ramp-grid">
    {#each synthesized.primaryScale as item (item.step)}
      <div
        class="h-4"
        style:background-color={item.hex}
        title={`Step ${item.step}: ${item.hex}`}
        data-testid={`oklch-ramp-step-${item.step}`}
      ></div>
    {/each}
  </div>

  <label class="flex items-center justify-between gap-2 pt-0.5">
    <span class="text-[11px] text-muted-foreground">
      {isZh ? '带品牌色相中性表面 (Tinted Neutral)' : 'Brand-Tinted Neutral Surfaces'}
    </span>
    <Switch
      checked={neutralTintActive}
      data-testid="oklch-neutral-tint-toggle"
      onCheckedChange={toggleNeutralTint}
    />
  </label>
</div>
