<script module lang="ts">
  export type CidrIpVersion = 'ipv4' | 'ipv6';
  export type CidrAddressScope =
    | 'private-rfc1918'
    | 'loopback'
    | 'link-local'
    | 'ula-ipv6'
    | 'public';

  export interface CidrPresetOption {
    readonly label: string;
    readonly cidr: string;
    readonly description?: string | undefined;
  }

  export interface CidrValidationResult {
    readonly valid: boolean;
    readonly version?: CidrIpVersion | undefined;
    readonly address?: string | undefined;
    readonly prefixLength?: number | undefined;
    readonly hostCapacityLabel?: string | undefined;
    readonly scope?: CidrAddressScope | undefined;
    readonly normalized?: string | undefined;
    readonly error?: string | undefined;
  }

  export const DEFAULT_CIDR_PRESETS: readonly CidrPresetOption[] = [
    { label: '/32 Single Host', cidr: '10.0.0.1/32', description: 'Exact single-host allowlist' },
    { label: '/24 Subnet', cidr: '10.0.1.0/24', description: '254 usable IPv4 hosts' },
    { label: '/16 VPC Block', cidr: '172.16.0.0/16', description: '65,534 usable IPv4 hosts' },
    { label: 'IPv6 /64 ULA', cidr: 'fd00:10:20::/64', description: 'Standard IPv6 workload subnet' },
  ];

  function parseIpv4Octets(addr: string): number[] | null {
    const parts = addr.split('.');
    if (parts.length !== 4) return null;
    const octets: number[] = [];
    for (const part of parts) {
      if (!part || part.length > 3 || (part.length > 1 && part.startsWith('0'))) return null;
      let val = 0;
      for (let i = 0; i < part.length; i += 1) {
        const code = part.charCodeAt(i);
        if (code < 48 || code > 57) return null;
        val = val * 10 + (code - 48);
      }
      if (val < 0 || val > 255) return null;
      octets.push(val);
    }
    return octets;
  }

  function isValidIpv6Address(addr: string): boolean {
    if (!addr || !addr.includes(':') || addr.includes(':::')) return false;
    const doubleColonParts = addr.split('::');
    if (doubleColonParts.length > 2) return false;
    const left = doubleColonParts[0] ? doubleColonParts[0].split(':') : [];
    const right =
      doubleColonParts.length === 2 && doubleColonParts[1] ? doubleColonParts[1].split(':') : [];
    const totalGroups = left.length + right.length;
    if (doubleColonParts.length === 1 && totalGroups !== 8) return false;
    if (doubleColonParts.length === 2 && totalGroups > 7) return false;
    const groups = [...left, ...right];
    for (const grp of groups) {
      if (!grp || grp.length > 4) return false;
      for (let i = 0; i < grp.length; i += 1) {
        const c = grp.charCodeAt(i);
        const isHex =
          (c >= 48 && c <= 57) || (c >= 65 && c <= 70) || (c >= 97 && c <= 102);
        if (!isHex) return false;
      }
    }
    return true;
  }

  function classifyIpv4Scope(octets: readonly number[]): CidrAddressScope {
    const a = octets[0] ?? 0;
    const b = octets[1] ?? 0;
    if (a === 127) return 'loopback';
    if (a === 169 && b === 254) return 'link-local';
    if (a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)) {
      return 'private-rfc1918';
    }
    return 'public';
  }

  function classifyIpv6Scope(lower: string): CidrAddressScope {
    if (lower === '::1') return 'loopback';
    if (lower.startsWith('fe80:')) return 'link-local';
    if (lower.startsWith('fc') || lower.startsWith('fd')) return 'ula-ipv6';
    return 'public';
  }

  export function parseCidrBlock(raw: string): CidrValidationResult {
    const trimmed = raw.trim();
    if (!trimmed) {
      return { valid: false, error: 'CIDR or IP address is required.' };
    }
    const slashParts = trimmed.split('/');
    if (slashParts.length > 2) {
      return { valid: false, error: 'Invalid CIDR prefix separator.' };
    }
    const addrPart = (slashParts[0] ?? '').trim();
    const prefixPart = slashParts[1]?.trim();

    const octets = parseIpv4Octets(addrPart);
    if (octets) {
      const prefix =
        prefixPart === undefined ? 32 : /^\d{1,2}$/u.test(prefixPart) ? Number(prefixPart) : -1;
      if (prefix < 0 || prefix > 32) {
        return { valid: false, error: 'IPv4 CIDR prefix must be between /0 and /32.' };
      }
      const usableHosts =
        prefix === 32
          ? 1
          : prefix === 31
            ? 2
            : Math.max(0, 2 ** (32 - prefix) - 2);
      const hostCapacityLabel =
        prefix === 32
          ? '1 single host'
          : `${usableHosts.toLocaleString('en-US')} usable hosts`;
      return {
        valid: true,
        version: 'ipv4',
        address: addrPart,
        prefixLength: prefix,
        hostCapacityLabel,
        scope: classifyIpv4Scope(octets),
        normalized: `${octets.join('.')}/${prefix}`,
      };
    }

    if (isValidIpv6Address(addrPart)) {
      const prefix =
        prefixPart === undefined ? 128 : /^\d{1,3}$/u.test(prefixPart) ? Number(prefixPart) : -1;
      if (prefix < 0 || prefix > 128) {
        return { valid: false, error: 'IPv6 CIDR prefix must be between /0 and /128.' };
      }
      const lower = addrPart.toLowerCase();
      const hostCapacityLabel =
        prefix === 128 ? '1 single IPv6 host' : `2^${128 - prefix} IPv6 addresses`;
      return {
        valid: true,
        version: 'ipv6',
        address: lower,
        prefixLength: prefix,
        hostCapacityLabel,
        scope: classifyIpv6Scope(lower),
        normalized: `${lower}/${prefix}`,
      };
    }

    return { valid: false, error: 'Enter a valid IPv4 or IPv6 CIDR block (e.g. 10.0.1.0/24).' };
  }

  export interface CidrInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    placeholder?: string | undefined;
    presets?: readonly CidrPresetOption[] | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    required?: boolean | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
    onchange?: ((cidr: string, validation: CidrValidationResult) => void) | undefined;
  }
