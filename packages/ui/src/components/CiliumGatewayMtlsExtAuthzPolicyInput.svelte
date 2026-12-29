<script module lang="ts">
  export type CiliumGatewayMtlsExtAuthzPosture =
    | 'cilium-gateway-spiffe-mtls-failclosed-extauthz-hardened'
    | 'elevated-extauthz-timeout-or-h2-stream-reset-watch'
    | 'failopen-extauthz-or-unsanitized-xfcc-spoof-risk'
    | 'invalid';

  export interface CiliumGatewayPresetOption {
    readonly label: string;
    readonly ciliumGatewaySpec: string;
  }

  export interface CiliumGatewayInspectResult {
    readonly valid: boolean;
    readonly posture: CiliumGatewayMtlsExtAuthzPosture;
    readonly gatewayListenerProfile: string;
    readonly clientTlsMode: 'strict_spiffe_mtls' | 'san_verified_mtls' | 'optional_tls';
    readonly extAuthzTimeoutMs: number;
    readonly maxHttp2RapidResetPerMin: number;
    readonly failureModeAllow: boolean;
    readonly sanitizeXfccHeader: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;
  const ALLOWED_TLS_MODES = new Set(['strict_spiffe_mtls', 'san_verified_mtls', 'optional_tls']);

  export const DEFAULT_CILIUM_GATEWAY_MTLS_EXT_AUTHZ_PRESETS: readonly CiliumGatewayPresetOption[] =
    [
      {
        label: 'Hardened Cilium Gateway (Strict SPIFFE mTLS + Fail-Closed ExtAuthz + XFCC Sanitized)',
        ciliumGatewaySpec:
          'gatewayListenerProfile=cilium-gw-ai-ingress-prod; clientTlsMode=strict_spiffe_mtls; extAuthzTimeoutMs=250; maxHttp2RapidResetPerMin=120; failureModeAllow=false; sanitizeXfccHeader=true',
      },
      {
        label: 'SAN-Verified mTLS or Elevated ExtAuthz Latency Budget Watch',
        ciliumGatewaySpec:
          'gatewayListenerProfile=cilium-gw-partner-stage; clientTlsMode=san_verified_mtls; extAuthzTimeoutMs=750; maxHttp2RapidResetPerMin=350; failureModeAllow=false; sanitizeXfccHeader=true',
      },
      {
        label: 'Fail-Open ExtAuthz Bypass & Unsanitized XFCC Identity Spoof Risk',
        ciliumGatewaySpec:
          'gatewayListenerProfile=cilium-gw-public-unsafe; clientTlsMode=optional_tls; extAuthzTimeoutMs=2500; maxHttp2RapidResetPerMin=1500; failureModeAllow=true; sanitizeXfccHeader=false',
      },
    ];

  export function inspectCiliumGatewayMtlsExtAuthzPolicySpec(
    raw: string | null | undefined,
  ): CiliumGatewayInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      gatewayListenerProfile = '',
    ): CiliumGatewayInspectResult => ({
      valid: false,
      posture: 'invalid',
      gatewayListenerProfile,
      clientTlsMode: 'strict_spiffe_mtls',
      extAuthzTimeoutMs: 250,
      maxHttp2RapidResetPerMin: 120,
      failureModeAllow: false,
      sanitizeXfccHeader: true,
      error,
    });
    if (!trimmed) {
      return invalidBase('Cilium Gateway mTLS & ExtAuthz policy spec cannot be empty.');
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return invalidBase('Cilium Gateway policy spec rejects CRLF and >2,048 characters.');
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidBase(`Unsafe prototype token "${bad}" rejected in Cilium Gateway policy spec.`);
      }
    }

    const kv: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const clause of trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)) {
      const eq = clause.indexOf('=');
      if (eq <= 0) {
        return invalidBase(`Malformed Cilium Gateway directive "${clause}"; expected key=value.`);
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,52}$/u.test(key) || !val) {
        return invalidBase(`Invalid Cilium Gateway directive key or empty value in "${clause}".`);
      }
      kv[key] = val;
    }

    const gatewayListenerProfile = kv['gatewayListenerProfile'] ?? '';
    const tlsModeRaw = kv['clientTlsMode'] ?? '';
    const timeoutMs = Number(kv['extAuthzTimeoutMs'] ?? NaN);
    const resetBudget = Number(kv['maxHttp2RapidResetPerMin'] ?? NaN);
    const failAllowRaw = kv['failureModeAllow'] ?? '';
    const sanitizeXfccRaw = kv['sanitizeXfccHeader'] ?? '';

    if (
      !/^[a-z][a-z0-9_-]{2,62}$/u.test(gatewayListenerProfile) ||
      !ALLOWED_TLS_MODES.has(tlsModeRaw) ||
      !Number.isInteger(timeoutMs) ||
      timeoutMs < 25 ||
      timeoutMs > 5000 ||
      !Number.isInteger(resetBudget) ||
      resetBudget < 10 ||
      resetBudget > 5000 ||
      (failAllowRaw !== 'true' && failAllowRaw !== 'false') ||
      (sanitizeXfccRaw !== 'true' && sanitizeXfccRaw !== 'false')
    ) {
      return invalidBase(
        'Cilium Gateway policy requires valid gatewayListenerProfile, clientTlsMode, extAuthzTimeoutMs [25..5000], maxHttp2RapidResetPerMin [10..5000], and boolean failureModeAllow/sanitizeXfccHeader.',
        gatewayListenerProfile,
      );
    }

    const clientTlsMode = tlsModeRaw as CiliumGatewayInspectResult['clientTlsMode'];
    const failureModeAllow = failAllowRaw === 'true';
    const sanitizeXfccHeader = sanitizeXfccRaw === 'true';

    if (
      failureModeAllow ||
      !sanitizeXfccHeader ||
      clientTlsMode === 'optional_tls' ||
      resetBudget > 600
    ) {
      return {
        valid: true,
        posture: 'failopen-extauthz-or-unsanitized-xfcc-spoof-risk',
        gatewayListenerProfile,
        clientTlsMode,
        extAuthzTimeoutMs: timeoutMs,
        maxHttp2RapidResetPerMin: resetBudget,
        failureModeAllow,
        sanitizeXfccHeader,
      };
    }

    if (clientTlsMode !== 'strict_spiffe_mtls' || timeoutMs > 500 || resetBudget > 250) {
      return {
        valid: true,
        posture: 'elevated-extauthz-timeout-or-h2-stream-reset-watch',
        gatewayListenerProfile,
        clientTlsMode,
        extAuthzTimeoutMs: timeoutMs,
        maxHttp2RapidResetPerMin: resetBudget,
        failureModeAllow,
        sanitizeXfccHeader,
      };
    }

    return {
      valid: true,
      posture: 'cilium-gateway-spiffe-mtls-failclosed-extauthz-hardened',
      gatewayListenerProfile,
      clientTlsMode,
      extAuthzTimeoutMs: timeoutMs,
      maxHttp2RapidResetPerMin: resetBudget,
      failureModeAllow,
      sanitizeXfccHeader,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface CiliumGatewayMtlsExtAuthzPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly CiliumGatewayPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((ciliumGatewaySpec: string, analysis: CiliumGatewayInspectResult) => void)
      | undefined;
  }

  const DEFAULT_CILIUM_GW_SPEC =
    'gatewayListenerProfile=cilium-gw-ai-ingress-prod; clientTlsMode=strict_spiffe_mtls; extAuthzTimeoutMs=250; maxHttp2RapidResetPerMin=120; failureModeAllow=false; sanitizeXfccHeader=true';

  let {
    id,
    name,
    value = $bindable(DEFAULT_CILIUM_GW_SPEC),
    presets = DEFAULT_CILIUM_GATEWAY_MTLS_EXT_AUTHZ_PRESETS,
    placeholder = DEFAULT_CILIUM_GW_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: CiliumGatewayMtlsExtAuthzPolicyInputProps = $props();

  const analysis = $derived(inspectCiliumGatewayMtlsExtAuthzPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectCiliumGatewayMtlsExtAuthzPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: CiliumGatewayMtlsExtAuthzPosture): string {
    if (p === 'cilium-gateway-spiffe-mtls-failclosed-extauthz-hardened') return 'bg-success/15 text-success';
    if (p === 'elevated-extauthz-timeout-or-h2-stream-reset-watch') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: CiliumGatewayMtlsExtAuthzPosture): string {
    if (p === 'cilium-gateway-spiffe-mtls-failclosed-extauthz-hardened') return 'CILIUM GATEWAY HARDENED';
    if (p === 'elevated-extauthz-timeout-or-h2-stream-reset-watch') return 'EXTAUTHZ / H2 RESET WATCH';
    if (p === 'failopen-extauthz-or-unsanitized-xfcc-spoof-risk') return 'FAIL-OPEN / XFCC SPOOF RISK';
    return 'INVALID CILIUM GW SPEC';
  }
</script>

<div
  class={cn('svadmin-cilium-gateway-mtls-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="CiliumGatewayMtlsExtAuthzPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-cilium-gateway-mtls-input-field"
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
      data-testid="svadmin-cilium-gateway-mtls-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  {#if presets.length > 0 && !readonly && !disabled}
    <div class="flex flex-wrap items-center gap-1" role="group" aria-label="Cilium Gateway presets">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] border border-border bg-muted/45 px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          onclick={() => applyNext(preset.ciliumGatewaySpec)}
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
      listener={analysis.gatewayListenerProfile} · tls={analysis.clientTlsMode} · extAuthz={analysis.extAuthzTimeoutMs}ms · h2Reset={analysis.maxHttp2RapidResetPerMin}/min
    </p>
  {/if}
</div>
