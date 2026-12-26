<script module lang="ts">
  export type IbanValidationPosture =
    | 'mod97-verified'
    | 'country-length-mismatch'
    | 'checksum-failed'
    | 'invalid';

  export interface IbanAccountPresetOption {
    readonly label: string;
    readonly iban: string;
  }

  export interface IbanAccountValidationResult {
    readonly valid: boolean;
    readonly posture: IbanValidationPosture;
    readonly compactIban?: string | undefined;
    readonly formattedIban?: string | undefined;
    readonly countryCode?: string | undefined;
    readonly checkDigits?: string | undefined;
    readonly bban?: string | undefined;
    readonly mod97Remainder?: number | undefined;
    readonly error?: string | undefined;
  }

  // Official ISO 13616 / Bundesbank / UK / Swiss public documentation specimen IBANs
  export const DEFAULT_IBAN_ACCOUNT_PRESETS: readonly IbanAccountPresetOption[] =
    [
      {
        label: 'SEPA Germany (DE)',
        iban: 'DE89 3704 0044 0532 0130 00',
      },
      {
        label: 'UK Clearing (GB)',
        iban: 'GB29 NWBK 6016 1331 9268 19',
      },
      {
        label: 'Corrupted Checksum',
        iban: 'DE00 3704 0044 0532 0130 00',
      },
    ];

  const IBAN_COUNTRY_LENGTHS: Readonly<Record<string, number>> = {
    AE: 23,
    AT: 20,
    BE: 16,
    BR: 29,
    CH: 21,
    CZ: 24,
    DE: 22,
    DK: 18,
    EE: 20,
    ES: 24,
    FI: 18,
    FR: 27,
    GB: 22,
    GR: 27,
    HR: 21,
    HU: 28,
    IE: 22,
    IT: 27,
    LT: 20,
    LU: 20,
    LV: 21,
    NL: 18,
    NO: 15,
    PL: 28,
    PT: 25,
    QA: 29,
    RO: 24,
    SA: 24,
    SE: 24,
    SG: 22,
    TR: 26,
  };

  function computeIso7064Mod97(compact: string): number {
    const rearranged = compact.slice(4) + compact.slice(0, 4);
    let remainder = 0;
    for (let i = 0; i < rearranged.length; i += 1) {
      const code = rearranged.charCodeAt(i);
      if (code >= 48 && code <= 57) {
        remainder = (remainder * 10 + (code - 48)) % 97;
      } else {
        const val = code - 55; // 'A' (65) -> 10 .. 'Z' (90) -> 35
        remainder = (remainder * 100 + val) % 97;
      }
    }
    return remainder;
  }

  function formatIbanGroups(compact: string): string {
    const groups: string[] = [];
    for (let i = 0; i < compact.length; i += 4) {
      groups.push(compact.slice(i, i + 4));
    }
    return groups.join(' ');
  }

  export function validateIbanAccountSpec(
    rawInput: string,
  ): IbanAccountValidationResult {
    const compact = rawInput.replace(/[\s-]+/gu, '').toUpperCase();
    if (!compact || compact.length < 15 || compact.length > 34) {
      return {
        valid: false,
        posture: 'invalid',
        error:
          'IBAN must be 15..34 alphanumeric characters starting with a 2-letter ISO country code and 2 check digits.',
      };
    }

    if (!/^[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}$/u.test(compact)) {
      return {
        valid: false,
        posture: 'invalid',
        error: 'IBAN format must match <CC><DD><BBAN> using A-Z and 0-9 only.',
      };
    }

    const countryCode = compact.slice(0, 2);
    const checkDigits = compact.slice(2, 4);
    const bban = compact.slice(4);
    const expectedLen = IBAN_COUNTRY_LENGTHS[countryCode];
    if (expectedLen !== undefined && compact.length !== expectedLen) {
      return {
        valid: false,
        posture: 'country-length-mismatch',
        compactIban: compact,
        formattedIban: formatIbanGroups(compact),
        countryCode,
        checkDigits,
        bban,
        error: `Country "${countryCode}" requires ${expectedLen} IBAN characters (got ${compact.length}).`,
      };
    }

    const remainder = computeIso7064Mod97(compact);
    if (remainder !== 1) {
      return {
        valid: false,
        posture: 'checksum-failed',
        compactIban: compact,
        formattedIban: formatIbanGroups(compact),
        countryCode,
        checkDigits,
        bban,
        mod97Remainder: remainder,
        error: `ISO 7064 Mod-97-10 checksum failed (remainder=${remainder}, expected 1).`,
      };
    }

    return {
      valid: true,
      posture: 'mod97-verified',
      compactIban: compact,
      formattedIban: formatIbanGroups(compact),
      countryCode,
      checkDigits,
      bban,
      mod97Remainder: 1,
    };
  }
