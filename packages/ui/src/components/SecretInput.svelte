<script module lang="ts">
  export function maskSecretPreview(
    secret: string,
    headChars = 4,
    tailChars = 4,
    maskChar = '•',
  ): string {
    if (!secret) return '';
    const safeHead = Math.max(0, Math.trunc(headChars));
    const safeTail = Math.max(0, Math.trunc(tailChars));
    if (secret.length <= safeHead + safeTail) {
      return maskChar.repeat(Math.max(6, secret.length));
    }
    return `${secret.slice(0, safeHead)}${maskChar.repeat(8)}${secret.slice(secret.length - safeTail)}`;
  }

  export interface SecretInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    placeholder?: string | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    allowReveal?: boolean | undefined;
    allowCopy?: boolean | undefined;
    headChars?: number | undefined;
    tailChars?: number | undefined;
    regenerateLabel?: string | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
    onchange?: ((next: string) => void) | undefined;
    oncopy?: ((copied: string) => void) | undefined;
    onregenerate?: (() => void) | undefined;
  }
</script>

<script lang="ts">
  import { Check, Copy, Eye, EyeOff, RefreshCw } from '@lucide/svelte';
  import { cn } from '../utils.js';

  let {
    id,
    name,
    value = $bindable(''),
    placeholder = 'sk-live-...',
    disabled = false,
    readonly = false,
    required,
    invalid = false,
    allowReveal = true,
    allowCopy = true,
    headChars = 4,
    tailChars = 4,
    regenerateLabel,
    ariaLabel = 'Secret credential',
    class: className = '',
    onchange,
    oncopy,
    onregenerate,
  }: SecretInputProps = $props();

  let revealed = $state(false);
  let copied = $state(false);

  const maskedPreview = $derived(maskSecretPreview(value ?? '', headChars, tailChars));

  async function handleCopy(): Promise<void> {
    if (!value || disabled) return;
    try {
      await navigator?.clipboard?.writeText(value);
    } catch {
      // Clipboard API may be unavailable in headless test environments.
    }
    copied = true;
    oncopy?.(value);
    setTimeout(() => {
      copied = false;
    }, 1500);
  }
</script>

<div
  class={cn(
    'svadmin-input-wrapper flex min-h-8 w-full min-w-0 items-center gap-1.5 rounded-sm border px-2.5 transition-colors',
    invalid
      ? 'border-transparent bg-[var(--danger-light-1)]'
      : 'border-[var(--svadmin-input-border-color,transparent)] bg-[var(--svadmin-input-bg,var(--svadmin-fill-2,var(--muted)))] focus-within:border-ring focus-within:bg-card',
    disabled && 'cursor-not-allowed opacity-70',
    className,
  )}
  data-svadmin-component="SecretInput"
  data-slot="secret-input"
  data-revealed={revealed ? 'true' : 'false'}
>
  {#if readonly && !revealed}
    <span
      class="min-w-0 flex-1 truncate py-1 font-mono text-xs text-foreground select-all"
      data-testid="svadmin-secret-masked-preview"
    >
      {maskedPreview || placeholder}
    </span>
  {:else}
    <input
      {...(id !== undefined ? { id } : {})}
      {...(name !== undefined ? { name } : {})}
      type={revealed ? 'text' : 'password'}
      value={value ?? ''}
      {placeholder}
      {disabled}
      {readonly}
      {...(required !== undefined ? { required } : {})}
      aria-label={ariaLabel}
      aria-invalid={invalid ? 'true' : undefined}
      autocomplete="off"
      spellcheck="false"
      data-testid="svadmin-secret-input-field"
      class="svadmin-input min-w-0 flex-1 border-0 bg-transparent px-0 py-1 font-mono text-xs text-foreground outline-none disabled:cursor-not-allowed"
      oninput={(e) => {
        const next = e.currentTarget.value;
        value = next;
        onchange?.(next);
      }}
    />
  {/if}

  <div class="flex shrink-0 items-center gap-1">
    {#if allowReveal}
      <button
        type="button"
        {disabled}
        aria-label={revealed ? 'Hide secret' : 'Reveal secret'}
        aria-pressed={revealed}
        data-testid="svadmin-secret-reveal-toggle"
        class="inline-flex size-6 cursor-pointer items-center justify-center rounded-xs border-0 bg-transparent p-0 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-not-allowed"
        onclick={() => {
          revealed = !revealed;
        }}
      >
        {#if revealed}
          <EyeOff class="size-3.5" aria-hidden="true" />
        {:else}
          <Eye class="size-3.5" aria-hidden="true" />
        {/if}
      </button>
    {/if}

    {#if allowCopy}
      <button
        type="button"
        disabled={disabled || !value}
        aria-label={copied ? 'Copied' : 'Copy secret'}
        data-testid="svadmin-secret-copy-btn"
        class="inline-flex size-6 cursor-pointer items-center justify-center rounded-xs border-0 bg-transparent p-0 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-not-allowed"
        onclick={handleCopy}
      >
        {#if copied}
          <Check class="size-3.5 text-success" aria-hidden="true" />
        {:else}
          <Copy class="size-3.5" aria-hidden="true" />
        {/if}
      </button>
    {/if}

    {#if onregenerate}
      <button
        type="button"
        {disabled}
        data-testid="svadmin-secret-regenerate-btn"
        class="inline-flex h-6 cursor-pointer items-center gap-1 rounded-xs border border-border bg-card px-2 text-[11px] font-medium text-foreground transition-colors hover:bg-muted disabled:cursor-not-allowed"
        onclick={() => onregenerate()}
      >
        <RefreshCw class="size-3" aria-hidden="true" />
        {#if regenerateLabel}
          <span>{regenerateLabel}</span>
        {/if}
      </button>
    {/if}
  </div>
</div>
