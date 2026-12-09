<script lang="ts">
  import { onDestroy, untrack, type Snippet } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { Input } from './ui/input/index.js';
  import { Button } from './ui/button/index.js';
  import { hasComponentConfig, useComponentConfig } from './component-config.js';
  import { componentText } from './component-messages.js';
  import { useOptionalFormValuesContext } from './form-values-context.js';
  import type { FormRule } from './form-context.svelte.js';
  import type { ProFormColProps } from './auto-form-pro-utils.js';
  import ProFormFieldShell from './pro-form/ProFormFieldShell.svelte';
  import {
    allocateFieldSetSlotName,
    normalizeProFormFieldName,
    readProFormValue,
    useOptionalProFormContext,
    writeProFormValue,
    type ProFormFieldName,
    type ProFormFieldWidth,
    type ProFormValueHook,
  } from './pro-form/pro-form-context.svelte.js';
  import { cn } from '../utils.js';

  interface Props {
    value?: string | undefined;
    phoneName?: ProFormFieldName | undefined;
    countDown?: number | undefined;
    onGetCaptcha?: ((phone?: string) => Promise<void> | void) | undefined;
    captchaTextRender?: ((timing: boolean, count: number) => string) | undefined;
    size?: 'mini' | 'small' | 'default' | 'large' | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    hidden?: boolean | undefined;
    required?: boolean | undefined;
    rules?: readonly FormRule[] | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    extra?: string | Snippet | undefined;
    help?: string | undefined;
    width?: ProFormFieldWidth | undefined;
    colProps?: ProFormColProps | undefined;
    layout?: 'vertical' | 'horizontal' | 'inline' | undefined;
    convertValue?: ProFormValueHook | undefined;
    transform?: ProFormValueHook | undefined;
    fieldProps?: Record<string, unknown> | undefined;
    placeholder?: string | undefined;
    name?: ProFormFieldName | undefined;
    id?: string | undefined;
    class?: string | undefined;
    onchange?: ((value: string) => void) | undefined;
  }

  let {
    value = $bindable(''),
    phoneName,
    countDown = 60,
    onGetCaptcha,
    captchaTextRender,
    size,
    disabled,
    readonly,
    hidden,
    required = false,
    rules = [],
    label,
    tooltip,
    extra,
    help,
    width,
    colProps,
    layout,
    convertValue,
    transform,
    fieldProps,
    placeholder,
    name,
    id,
    class: className = '',
    onchange,
  }: Props = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const configActive = hasComponentConfig();
  const activeLocale = $derived(configActive ? config.locale : i18n.locale);
  const proFormCtx = useOptionalProFormContext();
  const formValuesCtx = useOptionalFormValuesContext();
  const allocatedSlot = untrack(() => (name === undefined ? allocateFieldSetSlotName(undefined) : undefined));
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const phoneKey = $derived(normalizeProFormFieldName(phoneName));
  const effectiveDisabled = $derived(disabled ?? proFormCtx?.disabled ?? false);
  const effectiveReadonly = $derived(readonly ?? proFormCtx?.readonly ?? false);
  const effectiveSize = $derived(size ?? proFormCtx?.size ?? 'default');
  const currentValue = $derived(String((activeName && proFormCtx ? readProFormValue(proFormCtx, activeName) : value) ?? ''));
  const resolvedPlaceholder = $derived(
    placeholder ?? (activeLocale.toLowerCase().startsWith('zh') ? '请输入验证码' : 'Enter verification code'),
  );

  let remaining = $state(0);
  let loading = $state(false);
  let timer: ReturnType<typeof setInterval> | null = null;

  onDestroy(() => {
    if (timer !== null) clearInterval(timer);
  });

  function resolvePhoneValue(): string | undefined {
    if (!phoneName) return undefined;
    const proVal = proFormCtx ? readProFormValue(proFormCtx, phoneName) : undefined;
    if (proVal !== undefined && proVal !== null && String(proVal).trim() !== '') {
      return String(proVal);
    }
    const ctxValue = phoneKey ? formValuesCtx?.values?.[phoneKey] : undefined;
    if (ctxValue !== undefined && ctxValue !== null && String(ctxValue).trim() !== '') {
      return String(ctxValue);
    }
    if (typeof document === 'undefined' || !phoneKey) return undefined;
    const input = document.querySelector<HTMLInputElement>(`input[name="${phoneKey}"]`);
    return input?.value;
  }

  async function requestCaptcha(): Promise<void> {
    if (effectiveDisabled || effectiveReadonly || loading || remaining > 0) return;
    loading = true;
    try {
      await onGetCaptcha?.(resolvePhoneValue());
      remaining = Math.max(1, countDown);
      if (timer !== null) clearInterval(timer);
      timer = setInterval(() => {
        remaining -= 1;
        if (remaining <= 0 && timer !== null) {
          clearInterval(timer);
          timer = null;
        }
      }, 1000);
    } finally {
      loading = false;
    }
  }

  const buttonText = $derived.by(() => {
    const timing = remaining > 0;
    if (captchaTextRender) return captchaTextRender(timing, remaining);
    if (timing) {
      return componentText(i18n, activeLocale, 'login.resendAfter', config.localeMessages).replace('{seconds}', String(remaining));
    }
    return componentText(i18n, activeLocale, 'login.sendCode', config.localeMessages);
  });

  const buttonSize = $derived(effectiveSize === 'mini' || effectiveSize === 'small' ? 'sm' : 'default');
</script>

<ProFormFieldShell
  name={activeName}
  {label}
  {tooltip}
  {extra}
  {help}
  {required}
  {rules}
  {readonly}
  {disabled}
  {hidden}
  {width}
  {colProps}
  {layout}
  {convertValue}
  {transform}
  {fieldProps}
  value={currentValue}
>
  {#snippet children({ controlId, disabled: fieldDisabled, invalid })}
    {@const resolvedId = id ?? controlId}
    <div
      class={cn('flex items-center gap-2', className)}
      data-svadmin-component="ProFormCaptcha"
    >
      <Input
        id={resolvedId}
        name={htmlName}
        value={currentValue}
        placeholder={resolvedPlaceholder}
        disabled={fieldDisabled}
        size={effectiveSize}
        aria-invalid={invalid ? 'true' : undefined}
        class="flex-1"
        oninput={(e) => {
          const next = (e.currentTarget as HTMLInputElement).value;
          value = next;
          if (activeName && proFormCtx) writeProFormValue(proFormCtx, activeName, next);
          onchange?.(next);
        }}
      />
      <Button
        type="button"
        variant="outline"
        size={buttonSize}
        disabled={fieldDisabled || loading || remaining > 0}
        aria-live="polite"
        data-svadmin-captcha-trigger
        onclick={() => void requestCaptcha()}
      >
        {buttonText}
      </Button>
    </div>
  {/snippet}
</ProFormFieldShell>
