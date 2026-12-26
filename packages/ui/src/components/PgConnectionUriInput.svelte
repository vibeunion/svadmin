<script module lang="ts">
  export type PgConnectionPosture =
    | 'tls-verified-secretless'
    | 'tls-encrypted-watch'
    | 'plaintext-or-inline-secret-risk'
    | 'invalid';

  export interface PgConnectionUriPresetOption {
    readonly label: string;
    readonly uri: string;
  }

  export interface PgConnectionUriInspectionResult {
    readonly valid: boolean;
    readonly posture: PgConnectionPosture;
    readonly maskedUri?: string | undefined;
    readonly hosts: readonly string[];
    readonly database?: string | undefined;
    readonly username?: string | undefined;
    readonly sslMode: string;
    readonly hasInlinePassword: boolean;
    readonly pooledHint: boolean;
    readonly error?: string | undefined;
  }

  export const DEFAULT_PG_CONNECTION_URI_PRESETS: readonly PgConnectionUriPresetOption[] =
    [
      {
        label: 'mTLS Verify-Full IAM',
        uri: 'postgresql://ledger_ro@pgbouncer-rw.db.internal:6432/ledger_prod?sslmode=verify-full&pgbouncer=true',
      },
      {
        label: 'TLS Require HA Pair',
        uri: 'postgresql://orders_app@pg-01.db.internal:5432,pg-02.db.internal:5432/orders?sslmode=require&target_session_attrs=read-write',
      },
      {
        label: 'Inline Secret Disable-TLS Risk',
        uri: 'postgres://admin:PlaintextPass123@10.0.14.20:5432/legacy_db?sslmode=disable',
      },
    ];

  const VALID_SSL_MODES = new Set([
    'disable',
    'allow',
    'prefer',
    'require',
    'verify-ca',
    'verify-full',
  ]);
  const HOST_PORT_RE =
    /^(?:[a-zA-Z0-9](?:[a-zA-Z0-9.-]{0,251}[a-zA-Z0-9])?|\[[0-9a-fA-F:]+\])(?::([0-9]{2,5}))?$/u;
  const DB_NAME_RE = /^[A-Za-z0-9_.-]{1,63}$/u;

  export function inspectPgConnectionUriSpec(
    rawInput: string,
  ): PgConnectionUriInspectionResult {
    const trimmed = rawInput.trim();
    if (!trimmed || /\s/u.test(trimmed)) {
      return {
        valid: false,
        posture: 'invalid',
        hosts: [],
        sslMode: 'prefer',
        hasInlinePassword: false,
        pooledHint: false,
        error:
          'PostgreSQL connection URI is required without whitespace (postgresql://user@host:5432/dbname?sslmode=verify-full).',
      };
    }

    const scheme = trimmed.startsWith('postgresql://')
      ? 'postgresql://'
      : trimmed.startsWith('postgres://')
        ? 'postgres://'
        : '';
    if (!scheme) {
      return {
        valid: false,
        posture: 'invalid',
        hosts: [],
        sslMode: 'prefer',
        hasInlinePassword: false,
        pooledHint: false,
        error: 'URI must begin with "postgresql://" or "postgres://".',
      };
    }

    const withoutScheme = trimmed.slice(scheme.length);
    const qIdx = withoutScheme.indexOf('?');
    const authorityAndPath =
      qIdx === -1 ? withoutScheme : withoutScheme.slice(0, qIdx);
    const queryRaw = qIdx === -1 ? '' : withoutScheme.slice(qIdx + 1);

    const slashIdx = authorityAndPath.indexOf('/');
    if (slashIdx === -1) {
      return {
        valid: false,
        posture: 'invalid',
        hosts: [],
        sslMode: 'prefer',
        hasInlinePassword: false,
        pooledHint: false,
        error: 'PostgreSQL URI must specify a "/<database>" path.',
      };
    }

    const authority = authorityAndPath.slice(0, slashIdx);
    const database = authorityAndPath.slice(slashIdx + 1);
    if (!database || !DB_NAME_RE.test(database)) {
      return {
        valid: false,
        posture: 'invalid',
        hosts: [],
        sslMode: 'prefer',
        hasInlinePassword: false,
        pooledHint: false,
        error: `Invalid PostgreSQL database identifier "${database}".`,
      };
    }

    const atIdx = authority.lastIndexOf('@');
    const userInfo = atIdx === -1 ? '' : authority.slice(0, atIdx);
    const hostsRaw = atIdx === -1 ? authority : authority.slice(atIdx + 1);

    let username: string | undefined;
    let hasInlinePassword = false;
    if (userInfo) {
      const colonIdx = userInfo.indexOf(':');
      if (colonIdx === -1) {
        username = userInfo;
      } else {
        username = userInfo.slice(0, colonIdx);
        hasInlinePassword = userInfo.slice(colonIdx + 1).length > 0;
      }
      if (!username) {
        return {
          valid: false,
          posture: 'invalid',
          hosts: [],
          sslMode: 'prefer',
          hasInlinePassword,
          pooledHint: false,
          error: 'Username before ":" or "@" in PostgreSQL URI cannot be empty.',
        };
      }
    }

    const hostTokens = hostsRaw.split(',').filter((h) => h.length > 0);
    if (hostTokens.length === 0) {
      return {
        valid: false,
        posture: 'invalid',
        hosts: [],
        sslMode: 'prefer',
        hasInlinePassword,
        pooledHint: false,
        error: 'At least one PostgreSQL host[:port] endpoint is required.',
      };
    }

    let pooledPortHint = false;
    for (const h of hostTokens) {
      const m = HOST_PORT_RE.exec(h);
      if (!m) {
        return {
          valid: false,
          posture: 'invalid',
          hosts: [],
          sslMode: 'prefer',
          hasInlinePassword,
          pooledHint: false,
          error: `Invalid host[:port] endpoint "${h}".`,
        };
      }
      if (m[1] !== undefined) {
        const portNum = Number(m[1]);
        if (portNum < 1 || portNum > 65535) {
          return {
            valid: false,
            posture: 'invalid',
            hosts: [],
            sslMode: 'prefer',
            hasInlinePassword,
            pooledHint: false,
            error: `Port ${portNum} is outside 1..65535.`,
          };
        }
        if (portNum === 6432 || portNum === 6543) pooledPortHint = true;
      }
    }

    let sslMode = 'prefer';
    let pooledParamHint = false;
    if (queryRaw) {
      const params = new URLSearchParams(queryRaw);
      const rawSsl = params.get('sslmode');
      if (rawSsl !== null) {
        if (!VALID_SSL_MODES.has(rawSsl)) {
          return {
            valid: false,
            posture: 'invalid',
            hosts: hostTokens,
            sslMode: rawSsl,
            hasInlinePassword,
            pooledHint: pooledPortHint,
            error: `Unsupported libpq sslmode "${rawSsl}".`,
          };
        }
        sslMode = rawSsl;
      }
      if (params.get('pgbouncer') === 'true') pooledParamHint = true;
    }

    const maskedAuth = username
      ? `${username}${hasInlinePassword ? ':***@' : '@'}`
      : '';
    const maskedUri = `postgresql://${maskedAuth}${hostTokens.join(',')}/${database}${queryRaw ? `?${queryRaw}` : ''}`;

    let posture: PgConnectionPosture = 'plaintext-or-inline-secret-risk';
    if (!hasInlinePassword && (sslMode === 'verify-full' || sslMode === 'verify-ca')) {
      posture = 'tls-verified-secretless';
    } else if (!hasInlinePassword && sslMode === 'require') {
      posture = 'tls-encrypted-watch';
    }

    return {
      valid: true,
      posture,
      maskedUri,
      hosts: hostTokens,
      database,
      username,
      sslMode,
      hasInlinePassword,
      pooledHint: pooledPortHint || pooledParamHint,
    };
  }
