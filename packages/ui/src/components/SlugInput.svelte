<script module lang="ts">
  export interface SlugValidationOptions {
    readonly minLength?: number | undefined;
    readonly maxLength?: number | undefined;
    readonly reservedSlugs?: readonly string[] | undefined;
  }

  export interface SlugValidationResult {
    readonly valid: boolean;
    readonly normalized?: string | undefined;
    readonly reservedBlocked?: boolean | undefined;
    readonly error?: string | undefined;
  }

  export const DEFAULT_RESERVED_SLUGS: readonly string[] = [
    'admin',
    'api',
    'auth',
    'billing',
    'graphql',
    'healthz',
    'internal',
    'login',
    'logout',
    'metrics',
    'oauth',
    'root',
    'settings',
    'sso',
    'status',
    'system',
    'webhooks',
  ];

  export function normalizeSlugIdentifier(raw: string, maxLength = 63): string {
    const ascii = raw
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/gu, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/gu, '-')
      .replace(/^-+|-+$/gu, '')
      .replace(/-{2,}/gu, '-');
    if (ascii.length <= maxLength) return ascii;
    return ascii.slice(0, maxLength).replace(/-+$/gu, '');
  }

  export function validateSlugIdentifier(
    raw: string,
    options: SlugValidationOptions = {},
  ): SlugValidationResult {
    const trimmed = raw.trim();
    const minLen = Math.max(1, options.minLength ?? 3);
    const maxLen = Math.max(minLen, Math.min(63, options.maxLength ?? 63));
    if (!trimmed) {
      return { valid: false, error: 'Resource slug identifier is required.' };
    }
    if (trimmed.length < minLen || trimmed.length > maxLen) {
      return {
        valid: false,
        error: `Slug must be between ${minLen} and ${maxLen} characters.`,
      };
    }
    if (!/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/u.test(trimmed) || trimmed.includes('--')) {
      return {
        valid: false,
        error: 'Use lowercase letters, digits, and single internal hyphens (RFC 1123 DNS label).',
      };
    }
    const reserved = new Set((options.reservedSlugs ?? DEFAULT_RESERVED_SLUGS).map((s) => s.toLowerCase()));
    if (reserved.has(trimmed)) {
      return {
        valid: false,
        reservedBlocked: true,
        error: `"${trimmed}" is a reserved system identifier.`,
      };
    }
    return {
      valid: true,
      normalized: trimmed,
    };
  }

  export interface SlugInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    urlPrefix?: string | undefined;
    sourceText?: string | undefined;
    minLength?: number | undefined;
    maxLength?: number | undefined;
    reservedSlugs?: readonly string[] | undefined;
    placeholder?: string | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    required?: boolean | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
    onchange?: ((slug: string, validation: SlugValidationResult) => void) | undefined;
  }
</script>

<script lang="ts">
  import { Hash, WandSparkles } from '@lucide/svelte';
  import { cn } from '../utils.js';

  let {
    id,
    name,
    value = $bindable('apac-settlement-ops'),
    urlPrefix = 'https://console.internal/t/',
    sourceText = '',
    minLength = 3,
    maxLength = 63,
    reservedSlugs = DEFAULT_RESERVED_SLUGS,
    placeholder = 'workspace-slug',
    disabled = false,
    readonly = false,
    required = false,
    ariaLabel = 'Workspace or resource slug',
    class: className = '',
    onchange,
  }: SlugInputProps = $props();

  const validation = $derived(
    validateSlugIdentifier(value, { minLength, maxLength, reservedSlugs }),
  );

  function commitSlug(next: string): void {
    if (disabled || readonly) return;
    value = next;
    onchange?.(
      next,
      validateSlugIdentifier(next, { minLength, maxLength, reservedSlugs }),
    );
  }
</script>

<div
  class={cn('flex w-full min-w-0 flex-col gap-2', className)}
  data-svadmin-component="SlugInput"
  data-valid={validation.valid ? 'true' : 'false'}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <div class="flex min-w-52 flex-1 items-center">
      {#if urlPrefix}
        <span
          data-testid="svadmin-slug-prefix"
          class="inline-flex h-8 items-center rounded-s-[2px] border border-e-0 border-border bg-muted/60 px-2.5 font-mono text-xs text-muted-foreground"
        >
          {urlPrefix}
        </span>
      {/if}
      <div class="relative flex min-w-32 flex-1 items-center">
        {#if !urlPrefix}
          <Hash
            class="pointer-events-none absolute inset-inline-start-2.5 size-3.5 text-muted-foreground"
            aria-hidden="true"
          />
        {/if}
        <input
          {id}
          {name}
          type="text"
          {value}
          {placeholder}
          {disabled}
          {readonly}
          {required}
          aria-label={ariaLabel}
          aria-invalid={!validation.valid || undefined}
          data-testid="svadmin-slug-input-field"
          class={cn(
            'svadmin-input h-8 w-full pe-3 font-mono text-xs text-foreground',
            urlPrefix ? 'rounded-s-none rounded-e-[2px] ps-2.5' : 'rounded-[2px] ps-8',
            !validation.valid && 'border-destructive',
          )}
          oninput={(e) => commitSlug((e.currentTarget as HTMLInputElement).value)}
        />
      </div>
    </div>

    <span
      data-testid="svadmin-slug-validity-badge"
      class={cn(
        'inline-flex h-6 items-center rounded-[2px] px-2 font-mono text-[10px] font-semibold uppercase',
        validation.valid
          ? 'bg-success/15 text-success'
          : 'bg-destructive/15 text-destructive',
      )}
    >
      {validation.valid ? 'DNS-SAFE SLUG' : validation.reservedBlocked ? 'RESERVED' : 'INVALID'}
    </span>

    {#if !readonly}
      <button
        type="button"
        {disabled}
        data-testid="svadmin-slug-normalize-btn"
        class="inline-flex h-6 cursor-pointer items-center gap-1 rounded-[2px] border border-border bg-muted/50 px-2 font-mono text-[11px] text-muted-foreground transition-colors hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
        onclick={() => commitSlug(normalizeSlugIdentifier(sourceText || value, maxLength))}
      >
        <WandSparkles class="size-3" aria-hidden="true" />
        <span>Normalize</span>
      </button>
    {/if}
  </div>

  <p
    data-testid="svadmin-slug-preview"
    class={cn(
      'm-0 font-mono text-xs',
      validation.valid ? 'text-muted-foreground' : 'text-destructive',
    )}
  >
    {#if validation.valid}
      Preview: {urlPrefix}{validation.normalized}
    {:else}
      {validation.error}
    {/if}
  </p>
</div>
