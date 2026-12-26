<script module lang="ts">
  export type NginxUpstreamKeepalivePosture =
    | 'http11-pooled-passive-health-hardened'
    | 'low-pool-or-short-reuse-watch'
    | 'http10-or-zero-keepalive-port-exhaustion-risk'
    | 'invalid';

  export interface NginxUpstreamKeepalivePresetOption {
    readonly label: string;
    readonly config: string;
  }

  export interface NginxUpstreamKeepaliveInspectResult {
    readonly valid: boolean;
    readonly posture: NginxUpstreamKeepalivePosture;
    readonly upstreamName: string;
    readonly keepaliveConns: number;
    readonly keepaliveRequests: number;
    readonly maxFails: number;
    readonly proxyHttpVersion: string;
    readonly error?: string | undefined;
  }

  export const DEFAULT_NGINX_UPSTREAM_KEEPALIVE_PRESETS: readonly NginxUpstreamKeepalivePresetOption[] =
    [
      {
        label: 'HTTP/1.1 Pooled Upstream Hardened',
        config:
          'upstream=ledger_api_backend; keepalive=64; keepalive_requests=1000; keepalive_timeout=60s; max_fails=3; proxy_http_version=1.1',
      },
      {
        label: 'Undersized Keepalive Pool Watch',
        config:
          'upstream=search_rerank_backend; keepalive=4; keepalive_requests=80; keepalive_timeout=15s; max_fails=2; proxy_http_version=1.1',
      },
      {
        label: 'HTTP/1.0 Ephemeral Port Exhaustion Risk',
        config:
          'upstream=legacy_settlement_backend; keepalive=0; keepalive_requests=100; keepalive_timeout=5s; max_fails=0; proxy_http_version=1.0',
      },
    ];

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'];

  export function inspectNginxUpstreamKeepaliveSpec(
    rawInput: string,
  ): NginxUpstreamKeepaliveInspectResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        upstreamName: '',
        keepaliveConns: 0,
        keepaliveRequests: 0,
        maxFails: 0,
        proxyHttpVersion: '',
        error:
          'NGINX upstream keepalive parameters are required (upstream, keepalive, keepalive_requests, max_fails, proxy_http_version).',
      };
    }

    if (trimmed.length > 2048) {
      return {
        valid: false,
        posture: 'invalid',
        upstreamName: '',
        keepaliveConns: 0,
        keepaliveRequests: 0,
        maxFails: 0,
        proxyHttpVersion: '',
        error: 'NGINX upstream configuration exceeds 2,048 characters.',
      };
    }

    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          upstreamName: '',
          keepaliveConns: 0,
          keepaliveRequests: 0,
          maxFails: 0,
          proxyHttpVersion: '',
          error: `Unsafe prototype token "${bad}" rejected in NGINX upstream spec.`,
        };
      }
    }

    const kv = new Map<string, string>();
    for (const clause of trimmed
      .split(/[;\n]+/u)
      .map((s) => s.trim())
      .filter((s) => s.length > 0 && !s.startsWith('#'))) {
      const eq = clause.indexOf('=');
      if (eq <= 0) {
        return {
          valid: false,
          posture: 'invalid',
          upstreamName: '',
          keepaliveConns: 0,
          keepaliveRequests: 0,
          maxFails: 0,
          proxyHttpVersion: '',
          error: `Malformed NGINX parameter "${clause}"; expected key=value.`,
        };
      }
      const key = clause.slice(0, eq).trim().toLowerCase();
      const val = clause.slice(eq + 1).trim();
      if (!/^[a-z][a-z0-9_]{1,48}$/u.test(key) || !val) {
        return {
          valid: false,
          posture: 'invalid',
          upstreamName: '',
          keepaliveConns: 0,
          keepaliveRequests: 0,
          maxFails: 0,
          proxyHttpVersion: '',
          error: `Invalid NGINX directive key or empty value in "${clause}".`,
        };
      }
      kv.set(key, val);
    }

    const upstreamName = kv.get('upstream') ?? '';
    const keepaliveConns = Number(kv.get('keepalive'));
    const keepaliveRequests = Number(kv.get('keepalive_requests') ?? '100');
    const maxFails = Number(kv.get('max_fails') ?? '1');
    const proxyHttpVersion = kv.get('proxy_http_version') ?? '1.0';

    if (
      !/^[a-zA-Z0-9_.-]{2,96}$/u.test(upstreamName) ||
      !Number.isInteger(keepaliveConns) ||
      keepaliveConns < 0 ||
      !Number.isInteger(keepaliveRequests) ||
      keepaliveRequests < 1 ||
      !Number.isInteger(maxFails) ||
      maxFails < 0 ||
      (proxyHttpVersion !== '1.1' && proxyHttpVersion !== '1.0')
    ) {
      return {
        valid: false,
        posture: 'invalid',
        upstreamName,
        keepaliveConns: 0,
        keepaliveRequests: 0,
        maxFails: 0,
        proxyHttpVersion,
        error:
          'Valid upstream name, integer keepalive (>=0), keepalive_requests (>=1), max_fails (>=0), and proxy_http_version (1.1|1.0) are required.',
      };
    }

    if (
      proxyHttpVersion !== '1.1' ||
      keepaliveConns === 0 ||
      maxFails === 0
    ) {
      return {
        valid: true,
        posture: 'http10-or-zero-keepalive-port-exhaustion-risk',
        upstreamName,
        keepaliveConns,
        keepaliveRequests,
        maxFails,
        proxyHttpVersion,
      };
    }

    if (keepaliveConns < 16 || keepaliveRequests < 200) {
      return {
        valid: true,
        posture: 'low-pool-or-short-reuse-watch',
        upstreamName,
        keepaliveConns,
        keepaliveRequests,
        maxFails,
        proxyHttpVersion,
      };
    }

    return {
      valid: true,
      posture: 'http11-pooled-passive-health-hardened',
      upstreamName,
      keepaliveConns,
      keepaliveRequests,
      maxFails,
      proxyHttpVersion,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface NginxUpstreamKeepaliveInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly NginxUpstreamKeepalivePresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((
          config: string,
          analysis: NginxUpstreamKeepaliveInspectResult,
        ) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'upstream=ledger_api_backend; keepalive=64; keepalive_requests=1000; keepalive_timeout=60s; max_fails=3; proxy_http_version=1.1',
    ),
    presets = DEFAULT_NGINX_UPSTREAM_KEEPALIVE_PRESETS,
    placeholder = 'upstream=api_backend; keepalive=64; keepalive_requests=1000; max_fails=3; proxy_http_version=1.1',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: NginxUpstreamKeepaliveInputProps = $props();

  const analysis = $derived(inspectNginxUpstreamKeepaliveSpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectNginxUpstreamKeepaliveSpec(nextRaw));
  }

  function postureBadgeClass(p: NginxUpstreamKeepalivePosture): string {
    if (p === 'http11-pooled-passive-health-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'low-pool-or-short-reuse-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: NginxUpstreamKeepalivePosture): string {
    if (p === 'http11-pooled-passive-health-hardened') {
      return 'NGINX HTTP/1.1 POOLED';
    }
    if (p === 'low-pool-or-short-reuse-watch') return 'LOW KEEPALIVE WATCH';
    if (p === 'http10-or-zero-keepalive-port-exhaustion-risk') {
      return 'PORT EXHAUSTION RISK';
    }
    return 'INVALID NGINX UPSTREAM';
  }
</script>

<div
  class={cn('svadmin-nginx-upstream-keepalive-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="NginxUpstreamKeepaliveInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-nginx-input-field"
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
      data-testid="svadmin-nginx-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-nginx-meta">
      {#if analysis.valid}
        {analysis.upstreamName} · pool {analysis.keepaliveConns} · reqs {analysis.keepaliveRequests} · fails {analysis.maxFails} · http/{analysis.proxyHttpVersion}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-nginx-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.config)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
