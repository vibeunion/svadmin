<script lang="ts">
  import { onMount, tick, untrack, type Snippet } from 'svelte';
  import { translateForLocale, useTranslation } from '@svadmin/core/i18n';
  import { resolveSemanticAnatomy, type SemanticSlotResolver, type SemanticSlotsFor } from '../semantic-anatomy.js';
  import { hasComponentConfig, isRtlDirection, resolveSizeToken, useComponentConfig } from './component-config.js';
  import { resolveComponentLocale } from './component-messages.js';
  import { useOptionalDeclarativeFormContext } from './form-context.svelte.js';
  import { cn } from '../utils.js';

  export interface OtpInputProps {
    length?: number;
    value?: string | string[];
    defaultValue?: string | string[];
    type?: 'number' | 'text' | 'alphanumeric';
    mask?: boolean | string;
    disabled?: boolean;
    readonly?: boolean;
    error?: boolean;
    status?: 'error' | 'warning' | 'normal';
    resetOnError?: boolean | undefined;
    variant?: 'outlined' | 'filled' | 'borderless' | 'underlined';
    autoFocus?: boolean;
    size?: 'mini' | 'small' | 'default' | 'large' | 'sm' | 'md' | 'lg';
    separator?: string | ((index: number, character: string) => string | undefined);
    separatorInterval?: number | undefined;
    separatorRender?: Snippet<[{ index: number; character: string }]> | undefined;
    formatter?: (char: string) => string;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'OtpInput'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'OtpInput'>> | undefined;
    style?: string;
    class?: string;
    'aria-label'?: string;
    onchange?: (value: string) => void;
    oncomplete?: (value: string) => void | Promise<void>;
    onFinish?: (value: string) => void | Promise<void>;
  }

  let {
    length = 6,
    value = $bindable(),
    defaultValue = '',
    type = 'alphanumeric',
    mask = false,
    disabled: disabledProp,
    readonly = false,
    error = false,
    status = 'normal',
    resetOnError = false,
    variant: variantProp,
    autoFocus = false,
    size: sizeProp,
    separator,
    separatorInterval,
    separatorRender,
    formatter,
    classNames,
    styles,
    style,
    class: className = '',
    'aria-label': groupAriaLabel,
    onchange,
    oncomplete,
    onFinish,
  }: OtpInputProps = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const provided = hasComponentConfig();
  const formCtx = useOptionalDeclarativeFormContext();
  const activeLocale = $derived(resolveComponentLocale({
    configLocale: provided ? config.locale : undefined,
    i18nLocale: i18n.locale,
  }));
  function otpText(key: string, en: string, zh: string, params?: Record<string, string | number>): string {
    const overridden = config.localeMessages?.[key];
    let text = overridden;
    if (text === undefined) {
      const target = activeLocale.trim().toLowerCase();
      const current = i18n.locale?.trim().toLowerCase();
      const direct = !target || !current || target === current;
      const translated = direct ? i18n.t(key, params) : translateForLocale(activeLocale, key, params);
      if (translated && translated !== key) {
        text = translated;
      } else {
        text = target.startsWith('zh') ? zh : en;
      }
    }
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
      }
    }
    return text;
  }
  const resolvedGroupAriaLabel = $derived(
    groupAriaLabel ?? otpText('otpInput.groupLabel', 'OTP verification code input', '验证码输入'),
  );
  const disabled = $derived(disabledProp ?? formCtx?.disabled() ?? config.componentDisabled ?? false);
  const variant = $derived(variantProp ?? config.componentDefaults['Input']?.variant ?? config.variant);
  const isError = $derived(error || status === 'error');
  const isWarning = $derived(!isError && status === 'warning');
  const customMaskChar = $derived(typeof mask === 'string' && mask.length > 0 ? mask : undefined);
  const usePasswordMask = $derived(mask === true);
  const effectiveSeparatorInterval = $derived(
    separatorInterval && separatorInterval > 0
      ? Math.floor(separatorInterval)
      : length === 4
        ? 2
        : 3,
  );
  const normalizedSize = $derived.by((): 'sm' | 'md' | 'lg' => {
    const raw: string | undefined = sizeProp ?? formCtx?.size();
    if (raw === 'mini' || raw === 'small' || raw === 'sm' || raw === 'compact') return 'sm';
    if (raw === 'large' || raw === 'lg') return 'lg';
    if (raw === 'default' || raw === 'md') return 'md';
    const token = resolveSizeToken(undefined, config);
    if (token === 'mini' || token === 'small') return 'sm';
    if (token === 'large') return 'lg';
    return 'md';
  });

  let internalValue = $state(untrack(() => defaultValue));
  const effectiveValue = $derived(value !== undefined ? value : internalValue);

  let digits = $state<string[]>([]);
  let finishInFlight = $state(false);
  let lastFinishedCode = '';
  let observedErrorState = untrack(() => isError);
  const inputRefs: (HTMLInputElement | null)[] = [];

  function registerInput(node: HTMLInputElement, index: number) {
    inputRefs[index] = node;
    return {
      destroy() {
        if (inputRefs[index] === node) {
          inputRefs[index] = null;
        }
      },
    };
  }

  function clearAndFocusFirst(): void {
    const cleared = Array.from({ length }, () => '');
    digits = cleared;
    lastFinishedCode = '';
    if (value !== undefined) {
      value = Array.isArray(value) ? [...cleared] : '';
    } else {
      internalValue = Array.isArray(internalValue) ? [...cleared] : '';
    }
    for (const ref of inputRefs) {
      if (ref) ref.value = '';
    }
    onchange?.('');
    void tick().then(() => {
      inputRefs[0]?.focus();
    });
  }

  $effect(() => {
    const nowError = isError;
    if (resetOnError && nowError && !observedErrorState) {
      observedErrorState = nowError;
      untrack(() => {
        if (digits.some((d) => d !== '')) {
          clearAndFocusFirst();
        } else {
          void tick().then(() => inputRefs[0]?.focus());
        }
      });
      return;
    }
    observedErrorState = nowError;
  });

  function isValidChar(char: string): boolean {
    if (type === 'number') {
      return /^[0-9]$/.test(char);
    }
    if (type === 'alphanumeric') {
      return /^[a-zA-Z0-9]$/.test(char);
    }
    return char.length === 1;
  }

  function getRawStringValue(): string {
    if (Array.isArray(effectiveValue)) {
      return effectiveValue.join('');
    }
    return effectiveValue || '';
  }

  function syncFromValue() {
    const raw = getRawStringValue();
    const chars = raw.split('').slice(0, length);
    const newDigits = Array.from({ length }, (_, i) => {
      const ch = chars[i] || '';
      return ch && formatter ? formatter(ch) : ch;
    });
    digits = newDigits;
    if (newDigits.some((d) => d === '')) {
      lastFinishedCode = '';
    }
  }

  function isPromiseLike(val: unknown): val is Promise<unknown> {
    return Boolean(val) && (typeof val === 'object' || typeof val === 'function') && typeof (val as { then?: unknown }).then === 'function';
  }

  function triggerFinishOnce(combined: string): void {
    if (finishInFlight || combined === lastFinishedCode) return;
    lastFinishedCode = combined;
    const tasks: Promise<unknown>[] = [];
    try {
      const resComplete = oncomplete?.(combined);
      if (isPromiseLike(resComplete)) tasks.push(resComplete);
      const resFinish = onFinish?.(combined);
      if (isPromiseLike(resFinish)) tasks.push(resFinish);
    } catch {
      if (resetOnError) clearAndFocusFirst();
      return;
    }
    if (tasks.length > 0) {
      finishInFlight = true;
      void Promise.all(tasks)
        .catch(() => {
          finishInFlight = false;
          if (resetOnError) clearAndFocusFirst();
        })
        .finally(() => {
          finishInFlight = false;
        });
    }
  }

  function notifyChange() {
    const combined = digits.join('');
    if (value !== undefined) {
      if (Array.isArray(value)) {
        value = [...digits];
      } else {
        value = combined;
      }
    } else {
      if (Array.isArray(internalValue)) {
        internalValue = [...digits];
      } else {
        internalValue = combined;
      }
    }
    onchange?.(combined);
    if (combined.length === length && digits.every((d) => d !== '')) {
      triggerFinishOnce(combined);
    } else {
      lastFinishedCode = '';
    }
  }

  function handleInput(e: Event, index: number) {
    if (disabled || readonly || finishInFlight) return;
    const input = e.target as HTMLInputElement;
    let rawVal = input.value;
    if (customMaskChar && digits[index] && rawVal.length > customMaskChar.length) {
      if (rawVal.startsWith(customMaskChar)) {
        rawVal = rawVal.slice(customMaskChar.length);
      } else if (rawVal.endsWith(customMaskChar)) {
        rawVal = rawVal.slice(0, rawVal.length - customMaskChar.length);
      }
    }
    const char = rawVal.slice(-1);

    if (char && isValidChar(char)) {
      digits[index] = formatter ? formatter(char) : char;
      if (index < length - 1) {
        inputRefs[index + 1]?.focus();
      }
    } else {
      digits[index] = '';
    }

    if (customMaskChar) {
      input.value = digits[index] ? customMaskChar : '';
    }

    notifyChange();
  }

  function handleKeyDown(e: KeyboardEvent, index: number) {
    if (disabled || readonly || finishInFlight) return;
    if (e.key === 'Backspace') {
      if (digits[index] !== '') {
        digits[index] = '';
        notifyChange();
      } else if (index > 0) {
        digits[index - 1] = '';
        inputRefs[index - 1]?.focus();
        notifyChange();
      }
      e.preventDefault();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      const rtl = isRtlDirection(inputRefs[index], config.direction);
      const delta = e.key === 'ArrowLeft' ? (rtl ? 1 : -1) : (rtl ? -1 : 1);
      const nextIdx = index + delta;
      if (nextIdx >= 0 && nextIdx < length) {
        inputRefs[nextIdx]?.focus();
        e.preventDefault();
      }
    }
  }

  function handlePaste(e: ClipboardEvent) {
    if (disabled || readonly || finishInFlight) return;
    e.preventDefault();
    const pastedText = e.clipboardData?.getData('text') || '';
    if (!pastedText) return;

    let validChars = '';
    for (const char of pastedText) {
      if (isValidChar(char)) {
        validChars += char;
        if (validChars.length === length) break;
      }
    }

    if (!validChars) return;

    const newDigits = [...digits];
    for (let i = 0; i < length; i++) {
      const char = validChars[i];
      if (char) {
        newDigits[i] = formatter ? formatter(char) : char;
      }
    }
    digits = newDigits;
    notifyChange();

    const nextIndex = Math.min(validChars.length, length - 1);
    inputRefs[nextIndex]?.focus();
  }

  $effect(() => {
    const raw = getRawStringValue();
    if (digits.length !== length || raw !== digits.join('')) {
      syncFromValue();
    }
  });

  onMount(() => {
    syncFromValue();
    if (autoFocus && inputRefs[0]) {
      inputRefs[0].focus();
    }
  });

  const sizeClasses = {
    sm: 'h-7 w-7 text-xs',
    md: 'h-8 w-8 text-sm',
    lg: 'h-9 w-9 text-base',
  };
  const slotMap = $derived(
    resolveSemanticAnatomy({
      component: 'OtpInput',
      props: { length, type, disabled, readonly, status, variant, size: normalizedSize },
      baseStyles: { root: style },
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles,
    }),
  );
