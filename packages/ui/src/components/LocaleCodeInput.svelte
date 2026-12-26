<script module lang="ts">
  export type LocaleWritingDirection = 'ltr' | 'rtl';

  export interface LocaleCodePresetOption {
    readonly label: string;
    readonly tag: string;
  }

  export interface LocaleValidationResult {
    readonly valid: boolean;
    readonly canonicalTag?: string | undefined;
    readonly language?: string | undefined;
    readonly script?: string | undefined;
    readonly region?: string | undefined;
    readonly direction?: LocaleWritingDirection | undefined;
    readonly displayName?: string | undefined;
    readonly error?: string | undefined;
  }

  export const DEFAULT_BCP47_LOCALE_PRESETS: readonly LocaleCodePresetOption[] = [
    { label: 'English (US)', tag: 'en-US' },
    { label: 'Chinese (Simplified)', tag: 'zh-Hans-CN' },
    { label: 'Japanese', tag: 'ja-JP' },
    { label: 'Arabic (UAE)', tag: 'ar-AE' },
    { label: 'German (DE)', tag: 'de-DE' },
  ];

  // Structural BCP 47 primary language (2-3 alpha) + optional script/region/variants/extensions.
  const BCP47_STRUCTURAL_RE =
    /^[A-Za-z]{2,3}(?:-[A-Za-z]{4})?(?:-(?:[A-Za-z]{2}|\d{3}))?(?:-(?:[A-Za-z0-9]{5,8}|\d[A-Za-z0-9]{3}))*(?:-[UuTt](?:-[A-Za-z0-9]{2,8})+)*(?:-x(?:-[A-Za-z0-9]{1,8})+)?$/u;

  const RTL_PRIMARY_LANGUAGES = new Set<string>([
    'ar',
    'dv',
    'fa',
    'he',
    'IW',
    'iw',
    'ku',
    'ps',
    'sd',
    'ug',
    'ur',
    'yi',
  ]);

  const RTL_SCRIPTS = new Set<string>(['Arab', 'Hebr', 'Syrc', 'Thaa']);

  export function validateBcp47LocaleTag(
    rawInput: string,
    displayLocale = 'en',
  ): LocaleValidationResult {
    const normalizedInput = rawInput.trim().replaceAll('_', '-');
    if (!normalizedInput) {
      return {
        valid: false,
        error: 'BCP 47 locale tag is required (for example en-US or zh-Hans-CN).',
      };
    }
    if (normalizedInput.length > 64 || !BCP47_STRUCTURAL_RE.test(normalizedInput)) {
      return {
        valid: false,
        error: `Invalid BCP 47 locale syntax: "${rawInput}".`,
      };
    }

    try {
      const canonicalList = Intl.getCanonicalLocales(normalizedInput);
      const canonicalTag = canonicalList[0];
      if (!canonicalTag) {
        return {
          valid: false,
          error: `Unable to canonicalize BCP 47 locale tag: "${rawInput}".`,
        };
      }
      const parsed = new Intl.Locale(canonicalTag);
      const language = parsed.language;
      const script = parsed.script || undefined;
      const region = parsed.region || undefined;
      const isRtl =
        (script !== undefined && RTL_SCRIPTS.has(script)) ||
        RTL_PRIMARY_LANGUAGES.has(language);
      const direction: LocaleWritingDirection = isRtl ? 'rtl' : 'ltr';

      let displayName: string | undefined;
      try {
        const dn = new Intl.DisplayNames([displayLocale], { type: 'language' });
        displayName = dn.of(canonicalTag) || canonicalTag;
      } catch {
        displayName = canonicalTag;
      }

      return {
        valid: true,
        canonicalTag,
        language,
        script,
        region,
        direction,
        displayName,
      };
    } catch {
      return {
        valid: false,
        error: `Malformed BCP 47 locale tag rejected by Intl.Locale: "${rawInput}".`,
      };
    }
  }
</script>

