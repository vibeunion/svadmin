<script lang="ts">
  import { untrack, onDestroy, type Snippet } from 'svelte';
  import { Pipette, Plus, Trash2 } from '@lucide/svelte';
  import { translateForLocale, useTranslation } from '@svadmin/core/i18n';
  import * as Popover from './ui/popover/index.js';
  import { Button } from './ui/button/index.js';
  import { componentText, resolveComponentLocale } from './component-messages.js';
  import { hasComponentConfig, isRtlDirection, useComponentConfig, type ControlVariant } from './component-config.js';
  import { useOptionalDeclarativeFormContext } from './form-context.svelte.js';
  import { resolveSemanticAnatomy, type SemanticSlotResolver, type SemanticSlotsFor } from '../semantic-anatomy.js';
  import { cn } from '../utils.js';
  import { DEFAULT_COLOR_PICKER_PRESETS, DEFAULT_GRADIENT_SECONDARY_HEX, formatColorFromHsva, formatLinearGradient, parseColorToHsva, parseLinearGradient, type ColorFormat, type ColorPickerMode, type GradientStop, type HsvaColor, type LinearGradientValue } from './color-picker-utils.js';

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
    variant?: ControlVariant | undefined;
    showText?: boolean | ((color: string) => string) | undefined;
    panelRender?: Snippet<[Snippet]> | undefined;
    placement?: 'bottomLeft' | 'bottomRight' | 'topLeft' | 'topRight' | undefined;
    destroyTooltipOnHide?: boolean | undefined;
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
    locale?: string | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    open?: boolean | undefined;
    onopenchange?: ((open: boolean) => void) | undefined;
    onOpenChange?: ((open: boolean) => void) | undefined;
    ariaLabel?: string | undefined;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'ColorPicker'>> | undefined; styles?: SemanticSlotResolver<SemanticSlotsFor<'ColorPicker'>> | undefined; style?: string | undefined;
    class?: string | undefined;
    onchange?: ((value: string) => void) | undefined;
    onChange?: ((value: string) => void) | undefined;
    onChangeComplete?: ((value: string) => void) | undefined;
    onchangecomplete?: ((value: string) => void) | undefined;
  }

  let {
    value = $bindable(''),
    defaultValue,
    name,
    id,
    size: sizeProp,
    variant: variantProp,
    showText = false,
    panelRender,
    placement = 'bottomLeft',
    destroyTooltipOnHide = false,
    panel = true,
    showAlpha = false,
    disabledAlpha = false,
    format = $bindable<ColorFormat>('hex'),
    mode = $bindable<ColorPickerMode>('single'),
    allowModeSwitch = false,
    allowClear = false,
    presetColors,
    presets,
    historyColors,
    locale: localeProp,
    disabled: disabledProp,
    required = false,
    invalid = false,
    describedby,
    open = $bindable(false),
    onopenchange,
    onOpenChange,
    ariaLabel, classNames, styles, style,
    class: className = '',
    onchange,
    onChange,
    onChangeComplete,
    onchangecomplete,
  }: Props = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const provided = hasComponentConfig();
  const formCtx = useOptionalDeclarativeFormContext();
  const activeLocale = $derived(resolveComponentLocale({
    explicit: localeProp,
    configLocale: provided ? config.locale : undefined,
    i18nLocale: i18n.locale,
  }));
  const disabled = $derived(disabledProp ?? formCtx?.disabled() ?? config.componentDisabled ?? false);
  function cpText(key: string, en: string, zh: string): string {
    const overridden = config.localeMessages?.[key];
    if (overridden !== undefined) return overridden;
    const target = activeLocale.trim().toLowerCase();
    const current = i18n.locale?.trim().toLowerCase();
    const direct = !target || !current || target === current;
    const translated = direct ? i18n.t(key) : translateForLocale(activeLocale, key);
    if (translated && translated !== key) return translated;
    return target.startsWith('zh') ? zh : en;
  }
  const size = $derived.by<ColorPickerSize>(() => {
    const explicit = sizeProp ?? formCtx?.size();
    if (explicit) return explicit;
    if (config.componentSize === 'mini') return 'mini';
    if (config.density === 'compact' || config.componentSize === 'sm') return 'small';
    if (config.componentSize === 'lg') return 'large';
    return 'default';
  });
  const variant = $derived(variantProp ?? config.variant);
  const slotMap = $derived(resolveSemanticAnatomy({ component: 'ColorPicker', props: { size, variant, mode, format, disabled, open }, baseStyles: { root: style }, configClassNames: config.semanticClassNames, configStyles: config.semanticStyles, classNames, styles }));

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
  let rootEl = $state<HTMLDivElement | null>(null);
  let svSurface = $state<HTMLDivElement | null>(null);
  const isRtl = $derived(isRtlDirection(svSurface ?? rootEl, config.direction));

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
      return [{ label: componentText(i18n, activeLocale, 'colorPicker.presets', config.localeMessages), colors: presetColors }];
    }
    return DEFAULT_COLOR_PICKER_PRESETS;
  });
  const useRichPanel = $derived(
    panel || effectiveShowAlpha || allowClear || presets !== undefined || mode === 'gradient' || allowModeSwitch || format !== 'hex',
  );
  const activeHueStyle = $derived(`hsl(${Math.round(hsva.h)}, 100%, 50%)`);

  function emitChange(next: string): void {
    onchange?.(next);
    onChange?.(next);
  }

  function emitChangeComplete(next: string): void {
    onChangeComplete?.(next);
    onchangecomplete?.(next);
  }

  function recordRecentColor(c: string): void {
    const trimmed = c.trim();
    if (!trimmed) return;
    recentColors = [trimmed, ...recentColors.filter((item) => item !== trimmed)].slice(0, 12);
  }

  function handleInput(event: Event): void {
    const input = event.currentTarget;
    if (!(input instanceof HTMLInputElement) || disabled) return;
    value = input.value;
    emitChange(input.value);
  }

  function handleNativeChange(event: Event): void {
    const input = event.currentTarget;
    if (!(input instanceof HTMLInputElement) || disabled) return;
    recordRecentColor(input.value);
    emitChangeComplete(input.value);
  }

  function commitGradient(next: LinearGradientValue, options?: { complete?: boolean }): void {
    gradient = next;
    const css = formatLinearGradient(next);
    value = css;
    emitChange(css);
    if (options?.complete !== false) {
      emitChangeComplete(css);
    }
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
      commitGradient(parsed, { complete: true });
    } else {
      const solid = gradient.stops[activeStopIndex]?.color || formatColorFromHsva(hsva, format, effectiveShowAlpha);
      hsva = parseColorToHsva(solid);
      textDraft = solid;
      value = solid;
      recordRecentColor(solid);
      emitChange(solid);
      emitChangeComplete(solid);
    }
  }

  function commitHsva(
    next: HsvaColor,
    nextFormat: ColorFormat = format,
    options?: { recordRecent?: boolean; complete?: boolean },
  ): void {
    hsva = next;
    const formatted = formatColorFromHsva(next, nextFormat, effectiveShowAlpha);
    textDraft = formatted;
    if (mode === 'gradient') {
      const nextStops = gradient.stops.map((stop: GradientStop, index: number) =>
        index === activeStopIndex ? { ...stop, color: formatted } : stop,
      );
      commitGradient({ ...gradient, stops: nextStops }, { complete: options?.complete ?? true });
      return;
    }
    value = formatted;
    if (options?.recordRecent !== false) {
      recordRecentColor(formatted);
    }
    emitChange(formatted);
    if (options?.complete !== false) {
      emitChangeComplete(formatted);
    }
  }

  let activeDragKind: 'pointer' | 'mouse' | null = null;

  function updateSvFromPointer(clientX: number, clientY: number): void {
    if (!svSurface || disabled) return;
    const rect = svSurface.getBoundingClientRect();
    const width = rect.width > 0 ? rect.width : 100;
    const height = rect.height > 0 ? rect.height : 100;
    const sRaw = Math.max(0, Math.min(100, Math.round(((clientX - rect.left) / width) * 100)));
    const s = isRtlDirection(svSurface, config.direction) ? 100 - sRaw : sRaw;
    const v = Math.max(0, Math.min(100, Math.round((1 - (clientY - rect.top) / height) * 100)));
    commitHsva({ ...hsva, s, v }, format, { recordRecent: false, complete: false });
  }

  function handleSvPointerMove(e: PointerEvent | MouseEvent): void {
    updateSvFromPointer(e.clientX, e.clientY);
  }

  function cleanupSvListeners(): void {
    if (typeof window === 'undefined') return;
    window.removeEventListener('pointermove', handleSvPointerMove);
    window.removeEventListener('pointerup', stopSvDrag);
    window.removeEventListener('pointercancel', stopSvDrag);
    window.removeEventListener('mousemove', handleSvPointerMove);
    window.removeEventListener('mouseup', stopSvDrag);
  }

  function stopSvDrag(): void {
    const wasDragging = activeDragKind !== null;
    activeDragKind = null;
    cleanupSvListeners();
    if (wasDragging && value) {
      if (mode !== 'gradient') recordRecentColor(value);
      emitChangeComplete(value);
    }
  }

  function startSvPointerDrag(e: PointerEvent): void {
    if (disabled) return;
    cleanupSvListeners();
    activeDragKind = 'pointer';
    updateSvFromPointer(e.clientX, e.clientY);
    if (typeof window !== 'undefined') {
      window.addEventListener('pointermove', handleSvPointerMove);
      window.addEventListener('pointerup', stopSvDrag);
      window.addEventListener('pointercancel', stopSvDrag);
    }
  }

  function startSvMouseDrag(e: MouseEvent): void {
    if (disabled || activeDragKind === 'pointer') return;
    cleanupSvListeners();
    activeDragKind = 'mouse';
    updateSvFromPointer(e.clientX, e.clientY);
    if (typeof window !== 'undefined') {
      window.addEventListener('mousemove', handleSvPointerMove);
      window.addEventListener('mouseup', stopSvDrag);
    }
  }

  onDestroy(cleanupSvListeners);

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

  const COLOR_PICKER_BLOCK_SIZE: Record<ColorPickerSize, string> = {
    mini: 'block-size: var(--svadmin-control-h-mini, 24px);',
    small: 'block-size: var(--svadmin-control-h-sm, 28px);',
    default: 'block-size: var(--svadmin-control-h, 32px);',
    large: 'block-size: var(--svadmin-control-h-lg, 36px);',
  };
  const COLOR_PICKER_TRIGGER_CLASS =
    'svadmin-color-picker w-10 cursor-pointer rounded-[var(--border-radius-small,2px)] border border-[var(--svadmin-input-border-color,transparent)] bg-[var(--svadmin-input-bg,var(--svadmin-fill-2,var(--muted)))] p-0.5 data-[size=mini]:w-7 data-[size=small]:w-8 data-[size=large]:w-12 data-[variant=outlined]:border-border data-[variant=outlined]:bg-card data-[variant=filled]:border-transparent data-[variant=filled]:bg-[var(--svadmin-fill-2,var(--muted))] data-[variant=borderless]:border-transparent data-[variant=borderless]:bg-transparent data-[variant=underlined]:rounded-none data-[variant=underlined]:border-x-0 data-[variant=underlined]:border-t-0 data-[variant=underlined]:border-b-border enabled:not-data-[disabled=true]:not-data-[variant=outlined]:not-data-[variant=borderless]:not-data-[variant=underlined]:data-[invalid=true]:border-transparent enabled:not-data-[disabled=true]:not-data-[variant=outlined]:not-data-[variant=borderless]:not-data-[variant=underlined]:data-[invalid=true]:bg-[var(--danger-light-1)] enabled:not-data-[disabled=true]:not-data-[variant=outlined]:not-data-[variant=borderless]:not-data-[variant=underlined]:data-[invalid=true]:hover:bg-[var(--danger-light-2)] enabled:not-data-[disabled=true]:not-data-[variant=outlined]:not-data-[variant=borderless]:not-data-[variant=underlined]:aria-invalid:border-transparent enabled:not-data-[disabled=true]:not-data-[variant=outlined]:not-data-[variant=borderless]:not-data-[variant=underlined]:aria-invalid:bg-[var(--danger-light-1)] enabled:not-data-[disabled=true]:not-data-[variant=outlined]:not-data-[variant=borderless]:not-data-[variant=underlined]:aria-invalid:hover:bg-[var(--danger-light-2)] data-[variant=outlined]:data-[invalid=true]:border-destructive data-[variant=outlined]:data-[invalid=true]:bg-card data-[variant=outlined]:aria-invalid:border-destructive data-[variant=outlined]:aria-invalid:bg-card data-[invalid=true]:not-data-[variant=borderless]:not-data-[variant=underlined]:focus-visible:border-destructive data-[invalid=true]:not-data-[variant=borderless]:not-data-[variant=underlined]:focus-visible:bg-card data-[invalid=true]:not-data-[variant=borderless]:not-data-[variant=underlined]:data-[state=open]:border-destructive data-[invalid=true]:not-data-[variant=borderless]:not-data-[variant=underlined]:data-[state=open]:bg-card focus-visible:border-ring focus-visible:bg-card focus-visible:outline-[length:var(--svadmin-input-focus-ring-width,0px)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] focus-visible:outline-ring disabled:cursor-not-allowed disabled:border-transparent disabled:bg-[var(--svadmin-fill-2,var(--muted))] disabled:text-[var(--svadmin-text-4)] disabled:opacity-100';

  function handleClear(): void {
    if (disabled) return;
    value = '';
    textDraft = '';
    emitChange('');
    emitChangeComplete('');
  }
