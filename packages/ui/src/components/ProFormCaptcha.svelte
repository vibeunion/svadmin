<script lang="ts">
  import { onDestroy } from 'svelte';
  import { Input } from './ui/input/index.js';
  import { Button } from './ui/button/index.js';
  import { cn } from '../utils.js';

  interface Props {
    value?: string | undefined;
    phoneName?: string | undefined;
    countDown?: number | undefined;
    onGetCaptcha?: ((phone?: string) => Promise<void> | void) | undefined;
    captchaTextRender?: ((timing: boolean, count: number) => string) | undefined;
    size?: 'mini' | 'small' | 'default' | 'large' | undefined;
    disabled?: boolean | undefined;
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
    size = 'default',
    disabled = false,
    placeholder = 'Enter verification code',
    name,
    id,
    class: className = '',
    onchange,
  }: Props = $props();

  let remaining = $state(0);
  let loading = $state(false);
  let timer: ReturnType<typeof setInterval> | null = null;

  onDestroy(() => {
    if (timer !== null) clearInterval(timer);
  });

  function resolvePhoneValue(): string | undefined {
    if (!phoneName || typeof document === 'undefined') return undefined;
    const input = document.querySelector<HTMLInputElement>(`input[name="${phoneName}"]`);
    return input?.value;
  }

  async function requestCaptcha(): Promise<void> {
    if (disabled || loading || remaining > 0) return;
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

  const buttonSize = $derived(size === 'mini' || size === 'small' ? 'sm' : 'default');
</script>

<div class={cn('flex items-center gap-2', className)} data-svadmin-component="ProFormCaptcha">
  <Input
    {id}
    {name}
    value={value ?? ''}
    {placeholder}
    {disabled}
    {size}
    class="flex-1"
    oninput={(e) => {
      const next = (e.currentTarget as HTMLInputElement).value;
      value = next;
      onchange?.(next);
    }}
  />
  <Button
    type="button"
    variant="outline"
    size={buttonSize}
    disabled={disabled || loading || remaining > 0}
    aria-live="polite"
    data-svadmin-captcha-trigger
    onclick={() => void requestCaptcha()}
  >
    {buttonText}
  </Button>
</div>
