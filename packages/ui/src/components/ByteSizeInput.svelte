<script module lang="ts">
  export type ByteSizeUnit = 'B' | 'KB' | 'MB' | 'GB' | 'TB';
  export type ByteSizeBaseMode = 'iec-1024' | 'si-1000';

  export interface ByteSizePresetOption {
    readonly label: string;
    readonly bytes: number;
  }

  export const BYTE_SIZE_MULTIPLIERS_IEC: Readonly<Record<ByteSizeUnit, number>> = {
    B: 1,
    KB: 1024,
    MB: 1024 ** 2,
    GB: 1024 ** 3,
    TB: 1024 ** 4,
  };

  export const BYTE_SIZE_MULTIPLIERS_SI: Readonly<Record<ByteSizeUnit, number>> = {
    B: 1,
    KB: 1_000,
    MB: 1_000_000,
    GB: 1_000_000_000,
    TB: 1_000_000_000_000,
  };

  export const DEFAULT_BYTE_SIZE_PRESETS: readonly ByteSizePresetOption[] = [
    { label: '10 MB', bytes: 10 * 1024 ** 2 },
    { label: '256 MB', bytes: 256 * 1024 ** 2 },
    { label: '1 GB', bytes: 1024 ** 3 },
    { label: '16 GB', bytes: 16 * 1024 ** 3 },
    { label: '1 TB', bytes: 1024 ** 4 },
  ];

  function resolveMultipliers(baseMode: ByteSizeBaseMode): Readonly<Record<ByteSizeUnit, number>> {
    return baseMode === 'si-1000' ? BYTE_SIZE_MULTIPLIERS_SI : BYTE_SIZE_MULTIPLIERS_IEC;
  }

  export function formatByteSizeCanonical(
    bytesRaw: number,
    baseMode: ByteSizeBaseMode = 'iec-1024',
  ): string {
    if (!Number.isFinite(bytesRaw) || bytesRaw <= 0) return '0 B';
    const rounded = Math.round(bytesRaw);
    const mult = resolveMultipliers(baseMode);
    const suffixMap: Readonly<Record<ByteSizeUnit, string>> =
      baseMode === 'iec-1024'
        ? { B: 'B', KB: 'KiB', MB: 'MiB', GB: 'GiB', TB: 'TiB' }
        : { B: 'B', KB: 'KB', MB: 'MB', GB: 'GB', TB: 'TB' };

    for (const unit of ['TB', 'GB', 'MB', 'KB'] as const) {
      if (rounded >= mult[unit]) {
        const val = Number((rounded / mult[unit]).toFixed(2));
        return `${val} ${suffixMap[unit]}`;
      }
    }
    return `${rounded} B`;
  }

  export function parseByteSizeToBytes(
    input: string | number,
    baseMode: ByteSizeBaseMode = 'iec-1024',
  ): number | null {
    if (typeof input === 'number') {
      return Number.isFinite(input) && input >= 0 ? Math.round(input) : null;
    }
    const trimmed = input.trim();
    if (!trimmed) return null;
    if (/^\d+$/u.test(trimmed)) return Number(trimmed);

    const match = /^(\d+(?:\.\d+)?)\s*(b|kb|kib|mb|mib|gb|gib|tb|tib)$/iu.exec(trimmed);
    if (!match?.[1] || !match[2]) return null;
    const magnitude = Number(match[1]);
    if (!Number.isFinite(magnitude) || magnitude < 0) return null;
    const rawUnit = match[2].toUpperCase();
    const isExplicitIec = rawUnit.endsWith('IB');
    const normUnit = (rawUnit.replace('IB', 'B') as ByteSizeUnit);
    const mult = resolveMultipliers(isExplicitIec ? 'iec-1024' : baseMode);
    return Math.round(magnitude * (mult[normUnit] ?? 1));
  }

  export interface ByteSizeInputProps {
    id?: string | undefined;
    name?: string | undefined;
    /** Value stored in exact integer bytes. */
    value?: number | undefined;
    defaultUnit?: ByteSizeUnit | undefined;
    baseMode?: ByteSizeBaseMode | undefined;
    minBytes?: number | undefined;
    maxBytes?: number | undefined;
    presets?: readonly ByteSizePresetOption[] | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    required?: boolean | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
    onchange?: ((bytes: number, canonical: string) => void) | undefined;
  }
</script>

