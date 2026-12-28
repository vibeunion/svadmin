<script module lang="ts">
  export type ValkeySlotMigrationPosture =
    | 'replica-quorum-partial-coverage-bounded-batch-hardened'
    | 'full-coverage-halt-or-wide-migration-batch-watch'
    | 'zero-replica-split-brain-or-blocking-migrate-risk'
    | 'invalid';

  export interface ValkeySlotMigrationPresetOption {
    readonly label: string;
    readonly valkeySpec: string;
  }

  export interface ValkeySlotMigrationInspectResult {
    readonly valid: boolean;
    readonly posture: ValkeySlotMigrationPosture;
    readonly cluster: string;
    readonly replicasPerMaster: number;
    readonly minReplicasToWrite: number;
    readonly clusterRequireFullCoverage: 'yes' | 'no';
    readonly migrationBatchKeys: number;
    readonly nodeTimeoutMs: number;
    readonly error?: string | undefined;
  }

  export const DEFAULT_VALKEY_SLOT_MIGRATION_PRESETS: readonly ValkeySlotMigrationPresetOption[] =
    [
      {
        label: '2 Replicas + minReplicas=1 + Partial Coverage Hardened',
        valkeySpec:
          'cluster=valkey-session-prod; replicasPerMaster=2; minReplicasToWrite=1; clusterRequireFullCoverage=no; migrationBatchKeys=128; nodeTimeoutMs=5000',
      },
      {
        label: 'Full-Coverage Cluster Halt / 512-Key Batch Watch',
        valkeySpec:
          'cluster=valkey-cart-stage; replicasPerMaster=1; minReplicasToWrite=1; clusterRequireFullCoverage=yes; migrationBatchKeys=512; nodeTimeoutMs=8000',
      },
      {
        label: 'Zero Replica Split-Brain & 4096-Key Blocking Migrate Risk',
        valkeySpec:
          'cluster=valkey-raw-cache; replicasPerMaster=0; minReplicasToWrite=0; clusterRequireFullCoverage=yes; migrationBatchKeys=4096; nodeTimeoutMs=500',
      },
    ];

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'];

  export function inspectValkeyClusterSlotMigrationPolicySpec(
    rawInput: string,
  ): ValkeySlotMigrationInspectResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        cluster: '',
        replicasPerMaster: 0,
        minReplicasToWrite: 0,
        clusterRequireFullCoverage: 'no',
        migrationBatchKeys: 0,
        nodeTimeoutMs: 0,
        error:
          'Valkey Cluster slot-migration spec is required (cluster, replicasPerMaster, minReplicasToWrite, clusterRequireFullCoverage, migrationBatchKeys, nodeTimeoutMs).',
      };
    }

    if (/[\r\n]/u.test(rawInput) || trimmed.length > 2048) {
      return {
        valid: false,
        posture: 'invalid',
        cluster: '',
        replicasPerMaster: 0,
        minReplicasToWrite: 0,
        clusterRequireFullCoverage: 'no',
        migrationBatchKeys: 0,
        nodeTimeoutMs: 0,
        error: 'Valkey Cluster spec rejects CRLF and >2,048 characters.',
      };
    }

    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          cluster: '',
          replicasPerMaster: 0,
          minReplicasToWrite: 0,
          clusterRequireFullCoverage: 'no',
          migrationBatchKeys: 0,
          nodeTimeoutMs: 0,
          error: `Unsafe prototype token "${bad}" rejected in Valkey Cluster spec.`,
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
          cluster: '',
          replicasPerMaster: 0,
          minReplicasToWrite: 0,
          clusterRequireFullCoverage: 'no',
          migrationBatchKeys: 0,
          nodeTimeoutMs: 0,
          error: `Malformed Valkey directive "${clause}"; expected key=value.`,
        };
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,32}$/u.test(key) || !val) {
        return {
          valid: false,
          posture: 'invalid',
          cluster: '',
          replicasPerMaster: 0,
          minReplicasToWrite: 0,
          clusterRequireFullCoverage: 'no',
          migrationBatchKeys: 0,
          nodeTimeoutMs: 0,
          error: `Invalid Valkey key or empty value in "${clause}".`,
        };
      }
      kv.set(key, val);
    }

    const cluster = kv.get('cluster') ?? '';
    const replicasPerMaster = Number(kv.get('replicasPerMaster') ?? NaN);
    const minReplicasToWrite = Number(kv.get('minReplicasToWrite') ?? NaN);
    const fullCov = kv.get('clusterRequireFullCoverage') ?? '';
    const migrationBatchKeys = Number(kv.get('migrationBatchKeys') ?? NaN);
    const nodeTimeoutMs = Number(kv.get('nodeTimeoutMs') ?? NaN);

    if (
      !/^[a-z0-9](?:[a-z0-9._-]{0,125}[a-z0-9])?$/u.test(cluster) ||
      !Number.isInteger(replicasPerMaster) ||
      replicasPerMaster < 0 ||
      replicasPerMaster > 10 ||
      !Number.isInteger(minReplicasToWrite) ||
      minReplicasToWrite < 0 ||
      minReplicasToWrite > replicasPerMaster ||
      (fullCov !== 'yes' && fullCov !== 'no') ||
      !Number.isInteger(migrationBatchKeys) ||
      migrationBatchKeys < 1 ||
      migrationBatchKeys > 100_000 ||
      !Number.isInteger(nodeTimeoutMs) ||
      nodeTimeoutMs < 100 ||
      nodeTimeoutMs > 120_000
    ) {
      return {
        valid: false,
        posture: 'invalid',
        cluster,
        replicasPerMaster: 0,
        minReplicasToWrite: 0,
        clusterRequireFullCoverage: 'no',
        migrationBatchKeys: 0,
        nodeTimeoutMs: 0,
        error:
          'Valkey spec requires valid cluster, replicasPerMaster (0..10), minReplicasToWrite (0..replicas), clusterRequireFullCoverage=yes|no, migrationBatchKeys (1..100000), and nodeTimeoutMs (100..120000).',
      };
    }

    if (
      replicasPerMaster === 0 ||
      minReplicasToWrite === 0 ||
      migrationBatchKeys >= 2_000 ||
      nodeTimeoutMs < 1_000
    ) {
      return {
        valid: true,
        posture: 'zero-replica-split-brain-or-blocking-migrate-risk',
        cluster,
        replicasPerMaster,
        minReplicasToWrite,
        clusterRequireFullCoverage: fullCov,
        migrationBatchKeys,
        nodeTimeoutMs,
      };
    }

    if (
      fullCov === 'yes' ||
      replicasPerMaster < 2 ||
      migrationBatchKeys > 256 ||
      nodeTimeoutMs > 15_000
    ) {
      return {
        valid: true,
        posture: 'full-coverage-halt-or-wide-migration-batch-watch',
        cluster,
        replicasPerMaster,
        minReplicasToWrite,
        clusterRequireFullCoverage: fullCov,
        migrationBatchKeys,
        nodeTimeoutMs,
      };
    }

    return {
      valid: true,
      posture: 'replica-quorum-partial-coverage-bounded-batch-hardened',
      cluster,
      replicasPerMaster,
      minReplicasToWrite,
      clusterRequireFullCoverage: fullCov,
      migrationBatchKeys,
      nodeTimeoutMs,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface ValkeyClusterSlotMigrationPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly ValkeySlotMigrationPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((valkeySpec: string, analysis: ValkeySlotMigrationInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'cluster=valkey-session-prod; replicasPerMaster=2; minReplicasToWrite=1; clusterRequireFullCoverage=no; migrationBatchKeys=128; nodeTimeoutMs=5000',
    ),
    presets = DEFAULT_VALKEY_SLOT_MIGRATION_PRESETS,
    placeholder = 'cluster=valkey-prod; replicasPerMaster=2; minReplicasToWrite=1; clusterRequireFullCoverage=no; migrationBatchKeys=128; nodeTimeoutMs=5000',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: ValkeyClusterSlotMigrationPolicyInputProps = $props();

  const analysis = $derived(inspectValkeyClusterSlotMigrationPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectValkeyClusterSlotMigrationPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: ValkeySlotMigrationPosture): string {
    if (p === 'replica-quorum-partial-coverage-bounded-batch-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'full-coverage-halt-or-wide-migration-batch-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: ValkeySlotMigrationPosture): string {
    if (p === 'replica-quorum-partial-coverage-bounded-batch-hardened') {
      return 'VALKEY CLUSTER HARDENED';
    }
    if (p === 'full-coverage-halt-or-wide-migration-batch-watch') {
      return 'FULL-COVERAGE / BATCH WATCH';
    }
    if (p === 'zero-replica-split-brain-or-blocking-migrate-risk') {
      return 'SPLIT-BRAIN / MIGRATE RISK';
    }
    return 'INVALID VALKEY SPEC';
  }
</script>

<div
  class={cn('svadmin-valkey-slot-migration-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="ValkeyClusterSlotMigrationPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-valkey-slot-input-field"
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
      data-testid="svadmin-valkey-slot-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-valkey-slot-meta">
      {#if analysis.valid}
        {analysis.cluster} · rep {analysis.replicasPerMaster}/minWrite {analysis.minReplicasToWrite} · fullCov={analysis.clusterRequireFullCoverage} · batch {analysis.migrationBatchKeys}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-valkey-slot-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.valkeySpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
