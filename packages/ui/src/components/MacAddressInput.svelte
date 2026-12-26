<script module lang="ts">
  export type MacAddressPosture =
    | 'unicast-global'
    | 'unicast-local-admin'
    | 'multicast-group'
    | 'broadcast-all'
    | 'invalid';

  export interface MacAddressPresetOption {
    readonly label: string;
    readonly mac: string;
  }

  export interface MacAddressValidationResult {
    readonly valid: boolean;
    readonly posture: MacAddressPosture;
    readonly normalizedMac?: string | undefined;
    readonly ouiPrefix?: string | undefined;
    readonly bitLength?: 48 | 64 | undefined;
    readonly isMulticast: boolean;
    readonly isLocallyAdministered: boolean;
    readonly isBroadcast: boolean;
    readonly error?: string | undefined;
  }

  export const DEFAULT_MAC_ADDRESS_PRESETS: readonly MacAddressPresetOption[] =
    [
      { label: 'Global Unicast NIC', mac: '00:1A:2B:3C:4D:5E' },
      { label: 'VirtIO / Container Local', mac: '52:54:00:AB:CD:EF' },
      { label: 'IPv4 Multicast MAC', mac: '01:00:5E:10:20:30' },
      { label: 'L2 Broadcast', mac: 'FF:FF:FF:FF:FF:FF' },
    ];

  const COLON_48_RE = /^(?:[0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}$/u;
  const HYPHEN_48_RE = /^(?:[0-9A-Fa-f]{2}-){5}[0-9A-Fa-f]{2}$/u;
  const DOT_48_RE = /^(?:[0-9A-Fa-f]{4}\.){2}[0-9A-Fa-f]{4}$/u;
  const COLON_64_RE = /^(?:[0-9A-Fa-f]{2}:){7}[0-9A-Fa-f]{2}$/u;
  const HYPHEN_64_RE = /^(?:[0-9A-Fa-f]{2}-){7}[0-9A-Fa-f]{2}$/u;

  export function parseMacAddressSpec(
    rawInput: string,
    allowEui64 = true,
  ): MacAddressValidationResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        isMulticast: false,
        isLocallyAdministered: false,
        isBroadcast: false,
        error: 'IEEE 802 MAC address is required (for example 00:1A:2B:3C:4D:5E).',
      };
    }

    const valid48 =
      COLON_48_RE.test(trimmed) ||
      HYPHEN_48_RE.test(trimmed) ||
      DOT_48_RE.test(trimmed);
    const valid64 =
      allowEui64 && (COLON_64_RE.test(trimmed) || HYPHEN_64_RE.test(trimmed));

    if (!valid48 && !valid64) {
      return {
        valid: false,
        posture: 'invalid',
        isMulticast: false,
        isLocallyAdministered: false,
        isBroadcast: false,
        error: `Invalid IEEE 802 EUI-48${allowEui64 ? '/EUI-64' : ''} MAC format: "${trimmed}".`,
      };
    }

    const hexOnly = trimmed.replace(/[:.-]/gu, '').toUpperCase();
    const octets: string[] = [];
    for (let i = 0; i < hexOnly.length; i += 2) {
      octets.push(hexOnly.slice(i, i + 2));
    }

    const firstByte = Number.parseInt(octets[0] ?? '00', 16);
    const isBroadcast = octets.every((o) => o === 'FF');
    const isMulticast = (firstByte & 0x01) === 1;
    const isLocallyAdministered = (firstByte & 0x02) === 2;
    const bitLength: 48 | 64 = octets.length === 8 ? 64 : 48;
    const normalizedMac = octets.join(':');
    const ouiPrefix = octets.slice(0, 3).join(':');

    let posture: MacAddressPosture = 'unicast-global';
    if (isBroadcast) posture = 'broadcast-all';
    else if (isMulticast) posture = 'multicast-group';
    else if (isLocallyAdministered) posture = 'unicast-local-admin';

    return {
      valid: true,
      posture,
      normalizedMac,
      ouiPrefix,
      bitLength,
      isMulticast,
      isLocallyAdministered,
      isBroadcast,
    };
  }
</script>