</script>

<script lang="ts">
  import Database from '@lucide/svelte/icons/database';
  import { cn } from '../utils.js';

  export interface PgConnectionUriInputProps {
    value?: string | undefined;
    presets?: readonly PgConnectionUriPresetOption[] | undefined;
    placeholder?: string | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    required?: boolean | undefined;
    id?: string | undefined;
    name?: string | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((uri: string, analysis: PgConnectionUriInspectionResult) => void)
      | undefined;
  }

  let {
    value = $bindable(
      'postgresql://ledger_ro@pgbouncer-rw.db.internal:6432/ledger_prod?sslmode=verify-full&pgbouncer=true',
    ),
    presets = DEFAULT_PG_CONNECTION_URI_PRESETS,
    placeholder = 'postgresql://user@host:6432/dbname?sslmode=verify-full',
    disabled = false,
    readonly = false,
    required = false,
    id,
    name,
    ariaLabel = 'PostgreSQL connection URI input',
    class: className = '',
    onchange,
  }: PgConnectionUriInputProps = $props();

  const analysis = $derived(inspectPgConnectionUriSpec(value));

  function commitUri(nextRaw: string): void {
    if (disabled || readonly) return;
    value = nextRaw;
    onchange?.(nextRaw, inspectPgConnectionUriSpec(nextRaw));
  }
