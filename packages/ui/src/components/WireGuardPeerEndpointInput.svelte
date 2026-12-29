<script module lang="ts">
  import { Address4, Address6 } from 'ip-address';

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
  const WG_KEY_BASE64_RE = /^[A-Za-z0-9+/]{43}=$/u;
  const DNS_HOSTNAME_RE =
    /^(?![0-9.]+$)[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*$/u;

  function invalidWgResult(
    error: string,
    publicKeyPrefix = '',
    endpoint = '',
    persistentKeepaliveSec = 0,
  ): WireGuardPeerInspectResult {
    return {
      valid: false,
      posture: 'invalid',
      publicKeyPrefix,
      endpoint,
      allowedCidrCount: 0,
      hasPresharedKey: false,
      persistentKeepaliveSec,
      hasDefaultRouteWildcard: false,
      error,
    };
  }

  function isValidWireGuardEndpoint(endpoint: string): boolean {
    if (!endpoint || /\s/u.test(endpoint)) return false;
    let hostPart: string;
    let portStr: string;

    if (endpoint.startsWith('[')) {
      const closeIdx = endpoint.indexOf(']:');
      if (closeIdx <= 1) return false;
      const ipv6Raw = endpoint.slice(1, closeIdx);
      portStr = endpoint.slice(closeIdx + 2);
      if (ipv6Raw.includes('/') || ipv6Raw.includes('%')) return false;
      try {
        new Address6(ipv6Raw);
      } catch {
        return false;
      }
    } else {
      const firstColon = endpoint.indexOf(':');
      const lastColon = endpoint.lastIndexOf(':');
      // 未加方括号的多冒号 IPv6 地址必须拒绝，避免歧义端口切分
      if (firstColon <= 0 || firstColon !== lastColon) return false;
      hostPart = endpoint.slice(0, lastColon);
      portStr = endpoint.slice(lastColon + 1);
      if (hostPart.includes('/')) return false;
      let validHost = DNS_HOSTNAME_RE.test(hostPart);
      if (!validHost) {
        try {
          new Address4(hostPart);
          validHost = true;
        } catch {
          validHost = false;
        }
      }
      if (!validHost) return false;
    }

    if (!/^\d{1,5}$/u.test(portStr)) return false;
    const portNum = Number(portStr);
    return Number.isInteger(portNum) && portNum >= 1 && portNum <= 65535;
  }

  function validateAllowedCidr(cidr: string): { valid: boolean; prefixLen: number; error?: string } {
    const slashParts = cidr.split('/');
    if (slashParts.length !== 2) {
      return { valid: false, prefixLen: -1, error: `Invalid AllowedIPs CIDR "${cidr}"; expected prefix/length.` };
    }
    const addrRaw = (slashParts[0] ?? '').trim();
    const prefixRaw = (slashParts[1] ?? '').trim();
    if (!addrRaw || !/^\d{1,3}$/u.test(prefixRaw) || (prefixRaw.length > 1 && prefixRaw.startsWith('0'))) {
      return { valid: false, prefixLen: -1, error: `CIDR prefix length out of bounds in "${cidr}".` };
    }
    const prefixLen = Number(prefixRaw);
    const isV6 = addrRaw.includes(':');
    const maxBits = isV6 ? 128 : 32;
    if (!Number.isInteger(prefixLen) || prefixLen < 0 || prefixLen > maxBits) {
      return { valid: false, prefixLen: -1, error: `CIDR prefix length out of bounds in "${cidr}".` };
    }
    try {
      if (isV6) {
        new Address6(`${addrRaw}/${prefixLen}`);
      } else {
        new Address4(`${addrRaw}/${prefixLen}`);
      }
      return { valid: true, prefixLen };
    } catch {
      return { valid: false, prefixLen: -1, error: `Malformed IP address in AllowedIPs CIDR "${cidr}".` };
    }
  }

  /**
   * 校验 WireGuard Peer 配置规格：
   * 支持单行 `;` 分隔指令格式与官方多行 `[Peer]` INI 配置块格式，
   * 基于 `ip-address` 严格校验 `AllowedIPs` IPv4/IPv6 CIDR 八位组/十六位组及 `[IPv6]:port` 端点。
   */
  export function inspectWireGuardPeerEndpointSpec(
    rawInput: string,
  ): WireGuardPeerInspectResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return invalidWgResult(
        'WireGuard peer spec is required (publicKey, endpoint, allowedIPs, psk, keepaliveSec).',
      );
    }

    if (trimmed.length > 2048) {
      return invalidWgResult('WireGuard peer spec exceeds 2,048 characters.');
    }

    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidWgResult(`Unsafe prototype token "${bad}" rejected in WireGuard peer spec.`);
      }
    }

    const kv = new Map<string, string>();
    const isIniPeerBlock = /^\[peer\]\s*(?:\r?\n|$)/iu.test(trimmed);
    const hasNewlines = /[\r\n]/u.test(rawInput);

    if (hasNewlines && !isIniPeerBlock) {
      return invalidWgResult(
        'Multiline WireGuard config must start with a [Peer] section header, or use single-line ";" directives.',
      );
    }

    if (isIniPeerBlock) {
      const lines = trimmed.split(/\r?\n/u);
      let peerSections = 0;
      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line || line.startsWith(';')) continue;
        if (/^\[.*\]$/u.test(line)) {
          if (line.toLowerCase() !== '[peer]') {
            return invalidWgResult(`Unsupported INI section "${line}"; expected single [Peer] block.`);
          }
          peerSections += 1;
          if (peerSections > 1) {
            return invalidWgResult('Only a single [Peer] section may be inspected per input.');
          }
          continue;
        }
        const eq = line.indexOf('=');
        if (eq <= 0) {
          return invalidWgResult(`Malformed WireGuard INI directive "${line}"; expected Key = Value.`);
        }
        const rawKey = line.slice(0, eq).trim().toLowerCase();
        const val = line.slice(eq + 1).trim();
        if (!val) {
          return invalidWgResult(`Empty value in WireGuard INI directive "${line}".`);
        }
        if (rawKey === 'publickey') kv.set('publicKey', val);
        else if (rawKey === 'endpoint') kv.set('endpoint', val);
        else if (rawKey === 'allowedips') {
          const prev = kv.get('allowedIPs');
          kv.set('allowedIPs', prev ? `${prev},${val}` : val);
        } else if (rawKey === 'presharedkey' || rawKey === 'psk') {
          if (WG_KEY_BASE64_RE.test(val) || val.toLowerCase() === 'enabled' || val.toLowerCase() === 'required') {
            kv.set('psk', 'enabled');
          } else if (val.toLowerCase() === 'none') {
            kv.set('psk', 'none');
          } else {
            return invalidWgResult('Invalid PresharedKey; expected 44-char base64 key or enabled|none.');
          }
        } else if (rawKey === 'persistentkeepalive' || rawKey === 'keepalivesec') {
          kv.set('keepaliveSec', val.toLowerCase() === 'off' ? '0' : val);
        } else {
          return invalidWgResult(`Unknown WireGuard [Peer] directive "${line.slice(0, eq).trim()}".`);
        }
      }
      if (!kv.has('keepaliveSec')) kv.set('keepaliveSec', '0');
    } else {
      for (const clause of trimmed
        .split(';')
        .map((s) => s.trim())
        .filter((s) => s.length > 0)) {
        const eq = clause.indexOf('=');
        if (eq <= 0) {
          return invalidWgResult(`Malformed WireGuard peer directive "${clause}"; expected key=value.`);
        }
        const key = clause.slice(0, eq).trim();
        const val = clause.slice(eq + 1).trim();
        if (!/^[A-Za-z][A-Za-z0-9]{1,32}$/u.test(key) || !val) {
          return invalidWgResult(`Invalid WireGuard directive key or empty value in "${clause}".`);
        }
        kv.set(key, val);
      }
    }

    const pubKey = kv.get('publicKey') ?? '';
    const endpoint = kv.get('endpoint') ?? '';
    const allowedRaw = kv.get('allowedIPs') ?? '';
    const pskRaw = kv.get('psk') ?? 'none';
    const pskMode = WG_KEY_BASE64_RE.test(pskRaw) ? 'enabled' : pskRaw.toLowerCase();
    const keepaliveStr = kv.get('keepaliveSec') ?? '';
    const keepaliveSec = /^\d{1,4}$/u.test(keepaliveStr) ? Number(keepaliveStr) : NaN;

    if (
      !WG_KEY_BASE64_RE.test(pubKey) ||
      !isValidWireGuardEndpoint(endpoint) ||
      !allowedRaw ||
      !['enabled', 'required', 'none'].includes(pskMode) ||
      !Number.isInteger(keepaliveSec) ||
      keepaliveSec < 0 ||
      keepaliveSec > 3600
    ) {
      return invalidWgResult(
        'WireGuard peer requires 44-char base64 Curve25519 publicKey, valid host:port or [ipv6]:port endpoint, allowedIPs CIDRs, psk=enabled|none, and keepaliveSec (0..3600).',
        pubKey.slice(0, 8),
        endpoint,
      );
    }

    const cidrs = allowedRaw.split(',').map((s) => s.trim());
    if (cidrs.length === 0 || cidrs.some((c) => c.length === 0)) {
      return invalidWgResult(
        'AllowedIPs contains an empty CIDR segment.',
        pubKey.slice(0, 8),
        endpoint,
        keepaliveSec,
      );
    }

    let hasDefaultRouteWildcard = false;
    for (const cidr of cidrs) {
      const check = validateAllowedCidr(cidr);
      if (!check.valid) {
        return invalidWgResult(
          check.error ?? `Invalid AllowedIPs CIDR "${cidr}".`,
          pubKey.slice(0, 8),
          endpoint,
          keepaliveSec,
        );
      }
      if (check.prefixLen === 0) hasDefaultRouteWildcard = true;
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
