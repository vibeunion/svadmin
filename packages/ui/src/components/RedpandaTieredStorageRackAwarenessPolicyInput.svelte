<script module lang="ts">
  export type RedpandaTieredStoragePosture =
    | 'tiered-storage-rack-quorum-fsync-hardened'
    | 'local-cache-pressure-or-write-only-watch'
    | 'rack-blind-or-relaxed-fsync-data-loss-risk'
    | 'invalid';

  export interface RedpandaTieredStoragePresetOption {
    readonly label: string;
    readonly redpandaSpec: string;
  }

  export interface RedpandaTieredStorageInspectResult {
    readonly valid: boolean;
    readonly posture: RedpandaTieredStoragePosture;
    readonly topicClusterProfile: string;
    readonly cloudStorageMode: 'read_write' | 'write_only' | 'local_only';
    readonly replicationFactor: 3 | 5;
    readonly localCacheMaxPercent: number;
    readonly uploadLagAlertSec: number;
    readonly enforceRackAwareness: boolean;
    readonly writeCachingMode: 'false' | 'relaxed';
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;
  const ALLOWED_CLOUD_MODES = new Set(['read_write', 'write_only', 'local_only']);
  const ALLOWED_RF = new Set([3, 5]);
  const ALLOWED_WRITE_CACHING = new Set(['false', 'relaxed']);

  export const DEFAULT_REDPANDA_TIERED_STORAGE_RACK_AWARENESS_PRESETS: readonly RedpandaTieredStoragePresetOption[] =
    [
      {
        label: 'Hardened Redpanda (Read/Write Tiered S3 + RF=3 + 70% NVMe Cache + Rack Quorum + Strict Raft Fsync)',
        redpandaSpec:
          'topicClusterProfile=rp-payments-ledger-prod; cloudStorageMode=read_write; replicationFactor=3; localCacheMaxPercent=70; uploadLagAlertSec=60; enforceRackAwareness=true; writeCachingMode=false',
      },
      {
        label: 'Write-Only Tiered Mode & 85% NVMe Cache Watch',
        redpandaSpec:
          'topicClusterProfile=rp-telemetry-stage; cloudStorageMode=write_only; replicationFactor=3; localCacheMaxPercent=85; uploadLagAlertSec=450; enforceRackAwareness=true; writeCachingMode=false',
      },
      {
        label: 'Rack-Blind & Relaxed Raft Write-Caching Data-Loss Risk',
        redpandaSpec:
          'topicClusterProfile=rp-unprotected-single-az; cloudStorageMode=local_only; replicationFactor=3; localCacheMaxPercent=94; uploadLagAlertSec=1800; enforceRackAwareness=false; writeCachingMode=relaxed',
      },
    ];

  export function inspectRedpandaTieredStorageRackAwarenessPolicySpec(
    raw: string | null | undefined,
  ): RedpandaTieredStorageInspectResult {
    const trimmed = (raw ?? '').trim();
    const invalidBase = (
      error: string,
      topicClusterProfile = '',
    ): RedpandaTieredStorageInspectResult => ({
      valid: false,
      posture: 'invalid',
      topicClusterProfile,
      cloudStorageMode: 'read_write',
      replicationFactor: 3,
      localCacheMaxPercent: 70,
      uploadLagAlertSec: 60,
      enforceRackAwareness: true,
      writeCachingMode: 'false',
      error,
    });
    if (!trimmed) {
      return invalidBase('Redpanda Tiered Storage & rack-awareness policy spec cannot be empty.');
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return invalidBase('Redpanda Tiered Storage policy spec rejects CRLF and >2,048 characters.');
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return invalidBase(`Unsafe prototype token "${bad}" rejected in Redpanda policy spec.`);
      }
    }

    const kv: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const clause of trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)) {
      const eq = clause.indexOf('=');
      if (eq <= 0) {
        return invalidBase(`Malformed Redpanda directive "${clause}"; expected key=value.`);
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,48}$/u.test(key) || !val) {
        return invalidBase(`Invalid Redpanda directive key or empty value in "${clause}".`);
      }
      kv[key] = val;
    }

    const topicClusterProfile = kv['topicClusterProfile'] ?? '';
    const cloudModeRaw = kv['cloudStorageMode'] ?? '';
    const replicationFactor = Number(kv['replicationFactor'] ?? NaN);
    const localCacheMaxPercent = Number(kv['localCacheMaxPercent'] ?? NaN);
    const uploadLagAlertSec = Number(kv['uploadLagAlertSec'] ?? NaN);
    const rackRaw = kv['enforceRackAwareness'] ?? '';
    const writeCacheRaw = kv['writeCachingMode'] ?? '';

    if (
      !/^[a-z0-9](?:[a-z0-9._-]{0,125}[a-z0-9])?$/u.test(topicClusterProfile) ||
      !ALLOWED_CLOUD_MODES.has(cloudModeRaw) ||
      !ALLOWED_RF.has(replicationFactor) ||
      !Number.isInteger(localCacheMaxPercent) ||
      localCacheMaxPercent < 20 ||
      localCacheMaxPercent > 95 ||
      !Number.isInteger(uploadLagAlertSec) ||
      uploadLagAlertSec < 15 ||
      uploadLagAlertSec > 3600 ||
      (rackRaw !== 'true' && rackRaw !== 'false') ||
      !ALLOWED_WRITE_CACHING.has(writeCacheRaw)
    ) {
      return invalidBase(
        'Redpanda spec requires topicClusterProfile, cloudStorageMode=read_write|write_only|local_only, replicationFactor=3|5, localCacheMaxPercent (20..95), uploadLagAlertSec (15..3600), enforceRackAwareness=true|false, and writeCachingMode=false|relaxed.',
        topicClusterProfile,
      );
    }

    const cloudStorageMode = cloudModeRaw as 'read_write' | 'write_only' | 'local_only';
    const rf = replicationFactor as 3 | 5;
    const enforceRackAwareness = rackRaw === 'true';
    const writeCachingMode = writeCacheRaw as 'false' | 'relaxed';

    if (
      !enforceRackAwareness ||
      writeCachingMode === 'relaxed' ||
      cloudStorageMode === 'local_only' ||
      localCacheMaxPercent > 90
    ) {
      return {
        valid: true,
        posture: 'rack-blind-or-relaxed-fsync-data-loss-risk',
        topicClusterProfile,
        cloudStorageMode,
        replicationFactor: rf,
        localCacheMaxPercent,
        uploadLagAlertSec,
        enforceRackAwareness,
        writeCachingMode,
      };
    }

    if (
      cloudStorageMode === 'write_only' ||
      localCacheMaxPercent > 80 ||
      uploadLagAlertSec > 300
    ) {
      return {
        valid: true,
        posture: 'local-cache-pressure-or-write-only-watch',
        topicClusterProfile,
        cloudStorageMode,
        replicationFactor: rf,
        localCacheMaxPercent,
        uploadLagAlertSec,
        enforceRackAwareness,
        writeCachingMode,
      };
    }

    return {
      valid: true,
      posture: 'tiered-storage-rack-quorum-fsync-hardened',
      topicClusterProfile,
      cloudStorageMode,
      replicationFactor: rf,
      localCacheMaxPercent,
      uploadLagAlertSec,
      enforceRackAwareness,
      writeCachingMode,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface RedpandaTieredStorageRackAwarenessPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly RedpandaTieredStoragePresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((redpandaSpec: string, analysis: RedpandaTieredStorageInspectResult) => void)
      | undefined;
  }

  const DEFAULT_REDPANDA_SPEC =
    'topicClusterProfile=rp-payments-ledger-prod; cloudStorageMode=read_write; replicationFactor=3; localCacheMaxPercent=70; uploadLagAlertSec=60; enforceRackAwareness=true; writeCachingMode=false';

  let {
    id,
    name,
    value = $bindable(DEFAULT_REDPANDA_SPEC),
    presets = DEFAULT_REDPANDA_TIERED_STORAGE_RACK_AWARENESS_PRESETS,
    placeholder = DEFAULT_REDPANDA_SPEC,
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: RedpandaTieredStorageRackAwarenessPolicyInputProps = $props();

  const analysis = $derived(inspectRedpandaTieredStorageRackAwarenessPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectRedpandaTieredStorageRackAwarenessPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: RedpandaTieredStoragePosture): string {
    if (p === 'tiered-storage-rack-quorum-fsync-hardened') return 'bg-success/15 text-success';
    if (p === 'local-cache-pressure-or-write-only-watch') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: RedpandaTieredStoragePosture): string {
    if (p === 'tiered-storage-rack-quorum-fsync-hardened') return 'REDPANDA TIERED HARDENED';
    if (p === 'local-cache-pressure-or-write-only-watch') return 'CACHE / TIERING WATCH';
    if (p === 'rack-blind-or-relaxed-fsync-data-loss-risk') return 'RACK / FSYNC LOSS RISK';
    return 'INVALID REDPANDA SPEC';
  }
</script>

<div
  class={cn('svadmin-redpanda-tiered-storage-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="RedpandaTieredStorageRackAwarenessPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-redpanda-tiered-storage-input-field"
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
      data-testid="svadmin-redpanda-tiered-storage-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-redpanda-tiered-storage-meta">
      {#if analysis.valid}
        {analysis.topicClusterProfile} · tier={analysis.cloudStorageMode} · rf={analysis.replicationFactor} · cache={analysis.localCacheMaxPercent}% · rack={analysis.enforceRackAwareness} · wcache={analysis.writeCachingMode}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-redpanda-tiered-storage-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.redpandaSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
