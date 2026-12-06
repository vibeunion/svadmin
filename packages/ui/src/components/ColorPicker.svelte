<script lang="ts">
  import { untrack, onDestroy } from 'svelte';
  import { Pipette, Plus, Trash2 } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import * as Popover from './ui/popover/index.js';
  import { Button } from './ui/button/index.js';
  import { componentText } from './component-messages.js';
  import { cn } from '../utils.js';
  import {
    DEFAULT_COLOR_PICKER_PRESETS,
    DEFAULT_GRADIENT_SECONDARY_HEX,
    formatColorFromHsva,
    formatLinearGradient,
    parseColorToHsva,
    parseLinearGradient,
    type ColorFormat,
    type ColorPickerMode,
    type GradientStop,
    type HsvaColor,
    type LinearGradientValue,
  } from './color-picker-utils.js';

  export type ColorPickerSize = 'mini' | 'small' | 'default' | 'large';
  export interface ColorPickerPresetGroup {
    label: string;
    colors: readonly string[];
  }

  interface Props {
    value?: string | undefined;
    defaultValue?: string | undefined;
    name?: string | undefined;
    id?: string | undefined;
    size?: ColorPickerSize | undefined;
    showText?: boolean | undefined;
    panel?: boolean | undefined;
    showAlpha?: boolean | undefined;
    disabledAlpha?: boolean | undefined;
    format?: ColorFormat | undefined;
    mode?: ColorPickerMode | undefined;
    allowModeSwitch?: boolean | undefined;
    allowClear?: boolean | undefined;
    presetColors?: string[] | undefined;
    presets?: readonly ColorPickerPresetGroup[] | undefined;
    historyColors?: string[] | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    open?: boolean | undefined;
    onopenchange?: ((open: boolean) => void) | undefined;
    onOpenChange?: ((open: boolean) => void) | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
    onchange?: ((value: string) => void) | undefined;
  }

  let {
    value = $bindable(''),
    defaultValue,
    name,
    id,
    size = 'default',
    showText = false,
    panel = false,
    showAlpha = false,
    disabledAlpha = false,
    format = $bindable<ColorFormat>('hex'),
    mode = $bindable<ColorPickerMode>('single'),
    allowModeSwitch = false,
    allowClear = false,
    presetColors,
    presets,
    historyColors,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    open = $bindable(false),
    onopenchange,
    onOpenChange,
    ariaLabel,
    class: className = '',
    onchange,
  }: Props = $props();

  const i18n = useTranslation();

  let initialized = false;
  $effect.pre(() => {
    if (!initialized) {
      initialized = true;
      if (defaultValue !== undefined && !value) {
        value = defaultValue;
      }
    }
  });

  const eyeDropperSupported = $derived(typeof window !== 'undefined' && 'EyeDropper' in window);
  let gradient = $state<LinearGradientValue>(untrack(() => parseLinearGradient(value || defaultValue)));
  let activeStopIndex = $state(0);
  let hsva = $state<HsvaColor>(untrack(() => {
    const initial = value || defaultValue;
    if (mode === 'gradient' && initial && /^linear-gradient\(/i.test(initial.trim())) {
      return parseColorToHsva(parseLinearGradient(initial).stops[0]?.color);
    }
    return parseColorToHsva(initial);
  }));
  let textDraft = $state(untrack(() => {
    const initial = value || defaultValue || '';
    if (mode === 'gradient' && /^linear-gradient\(/i.test(initial.trim())) {
      return parseLinearGradient(initial).stops[0]?.color ?? '';
    }
    return initial;
  }));
  let svSurface = $state<HTMLDivElement | null>(null);

  $effect(() => {
    if (mode === 'gradient') {
      if (value && /^linear-gradient\(/i.test(value.trim())) {
        const parsedGrad = parseLinearGradient(value);
        gradient = parsedGrad;
        const safeIdx = Math.min(activeStopIndex, Math.max(0, parsedGrad.stops.length - 1));
        activeStopIndex = safeIdx;
        const stopColor = parsedGrad.stops[safeIdx]?.color ?? '';
        hsva = parseColorToHsva(stopColor);
        textDraft = stopColor;
      } else if (!value) {
        textDraft = '';
      }
      return;
    }
    if (value) {
      hsva = parseColorToHsva(value);
      textDraft = value;
    } else {
      textDraft = '';
    }
  });

  const effectiveShowAlpha = $derived(showAlpha && !disabledAlpha);
  let recentColors = $state<string[]>([]);
  const swatches = $derived(presetColors ?? historyColors);
  const mergedHistory = $derived.by(() => {
    const combined = [...(historyColors ?? []), ...recentColors];
    return [...new Set(combined.filter(Boolean))].slice(0, 12);
  });
  const presetGroups = $derived.by(() => {
    if (presets !== undefined) return presets;
    if (presetColors && presetColors.length > 0) {
      return [{ label: componentText(i18n, i18n.locale, 'colorPicker.presets'), colors: presetColors }];
    }
    return DEFAULT_COLOR_PICKER_PRESETS;
  });
  const useRichPanel = $derived(
    panel || effectiveShowAlpha || allowClear || presets !== undefined || mode === 'gradient' || allowModeSwitch,
  );
  const activeHueStyle = $derived(`hsl(${Math.round(hsva.h)}, 100%, 50%)`);

  function recordRecentColor(c: string): void {
    const trimmed = c.trim();
    if (!trimmed) return;
    recentColors = [trimmed, ...recentColors.filter((item) => item !== trimmed)].slice(0, 12);
  }

  function handleInput(event: Event): void {
    const input = event.currentTarget;
    if (!(input instanceof HTMLInputElement) || disabled) return;
    value = input.value;
    onchange?.(input.value);
  }

  function commitGradient(next: LinearGradientValue): void {
    gradient = next;
    const css = formatLinearGradient(next);
    value = css;
    onchange?.(css);
  }

  function selectGradientStop(index: number): void {
    const safeIdx = Math.max(0, Math.min(index, gradient.stops.length - 1));
    activeStopIndex = safeIdx;
    const stopColor = gradient.stops[safeIdx]?.color ?? '';
    hsva = parseColorToHsva(stopColor);
    textDraft = stopColor;
  }

  function switchMode(nextMode: ColorPickerMode): void {
    if (disabled || mode === nextMode) return;
    mode = nextMode;
    if (nextMode === 'gradient') {
      const parsed = value && /^linear-gradient\(/i.test(value.trim())
        ? parseLinearGradient(value)
        : {
          ...gradient,
          stops: gradient.stops.map((stop: GradientStop, index: number) =>
            index === 0 && value ? { ...stop, color: value } : stop,
          ),
        };
      activeStopIndex = 0;
      const stopColor = parsed.stops[0]?.color ?? '';
      hsva = parseColorToHsva(stopColor);
      textDraft = stopColor;
      commitGradient(parsed);
    } else {
      const solid = gradient.stops[activeStopIndex]?.color || formatColorFromHsva(hsva, format, effectiveShowAlpha);
      hsva = parseColorToHsva(solid);
      textDraft = solid;
      value = solid;
      recordRecentColor(solid);
      onchange?.(solid);
    }
  }

  function commitHsva(next: HsvaColor, nextFormat: ColorFormat = format): void {
    hsva = next;
    const formatted = formatColorFromHsva(next, nextFormat, effectiveShowAlpha);
    textDraft = formatted;
    if (mode === 'gradient') {
      const nextStops = gradient.stops.map((stop: GradientStop, index: number) =>
        index === activeStopIndex ? { ...stop, color: formatted } : stop,
      );
      commitGradient({ ...gradient, stops: nextStops });
      return;
    }
    value = formatted;
    recordRecentColor(formatted);
    onchange?.(formatted);
  }

  function updateSvFromPointer(clientX: number, clientY: number): void {
    if (!svSurface || disabled) return;
    const rect = svSurface.getBoundingClientRect();
    const width = rect.width > 0 ? rect.width : 100;
    const height = rect.height > 0 ? rect.height : 100;
    const s = Math.max(0, Math.min(100, Math.round(((clientX - rect.left) / width) * 100)));
    const v = Math.max(0, Math.min(100, Math.round((1 - (clientY - rect.top) / height) * 100)));
    commitHsva({ ...hsva, s, v });
  }

  function handleSvMouseMove(e: MouseEvent): void {
    updateSvFromPointer(e.clientX, e.clientY);
  }

  function stopSvDrag(): void {
    if (typeof window === 'undefined') return;
    window.removeEventListener('mousemove', handleSvMouseMove);
    window.removeEventListener('mouseup', stopSvDrag);
  }

  function startSvDrag(e: MouseEvent): void {
    if (disabled) return;
    updateSvFromPointer(e.clientX, e.clientY);
    if (typeof window !== 'undefined') {
      window.addEventListener('mousemove', handleSvMouseMove);
      window.addEventListener('mouseup', stopSvDrag);
    }
  }

  onDestroy(stopSvDrag);

  function addGradientStop(): void {
    const lastColor = gradient.stops.at(-1)?.color ?? DEFAULT_GRADIENT_SECONDARY_HEX;
    const nextStops = [...gradient.stops, { color: lastColor, percent: 50 }]
      .sort((a, b) => a.percent - b.percent);
    const nextIdx = nextStops.findIndex((s) => s.percent === 50);
    activeStopIndex = Math.max(0, nextIdx);
    commitGradient({ ...gradient, stops: nextStops });
  }

  function removeGradientStop(idx: number): void {
    if (gradient.stops.length <= 2) return;
    const nextStops = gradient.stops.filter((_, i) => i !== idx);
    activeStopIndex = Math.min(activeStopIndex, nextStops.length - 1);
    commitGradient({ ...gradient, stops: nextStops });
  }

  async function pickWithEyeDropper(): Promise<void> {
    if (disabled || !eyeDropperSupported) return;
    try {
      const ctor = (window as unknown as { EyeDropper: new () => { open: () => Promise<{ sRGBHex: string }> } }).EyeDropper;
      const result = await new ctor().open();
      if (result?.sRGBHex) commitHsva(parseColorToHsva(result.sRGBHex));
    } catch {
      // user aborted eyedropper
    }
  }

  function handleClear(): void {
    if (disabled) return;
    value = '';
    textDraft = '';
    onchange?.('');
  }
</script>

{#if !useRichPanel}
  <div class={cn('svadmin-color-picker-root inline-flex flex-col gap-1.5', className)}>
    <div class="inline-flex items-center gap-2">
      <input
        class="svadmin-color-picker"
        data-size={size}
        {id}
        {name}
        type="color"
        value={value}
        {disabled}
        {required}
        aria-label={ariaLabel}
        aria-invalid={invalid || undefined}
        aria-describedby={describedby}
        oninput={handleInput}
      />
      {#if showText}
        <span class="svadmin-color-picker__text font-mono text-xs text-foreground uppercase">{value || '—'}</span>
      {/if}
    </div>
    {#if swatches && swatches.length > 0}
      <div class="svadmin-color-picker__presets flex flex-wrap gap-1" data-slot="color-picker-presets">
        {#each swatches as swatchColor (swatchColor)}
          <button
            type="button"
            class="h-5 w-5 rounded-xs border border-border cursor-pointer transition-transform hover:scale-110"
            style={`background-color: ${swatchColor};`}
            disabled={disabled}
            title={swatchColor}
            aria-label={swatchColor}
            onclick={() => { if (!disabled) { value = swatchColor; onchange?.(swatchColor); } }}
          ></button>
        {/each}
      </div>
    {/if}
  </div>
{:else}
  <div class={cn('svadmin-color-picker-root inline-flex items-center gap-2', className)} data-svadmin-component="ColorPicker">
    <Popover.Root bind:open onOpenChange={(nextOpen) => { onopenchange?.(nextOpen); onOpenChange?.(nextOpen); }}>
      <Popover.Trigger {disabled}>
        {#snippet child({ props })}
          <button
            type="button"
            {...props}
            {id}
            {disabled}
            data-size={size}
            data-invalid={invalid || undefined}
            aria-label={ariaLabel ?? componentText(i18n, i18n.locale, 'colorPicker.placeholder')}
            aria-describedby={describedby}
            class="svadmin-color-picker svadmin-color-picker__trigger inline-flex items-center justify-center"
          >
            <span
              class="svadmin-color-picker__swatch-fill h-full w-full rounded-xs"
              style={value ? `background: ${value};` : undefined}
            ></span>
          </button>
        {/snippet}
      </Popover.Trigger>
      <Popover.Content class="svadmin-color-panel w-64 p-3" align="start">
        {#if allowModeSwitch}
          <div class="mb-2 flex items-center gap-1" role="group" aria-label="Color mode">
            {#each ['single', 'gradient'] as const as m (m)}
              <Button
                type="button"
                variant={mode === m ? 'default' : 'outline'}
                size="xs"
                data-color-mode={m}
                onclick={() => switchMode(m)}
              >
                {m === 'single' ? componentText(i18n, i18n.locale, 'colorPicker.solid') : componentText(i18n, i18n.locale, 'colorPicker.gradient')}
              </Button>
            {/each}
          </div>
        {/if}

        {#if mode === 'gradient'}
          <div class="mb-3 space-y-2 border-b border-border pb-2" data-svadmin-gradient-panel>
            <div
              class="h-5 w-full rounded border border-border"
              style={`background: ${formatLinearGradient(gradient)};`}
              data-svadmin-gradient-preview
            ></div>
            <label class="flex items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>{Math.round(gradient.angle)}°</span>
              <input
                type="range"
                min="0"
                max="360"
                value={gradient.angle}
                data-svadmin-gradient-angle
                aria-label="Gradient angle"
                class="flex-1"
                oninput={(e: Event) => commitGradient({ ...gradient, angle: Number((e.currentTarget as HTMLInputElement).value) })}
              />
            </label>
            <div class="flex flex-wrap items-center gap-1">
              {#each gradient.stops as stop, idx (idx)}
                <button
                  type="button"
                  class={cn(
                    'inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[11px]',
                    activeStopIndex === idx ? 'border-primary bg-accent text-accent-foreground' : 'border-border bg-background text-foreground',
                  )}
                  data-svadmin-gradient-stop={idx}
                  aria-pressed={activeStopIndex === idx}
                  onclick={() => selectGradientStop(idx)}
                >
                  <span class="h-2.5 w-2.5 rounded-full border border-border" style={`background: ${stop.color};`}></span>
                  <span>{stop.percent}%</span>
                </button>
              {/each}
              <Button
                type="button"
                variant="outline"
                size="xs"
                data-svadmin-gradient-add-stop
                aria-label="Add gradient stop"
                onclick={addGradientStop}
              >
                <Plus class="h-3 w-3" />
              </Button>
              {#if gradient.stops.length > 2}
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  data-svadmin-gradient-remove-stop
                  aria-label="Remove gradient stop"
                  onclick={() => removeGradientStop(activeStopIndex)}
                >
                  <Trash2 class="h-3 w-3" />
                </Button>
              {/if}
              {#if gradient.stops.length > 0}
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={gradient.stops[activeStopIndex]?.percent ?? 0}
                  data-svadmin-gradient-stop-percent
                  aria-label="Stop position percent"
                  class="svadmin-input h-6 w-14 text-xs"
                  onchange={(e: Event) => {
                    const nextPct = Math.max(0, Math.min(100, Number((e.currentTarget as HTMLInputElement).value)));
                    if (!Number.isFinite(nextPct)) return;
                    const stops = gradient.stops.map((stop: GradientStop, idx: number) =>
                      idx === activeStopIndex ? { ...stop, percent: nextPct } : stop,
                    );
                    commitGradient({ ...gradient, stops });
                  }}
                />
              {/if}
            </div>
          </div>
        {/if}
          <div
            bind:this={svSurface}
            data-svadmin-color-sv
            role="slider"
            tabindex="0"
            aria-label="Saturation and brightness"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(hsva.s)}
            aria-valuetext={`${Math.round(hsva.s)}% ${Math.round(hsva.v)}%`}
          class="svadmin-color-panel__sv relative h-32 w-full cursor-crosshair rounded border border-border overflow-hidden"
          style={`background-color: ${activeHueStyle};`}
          onmousedown={startSvDrag}
          onkeydown={(e) => {
            if (e.key === 'ArrowRight') commitHsva({ ...hsva, s: Math.min(100, hsva.s + 5) });
            if (e.key === 'ArrowLeft') commitHsva({ ...hsva, s: Math.max(0, hsva.s - 5) });
            if (e.key === 'ArrowUp') commitHsva({ ...hsva, v: Math.min(100, hsva.v + 5) });
            if (e.key === 'ArrowDown') commitHsva({ ...hsva, v: Math.max(0, hsva.v - 5) });
          }}
        >
          <div class="svadmin-color-panel__sv-white absolute inset-0"></div>
          <div class="svadmin-color-panel__sv-black absolute inset-0"></div>
          <span
            class="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow"
            style={`left: ${hsva.s}%; top: ${100 - hsva.v}%;`}
          ></span>
        </div>

        <div class="mt-3 space-y-2">
          <label class="block">
            <span class="sr-only">Hue</span>
            <input
              type="range"
              min="0"
              max="360"
              value={hsva.h}
              data-svadmin-color-hue
              class="svadmin-color-panel__hue w-full"
              oninput={(e) => commitHsva({ ...hsva, h: Number((e.currentTarget as HTMLInputElement).value) })}
            />
          </label>
          {#if effectiveShowAlpha}
            <label class="block">
              <span class="sr-only">Alpha</span>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={hsva.a}
                data-svadmin-color-alpha
                class="svadmin-color-panel__alpha w-full"
                oninput={(e) => commitHsva({ ...hsva, a: Number((e.currentTarget as HTMLInputElement).value) })}
              />
            </label>
          {/if}

          <div class="flex items-center gap-1" role="group" aria-label="Color format">
            {#each ['hex', 'rgb', 'hsb'] as const as fmt (fmt)}
              <Button
                type="button"
                variant={format === fmt ? 'default' : 'outline'}
                size="xs"
                data-color-format={fmt}
                onclick={() => {
                  format = fmt;
                  commitHsva(hsva, fmt);
                }}
              >
                {fmt.toUpperCase()}
              </Button>
            {/each}
          </div>

          <div class="flex items-center gap-1.5">
            {#if eyeDropperSupported}
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                data-svadmin-color-eyedropper
                aria-label="Pick color from screen"
                onclick={() => void pickWithEyeDropper()}
              >
                <Pipette class="h-3.5 w-3.5" />
              </Button>
            {/if}
            <input
              type="text"
              class="svadmin-input h-8 flex-1 font-mono text-xs"
              value={textDraft}
              data-svadmin-color-text-input
              onchange={(e) => {
                const raw = (e.currentTarget as HTMLInputElement).value;
                const parsed = parseColorToHsva(raw);
                commitHsva(parsed);
              }}
            />
            {#if allowClear}
              <Button type="button" variant="ghost" size="sm" onclick={handleClear}>
                {componentText(i18n, i18n.locale, 'colorPicker.clear')}
              </Button>
            {/if}
          </div>

          {#if presetGroups.length > 0 || mergedHistory.length > 0}
            <div class="space-y-1.5 border-t border-border pt-2">
              {#each presetGroups as group (group.label)}
                <div>
                  <div class="mb-1 text-xs text-muted-foreground">{group.label}</div>
                  <div class="flex flex-wrap gap-1">
                    {#each group.colors as presetHex (presetHex)}
                      <button
                        type="button"
                        class="h-5 w-5 rounded-xs border border-border cursor-pointer"
                        style={`background-color: ${presetHex};`}
                        aria-label={presetHex}
                        onclick={() => commitHsva(parseColorToHsva(presetHex))}
                      ></button>
                    {/each}
                  </div>
                </div>
              {/each}
              {#if mergedHistory.length > 0}
                <div data-svadmin-color-history>
                  <div class="mb-1 text-xs text-muted-foreground">{componentText(i18n, i18n.locale, 'colorPicker.history')}</div>
                  <div class="flex flex-wrap gap-1">
                    {#each mergedHistory as histHex (histHex)}
                      <button
                        type="button"
                        class="h-5 w-5 rounded-xs border border-border cursor-pointer"
                        style={`background-color: ${histHex};`}
                        aria-label={histHex}
                        onclick={() => commitHsva(parseColorToHsva(histHex))}
                      ></button>
                    {/each}
                  </div>
                </div>
              {/if}
            </div>
          {/if}
        </div>
      </Popover.Content>
    </Popover.Root>

    {#if showText}
      <span class="svadmin-color-picker__text font-mono text-xs text-foreground">{value || '—'}</span>
    {/if}
  </div>
{/if}

<style>
  .svadmin-color-picker {
    display: block;
    inline-size: 40px;
    block-size: 32px;
    padding: 2px;
    border: 1px solid var(--border);
    border-radius: var(--radius-sm, 6px);
    background: var(--background);
    cursor: pointer;
  }

  .svadmin-color-picker[data-size='mini'] {
    inline-size: 28px;
    block-size: 22px;
  }

  .svadmin-color-picker[data-size='small'] {
    inline-size: 32px;
    block-size: 26px;
  }

  .svadmin-color-picker[data-size='large'] {
    inline-size: 48px;
    block-size: 38px;
  }

  .svadmin-color-picker:focus-visible {
    outline: var(--svadmin-focus-width) solid var(--ring);
    outline-offset: var(--svadmin-focus-offset);
  }

  .svadmin-color-picker:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }
</style>