</script>

<div
  class={cn('flex w-full min-w-0 flex-col gap-2', className)}
  data-svadmin-component="PgConnectionUriInput"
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
        data-testid="svadmin-pguri-input-field"
        class={cn(
          'svadmin-input h-8 w-full rounded-[2px] ps-8 pe-3 font-mono text-xs text-foreground',
          !analysis.valid && 'border-destructive',
        )}
        oninput={(e) => commitUri((e.currentTarget as HTMLInputElement).value)}
      />
    </div>

    <span
      data-testid="svadmin-pguri-posture-badge"
      class={cn(
        'inline-flex h-6 items-center rounded-[2px] px-2 font-mono text-[10px] font-semibold uppercase',
        analysis.posture === 'tls-verified-secretless' &&
          'bg-success/15 text-success',
        analysis.posture === 'tls-encrypted-watch' &&
          'bg-warning/15 text-warning',
        (analysis.posture === 'plaintext-or-inline-secret-risk' ||
          analysis.posture === 'invalid') &&
          'bg-destructive/15 text-destructive',
      )}
    >
      {analysis.posture === 'tls-verified-secretless'
        ? 'TLS VERIFIED'
        : analysis.posture === 'tls-encrypted-watch'
          ? 'TLS REQUIRE'
          : analysis.posture === 'plaintext-or-inline-secret-risk'
            ? 'SECRET / TLS RISK'
            : 'INVALID PG URI'}
    </span>
  </div>

  {#if presets.length > 0 && !readonly}
    <div class="flex flex-wrap items-center gap-1.5">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          {disabled}
          data-testid="svadmin-pguri-preset-{preset.label}"
          class={cn(
            'inline-flex h-6 cursor-pointer items-center rounded-[2px] border px-2 font-mono text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-50',
            value.trim() === preset.uri
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
          )}
          onclick={() => commitUri(preset.uri)}
        >
          {preset.label}
        </button>
      {/each}
    </div>
  {/if}

  <p
    data-testid="svadmin-pguri-summary"
    class={cn(
      'm-0 font-mono text-xs',
      analysis.valid ? 'text-muted-foreground' : 'text-destructive',
    )}
  >
    {#if analysis.valid}
      hosts={analysis.hosts.length} · db={analysis.database} · ssl={analysis.sslMode} · inlineSecret={analysis.hasInlinePassword ? 'yes' : 'no'} · pooler={analysis.pooledHint ? 'yes' : 'no'}
    {:else}
      {analysis.error}
    {/if}
  </p>
</div>