<script lang="ts">
  import { HardDrive } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import { cn } from '../utils.js';

  let {
    id,
    name,
    value = $bindable(256 * 1024 ** 2),
    defaultUnit = 'MB',
    baseMode = 'iec-1024',
    minBytes = 0,
    maxBytes = 1024 ** 5,
    presets = DEFAULT_BYTE_SIZE_PRESETS,
    disabled = false,
    readonly = false,
    required = false,
    ariaLabel = 'Byte capacity quota',
    class: className = '',
    onchange,
  }: ByteSizeInputProps = $props();

  let activeUnit = $state<ByteSizeUnit>(untrack(() => defaultUnit));

  const multipliers = $derived(
    baseMode === 'si-1000' ? BYTE_SIZE_MULTIPLIERS_SI : BYTE_SIZE_MULTIPLIERS_IEC,
  );
  const displayMagnitude = $derived(
    Number((Math.max(0, value) / multipliers[activeUnit]).toFixed(3)),
  );
  const outOfRange = $derived(value < minBytes || value > maxBytes);
  const canonicalText = $derived(formatByteSizeCanonical(value, baseMode));

  function commitBytes(nextBytesRaw: number): void {
    if (disabled || readonly || !Number.isFinite(nextBytesRaw)) return;
    const clamped = Math.max(minBytes, Math.min(maxBytes, Math.round(nextBytesRaw)));
    value = clamped;
    onchange?.(clamped, formatByteSizeCanonical(clamped, baseMode));
  }

  function switchUnit(nextUnit: ByteSizeUnit): void {
    if (disabled) return;
    activeUnit = nextUnit;
  }
</script>

<div
  class={cn('flex w-full min-w-0 flex-col gap-2', className)}
  data-svadmin-component="ByteSizeInput"
  data-unit={activeUnit}
  data-base-mode={baseMode}
>
  {#if name}
    <input type="hidden" {name} value={String(value)} {disabled} />
  {/if}

  <div class="flex flex-wrap items-center gap-1.5">
    <div class="relative flex min-w-36 flex-1 items-center">
      <HardDrive
        class="pointer-events-none absolute inset-inline-start-2.5 size-3.5 text-muted-foreground"
        aria-hidden="true"
      />
      <input
        {id}
        type="number"
        min="0"
        step="any"
        value={displayMagnitude}
        {disabled}
        {readonly}
        {required}
        aria-label={ariaLabel}
        aria-invalid={outOfRange || undefined}
        data-testid="svadmin-bytesize-magnitude"
        class="svadmin-input h-8 w-full rounded-[2px] ps-8 pe-3 font-mono text-xs tabular-nums text-foreground"
        oninput={(e) => {
          const num = Number((e.currentTarget as HTMLInputElement).value);
          if (Number.isFinite(num) && num >= 0) {
            commitBytes(num * multipliers[activeUnit]);
          }
        }}
      />
    </div>

    <div
      class="inline-flex items-center rounded-[2px] border border-border bg-muted/40 p-0.5"
      role="group"
      aria-label="Byte capacity unit"
    >
      {#each ['B', 'KB', 'MB', 'GB', 'TB'] as const as unit (unit)}
        <button
          type="button"
          {disabled}
          data-testid="svadmin-bytesize-unit-{unit}"
          aria-pressed={activeUnit === unit}
          class={cn(
            'cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[11px] font-medium transition-colors disabled:cursor-not-allowed',
            activeUnit === unit
              ? 'bg-primary text-primary-foreground'
              : 'bg-transparent text-muted-foreground hover:text-foreground',
          )}
          onclick={() => switchUnit(unit)}
        >
          {unit}
        </button>
      {/each}
    </div>
  </div>

  {#if presets.length > 0 && !readonly}
    <div class="flex flex-wrap items-center gap-1">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          {disabled}
          data-testid="svadmin-bytesize-preset-{preset.label}"
          class={cn(
            'cursor-pointer rounded-[2px] border border-border px-2 py-0.5 font-mono text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-50',
            value === preset.bytes
              ? 'border-primary bg-primary/12 font-medium text-primary'
              : 'bg-muted/50 text-muted-foreground hover:text-foreground',
          )}
          onclick={() => commitBytes(preset.bytes)}
        >
          {preset.label}
        </button>
      {/each}
    </div>
  {/if}

  <p
    data-testid="svadmin-bytesize-canonical"
    class={cn(
      'm-0 font-mono text-xs tabular-nums',
      outOfRange ? 'text-destructive' : 'text-muted-foreground',
    )}
  >
    Canonical: {canonicalText} ({value.toLocaleString('en-US')} bytes)
  </p>
</div>
