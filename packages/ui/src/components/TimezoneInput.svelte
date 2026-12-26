<script module lang="ts">
  export interface TimezonePresetOption {
    readonly label: string;
    readonly zone: string;
  }

  export interface TimezoneValidationResult {
    readonly valid: boolean;
    readonly normalized?: string | undefined;
    readonly utcOffsetLabel?: string | undefined;
    readonly regionGroup?: string | undefined;
    readonly error?: string | undefined;
  }

  export const DEFAULT_IANA_TIMEZONE_PRESETS: readonly TimezonePresetOption[] = [
    { label: 'UTC', zone: 'UTC' },
    { label: 'Singapore', zone: 'Asia/Singapore' },
    { label: 'Shanghai', zone: 'Asia/Shanghai' },
    { label: 'Tokyo', zone: 'Asia/Tokyo' },
    { label: 'London', zone: 'Europe/London' },
    { label: 'New York', zone: 'America/New_York' },
  ];

  export function validateIanaTimezone(
    zoneRaw: string,
    referenceDateMs = 1_735_689_600_000,
  ): TimezoneValidationResult {
    const trimmed = zoneRaw.trim();
    if (!trimmed) {
      return { valid: false, error: 'IANA timezone identifier is required (e.g. Asia/Singapore).' };
    }
    try {
      const formatter = new Intl.DateTimeFormat('en-US', {
        timeZone: trimmed,
        timeZoneName: 'shortOffset',
      });
      const resolvedZone = formatter.resolvedOptions().timeZone || trimmed;
      const offsetPart =
        formatter
          .formatToParts(new Date(referenceDateMs))
          .find((part) => part.type === 'timeZoneName')?.value ?? 'UTC';
      const normalizedOffset = offsetPart === 'GMT' ? 'UTC+0' : offsetPart.replace(/^GMT/u, 'UTC');
      const regionGroup = trimmed.includes('/')
        ? (trimmed.split('/')[0] ?? 'Other')
        : trimmed.toUpperCase() === 'UTC'
          ? 'UTC'
          : 'Other';
      return {
        valid: true,
        normalized: resolvedZone,
        utcOffsetLabel: normalizedOffset,
        regionGroup,
      };
    } catch {
      return {
        valid: false,
        error: `"${trimmed}" is not a recognized IANA timezone identifier.`,
      };
    }
  }

  export interface TimezoneInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly TimezonePresetOption[] | undefined;
    referenceDateMs?: number | undefined;
    placeholder?: string | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    required?: boolean | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
    onchange?: ((zone: string, validation: TimezoneValidationResult) => void) | undefined;
  }
</script>

<script lang="ts">
  import { Clock } from '@lucide/svelte';
  import { cn } from '../utils.js';

  let {
    id,
    name,
    value = $bindable('Asia/Singapore'),
    presets = DEFAULT_IANA_TIMEZONE_PRESETS,
    referenceDateMs = 1_735_689_600_000,
    placeholder = 'Asia/Singapore or UTC',
    disabled = false,
    readonly = false,
    required = false,
    ariaLabel = 'IANA timezone identifier',
    class: className = '',
    onchange,
  }: TimezoneInputProps = $props();

  const validation = $derived(validateIanaTimezone(value, referenceDateMs));

  function commitZone(next: string): void {
    if (disabled || readonly) return;
    value = next;
    onchange?.(next, validateIanaTimezone(next, referenceDateMs));
  }
</script>

<div
  class={cn('flex w-full min-w-0 flex-col gap-2', className)}
  data-svadmin-component="TimezoneInput"
  data-valid={validation.valid ? 'true' : 'false'}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <div class="relative flex min-w-52 flex-1 items-center">
      <Clock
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
        data-testid="svadmin-timezone-input-field"
        class={cn(
          'svadmin-input h-8 w-full rounded-[2px] ps-8 pe-3 font-mono text-xs text-foreground',
          !validation.valid && 'border-destructive',
        )}
        oninput={(e) => commitZone((e.currentTarget as HTMLInputElement).value)}
      />
    </div>

    <span
      data-testid="svadmin-timezone-validity-badge"
      class={cn(
        'inline-flex h-6 items-center rounded-[2px] px-2 font-mono text-[10px] font-semibold uppercase',
        validation.valid
          ? 'bg-success/15 text-success'
          : 'bg-destructive/15 text-destructive',
      )}
    >
      {validation.valid ? 'IANA VALID' : 'INVALID TZ'}
    </span>

    {#if validation.utcOffsetLabel}
      <span
        data-testid="svadmin-timezone-offset-badge"
        class="inline-flex h-6 items-center rounded-[2px] bg-primary/12 px-2 font-mono text-[10px] font-semibold uppercase text-primary"
      >
        {validation.utcOffsetLabel}
      </span>
    {/if}
  </div>

  {#if presets.length > 0 && !readonly}
    <div class="flex flex-wrap items-center gap-1.5">
      {#each presets as preset (preset.zone)}
        <button
          type="button"
          {disabled}
          data-testid="svadmin-timezone-preset-{preset.label}"
          class={cn(
            'inline-flex h-6 cursor-pointer items-center rounded-[2px] border px-2 font-mono text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-50',
            value === preset.zone
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
          )}
          onclick={() => commitZone(preset.zone)}
        >
          {preset.label} ({preset.zone})
        </button>
      {/each}
    </div>
  {/if}

  <p
    data-testid="svadmin-timezone-summary"
    class={cn(
      'm-0 font-mono text-xs',
      validation.valid ? 'text-muted-foreground' : 'text-destructive',
    )}
  >
    {#if validation.valid}
      Resolved: {validation.normalized} · {validation.utcOffsetLabel} ({validation.regionGroup})
    {:else}
      {validation.error}
    {/if}
  </p>
</div>
