<script module lang="ts">
  export type WireGuardPeerPosture =
    | 'psk-scoped-keepalive-hardened'
    | 'no-psk-or-keepalive-drift-watch'
    | 'full-tunnel-default-route-risk'
    | 'invalid';

  export interface WireGuardPeerPresetOption {
    readonly label: string;
    readonly peerConfig: string;
  }

  export interface WireGuardPeerInspectResult {
    readonly valid: boolean;
    readonly posture: WireGuardPeerPosture;
    readonly publicKeyPrefix: string;
    readonly endpoint: string;
    readonly allowedCidrCount: number;
    readonly hasPresharedKey: boolean;
    readonly persistentKeepaliveSec: number;
    readonly hasDefaultRouteWildcard: boolean;
    readonly error?: string | undefined;
  }

  export const DEFAULT_WIREGUARD_PEER_ENDPOINT_PRESETS: readonly WireGuardPeerPresetOption[] =
    [
      {
        label: 'PSK Scoped Mesh Hardened',
        peerConfig:
          'publicKey=xTIBA5rboUvnH4htodjb6e697QjLERt1NAB4mZqp8Dg=; endpoint=wg-sgp1.mesh.internal:51820; allowedIPs=10.88.12.0/24,fd42:88:12::/64; psk=enabled; keepaliveSec=25',
      },
      {
        label: 'Missing PSK Keepalive Watch',
        peerConfig:
          'publicKey=xTIBA5rboUvnH4htodjb6e697QjLERt1NAB4mZqp8Dg=; endpoint=wg-fra1.mesh.internal:51820; allowedIPs=10.88.20.0/24; psk=none; keepaliveSec=90',
      },
      {
        label: 'Full-Tunnel 0.0.0.0/0 Route Risk',
        peerConfig:
          'publicKey=xTIBA5rboUvnH4htodjb6e697QjLERt1NAB4mZqp8Dg=; endpoint=198.51.100.42:51820; allowedIPs=0.0.0.0/0,::/0; psk=none; keepaliveSec=0',
      },
    ];

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'];
  const WG_PUBKEY_RE = /^[A-Za-z0-9+/]{43}=$/u;

  export function inspectWireGuardPeerEndpointSpec(
    rawInput: string,
  ): WireGuardPeerInspectResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        publicKeyPrefix: '',
        endpoint: '',
        allowedCidrCount: 0,
        hasPresharedKey: false,
        persistentKeepaliveSec: 0,
        hasDefaultRouteWildcard: false,
        error:
          'WireGuard peer spec is required (publicKey, endpoint, allowedIPs, psk, keepaliveSec).',
      };
    }

    if (/[\r\n]/u.test(rawInput) || trimmed.length > 2048) {
      return {
        valid: false,
        posture: 'invalid',
        publicKeyPrefix: '',
        endpoint: '',
        allowedCidrCount: 0,
        hasPresharedKey: false,
        persistentKeepaliveSec: 0,
        hasDefaultRouteWildcard: false,
        error: 'WireGuard peer spec rejects CRLF and >2,048 characters.',
      };
    }

    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          publicKeyPrefix: '',
          endpoint: '',
          allowedCidrCount: 0,
          hasPresharedKey: false,
          persistentKeepaliveSec: 0,
          hasDefaultRouteWildcard: false,
          error: `Unsafe prototype token "${bad}" rejected in WireGuard peer spec.`,
        };
      }
    }

    const kv = new Map<string, string>();
    for (const clause of trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)) {
      const eq = clause.indexOf('=');
      if (eq <= 0) {
        return {
          valid: false,
          posture: 'invalid',
          publicKeyPrefix: '',
          endpoint: '',
          allowedCidrCount: 0,
          hasPresharedKey: false,
          persistentKeepaliveSec: 0,
          hasDefaultRouteWildcard: false,
          error: `Malformed WireGuard peer directive "${clause}"; expected key=value.`,
        };
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,32}$/u.test(key) || !val) {
        return {
          valid: false,
          posture: 'invalid',
          publicKeyPrefix: '',
          endpoint: '',
          allowedCidrCount: 0,
          hasPresharedKey: false,
          persistentKeepaliveSec: 0,
          hasDefaultRouteWildcard: false,
          error: `Invalid WireGuard directive key or empty value in "${clause}".`,
        };
      }
      kv.set(key, val);
    }

    const pubKey = kv.get('publicKey') ?? '';
    const endpoint = kv.get('endpoint') ?? '';
    const allowedRaw = kv.get('allowedIPs') ?? '';
    const pskMode = (kv.get('psk') ?? 'none').toLowerCase();
    const keepaliveSec = Number(kv.get('keepaliveSec') ?? NaN);

    const lastColon = endpoint.lastIndexOf(':');
    const hostPart = lastColon > 0 ? endpoint.slice(0, lastColon) : '';
    const portNum = lastColon > 0 ? Number(endpoint.slice(lastColon + 1)) : NaN;

    if (
      !WG_PUBKEY_RE.test(pubKey) ||
      !hostPart ||
      /\s/u.test(hostPart) ||
      !Number.isInteger(portNum) ||
      portNum < 1 ||
      portNum > 65535 ||
      !allowedRaw ||
      !['enabled', 'required', 'none'].includes(pskMode) ||
      !Number.isInteger(keepaliveSec) ||
      keepaliveSec < 0 ||
      keepaliveSec > 3600
    ) {
      return {
        valid: false,
        posture: 'invalid',
        publicKeyPrefix: pubKey.slice(0, 8),
        endpoint,
        allowedCidrCount: 0,
        hasPresharedKey: false,
        persistentKeepaliveSec: 0,
        hasDefaultRouteWildcard: false,
        error:
          'WireGuard peer requires 44-char base64 Curve25519 publicKey, host:port endpoint, allowedIPs CIDRs, psk=enabled|none, and keepaliveSec (0..3600).',
      };
    }

    const cidrs = allowedRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    let hasDefaultRouteWildcard = false;

    for (const cidr of cidrs) {
      const slash = cidr.indexOf('/');
      if (slash <= 0) {
        return {
          valid: false,
          posture: 'invalid',
          publicKeyPrefix: pubKey.slice(0, 8),
          endpoint,
          allowedCidrCount: 0,
          hasPresharedKey: false,
          persistentKeepaliveSec: keepaliveSec,
          hasDefaultRouteWildcard: false,
          error: `Invalid AllowedIPs CIDR "${cidr}"; expected prefix/length.`,
        };
      }
      const prefixLen = Number(cidr.slice(slash + 1));
      const isV6 = cidr.includes(':');
      const maxBits = isV6 ? 128 : 32;
      if (!Number.isInteger(prefixLen) || prefixLen < 0 || prefixLen > maxBits) {
        return {
          valid: false,
          posture: 'invalid',
          publicKeyPrefix: pubKey.slice(0, 8),
          endpoint,
          allowedCidrCount: 0,
          hasPresharedKey: false,
          persistentKeepaliveSec: keepaliveSec,
          hasDefaultRouteWildcard: false,
          error: `CIDR prefix length out of bounds in "${cidr}".`,
        };
      }
      if (prefixLen === 0) hasDefaultRouteWildcard = true;
    }

    const hasPresharedKey = pskMode === 'enabled' || pskMode === 'required';

    if (hasDefaultRouteWildcard) {
      return {
        valid: true,
        posture: 'full-tunnel-default-route-risk',
        publicKeyPrefix: pubKey.slice(0, 8),
        endpoint,
        allowedCidrCount: cidrs.length,
        hasPresharedKey,
        persistentKeepaliveSec: keepaliveSec,
        hasDefaultRouteWildcard,
      };
    }

    if (!hasPresharedKey || keepaliveSec < 15 || keepaliveSec > 60) {
      return {
        valid: true,
        posture: 'no-psk-or-keepalive-drift-watch',
        publicKeyPrefix: pubKey.slice(0, 8),
        endpoint,
        allowedCidrCount: cidrs.length,
        hasPresharedKey,
        persistentKeepaliveSec: keepaliveSec,
        hasDefaultRouteWildcard,
      };
    }

    return {
      valid: true,
      posture: 'psk-scoped-keepalive-hardened',
      publicKeyPrefix: pubKey.slice(0, 8),
      endpoint,
      allowedCidrCount: cidrs.length,
      hasPresharedKey,
      persistentKeepaliveSec: keepaliveSec,
      hasDefaultRouteWildcard,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface WireGuardPeerEndpointInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly WireGuardPeerPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((peerConfig: string, analysis: WireGuardPeerInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'publicKey=xTIBA5rboUvnH4htodjb6e697QjLERt1NAB4mZqp8Dg=; endpoint=wg-sgp1.mesh.internal:51820; allowedIPs=10.88.12.0/24,fd42:88:12::/64; psk=enabled; keepaliveSec=25',
    ),
    presets = DEFAULT_WIREGUARD_PEER_ENDPOINT_PRESETS,
    placeholder = 'publicKey=<44-char-base64>; endpoint=host:51820; allowedIPs=10.88.0.0/24; psk=enabled; keepaliveSec=25',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: WireGuardPeerEndpointInputProps = $props();

  const analysis = $derived(inspectWireGuardPeerEndpointSpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectWireGuardPeerEndpointSpec(nextRaw));
  }

  function postureBadgeClass(p: WireGuardPeerPosture): string {
    if (p === 'psk-scoped-keepalive-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'no-psk-or-keepalive-drift-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: WireGuardPeerPosture): string {
    if (p === 'psk-scoped-keepalive-hardened') return 'WG MESH HARDENED';
    if (p === 'no-psk-or-keepalive-drift-watch') return 'PSK / KEEPALIVE WATCH';
    if (p === 'full-tunnel-default-route-risk') return '0.0.0.0/0 ROUTE RISK';
    return 'INVALID WIREGUARD';
  }
</script>

<div
  class={cn('svadmin-wireguard-peer-endpoint-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="WireGuardPeerEndpointInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-wireguard-input-field"
      value={value}
      {placeholder}
      {readonly}
      {disabled}
      {required}
      aria-invalid={isInvalid ? 'true' : undefined}
      aria-describedby={describedby}
      class={cn(
        'h-8 min-w-60 flex-1 rounded-[2px] border px-2.5 font-mono text-xs text-foreground outline-none transition-colors',
        isInvalid
          ? 'border-destructive bg-destructive/8'
          : 'border-transparent bg-muted/65 hover:bg-muted focus:border-ring focus:bg-card',
        disabled && 'cursor-not-allowed opacity-60',
      )}
      oninput={(e) => applyNext((e.currentTarget as HTMLInputElement).value)}
    />

    <span
      data-testid="svadmin-wireguard-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-wireguard-meta">
      {#if analysis.valid}
        key {analysis.publicKeyPrefix}… · {analysis.endpoint} · CIDRs {analysis.allowedCidrCount} · PSK {analysis.hasPresharedKey ? 'yes' : 'no'} · keepalive {analysis.persistentKeepaliveSec}s
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-wireguard-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.peerConfig)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
