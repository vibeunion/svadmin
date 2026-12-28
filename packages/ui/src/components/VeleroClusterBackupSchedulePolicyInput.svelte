<script module lang="ts">
  export type VeleroClusterBackupSchedulePosture =
    | 'kopia-datamover-immutable-dr-hardened'
    | 'fs-backup-overhead-or-wide-rpo-watch'
    | 'ransomware-unlocked-or-unmoved-snapshot-risk'
    | 'invalid';

  export interface VeleroClusterBackupSchedulePresetOption {
    readonly label: string;
    readonly veleroSpec: string;
  }

  export interface VeleroClusterBackupScheduleInspectResult {
    readonly valid: boolean;
    readonly posture: VeleroClusterBackupSchedulePosture;
    readonly scheduleName: string;
    readonly csiSnapshotDataMover: 'velero-kopia' | 'csi-native' | 'disabled';
    readonly ttlHours: number;
    readonly rpoTargetMinutes: number;
    readonly defaultVolumesToFsBackup: boolean;
    readonly immutableObjectLockRequired: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;

  export const DEFAULT_VELERO_CLUSTER_BACKUP_SCHEDULE_PRESETS: readonly VeleroClusterBackupSchedulePresetOption[] =
    [
      {
        label: 'Hardened Velero Kopia CSI Data-Mover + Immutable S3 Object Lock',
        veleroSpec:
          'scheduleName=prod-cluster-hourly-dr; csiSnapshotDataMover=velero-kopia; ttlHours=720; rpoTargetMinutes=60; defaultVolumesToFsBackup=false; immutableObjectLockRequired=true',
      },
      {
        label: 'Pod FS Backup Fallback + 6h RPO Watch',
        veleroSpec:
          'scheduleName=staging-daily-dr; csiSnapshotDataMover=csi-native; ttlHours=336; rpoTargetMinutes=360; defaultVolumesToFsBackup=true; immutableObjectLockRequired=true',
      },
      {
        label: 'Disabled CSI Data-Mover & Unlocked Ransomware Exposure Risk',
        veleroSpec:
          'scheduleName=unprotected-scratch-backup; csiSnapshotDataMover=disabled; ttlHours=72; rpoTargetMinutes=720; defaultVolumesToFsBackup=true; immutableObjectLockRequired=false',
      },
    ];

  export function inspectVeleroClusterBackupSchedulePolicySpec(
    raw: string | null | undefined,
  ): VeleroClusterBackupScheduleInspectResult {
    const trimmed = (raw ?? '').trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        scheduleName: '',
        csiSnapshotDataMover: 'velero-kopia',
        ttlHours: 0,
        rpoTargetMinutes: 0,
        defaultVolumesToFsBackup: false,
        immutableObjectLockRequired: false,
        error: 'Velero cluster backup schedule policy spec cannot be empty.',
      };
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return {
        valid: false,
        posture: 'invalid',
        scheduleName: '',
        csiSnapshotDataMover: 'velero-kopia',
        ttlHours: 0,
        rpoTargetMinutes: 0,
        defaultVolumesToFsBackup: false,
        immutableObjectLockRequired: false,
        error: 'Velero backup schedule policy spec rejects CRLF and >2,048 characters.',
      };
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          scheduleName: '',
          csiSnapshotDataMover: 'velero-kopia',
          ttlHours: 0,
          rpoTargetMinutes: 0,
          defaultVolumesToFsBackup: false,
          immutableObjectLockRequired: false,
          error: `Unsafe prototype token "${bad}" rejected in Velero backup schedule policy spec.`,
        };
      }
    }

    const kv: Record<string, string> = Object.create(null) as Record<string, string>;
    for (const clause of trimmed
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s.length > 0)) {
      const eq = clause.indexOf('=');
      if (eq <= 0) {
        return {
          valid: false,
          posture: 'invalid',
          scheduleName: '',
          csiSnapshotDataMover: 'velero-kopia',
          ttlHours: 0,
          rpoTargetMinutes: 0,
          defaultVolumesToFsBackup: false,
          immutableObjectLockRequired: false,
          error: `Malformed Velero schedule directive "${clause}"; expected key=value.`,
        };
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,36}$/u.test(key) || !val) {
        return {
          valid: false,
          posture: 'invalid',
          scheduleName: '',
          csiSnapshotDataMover: 'velero-kopia',
          ttlHours: 0,
          rpoTargetMinutes: 0,
          defaultVolumesToFsBackup: false,
          immutableObjectLockRequired: false,
          error: `Invalid Velero schedule directive key or empty value in "${clause}".`,
        };
      }
      kv[key] = val;
    }

    const scheduleName = kv['scheduleName'] ?? '';
    const moverRaw = kv['csiSnapshotDataMover'] ?? '';
    const ttlHours = Number(kv['ttlHours'] ?? NaN);
    const rpoTargetMinutes = Number(kv['rpoTargetMinutes'] ?? NaN);
    const fsRaw = kv['defaultVolumesToFsBackup'] ?? '';
    const lockRaw = kv['immutableObjectLockRequired'] ?? '';

    const validMovers = ['velero-kopia', 'csi-native', 'disabled'] as const;

    if (
      !/^[a-z0-9](?:[a-z0-9-]{0,125}[a-z0-9])?$/u.test(scheduleName) ||
      !(validMovers as readonly string[]).includes(moverRaw) ||
      !Number.isInteger(ttlHours) ||
      ttlHours < 24 ||
      ttlHours > 8760 ||
      !Number.isInteger(rpoTargetMinutes) ||
      rpoTargetMinutes < 5 ||
      rpoTargetMinutes > 1440 ||
      (fsRaw !== 'true' && fsRaw !== 'false') ||
      (lockRaw !== 'true' && lockRaw !== 'false')
    ) {
      return {
        valid: false,
        posture: 'invalid',
        scheduleName,
        csiSnapshotDataMover: 'velero-kopia',
        ttlHours: 0,
        rpoTargetMinutes: 0,
        defaultVolumesToFsBackup: false,
        immutableObjectLockRequired: false,
        error:
          'Velero schedule spec requires DNS scheduleName, csiSnapshotDataMover=velero-kopia|csi-native|disabled, ttlHours (24..8760), rpoTargetMinutes (5..1440), defaultVolumesToFsBackup=true|false, and immutableObjectLockRequired=true|false.',
      };
    }

    const csiSnapshotDataMover =
      moverRaw as VeleroClusterBackupScheduleInspectResult['csiSnapshotDataMover'];
    const defaultVolumesToFsBackup = fsRaw === 'true';
    const immutableObjectLockRequired = lockRaw === 'true';

    if (
      !immutableObjectLockRequired ||
      csiSnapshotDataMover === 'disabled' ||
      ttlHours < 168
    ) {
      return {
        valid: true,
        posture: 'ransomware-unlocked-or-unmoved-snapshot-risk',
        scheduleName,
        csiSnapshotDataMover,
        ttlHours,
        rpoTargetMinutes,
        defaultVolumesToFsBackup,
        immutableObjectLockRequired,
      };
    }

    if (
      defaultVolumesToFsBackup ||
      csiSnapshotDataMover !== 'velero-kopia' ||
      rpoTargetMinutes > 240
    ) {
      return {
        valid: true,
        posture: 'fs-backup-overhead-or-wide-rpo-watch',
        scheduleName,
        csiSnapshotDataMover,
        ttlHours,
        rpoTargetMinutes,
        defaultVolumesToFsBackup,
        immutableObjectLockRequired,
      };
    }

    return {
      valid: true,
      posture: 'kopia-datamover-immutable-dr-hardened',
      scheduleName,
      csiSnapshotDataMover,
      ttlHours,
      rpoTargetMinutes,
      defaultVolumesToFsBackup,
      immutableObjectLockRequired,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface VeleroClusterBackupSchedulePolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly VeleroClusterBackupSchedulePresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((
          veleroSpec: string,
          analysis: VeleroClusterBackupScheduleInspectResult,
        ) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'scheduleName=prod-cluster-hourly-dr; csiSnapshotDataMover=velero-kopia; ttlHours=720; rpoTargetMinutes=60; defaultVolumesToFsBackup=false; immutableObjectLockRequired=true',
    ),
    presets = DEFAULT_VELERO_CLUSTER_BACKUP_SCHEDULE_PRESETS,
    placeholder = 'scheduleName=prod-cluster-hourly-dr; csiSnapshotDataMover=velero-kopia; ttlHours=720; rpoTargetMinutes=60; defaultVolumesToFsBackup=false; immutableObjectLockRequired=true',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: VeleroClusterBackupSchedulePolicyInputProps = $props();

  const analysis = $derived(inspectVeleroClusterBackupSchedulePolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectVeleroClusterBackupSchedulePolicySpec(nextRaw));
  }

  function postureBadgeClass(p: VeleroClusterBackupSchedulePosture): string {
    if (p === 'kopia-datamover-immutable-dr-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'fs-backup-overhead-or-wide-rpo-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: VeleroClusterBackupSchedulePosture): string {
    if (p === 'kopia-datamover-immutable-dr-hardened') {
      return 'VELERO IMMUTABLE DR HARDENED';
    }
    if (p === 'fs-backup-overhead-or-wide-rpo-watch') {
      return 'FS BACKUP / RPO WATCH';
    }
    if (p === 'ransomware-unlocked-or-unmoved-snapshot-risk') {
      return 'UNLOCKED / UNMOVED DR RISK';
    }
    return 'INVALID VELERO SPEC';
  }
</script>

<div
  class={cn('svadmin-velero-backup-schedule-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="VeleroClusterBackupSchedulePolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-velero-backup-schedule-input-field"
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
      data-testid="svadmin-velero-backup-schedule-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-velero-backup-schedule-meta">
      {#if analysis.valid}
        {analysis.scheduleName} · mover={analysis.csiSnapshotDataMover} · ttl={analysis.ttlHours}h · rpo={analysis.rpoTargetMinutes}m · fsFallback={analysis.defaultVolumesToFsBackup} · lock={analysis.immutableObjectLockRequired}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-velero-backup-schedule-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.veleroSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
