<script module lang="ts">
  export type LonghornVolumeReplicaLocalityPosture =
    | 'multi-zone-three-replica-snapshot-backed-hardened'
    | 'strict-local-or-two-replica-rebuild-watch'
    | 'single-replica-no-anti-affinity-data-loss-risk'
    | 'invalid';

  export interface LonghornVolumeReplicaLocalityPresetOption {
    readonly label: string;
    readonly longhornSpec: string;
  }

  export interface LonghornVolumeReplicaLocalityInspectResult {
    readonly valid: boolean;
    readonly posture: LonghornVolumeReplicaLocalityPosture;
    readonly storageClassName: string;
    readonly numberOfReplicas: number;
    readonly dataLocality: 'disabled' | 'best-effort' | 'strict-local';
    readonly replicaZoneAntiAffinity: boolean;
    readonly snapshotMaxCount: number;
    readonly recurringBackupEnabled: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;

  export const DEFAULT_LONGHORN_VOLUME_REPLICA_LOCALITY_PRESETS: readonly LonghornVolumeReplicaLocalityPresetOption[] =
    [
      {
        label: 'Hardened Longhorn HA StorageClass (3 Replicas + Zone Anti-Affinity + Backup)',
        longhornSpec:
          'storageClassName=longhorn-ha-prod; numberOfReplicas=3; dataLocality=best-effort; replicaZoneAntiAffinity=true; snapshotMaxCount=32; recurringBackupEnabled=true',
      },
      {
        label: '2-Replica or Strict-Local Rebuild Watch',
        longhornSpec:
          'storageClassName=longhorn-edge-cache; numberOfReplicas=2; dataLocality=best-effort; replicaZoneAntiAffinity=true; snapshotMaxCount=64; recurringBackupEnabled=true',
      },
      {
        label: 'Single-Replica Strict-Local Data-Loss Risk',
        longhornSpec:
          'storageClassName=longhorn-ephemeral-unsafe; numberOfReplicas=1; dataLocality=strict-local; replicaZoneAntiAffinity=false; snapshotMaxCount=200; recurringBackupEnabled=false',
      },
    ];

  export function inspectLonghornVolumeReplicaLocalityPolicySpec(
    raw: string | null | undefined,
  ): LonghornVolumeReplicaLocalityInspectResult {
    const trimmed = (raw ?? '').trim();
    if (!trimmed) {
      return {
        valid: false,
        posture: 'invalid',
        storageClassName: '',
        numberOfReplicas: 0,
        dataLocality: 'best-effort',
        replicaZoneAntiAffinity: false,
        snapshotMaxCount: 0,
        recurringBackupEnabled: false,
        error: 'Longhorn volume replica & locality policy spec cannot be empty.',
      };
    }
    if (/[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return {
        valid: false,
        posture: 'invalid',
        storageClassName: '',
        numberOfReplicas: 0,
        dataLocality: 'best-effort',
        replicaZoneAntiAffinity: false,
        snapshotMaxCount: 0,
        recurringBackupEnabled: false,
        error: 'Longhorn policy spec rejects CRLF and >2,048 characters.',
      };
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          storageClassName: '',
          numberOfReplicas: 0,
          dataLocality: 'best-effort',
          replicaZoneAntiAffinity: false,
          snapshotMaxCount: 0,
          recurringBackupEnabled: false,
          error: `Unsafe prototype token "${bad}" rejected in Longhorn policy spec.`,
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
          storageClassName: '',
          numberOfReplicas: 0,
          dataLocality: 'best-effort',
          replicaZoneAntiAffinity: false,
          snapshotMaxCount: 0,
          recurringBackupEnabled: false,
          error: `Malformed Longhorn directive "${clause}"; expected key=value.`,
        };
      }
      const key = clause.slice(0, eq).trim();
      const val = clause.slice(eq + 1).trim();
      if (!/^[A-Za-z][A-Za-z0-9]{1,36}$/u.test(key) || !val) {
        return {
          valid: false,
          posture: 'invalid',
          storageClassName: '',
          numberOfReplicas: 0,
          dataLocality: 'best-effort',
          replicaZoneAntiAffinity: false,
          snapshotMaxCount: 0,
          recurringBackupEnabled: false,
          error: `Invalid Longhorn directive key or empty value in "${clause}".`,
        };
      }
      kv[key] = val;
    }

    const storageClassName = kv['storageClassName'] ?? '';
    const numberOfReplicas = Number(kv['numberOfReplicas'] ?? NaN);
    const dataLocality = kv['dataLocality'] ?? '';
    const zoneRaw = kv['replicaZoneAntiAffinity'] ?? '';
    const snapshotMaxCount = Number(kv['snapshotMaxCount'] ?? NaN);
    const backupRaw = kv['recurringBackupEnabled'] ?? '';

    const validLocality = ['disabled', 'best-effort', 'strict-local'] as const;

    if (
      !/^[a-z0-9](?:[a-z0-9-]{0,125}[a-z0-9])?$/u.test(storageClassName) ||
      !Number.isInteger(numberOfReplicas) ||
      numberOfReplicas < 1 ||
      numberOfReplicas > 5 ||
      !(validLocality as readonly string[]).includes(dataLocality) ||
      (zoneRaw !== 'true' && zoneRaw !== 'false') ||
      !Number.isInteger(snapshotMaxCount) ||
      snapshotMaxCount < 2 ||
      snapshotMaxCount > 250 ||
      (backupRaw !== 'true' && backupRaw !== 'false') ||
      (dataLocality === 'strict-local' && numberOfReplicas > 1)
    ) {
      return {
        valid: false,
        posture: 'invalid',
        storageClassName,
        numberOfReplicas: 0,
        dataLocality: 'best-effort',
        replicaZoneAntiAffinity: false,
        snapshotMaxCount: 0,
        recurringBackupEnabled: false,
        error:
          'Longhorn spec requires DNS storageClassName, numberOfReplicas (1..5; strict-local requires 1), dataLocality=disabled|best-effort|strict-local, replicaZoneAntiAffinity=true|false, snapshotMaxCount (2..250), and recurringBackupEnabled=true|false.',
      };
    }

    const typedLocality = dataLocality as LonghornVolumeReplicaLocalityInspectResult['dataLocality'];
    const replicaZoneAntiAffinity = zoneRaw === 'true';
    const recurringBackupEnabled = backupRaw === 'true';

    if (
      numberOfReplicas < 2 ||
      typedLocality === 'strict-local' ||
      !replicaZoneAntiAffinity ||
      !recurringBackupEnabled
    ) {
      return {
        valid: true,
        posture: 'single-replica-no-anti-affinity-data-loss-risk',
        storageClassName,
        numberOfReplicas,
        dataLocality: typedLocality,
        replicaZoneAntiAffinity,
        snapshotMaxCount,
        recurringBackupEnabled,
      };
    }

    if (numberOfReplicas < 3 || snapshotMaxCount > 64) {
      return {
        valid: true,
        posture: 'strict-local-or-two-replica-rebuild-watch',
        storageClassName,
        numberOfReplicas,
        dataLocality: typedLocality,
        replicaZoneAntiAffinity,
        snapshotMaxCount,
        recurringBackupEnabled,
      };
    }

    return {
      valid: true,
      posture: 'multi-zone-three-replica-snapshot-backed-hardened',
      storageClassName,
      numberOfReplicas,
      dataLocality: typedLocality,
      replicaZoneAntiAffinity,
      snapshotMaxCount,
      recurringBackupEnabled,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface LonghornVolumeReplicaLocalityPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly LonghornVolumeReplicaLocalityPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((longhornSpec: string, analysis: LonghornVolumeReplicaLocalityInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'storageClassName=longhorn-ha-prod; numberOfReplicas=3; dataLocality=best-effort; replicaZoneAntiAffinity=true; snapshotMaxCount=32; recurringBackupEnabled=true',
    ),
    presets = DEFAULT_LONGHORN_VOLUME_REPLICA_LOCALITY_PRESETS,
    placeholder = 'storageClassName=longhorn-ha-prod; numberOfReplicas=3; dataLocality=best-effort; replicaZoneAntiAffinity=true; snapshotMaxCount=32; recurringBackupEnabled=true',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: LonghornVolumeReplicaLocalityPolicyInputProps = $props();

  const analysis = $derived(inspectLonghornVolumeReplicaLocalityPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectLonghornVolumeReplicaLocalityPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: LonghornVolumeReplicaLocalityPosture): string {
    if (p === 'multi-zone-three-replica-snapshot-backed-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'strict-local-or-two-replica-rebuild-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: LonghornVolumeReplicaLocalityPosture): string {
    if (p === 'multi-zone-three-replica-snapshot-backed-hardened') {
      return 'LONGHORN HA HARDENED';
    }
    if (p === 'strict-local-or-two-replica-rebuild-watch') {
      return '2-REPLICA / SNAPSHOT WATCH';
    }
    if (p === 'single-replica-no-anti-affinity-data-loss-risk') {
      return 'SINGLE-REPLICA LOSS RISK';
    }
    return 'INVALID LONGHORN SPEC';
  }
</script>

<div
  class={cn('svadmin-longhorn-volume-policy-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="LonghornVolumeReplicaLocalityPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-longhorn-volume-policy-input-field"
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
      data-testid="svadmin-longhorn-volume-policy-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-longhorn-volume-policy-meta">
      {#if analysis.valid}
        {analysis.storageClassName} · replicas {analysis.numberOfReplicas} · {analysis.dataLocality} · zoneAntiAffinity={analysis.replicaZoneAntiAffinity} · maxSnap {analysis.snapshotMaxCount} · backup={analysis.recurringBackupEnabled}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-longhorn-volume-policy-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.longhornSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
