<script module lang="ts">
  export type CiliumWireguardStrictModeDnsProxyPosture =
    | 'wireguard-bidirectional-strict-dns-envoy-socket-hardened'
    | 'egress-only-strict-mode-ipsec-or-elevated-dns-delay-watch'
    | 'unencrypted-leak-dns-proxy-10s-stall-or-cve2026-49445-risk'
    | 'invalid';

  export interface CiliumWireguardPolicyPresetOption {
    readonly label: string;
    readonly ciliumWireguardPolicySpec: string;
  }

  export interface CiliumWireguardPolicyInspectResult {
    readonly valid: boolean;
    readonly posture: CiliumWireguardStrictModeDnsProxyPosture;
    readonly dataplaneProfile: string;
    readonly encryptionType: 'wireguard' | 'ipsec' | 'none';
    readonly strictModeEgressEnabled: boolean;
    readonly strictModeIngressEnabled: boolean;
    readonly allowRemoteNodeIdentities: boolean;
    readonly dnsProxyResponseMaxDelayMs: number;
    readonly wildcardToFqdnsWithoutWorldRule: boolean;
    readonly envoyAdminSocket0660Hardened: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;
  const ALLOWED_ENCRYPTION_TYPES = new Set(['wireguard', 'ipsec', 'none']);

  export const DEFAULT_CILIUM_WIREGUARD_STRICT_MODE_DNS_PROXY_PRESETS: readonly CiliumWireguardPolicyPresetOption[] =
    [
      {
        label:
          'Hardened Cilium v1.19.5+/v1.20.6 (WireGuard Bidirectional strictMode + 100ms DNS Delay + CVE-2026-49445 0660 Socket)',
        ciliumWireguardPolicySpec:
          'dataplaneProfile=cilium-wg-prod; encryptionType=wireguard; strictModeEgressEnabled=true; strictModeIngressEnabled=true; allowRemoteNodeIdentities=true; dnsProxyResponseMaxDelayMs=100; wildcardToFqdnsWithoutWorldRule=false; envoyAdminSocket0660Hardened=true',
      },
      {
        label:
          'Egress-Only WireGuard strictMode & 600ms L7 DNS Proxy Response Delay Watch',
        ciliumWireguardPolicySpec:
          'dataplaneProfile=cilium-wg-migration; encryptionType=wireguard; strictModeEgressEnabled=true; strictModeIngressEnabled=false; allowRemoteNodeIdentities=true; dnsProxyResponseMaxDelayMs=600; wildcardToFqdnsWithoutWorldRule=false; envoyAdminSocket0660Hardened=true',
      },
      {
        label:
          'Unencrypted Leak, Wildcard toFQDNs Blackhole, 10s DNS Proxy Stall & CVE-2026-49445 Envoy Socket Risk',
        ciliumWireguardPolicySpec:
          'dataplaneProfile=cilium-legacy-unsafe; encryptionType=wireguard; strictModeEgressEnabled=false; strictModeIngressEnabled=false; allowRemoteNodeIdentities=false; dnsProxyResponseMaxDelayMs=10000; wildcardToFqdnsWithoutWorldRule=true; envoyAdminSocket0660Hardened=false',
      },
    ];

  export function inspectCiliumWireguardStrictModeDnsProxyPolicySpec(
    raw: string | null | undefined,
  ): CiliumWireguardPolicyInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      dataplaneProfile = '',
    ): CiliumWireguardPolicyInspectResult => ({
      valid: false,
      posture: 'invalid',
      dataplaneProfile,
      encryptionType: 'wireguard',
      strictModeEgressEnabled: true,
      strictModeIngressEnabled: true,
      allowRemoteNodeIdentities: true,
      dnsProxyResponseMaxDelayMs: 100,
      wildcardToFqdnsWithoutWorldRule: false,
      envoyAdminSocket0660Hardened: true,
      error,
    });
    if (!trimmed) {
      return invalidBase(
        'Cilium WireGuard strictMode & L7 DNS Proxy policy spec cannot be empty.',
      );
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return invalidBase(
        'Cilium WireGuard policy spec rejects CRLF and >2,048 characters.',
      );
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidBase(
          `Unsafe prototype token "${bad}" rejected in Cilium WireGuard policy spec.`,
        );
      }
    }

    const kv: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const clause of trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)) {
      const eq = clause.indexOf('=');
      if (eq <= 0) {
        return invalidBase(
          `Malformed Cilium WireGuard directive "${clause}"; expected key=value.`,
        );
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,52}$/u.test(key) || !val) {
        return invalidBase(
          `Invalid Cilium WireGuard directive key or empty value in "${clause}".`,
        );
      }
      kv[key] = val;
    }

    const dataplaneProfile = kv['dataplaneProfile'] ?? '';
    const encRaw = kv['encryptionType'] ?? '';
    const egressRaw = kv['strictModeEgressEnabled'] ?? '';
    const ingressRaw = kv['strictModeIngressEnabled'] ?? '';
    const remoteNodeRaw = kv['allowRemoteNodeIdentities'] ?? '';
    const dnsProxyResponseMaxDelayMs = Number(
      kv['dnsProxyResponseMaxDelayMs'] ?? NaN,
    );
    const wildcardRaw = kv['wildcardToFqdnsWithoutWorldRule'] ?? '';
    const envoySockRaw = kv['envoyAdminSocket0660Hardened'] ?? '';

    const booleansOk =
      (egressRaw === 'true' || egressRaw === 'false') &&
      (ingressRaw === 'true' || ingressRaw === 'false') &&
      (remoteNodeRaw === 'true' || remoteNodeRaw === 'false') &&
      (wildcardRaw === 'true' || wildcardRaw === 'false') &&
      (envoySockRaw === 'true' || envoySockRaw === 'false');

    if (
      !/^[a-z][a-z0-9_-]{2,62}$/u.test(dataplaneProfile) ||
      !ALLOWED_ENCRYPTION_TYPES.has(encRaw) ||
      !Number.isInteger(dnsProxyResponseMaxDelayMs) ||
      dnsProxyResponseMaxDelayMs < 10 ||
      dnsProxyResponseMaxDelayMs > 10000 ||
      !booleansOk
    ) {
      return invalidBase(
        'Cilium WireGuard policy requires valid dataplaneProfile, encryptionType (wireguard|ipsec|none), dnsProxyResponseMaxDelayMs [10..10000], and boolean strictMode/DNS/Envoy socket safety flags.',
        dataplaneProfile,
      );
    }

    const encryptionType =
      encRaw as CiliumWireguardPolicyInspectResult['encryptionType'];
    const strictModeEgressEnabled = egressRaw === 'true';
    const strictModeIngressEnabled = ingressRaw === 'true';
    const allowRemoteNodeIdentities = remoteNodeRaw === 'true';
    const wildcardToFqdnsWithoutWorldRule = wildcardRaw === 'true';
    const envoyAdminSocket0660Hardened = envoySockRaw === 'true';

    if (
      encryptionType === 'none' ||
      !strictModeEgressEnabled ||
      !allowRemoteNodeIdentities ||
      dnsProxyResponseMaxDelayMs > 1500 ||
      wildcardToFqdnsWithoutWorldRule ||
      !envoyAdminSocket0660Hardened
    ) {
      return {
        valid: true,
        posture: 'unencrypted-leak-dns-proxy-10s-stall-or-cve2026-49445-risk',
        dataplaneProfile,
        encryptionType,
        strictModeEgressEnabled,
        strictModeIngressEnabled,
        allowRemoteNodeIdentities,
        dnsProxyResponseMaxDelayMs,
        wildcardToFqdnsWithoutWorldRule,
        envoyAdminSocket0660Hardened,
      };
    }

    if (
      encryptionType === 'ipsec' ||
      !strictModeIngressEnabled ||
      dnsProxyResponseMaxDelayMs > 250
    ) {
      return {
        valid: true,
        posture: 'egress-only-strict-mode-ipsec-or-elevated-dns-delay-watch',
        dataplaneProfile,
        encryptionType,
        strictModeEgressEnabled,
        strictModeIngressEnabled,
        allowRemoteNodeIdentities,
        dnsProxyResponseMaxDelayMs,
        wildcardToFqdnsWithoutWorldRule,
        envoyAdminSocket0660Hardened,
      };
    }

    return {
      valid: true,
      posture: 'wireguard-bidirectional-strict-dns-envoy-socket-hardened',
      dataplaneProfile,
      encryptionType,
      strictModeEgressEnabled,
      strictModeIngressEnabled,
      allowRemoteNodeIdentities,
      dnsProxyResponseMaxDelayMs,
      wildcardToFqdnsWithoutWorldRule,
      envoyAdminSocket0660Hardened,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface CiliumWireguardStrictModeDnsProxyPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly CiliumWireguardPolicyPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((
          ciliumWireguardPolicySpec: string,
          analysis: CiliumWireguardPolicyInspectResult,
        ) => void)
      | undefined;
  }

  const DEFAULT_CILIUM_WG_SPEC =
    'dataplaneProfile=cilium-wg-prod; encryptionType=wireguard; strictModeEgressEnabled=true; strictModeIngressEnabled=true; allowRemoteNodeIdentities=true; dnsProxyResponseMaxDelayMs=100; wildcardToFqdnsWithoutWorldRule=false; envoyAdminSocket0660Hardened=true';

  let {
    id,
    name,
    value = $bindable(DEFAULT_CILIUM_WG_SPEC),
    presets = DEFAULT_CILIUM_WIREGUARD_STRICT_MODE_DNS_PROXY_PRESETS,
    placeholder = DEFAULT_CILIUM_WG_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: CiliumWireguardStrictModeDnsProxyPolicyInputProps = $props();

  const analysis = $derived(
    inspectCiliumWireguardStrictModeDnsProxyPolicySpec(value),
  );
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(
      nextRaw,
      inspectCiliumWireguardStrictModeDnsProxyPolicySpec(nextRaw),
    );
  }

  function postureBadgeClass(
    p: CiliumWireguardStrictModeDnsProxyPosture,
  ): string {
    if (p === 'wireguard-bidirectional-strict-dns-envoy-socket-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'egress-only-strict-mode-ipsec-or-elevated-dns-delay-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(
    p: CiliumWireguardStrictModeDnsProxyPosture,
  ): string {
    if (p === 'wireguard-bidirectional-strict-dns-envoy-socket-hardened') {
      return 'WIREGUARD STRICT HARDENED';
    }
    if (p === 'egress-only-strict-mode-ipsec-or-elevated-dns-delay-watch') {
      return 'STRICT / DNS DELAY WATCH';
    }
    if (p === 'unencrypted-leak-dns-proxy-10s-stall-or-cve2026-49445-risk') {
      return 'LEAK / DNS / SOCKET RISK';
    }
    return 'INVALID CILIUM WG SPEC';
  }
</script>

<div
  class={cn('svadmin-cilium-wireguard-policy-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="CiliumWireguardStrictModeDnsProxyPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-cilium-wireguard-policy-input-field"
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
      data-testid="svadmin-cilium-wireguard-policy-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  {#if presets.length > 0 && !readonly && !disabled}
    <div class="flex flex-wrap items-center gap-1" role="group" aria-label="Cilium WireGuard policy presets">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] border border-border bg-muted/45 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onclick={() => applyNext(preset.ciliumWireguardPolicySpec)}
        >
          {preset.label}
        </button>
      {/each}
    </div>
  {/if}

  {#if !analysis.valid && analysis.error}
    <p class="m-0 text-xs text-destructive" role="alert">{analysis.error}</p>
  {:else if analysis.valid}
    <p class="m-0 font-mono text-[11px] text-muted-foreground">
      profile={analysis.dataplaneProfile} · enc={analysis.encryptionType} · strict={analysis.strictModeEgressEnabled}/{analysis.strictModeIngressEnabled} · dnsMaxDelay={analysis.dnsProxyResponseMaxDelayMs}ms
    </p>
  {/if}
</div>
