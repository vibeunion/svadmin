<script module lang="ts">
  export type RedisRespUriPosture =
    | 'tls-acl-authenticated'
    | 'tls-default-user-or-high-db-watch'
    | 'cleartext-or-inline-secret-risk'
    | 'invalid';

  export interface RedisRespUriPresetOption {
    readonly label: string;
    readonly uri: string;
  }

  export interface RedisRespUriInspectResult {
    readonly valid: boolean;
    readonly posture: RedisRespUriPosture;
    readonly scheme?: 'redis' | 'rediss' | 'valkey' | 'valkeys' | undefined;
    readonly tlsEnabled: boolean;
    readonly aclUsername?: string | undefined;
    readonly hasInlinePassword: boolean;
    readonly host?: string | undefined;
    readonly port: number;
    readonly dbIndex: number;
    readonly respVersion: string;
    readonly error?: string | undefined;
  }

  export const DEFAULT_REDIS_RESP_URI_PRESETS: readonly RedisRespUriPresetOption[] =
    [
      {
        label: 'TLS ACL Vault-Ref RESP3',
        uri: 'rediss://svc_ledger@cache-eu1.corp.internal:6379/0?protocol=3',
      },
      {
        label: 'TLS Default User High-DB Watch',
        uri: 'valkeys://cache-shared.corp.internal:6380/11?protocol=3',
      },
      {
        label: 'Cleartext Inline Password Risk',
        uri: 'redis://default:PlainSecret99@10.24.0.18:6379/0',
      },
    ];

  const HOST_RE = /^[A-Za-z0-9](?:[A-Za-z0-9.-]{0,251}[A-Za-z0-9])?$/u;
  const FORBIDDEN_ACL_USERS = new Set(['__proto__', 'constructor', 'prototype']);

  export function inspectRedisRespUriSpec(
    rawInput: string,
  ): RedisRespUriInspectResult {
    const trimmed = rawInput.trim();
    if (!trimmed || /\s/u.test(trimmed)) {
      return {
        valid: false,
        posture: 'invalid',
        tlsEnabled: false,
        hasInlinePassword: false,
        port: 6379,
        dbIndex: 0,
        respVersion: '2',
        error:
          'Redis/Valkey URI is required without whitespace (e.g. rediss://svc_app@host:6379/0?protocol=3).',
      };
    }

    const match =
      /^(redis|rediss|valkey|valkeys):\/\/(?:([^/@:?#]*)(?::([^/@?#]*))?@)?([^/:?#]+)(?::([0-9]+))?(?:\/([0-9]+))?(?:\?([^#]+))?$/u.exec(
        trimmed,
      );
    if (!match || !match[1] || !match[4]) {
      return {
        valid: false,
        posture: 'invalid',
        tlsEnabled: false,
        hasInlinePassword: false,
        port: 6379,
        dbIndex: 0,
        respVersion: '2',
        error:
          'Expected URI syntax rediss://[aclUser[:secretRef]@]host[:port][/0..15][?protocol=3].',
      };
    }

    const scheme = match[1] as 'redis' | 'rediss' | 'valkey' | 'valkeys';
    const tlsEnabled = scheme === 'rediss' || scheme === 'valkeys';
    const rawUser = match[2] ?? '';
    const rawPass = match[3];
    const host = match[4];
    const port = match[5] !== undefined ? Number(match[5]) : 6379;
    const dbIndex = match[6] !== undefined ? Number(match[6]) : 0;
    const queryRaw = match[7] ?? '';

    if (!HOST_RE.test(host) || host.includes('..')) {
      return {
        valid: false,
        posture: 'invalid',
        scheme,
        tlsEnabled,
        hasInlinePassword: false,
        port,
        dbIndex,
        respVersion: '2',
        error: `Invalid Redis/Valkey host "${host}".`,
      };
    }

    if (!Number.isInteger(port) || port < 1 || port > 65535) {
      return {
        valid: false,
        posture: 'invalid',
        scheme,
        tlsEnabled,
        hasInlinePassword: false,
        host,
        port,
        dbIndex,
        respVersion: '2',
        error: `Port "${String(match[5])}" must be between 1 and 65535.`,
      };
    }

    if (!Number.isInteger(dbIndex) || dbIndex < 0 || dbIndex > 15) {
      return {
        valid: false,
        posture: 'invalid',
        scheme,
        tlsEnabled,
        hasInlinePassword: false,
        host,
        port,
        dbIndex,
        respVersion: '2',
        error: `Logical Redis DB index "${String(match[6])}" must be between 0 and 15.`,
      };
    }

    if (rawUser && FORBIDDEN_ACL_USERS.has(rawUser)) {
      return {
        valid: false,
        posture: 'invalid',
        scheme,
        tlsEnabled,
        hasInlinePassword: false,
        host,
        port,
        dbIndex,
        respVersion: '2',
        error: `Unsafe ACL username "${rawUser}" rejected.`,
      };
    }

    const params = new URLSearchParams(queryRaw);
    const respVersion = params.get('protocol') ?? '2';
    if (respVersion !== '2' && respVersion !== '3') {
      return {
        valid: false,
        posture: 'invalid',
        scheme,
        tlsEnabled,
        hasInlinePassword: false,
        host,
        port,
        dbIndex,
        respVersion,
        error: `Unsupported RESP protocol="${respVersion}" (expected 2 or 3).`,
      };
    }

    const hasInlinePassword = rawPass !== undefined && rawPass.length > 0;
    const aclUsername = rawUser || undefined;

    let posture: RedisRespUriPosture = 'tls-acl-authenticated';
    if (!tlsEnabled || hasInlinePassword) {
      posture = 'cleartext-or-inline-secret-risk';
    } else if (!aclUsername || aclUsername === 'default' || dbIndex > 0) {
      posture = 'tls-default-user-or-high-db-watch';
    }

    return {
      valid: true,
      posture,
      scheme,
      tlsEnabled,
      aclUsername,
      hasInlinePassword,
      host,
      port,
      dbIndex,
      respVersion,
    };
  }
</script>

<script lang="ts">
  import Database from '@lucide/svelte/icons/database';
  import { cn } from '../utils.js';

  export interface RedisRespUriInputProps {
    value?: string | undefined;
    presets?: readonly RedisRespUriPresetOption[] | undefined;
    placeholder?: string | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    required?: boolean | undefined;
    id?: string | undefined;
    name?: string | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((uri: string, analysis: RedisRespUriInspectResult) => void)
      | undefined;
  }

  let {
    value = $bindable(
      'rediss://svc_ledger@cache-eu1.corp.internal:6379/0?protocol=3',
    ),
    presets = DEFAULT_REDIS_RESP_URI_PRESETS,
    placeholder = 'rediss://svc_user@host:6379/0?protocol=3',
    disabled = false,
    readonly = false,
    required = false,
    id,
    name,
    ariaLabel = 'Redis or Valkey RESP connection URI input',
    class: className = '',
    onchange,
  }: RedisRespUriInputProps = $props();

  const analysis = $derived(inspectRedisRespUriSpec(value));

  function commitRedisUri(nextRaw: string): void {
    if (disabled || readonly) return;
    value = nextRaw;
    onchange?.(nextRaw, inspectRedisRespUriSpec(nextRaw));
  }
</script>

<div
  class={cn('flex w-full min-w-0 flex-col gap-2', className)}
  data-svadmin-component="RedisRespUriInput"
  data-valid={analysis.valid ? 'true' : 'false'}
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <div class="relative flex min-w-56 flex-1 items-center">
      <Database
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
        data-testid="svadmin-redis-uri-input-field"
        class={cn(
          'svadmin-input h-8 w-full rounded-[2px] ps-8 pe-3 font-mono text-xs text-foreground',
          !analysis.valid && 'border-destructive',
        )}
        oninput={(e) =>
          commitRedisUri((e.currentTarget as HTMLInputElement).value)}
      />
    </div>

    <span
      data-testid="svadmin-redis-uri-posture-badge"
      class={cn(
        'inline-flex h-6 items-center rounded-[2px] px-2 font-mono text-[10px] font-semibold uppercase',
        analysis.posture === 'tls-acl-authenticated' &&
          'bg-success/15 text-success',
        analysis.posture === 'tls-default-user-or-high-db-watch' &&
          'bg-warning/15 text-warning',
        (analysis.posture === 'cleartext-or-inline-secret-risk' ||
          analysis.posture === 'invalid') &&
          'bg-destructive/15 text-destructive',
      )}
    >
      {analysis.posture === 'tls-acl-authenticated'
        ? 'TLS + ACL RESP'
        : analysis.posture === 'tls-default-user-or-high-db-watch'
          ? 'DEFAULT ACL / DB WATCH'
          : analysis.posture === 'cleartext-or-inline-secret-risk'
            ? 'CLEARTEXT / INLINE SECRET'
            : 'INVALID REDIS URI'}
    </span>
  </div>

  {#if presets.length > 0 && !readonly}
    <div class="flex flex-wrap items-center gap-1.5">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          {disabled}
          data-testid="svadmin-redis-uri-preset-{preset.label}"
          class={cn(
            'inline-flex h-6 cursor-pointer items-center rounded-[2px] border px-2 font-mono text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-50',
            value.trim() === preset.uri
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
          )}
          onclick={() => commitRedisUri(preset.uri)}
        >
          {preset.label}
        </button>
      {/each}
    </div>
  {/if}

  <p
    data-testid="svadmin-redis-uri-summary"
    class={cn(
      'm-0 font-mono text-xs',
      analysis.valid ? 'text-muted-foreground' : 'text-destructive',
    )}
  >
    {#if analysis.valid}
      scheme={analysis.scheme} · acl={analysis.aclUsername ?? 'default'} · db={analysis.dbIndex} · resp=v{analysis.respVersion} · inlineSecret={analysis.hasInlinePassword ? 'yes' : 'no'}
    {:else}
      {analysis.error}
    {/if}
  </p>
</div>
