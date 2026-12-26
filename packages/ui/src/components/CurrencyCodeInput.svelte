<script module lang="ts">
  export interface CurrencyCodePresetOption {
    readonly label: string;
    readonly code: string;
  }

  export interface CurrencyCodeValidationResult {
    readonly valid: boolean;
    readonly canonicalCode?: string | undefined;
    readonly symbol?: string | undefined;
    readonly minorUnits?: number | undefined;
    readonly displayName?: string | undefined;
    readonly sampleFormatted?: string | undefined;
    readonly error?: string | undefined;
  }

  export const DEFAULT_ISO4217_CURRENCY_PRESETS: readonly CurrencyCodePresetOption[] =
    [
      { label: 'US Dollar', code: 'USD' },
      { label: 'Chinese Yuan', code: 'CNY' },
      { label: 'Euro', code: 'EUR' },
      { label: 'Japanese Yen', code: 'JPY' },
      { label: 'Singapore Dollar', code: 'SGD' },
      { label: 'Kuwaiti Dinar', code: 'KWD' },
    ];

  // Active ISO 4217 circulating & settlement currency allowlist (prevents arbitrary 3-letter non-currency strings).
  const ISO4217_ACTIVE_CODES = new Set<string>([
    'AED', 'AFN', 'ALL', 'AMD', 'ANG', 'AOA', 'ARS', 'AUD', 'AWG', 'AZN',
    'BAM', 'BBD', 'BDT', 'BGN', 'BHD', 'BIF', 'BMD', 'BND', 'BOB', 'BRL',
    'BSD', 'BTN', 'BWP', 'BYN', 'BZD', 'CAD', 'CDF', 'CHF', 'CLP', 'CNY',
    'COP', 'CRC', 'CUP', 'CVE', 'CZK', 'DJF', 'DKK', 'DOP', 'DZD', 'EGP',
    'ERN', 'ETB', 'EUR', 'FJD', 'FKP', 'GBP', 'GEL', 'GHS', 'GIP', 'GMD',
    'GNF', 'GTQ', 'GYD', 'HKD', 'HNL', 'HTG', 'HUF', 'IDR', 'ILS', 'INR',
    'IQD', 'IRR', 'ISK', 'JMD', 'JOD', 'JPY', 'KES', 'KGS', 'KHR', 'KMF',
    'KRW', 'KWD', 'KYD', 'KZT', 'LAK', 'LBP', 'LKR', 'LRD', 'LSL', 'LYD',
    'MAD', 'MDL', 'MGA', 'MKD', 'MMK', 'MNT', 'MOP', 'MRU', 'MUR', 'MVR',
    'MWK', 'MXN', 'MYR', 'MZN', 'NAD', 'NGN', 'NIO', 'NOK', 'NPR', 'NZD',
    'OMR', 'PAB', 'PEN', 'PGK', 'PHP', 'PKR', 'PLN', 'PYG', 'QAR', 'RON',
    'RSD', 'RUB', 'RWF', 'SAR', 'SBD', 'SCR', 'SDG', 'SEK', 'SGD', 'SHP',
    'SLE', 'SOS', 'SRD', 'STN', 'SVC', 'SYP', 'SZL', 'THB', 'TJS', 'TMT',
    'TND', 'TOP', 'TRY', 'TTD', 'TWD', 'TZS', 'UAH', 'UGX', 'USD', 'UYU',
    'UZS', 'VES', 'VND', 'VUV', 'WST', 'XAF', 'XCD', 'XOF', 'XPF', 'YER',
    'ZAR', 'ZMW',
  ]);

  export function validateIso4217CurrencyCode(
    rawInput: string,
    displayLocale = 'en',
  ): CurrencyCodeValidationResult {
    const code = rawInput.trim().toUpperCase();
    if (!code) {
      return {
        valid: false,
        error: 'ISO 4217 3-letter currency code is required (for example USD, CNY, or EUR).',
      };
    }
    if (!/^[A-Z]{3}$/u.test(code) || !ISO4217_ACTIVE_CODES.has(code)) {
      return {
        valid: false,
        error: `Unrecognized ISO 4217 currency code: "${rawInput}".`,
      };
    }

    try {
      const fmt = new Intl.NumberFormat(displayLocale, {
        style: 'currency',
        currency: code,
        currencyDisplay: 'narrowSymbol',
      });
      const resolved = fmt.resolvedOptions();
      const minorUnits = resolved.maximumFractionDigits ?? 2;
      const parts = fmt.formatToParts(1234.56);
      const symbol =
        parts.find((p) => p.type === 'currency')?.value ?? code;
      const sampleFormatted = fmt.format(12500);

      let displayName = code;
      try {
        const dn = new Intl.DisplayNames([displayLocale], {
          type: 'currency',
        });
        displayName = dn.of(code) || code;
      } catch {
        displayName = code;
      }

      return {
        valid: true,
        canonicalCode: code,
        symbol,
        minorUnits,
        displayName,
        sampleFormatted,
      };
    } catch {
      return {
        valid: false,
        error: `Invalid ISO 4217 currency code "${rawInput}".`,
      };
    }
  }
