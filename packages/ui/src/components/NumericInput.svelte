<script module lang="ts">
  export type { NumericInputControlsMode, NumericInputMode } from './numeric-input-helpers.js';
</script>

<script lang="ts">
  import { onDestroy, type Snippet } from 'svelte';
  import { ChevronDown, ChevronUp, Minus, Plus, X } from '@lucide/svelte';
  import { Input } from './ui/input/index.js';
  import {
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '../semantic-anatomy.js';
  import { useComponentConfig, resolveControlSize, type ControlVariant } from './component-config.js';
  import { useOptionalDeclarativeFormContext } from './form-context.svelte.js';
  import { cn } from '../utils.js';
  import { useTranslation } from '@svadmin/core/i18n';
  import {
    clampBigDecimal,
    parseBigDecimal,
    scaleBigDecimalBy100,
    stepBigDecimal,
  } from '@svadmin/core/big-decimal';
  import {
    addNumericStep,
    formatNumericEditingText,
    formatNumericValue,
    isNumericInputLocale,
    parseNumericInput,
    type NumericInputLocale,
  } from './numeric-format.js';
  import {
    computeDigitPreservingCaretOffset,
    evaluateNumericWheelGuard,
  } from '../micro-ergonomics-guards.js';
  import {
    createNumericAutoRepeatController,
    resolveBigDecimalNumericStep,
    resolveNumericContainerSurfaceClass,
    resolveNumericControlSizeClasses,
    type NumericInputControlsMode as ControlsMode,
    type NumericInputMode as InputMode,
  } from './numeric-input-helpers.js';

  interface Props {
    value?: number | null | undefined;
    mode?: InputMode | undefined;
    currency?: string | undefined;
    scale?: '100' | '1' | undefined;
    locale?: NumericInputLocale | undefined;
    min?: number | undefined;
    max?: number | undefined;
    step?: number | undefined;
    minString?: string | undefined;
    maxString?: string | undefined;
    stepString?: string | undefined;
    precision?: number | undefined;
    controls?: boolean | undefined;
    hideControl?: boolean | undefined;
    controlsMode?: ControlsMode | undefined;
    changeOnWheel?: boolean | undefined;
    allowClear?: boolean | undefined;
    onclear?: (() => void) | undefined;
    formatter?: ((value: string) => string) | undefined;
    parser?: ((displayValue: string) => string) | undefined;
    prefix?: string | Snippet | undefined;
    suffix?: string | Snippet | undefined;
    stringMode?: boolean | undefined;
    stringValue?: string | null | undefined;
    onstringchange?: ((value: string | null) => void) | undefined;
    id?: string | undefined;
    name?: string | undefined;
    placeholder?: string | undefined;
    size?: 'mini' | 'small' | 'default' | 'large' | undefined;
    readonly?: boolean | undefined;
    variant?: ControlVariant | undefined;
    status?: 'normal' | 'error' | 'warning' | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'NumberInput'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'NumberInput'>> | undefined;
    style?: string | undefined;
    class?: string | undefined;
    onchange?: ((value: number | null) => void) | undefined;
    onChange?: ((value: number | null) => void) | undefined;
  }

  let {
    value = $bindable(null),
    mode = 'number',
    currency,
    scale = '100',
    locale,
    min,
    max,
    step,
    minString,
    maxString,
    stepString,
    precision,
    controls = true,
    hideControl = false,
    controlsMode = 'embed',
    changeOnWheel = false,
    allowClear = false,
    onclear,
    formatter,
    parser,
    prefix,
    suffix,
    stringMode = false,
    stringValue = $bindable(null),
    onstringchange,
    id,
    name,
    placeholder,
    size: sizeProp,
    readonly = false,
    variant: variantProp,
    status = 'normal',
    disabled: disabledProp,
    required = false,
    invalid = false,
    describedby,
    classNames,
    styles,
    style,
    class: className = '',
    onchange,
    onChange,
  }: Props = $props();

  const showControls = $derived(controls && !hideControl);
  const effectiveControlsMode = $derived(mode === 'spinner' || controlsMode === 'spinner' ? 'button' : controlsMode);
  const normalizedPrecision = $derived(
    precision == null || !Number.isFinite(precision) ? undefined : Math.min(20, Math.max(0, Math.trunc(precision))),
  );
  const bigDecimalPrecision = $derived(
    precision == null || !Number.isFinite(precision) ? undefined : Math.min(64, Math.max(0, Math.trunc(precision))),
  );

  const i18n = useTranslation();
  const config = useComponentConfig();
  const formCtx = useOptionalDeclarativeFormContext();
  const disabled = $derived(disabledProp ?? formCtx?.disabled() ?? config.componentDisabled ?? false);
  const variant = $derived(variantProp ?? config.variant);
  const resolvedSize = $derived(
    resolveControlSize(sizeProp ?? formCtx?.size(), undefined, config.componentSize, config.density),
  );
  const isError = $derived(invalid || status === 'error');
  const isWarning = $derived(!isError && status === 'warning');
  const slotMap = $derived(
    resolveSemanticAnatomy({
      component: 'NumberInput',
      props: { mode, controls: showControls, controlsMode: effectiveControlsMode, disabled, readonly, size: resolvedSize, variant, status },
      baseStyles: { root: style },
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles,
    }),
  );
  const sizeClasses = $derived(resolveNumericControlSizeClasses(resolvedSize));
  const containerSurfaceClass = $derived(
    resolveNumericContainerSurfaceClass({ disabled, variant, isError, isWarning }),
  );

  const localeValue = $derived(isNumericInputLocale(locale) ? locale : undefined);
  const localeRequested = $derived(locale !== undefined);
  const localeUnsupported = $derived(localeRequested && localeValue === undefined);

  let localeFocused = $state(false);
  let localeDraft = $state<string | null>(null);
  let localeInvalid = $state(false);
  let observedValue = $state<number | null | undefined>(undefined);
  let observedLocale = $state<string | NumericInputLocale | undefined>(undefined);
  let localeInputElement = $state<HTMLInputElement | null>(null);
  let localeComposing = $state(false);
  let composedText: string | null = null;
  let customFocused = $state(false);
  let customDraft = $state<string | null>(null);

  const autoRepeat = createNumericAutoRepeatController({
    isBlocked: () => disabled || readonly,
    onStep: (dir) => stepBy(dir),
  });
  onDestroy(() => autoRepeat.stop());

  const localeBoundaryInvalid = $derived.by(() => {
    if (!localeRequested || value == null) return false;
    if (!Number.isFinite(value) || !Number.isFinite(displayNumber)) return true;
    const lower = min != null && Number.isFinite(min) ? min : undefined;
    const upper = max != null && Number.isFinite(max) ? max : undefined;
    return (lower !== undefined && value < lower) || (upper !== undefined && value > upper);
  });

  const localeErrorMessage = $derived(
    localeUnsupported
      ? i18n.t('validation.invalidFormat')
      : localeInvalid || localeBoundaryInvalid || localeComposing
        ? i18n.t('validation.invalidNumber')
        : '',
  );

  const displayNumber = $derived.by(() => {
    if (value == null || !Number.isFinite(value)) return null;
    const scaled = mode === 'percent' && scale === '1' ? value * 100 : value;
    return Number.isFinite(scaled) ? scaled : null;
  });

  const displayValue = $derived.by(() => {
    if (displayNumber == null) return '';
    return normalizedPrecision === undefined ? String(displayNumber) : displayNumber.toFixed(normalizedPrecision);
  });

  const localizedDisplay = $derived(
    localeValue ? formatNumericValue(localeValue, displayNumber, normalizedPrecision) : displayValue,
  );
  const localizedEditing = $derived(
    localeValue ? formatNumericEditingText(localeValue, displayNumber, normalizedPrecision) : displayValue,
  );

  const inputValue = $derived(
    localeRequested
      ? localeDraft ?? (localeFocused && localeValue ? localizedEditing : localeValue ? localizedDisplay : displayValue)
      : displayValue,
  );

  const useCustomTextMode = $derived(!localeRequested && (Boolean(formatter) || stringMode));
  const customRawText = $derived(
    customDraft !== null ? customDraft : stringMode ? (stringValue ?? displayValue) : displayValue,
  );
  const customInputValue = $derived(
    customFocused ? customRawText : formatter ? formatter(customRawText) : customRawText,
  );
  const submittedValue = $derived(
    stringMode && stringValue ? stringValue : value == null || !Number.isFinite(value) ? '' : String(value),
  );
  const hiddenDisabled = $derived(
    disabled || localeInvalid || localeUnsupported || localeBoundaryInvalid || localeComposing,
  );

  $effect(() => {
    if (!localeRequested) return;
    const current = value;
    const finite = current == null || Number.isFinite(current);
    const display = displayNumber;
    if (!finite || display == null) {
      if (!Object.is(current, observedValue)) {
        observedValue = current;
        localeInvalid = false;
      }
      localeDraft = null;
      return;
    }
    if (Object.is(current, observedValue)) return;
    observedValue = current;
    localeInvalid = false;
    localeDraft = localeFocused && localeValue
      ? formatNumericEditingText(localeValue, display, normalizedPrecision)
      : null;
  });

  $effect(() => {
    const nextLocale = locale;
    if (Object.is(nextLocale, observedLocale)) return;
    observedLocale = nextLocale;
    localeFocused = false;
    localeDraft = null;
    localeInvalid = false;
    localeComposing = false;
    composedText = null;
    observedValue = value;
  });

  $effect(() => {
    localeInputElement?.setCustomValidity(localeErrorMessage);
  });

  const displayMin = $derived(mode === 'percent' && scale === '1' && min != null ? min * 100 : min);
  const displayMax = $derived(mode === 'percent' && scale === '1' && max != null ? max * 100 : max);
  const explicitDisplayStep = $derived.by(() => {
    if (step == null || !Number.isFinite(step) || step <= 0) return undefined;
    const scaled = mode === 'percent' && scale === '1' ? step * 100 : step;
    return Number.isFinite(scaled) && scaled > 0 ? scaled : undefined;
  });
  const displayStep = $derived(
    explicitDisplayStep
      ?? (mode === 'percent' && scale === '1' ? 1 : normalizedPrecision === undefined ? undefined : 10 ** -normalizedPrecision),
  );
  const resolvedStep = $derived(displayStep ?? 'any');

  function clamp(next: number): number {
    return Math.min(max ?? next, Math.max(min ?? next, next));
  }

  function commit(next: number | null): void {
    observedValue = next;
    value = next;
    onchange?.(next);
    onChange?.(next);
  }

  function handleLegacyInput(event: Event): void {
    const input = event.currentTarget;
    if (!(input instanceof HTMLInputElement) || disabled) return;
    if (input.value === '') {
      commit(null);
      return;
    }
    const parsed = Number(input.value);
    if (!Number.isFinite(parsed)) return;
    const stored = mode === 'percent' && scale === '1' ? parsed / 100 : parsed;
    commit(clamp(stored));
  }

  function applyLocaleText(text: string): void {
    if (!localeValue) return;
    localeDraft = text;
    const parsed = parseNumericInput(localeValue, text);
    if (!parsed.ok) {
      localeInvalid = true;
      localeInputElement?.setCustomValidity(i18n.t('validation.invalidNumber'));
      return;
    }
    localeInvalid = false;
    localeInputElement?.setCustomValidity('');
    if (parsed.value === null) {
      commit(null);
      return;
    }
    const stored = mode === 'percent' && scale === '1' ? parsed.value / 100 : parsed.value;
    commit(clamp(stored));
  }

  function handleLocaleInput(event: Event): void {
    const input = event.currentTarget;
    if (!(input instanceof HTMLInputElement) || disabled) return;
    const text = input.value;
    if (localeUnsupported) {
      localeDraft = text;
      return;
    }
    if (!localeValue) return;
    localeDraft = text;
    if (localeComposing || (typeof InputEvent !== 'undefined' && event instanceof InputEvent && event.isComposing)) {
      return;
    }
    if (composedText !== null && text === composedText) {
      composedText = null;
      return;
    }
    composedText = null;
    applyLocaleText(text);
  }

  function handleCompositionStart(): void {
    if (disabled || localeUnsupported || !localeValue) return;
    localeComposing = true;
  }

  function handleCompositionEnd(event: Event): void {
    const input = event.currentTarget;
    if (!(input instanceof HTMLInputElement) || disabled || localeUnsupported || !localeValue) return;
    localeComposing = false;
    composedText = input.value;
    applyLocaleText(input.value);
  }

  function handleLocaleFocus(): void {
    if (disabled || localeUnsupported || !localeValue) return;
    localeFocused = true;
    observedValue = value;
    if (!localeInvalid) localeDraft = localizedEditing;
  }

  function handleLocaleBlur(): void {
    localeFocused = false;
    if (!localeInvalid) localeDraft = null;
  }

  function stepBy(direction: 1 | -1): void {
    if (disabled || readonly || localeUnsupported) return;
    if (stringMode) {
      const effMin = minString ?? (displayMin !== undefined ? String(displayMin) : undefined);
      const effMax = maxString ?? (displayMax !== undefined ? String(displayMax) : undefined);
      const baseStr = stringValue ?? (displayNumber !== null ? String(displayNumber) : undefined) ?? effMin ?? '0';
      const stepStr = resolveBigDecimalNumericStep({
        stepString,
        explicitDisplayStep,
        mode,
        scale,
        bigDecimalPrecision,
      });
      const nextStr = stepBigDecimal(baseStr, stepStr, direction, {
        min: effMin,
        max: effMax,
        precision: bigDecimalPrecision,
      });
      if (nextStr !== null) {
        stringValue = nextStr;
        onstringchange?.(nextStr);
        customDraft = customFocused ? nextStr : null;
        const storedStr = mode === 'percent' && scale === '1'
          ? (scaleBigDecimalBy100(nextStr, 'div100') ?? nextStr)
          : nextStr;
        const approx = Number(storedStr);
        if (Number.isFinite(approx)) commit(approx);
        return;
      }
    }
    const increment = displayStep !== undefined && Number.isFinite(displayStep) && displayStep > 0 ? displayStep : 1;
    const base = value ?? min ?? 0;
    const displayedBase = mode === 'percent' && scale === '1' ? base * 100 : base;
    const nextDisplayed = addNumericStep(displayedBase, increment, direction);
    const stored = mode === 'percent' && scale === '1' ? nextDisplayed / 100 : nextDisplayed;
    const next = clamp(stored);
    if (localeRequested && localeValue) {
      localeInvalid = false;
      localeInputElement?.setCustomValidity('');
      localeDraft = formatNumericEditingText(
        localeValue,
        mode === 'percent' && scale === '1' ? next * 100 : next,
        normalizedPrecision,
      );
    }
    if (useCustomTextMode) customDraft = null;
    commit(next);
  }

  function handleCustomInput(event: Event): void {
    const input = event.currentTarget;
    if (!(input instanceof HTMLInputElement) || disabled) return;
    const raw = input.value;
    const rawCaret = input.selectionStart;
    const trimmed = (parser ? parser(raw) : raw).trim();
    customDraft = trimmed;
    if (trimmed === '') {
      if (stringMode) {
        stringValue = null;
        onstringchange?.(null);
      }
      commit(null);
      return;
    }
    if (stringMode) {
      if (parseBigDecimal(trimmed) !== null) {
        const effMin = minString ?? (displayMin !== undefined ? String(displayMin) : undefined);
        const effMax = maxString ?? (displayMax !== undefined ? String(displayMax) : undefined);
        const clampedStr = clampBigDecimal(trimmed, effMin, effMax) ?? trimmed;
        stringValue = clampedStr;
        if (clampedStr !== trimmed) customDraft = clampedStr;
        onstringchange?.(clampedStr);
        const storedStr = mode === 'percent' && scale === '1'
          ? (scaleBigDecimalBy100(clampedStr, 'div100') ?? clampedStr)
          : clampedStr;
        const numeric = Number(storedStr);
        if (Number.isFinite(numeric)) commit(numeric);
      }
      syncFormattedCaret(input, raw, rawCaret);
      return;
    }
    const numeric = Number(trimmed);
    if (!Number.isFinite(numeric)) return;
    const stored = mode === 'percent' && scale === '1' ? numeric / 100 : numeric;
    commit(clamp(stored));
    syncFormattedCaret(input, raw, rawCaret);
  }

  function handleCustomFocus(): void {
    if (disabled) return;
    customFocused = true;
    customDraft = stringMode ? (stringValue ?? displayValue) : displayValue;
  }

  function handleCustomBlur(): void {
    customFocused = false;
    customDraft = null;
  }

  function handleCustomKeyDown(event: KeyboardEvent): void {
    if (disabled || readonly) return;
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      stepBy(event.key === 'ArrowUp' ? 1 : -1);
    }
  }

  function handleLocaleKeyDown(event: KeyboardEvent): void {
    if (disabled || readonly || localeUnsupported || !localeValue) return;
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    event.preventDefault();
    if (localeComposing || event.isComposing) return;
    stepBy(event.key === 'ArrowUp' ? 1 : -1);
  }

  const hasClearableValue = $derived(
    !disabled && !readonly && allowClear && (stringMode ? Boolean(stringValue) : value !== null && value !== undefined),
  );
  const atMinBound = $derived(min !== undefined && value !== null && value !== undefined && value <= min);
  const atMaxBound = $derived(max !== undefined && value !== null && value !== undefined && value >= max);

  function handleClear(): void {
    if (disabled || readonly) return;
    customDraft = '';
    if (stringMode) {
      stringValue = null;
      onstringchange?.(null);
    }
    commit(null);
    onclear?.();
  }

  function handleWheelGuard(event: WheelEvent): void {
    const activeEl = typeof document !== 'undefined' ? document.activeElement : null;
    const rootEl = event.currentTarget instanceof HTMLElement ? event.currentTarget : null;
    const isFocused = Boolean(activeEl && rootEl?.contains(activeEl));
    if (!isFocused) return;
    const decision = evaluateNumericWheelGuard({
      changeOnWheel,
      isFocused,
      disabled,
      readonly,
      deltaY: event.deltaY,
    });
    if (decision.blockMutation) {
      if (activeEl instanceof HTMLInputElement && activeEl.type === 'number') activeEl.blur();
      return;
    }
    if (decision.stepDelta !== 0) {
      event.preventDefault();
      stepBy(decision.stepDelta);
    }
  }

  function syncFormattedCaret(input: HTMLInputElement, rawBefore: string, rawCaret: number | null): void {
    if (!formatter || rawCaret === null) return;
    queueMicrotask(() => {
      if (typeof document !== 'undefined' && document.activeElement === input) {
        const nextOffset = computeDigitPreservingCaretOffset(rawBefore, rawCaret, input.value);
        input.setSelectionRange(nextOffset, nextOffset);
      }
    });
  }

  const innerInputClass = $derived(
    cn(
      'min-w-0 flex-1 rounded-none !border-0 !bg-transparent !shadow-none !outline-none focus-visible:!outline-none focus-visible:!ring-0 tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none',
      slotMap.classes.input,
    ),
  );
