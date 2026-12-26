<script module lang="ts">
  export type PgBouncerPoolConfigPosture =
    | 'transaction-pool-prepared-stmt-hardened'
    | 'session-mode-or-missing-prepared-cache-watch'
    | 'statement-mode-or-backend-exhaustion-risk'
    | 'invalid';

  export interface PgBouncerPoolConfigPresetOption {
    readonly label: string;
    readonly config: string;
  }

  export interface PgBouncerPoolConfigInspectResult {
    readonly valid: boolean;
    readonly posture: PgBouncerPoolConfigPosture;
    readonly poolMode: 'transaction' | 'session' | 'statement' | '';
    readonly maxClientConn: number;
    readonly defaultPoolSize: number;
    readonly maxPreparedStatements: number;
    readonly multiplexRatio: number;
    readonly error?: string | undefined;
  }

  export const DEFAULT_PGBOUNCER_POOL_CONFIG_PRESETS: readonly PgBouncerPoolConfigPresetOption[] =
    [
      {
        label: 'Transaction Mode + Prepared Cache Hardened',
        config:
          'pool_mode=transaction; max_client_conn=2000; default_pool_size=40; max_prepared_statements=200; server_tls_sslmode=verify-full',
      },
      {
        label: 'Session Mode / Zero Prepared Cache Watch',
        config:
          'pool_mode=session; max_client_conn=800; default_pool_size=40; max_prepared_statements=0; server_tls_sslmode=require',
      },
      {
        label: 'Statement Mode + Backend Exhaustion Risk',
        config:
          'pool_mode=statement; max_client_conn=5000; default_pool_size=450; max_prepared_statements=0; server_tls_sslmode=disable',
      },
    ];

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'];

  export function inspectPgBouncerPoolConfigSpec(
    rawInput: string,
  ): PgBouncerPoolConfigInspectResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        poolMode: '',
        maxClientConn: 0,
        defaultPoolSize: 0,
        maxPreparedStatements: 0,
        multiplexRatio: 0,
        error:
          'PgBouncer pool configuration is required (pool_mode, max_client_conn, default_pool_size).',
      };
    }

    if (trimmed.length > 2048) {
      return {
        valid: false,
        posture: 'invalid',
        poolMode: '',
        maxClientConn: 0,
        defaultPoolSize: 0,
        maxPreparedStatements: 0,
        multiplexRatio: 0,
        error: 'PgBouncer pool configuration exceeds 2,048 characters.',
      };
    }

    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          poolMode: '',
          maxClientConn: 0,
          defaultPoolSize: 0,
          maxPreparedStatements: 0,
          multiplexRatio: 0,
          error: `Unsafe prototype token "${bad}" rejected in PgBouncer configuration.`,
        };
      }
    }

    const kv = new Map<string, string>();
    for (const entry of trimmed
      .split(/[;\n]+/u)
      .map((s) => s.trim())
      .filter((s) => s.length > 0 && !s.startsWith('#'))) {
      const eq = entry.indexOf('=');
      if (eq <= 0) {
        return {
          valid: false,
          posture: 'invalid',
          poolMode: '',
          maxClientConn: 0,
          defaultPoolSize: 0,
          maxPreparedStatements: 0,
          multiplexRatio: 0,
          error: `Malformed PgBouncer parameter "${entry}"; expected key=value.`,
        };
      }
      const key = entry.slice(0, eq).trim().toLowerCase();
      const val = entry.slice(eq + 1).trim().toLowerCase();
      if (!/^[a-z][a-z0-9_]{1,48}$/u.test(key) || !val) {
        return {
          valid: false,
          posture: 'invalid',
          poolMode: '',
          maxClientConn: 0,
          defaultPoolSize: 0,
          maxPreparedStatements: 0,
          multiplexRatio: 0,
          error: `Invalid PgBouncer parameter identifier in "${entry}".`,
        };
      }
      kv.set(key, val);
    }

    const modeRaw = kv.get('pool_mode') ?? '';
    if (
      modeRaw !== 'transaction' &&
      modeRaw !== 'session' &&
      modeRaw !== 'statement'
    ) {
      return {
        valid: false,
        posture: 'invalid',
        poolMode: '',
        maxClientConn: 0,
        defaultPoolSize: 0,
        maxPreparedStatements: 0,
        multiplexRatio: 0,
        error: `Invalid PgBouncer pool_mode "${modeRaw}"; expected transaction, session, or statement.`,
      };
    }

    const maxClientConn = Number(kv.get('max_client_conn'));
    const defaultPoolSize = Number(kv.get('default_pool_size'));
    const maxPreparedStatements = Number(
      kv.get('max_prepared_statements') ?? '0',
    );
    const sslMode = kv.get('server_tls_sslmode') ?? 'prefer';

    if (
      !Number.isInteger(maxClientConn) ||
      maxClientConn < 1 ||
      !Number.isInteger(defaultPoolSize) ||
      defaultPoolSize < 1 ||
      !Number.isInteger(maxPreparedStatements) ||
      maxPreparedStatements < 0
    ) {
      return {
        valid: false,
        posture: 'invalid',
        poolMode: modeRaw,
        maxClientConn: 0,
        defaultPoolSize: 0,
        maxPreparedStatements: 0,
        multiplexRatio: 0,
        error:
          'PgBouncer max_client_conn (>=1), default_pool_size (>=1), and max_prepared_statements (>=0) must be integers.',
      };
    }

    const multiplexRatio = Number((maxClientConn / defaultPoolSize).toFixed(1));

    if (
      modeRaw === 'statement' ||
      defaultPoolSize >= 250 ||
      sslMode === 'disable' ||
      maxClientConn < defaultPoolSize
    ) {
      return {
        valid: true,
        posture: 'statement-mode-or-backend-exhaustion-risk',
        poolMode: modeRaw,
        maxClientConn,
        defaultPoolSize,
        maxPreparedStatements,
        multiplexRatio,
      };
    }

    if (
      modeRaw === 'session' ||
      maxPreparedStatements === 0 ||
      (sslMode !== 'verify-full' && sslMode !== 'verify-ca')
    ) {
      return {
        valid: true,
        posture: 'session-mode-or-missing-prepared-cache-watch',
        poolMode: modeRaw,
        maxClientConn,
        defaultPoolSize,
        maxPreparedStatements,
        multiplexRatio,
      };
    }

    return {
      valid: true,
      posture: 'transaction-pool-prepared-stmt-hardened',
      poolMode: modeRaw,
      maxClientConn,
      defaultPoolSize,
      maxPreparedStatements,
      multiplexRatio,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface PgBouncerPoolConfigInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly PgBouncerPoolConfigPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((config: string, analysis: PgBouncerPoolConfigInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'pool_mode=transaction; max_client_conn=2000; default_pool_size=40; max_prepared_statements=200; server_tls_sslmode=verify-full',
    ),
    presets = DEFAULT_PGBOUNCER_POOL_CONFIG_PRESETS,
    placeholder = 'pool_mode=transaction; max_client_conn=2000; default_pool_size=40; max_prepared_statements=200',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: PgBouncerPoolConfigInputProps = $props();

  const analysis = $derived(inspectPgBouncerPoolConfigSpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectPgBouncerPoolConfigSpec(nextRaw));
  }

  function postureBadgeClass(p: PgBouncerPoolConfigPosture): string {
    if (p === 'transaction-pool-prepared-stmt-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'session-mode-or-missing-prepared-cache-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: PgBouncerPoolConfigPosture): string {
    if (p === 'transaction-pool-prepared-stmt-hardened') {
      return 'PGBOUNCER TXN+PREP';
    }
    if (p === 'session-mode-or-missing-prepared-cache-watch') {
      return 'SESSION / NO PREP CACHE';
    }
    if (p === 'statement-mode-or-backend-exhaustion-risk') {
      return 'STATEMENT / POOL EXHAUSTION';
    }
    return 'INVALID PGBOUNCER';
  }
</script>

<div
  class={cn('svadmin-pgbouncer-pool-config-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="PgBouncerPoolConfigInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-pgbouncer-input-field"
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
      data-testid="svadmin-pgbouncer-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-pgbouncer-meta">
      {#if analysis.valid}
        mode {analysis.poolMode} · clients {analysis.maxClientConn} / pool {analysis.defaultPoolSize} ({analysis.multiplexRatio}x) · prepCache {analysis.maxPreparedStatements}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-pgbouncer-preset-{preset.label}"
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