</script>

<div
  class={cn('inline-flex items-center gap-2', slotMap.classes.root, className)}
  style={slotMap.styles.root}
  data-svadmin-component="OtpInput"
  data-submitting={finishInFlight ? 'true' : undefined}
  role="group"
  aria-label={resolvedGroupAriaLabel}
>
  {#each digits as digit, index (index)}
    {@const sepText =
      typeof separator === 'function'
        ? (index < length - 1 ? (separator(index, digit) ?? '') : '')
        : (separator && (index + 1) % effectiveSeparatorInterval === 0 && index < length - 1 ? separator : '')}
    <input
      use:registerInput={index}
      type={usePasswordMask ? 'password' : 'text'}
      inputmode={type === 'number' ? 'numeric' : 'text'}
      autocomplete="one-time-code"
      pattern={type === 'number' ? '[0-9]*' : undefined}
      maxlength={customMaskChar ? Math.max(2, customMaskChar.length + 1) : 1}
      value={digit ? (customMaskChar ?? (formatter ? formatter(digit) : digit)) : ''}
      disabled={disabled || finishInFlight}
      {readonly}
      aria-label={otpText('otpInput.digitLabel', 'Digit {index} of {total}', '第 {index} 位（共 {total} 位）', { index: index + 1, total: length })}
      aria-invalid={isError ? 'true' : undefined}
      data-status={isError ? 'error' : isWarning ? 'warning' : 'normal'}
      data-variant={variant}
      style={slotMap.styles.cell}
      class={cn(
        'svadmin-otp-cell rounded-[2px] border text-center font-mono font-semibold transition-colors outline-none',
        sizeClasses[normalizedSize],
        disabled || finishInFlight
          ? 'cursor-not-allowed border-transparent bg-[var(--svadmin-fill-2)] text-[var(--svadmin-text-4)]'
          : cn(
              'cursor-text',
              variant === 'outlined'
                ? cn(
                    'bg-card text-foreground focus:border-[var(--ring)]',
                    isError ? 'border-destructive text-destructive focus:border-destructive' : isWarning ? 'border-warning text-warning focus:border-warning' : 'border-input',
                  )
                : variant === 'borderless'
                  ? 'border-transparent bg-transparent text-foreground'
                  : variant === 'underlined'
                    ? cn(
                        'rounded-none border-0 border-b bg-transparent text-foreground focus:border-b-[var(--ring)]',
                        isError ? 'border-b-destructive text-destructive' : isWarning ? 'border-b-warning text-warning' : 'border-b-input',
                      )
                    : isError
                      ? 'border-transparent bg-[var(--danger-light-1)] text-destructive hover:bg-[var(--danger-light-2)] focus:border-destructive focus:bg-card'
                      : isWarning
                        ? 'border-transparent bg-[var(--warning-light-1)] text-warning hover:bg-[var(--warning-light-2)] focus:border-warning focus:bg-card'
                        : 'border-transparent bg-[var(--svadmin-fill-2)] text-foreground hover:bg-[var(--svadmin-fill-3)] focus:border-[var(--ring)] focus:bg-card',
            ),
        slotMap.classes.cell,
      )}
      oninput={(e) => handleInput(e, index)}
      onkeydown={(e) => handleKeyDown(e, index)}
      onpaste={handlePaste}
      onfocus={(e) => (e.target as HTMLInputElement).select()}
    />
    {#if separatorRender && index < length - 1}
      {@render separatorRender({ index, character: digit })}
    {:else if sepText}
      <span class={cn("svadmin-otp-separator text-muted-foreground font-mono select-none", slotMap.classes.separator)} style={slotMap.styles.separator} aria-hidden="true">{sepText}</span>
    {/if}
  {/each}
</div>
