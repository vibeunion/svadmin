<script module lang="ts">
  export type IcebergSnapshotCompactionPosture =
    | 'binpack-512mib-72h-orphan-guard-bounded-deletes-hardened'
    | 'suboptimal-file-size-or-high-delete-threshold-watch'
    | 'short-orphan-retention-data-loss-or-tiny-files-risk'
    | 'invalid';

  export interface IcebergSnapshotCompactionPresetOption {
    readonly label: string;
    readonly icebergSpec: string;
  }

  export interface IcebergSnapshotCompactionInspectResult {
    readonly valid: boolean;
    readonly posture: IcebergSnapshotCompactionPosture;
    readonly tableIdentifier: string;
    readonly targetFileSizeMib: number;
    readonly minSnapshotsToKeep: number;
    readonly orphanFileRetentionHours: number;
    readonly deleteFileThreshold: number;
    readonly error?: string | undefined;
  }

  export const DEFAULT_ICEBERG_SNAPSHOT_COMPACTION_PRESETS: readonly IcebergSnapshotCompactionPresetOption[] =
    [
      {
        label: '512MiB Binpack + 72h Orphan Safety + <=5 Delete Files Hardened',
        icebergSpec:
          'tableIdentifier=lakehouse.billing_events; targetFileSizeMib=512; minSnapshotsToKeep=10; orphanFileRetentionHours=72; deleteFileThreshold=5',
      },
      {
        label: '128MiB Target / 32 Delete-File Read-Amplification Watch',
        icebergSpec:
          'tableIdentifier=lakehouse.clickstream_raw; targetFileSizeMib=128; minSnapshotsToKeep=4; orphanFileRetentionHours=72; deleteFileThreshold=32',
      },
      {
        label: '6h Orphan GC In-Flight Writer Corruption & 16MiB Small-File Risk',
        icebergSpec:
          'tableIdentifier=lakehouse.orders_cdc; targetFileSizeMib=16; minSnapshotsToKeep=1; orphanFileRetentionHours=6; deleteFileThreshold=200',
      },
    ];

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'];

  export function inspectIcebergSnapshotCompactionPolicySpec(
    rawInput: string,
  ): IcebergSnapshotCompactionInspectResult {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        tableIdentifier: '',
        targetFileSizeMib: 0,
        minSnapshotsToKeep: 0,
        orphanFileRetentionHours: 0,
        deleteFileThreshold: 0,
        error:
          'Apache Iceberg compaction spec is required (tableIdentifier, targetFileSizeMib, minSnapshotsToKeep, orphanFileRetentionHours, deleteFileThreshold).',
      };
    }

    if (/[\r\n]/u.test(rawInput) || trimmed.length > 2048) {
      return {
        valid: false,
        posture: 'invalid',
        tableIdentifier: '',
        targetFileSizeMib: 0,
        minSnapshotsToKeep: 0,
        orphanFileRetentionHours: 0,
        deleteFileThreshold: 0,
        error: 'Iceberg compaction spec rejects CRLF and >2,048 characters.',
      };
    }

    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          tableIdentifier: '',
          targetFileSizeMib: 0,
          minSnapshotsToKeep: 0,
          orphanFileRetentionHours: 0,
          deleteFileThreshold: 0,
          error: `Unsafe prototype token "${bad}" rejected in Iceberg compaction spec.`,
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
          tableIdentifier: '',
          targetFileSizeMib: 0,
          minSnapshotsToKeep: 0,
          orphanFileRetentionHours: 0,
          deleteFileThreshold: 0,
          error: `Malformed Iceberg directive "${clause}"; expected key=value.`,
        };
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,36}$/u.test(key) || !val) {
        return {
          valid: false,
          posture: 'invalid',
          tableIdentifier: '',
          targetFileSizeMib: 0,
          minSnapshotsToKeep: 0,
          orphanFileRetentionHours: 0,
          deleteFileThreshold: 0,
          error: `Invalid Iceberg directive key or empty value in "${clause}".`,
        };
      }
      kv.set(key, val);
    }

    const tableIdentifier = kv.get('tableIdentifier') ?? '';
    const targetFileSizeMib = Number(kv.get('targetFileSizeMib') ?? NaN);
    const minSnapshotsToKeep = Number(kv.get('minSnapshotsToKeep') ?? NaN);
    const orphanFileRetentionHours = Number(
      kv.get('orphanFileRetentionHours') ?? NaN,
    );
    const deleteFileThreshold = Number(kv.get('deleteFileThreshold') ?? NaN);

    if (
      !/^[a-zA-Z0-9_]+(?:\.[a-zA-Z0-9_]+){1,2}$/u.test(tableIdentifier) ||
      !Number.isInteger(targetFileSizeMib) ||
      targetFileSizeMib < 8 ||
      targetFileSizeMib > 4096 ||
      !Number.isInteger(minSnapshotsToKeep) ||
      minSnapshotsToKeep < 1 ||
      minSnapshotsToKeep > 1000 ||
      !Number.isInteger(orphanFileRetentionHours) ||
      orphanFileRetentionHours < 1 ||
      orphanFileRetentionHours > 2160 ||
      !Number.isInteger(deleteFileThreshold) ||
      deleteFileThreshold < 1 ||
      deleteFileThreshold > 10_000
    ) {
      return {
        valid: false,
        posture: 'invalid',
        tableIdentifier,
        targetFileSizeMib: 0,
        minSnapshotsToKeep: 0,
        orphanFileRetentionHours: 0,
        deleteFileThreshold: 0,
        error:
          'Iceberg spec requires namespace.table identifier, targetFileSizeMib (8..4096), minSnapshotsToKeep (1..1000), orphanFileRetentionHours (1..2160), and deleteFileThreshold (1..10000).',
      };
    }

    if (
      orphanFileRetentionHours < 48 ||
      targetFileSizeMib < 64 ||
      deleteFileThreshold >= 100 ||
      minSnapshotsToKeep < 2
    ) {
      return {
        valid: true,
        posture: 'short-orphan-retention-data-loss-or-tiny-files-risk',
        tableIdentifier,
        targetFileSizeMib,
        minSnapshotsToKeep,
        orphanFileRetentionHours,
        deleteFileThreshold,
      };
    }

    if (
      orphanFileRetentionHours < 72 ||
      targetFileSizeMib < 256 ||
      targetFileSizeMib > 1024 ||
      deleteFileThreshold > 15 ||
      minSnapshotsToKeep < 5
    ) {
      return {
        valid: true,
        posture: 'suboptimal-file-size-or-high-delete-threshold-watch',
        tableIdentifier,
        targetFileSizeMib,
        minSnapshotsToKeep,
        orphanFileRetentionHours,
        deleteFileThreshold,
      };
    }

    return {
      valid: true,
      posture: 'binpack-512mib-72h-orphan-guard-bounded-deletes-hardened',
      tableIdentifier,
      targetFileSizeMib,
      minSnapshotsToKeep,
      orphanFileRetentionHours,
      deleteFileThreshold,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface IcebergSnapshotCompactionPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly IcebergSnapshotCompactionPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((icebergSpec: string, analysis: IcebergSnapshotCompactionInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'tableIdentifier=lakehouse.billing_events; targetFileSizeMib=512; minSnapshotsToKeep=10; orphanFileRetentionHours=72; deleteFileThreshold=5',
    ),
    presets = DEFAULT_ICEBERG_SNAPSHOT_COMPACTION_PRESETS,
    placeholder = 'tableIdentifier=lakehouse.billing_events; targetFileSizeMib=512; minSnapshotsToKeep=10; orphanFileRetentionHours=72; deleteFileThreshold=5',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: IcebergSnapshotCompactionPolicyInputProps = $props();

  const analysis = $derived(inspectIcebergSnapshotCompactionPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectIcebergSnapshotCompactionPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: IcebergSnapshotCompactionPosture): string {
    if (p === 'binpack-512mib-72h-orphan-guard-bounded-deletes-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'suboptimal-file-size-or-high-delete-threshold-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: IcebergSnapshotCompactionPosture): string {
    if (p === 'binpack-512mib-72h-orphan-guard-bounded-deletes-hardened') {
      return 'ICEBERG COMPACTION HARDENED';
    }
    if (p === 'suboptimal-file-size-or-high-delete-threshold-watch') {
      return 'FILE-SIZE / DELETE WATCH';
    }
    if (p === 'short-orphan-retention-data-loss-or-tiny-files-risk') {
      return 'ORPHAN GC / SMALL-FILE RISK';
    }
    return 'INVALID ICEBERG SPEC';
  }
</script>

<div
  class={cn('svadmin-iceberg-compaction-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="IcebergSnapshotCompactionPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-iceberg-compaction-input-field"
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
      data-testid="svadmin-iceberg-compaction-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-iceberg-compaction-meta">
      {#if analysis.valid}
        {analysis.tableIdentifier} · target {analysis.targetFileSizeMib}MiB · keep {analysis.minSnapshotsToKeep} snaps · orphanGC {analysis.orphanFileRetentionHours}h · delThresh {analysis.deleteFileThreshold}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-iceberg-compaction-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.icebergSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