</script>

{#if !useRichPanel}
  <div class={cn('svadmin-color-picker-root inline-flex flex-col gap-1.5', slotMap.classes.root, className)} style={slotMap.styles.root}>
    <div class="inline-flex items-center gap-2">
      <input
        class={cn('block', COLOR_PICKER_TRIGGER_CLASS)}
        style={COLOR_PICKER_BLOCK_SIZE[size]}
        data-size={size}
        data-variant={variant}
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
        onchange={handleNativeChange}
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
            onclick={() => {
              if (!disabled) {
                value = swatchColor;
                recordRecentColor(swatchColor);
                emitChange(swatchColor);
                emitChangeComplete(swatchColor);
              }
            }}
          ></button>
        {/each}
      </div>
    {/if}
  </div>
{:else}
  <div bind:this={rootEl} class={cn('svadmin-color-picker-root inline-flex items-center gap-2', slotMap.classes.root, className)} style={slotMap.styles.root} data-svadmin-component="ColorPicker">
    {#if name}
      <input type="hidden" {name} {value} {disabled} />
    {/if}
    <Popover.Root
      bind:open
      onOpenChange={(nextOpen) => {
        if (!nextOpen && value && mode !== 'gradient') {
          recordRecentColor(value);
        }
        onopenchange?.(nextOpen);
        onOpenChange?.(nextOpen);
      }}
    >
      <Popover.Trigger {disabled}>
        {#snippet child({ props })}
          <button
            type="button"
            {...props}
            {id}
            {disabled}
            data-size={size}
            data-variant={variant}
            aria-expanded={open}
            data-state={open ? 'open' : 'closed'}
            data-invalid={invalid || undefined}
            aria-label={ariaLabel ?? componentText(i18n, activeLocale, 'colorPicker.placeholder', config.localeMessages)}
            aria-describedby={describedby}
            class={cn(COLOR_PICKER_TRIGGER_CLASS, 'svadmin-color-picker__trigger inline-flex items-center justify-center', slotMap.classes.trigger)}
            style={slotMap.styles.trigger ? `${COLOR_PICKER_BLOCK_SIZE[size]} ${slotMap.styles.trigger}` : COLOR_PICKER_BLOCK_SIZE[size]}
          >
            <span
              class={cn("svadmin-color-picker__swatch-fill h-full w-full rounded-xs", slotMap.classes.swatch)}
              style={value ? `background: ${value};` : undefined}
            ></span>
          </button>
        {/snippet}
      </Popover.Trigger>
      <Popover.Content
        class={cn("svadmin-color-panel w-64 p-3", slotMap.classes.panel)} style={slotMap.styles.panel}
        side={placement.startsWith('top') ? 'top' : 'bottom'}
        align={placement.endsWith('Right') ? 'end' : 'start'}
        dir={isRtl ? 'rtl' : 'ltr'}
      >
        <div>
        {#snippet colorPanelInner()}
        {#if allowModeSwitch}
          <div class="mb-2 flex items-center gap-1" role="group" aria-label={cpText('colorPicker.colorMode', 'Color mode', '颜色模式')}>
            {#each ['single', 'gradient'] as const as m (m)}
              <Button
                type="button"
                variant={mode === m ? 'default' : 'outline'}
                size="xs"
                data-color-mode={m}
                onclick={() => switchMode(m)}
              >
                {m === 'single'
                  ? componentText(i18n, activeLocale, 'colorPicker.solid', config.localeMessages)
                  : componentText(i18n, activeLocale, 'colorPicker.gradient', config.localeMessages)}
              </Button>
            {/each}
          </div>
        {/if}

        {#if mode === 'gradient'}
          <div class={cn("mb-3 space-y-2 border-b border-border pb-2", slotMap.classes.gradientBar)} style={slotMap.styles.gradientBar} data-svadmin-gradient-panel>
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
                aria-label={cpText('colorPicker.gradientAngle', 'Gradient angle', '渐变角度')}
                class="flex-1"
                oninput={(e: Event) => commitGradient({ ...gradient, angle: Number((e.currentTarget as HTMLInputElement).value) }, { complete: false })}
                onchange={(e: Event) => commitGradient({ ...gradient, angle: Number((e.currentTarget as HTMLInputElement).value) }, { complete: true })}
              />
            </label>
            <div class="flex flex-wrap items-center gap-1">
              {#each gradient.stops as stop, idx (idx)}
                <button
                  type="button"
                  class={cn(
                    'inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-xs',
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
              <Button type="button" variant="outline" size="xs" data-svadmin-gradient-add-stop aria-label={cpText('colorPicker.addStop', 'Add gradient stop', '添加色标')} onclick={addGradientStop}><Plus class="h-3 w-3" /></Button>
              {#if gradient.stops.length > 2}
                <Button type="button" variant="ghost" size="xs" data-svadmin-gradient-remove-stop aria-label={cpText('colorPicker.removeStop', 'Remove gradient stop', '删除色标')} onclick={() => removeGradientStop(activeStopIndex)}><Trash2 class="h-3 w-3" /></Button>
              {/if}
              {#if gradient.stops.length > 0}
                <input
                  type="number" min="0" max="100"
                  value={gradient.stops[activeStopIndex]?.percent ?? 0}
                  data-svadmin-gradient-stop-percent
                  aria-label={cpText('colorPicker.stopPercent', 'Stop position percent', '色标位置百分比')}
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
            aria-label={cpText('colorPicker.saturationAndBrightness', 'Saturation and brightness', '饱和度与明度')}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(hsva.s)}
            aria-valuetext={`${Math.round(hsva.s)}% ${Math.round(hsva.v)}%`}
          class="svadmin-color-panel__sv relative h-32 w-full cursor-crosshair rounded border border-border overflow-hidden"
          style={`background-color: ${activeHueStyle};`}
          onpointerdown={startSvPointerDrag}
          onmousedown={startSvMouseDrag}
          onkeydown={(e) => {
            if (disabled) return;
            const delta = e.shiftKey ? 1 : 5;
            const rtl = isRtlDirection(svSurface, config.direction);
            const incKey = rtl ? 'ArrowLeft' : 'ArrowRight';
            const decKey = rtl ? 'ArrowRight' : 'ArrowLeft';
            if (e.key === incKey) {
              e.preventDefault();
              commitHsva({ ...hsva, s: Math.min(100, hsva.s + delta) });
            } else if (e.key === decKey) {
              e.preventDefault();
              commitHsva({ ...hsva, s: Math.max(0, hsva.s - delta) });
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              commitHsva({ ...hsva, v: Math.min(100, hsva.v + delta) });
            } else if (e.key === 'ArrowDown') {
              e.preventDefault();
              commitHsva({ ...hsva, v: Math.max(0, hsva.v - delta) });
            }
          }}
        >
          <div class="svadmin-color-panel__sv-white absolute inset-0 [background:linear-gradient(to_right,var(--svadmin-color-gamut-white,Canvas),transparent)] rtl:[background:linear-gradient(to_left,var(--svadmin-color-gamut-white,Canvas),transparent)]"></div>
          <div class="svadmin-color-panel__sv-black absolute inset-0 [background:linear-gradient(to_top,var(--svadmin-color-gamut-black,CanvasText),transparent)]"></div>
          <span
            class="pointer-events-none absolute h-3 w-3 -translate-x-1/2 rtl:translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[var(--svadmin-text-white,Canvas)] shadow"
            style={`inset-inline-start: ${hsva.s}%; top: ${100 - hsva.v}%;`}
          ></span>
        </div>

        <div class="mt-3 space-y-2">
          <label class="block">
            <span class="sr-only">{cpText('colorPicker.hue', 'Hue', '色相')}</span>
            <input
              type="range"
              min="0"
              max="360"
              value={hsva.h}
              data-svadmin-color-hue
              class="svadmin-color-panel__hue h-2.5 w-full appearance-none rounded-full [background:linear-gradient(to_right,var(--svadmin-color-gamut-hue-stops))] rtl:[background:linear-gradient(to_left,var(--svadmin-color-gamut-hue-stops))]"
              oninput={(e) => commitHsva({ ...hsva, h: Number((e.currentTarget as HTMLInputElement).value) }, format, { recordRecent: false, complete: false })}
              onchange={(e) => commitHsva({ ...hsva, h: Number((e.currentTarget as HTMLInputElement).value) }, format, { recordRecent: true, complete: true })}
            />
          </label>
          {#if effectiveShowAlpha}
            <label class="block">
              <span class="sr-only">{cpText('colorPicker.alpha', 'Alpha', '透明度')}</span>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={hsva.a}
                data-svadmin-color-alpha
                class="svadmin-color-panel__alpha h-2.5 w-full appearance-none rounded-full [background:linear-gradient(to_right,transparent,var(--foreground))] rtl:[background:linear-gradient(to_left,transparent,var(--foreground))]"
                oninput={(e) => commitHsva({ ...hsva, a: Number((e.currentTarget as HTMLInputElement).value) }, format, { recordRecent: false, complete: false })}
                onchange={(e) => commitHsva({ ...hsva, a: Number((e.currentTarget as HTMLInputElement).value) }, format, { recordRecent: true, complete: true })}
              />
            </label>
          {/if}

          <div class="flex flex-wrap items-center gap-1" role="group" aria-label={cpText('colorPicker.colorFormat', 'Color format', '颜色格式')}>
            {#each ['hex', 'rgb', 'hsb', 'hsl', 'hsv'] as const as fmt (fmt)}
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
                type="button" variant="outline" size="icon-sm" data-svadmin-color-eyedropper
                aria-label={cpText('colorPicker.eyedropper', 'Pick color from screen', '屏幕取色')}
                onclick={() => void pickWithEyeDropper()}
              ><Pipette class="h-3.5 w-3.5" /></Button>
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
                {componentText(i18n, activeLocale, 'colorPicker.clear', config.localeMessages)}
              </Button>
            {/if}
          </div>

          {#if presetGroups.length > 0 || mergedHistory.length > 0}
            <div class={cn("space-y-1.5 border-t border-border pt-2", slotMap.classes.presets)} style={slotMap.styles.presets}>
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
                  <div class="mb-1 text-xs text-muted-foreground">{componentText(i18n, activeLocale, 'colorPicker.history', config.localeMessages)}</div>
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
        {/snippet}
        {#if !destroyTooltipOnHide || open}
          {#if panelRender}{@render panelRender(colorPanelInner)}{:else}{@render colorPanelInner()}{/if}
        {/if}
        </div>
      </Popover.Content>
    </Popover.Root>

    {#if showText}
      <span class="svadmin-color-picker__text font-mono text-xs text-foreground">
        {typeof showText === 'function' ? showText(value || '') : (value || '—')}
      </span>
    {/if}
  </div>
{/if}
