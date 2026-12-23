<script lang="ts">
  import { getContext, untrack } from 'svelte';
  import { Input } from './ui/input/index.js';
  import TooltipButton from './TooltipButton.svelte';
  import { Label } from './ui/label/index.js';
  import { Lock, Eye, EyeOff } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { useComponentConfig, resolveControlSize, type ControlVariant } from './component-config.js';
  import { useOptionalDeclarativeFormContext } from './form-context.svelte.js';
  import { cn } from '../utils.js';
  import type { FullAutoFill } from 'svelte/elements';

  const i18n = useTranslation();
  const config = useComponentConfig();
  const formCtx = useOptionalDeclarativeFormContext();
  const inFormItem = Boolean(getContext<boolean | undefined>(Symbol.for('svadmin-in-form-item')));

  interface Props {
    id: string;
    name?: string | undefined;
    label?: string;
    value?: string;
    defaultValue?: string;
    placeholder?: string | undefined;
    autocomplete?: FullAutoFill;
    showStrength?: boolean;
    showCapsLockWarning?: boolean;
    disabled?: boolean | undefined;
    showLabel?: boolean | undefined;
    visibilityToggle?: boolean;
    visibility?: boolean;
    defaultVisibility?: boolean;
    size?: 'mini' | 'small' | 'default' | 'large' | undefined;
    variant?: ControlVariant | undefined;
    status?: 'error' | 'warning' | 'normal';
    class?: string;
    ariaInvalid?: 'true' | 'false' | undefined;
    ariaDescribedby?: string | undefined;
    onvisibilitychange?: (visible: boolean) => void;
    onchange?: (value: string) => void;
  }

  let {
    id,
    name,
    label = 'Password',
    defaultValue = '',
    value = $bindable(untrack(() => defaultValue)),
    placeholder = '••••••••',
    autocomplete = 'current-password',
    showStrength = false,
    showCapsLockWarning = true,
    disabled: disabledProp,
    showLabel: showLabelProp,
    visibilityToggle = true,
    visibility = $bindable(),
    defaultVisibility = false,
    size: sizeProp,
    variant: variantProp,
    status = 'normal',
    class: className = '',
    ariaInvalid,
    ariaDescribedby,
    onvisibilitychange,
    onchange,
  }: Props = $props();

  const resolvedShowLabel = $derived(showLabelProp ?? !inFormItem);
  const disabled = $derived(Boolean(disabledProp ?? formCtx?.disabled() ?? config.componentDisabled ?? false));
  const variant = $derived(variantProp ?? config.componentDefaults['Input']?.variant ?? config.variant);
  const resolvedSize = $derived(
    resolveControlSize(sizeProp ?? formCtx?.size(), config.componentDefaults['Input']?.size, config.componentSize, config.density),
  );
  const isZh = $derived((i18n.locale ?? '').toLowerCase().startsWith('zh'));

  let internalVisibility = $state(untrack(() => defaultVisibility));
  let capsLockOn = $state(false);
  const isVisible = $derived(visibility !== undefined ? visibility : internalVisibility);

  function toggleVisibility(e: MouseEvent): void {
    e.preventDefault();
    const next = !isVisible;
    if (visibility !== undefined) {
      visibility = next;
    } else {
      internalVisibility = next;
    }
    onvisibilitychange?.(next);
  }

  function handleCapsLockCheck(event: KeyboardEvent): void {
    if (typeof event.getModifierState === 'function') {
      capsLockOn = event.getModifierState('CapsLock');
    }
  }

  const strength = $derived.by(() => {
    if (!showStrength || !value) return 0;
    let score = 0;
    if (value.length >= 8) score += 25;
    if (value.length >= 12) score += 10;
    if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score += 25;
    if (/\d/.test(value)) score += 20;
    if (/[^a-zA-Z0-9]/.test(value)) score += 20;
    return Math.min(score, 100);
  });

  const strengthTone = $derived(
    strength < 30 ? 'danger' : strength < 60 ? 'warning' : strength < 80 ? 'info' : 'success',
  );
  const strengthLabel = $derived(
    strength < 30 ? 'Weak' : strength < 60 ? 'Fair' : strength < 80 ? 'Good' : 'Strong',
  );
  const strengthFillClass = $derived(
    strengthTone === 'danger'
      ? 'bg-destructive'
      : strengthTone === 'warning'
        ? 'bg-warning'
        : strengthTone === 'info'
          ? 'bg-primary'
          : 'bg-success',
  );
  const heightClass = $derived(
    resolvedSize === 'mini'
      ? 'h-6 text-xs'
      : resolvedSize === 'compact'
        ? 'h-7 text-xs'
        : resolvedSize === 'lg'
          ? 'h-9 text-sm'
          : 'h-8 text-sm',
  );
  const surfaceClass = $derived(
    disabled
      ? 'border-transparent bg-[var(--svadmin-fill-2)] text-[var(--svadmin-text-4)] cursor-not-allowed'
      : variant === 'outlined'
        ? cn(
            'bg-card focus-within:border-[var(--ring)]',
            status === 'error'
              ? 'border-destructive focus-within:border-destructive'
              : status === 'warning'
                ? 'border-warning focus-within:border-warning'
                : 'border-input',
          )
        : variant === 'borderless'
          ? 'border-transparent bg-transparent'
          : variant === 'underlined'
            ? cn(
                'rounded-none border-0 border-b bg-transparent focus-within:border-b-[var(--ring)]',
                status === 'error' ? 'border-b-destructive' : status === 'warning' ? 'border-b-warning' : 'border-b-input',
              )
            : status === 'error'
              ? 'border-transparent bg-[var(--danger-light-1)] hover:bg-[var(--danger-light-2)] focus-within:border-destructive focus-within:bg-card'
              : status === 'warning'
                ? 'border-transparent bg-[var(--warning-light-1)] hover:bg-[var(--warning-light-2)] focus-within:border-warning focus-within:bg-card'
                : 'border-transparent bg-[var(--svadmin-fill-2)] hover:bg-[var(--svadmin-fill-3)] focus-within:border-[var(--ring)] focus-within:bg-card',
  );
