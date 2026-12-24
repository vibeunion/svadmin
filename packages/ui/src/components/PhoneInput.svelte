<script lang="ts">
  import { cn } from '../utils.js';
  import {
    findDialCodeByCountry,
    PHONE_DIAL_CODES,
    toE164,
    type PhoneDialCode,
  } from './phone-dial-codes.js';

  interface Props {
    country?: string;
    nationalNumber?: string;
    countries?: readonly PhoneDialCode[];
    id?: string;
    name?: string;
    placeholder?: string;
    disabled?: boolean;
    readonly?: boolean;
    required?: boolean;
    status?: 'normal' | 'warning' | 'error';
    invalid?: boolean;
    describedby?: string;
    ariaLabel?: string;
    class?: string;
    onchange?: (payload: { country: string; nationalNumber: string; e164: string }) => void;
  }

  let {
    country = $bindable('CN'),
    nationalNumber = $bindable(''),
    countries = PHONE_DIAL_CODES,
    id,
    name,
    placeholder = 'Phone number',
    disabled = false,
    readonly = false,
    required = false,
    status = 'normal',
    invalid = false,
    describedby,
    ariaLabel = 'Phone number',
    class: className = '',
    onchange,
  }: Props = $props();

  const entry = $derived(findDialCodeByCountry(country, countries));
  const dial = $derived(entry?.dial ?? '');
  const isError = $derived(invalid || status === 'error');
  const isWarning = $derived(!isError && status === 'warning');

  const surfaceClass = $derived(
    disabled
      ? 'border-border bg-[var(--svadmin-fill-2,var(--muted))] cursor-not-allowed opacity-60'
      : isError
        ? 'border-transparent bg-[var(--danger-light-1,var(--destructive-subtle,var(--muted)))] focus-within:border-destructive focus-within:bg-card'
        : isWarning
          ? 'border-transparent bg-[var(--warning-light-1,color-mix(in_oklch,var(--warning)_12%,transparent))] focus-within:border-warning focus-within:bg-card'
          : 'border-transparent bg-[var(--svadmin-fill-2,var(--muted))] hover:bg-[var(--svadmin-fill-3,var(--muted))] focus-within:border-[var(--ring,var(--primary))] focus-within:bg-card',
  );

  function emit(): void {
    onchange?.({
      country,
      nationalNumber,
      e164: toE164(country, nationalNumber, countries),
    });
  }
</script>

<div
  class={cn(
    'svadmin-phone-input flex min-h-8 items-stretch rounded-[2px] border text-foreground transition-colors',
    surfaceClass,
    className,
  )}
  data-slot="phone-input"
  data-status={isError ? 'error' : isWarning ? 'warning' : 'normal'}
  data-invalid={isError ? 'true' : undefined}
  data-disabled={disabled ? 'true' : undefined}
>
  <select
    class="svadmin-phone-input__country max-w-44 flex-none rounded-s-[2px] border-0 border-e border-border/60 bg-transparent px-2.5 py-1.5 text-[13px] text-inherit focus-visible:outline-none cursor-pointer disabled:cursor-not-allowed"
    bind:value={country}
    {disabled}
    aria-label={`${ariaLabel}: country code`}
    onchange={emit}
  >
    {#each countries as option (option.country)}
      <option value={option.country}>{option.name} (+{option.dial})</option>
    {/each}
  </select>

  <div class="svadmin-phone-input__control flex min-w-0 flex-1 items-center gap-1.5 px-2.5">
    {#if dial}
      <span class="svadmin-phone-input__dial flex-none text-[13px] tabular-nums text-muted-foreground" aria-hidden="true">
        +{dial}
      </span>
    {/if}
    <input
      class="svadmin-phone-input__field w-full min-w-0 border-0 bg-transparent py-1.5 text-sm text-inherit focus:outline-none disabled:cursor-not-allowed"
      type="tel"
      inputmode="tel"
      autocomplete="tel-national"
      {id}
      {name}
      bind:value={nationalNumber}
      {placeholder}
      {disabled}
      {readonly}
      {required}
      aria-label={ariaLabel}
      aria-invalid={isError ? 'true' : undefined}
      aria-describedby={describedby}
      oninput={emit}
    />
  </div>
</div>
