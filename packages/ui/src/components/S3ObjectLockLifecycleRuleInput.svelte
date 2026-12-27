<script module lang="ts">
  export type S3ObjectLockLifecyclePosture =
    | 'worm-compliance-retention-multipart-clean-hardened'
    | 'governance-bypassable-or-short-retention-watch'
    | 'unlocked-or-orphan-multipart-storage-leak-risk'
    | 'invalid';

  export interface S3ObjectLockLifecyclePresetOption {
    readonly label: string;
    readonly lockSpec: string;
  }

  export interface S3ObjectLockLifecycleInspectResult {
    readonly valid: boolean;
    readonly posture: S3ObjectLockLifecyclePosture;
    readonly bucket: string;
    readonly lockMode: 'COMPLIANCE' | 'GOVERNANCE' | 'NONE';
    readonly retentionDays: number;
    readonly noncurrentExpireDays: number;
    readonly abortIncompleteMultipartDays: number;
    readonly error?: string | undefined;
  }

  export const DEFAULT_S3_OBJECT_LOCK_LIFECYCLE_PRESETS: readonly S3ObjectLockLifecyclePresetOption[] =
    [
      {
        label: 'SEC 17a-4 WORM COMPLIANCE + 7d Multipart Abort Hardened',
        lockSpec:
          'bucket=audit-ledger-worm-prod; lockMode=COMPLIANCE; retentionDays=365; noncurrentExpireDays=730; abortMultipartDays=7',
      },
      {
        label: 'GOVERNANCE Bypassable / Short Retention Watch',
        lockSpec:
          'bucket=ops-snapshots-stage; lockMode=GOVERNANCE; retentionDays=14; noncurrentExpireDays=90; abortMultipartDays=14',
      },
      {
        label: 'Unlocked WORM & Orphan Multipart Leak Risk',
        lockSpec:
          'bucket=raw-uploads-unprotected; lockMode=NONE; retentionDays=0; noncurrentExpireDays=0; abortMultipartDays=0',
      },
    ];

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'];

  export function inspectS3ObjectLockLifecycleRuleSpec(
    rawInput: string,
  ): S3ObjectLockLifecycleInspectResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        bucket: '',
        lockMode: 'NONE',
        retentionDays: 0,
        noncurrentExpireDays: 0,
        abortIncompleteMultipartDays: 0,
        error:
          'S3 Object Lock & Lifecycle spec is required (bucket, lockMode, retentionDays, noncurrentExpireDays, abortMultipartDays).',
      };
    }

    if (/[\r\n]/u.test(rawInput) || trimmed.length > 2048) {
      return {
        valid: false,
        posture: 'invalid',
        bucket: '',
        lockMode: 'NONE',
        retentionDays: 0,
        noncurrentExpireDays: 0,
        abortIncompleteMultipartDays: 0,
        error: 'S3 Object Lock spec rejects CRLF and >2,048 characters.',
      };
    }

    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          bucket: '',
          lockMode: 'NONE',
          retentionDays: 0,
          noncurrentExpireDays: 0,
          abortIncompleteMultipartDays: 0,
          error: `Unsafe prototype token "${bad}" rejected in S3 Object Lock spec.`,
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
          bucket: '',
          lockMode: 'NONE',
          retentionDays: 0,
          noncurrentExpireDays: 0,
          abortIncompleteMultipartDays: 0,
          error: `Malformed S3 Object Lock directive "${clause}"; expected key=value.`,
        };
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,32}$/u.test(key) || !val) {
        return {
          valid: false,
          posture: 'invalid',
          bucket: '',
          lockMode: 'NONE',
          retentionDays: 0,
          noncurrentExpireDays: 0,
          abortIncompleteMultipartDays: 0,
          error: `Invalid S3 Object Lock key or empty value in "${clause}".`,
        };
      }
      kv.set(key, val);
    }

    const bucket = kv.get('bucket') ?? '';
    const lockMode = (kv.get('lockMode') ?? '').toUpperCase();
    const retentionDays = Number(kv.get('retentionDays') ?? NaN);
    const noncurrentExpireDays = Number(kv.get('noncurrentExpireDays') ?? NaN);
    const abortMultipartDays = Number(kv.get('abortMultipartDays') ?? NaN);

    if (
      !/^[a-z0-9](?:[a-z0-9.-]{1,61}[a-z0-9])$/u.test(bucket) ||
      (lockMode !== 'COMPLIANCE' &&
        lockMode !== 'GOVERNANCE' &&
        lockMode !== 'NONE') ||
      !Number.isInteger(retentionDays) ||
      retentionDays < 0 ||
      retentionDays > 36_500 ||
      !Number.isInteger(noncurrentExpireDays) ||
      noncurrentExpireDays < 0 ||
      noncurrentExpireDays > 36_500 ||
      !Number.isInteger(abortMultipartDays) ||
      abortMultipartDays < 0 ||
      abortMultipartDays > 365
    ) {
      return {
        valid: false,
        posture: 'invalid',
        bucket,
        lockMode: 'NONE',
        retentionDays: 0,
        noncurrentExpireDays: 0,
        abortIncompleteMultipartDays: 0,
        error:
          'S3 Object Lock requires S3 bucket name (3..63 lowercase chars), lockMode=COMPLIANCE|GOVERNANCE|NONE, retentionDays/noncurrentExpireDays (0..36500), and abortMultipartDays (0..365).',
      };
    }

    if (
      lockMode === 'NONE' ||
      retentionDays === 0 ||
      abortMultipartDays === 0 ||
      (noncurrentExpireDays > 0 && noncurrentExpireDays < retentionDays)
    ) {
      return {
        valid: true,
        posture: 'unlocked-or-orphan-multipart-storage-leak-risk',
        bucket,
        lockMode,
        retentionDays,
        noncurrentExpireDays,
        abortIncompleteMultipartDays: abortMultipartDays,
      };
    }

    if (
      lockMode !== 'COMPLIANCE' ||
      retentionDays < 30 ||
      abortMultipartDays > 14 ||
      noncurrentExpireDays === 0
    ) {
      return {
        valid: true,
        posture: 'governance-bypassable-or-short-retention-watch',
        bucket,
        lockMode,
        retentionDays,
        noncurrentExpireDays,
        abortIncompleteMultipartDays: abortMultipartDays,
      };
    }

    return {
      valid: true,
      posture: 'worm-compliance-retention-multipart-clean-hardened',
      bucket,
      lockMode,
      retentionDays,
      noncurrentExpireDays,
      abortIncompleteMultipartDays: abortMultipartDays,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface S3ObjectLockLifecycleRuleInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly S3ObjectLockLifecyclePresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((lockSpec: string, analysis: S3ObjectLockLifecycleInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'bucket=audit-ledger-worm-prod; lockMode=COMPLIANCE; retentionDays=365; noncurrentExpireDays=730; abortMultipartDays=7',
    ),
    presets = DEFAULT_S3_OBJECT_LOCK_LIFECYCLE_PRESETS,
    placeholder = 'bucket=audit-worm-prod; lockMode=COMPLIANCE; retentionDays=365; noncurrentExpireDays=730; abortMultipartDays=7',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: S3ObjectLockLifecycleRuleInputProps = $props();

  const analysis = $derived(inspectS3ObjectLockLifecycleRuleSpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectS3ObjectLockLifecycleRuleSpec(nextRaw));
  }

  function postureBadgeClass(p: S3ObjectLockLifecyclePosture): string {
    if (p === 'worm-compliance-retention-multipart-clean-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'governance-bypassable-or-short-retention-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: S3ObjectLockLifecyclePosture): string {
    if (p === 'worm-compliance-retention-multipart-clean-hardened') {
      return 'WORM COMPLIANCE HARDENED';
    }
    if (p === 'governance-bypassable-or-short-retention-watch') {
      return 'GOVERNANCE / RETENTION WATCH';
    }
    if (p === 'unlocked-or-orphan-multipart-storage-leak-risk') {
      return 'UNLOCKED / MULTIPART RISK';
    }
    return 'INVALID S3 LOCK SPEC';
  }
</script>

<div
  class={cn('svadmin-s3-object-lock-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="S3ObjectLockLifecycleRuleInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-s3-lock-input-field"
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
      data-testid="svadmin-s3-lock-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-s3-lock-meta">
      {#if analysis.valid}
        {analysis.bucket} · {analysis.lockMode} · retain {analysis.retentionDays}d · noncurrent {analysis.noncurrentExpireDays}d · abortMp {analysis.abortIncompleteMultipartDays}d
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-s3-lock-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.lockSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
