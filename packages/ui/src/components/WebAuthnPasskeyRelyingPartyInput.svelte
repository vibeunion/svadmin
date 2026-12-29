<script module lang="ts">
  import { parse as parseTld } from 'tldts';

  export type WebAuthnPasskeyRpPosture =
    | 'passkey-uv-required-origin-bound-hardened'
    | 'preferred-uv-or-hybrid-discoverable-watch'
    | 'origin-rp-mismatch-or-cleartext-risk'
    | 'invalid';

  export interface WebAuthnPasskeyRpPresetOption {
    readonly label: string;
    readonly rpSpec: string;
  }

  export interface WebAuthnPasskeyRpInspectResult {
    readonly valid: boolean;
    readonly posture: WebAuthnPasskeyRpPosture;
    readonly rpId: string;
    readonly origin: string;
    readonly userVerification: 'required' | 'preferred' | 'discouraged';
    readonly residentKey: 'required' | 'preferred' | 'discouraged';
    readonly attestation: 'none' | 'indirect' | 'direct' | 'enterprise';
    readonly error?: string | undefined;
  }

  export const DEFAULT_WEBAUTHN_PASSKEY_RP_PRESETS: readonly WebAuthnPasskeyRpPresetOption[] =
    [
      {
        label: 'Passkey UV-Required Origin-Bound Hardened',
        rpSpec:
          'rpId=enterprise.internal; origin=https://id.enterprise.internal; userVerification=required; residentKey=required; attestation=direct',
      },
      {
        label: 'Preferred UV / Indirect Attestation Watch',
        rpSpec:
          'rpId=enterprise.internal; origin=https://portal.enterprise.internal; userVerification=preferred; residentKey=preferred; attestation=none',
      },
      {
        label: 'Origin-RP Mismatch / Cleartext Phishing Risk',
        rpSpec:
          'rpId=corp-auth.internal; origin=http://evil-login.example.org; userVerification=discouraged; residentKey=discouraged; attestation=none',
      },
    ];

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'];

  function parseWebOrigin(originRaw: string): {
    protocol: string;
    hostname: string;
    hasCredentials: boolean;
  } | null {
    try {
      const parsed = new URL(originRaw);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        return null;
      }
      const rawHost = parsed.hostname.toLowerCase();
      if (!rawHost) return null;
      // 保留完整 IPv6 主机字面量（如 `[::1]:8443` -> `::1`），消除旧冒号切分导致的 `[` 截断缺陷
      const hostname =
        rawHost.startsWith('[') && rawHost.endsWith(']') ? rawHost.slice(1, -1) : rawHost;
      return {
        protocol: parsed.protocol,
        hostname,
        hasCredentials: Boolean(parsed.username || parsed.password),
      };
    } catch {
      return null;
    }
  }

  function isValidRegistrableRpId(rpId: string): boolean {
    if (!rpId || !/^[a-z0-9](?:[a-z0-9.-]{0,251}[a-z0-9])?$/u.test(rpId) || rpId.includes('..')) {
      return false;
    }
    if (rpId === 'localhost') return true;
    const tldInfo = parseTld(rpId, { allowPrivateDomains: true });
    if (tldInfo.isIp) return false;
    // W3C WebAuthn 规定 rpId 必须是可注册域名（eTLD+1 或其子域），严禁直接使用 `co.uk`、`github.io` 等公共后缀
    if (!tldInfo.domain || tldInfo.publicSuffix === rpId) {
      return false;
    }
    return true;
  }

  export function inspectWebAuthnPasskeyRelyingPartySpec(
    rawInput: string,
  ): WebAuthnPasskeyRpInspectResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        rpId: '',
        origin: '',
        userVerification: 'preferred',
        residentKey: 'preferred',
        attestation: 'none',
        error:
          'WebAuthn Relying Party spec is required (rpId, origin, userVerification, residentKey, attestation).',
      };
    }

    if (/[\r\n]/u.test(rawInput) || trimmed.length > 2048) {
      return {
        valid: false,
        posture: 'invalid',
        rpId: '',
        origin: '',
        userVerification: 'preferred',
        residentKey: 'preferred',
        attestation: 'none',
        error: 'WebAuthn Relying Party spec rejects CRLF and >2,048 characters.',
      };
    }

    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          rpId: '',
          origin: '',
          userVerification: 'preferred',
          residentKey: 'preferred',
          attestation: 'none',
          error: `Unsafe prototype token "${bad}" rejected in WebAuthn Relying Party spec.`,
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
          rpId: '',
          origin: '',
          userVerification: 'preferred',
          residentKey: 'preferred',
          attestation: 'none',
          error: `Malformed WebAuthn directive "${clause}"; expected key=value.`,
        };
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,32}$/u.test(key) || !val) {
        return {
          valid: false,
          posture: 'invalid',
          rpId: '',
          origin: '',
          userVerification: 'preferred',
          residentKey: 'preferred',
          attestation: 'none',
          error: `Invalid WebAuthn directive key or empty value in "${clause}".`,
        };
      }
      kv.set(key, val);
    }

    const rpId = (kv.get('rpId') ?? '').toLowerCase();
    const origin = kv.get('origin') ?? '';
    const uv = (kv.get('userVerification') ?? '').toLowerCase();
    const rk = (kv.get('residentKey') ?? '').toLowerCase();
    const att = (kv.get('attestation') ?? '').toLowerCase();

    const parsedOrigin = !origin || /\s/u.test(origin) ? null : parseWebOrigin(origin);

    if (
      !isValidRegistrableRpId(rpId) ||
      !parsedOrigin ||
      parsedOrigin.hasCredentials ||
      (uv !== 'required' && uv !== 'preferred' && uv !== 'discouraged') ||
      (rk !== 'required' && rk !== 'preferred' && rk !== 'discouraged') ||
      (att !== 'none' && att !== 'indirect' && att !== 'direct' && att !== 'enterprise')
    ) {
      return {
        valid: false,
        posture: 'invalid',
        rpId,
        origin,
        userVerification: 'preferred',
        residentKey: 'preferred',
        attestation: 'none',
        error:
          'WebAuthn requires registrable eTLD+1 rpId (not a bare public suffix like co.uk/github.io or IP), valid http(s) origin URL, userVerification, residentKey, and attestation.',
      };
    }

    const originHost = parsedOrigin.hostname;
    const isLoopbackOrigin =
      originHost === 'localhost' || originHost === '127.0.0.1' || originHost === '::1';
    const isSecureOrigin =
      parsedOrigin.protocol === 'https:' ||
      (rpId === 'localhost' && isLoopbackOrigin && parsedOrigin.protocol === 'http:');
    const rpMatchesOrigin =
      originHost === rpId ||
      originHost.endsWith(`.${rpId}`) ||
      (rpId === 'localhost' && originHost === '::1' && parsedOrigin.protocol === 'https:');

    if (
      !isSecureOrigin ||
      !rpMatchesOrigin ||
      uv === 'discouraged' ||
      origin.includes('*')
    ) {
      return {
        valid: true,
        posture: 'origin-rp-mismatch-or-cleartext-risk',
        rpId,
        origin,
        userVerification: uv,
        residentKey: rk,
        attestation: att,
      };
    }

    if (uv !== 'required' || rk !== 'required') {
      return {
        valid: true,
        posture: 'preferred-uv-or-hybrid-discoverable-watch',
        rpId,
        origin,
        userVerification: uv,
        residentKey: rk,
        attestation: att,
      };
    }

    return {
      valid: true,
      posture: 'passkey-uv-required-origin-bound-hardened',
      rpId,
      origin,
      userVerification: uv,
      residentKey: rk,
      attestation: att,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface WebAuthnPasskeyRelyingPartyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly WebAuthnPasskeyRpPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((rpSpec: string, analysis: WebAuthnPasskeyRpInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'rpId=enterprise.internal; origin=https://id.enterprise.internal; userVerification=required; residentKey=required; attestation=direct',
    ),
    presets = DEFAULT_WEBAUTHN_PASSKEY_RP_PRESETS,
    placeholder = 'rpId=enterprise.internal; origin=tls-origin; userVerification=required; residentKey=required; attestation=direct',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: WebAuthnPasskeyRelyingPartyInputProps = $props();

  const analysis = $derived(inspectWebAuthnPasskeyRelyingPartySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectWebAuthnPasskeyRelyingPartySpec(nextRaw));
  }

  function postureBadgeClass(p: WebAuthnPasskeyRpPosture): string {
    if (p === 'passkey-uv-required-origin-bound-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'preferred-uv-or-hybrid-discoverable-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: WebAuthnPasskeyRpPosture): string {
    if (p === 'passkey-uv-required-origin-bound-hardened') {
      return 'PASSKEY UV HARDENED';
    }
    if (p === 'preferred-uv-or-hybrid-discoverable-watch') {
      return 'UV / DISCOVERABLE WATCH';
    }
    if (p === 'origin-rp-mismatch-or-cleartext-risk') {
      return 'RP ORIGIN / UV RISK';
    }
    return 'INVALID WEBAUTHN RP';
  }
</script>

<div
  class={cn('svadmin-webauthn-passkey-rp-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="WebAuthnPasskeyRelyingPartyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-webauthn-rp-input-field"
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
      data-testid="svadmin-webauthn-rp-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-webauthn-rp-meta">
      {#if analysis.valid}
        rpId {analysis.rpId} · UV {analysis.userVerification} · RK {analysis.residentKey} · att {analysis.attestation}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-webauthn-rp-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.rpSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
