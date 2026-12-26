<script module lang="ts">
  export type EnvVarSecurityPosture =
    | 'standard-config'
    | 'secret-credential'
    | 'runtime-override-risk'
    | 'invalid';

  export interface EnvVarNamePresetOption {
    readonly label: string;
    readonly envName: string;
  }

  export interface EnvVarNameValidationResult {
    readonly valid: boolean;
    readonly posture: EnvVarSecurityPosture;
    readonly normalizedName?: string | undefined;
    readonly namespacePrefix?: string | undefined;
    readonly isSecretLike: boolean;
    readonly isRuntimeOverride: boolean;
    readonly error?: string | undefined;
  }

  export const DEFAULT_ENV_VAR_NAME_PRESETS: readonly EnvVarNamePresetOption[] =
    [
      { label: 'App Log Level', envName: 'SVADMIN_LOG_LEVEL' },
      { label: 'Pool Max Size', envName: 'DB_POOL_MAX_CONNECTIONS' },
      { label: 'KMS Secret Ref', envName: 'WEBHOOK_SIGNING_SECRET' },
      { label: 'Linker Override Risk', envName: 'LD_PRELOAD' },
    ];

  const POSIX_UPPER_RE = /^[A-Z_][A-Z0-9_]{0,127}$/u;
  const POSIX_MIXED_RE = /^[A-Za-z_][A-Za-z0-9_]{0,127}$/u;

  const RUNTIME_OVERRIDE_KEYS = new Set([
    'LD_PRELOAD',
    'LD_LIBRARY_PATH',
    'LD_AUDIT',
    'DYLD_INSERT_LIBRARIES',
    'DYLD_LIBRARY_PATH',
    'NODE_OPTIONS',
    'NODE_PATH',
    'PYTHONPATH',
    'PYTHONSTARTUP',
    'RUBYOPT',
    'PERL5OPT',
    'JAVA_TOOL_OPTIONS',
    'BASH_ENV',
    'ENV',
    'IFS',
    'PATH',
  ]);

  const SECRET_SUFFIXES = [
    '_SECRET',
    '_TOKEN',
    '_PASSWORD',
    '_PASSWD',
    '_API_KEY',
    '_PRIVATE_KEY',
    '_SIGNING_KEY',
    '_CLIENT_SECRET',
    '_CREDENTIALS',
  ] as const;

  export interface ValidateEnvVarNameOptions {
    readonly requireUppercase?: boolean | undefined;
  }

  export function validateEnvVarNameSpec(
    rawInput: string,
    options: ValidateEnvVarNameOptions = {},
  ): EnvVarNameValidationResult {
    const requireUppercase = options.requireUppercase ?? true;
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        isSecretLike: false,
        isRuntimeOverride: false,
        error: 'POSIX environment variable name is required (for example APP_PORT).',
      };
    }

    if (trimmed.length > 128) {
      return {
        valid: false,
        posture: 'invalid',
        isSecretLike: false,
        isRuntimeOverride: false,
        error: 'Environment variable name must not exceed 128 characters.',
      };
    }

    const pattern = requireUppercase ? POSIX_UPPER_RE : POSIX_MIXED_RE;
    if (!pattern.test(trimmed)) {
      return {
        valid: false,
        posture: 'invalid',
        isSecretLike: false,
        isRuntimeOverride: false,
        error: requireUppercase
          ? `Invalid IEEE 1003.1 uppercase env key "${trimmed}" (expected [A-Z_][A-Z0-9_]*).`
          : `Invalid POSIX env key "${trimmed}" (expected [A-Za-z_][A-Za-z0-9_]*).`,
      };
    }

    const upper = trimmed.toUpperCase();
    const isRuntimeOverride =
      RUNTIME_OVERRIDE_KEYS.has(upper) ||
      upper.startsWith('LD_') ||
      upper.startsWith('DYLD_');
    const isSecretLike =
      SECRET_SUFFIXES.some((sfx) => upper.endsWith(sfx)) ||
      upper === 'DATABASE_URL';

    const firstUnderscore = trimmed.indexOf('_');
    const namespacePrefix =
      firstUnderscore > 0 ? trimmed.slice(0, firstUnderscore) : undefined;

    let posture: EnvVarSecurityPosture = 'standard-config';
    if (isRuntimeOverride) {
      posture = 'runtime-override-risk';
    } else if (isSecretLike) {
      posture = 'secret-credential';
    }

    return {
      valid: true,
      posture,
      normalizedName: requireUppercase ? upper : trimmed,
      namespacePrefix,
      isSecretLike,
      isRuntimeOverride,
    };
  }