</script>

<script lang="ts">
  import { Network } from '@lucide/svelte';
  import { cn } from '../utils.js';

  let {
    id,
    name,
    value = $bindable('10.0.1.0/24'),
    placeholder = '10.0.1.0/24 or fd00::/64',
    presets = DEFAULT_CIDR_PRESETS,
    disabled = false,
    readonly = false,
    required = false,
    ariaLabel = 'CIDR network block',
    class: className = '',
    onchange,
  }: CidrInputProps = $props();

  const validation = $derived(parseCidrBlock(value));

  function updateCidr(next: string): void {
    if (disabled || readonly) return;
    value = next;
    onchange?.(next, parseCidrBlock(next));
  }
</script>

<div
  class={cn('flex w-full min-w-0 flex-col gap-2', className)}
  data-svadmin-component="CidrInput"
  data-valid={validation.valid ? 'true' : 'false'}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <div class="relative flex min-w-48 flex-1 items-center">
      <Network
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
        data-testid="svadmin-cidr-input-field"
        class={cn(
          'svadmin-input h-8 w-full rounded-[2px] ps-8 pe-3 font-mono text-xs text-foreground',
          !validation.valid && 'border-destructive',
        )}
        oninput={(e) => updateCidr((e.currentTarget as HTMLInputElement).value)}
      />
    </div>

    <span
      data-testid="svadmin-cidr-validity-badge"
      class={cn(
        'inline-flex h-6 items-center rounded-[2px] px-2 font-mono text-[10px] font-semibold uppercase',
        validation.valid
          ? 'bg-success/15 text-success'
          : 'bg-destructive/15 text-destructive',
      )}
    >
      {validation.valid ? `${validation.version?.toUpperCase()} VALID` : 'INVALID CIDR'}
    </span>

    {#if validation.valid && validation.scope}
      <span
        data-testid="svadmin-cidr-scope-badge"
        class="inline-flex h-6 items-center rounded-[2px] bg-primary/12 px-2 font-mono text-[10px] font-semibold uppercase text-primary"
      >
        {validation.scope}
      </span>
    {/if}
  </div>

  {#if presets.length > 0 && !readonly}
    <div class="flex flex-wrap items-center gap-1">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          {disabled}
          data-testid="svadmin-cidr-preset-{preset.label}"
          class={cn(
            'cursor-pointer rounded-[2px] border border-border px-2 py-0.5 font-mono text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-50',
            value.trim() === preset.cidr
              ? 'border-primary bg-primary/12 font-medium text-primary'
              : 'bg-muted/50 text-muted-foreground hover:text-foreground',
          )}
          onclick={() => updateCidr(preset.cidr)}
        >
          {preset.label}
        </button>
      {/each}
    </div>
  {/if}

  <p
    data-testid="svadmin-cidr-capacity"
    class={cn(
      'm-0 font-mono text-xs',
      validation.valid ? 'text-muted-foreground' : 'text-destructive',
    )}
  >
    {#if validation.valid}
      Normalized: {validation.normalized} · {validation.hostCapacityLabel}
    {:else}
      {validation.error}
    {/if}
  </p>
</div>