</script>

<script lang="ts">
  import Landmark from '@lucide/svelte/icons/landmark';
  import { cn } from '../utils.js';

  export interface IbanAccountInputProps {
    value?: string | undefined;
    presets?: readonly IbanAccountPresetOption[] | undefined;
    placeholder?: string | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    required?: boolean | undefined;
    id?: string | undefined;
    name?: string | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((iban: string, analysis: IbanAccountValidationResult) => void)
      | undefined;
  }

  let {
    value = $bindable('DE89 3704 0044 0532 0130 00'),
    presets = DEFAULT_IBAN_ACCOUNT_PRESETS,
    placeholder = 'DE89 3704 0044 0532 0130 00',
    disabled = false,
    readonly = false,
    required = false,
    id,
    name,
    ariaLabel = 'ISO 13616 IBAN bank account input',
    class: className = '',
    onchange,
  }: IbanAccountInputProps = $props();

  const analysis = $derived(validateIbanAccountSpec(value));

  function commitIban(nextRaw: string, formatNow = false): void {
    if (disabled || readonly) return;
    const parsed = validateIbanAccountSpec(nextRaw);
    const committed =
      formatNow && parsed.formattedIban ? parsed.formattedIban : nextRaw;
    value = committed;
    onchange?.(committed, validateIbanAccountSpec(committed));
  }
</script>

<div
  class={cn('flex w-full min-w-0 flex-col gap-2', className)}
  data-svadmin-component="IbanAccountInput"
  data-valid={analysis.valid ? 'true' : 'false'}
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <div class="relative flex min-w-56 flex-1 items-center">
      <Landmark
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
        aria-invalid={!analysis.valid || undefined}
        data-testid="svadmin-iban-input-field"
        class={cn(
          'svadmin-input h-8 w-full rounded-[2px] ps-8 pe-3 font-mono text-xs text-foreground',
          !analysis.valid && 'border-destructive',
        )}
        oninput={(e) => commitIban((e.currentTarget as HTMLInputElement).value)}
        onblur={() => commitIban(value, true)}
      />
    </div>

    <span
      data-testid="svadmin-iban-posture-badge"
      class={cn(
        'inline-flex h-6 items-center rounded-[2px] px-2 font-mono text-[10px] font-semibold uppercase',
        analysis.posture === 'mod97-verified' && 'bg-success/15 text-success',
        analysis.posture === 'country-length-mismatch' &&
          'bg-warning/15 text-warning',
        (analysis.posture === 'checksum-failed' ||
          analysis.posture === 'invalid') &&
          'bg-destructive/15 text-destructive',
      )}
    >
      {analysis.posture === 'mod97-verified'
        ? 'MOD-97 VERIFIED'
        : analysis.posture === 'country-length-mismatch'
          ? 'LENGTH MISMATCH'
          : analysis.posture === 'checksum-failed'
            ? 'CHECKSUM FAILED'
            : 'INVALID IBAN'}
    </span>
  </div>

  {#if presets.length > 0 && !readonly}
    <div class="flex flex-wrap items-center gap-1.5">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          {disabled}
          data-testid="svadmin-iban-preset-{preset.label}"
          class={cn(
            'inline-flex h-6 cursor-pointer items-center rounded-[2px] border px-2 font-mono text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-50',
            analysis.formattedIban === preset.iban || value === preset.iban
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
          )}
          onclick={() => commitIban(preset.iban, true)}
        >
          {preset.label}
        </button>
      {/each}
    </div>
  {/if}

  <p
    data-testid="svadmin-iban-summary"
    class={cn(
      'm-0 font-mono text-xs',
      analysis.valid ? 'text-muted-foreground' : 'text-destructive',
    )}
  >
    {#if analysis.valid}
      country={analysis.countryCode} · check={analysis.checkDigits} · bban={analysis.bban} · mod97=1
    {:else}
      {analysis.error}
    {/if}
  </p>
</div>