</script>

<script lang="ts">
  import Terminal from '@lucide/svelte/icons/terminal';
  import { cn } from '../utils.js';

  export interface EnvVarNameInputProps {
    value?: string | undefined;
    presets?: readonly EnvVarNamePresetOption[] | undefined;
    requireUppercase?: boolean | undefined;
    autoUppercaseOnBlur?: boolean | undefined;
    placeholder?: string | undefined;
    disabled?: boolean | undefined;
    readonly?: boolean | undefined;
    required?: boolean | undefined;
    id?: string | undefined;
    name?: string | undefined;
    ariaLabel?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((envName: string, analysis: EnvVarNameValidationResult) => void)
      | undefined;
  }

  let {
    value = $bindable('SVADMIN_LOG_LEVEL'),
    presets = DEFAULT_ENV_VAR_NAME_PRESETS,
    requireUppercase = true,
    autoUppercaseOnBlur = true,
    placeholder = 'SVADMIN_LOG_LEVEL',
    disabled = false,
    readonly = false,
    required = false,
    id,
    name,
    ariaLabel = 'POSIX environment variable name input',
    class: className = '',
    onchange,
  }: EnvVarNameInputProps = $props();

  const analysis = $derived(
    validateEnvVarNameSpec(value, { requireUppercase }),
  );

  function commitEnvName(nextRaw: string, normalizeNow = false): void {
    if (disabled || readonly) return;
    const candidate =
      normalizeNow && autoUppercaseOnBlur
        ? nextRaw.trim().replace(/[-\s]+/gu, '_').toUpperCase()
        : nextRaw;
    value = candidate;
    onchange?.(
      candidate,
      validateEnvVarNameSpec(candidate, { requireUppercase }),
    );
  }
</script>

<div
  class={cn('flex w-full min-w-0 flex-col gap-2', className)}
  data-svadmin-component="EnvVarNameInput"
  data-valid={analysis.valid ? 'true' : 'false'}
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <div class="relative flex min-w-52 flex-1 items-center">
      <Terminal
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
        data-testid="svadmin-envvar-input-field"
        class={cn(
          'svadmin-input h-8 w-full rounded-[2px] ps-8 pe-3 font-mono text-xs text-foreground',
          !analysis.valid && 'border-destructive',
        )}
        oninput={(e) =>
          commitEnvName((e.currentTarget as HTMLInputElement).value)}
        onblur={() => commitEnvName(value, true)}
      />
    </div>

    <span
      data-testid="svadmin-envvar-posture-badge"
      class={cn(
        'inline-flex h-6 items-center rounded-[2px] px-2 font-mono text-[10px] font-semibold uppercase',
        analysis.posture === 'standard-config' && 'bg-success/15 text-success',
        analysis.posture === 'secret-credential' &&
          'bg-warning/15 text-warning',
        (analysis.posture === 'runtime-override-risk' ||
          analysis.posture === 'invalid') &&
          'bg-destructive/15 text-destructive',
      )}
    >
      {analysis.posture === 'standard-config'
        ? 'POSIX ENV SAFE'
        : analysis.posture === 'secret-credential'
          ? 'SECRET STORE REF'
          : analysis.posture === 'runtime-override-risk'
            ? 'RUNTIME OVERRIDE RISK'
            : 'INVALID ENV KEY'}
    </span>
  </div>

  {#if presets.length > 0 && !readonly}
    <div class="flex flex-wrap items-center gap-1.5">
      {#each presets as preset (preset.label)}
        <button
          type="button"
          {disabled}
          data-testid="svadmin-envvar-preset-{preset.label}"
          class={cn(
            'inline-flex h-6 cursor-pointer items-center rounded-[2px] border px-2 font-mono text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-50',
            analysis.normalizedName === preset.envName ||
              value === preset.envName
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
          )}
          onclick={() => commitEnvName(preset.envName, true)}
        >
          {preset.label}
        </button>
      {/each}
    </div>
  {/if}

  <p
    data-testid="svadmin-envvar-summary"
    class={cn(
      'm-0 font-mono text-xs',
      analysis.valid ? 'text-muted-foreground' : 'text-destructive',
    )}
  >
    {#if analysis.valid}
      key={analysis.normalizedName}{analysis.namespacePrefix ? ` · prefix=${analysis.namespacePrefix}` : ''} · backing={analysis.isSecretLike ? 'kms-secret' : 'configmap'}
    {:else}
      {analysis.error}
    {/if}
  </p>
</div>