<script lang="ts">
  import Languages from '@lucide/svelte/icons/languages';
  import { cn } from '../utils.js';

  export interface LocaleCodeInputProps {
    value?: string | undefined;
    presets?: readonly LocaleCodePresetOption[] | undefined;
    displayLocale?: string | undefined;
    placeholder?: string | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    required?: boolean | undefined;
    id?: string | undefined;
    name?: string | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((localeTag: string, validation: LocaleValidationResult) => void)
      | undefined;
  }

  let {
    value = $bindable('en-US'),
    presets = DEFAULT_BCP47_LOCALE_PRESETS,
    displayLocale = 'en',
    placeholder = 'en-US / zh-Hans-CN / ar-AE',
    disabled = false,
    readonly = false,
    required = false,
    id,
    name,
    ariaLabel = 'BCP 47 locale tag input',
    class: className = '',
    onchange,
  }: LocaleCodeInputProps = $props();

  const validation = $derived(validateBcp47LocaleTag(value, displayLocale));

  function commitLocale(nextRaw: string, canonicalizeNow = false): void {
    if (disabled || readonly) return;
    const check = validateBcp47LocaleTag(nextRaw, displayLocale);
    const committed =
      canonicalizeNow && check.valid && check.canonicalTag
        ? check.canonicalTag
        : nextRaw;
    value = committed;
    onchange?.(committed, validateBcp47LocaleTag(committed, displayLocale));
  }
</script>

<div
  class={cn('flex w-full min-w-0 flex-col gap-2', className)}
  data-svadmin-component="LocaleCodeInput"
  data-valid={validation.valid ? 'true' : 'false'}
  data-direction={validation.direction ?? 'invalid'}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <div class="relative flex min-w-48 flex-1 items-center">
      <Languages
        class="pointer-events-none absolute inset-inline-start-2.5 size-3.5 text-muted-foreground"
        aria-hidden="true"
      />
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
        data-testid="svadmin-locale-input-field"
        class={cn(
          'svadmin-input h-8 w-full rounded-[2px] ps-8 pe-3 font-mono text-xs text-foreground',
          !validation.valid && 'border-destructive',
        )}
        oninput={(e) => commitLocale((e.currentTarget as HTMLInputElement).value)}
        onblur={() => commitLocale(value, true)}
      />
    </div>

    <span
      data-testid="svadmin-locale-direction-badge"
      class={cn(
        'inline-flex h-6 items-center rounded-[2px] px-2 font-mono text-[10px] font-semibold uppercase',
        !validation.valid
          ? 'bg-destructive/15 text-destructive'
          : validation.direction === 'rtl'
            ? 'bg-warning/15 text-warning'
            : 'bg-success/15 text-success',
      )}
    >
      {#if !validation.valid}
        INVALID BCP 47
      {:else}
        {validation.direction?.toUpperCase()} · {validation.canonicalTag}
      {/if}
    </span>
  </div>

  {#if presets.length > 0 && !readonly}
    <div class="flex flex-wrap items-center gap-1.5">
      {#each presets as preset (preset.tag)}
        <button
          type="button"
          {disabled}
          data-testid="svadmin-locale-preset-{preset.tag}"
          class={cn(
            'inline-flex h-6 cursor-pointer items-center rounded-[2px] border px-2 font-mono text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-50',
            validation.canonicalTag === preset.tag || value === preset.tag
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
          )}
          onclick={() => commitLocale(preset.tag, true)}
        >
          {preset.label} ({preset.tag})
        </button>
      {/each}
    </div>
  {/if}

  <p
    data-testid="svadmin-locale-summary"
    class={cn(
      'm-0 font-mono text-xs',
      validation.valid ? 'text-muted-foreground' : 'text-destructive',
    )}
  >
    {#if validation.valid}
      {validation.displayName} · lang={validation.language}{validation.script ? ` · script=${validation.script}` : ''}{validation.region ? ` · region=${validation.region}` : ''} · dir={validation.direction}
    {:else}
      {validation.error}
    {/if}
  </p>
</div>
