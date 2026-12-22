<script lang="ts">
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

  export type NumericInputMode = 'number' | 'currency' | 'percent' | 'spinner';
  export type NumericInputControlsMode = 'embed' | 'button' | 'spinner';

  interface Props {
    value?: number | null | undefined;
    mode?: NumericInputMode | undefined;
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
    controlsMode?: NumericInputControlsMode | undefined;
    changeOnWheel?: boolean | undefined;
    allowClear?: boolean | undefined;
    onclear?: (() => void) | undefined;
    formatter?: ((value: string) => string) | undefined;
    parser?: ((displayValue: string) => string) | undefined;
    prefix?: string | undefined;
    suffix?: string | undefined;
    stringMode?: boolean | undefined;
    stringValue?: string | null | undefined;
    onstringchange?: ((value: string | null) => void) | undefined;
    id?: string | undefined;
    name?: string | undefined;
    placeholder?: string | undefined;
    size?: 'mini' | 'small' | 'default' | 'large' | undefined;
    readonly?: boolean | undefined;
    variant?: ControlVariant | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'NumberInput'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'NumberInput'>> | undefined;
    style?: string | undefined;
    class?: string | undefined;
    onchange?: ((value: number | null) => void) | undefined;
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
    variant,
    disabled: disabledProp,
    required = false,
    invalid = false,
    describedby,
    classNames,
    styles,
    style,
    class: className = '',
    onchange,
  }: Props = $props();

  const effectiveControlsMode = $derived(mode === 'spinner' || controlsMode === 'spinner' ? 'button' : controlsMode);
  const normalizedPrecision = $derived(
    precision == null || !Number.isFinite(precision)
      ? undefined
      : Math.min(20, Math.max(0, Math.trunc(precision))),
  );
  const bigDecimalPrecision = $derived(
    precision == null || !Number.isFinite(precision)
      ? undefined
      : Math.min(64, Math.max(0, Math.trunc(precision))),
  );

  const i18n = useTranslation();
  const config = useComponentConfig();
  const formCtx = useOptionalDeclarativeFormContext();
  const disabled = $derived(disabledProp ?? formCtx?.disabled() ?? config.componentDisabled ?? false);
  const resolvedSize = $derived(
    resolveControlSize(sizeProp ?? formCtx?.size(), undefined, config.componentSize, config.density),
  );
  const slotMap = $derived(
    resolveSemanticAnatomy({
      component: 'NumberInput',
      props: { mode, controls, controlsMode: effectiveControlsMode, disabled, readonly, size: resolvedSize },
      baseStyles: { root: style },
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles,
    }),
  );
  const stepperHeightClass = $derived(
    resolvedSize === 'mini'
      ? 'h-6 w-6'
      : resolvedSize === 'compact'
        ? 'h-7 w-7'
        : resolvedSize === 'lg'
          ? 'h-9 w-9'
          : 'h-8 w-8',
  );
  const embedStepperHalfHeightClass = $derived(
    resolvedSize === 'mini'
      ? 'h-3 w-5'
      : resolvedSize === 'compact'
        ? 'h-3.5 w-5'
        : resolvedSize === 'lg'
          ? 'h-[18px] w-6'
          : 'h-4 w-6',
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
    return normalizedPrecision === undefined
      ? String(displayNumber)
      : displayNumber.toFixed(normalizedPrecision);
  });

  const localizedDisplay = $derived(
    localeValue ? formatNumericValue(localeValue, displayNumber, normalizedPrecision) : displayValue,
  );
  const localizedEditing = $derived(
    localeValue
      ? formatNumericEditingText(localeValue, displayNumber, normalizedPrecision)
      : displayValue,
  );

  const inputValue = $derived(
    localeRequested
      ? localeDraft ?? (localeFocused && localeValue ? localizedEditing : localeValue ? localizedDisplay : displayValue)
      : displayValue,
  );

  const useCustomTextMode = $derived(!localeRequested && (Boolean(formatter) || stringMode));
  const customRawText = $derived(
    customDraft !== null
      ? customDraft
      : stringMode
        ? (stringValue ?? displayValue)
        : displayValue,
  );
  const customInputValue = $derived(
    customFocused
      ? customRawText
      : formatter
        ? formatter(customRawText)
        : customRawText,
  );
  const submittedValue = $derived(
    stringMode && stringValue
      ? stringValue
      : value == null || !Number.isFinite(value) ? '' : String(value),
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
      ?? (mode === 'percent' && scale === '1'
        ? 1
        : normalizedPrecision === undefined
          ? undefined
          : 10 ** -normalizedPrecision),
  );
  const resolvedStep = $derived(displayStep ?? 'any');

  function clamp(next: number): number {
    return Math.min(max ?? next, Math.max(min ?? next, next));
  }

  function commit(next: number | null): void {
    observedValue = next;
    value = next;
    onchange?.(next);
  }

  function handleLegacyInput(event: Event): void {
    const input = event.currentTarget;
    if (!(input instanceof HTMLInputElement) || disabled) return;
    if (input.value === '') {
      value = null;
      onchange?.(null);
      return;
    }
    const parsed = Number(input.value);
    if (!Number.isFinite(parsed)) return;
    const stored = mode === 'percent' && scale === '1' ? parsed / 100 : parsed;
    const next = clamp(stored);
    value = next;
    onchange?.(next);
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

  function resolveBigDecimalStep(): string {
    if (stepString && parseBigDecimal(stepString)) return stepString;
    if (explicitDisplayStep !== undefined) return String(explicitDisplayStep);
    if (mode === 'percent' && scale === '1') return '1';
    if (bigDecimalPrecision !== undefined && bigDecimalPrecision > 0) {
      return `0.${'0'.repeat(bigDecimalPrecision - 1)}1`;
    }
    return '1';
  }

  function stepBy(direction: 1 | -1): void {
    if (disabled || localeUnsupported) return;
    if (stringMode) {
      const effMin = minString ?? (displayMin !== undefined ? String(displayMin) : undefined);
      const effMax = maxString ?? (displayMax !== undefined ? String(displayMax) : undefined);
      const baseStr = stringValue ?? (displayNumber !== null ? String(displayNumber) : undefined) ?? effMin ?? '0';
      const nextStr = stepBigDecimal(baseStr, resolveBigDecimalStep(), direction, {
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
    const increment = displayStep !== undefined && Number.isFinite(displayStep) && displayStep > 0
      ? displayStep
      : 1;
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
    if (useCustomTextMode) {
      customDraft = null;
    }
    commit(next);
  }

  function handleCustomInput(event: Event): void {
    const input = event.currentTarget;
    if (!(input instanceof HTMLInputElement) || disabled) return;
    const raw = input.value;
    const rawCaret = input.selectionStart;
    const parsedStr = parser ? parser(raw) : raw;
    const trimmed = parsedStr.trim();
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
        if (Number.isFinite(numeric)) {
          commit(numeric);
        }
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
    if (disabled) return;
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      stepBy(1);
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      stepBy(-1);
    }
  }

  function handleLocaleKeyDown(event: KeyboardEvent): void {
    if (disabled || localeUnsupported || !localeValue) return;
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    event.preventDefault();
    if (localeComposing || event.isComposing) return;
    stepBy(event.key === 'ArrowUp' ? 1 : -1);
  }

  const hasClearableValue = $derived(
    !disabled && !readonly && allowClear && (stringMode ? Boolean(stringValue) : value !== null && value !== undefined),
  );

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
      if (activeEl instanceof HTMLInputElement && activeEl.type === 'number') {
        activeEl.blur();
      }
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
</script>

<div
  class={cn('svadmin-numeric-input flex items-center justify-between gap-1', slotMap.classes.root, className)}
  style={slotMap.styles.root}
  data-numeric-input={mode}
  data-change-on-wheel={changeOnWheel ? 'true' : 'false'}
  data-controls-mode={controls ? effectiveControlsMode : undefined}
  onwheel={handleWheelGuard}
>
  {#if controls && effectiveControlsMode === 'button'}
    <button
      type="button"
      class={cn(
        'svadmin-button shrink-0 border border-border bg-card bg-[var(--svadmin-fill-2)] text-foreground rounded-[2px] inline-flex items-center justify-center hover:bg-muted disabled:opacity-100 disabled:cursor-not-allowed disabled:bg-[var(--svadmin-fill-2)] disabled:text-[var(--svadmin-text-4)]',
        stepperHeightClass,
        slotMap.classes.decrement,
      )}
      style={slotMap.styles.decrement}
      data-numeric-step="down"
      aria-label="Decrease"
      {disabled}
      onclick={() => stepBy(-1)}
    >-</button>
  {/if}
  {#if prefix}
    <span class="svadmin-numeric-prefix text-muted-foreground shrink-0 text-xs" data-slot="numeric-prefix">{prefix}</span>
  {/if}
  {#if mode === 'currency' && currency}
    <span class="text-muted-foreground shrink-0" aria-hidden="true">{currency}</span>
  {/if}
  {#if localeRequested}
    {#if name}
      <input
        type="hidden"
        {name}
        value={submittedValue}
        disabled={hiddenDisabled}
        data-numeric-submit-value
      />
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
      {variant}
      {disabled}
      {readonly}
      {required}
      class={slotMap.classes.input}
      style={slotMap.styles.input}
      aria-invalid={invalid || localeInvalid || localeBoundaryInvalid || localeUnsupported || undefined}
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
      <input
        type="hidden"
        {name}
        value={submittedValue}
        {disabled}
        data-numeric-submit-value
      />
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
      {variant}
      {disabled}
      {readonly}
      {required}
      class={slotMap.classes.input}
      style={slotMap.styles.input}
      aria-invalid={invalid || undefined}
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
      {variant}
      {disabled}
      {readonly}
      {required}
      class={slotMap.classes.input}
      style={slotMap.styles.input}
      aria-invalid={invalid || undefined}
      aria-describedby={describedby}
      oninput={handleLegacyInput}
    />
  {/if}
  {#if hasClearableValue}
    <button
      type="button"
      class="shrink-0 rounded px-1 text-xs text-muted-foreground hover:text-foreground"
      data-numeric-clear
      aria-label={i18n.t('common.clear', undefined) ?? 'Clear'}
      onclick={handleClear}
    >×</button>
  {/if}
  {#if suffix}
    <span class="svadmin-numeric-suffix text-muted-foreground shrink-0 text-xs" data-slot="numeric-suffix">{suffix}</span>
  {/if}
  {#if mode === 'percent'}
    <span class="text-muted-foreground shrink-0" aria-hidden="true">%</span>
  {/if}
  {#if controls && effectiveControlsMode === 'button'}
    <button
      type="button"
      class={cn(
        'svadmin-button shrink-0 border border-border bg-card bg-[var(--svadmin-fill-2)] text-foreground rounded-[2px] inline-flex items-center justify-center hover:bg-muted disabled:opacity-100 disabled:cursor-not-allowed disabled:bg-[var(--svadmin-fill-2)] disabled:text-[var(--svadmin-text-4)]',
        stepperHeightClass,
        slotMap.classes.increment,
      )}
      style={slotMap.styles.increment}
      data-numeric-step="up"
      aria-label="Increase"
      {disabled}
      onclick={() => stepBy(1)}
    >+</button>
  {:else if controls && effectiveControlsMode === 'embed'}
    <div data-slot="numeric-stepper" class={cn("svadmin-numeric-steppers flex flex-col shrink-0 border border-border rounded-[2px] overflow-hidden bg-card", slotMap.classes.stepper)} style={slotMap.styles.stepper}>
      <button
        type="button"
        class={cn(
          'bg-card text-foreground hover:bg-muted text-[10px] leading-none inline-flex items-center justify-center border-b border-border disabled:opacity-100 disabled:cursor-not-allowed disabled:bg-[var(--svadmin-fill-2)] disabled:text-[var(--svadmin-text-4)]',
          embedStepperHalfHeightClass,
          slotMap.classes.increment,
        )}
        style={slotMap.styles.increment}
        data-numeric-step="up"
        aria-label="Increase"
        {disabled}
        onclick={() => stepBy(1)}
      >+</button>
      <button
        type="button"
        class={cn(
          'bg-card text-foreground hover:bg-muted text-[10px] leading-none inline-flex items-center justify-center disabled:opacity-100 disabled:cursor-not-allowed disabled:bg-[var(--svadmin-fill-2)] disabled:text-[var(--svadmin-text-4)]',
          embedStepperHalfHeightClass,
          slotMap.classes.decrement,
        )}
        style={slotMap.styles.decrement}
        data-numeric-step="down"
        aria-label="Decrease"
        {disabled}
        onclick={() => stepBy(-1)}
      >-</button>
    </div>
  {/if}
</div>