</script>

<script lang="ts">
  import Coins from '@lucide/svelte/icons/coins';
  import { cn } from '../utils.js';

  export interface CurrencyCodeInputProps {
    value?: string | undefined;
    presets?: readonly CurrencyCodePresetOption[] | undefined;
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
      | ((code: string, validation: CurrencyCodeValidationResult) => void)
      | undefined;
  }

  let {
    value = $bindable('USD'),
    presets = DEFAULT_ISO4217_CURRENCY_PRESETS,
    displayLocale = 'en',
    placeholder = 'USD / CNY / EUR / JPY',
    disabled = false,
    readonly = false,
    required = false,
    id,
    name,
    ariaLabel = 'ISO 4217 currency code input',
    class: className = '',
    onchange,
  }: CurrencyCodeInputProps = $props();

  const validation = $derived(
    validateIso4217CurrencyCode(value, displayLocale),
  );

  function commitCurrency(nextRaw: string, normalizeNow = false): void {
    if (disabled || readonly) return;
    const check = validateIso4217CurrencyCode(nextRaw, displayLocale);
    const committed =
      normalizeNow && check.valid && check.canonicalCode
        ? check.canonicalCode
        : nextRaw;
    value = committed;
    onchange?.(
      committed,
      validateIso4217CurrencyCode(committed, displayLocale),
    );
  }
</script>

<div
  class={cn('flex w-full min-w-0 flex-col gap-2', className)}
  data-svadmin-component="CurrencyCodeInput"
  data-valid={validation.valid ? 'true' : 'false'}
  data-minor-units={validation.minorUnits ?? 'invalid'}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <div class="relative flex min-w-40 flex-1 items-center">
      <Coins
        class="pointer-events-none absolute inset-inline-start-2.5 size-3.5 text-muted-foreground"
        aria-hidden="true"
      />
      <input
        {id}
        {name}
        type="text"
        maxlength={3}
        {value}
        {placeholder}
        {disabled}
        {readonly}
        {required}
        aria-label={ariaLabel}
        aria-invalid={!validation.valid || undefined}
        data-testid="svadmin-currency-input-field"
        class={cn(
          'svadmin-input h-8 w-full rounded-[2px] ps-8 pe-3 font-mono text-xs uppercase text-foreground',
          !validation.valid && 'border-destructive',
        )}
        oninput={(e) =>
          commitCurrency((e.currentTarget as HTMLInputElement).value)}
        onblur={() => commitCurrency(value, true)}
      />
    </div>

    <span
      data-testid="svadmin-currency-minor-badge"
      class={cn(
        'inline-flex h-6 items-center rounded-[2px] px-2 font-mono text-[10px] font-semibold uppercase',
        validation.valid
          ? 'bg-success/15 text-success'
          : 'bg-destructive/15 text-destructive',
      )}
    >
      {#if validation.valid}
        {validation.canonicalCode} ({validation.symbol}) · {validation.minorUnits}d
      {:else}
        INVALID ISO 4217
      {/if}
    </span>
  </div>

  {#if presets.length > 0 && !readonly}
    <div class="flex flex-wrap items-center gap-1.5">
      {#each presets as preset (preset.code)}
        <button
          type="button"
          {disabled}
          data-testid="svadmin-currency-preset-{preset.code}"
          class={cn(
            'inline-flex h-6 cursor-pointer items-center rounded-[2px] border px-2 font-mono text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-50',
            validation.canonicalCode === preset.code
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
          )}
          onclick={() => commitCurrency(preset.code, true)}
        >
          {preset.code} · {preset.label}
        </button>
      {/each}
    </div>
  {/if}

  <p
    data-testid="svadmin-currency-summary"
    class={cn(
      'm-0 font-mono text-xs',
      validation.valid ? 'text-muted-foreground' : 'text-destructive',
    )}
  >
    {#if validation.valid}
      {validation.displayName} · minorUnits={validation.minorUnits} · sample={validation.sampleFormatted}
    {:else}
      {validation.error}
    {/if}
  </p>
</div>
