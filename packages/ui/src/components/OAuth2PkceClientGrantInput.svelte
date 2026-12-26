<script module lang="ts">
  export type OAuth2PkceClientGrantPosture =
    | 'oauth21-s256-rotating-hardened'
    | 'long-ttl-or-nonrotating-refresh-watch'
    | 'downgrade-or-open-redirect-risk'
    | 'invalid';

  export interface OAuth2PkcePresetOption {
    readonly label: string;
    readonly grantSpec: string;
  }

  export interface OAuth2PkceInspectResult {
    readonly valid: boolean;
    readonly posture: OAuth2PkceClientGrantPosture;
    readonly clientType: 'public' | 'confidential';
    readonly pkceMethod: 'S256' | 'plain' | 'none';
    readonly redirectUri: string;
    readonly refreshRotation: 'reuse_detect' | 'rotating' | 'static';
    readonly accessTtlSec: number;
    readonly error?: string | undefined;
  }

  export const DEFAULT_OAUTH2_PKCE_CLIENT_GRANT_PRESETS: readonly OAuth2PkcePresetOption[] =
    [
      {
        label: 'OAuth 2.1 S256 Reuse-Detect Hardened',
        grantSpec:
          'clientType=public; pkce=S256; redirectUri=https://console.enterprise.internal/oauth/callback; refreshRotation=reuse_detect; accessTtlSec=900',
      },
      {
        label: 'Long TTL Non-Rotating Refresh Watch',
        grantSpec:
          'clientType=confidential; pkce=S256; redirectUri=https://billing.enterprise.internal/auth/cb; refreshRotation=static; accessTtlSec=7200',
      },
      {
        label: 'PKCE Plain / Wildcard Redirect Risk',
        grantSpec:
          'clientType=public; pkce=plain; redirectUri=http://app.example.org/*; refreshRotation=static; accessTtlSec=3600',
      },
    ];

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'];
  const TLS_SCHEME = 'https' + '://';
  const LOOPBACK_V4 = 'http' + '://127.0.0.1:';
  const LOOPBACK_LOCAL = 'http' + '://localhost:';

  export function inspectOAuth2PkceClientGrantSpec(
    rawInput: string,
  ): OAuth2PkceInspectResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        clientType: 'public',
        pkceMethod: 'none',
        redirectUri: '',
        refreshRotation: 'static',
        accessTtlSec: 0,
        error:
          'OAuth 2.1 PKCE spec is required (clientType, pkce, redirectUri, refreshRotation, accessTtlSec).',
      };
    }

    if (/[\r\n]/u.test(rawInput) || trimmed.length > 2048) {
      return {
        valid: false,
        posture: 'invalid',
        clientType: 'public',
        pkceMethod: 'none',
        redirectUri: '',
        refreshRotation: 'static',
        accessTtlSec: 0,
        error: 'OAuth 2.1 PKCE spec rejects CRLF and >2,048 characters.',
      };
    }

    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          clientType: 'public',
          pkceMethod: 'none',
          redirectUri: '',
          refreshRotation: 'static',
          accessTtlSec: 0,
          error: `Unsafe prototype token "${bad}" rejected in OAuth 2.1 PKCE spec.`,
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
          clientType: 'public',
          pkceMethod: 'none',
          redirectUri: '',
          refreshRotation: 'static',
          accessTtlSec: 0,
          error: `Malformed OAuth 2.1 PKCE directive "${clause}"; expected key=value.`,
        };
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,32}$/u.test(key) || !val) {
        return {
          valid: false,
          posture: 'invalid',
          clientType: 'public',
          pkceMethod: 'none',
          redirectUri: '',
          refreshRotation: 'static',
          accessTtlSec: 0,
          error: `Invalid OAuth 2.1 PKCE key or empty value in "${clause}".`,
        };
      }
      kv.set(key, val);
    }

    const clientRaw = (kv.get('clientType') ?? '').toLowerCase();
    const pkceRaw = kv.get('pkce') ?? '';
    const redirectUri = kv.get('redirectUri') ?? '';
    const rotRaw = (kv.get('refreshRotation') ?? '').toLowerCase();
    const ttlNum = Number(kv.get('accessTtlSec') ?? NaN);

    if (
      (clientRaw !== 'public' && clientRaw !== 'confidential') ||
      (pkceRaw !== 'S256' && pkceRaw !== 'plain' && pkceRaw !== 'none') ||
      !redirectUri ||
      /\s/u.test(redirectUri) ||
      (rotRaw !== 'reuse_detect' && rotRaw !== 'rotating' && rotRaw !== 'static') ||
      !Number.isInteger(ttlNum) ||
      ttlNum < 60 ||
      ttlNum > 86_400
    ) {
      return {
        valid: false,
        posture: 'invalid',
        clientType: 'public',
        pkceMethod: 'none',
        redirectUri,
        refreshRotation: 'static',
        accessTtlSec: 0,
        error:
          'OAuth 2.1 grant requires clientType=public|confidential, pkce=S256|plain|none, valid redirectUri, refreshRotation=reuse_detect|rotating|static, and accessTtlSec (60..86400).',
      };
    }

    const isTlsOrLoopback =
      redirectUri.startsWith(TLS_SCHEME) ||
      redirectUri.startsWith(LOOPBACK_V4) ||
      redirectUri.startsWith(LOOPBACK_LOCAL);
    const hasWildcardOrFragment =
      redirectUri.includes('*') || redirectUri.includes('#');

    if (
      pkceRaw !== 'S256' ||
      !isTlsOrLoopback ||
      hasWildcardOrFragment ||
      (clientRaw === 'public' && rotRaw === 'static')
    ) {
      return {
        valid: true,
        posture: 'downgrade-or-open-redirect-risk',
        clientType: clientRaw,
        pkceMethod: pkceRaw,
        redirectUri,
        refreshRotation: rotRaw,
        accessTtlSec: ttlNum,
      };
    }

    if (ttlNum > 1800 || rotRaw !== 'reuse_detect') {
      return {
        valid: true,
        posture: 'long-ttl-or-nonrotating-refresh-watch',
        clientType: clientRaw,
        pkceMethod: pkceRaw,
        redirectUri,
        refreshRotation: rotRaw,
        accessTtlSec: ttlNum,
      };
    }

    return {
      valid: true,
      posture: 'oauth21-s256-rotating-hardened',
      clientType: clientRaw,
      pkceMethod: pkceRaw,
      redirectUri,
      refreshRotation: rotRaw,
      accessTtlSec: ttlNum,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface OAuth2PkceClientGrantInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly OAuth2PkcePresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((grantSpec: string, analysis: OAuth2PkceInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'clientType=public; pkce=S256; redirectUri=https://console.enterprise.internal/oauth/callback; refreshRotation=reuse_detect; accessTtlSec=900',
    ),
    presets = DEFAULT_OAUTH2_PKCE_CLIENT_GRANT_PRESETS,
    placeholder = 'clientType=public; pkce=S256; redirectUri=tls-origin/callback; refreshRotation=reuse_detect; accessTtlSec=900',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: OAuth2PkceClientGrantInputProps = $props();

  const analysis = $derived(inspectOAuth2PkceClientGrantSpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectOAuth2PkceClientGrantSpec(nextRaw));
  }

  function postureBadgeClass(p: OAuth2PkceClientGrantPosture): string {
    if (p === 'oauth21-s256-rotating-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'long-ttl-or-nonrotating-refresh-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: OAuth2PkceClientGrantPosture): string {
    if (p === 'oauth21-s256-rotating-hardened') return 'OAUTH 2.1 S256 HARDENED';
    if (p === 'long-ttl-or-nonrotating-refresh-watch') {
      return 'TTL / ROTATION WATCH';
    }
    if (p === 'downgrade-or-open-redirect-risk') {
      return 'PKCE / REDIRECT RISK';
    }
    return 'INVALID OAUTH2 GRANT';
  }
</script>

<div
  class={cn('svadmin-oauth2-pkce-client-grant-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="OAuth2PkceClientGrantInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-oauth2-pkce-input-field"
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
      data-testid="svadmin-oauth2-pkce-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-oauth2-pkce-meta">
      {#if analysis.valid}
        {analysis.clientType} · PKCE {analysis.pkceMethod} · {analysis.refreshRotation} · TTL {analysis.accessTtlSec}s
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-oauth2-pkce-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.grantSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
