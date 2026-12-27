<script module lang="ts">
  export type CnpgClusterWalQuorumPosture =
    | 'zero-rpo-quorum-sync-tls-wal-archive-hardened'
    | 'all-standbys-sync-write-halt-watch'
    | 'async-rpo-loss-or-unarchived-wal-risk'
    | 'invalid';

  export interface CnpgClusterWalQuorumPresetOption {
    readonly label: string;
    readonly cnpgSpec: string;
  }

  export interface CnpgClusterWalQuorumInspectResult {
    readonly valid: boolean;
    readonly posture: CnpgClusterWalQuorumPosture;
    readonly clusterName: string;
    readonly instances: number;
    readonly minSyncReplicas: number;
    readonly maxSyncReplicas: number;
    readonly walArchiveTls: boolean;
    readonly failFastReplicationSlots: boolean;
    readonly error?: string | undefined;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;

  export const DEFAULT_CNPG_CLUSTER_WAL_QUORUM_PRESETS: readonly CnpgClusterWalQuorumPresetOption[] =
    [
      {
        label: 'Hardened 3-Node CNPG Quorum (1..1 Sync Standby + TLS Barman WAL Archive)',
        cnpgSpec:
          'clusterName=pg-ledger-ha; instances=3; minSyncReplicas=1; maxSyncReplicas=1; walArchiveTls=true; failFastReplicationSlots=true',
      },
      {
        label: 'Strict All-Standbys Sync Write-Availability Watch',
        cnpgSpec:
          'clusterName=pg-audit-strict; instances=3; minSyncReplicas=2; maxSyncReplicas=2; walArchiveTls=true; failFastReplicationSlots=true',
      },
      {
        label: 'Async RPO>0 Failover Data-Loss & Unencrypted WAL Risk',
        cnpgSpec:
          'clusterName=pg-orders-unsafe; instances=2; minSyncReplicas=0; maxSyncReplicas=0; walArchiveTls=false; failFastReplicationSlots=false',
      },
    ];

  export function inspectCnpgClusterWalQuorumPolicySpec(
    raw: string | null | undefined,
  ): CnpgClusterWalQuorumInspectResult {
    const trimmed = (raw ?? '').trim();
    if (!trimmed || /[\r\n]/u.test(trimmed) || trimmed.length > 2048) {
      return {
        valid: false,
        posture: 'invalid',
        clusterName: '',
        instances: 0,
        minSyncReplicas: 0,
        maxSyncReplicas: 0,
        walArchiveTls: false,
        failFastReplicationSlots: false,
        error: 'CloudNativePG cluster spec must be a single non-empty line <=2,048 characters.',
      };
    }
    for (const bad of FORBIDDEN_TOKENS) {
      if (trimmed.toLowerCase().includes(bad)) {
        return {
          valid: false,
          posture: 'invalid',
          clusterName: '',
          instances: 0,
          minSyncReplicas: 0,
          maxSyncReplicas: 0,
          walArchiveTls: false,
          failFastReplicationSlots: false,
          error: `Unsafe prototype token "${bad}" rejected in CloudNativePG spec.`,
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
          clusterName: '',
          instances: 0,
          minSyncReplicas: 0,
          maxSyncReplicas: 0,
          walArchiveTls: false,
          failFastReplicationSlots: false,
          error: `Malformed CloudNativePG directive "${clause}".`,
        };
      }
      kv.set(clause.slice(0, eq).trim(), clause.slice(eq + 1).trim());
    }

    const clusterName = kv.get('clusterName') ?? '';
    const instances = Number(kv.get('instances') ?? NaN);
    const minSyncReplicas = Number(kv.get('minSyncReplicas') ?? NaN);
    const maxSyncReplicas = Number(kv.get('maxSyncReplicas') ?? NaN);
    const walRaw = kv.get('walArchiveTls') ?? '';
    const slotRaw = kv.get('failFastReplicationSlots') ?? '';

    if (
      !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/u.test(clusterName) ||
      !Number.isInteger(instances) ||
      instances < 1 ||
      instances > 15 ||
      !Number.isInteger(minSyncReplicas) ||
      minSyncReplicas < 0 ||
      !Number.isInteger(maxSyncReplicas) ||
      maxSyncReplicas < minSyncReplicas ||
      maxSyncReplicas >= instances ||
      (walRaw !== 'true' && walRaw !== 'false') ||
      (slotRaw !== 'true' && slotRaw !== 'false')
    ) {
      return {
        valid: false,
        posture: 'invalid',
        clusterName,
        instances: 0,
        minSyncReplicas: 0,
        maxSyncReplicas: 0,
        walArchiveTls: false,
        failFastReplicationSlots: false,
        error:
          'CloudNativePG spec requires DNS clusterName, instances (1..15), 0 <= minSyncReplicas <= maxSyncReplicas < instances, walArchiveTls, and failFastReplicationSlots booleans.',
      };
    }

    const walArchiveTls = walRaw === 'true';
    const failFastReplicationSlots = slotRaw === 'true';

    if (instances < 3 || minSyncReplicas < 1 || !walArchiveTls || !failFastReplicationSlots) {
      return {
        valid: true,
        posture: 'async-rpo-loss-or-unarchived-wal-risk',
        clusterName,
        instances,
        minSyncReplicas,
        maxSyncReplicas,
        walArchiveTls,
        failFastReplicationSlots,
      };
    }

    if (minSyncReplicas >= instances - 1) {
      return {
        valid: true,
        posture: 'all-standbys-sync-write-halt-watch',
        clusterName,
        instances,
        minSyncReplicas,
        maxSyncReplicas,
        walArchiveTls,
        failFastReplicationSlots,
      };
    }

    return {
      valid: true,
      posture: 'zero-rpo-quorum-sync-tls-wal-archive-hardened',
      clusterName,
      instances,
      minSyncReplicas,
      maxSyncReplicas,
      walArchiveTls,
      failFastReplicationSlots,
    };
  }
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  export interface CnpgClusterWalQuorumPolicyInputProps {
    id?: string | undefined;
    name?: string | undefined;
    value?: string | undefined;
    presets?: readonly CnpgClusterWalQuorumPresetOption[] | undefined;
    placeholder?: string | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    class?: string | undefined;
    onchange?:
      | ((cnpgSpec: string, analysis: CnpgClusterWalQuorumInspectResult) => void)
      | undefined;
  }

  let {
    id,
    name,
    value = $bindable(
      'clusterName=pg-ledger-ha; instances=3; minSyncReplicas=1; maxSyncReplicas=1; walArchiveTls=true; failFastReplicationSlots=true',
    ),
    presets = DEFAULT_CNPG_CLUSTER_WAL_QUORUM_PRESETS,
    placeholder = 'clusterName=pg-ledger-ha; instances=3; minSyncReplicas=1; maxSyncReplicas=1; walArchiveTls=true; failFastReplicationSlots=true',
    readonly = false,
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    onchange,
  }: CnpgClusterWalQuorumPolicyInputProps = $props();

  const analysis = $derived(inspectCnpgClusterWalQuorumPolicySpec(value));
  const isInvalid = $derived(invalid || !analysis.valid);

  function applyNext(nextRaw: string): void {
    value = nextRaw;
    onchange?.(nextRaw, inspectCnpgClusterWalQuorumPolicySpec(nextRaw));
  }

  function postureBadgeClass(p: CnpgClusterWalQuorumPosture): string {
    if (p === 'zero-rpo-quorum-sync-tls-wal-archive-hardened') {
      return 'bg-success/15 text-success';
    }
    if (p === 'all-standbys-sync-write-halt-watch') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: CnpgClusterWalQuorumPosture): string {
    if (p === 'zero-rpo-quorum-sync-tls-wal-archive-hardened') {
      return 'CNPG QUORUM HARDENED';
    }
    if (p === 'all-standbys-sync-write-halt-watch') {
      return 'WRITE-HALT QUORUM WATCH';
    }
    if (p === 'async-rpo-loss-or-unarchived-wal-risk') {
      return 'RPO LOSS / WAL RISK';
    }
    return 'INVALID CNPG SPEC';
  }
</script>

<div
  class={cn('svadmin-cnpg-quorum-input flex w-full flex-col gap-1.5', className)}
  data-svadmin-component="CnpgClusterWalQuorumPolicyInput"
  data-posture={analysis.posture}
>
  <div class="flex flex-wrap items-center gap-1.5">
    <input
      {id}
      {name}
      type="text"
      spellcheck={false}
      autocomplete="off"
      data-testid="svadmin-cnpg-quorum-input-field"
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
      data-testid="svadmin-cnpg-quorum-posture-badge"
      class={cn(
        'inline-flex h-6 shrink-0 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
        postureBadgeClass(analysis.posture),
      )}
    >
      {postureLabel(analysis.posture)}
    </span>
  </div>

  <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
    <span class="font-mono" data-testid="svadmin-cnpg-quorum-meta">
      {#if analysis.valid}
        {analysis.clusterName} · {analysis.instances} nodes · sync {analysis.minSyncReplicas}..{analysis.maxSyncReplicas} · walTls={analysis.walArchiveTls}
      {:else}
        {analysis.error}
      {/if}
    </span>

    {#if presets.length > 0 && !readonly && !disabled}
      <div class="flex flex-wrap items-center gap-1">
        {#each presets as preset (preset.label)}
          <button
            type="button"
            data-testid="svadmin-cnpg-quorum-preset-{preset.label}"
            class="cursor-pointer rounded-[2px] border border-border bg-muted/40 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
            onclick={() => applyNext(preset.cnpgSpec)}
          >
            {preset.label}
          </button>
        {/each}
      </div>
    {/if}
  </div>
</div>