</script>

<div
  class={cn('svadmin-password-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-password-input
  data-svadmin-login-password
  data-password-visible={isVisible ? 'true' : 'false'}
  data-capslock-on={capsLockOn ? 'true' : undefined}
  data-status={status !== 'normal' ? status : undefined}
  data-size={resolvedSize !== 'default' ? resolvedSize : undefined}
>
  {#if resolvedShowLabel}
    <Label for={id} class="svadmin-password-input__label text-xs font-medium text-foreground" data-svadmin-password-label>{label}</Label>
  {/if}
  <div
    class={cn(
      'svadmin-password-input__field flex w-full items-center rounded-[2px] border transition-colors',
      heightClass,
      surfaceClass,
    )}
    data-svadmin-password-field
  >
    <Lock class="svadmin-password-input__icon ms-2.5 size-3.5 shrink-0 text-muted-foreground" data-svadmin-password-icon aria-hidden="true" />
    <Input
      {id}
      {...(name ? { name } : {})}
      type={isVisible ? 'text' : 'password'}
      {placeholder}
      bind:value
      oninput={(e) => onchange?.((e.target as HTMLInputElement).value)}
      onkeydown={handleCapsLockCheck}
      onkeyup={handleCapsLockCheck}
      onblur={() => { capsLockOn = false; }}
      class="svadmin-password-input__control min-w-0 flex-1 rounded-none !border-0 !bg-transparent !shadow-none !outline-none focus-visible:!outline-none focus-visible:!ring-0"
      data-svadmin-password-control
      size={resolvedSize}
      variant="borderless"
      {autocomplete}
      {disabled}
      aria-invalid={ariaInvalid ?? (status === 'error' ? 'true' : undefined)}
      aria-describedby={ariaDescribedby}
    />
    {#if showCapsLockWarning && capsLockOn && !disabled}
      <span
        class="me-1 inline-flex shrink-0 items-center rounded-[2px] bg-[var(--warning-light-1)] px-1.5 py-0.5 text-[11px] font-medium text-warning"
        data-svadmin-password-capslock
        role="status"
      >
        {isZh ? '大写锁定' : 'CAPS'}
      </span>
    {/if}
    {#if visibilityToggle}
      <TooltipButton
        tooltip={isVisible ? i18n.t('common.hidePassword') : i18n.t('common.showPassword')}
        variant="ghost"
        size="icon-sm"
        type="button"
        class="svadmin-password-input__toggle me-1.5 size-5 shrink-0 rounded-[2px] text-muted-foreground hover:bg-transparent hover:text-foreground"
        data-svadmin-password-toggle
        aria-controls={id}
        aria-pressed={isVisible}
        onclick={toggleVisibility}
        {disabled}
      >
        {#if isVisible}
          <EyeOff class="svadmin-password-input__glyph size-3.5" />
        {:else}
          <Eye class="svadmin-password-input__glyph size-3.5" />
        {/if}
      </TooltipButton>
    {/if}
  </div>
  {#if showStrength && value}
    <div class="svadmin-password-input__strength flex items-center gap-2" data-svadmin-password-strength>
      <div class="svadmin-password-input__strength-track h-1 flex-1 overflow-hidden rounded-full bg-[var(--svadmin-fill-2)]">
        <div
          class={cn('svadmin-password-input__strength-fill h-full rounded-full transition-all duration-200', strengthFillClass)}
          data-tone={strengthTone}
          style="width: {strength}%"
        ></div>
      </div>
      <span class="svadmin-password-input__strength-label text-[11px] text-muted-foreground">{strengthLabel}</span>
    </div>
  {/if}
</div>
