<script module lang="ts">
  import { countrySpecs, electronicFormatIBAN, isValidIBAN } from 'ibantools';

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

  function computeIso7064Mod97(compact: string): number {
    const rearranged = compact.slice(4) + compact.slice(0, 4);
    let remainder = 0;
    for (let i = 0; i < rearranged.length; i += 1) {
      const code = rearranged.charCodeAt(i);
      if (code >= 48 && code <= 57) {
        remainder = (remainder * 10 + (code - 48)) % 97;
      } else {
        const val = code - 55;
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

  /**
   * 基于 `ibantools`（`countrySpecs` / `electronicFormatIBAN` / `isValidIBAN`）覆盖全部 ~88 个 SWIFT ISO 13616 注册国家/地区，
   * 校验国家代码注册表、定长位数、国家专属 BBAN 正则/校验位以及 ISO 7064 Mod-97-10 余数。
   */
  export function validateIbanAccountSpec(
    rawInput: string,
  ): IbanAccountValidationResult {
    const normalizedInput = rawInput.replace(/-/gu, ' ');
    const compact = (electronicFormatIBAN(normalizedInput) ?? rawInput.replace(/[\s-]+/gu, '')).toUpperCase();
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
    const spec = Object.hasOwn(countrySpecs, countryCode) ? countrySpecs[countryCode] : undefined;

    if (!spec || typeof spec.chars !== 'number') {
      return {
        valid: false,
        posture: 'invalid',
        compactIban: compact,
        formattedIban: formatIbanGroups(compact),
        countryCode,
        checkDigits,
        bban,
        error: `Country "${countryCode}" is not a registered SWIFT ISO 13616 IBAN country.`,
      };
    }

    if (compact.length !== spec.chars) {
      return {
        valid: false,
        posture: 'country-length-mismatch',
        compactIban: compact,
        formattedIban: formatIbanGroups(compact),
        countryCode,
        checkDigits,
        bban,
        error: `Country "${countryCode}" requires ${spec.chars} IBAN characters (got ${compact.length}).`,
      };
    }

    if (!isValidIBAN(compact)) {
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
        valid: false,
        posture: 'invalid',
        compactIban: compact,
        formattedIban: formatIbanGroups(compact),
        countryCode,
        checkDigits,
        bban,
        mod97Remainder: remainder,
        error: `Country "${countryCode}" BBAN structure or national check-digit validation failed.`,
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