<script lang="ts">
  import Cpu from '@lucide/svelte/icons/cpu';
  import { cn } from '../utils.js';

  export interface MacAddressInputProps {
    value?: string | undefined;
    presets?: readonly MacAddressPresetOption[] | undefined;
    allowEui64?: boolean | undefined;
    placeholder?: string | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    required?: boolean | undefined;
    id?: string | undefined;
    name?: string | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((mac: string, analysis: MacAddressValidationResult) => void)
      | undefined;
  }

  let {
    value = $bindable('00:1A:2B:3C:4D:5E'),
    presets = DEFAULT_MAC_ADDRESS_PRESETS,
    allowEui64 = true,
    placeholder = '00:1A:2B:3C:4D:5E',
    disabled = false,
    readonly = false,
    required = false,
    id,
    name,
    ariaLabel = 'IEEE 802 MAC address input',
    class: className = '',
    onchange,
  }: MacAddressInputProps = $props();

  const analysis = $derived(parseMacAddressSpec(value, allowEui64));

  function commitMac(nextRaw: string, normalizeNow = false): void {
    if (disabled || readonly) return;
    const parsed = parseMacAddressSpec(nextRaw, allowEui64);
    const committed =
      normalizeNow && parsed.valid && parsed.normalizedMac
        ? parsed.normalizedMac
        : nextRaw;
    value = committed;
    onchange?.(committed, parseMacAddressSpec(committed, allowEui64));
  }
</script>

<div
  class={cn('flex w-full min-w-0 flex-col gap-2', className)}
  data-svadmin-component="MacAddressInput"
  data-valid={analysis.valid ? 'true' : 'false'}
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <div class="relative flex min-w-52 flex-1 items-center">
      <Cpu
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
        data-testid="svadmin-mac-input-field"
        class={cn(
          'svadmin-input h-8 w-full rounded-[2px] ps-8 pe-3 font-mono text-xs text-foreground',
          !analysis.valid && 'border-destructive',
        )}
        oninput={(e) => commitMac((e.currentTarget as HTMLInputElement).value)}
        onblur={() => commitMac(value, true)}
      />
    </div>

    <span
      data-testid="svadmin-mac-posture-badge"
      class={cn(
        'inline-flex h-6 items-center rounded-[2px] px-2 font-mono text-[10px] font-semibold uppercase',
        analysis.posture === 'unicast-global' && 'bg-success/15 text-success',
        (analysis.posture === 'unicast-local-admin' ||
          analysis.posture === 'multicast-group') &&
          'bg-warning/15 text-warning',
        (analysis.posture === 'broadcast-all' ||
          analysis.posture === 'invalid') &&
          'bg-destructive/15 text-destructive',
      )}
    >
      {analysis.posture === 'unicast-global'
        ? 'EUI UNICAST'
        : analysis.posture === 'unicast-local-admin'
          ? 'LOCAL ADMIN (LAA)'
          : analysis.posture === 'multicast-group'
            ? 'MULTICAST GROUP'
            : analysis.posture === 'broadcast-all'
              ? 'L2 BROADCAST'
              : 'INVALID MAC'}
    </span>
  </div>

  {#if presets.length > 0 && !readonly}
    <div class="flex flex-wrap items-center gap-1.5">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          {disabled}
          data-testid="svadmin-mac-preset-{preset.label}"
          class={cn(
            'inline-flex h-6 cursor-pointer items-center rounded-[2px] border px-2 font-mono text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-50',
            analysis.normalizedMac === preset.mac || value === preset.mac
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
          )}
          onclick={() => commitMac(preset.mac, true)}
        >
          {preset.label}
        </button>
      {/each}
    </div>
  {/if}

  <p
    data-testid="svadmin-mac-summary"
    class={cn(
      'm-0 font-mono text-xs',
      analysis.valid ? 'text-muted-foreground' : 'text-destructive',
    )}
  >
    {#if analysis.valid}
      eui={analysis.bitLength} · oui={analysis.ouiPrefix} · cast={analysis.isBroadcast ? 'broadcast' : analysis.isMulticast ? 'multicast' : 'unicast'} · admin={analysis.isLocallyAdministered ? 'local' : 'uaa'}
    {:else}
      {analysis.error}
    {/if}
  </p>
</div>