</script>

<div
  class={cn(
    'svadmin-numeric-input group/numeric flex w-full items-stretch',
    showControls && effectiveControlsMode === 'button' ? 'gap-0' : 'overflow-hidden rounded-[2px] border transition-colors',
    !(showControls && effectiveControlsMode === 'button') && [sizeClasses.controlHeightClass, containerSurfaceClass],
    slotMap.classes.root,
    className,
  )}
  style={slotMap.styles.root}
  data-numeric-input={mode}
  data-variant={variant}
  data-status={isError ? 'error' : isWarning ? 'warning' : undefined}
  data-disabled={disabled ? 'true' : undefined}
  data-change-on-wheel={changeOnWheel ? 'true' : 'false'}
  data-controls-mode={showControls ? effectiveControlsMode : undefined}
  onwheel={handleWheelGuard}
>
  {#if showControls && effectiveControlsMode === 'button'}
    <button
      type="button"
      class={cn(
        'inline-flex shrink-0 items-center justify-center rounded-s-[2px] rounded-e-none border-0 bg-[var(--svadmin-fill-3)] text-foreground transition-colors hover:bg-[var(--svadmin-fill-4)] active:bg-[var(--svadmin-fill-4)] cursor-pointer disabled:cursor-not-allowed disabled:bg-[var(--svadmin-fill-2)] disabled:text-[var(--svadmin-text-4)]',
        sizeClasses.buttonSquareClass,
        slotMap.classes.decrement,
      )}
      style={slotMap.styles.decrement}
      data-numeric-step="down"
      aria-label="Decrease"
      disabled={disabled || readonly || atMinBound}
      onpointerdown={(e) => autoRepeat.start(-1, e)}
      onpointerup={() => autoRepeat.stop()}
      onpointerleave={() => autoRepeat.stop()}
      onpointercancel={() => autoRepeat.stop()}
      onclick={() => autoRepeat.handleClick(-1)}
    >
      <Minus class="size-3.5" aria-hidden="true" />
    </button>
  {/if}

  <div
    class={cn(
      'flex min-w-0 flex-1 items-center',
      showControls && effectiveControlsMode === 'button' && [
        'border-y transition-colors',
        sizeClasses.controlHeightClass,
        containerSurfaceClass,
        variant !== 'underlined' && 'rounded-none',
      ],
    )}
  >
    {#if prefix}
      <span class="svadmin-numeric-prefix inline-flex shrink-0 items-center ps-2.5 text-xs text-muted-foreground" data-slot="numeric-prefix">
        {#if typeof prefix === 'string'}{prefix}{:else}{@render prefix()}{/if}
      </span>
    {/if}
    {#if mode === 'currency' && currency}
      <span class="shrink-0 ps-2.5 text-xs text-muted-foreground" aria-hidden="true">{currency}</span>
    {/if}
    {#if localeRequested}
      {#if name}
        <input type="hidden" {name} value={submittedValue} disabled={hiddenDisabled} data-numeric-submit-value />
      {/if}
      <Input
        bind:ref={localeInputElement}
        {id}
        type="text"
        inputmode="decimal"
        role="spinbutton"
        lang={localeValue}
        value={inputValue}
        min={displayMin}
        max={displayMax}
        step={resolvedStep}
        aria-valuemin={displayMin}
        aria-valuemax={displayMax}
        aria-valuenow={displayNumber ?? undefined}
        {placeholder}
        size={resolvedSize}
        variant="borderless"
        {disabled}
        {readonly}
        {required}
        class={innerInputClass}
        style={slotMap.styles.input}
        aria-invalid={isError || localeInvalid || localeBoundaryInvalid || localeUnsupported || undefined}
        aria-describedby={describedby}
        onfocus={handleLocaleFocus}
        onblur={handleLocaleBlur}
        onkeydown={handleLocaleKeyDown}
        oninput={handleLocaleInput}
        oncompositionstart={handleCompositionStart}
        oncompositionend={handleCompositionEnd}
      />
    {:else if useCustomTextMode}
      {#if name}
        <input type="hidden" {name} value={submittedValue} {disabled} data-numeric-submit-value />
      {/if}
      <Input
        {id}
        type="text"
        inputmode="decimal"
        role="spinbutton"
        value={customInputValue}
        min={displayMin}
        max={displayMax}
        step={resolvedStep}
        aria-valuemin={displayMin}
        aria-valuemax={displayMax}
        aria-valuenow={displayNumber ?? undefined}
        {placeholder}
        size={resolvedSize}
        variant="borderless"
        {disabled}
        {readonly}
        {required}
        class={innerInputClass}
        style={slotMap.styles.input}
        aria-invalid={isError || undefined}
        aria-describedby={describedby}
        onfocus={handleCustomFocus}
        onblur={handleCustomBlur}
        onkeydown={handleCustomKeyDown}
        oninput={handleCustomInput}
      />
    {:else}
      <Input
        {id}
        {name}
        type="number"
        value={displayValue}
        min={displayMin}
        max={displayMax}
        step={resolvedStep}
        {placeholder}
        size={resolvedSize}
        variant="borderless"
        {disabled}
        {readonly}
        {required}
        class={innerInputClass}
        style={slotMap.styles.input}
        aria-invalid={isError || undefined}
        aria-describedby={describedby}
        oninput={handleLegacyInput}
      />
    {/if}
    {#if hasClearableValue}
      <button
        type="button"
        class="inline-flex size-4 shrink-0 items-center justify-center rounded-full me-1.5 text-muted-foreground hover:text-foreground cursor-pointer"
        data-numeric-clear
        aria-label={i18n.t('common.clear', undefined) ?? 'Clear'}
        onclick={handleClear}
      >
        <X class="size-3" aria-hidden="true" />
      </button>
    {/if}
    {#if suffix}
      <span class="svadmin-numeric-suffix inline-flex shrink-0 items-center pe-2.5 text-xs text-muted-foreground" data-slot="numeric-suffix">
        {#if typeof suffix === 'string'}{suffix}{:else}{@render suffix()}{/if}
      </span>
    {/if}
    {#if mode === 'percent'}
      <span class="shrink-0 pe-2.5 text-xs text-muted-foreground" aria-hidden="true">%</span>
    {/if}
  </div>

  {#if showControls && effectiveControlsMode === 'button'}
    <button
      type="button"
      class={cn(
        'inline-flex shrink-0 items-center justify-center rounded-e-[2px] rounded-s-none border-0 bg-[var(--svadmin-fill-3)] text-foreground transition-colors hover:bg-[var(--svadmin-fill-4)] active:bg-[var(--svadmin-fill-4)] cursor-pointer disabled:cursor-not-allowed disabled:bg-[var(--svadmin-fill-2)] disabled:text-[var(--svadmin-text-4)]',
        sizeClasses.buttonSquareClass,
        slotMap.classes.increment,
      )}
      style={slotMap.styles.increment}
      data-numeric-step="up"
      aria-label="Increase"
      disabled={disabled || readonly || atMaxBound}
      onpointerdown={(e) => autoRepeat.start(1, e)}
      onpointerup={() => autoRepeat.stop()}
      onpointerleave={() => autoRepeat.stop()}
      onpointercancel={() => autoRepeat.stop()}
      onclick={() => autoRepeat.handleClick(1)}
    >
      <Plus class="size-3.5" aria-hidden="true" />
    </button>
  {:else if showControls && effectiveControlsMode === 'embed' && !readonly}
    <div
      data-slot="numeric-stepper"
      class={cn(
        'svadmin-numeric-steppers flex w-[22px] shrink-0 flex-col divide-y divide-border border-s border-border bg-[var(--svadmin-fill-2)] opacity-0 transition-opacity group-hover/numeric:opacity-100 group-focus-within/numeric:opacity-100 [@media(hover:none)]:opacity-100',
        disabled && 'opacity-60',
        slotMap.classes.stepper,
      )}
      style={slotMap.styles.stepper}
    >
      <button
        type="button"
        class={cn(
          'inline-flex flex-1 items-center justify-center bg-transparent text-muted-foreground transition-colors hover:bg-[var(--svadmin-fill-3)] hover:text-foreground active:bg-[var(--svadmin-fill-4)] cursor-pointer disabled:cursor-not-allowed disabled:text-[var(--svadmin-text-4)] disabled:hover:bg-transparent',
          slotMap.classes.increment,
        )}
        style={slotMap.styles.increment}
        data-numeric-step="up"
        aria-label="Increase"
        disabled={disabled || atMaxBound}
        onpointerdown={(e) => autoRepeat.start(1, e)}
        onpointerup={() => autoRepeat.stop()}
        onpointerleave={() => autoRepeat.stop()}
        onpointercancel={() => autoRepeat.stop()}
        onclick={() => autoRepeat.handleClick(1)}
      >
        <ChevronUp class="size-3" aria-hidden="true" />
      </button>
      <button
        type="button"
        class={cn(
          'inline-flex flex-1 items-center justify-center bg-transparent text-muted-foreground transition-colors hover:bg-[var(--svadmin-fill-3)] hover:text-foreground active:bg-[var(--svadmin-fill-4)] cursor-pointer disabled:cursor-not-allowed disabled:text-[var(--svadmin-text-4)] disabled:hover:bg-transparent',
          slotMap.classes.decrement,
        )}
        style={slotMap.styles.decrement}
        data-numeric-step="down"
        aria-label="Decrease"
        disabled={disabled || atMinBound}
        onpointerdown={(e) => autoRepeat.start(-1, e)}
        onpointerup={() => autoRepeat.stop()}
        onpointerleave={() => autoRepeat.stop()}
        onpointercancel={() => autoRepeat.stop()}
        onclick={() => autoRepeat.handleClick(-1)}
      >
        <ChevronDown class="size-3" aria-hidden="true" />
      </button>
    </div>
  {/if}
</div>
