<script lang="ts">
  import { onDestroy } from 'svelte';
  import { Input } from './ui/input/index.js';
  import { Button } from './ui/button/index.js';
  import { useOptionalFormValuesContext } from './form-values-context.js';
  import type { FormRule } from './form-context.svelte.js';
  import { useOptionalProFormContext } from './pro-form/pro-form-context.svelte.js';
  import { cn } from '../utils.js';

  interface Props {
    value?: string | undefined;
    phoneName?: string | undefined;
    countDown?: number | undefined;
    onGetCaptcha?: ((phone?: string) => Promise<void> | void) | undefined;
    captchaTextRender?: ((timing: boolean, count: number) => string) | undefined;
    size?: 'mini' | 'small' | 'default' | 'large' | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    required?: boolean | undefined;
    rules?: readonly FormRule[] | undefined;
    label?: string | undefined;
    placeholder?: string | undefined;
    name?: string | undefined;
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
    required = false,
    rules = [],
    label,
    placeholder = 'Enter verification code',
    name,
    id,
    class: className = '',
    onchange,
  }: Props = $props();

  const proFormCtx = useOptionalProFormContext();
  const formValuesCtx = useOptionalFormValuesContext();
  const effectiveDisabled = $derived(disabled ?? proFormCtx?.disabled ?? false);
  const effectiveReadonly = $derived(readonly ?? proFormCtx?.readonly ?? false);
  const effectiveSize = $derived(size ?? proFormCtx?.size ?? 'default');
  const currentValue = $derived(String((name && proFormCtx ? proFormCtx.getValue(name) : value) ?? ''));
  const effectiveError = $derived(name ? proFormCtx?.errors[name] : undefined);

  let remaining = $state(0);
  let loading = $state(false);
  let timer: ReturnType<typeof setInterval> | null = null;

  let unregisterField: (() => void) | undefined;
  $effect(() => {
    unregisterField?.();
    unregisterField = undefined;
    if (!name || !proFormCtx) return;
    const targetName = name;
    unregisterField = proFormCtx.registerField(targetName, () =>
      required && !rules.some((r) => r.required)
        ? [{ required: true, message: `${label ?? targetName} is required` }, ...rules]
        : rules,
    );
  });

  onDestroy(() => {
    unregisterField?.();
    if (timer !== null) clearInterval(timer);
  });

  function resolvePhoneValue(): string | undefined {
    if (!phoneName) return undefined;
    const proVal = proFormCtx?.values?.[phoneName];
    if (proVal !== undefined && proVal !== null && String(proVal).trim() !== '') {
      return String(proVal);
    }
    const ctxValue = formValuesCtx?.values?.[phoneName];
    if (ctxValue !== undefined && ctxValue !== null && String(ctxValue).trim() !== '') {
      return String(ctxValue);
    }
    if (typeof document === 'undefined') return undefined;
    const input = document.querySelector<HTMLInputElement>(`input[name="${phoneName}"]`);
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
    return timing ? `${remaining}s` : 'Get code';
  });

  const buttonSize = $derived(effectiveSize === 'mini' || effectiveSize === 'small' ? 'sm' : 'default');
</script>

<div class="space-y-1" data-svadmin-pro-field={name}>
  {#if label}
    <label for={id} class="inline-flex items-center gap-1 text-xs font-medium text-foreground">
      {#if required || rules.some((r) => r.required)}
        <span class="text-destructive" aria-hidden="true">*</span>
      {/if}
      <span>{label}</span>
    </label>
  {/if}
  {#if effectiveReadonly}
    <div class="min-h-8 flex items-center text-sm text-foreground" data-pro-form-readonly>
      <span>{currentValue || '—'}</span>
    </div>
  {:else}
    <div
      class={cn('flex items-center gap-2', className)}
      data-svadmin-component="ProFormCaptcha"
      onfocusout={() => {
        if (name && proFormCtx && !effectiveDisabled) proFormCtx.notifyFieldBlur?.(name);
      }}
    >
      <Input
        {id}
        {name}
        value={currentValue}
        {placeholder}
        disabled={effectiveDisabled}
        size={effectiveSize}
        aria-invalid={effectiveError ? 'true' : undefined}
        class="flex-1"
        oninput={(e) => {
          const next = (e.currentTarget as HTMLInputElement).value;
          value = next;
          if (name && proFormCtx) proFormCtx.setValue(name, next);
          onchange?.(next);
        }}
        onblur={() => {
          if (name && proFormCtx && !effectiveDisabled) proFormCtx.notifyFieldBlur?.(name);
        }}
      />
      <Button
        type="button"
        variant="outline"
        size={buttonSize}
        disabled={effectiveDisabled || loading || remaining > 0}
        aria-live="polite"
        data-svadmin-captcha-trigger
        onclick={() => void requestCaptcha()}
      >
        {buttonText}
      </Button>
    </div>
  {/if}
  {#if effectiveError}
    <p class="text-xs text-destructive" role="alert" data-pro-form-error>{effectiveError}</p>
  {/if}
</div>
